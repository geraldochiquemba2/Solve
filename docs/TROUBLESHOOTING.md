# Resolução de problemas

> **Documento canónico.** Fonte de verdade: [`docs/AUDIT_REPORT.md`](AUDIT_REPORT.md). Em caso de conflito com documentação antiga, prevalece o relatório de auditoria.

Fluxo recomendado: identificar o sintoma, confirmar qual backend está a correr, recolher apenas dados não sensíveis, aplicar a acção mínima e validar com o healthcheck/endpoint correspondente. **Nunca colocar tokens, passwords ou connection strings em tickets, logs partilhados ou comandos de diagnóstico.**

## 1. Confirmar o que está a correr

```powershell
curl.exe https://<host>/healthz
```

Esperado: `{ "status": "ok", "timestamp": "..." }`. O endpoint não verifica a base de dados; `200` significa apenas que o processo Express está a responder.

O runtime de produção é `standalone-server/index.js`, servido pelo `Dockerfile` em `standalone-server/`. Se o comportamento parecer diferente do descrito em [`API.md`](API.md), confirmar que não estão a ser usados `apps/api` ou um bundle antigo:

- `apps/api` tem HSTS mesmo fora de produção, 404 com método/caminho e um webhook É-Kwanza inseguro.
- O standalone tem HSTS apenas em produção e 404 genérico `Não encontrado`.
- Os scripts `.cmd` históricos arrancam `apps/api/dist/index.mjs` num túnel, não o deploy.

## 2. Falhas de arranque

| Sintoma | Causa provável | Verificação / acção |
|---|---|---|
| Log `[segurança] API_KEY e JWT_SECRET são obrigatórios em produção. A recusar arranque.` | `NODE_ENV=production` sem `API_KEY`/`JWT_SECRET`. | Definir ambos no Render (ou ambiente local) com valores novos e reiniciar. O log de boot mostra `API_KEY=ok`/`EM FALTA` sem revelar valores. |
| `Servidor sem JWT_SECRET configurado. Ver docs/tecnica/10-SEGURANCA.md` ao fazer login | Servidor em modo dev sem segredo, ou variável removida. | Definir `JWT_SECRET`; todos os JWT antigos deixam de valer. |
| `Servidor sem segredo configurado` no portal | `jwtSecret` vazio em `portal.js`. | Definir `JWT_SECRET`; confirmar `NODE_ENV` e reiniciar. |
| `Server listening on port ...` mas pedidos falham com erro de BD | O processo arranca antes de validar a ligação; runtime DDL falha ou queries falham. | Ver logs `[boot]`, `CRM_DATABASE_URL`, `DATABASE_URL`, host da base (sem credenciais), firewall/whitelist e permissões de DDL. |
| Build/frontend falha com variáveis obrigatórias | `vite.config.ts` exige `PORT` e `BASE_PATH`. | Definir, por exemplo, `$env:PORT='5173'; $env:BASE_PATH='/'` antes de `pnpm --filter @workspace/solve-crm build` ou `pnpm run build`. |
| `pnpm run typecheck` falha com pacote em falta | Instalação incompleta do workspace. | `pnpm install --frozen-lockfile` e repetir. A baseline antiga teve falta de `@tanstack/react-query` em `packages/api-client-react`. |

Não há script `lint` nem CI versionada; os comandos de verificação disponíveis são `pnpm run typecheck`, `npm test --prefix standalone-server` e `pnpm --filter @workspace/api-server test`.

## 3. Base de dados

