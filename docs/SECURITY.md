# Segurança

> **Documento canónico.** Fonte de verdade: [`docs/AUDIT_REPORT.md`](AUDIT_REPORT.md). Em caso de conflito com documentação antiga, prevalece o relatório de auditoria.

Este documento descreve os controlos **implementados** no runtime de produção (`standalone-server/index.js` e módulos) e os riscos que permanecem. Não substitui revisão de pentest nem validação da configuração real do Render.

## 1. Controlos de arranque e transporte

| Controlo | Estado |
|---|---|
| Segredos sem default público | `API_KEY` e `JWT_SECRET` são lidos do ambiente. Em `NODE_ENV=production`, falta de qualquer um causa `process.exit(1)`. Em dev há apenas aviso. |
| Log de arranque | Mostra apenas nomes de variáveis/host da base e `ok`/`EM FALTA`, nunca valores de segredos. |
| `x-powered-by` | Desligado. |
| Headers | `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin` em todos os pedidos; HSTS `max-age=31536000; includeSubDomains` só em produção. |
| CSP | **Não implementada.** A SPA Vite usa código inline; introduzir CSP exige nonce/hash e teste prévio. |
| CORS | Lista explícita: `CORS_ORIGIN`/`APP_URL` ou `RENDER_EXTERNAL_URL`, `http://localhost:5173` e `https://brunosamora.cademi.com.br`; `credentials: true`; nunca `*`. |
| Tamanho do corpo | `express.json({ limit: "100kb" })`; `express.urlencoded` também limitado no `apps/api`. |
| Raw body | Guardado apenas para `/webhooks/wipay` e aliases do WhatsApp, para HMAC sobre bytes originais. |
| Erros | Handlers depois do fallback da SPA: JSON malformado → `400 Pedido inválido (JSON malformado)`; resto → mensagem genérica sem stack. |
| Contentor | `Dockerfile` corre como `USER node` e instala apenas dependências de produção no runtime. |
| Base de dados | Postgres via `CRM_DATABASE_URL || DATABASE_URL`; variáveis `PG*` injectadas são removidas pelo standalone; `channel_binding` é stripping para compatibilidade com `pg`. |
| TLS da base | Divergência: `packages/db` verifica por omissão e só desliga com `DB_SSL_REJECT_UNAUTHORIZED=false`; o standalone usa `rejectUnauthorized: true` apenas quando essa variável é literalmente `"true"`. Em `render.yaml` está `"false"`, portanto a ligação de produção não verifica o certificado. |

## 2. Identidade e acesso

- Três domínios independentes: staff JWT, portal JWT (`aud: "portal"`) e chaves de máquina/Studio.
- `requireAuth` aceita Bearer, cookie `token` ou `X-API-Key`, nessa ordem. Tokens `cliente` são rejeitados em rotas staff; tokens staff/API key não abrem o portal.
- Papéis: `administrador`, `gestor`, `financeiro`, `comercial`, `operacional`. `requireAdmin`, `requireManager` e `requireFinance` aplicam o princípio de menor privilégio nas rotas de gestão.
- A chave `API_KEY` autentica ingestão mas **nunca** passa em `requireRole`: o principal `api-key` é bloqueado em rotas administrativas.
- CSRF double-submit assinado com HMAC de `JWT_SECRET` para escritas autenticadas apenas por cookie; Bearer/API key ficam fora por exigirem preflight CORS.
- Epoch de sessão em `settings` (`session_epoch_<userId>`) permite revogar JWT antigos após mudança de password; a cache é local ao processo e dura 30 s.
- `/admin` tem guarda server-side baseada em cookie staff válido, sem papel cliente e com epoch actual; redirecciona para `/login` quando não há sessão.
- Registo público continua activo para `comercial`, `financeiro` e `operacional`; não pode criar `administrador`/`gestor`.
- Ver detalhes em [`AUTHENTICATION.md`](AUTHENTICATION.md).

## 3. Limitação de taxa