| Sintoma | Causa provável | Acção |
|---|---|---|
| Erro de ligação com `channel_binding` | Connection string com parâmetro não suportado pelo `pg`. | O standalone já remove `channel_binding`; confirmar que não é outro cliente a ler a URL directamente. |
| Servidor liga-se à base errada | Render injecta `PGHOST`/`PGPORT`/`PGUSER`/`PGPASSWORD`/`PGDATABASE`/`PGSSLMODE`. | O standalone apaga essas variáveis ao arrancar; confirmar que o processo iniciado é esse e que `CRM_DATABASE_URL` está definida. |
| Falha TLS/SSL | `DB_SSL_REJECT_UNAUTHORIZED` tem semântica diferente entre runtime e ferramentas. | Standalone: verificação activa apenas se valor for literalmente `"true"`; `packages/db`: desligada apenas se `"false"`. Confirmar a configuração do Render antes de alterar. |
| Tabela/coluna não existe | Base ainda não tem DDL de runtime nem migrations. | O standalone cria/repara estruturas no arranque; para uma preparação completa ver [`INSTALLATION.md`](INSTALLATION.md). Nunca executar `bootstrap-db.mjs` sem backup: `0007_drop_gym.sql` é destrutiva com `CASCADE`. |
| Drizzle não vê tabela criada pelo runtime | `whatsapp_messages`, `automation_events`, `member_journey_*` não estão no schema Drizzle. | Usar SQL raw/rotas do standalone para essas estruturas; não assumir que `drizzle-kit` as gere. Ver [`database.md`](database.md). |
| Pagamento sem cliente é rejeitado | Restrição `payments.customer_id NOT NULL` de uma base criada só por migrations. | O standalone executa `DROP NOT NULL` no arranque; confirmar que o processo arrancou com sucesso e permissão de DDL. |

## 4. Autenticação e permissões

| Sintoma | Diagnóstico | Acção |
|---|---|---|
| `401 Token de autenticação necessário` | Sem Bearer/cookie e sem `X-API-Key`. | Enviar credencial no header/cookie correcto para o domínio (staff, portal ou Studio). Nunca usar query string. |
| `401 Token inválido ou expirado` | JWT expirado, assinado com outro `JWT_SECRET`, ou cookie antigo. | Fazer novo login. Se todos os tokens falharam de repente, confirmar rotação de `JWT_SECRET`. |
| `401 Sessão invalidada. Faz login de novo.` | `se` do JWT diferente do epoch em `settings`. | Password foi alterada ou epoch rodado; novo login resolve. |
| `403 Token CSRF em falta ou inválido. Recarrega a página.` | Escrita com cookie staff sem header `x-csrf-token` correspondente ao cookie `csrf`. | Guardar `csrfToken` do login e enviá-lo no header; usar `credentials: "include"`. Bearer/API key não precisam de CSRF. |
| `403 Sem permissão para esta acção` em rota de gestão | Papel insuficiente ou principal `api-key`. | Usar JWT de `administrador`/`gestor`/`financeiro` conforme a rota. A chave de máquina nunca passa em `requireRole`. |
| `403 Sem permissão` ao abrir `/admin` | Sem cookie de staff, papel `cliente`, token inválido ou sessão revogada. | Fazer login staff; redirecciona para `/login` quando não há cookie. Bearer/API key não abrem a página HTML. |
| Token do portal não funciona no CRM | Esperado: `aud: "portal"` e `role: "cliente"` são isolados. | Usar o JWT OTP nas rotas `/api/v1/portal/*` e um JWT staff nas rotas internas. |
| Credenciais antigas de máquina deixaram de funcionar | Rotação de `API_KEY`. | Actualizar todos os agentes/scripts com o novo valor em `X-API-Key`. |

## 5. Portal e OTP

| Sintoma | Diagnóstico | Acção |
|---|---|---|
| Cliente não recebe código | O número é normalizado para 9 dígitos e enviado por WhatsApp; cliente `inactivo`/`suspenso` não recebe. | Confirmar phone `9XXXXXXXX`, config WhatsApp, template OTP e estado do cliente. A resposta é sempre genérica para não revelar existência do número. |
| `Aguarda 30 segundos antes de pedir outro código.` | Reenvio dentro de `OTP_RESEND_MS`. | Esperar 30 s. |
| `Demasiados códigos pedidos...` / `Demasiadas tentativas...` | Limites 5/hora por telefone no pedido ou 10/15 min na verificação, além do limite por IP. | Verificar `429`, `Retry-After` e a chave por telefone; não tentar em massa. |
| `Código inválido` | Código errado, expirado (5 min) ou já consumido; 3 tentativas bloqueiam. | Pedir novo código após o bloqueio/expiração. |
| `Conta indisponível. Contacta o suporte.` | Cliente não encontrado ou estado `inactivo`/`suspenso`. | Verificar cliente no CRM; não há oráculo público de existência. |
| `devCode` apareceu na resposta | Só possível fora de produção, quando o envio falha ou `PORTAL_OTP_DEV_CODE=true`. | Nunca usar em produção; desactivar a variável e corrigir o envio WhatsApp. |
| Sessão do portal dura pouco | JWT OTP expira em 12 h e não é revogado no servidor. | O cliente deve descartar o token no logout; para revogação real seria necessário estado server-side. |