- `rateLimit(200)` global por IP no standalone; limpezas periódicas em memória.
- Rotas de autenticação e OTP usam normalmente `rateLimit(20)`; webhooks usam `rateLimit(60)` ou `120`; ingestão Studio usa `120`/`240`.
- `rateLimitBy(max, windowMs, keyFn, msg)` limita por alvo (conta, telefone ou email) além do IP:
  - recuperação de password: 5 por conta em 15 min;
  - OTP portal: 5 pedidos por telefone em 1 h, 10 verificações por telefone em 15 min;
  - consultas públicas do widget: 15 por conta/endpoint em 15 min, além de 30/min por IP.
- Respostas excedentárias são `429` com mensagem específica; `apps/api` também envia cabeçalhos `Retry-After`/`X-RateLimit-*`.
- **Risco:** contadores, clientes SSE e a cache do epoch são em memória de processo. Com múltiplas réplicas, cada instância tem limite próprio; não há Redis/store partilhado. Manter uma réplica ou introduzir store central antes de escalar horizontalmente.

## 4. Auditoria e tratamento de dados sensíveis

- `audit()` escreve em `audit_logs` de forma fire-and-forget: falha de log nunca falha o pedido.
- Eventos registados incluem login ok/falha, CSRF rejeitado, sessão revogada, acesso negado, webhooks não verificados/rejeitados, pedidos e trocas de password, acções de pagamento/portal/Studio.
- Emails são guardados apenas como hash SHA-256 truncado a 16 caracteres (`emailRef`); IPs ficam limitados a 50 caracteres.
- Tokens, passwords, códigos OTP e segredos não são escritos em log.
- `GET /api/v1/settings` mascara qualquer chave que corresponda a `secret|password|token|api[_-]?key`; `PUT` ignora chaves `password_reset_*` e valores vazios de segredos.
- Chaves Studio são guardadas apenas como hash SHA-256 e prefixo; não há recuperação da chave original.

## 5. Webhooks e pagamentos

### 5.1 É-Kwanza

- `POST /webhooks/ekwanza` valida `merchantTransactionId` e `operationStatus`; valores desconhecidos são rejeitados com `400`.
- Um código de pagamento desconhecido nunca cria pagamento: responde `{ received: true }` e regista auditoria.
- O estado final **não** é escolhido pelo callback. O servidor consulta a API oficial GPO com token server-side e usa o resultado como fonte da verdade.
- Divergência de valor, ausência de confirmação oficial ou callback "confirmado" sem confirmação oficial mantêm o pagamento por resolver e gravam `metadata.ekwanza_unverified_callback`.
- O callback é autenticado pela confirmação server-side, não por HMAC do fornecedor. Se a API É-Kwanza estiver indisponível, a confirmação fica pendente até novo callback, auto-sync ou reconciliação manual.
- O código paralelo `apps/api/src/app.ts` contém uma rota duplicada que marca pagamentos como confirmados apenas com o corpo do callback. Não publicar nem usar essa rota.

### 5.2 WiPay

- `POST /webhooks/wipay` lê o corpo raw e calcula HMAC-SHA-256 com o token de assinatura configurado.
- A comparação usa `timingSafeEqual`; assinatura ausente/divergente resulta em `{ received: true, verified: false }` sem mudar o estado.
- Estados confirmados aceites: `accepted`, `success`, `successful`, `paid`, `completed`. Rejeitados: `rejected`, `failed`, `fail`, `cancelled`, `canceled`, `expired`, `error`.
- O job de confirmação consulta `GET /v1/hosts/transactions/{wipay_id}` e, quando existe `tx.id`, chama `PATCH /v1/hosts/jungleworks/{id}/complete` antes de liquidar. O endpoint manual `POST /api/v1/payments/wipay/confirm` exige gestor e `rateLimit(60)`.
- `return_url` do hosted flow é validado contra uma allowlist derivada do host configurado, para evitar open redirect.

### 5.3 WhatsApp

- URLs dos três aliases (`/webhooks/whatsapp`, `/api/v1/webhooks/whatsapp`, `/api/v1/whatsapp/webhook`) usam o mesmo handler.
- GET verifica `hub.mode === "subscribe"`, compara `hub.verify_token` com `whatsapp_verify_token` por `timingSafeEqual` e devolve `hub.challenge`; falha → `403 forbidden`.
- POST exige `x-hub-signature-256` no formato `sha256=<64 hex>`; HMAC-SHA-256 é calculado sobre `req.rawBody` com `whatsapp_app_secret` e comparado de forma timing-safe. Falha → `401 Assinatura inválida` e auditoria `whatsapp.webhook_rejected`.
- Mensagens são gravadas em `whatsapp_messages` com idempotência por `provider_message_id`/`idempotency_key`; números são normalizados para `244...`.
- O envio usa Graph API `v23.0`, com timeouts de 15 s (envio) e 8 s (verificação) e cache de health de 60 s.

### 5.4 Cademi

- `POST /api/v1/webhooks/cademi` valida o formato antes de tocar na base, apenas liga `cademi_id` por email válido e nunca confirma pagamentos.
- Entrega de acesso usa `POST /entrega/enviar` com Bearer e slug; a entrega só é considerada concluída quando o acesso é verificado na Cademi (`metadata.cademi_verified=true`).
- Reentregas: 15 s/45 s/90 s após transição para `confirmado`, job `[CADEMI-RETRY]` a cada 2 min até 25 tentativas em 48 h, e sincronização manual pelo widget/detalhe do pagamento.

## 6. Riscos residuais documentados

| Risco | Mitigação actual / acção pendente |
|---|---|
| JWT em `localStorage` no frontend | XSS roubaria token. Mitigado por headers, ausência de `eval`/`dangerouslySetInnerHTML` com input do utilizador e curta validade; migração completa para cookie-only exige alteração do frontend. |
| Logout não revoga Bearer | Limpa cookies; JWT só morre por expiração ou rotação do epoch. User deve descartar token local. |
| Portal logout é lógico | Não há blacklist do JWT OTP de 12 h. |
| Registo público | Pode receber spam; desactivar `POST /auth/register` se não for necessário e passar a convites. |
| Consultas públicas do widget | Limite por conta não impede enumerar muitos emails diferentes; falta factor de posse (sessão do aluno ou link por email). |
| Rate-limit/SSE/epoch em memória | Não partilha estado entre réplicas. Manter uma réplica ou usar store central. |
| TLS Postgres desligado em produção | `DB_SSL_REJECT_UNAUTHORIZED=false` no Render com o standalone deixa a ligação sem verificação de certificado; decisão operacional explícita deve ser registada e revisão periódica feita. |
| `apps/api` paralelo | HSTS unconditional, portal sem `aud`, `authorize()` não bloqueia `api-key`, reset token em texto e webhook É-Kwanza inseguro. Não expor esse backend sem alinhamento. |
| CSP ausente | SPA com inline; avaliar nonce/hash antes de activar. |
| Documentação antiga | `docs/tecnica/10-SEGURANCA.md` descreve OVG/catraca, `/db-*` e `devCode` apenas em log; o código actual removeu essas rotas e pode devolver `devCode` em dev. Prevalece este documento. |
| Histórico Git | Auditoria prévia encontrou segredos em commits antigos. Rodar segredos é essencial; purgar histórico com `git filter-repo` exige coordenação e reescrita de hashes. |

## 7. Checklist operacional

1. Manter `JWT_SECRET`, `API_KEY`, `STUDIO_API_KEY`, segredos WiPay/É-Kwanza/Cademi/WhatsApp e connection strings apenas no Render/variáveis de ambiente.
2. Rodar segredos se houver suspeita de exposição; depois forçar novo login e actualizar agentes.
3. Confirmar que apenas uma réplica serve tráfego, ou migrar rate-limit/SSE/epoch para store partilhado antes de escalar.
4. Confirmar que o deploy corre `standalone-server/index.js`, não `apps/api`.
5. Testar webhooks com assinaturas válidas e inválidas em staging antes de tocar no provider.
6. Monitorizar `audit_logs` para `auth.csrf_rejected`, `auth.access_denied`, `payment.webhook_unverified`, `whatsapp.webhook_rejected` e `admin.page_denied`.
7. Não expor `/api/v1/debug/egress-ip` fora de diagnose; exige staff mas é temporário.
8. Não executar `bootstrap-db.mjs` em produção sem backup; a migration `0007_drop_gym` é destrutiva.