## 6. Pagamentos

### WiPay

| Sintoma | Diagnóstico | Acção |
|---|---|---|
| Callback responde `verified: false` | Assinatura ausente/divergente ou estado não final. | Confirmar header `signature`, token de assinatura configurado e que o body não foi re-serializado. O handler usa `req.rawBody` e HMAC-SHA-256. |
| `verified: true` mas estado não muda | Estado mapeado para `confirmado`/`rejeitado` mas transição ignorada ou pagamento já liquidado. | Ver detalhe do pagamento, `metadata.wipay_id` e logs `[WIPAY-WEBHOOK]`/`[WIPAY-CONFIRM]`. |
| Pagamento pendente há muito tempo | Callback perdido ou transação ainda sem estado final. | `POST /api/v1/payments/wipay/confirm` com gestor (limite 20, máx. 50) dispara polling à API WiPay; job também corre periodicamente. |
| Cliente vê pagamento pendente e não consegue criar outro | Regra anti-race do portal: só um pendente válido por cliente. | Pagar ou cancelar o pendente existente. |

### É-Kwanza

| Sintoma | Diagnóstico | Acção |
|---|---|---|
| Callback aceite mas pagamento continua `pendente` | Ausência de confirmação GPO, divergência de valor ou callback "confirmado" sem confirmação oficial. | Procurar `metadata.ekwanza_unverified_callback` no pagamento; usar `GET /api/v1/payments/ekwanza/check-status/:id`, auto-sync ou reconciliação manual. |
| `400 Callback inválido` | `merchantTransactionId` inválido ou `operationStatus` desconhecido. | Confirmar formato do callback do provider. |
| Nenhum pagamento criado por callback | Comportamento intencional: callbacks nunca criam pagamentos. | Criar pagamento pelo widget/CRM e confirmar que o código chega ao provider. |
| Comportamento diferente em ambiente TypeScript | `apps/api` tem rota duplicada que confia no corpo. | Garantir que o deploy corre o standalone; não expor a rota do `apps/api`. |

### Cademi

| Sintoma | Diagnóstico | Acção |
|---|---|---|
| Pagamento pago sem acesso | Entrega aceite mas não verificada (`sent_unverified`), ou regra/slug errados. | Ver detalhe do pagamento: `cademi_delivery`, `cademi_verified`, `cademi_attempts`, `cademi_resp`. Confirmar Venda processada e entrega activa na Cademi. |
| Reenvio não funciona | Sem email, flag `cademi_auto_delivery` desligada sem produto explícito, ou limite de tentativas atingido. | Usar `POST /api/v1/payments/:code/cademi-delivery?force=1` com admin, ou botão manual no detalhe. |
| Widget não vê acesso | Lookup público limitado ou cache/estado da Cademi. | Confirmar `/cademi/acesso`, rate-limit do widget e o fluxo de recarregamento; `?spw_debug=1` ajuda no diagnóstico. |
| Erro de autenticação na entrega | API Cademi exige Bearer; não enviar `token` no body. | Confirmar `CADEMI_API_KEY` e slug da entrega. |

## 7. WhatsApp

| Sintoma | Diagnóstico | Acção |
|---|---|---|
| `403 forbidden` na verificação do webhook | `hub.mode` diferente de `subscribe`, `hub.verify_token` errado ou ausente. | Confirmar `whatsapp_verify_token` no CRM/variáveis e configurar a Meta com uma das três aliases de URL. |
| `401 Assinatura inválida` | `x-hub-signature-256` ausente/malformada ou `whatsapp_app_secret` errado. | Confirmar segredo da app Meta e que o proxy não altera o body; o HMAC é sobre `req.rawBody`. |
| Health mostra erro de autenticação | Token/Phone Number ID inválidos ou versionamento inesperado. | Ver `GET /api/v1/whatsapp/health` com gestor; versão por omissão `v23.0` e cached 60 s. |
| Envio falha por tempo limite | Graph API lenta; timeouts 15 s (envio) / 8 s (verificação). | Ver `whatsapp_messages.status`, `error` e `error_code`; classificação inclui `erro_conectividade`, `erro_autenticacao`, `indisponivel_temporario`, `erro_meta`. |
| OTP do portal não chega | Config incompleta, template inválido ou número não normalizado. | Confirmar `whatsapp_otp_template`, `whatsapp_otp_language`, `whatsapp_phone_number_id` e que o número é convertido para `244...`. |

## 8. Studio e integrações

| Sintoma | Diagnóstico | Acção |
|---|---|---|
| Ingestão Studio responde `401` | Falta `X-API-Key`/Bearer, chave revogada/expirada ou `STUDIO_API_KEY` desactualizado. | Gerar nova chave em `POST /api/v1/integrations/samorafit-studio/keys` com admin; só o prefixo/hash fica guardado, por isso é preciso guardar o valor no emissor. |
| Leitura Studio responde `401`/`403` com chave de ingestão | Rotas de leitura usam `requireAuth`, não `requireStudioKey`. | Usar JWT staff para `/overview`, `/snapshot`, listas e `/sync-log`. |
| `429` no Studio | Limites 120/min em `/sync` e 240/min em `/events`. | Ver `Retry-After` e reduzir granularidade/volumetria. |
| Dados não aparecem no CRM | Ingestão gravou espelho `studio_*`, mas correspondência com cliente/plano pode não existir. | Ver `GET /status` com chave e `/sync-log` com staff; confirmar `crm_customer_id`/`crm_plan_id`. |
| Debug de IP de saída | Alguns providers exigem whitelist. | `GET /api/v1/debug/egress-ip` com staff; rota marcada como temporária. |

## 9. Serviço, SSE e keep-alive

| Sintoma | Diagnóstico | Acção |
|---|---|---|
| Dashboard não actualiza em tempo real | SSE `GET /api/v1/payments/stream` exige auth e mantém clientes em memória de processo. | Confirmar cookie/JWT, proxy com suporte a streaming e uma única réplica; reconectar após deploy. |
| Serviço adormece no Render free | Keep-alive activo quando `SELF_PING_URL` ou `RENDER_EXTERNAL_URL` existe. | Ver logs `[KEEP-ALIVE]` e `GET /healthz`; intervalo por omissão 10 min. |
| Eventos duplicados ou limites diferentes por pedido | Múltiplas réplicas com estado em memória. | Manter uma réplica ou migrar rate-limit/SSE/epoch para store partilhado. |
| Expiração de pendentes | Job do standalone marca `pendente` com `expires_at < NOW()` como `expirado`, por omissão a cada 30 min. | Confirmar `EXPIRY_INTERVAL_MS` e `expires_at` do pagamento. |

## 10. Documentação e baseline de testes

- `docs/tecnica/10-SEGURANCA.md` descreve o estado após a ronda de Set/2026 e ainda menciona rotas OVG/catraca e `/db-*` que não estão activas; para comportamento actual prevalecem [`API.md`](API.md), [`SECURITY.md`](SECURITY.md) e [`AUTHENTICATION.md`](AUTHENTICATION.md).
- `docs/database.md` substitui a afirmação antiga de 8 enums/21 tabelas/cliente serverless; o cliente real é `pg` sobre Supabase e o schema/migrations/runtime têm drift documentado.
- A base de produção é Supabase (pooler transacional, porta 6543). Não existe base Neon nem cliente `@neondatabase/serverless` no workspace; se uma connection string antiga ainda contiver `channel_binding=require`, o `standalone-server` e `packages/db` removem esse parâmetro antes de ligar.
- Baseline registada em `docs/INSTALLATION.md`: `pnpm run test:standalone` 31/31 e `pnpm run test:api` 125/125 em 9 suites; `pnpm run typecheck` e `pnpm run verify` são os comandos de verificação disponíveis.
- Não existe script `lint` obrigatório. A CI versionada em `.github/workflows/ci.yml` executa typecheck, testes e build em cada PR e em `push` a `main`/`prod`.
