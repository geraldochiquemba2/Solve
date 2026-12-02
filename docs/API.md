# API

> **Documento canónico.** Fonte de verdade: [`docs/AUDIT_REPORT.md`](AUDIT_REPORT.md). Em caso de conflito com documentação antiga, prevalece o relatório de auditoria.

Esta é a API do serviço realmente colocado em produção: `standalone-server/index.js`, com os módulos `portal.js`, `studio-integration.js`, `whatsapp.js`, `automation.js` e `journey.js`. O projecto `apps/api` existe em paralelo, mas **não** é servido pelo `Dockerfile` nem pelo Render; as diferenças estão no fim deste documento.

## 1. Convenções

- Base URL: `https://<host-do-deploy>`; em desenvolvimento, `http://localhost:3000` por omissão (`PORT`).
- Prefixo funcional: `/api/v1`. Algumas rotas de webhook e o `pay-widget.js` usam caminhos sem prefixo.
- Corpos JSON: `express.json({ limit: "100kb" })`. Webhooks E-Kwanza/WiPay/WhatsApp usam `express.raw()` para verificação HMAC.
- Sucesso: normalmente `{ "data": ... }`; listas podem incluir `total`. Não existe envelope universal.
- Erro: `{ "error": "mensagem" }`. Respostas 500 do standalone são genéricas (`Erro interno. Tente de novo.`); não confiar em stack traces.
- CORS: lista de origens construída a partir de `FRONTEND_URL`/`CORS_ORIGIN`/`RENDER_EXTERNAL_URL`/`http://localhost:5173`, sem `Access-Control-Allow-Origin: *`.
- Limite global: `rateLimit(200)` por IP. Rotas sensíveis têm limites próprios e respondem `429` com `Retry-After`.
- `GET /healthz` responde `{ "status": "ok", "timestamp": "..." }` e **não** verifica a base de dados.
- O serving da SPA usa `express.static(join(__dirname, "public"))` e fallback para `public/index.html`; `/admin` é protegido por cookie de staff antes desse fallback.

Legenda da coluna "Acesso":

| Símbolo | Significado |
|---|---|
| `P` | Pública; ainda assim pode ter rate-limit. |
| `S` | Staff: `requireAuth` via Bearer, cookie ou `X-API-Key`. |
| `M` / `A` | Staff + `requireManager` / `requireAdmin`. |
| `F` | Staff + `requireFinance` (quando aplicável). |
| `O` | Portal do cliente: token JWT OTP com `aud: "portal"`. |
| `K` | Chave do SamoraFit Studio (`X-API-Key` ou Bearer). |
| `L` | Lookup de aluno com limite por IP/conta (email/telefone). |
| `W` | Webhook verificado por HMAC ou confirmação server-side. |

Ver [`AUTHENTICATION.md`](AUTHENTICATION.md) antes de chamar rotas protegidas. Rotas de escrita com cookie de staff exigem o header `x-csrf-token`.

## 2. Autenticação, configuração e diagnóstico

| Método e rota | Acesso | Finalidade |
|---|---|---|
| `POST /api/v1/auth/login` | P, `rateLimit(20)` | Login staff por `email` ou `phone` + `password`; devolve token, `csrfToken` e utilizador. |
| `POST /api/v1/auth/register` | P, `rateLimit(20)` | Auto-registo permitido apenas para `comercial`, `financeiro` ou `operacional`. |
| `POST /api/v1/auth/logout` | P | Limpa cookies de staff; não revoga JWT Bearer. |
| `POST /api/v1/auth/forgot-password` | P, limitada | Cria token de reset em `settings`; sem entrega de email implementada no standalone. |
| `POST /api/v1/auth/reset-password` | P, `rateLimit(20)` | Consome token hashed, actualiza password e roda o epoch da sessão. |
| `GET /api/v1/debug/egress-ip` | S | Mostra o IP de saída usado pelo servidor; útil para whitelists. |
| `GET /api/v1/settings` | M | Lista configuração; segredos são mascarados como booleanos. |
| `PUT /api/v1/settings` | M, `rateLimit(40)` | Actualiza configuração; ignora chaves `password_reset_*` e valores vazios de segredos. |
| `GET /healthz` | P | Healthcheck simples do processo. |

## 3. Clientes, planos, subscrições e dashboard

| Método e rota | Acesso | Finalidade |
|---|---|---|
| `GET /api/v1/customers` | S | Lista clientes. |
| `GET /api/v1/customers/:id` | S | Detalhe de cliente. |
| `PATCH /api/v1/customers/:id` | S | Edita cliente. |
| `GET /api/v1/plans` | S | Lista planos. |
| `POST /api/v1/plans` | M | Cria plano. |
| `PUT /api/v1/plans/:id` | M | Actualiza plano. |
| `DELETE /api/v1/plans/:id` | M | Remove plano. |
| `GET /api/v1/subscriptions` | S | Lista subscrições. |
| `GET /api/v1/dashboard/stats` | S | Indicadores do dashboard. |
| `GET /api/v1/dashboard/charts` | S | Séries do dashboard. |
| `GET /api/v1/integrations` | S | Estado das integrações. |
| `GET /api/v1/audit-logs` | M | Consulta auditoria. |

## 4. Utilizadores

| Método e rota | Acesso | Finalidade |
|---|---|---|
| `GET /api/v1/users` | S | Lista utilizadores staff. |
| `POST /api/v1/users/invite` | A, `rateLimit(10)` | Convida utilizador com papel validado. |
| `PATCH /api/v1/users/:id/toggle` | A, `rateLimit(50)` | Activa/desactiva utilizador. |

Leituras/edições de clientes e leads são partilhadas por toda a equipa staff por desenho; gestão de utilizadores exige administrador.

## 5. Leads, campanhas e Fit90

| Método e rota | Acesso | Finalidade |
|---|---|---|
| `GET /api/v1/leads` | S | Lista leads. |
| `POST /api/v1/leads` | S | Cria lead. |
| `GET /api/v1/leads/resumo` | S | Resumo de leads. |
| `GET /api/v1/leads/followups/hoje` | S | Follow-ups do dia. |
| `GET /api/v1/leads/:id/contacts` | S | Contactos do lead. |
| `POST /api/v1/leads/:id/contacts` | S | Regista contacto. |
| `GET /api/v1/leads/:id` | S | Detalhe do lead. |
| `PATCH /api/v1/leads/:id` | S | Edita lead. |
| `DELETE /api/v1/leads/:id` | M | Remove lead. |
| `POST /api/v1/leads/:id/convert` | S | Converte lead em cliente. |
| `GET /api/v1/leads/fit90-pendentes` | S | Leads Fit90 por sincronizar. |
| `POST /api/v1/leads/fit90-sync` | S | Dispara sincronização Fit90. |
| `POST /api/v1/leads/fit90-hook` | P, `rateLimit(60)` | Webhook/entrada Fit90. |

## 6. Pagamentos e promoções

| Método e rota | Acesso | Finalidade |
|---|---|---|
| `GET /api/v1/payments` | S | Lista pagamentos com filtros. |
| `POST /api/v1/payments` | P, `rateLimit(30)` | Cria pagamento/intenção a partir do widget. |
| `GET /api/v1/payments/stream` | S | SSE de alterações de pagamentos; usa cookie/SSE com autenticação. |
| `GET /api/v1/payments/minha-historico` | L | Histórico por email/telefone para o widget. |
| `POST /api/v1/payments/:code/cancel` | P, `rateLimit(30)` | Cancela pagamento pendente com prova de posse. |
| `POST /api/v1/payments/wipay/confirm` | M, `rateLimit(60)` | Confirmação manual de pagamento WiPay. |
| `GET /api/v1/payments/ekwanza/check-status/:id` | P, `rateLimit(60)` | Consulta estado É-Kwanza por ID. |
| `GET /api/v1/promos` | M | Lista códigos promocionais. |
| `POST /api/v1/promos` | A | Cria código promocional. |
| `GET /api/v1/promos/:id/usages` | M | Lista usos de um código. |
| `POST /api/v1/promos/validate` | P, `rateLimit(60)` | Valida código no checkout. |
| `PATCH /api/v1/promos/:id` | A | Edita código. |
| `PATCH /api/v1/promos/:id/toggle` | A | Activa/desactiva código. |
| `DELETE /api/v1/promos/:id` | A | Remove código. |

Estados de pagamento relevantes: `pendente`, `confirmado`, `rejeitado`, `reembolsado`, `em_atraso`, `expirado`. Um pagamento É-Kwanza confirmado apenas por callback sem prova GPO fica pendente com `metadata.ekwanza_unverified_callback`.

## 7. Webhooks

| Método e rota | Acesso | Finalidade |
|---|---|---|
| `POST /webhooks/ekwanza` | W, `rateLimit(60)` | Callback É-Kwanza; valida formato, nunca cria pagamento e confirma estado apenas após consulta GPO. |
| `POST /webhooks/wipay` | W, `rateLimit(60)` | Callback WiPay com `rawBody` e assinatura HMAC. |
| `GET /webhooks/whatsapp`, `GET /api/v1/webhooks/whatsapp`, `GET /api/v1/whatsapp/webhook` | W | Verificação de challenge da Meta. |
| `POST /webhooks/whatsapp`, `POST /api/v1/webhooks/whatsapp`, `POST /api/v1/whatsapp/webhook` | W, `rateLimit(120)` | Eventos WhatsApp com `x-hub-signature-256`. |
| `POST /api/v1/webhooks/cademi` | P, `rateLimit(60)` | Evento Cademi; usado para ligar aluno por email válido, não para confirmar pagamentos. |

## 8. Cademi / Academia

| Método e rota | Acesso | Finalidade |
|---|---|---|
| `GET /api/v1/cademi/health` | S | Configuração/estado da integração. |
| `GET /api/v1/pay4all/health` | S | Compatibilidade com o widget antigo. |
| `GET /api/v1/cademi/products` | S | Produtos disponíveis. |
| `GET /api/v1/cademi/users` | S | Alunos. |
| `GET /api/v1/cademi/users/:id` | S | Detalhe de aluno. |
| `PUT /api/v1/cademi/users/:id` | S | Edição de aluno. |
| `GET /api/v1/cademi/users/:id/access` | S | Acessos do aluno. |
| `GET /api/v1/cademi/users/:id/progress/:productId` | S | Progresso num produto. |
| `GET /api/v1/cademi/tags` | S | Tags Cademi. |
| `POST /api/v1/cademi/users/:id/tags` | S | Adiciona tag. |
| `DELETE /api/v1/cademi/users/:id/tags/:tagId` | S | Remove tag. |
| `GET /api/v1/cademi/products/:id/lessons` | S | Aulas do produto. |
| `GET /api/v1/cademi/alunos-cobranca` | S | Alunos para cobrança. |
| `POST /api/v1/cademi/sync` | M | Sincronização manual. |
| `GET /api/v1/cademi/entregas` | P, `rateLimit(60)` | Lista entregas para o widget. |
| `GET /api/v1/cademi/nome` | L | Nome do aluno por email/telefone. |
| `GET /api/v1/cademi/acesso` | L | Estado de acesso para o widget. |
| `POST /api/v1/payments/:code/cademi-delivery` | S | Dispara/reenvia entrega; `?force=1` permite reenvio forçado. |
| `POST /api/v1/payments/:code/cademi-sync` | P, `rateLimit(30)` | Entrega imediata após confirmação, com email como prova de posse. |

A API externa da Cademi usa `/entrega/enviar` com Bearer e slug da entrega; **não** envia campo `token` e os preços não vêm da API Cademi.

## 9. WhatsApp

| Método e rota | Acesso | Finalidade |
|---|---|---|
| `GET /api/v1/whatsapp/health` | M | Configuração/health da Cloud API (cache de 60 s). |
| `GET /api/v1/whatsapp/messages` | M | Mensagens registadas. |
| `POST /api/v1/whatsapp/send-text` | M, `rateLimit(30)` | Envio de texto. |
| `POST /api/v1/whatsapp/send-template` | M, `rateLimit(30)` | Envio de template. |

Números são normalizados para `244...`. O envio usa Graph API `v23.0`, com timeout de 15 s para envio e 8 s para verificação.

## 10. Automações e jornada de membro

| Método e rota | Acesso | Finalidade |
|---|---|---|
| `GET /api/v1/automations` | S | Lista automações. |
| `POST /api/v1/automations` | M | Cria automação. |
| `PATCH /api/v1/automations/:id` | M | Edita automação. |
| `DELETE /api/v1/automations/:id` | M | Remove automação. |
| `PATCH /api/v1/automations/:id/toggle` | M | Activa/desactiva automação. |
| `GET /api/v1/automations/events` | M | Eventos processados. |
| `GET /api/v1/automations/status` | S | Estado do motor. |
| `POST /api/v1/automations/activate-all` | M | Activa todas as automações. |
| `GET /api/v1/member-journey` | S | Passos e execuções da jornada. |
| `PATCH /api/v1/member-journey/steps/:id` | M | Edita passo (`boas_vindas`, `conhecer_objetivo`, `beneficios`, `oferta`, `ultima_chamada`; delays padrão 0/24/72/120/168 h). |
| `POST /api/v1/member-journey/activate` | M | Activa jornada. |
| `POST /api/v1/member-journey/leads/:leadId` | M | Inicia/reinicia jornada de um lead. |
| `POST /api/v1/member-journey/runs/:id/retry` | M | Nova execução de uma run falhada; presença confirmada no código de trabalho, não no commit `dfac6d7`. |

## 11. Notificações

| Método e rota | Acesso | Finalidade |
|---|---|---|
| `GET /api/v1/notifications` | S | Lista notificações. |
| `GET /api/v1/notifications/unread-count` | S | Contador de não lidas. |
| `POST /api/v1/notifications/read-all` | S | Marca todas como lidas. |
| `POST /api/v1/notifications/:id/read` | S | Marca uma como lida. |

## 12. Portal do cliente

Todas as respostas sob `/api/v1/portal` incluem `Cache-Control: no-store, no-cache, must-revalidate, private` e `Pragma: no-cache`.

| Método e rota | Acesso | Finalidade |
|---|---|---|
| `POST /api/v1/portal/otp/request` | P, `rateLimit(20)` + 5/hora por telefone | Envia OTP por WhatsApp; exige `9XXXXXXXX`; reenvio mínimo de 30 s. Resposta genérica para não revelar números existentes. |
| `POST /api/v1/portal/otp/verify` | P, `rateLimit(30)` + 10/15 min por telefone | Valida até 3 tentativas e devolve JWT `aud: "portal"`, `role: "cliente"`, `customerId`, válido por 12 h. |
| `POST /api/v1/portal/logout` | O | Confirma logout lógico; o token não é revogado no servidor. |
| `GET /api/v1/portal/minha-conta` | O | Dados do cliente, subscrição, aulas e próxima mensalidade. |
| `GET /api/v1/portal/pagamentos` | O, `limit` 1-100 | Pagamentos do cliente autenticado. |
| `POST /api/v1/portal/pagar` | O, `rateLimit(20)` | Cria pagamento `express` ou `referencia`; bloqueia se existir pendente válido. |
| `GET /api/v1/portal/recibos/:id` | O | Recibo de um pagamento do cliente. |

## 13. SamoraFit Studio

Prefixo: `/api/v1/integrations/samorafit-studio`.

| Método e rota | Acesso | Finalidade |
|---|---|---|
| `POST /sync` | K, `rateLimit(120)` | Ingestão de clientes, planos, subscrições, pagamentos, facturas e reembolsos. |
| `POST /events` | K, `rateLimit(240)` | Ingestão de eventos. |
| `GET /status` | K | Estado da integração e última sincronização. |
| `GET /keys` | A | Lista chaves geradas. |
| `POST /keys` | A | Gera chave `sfs_` + 48 hex; apenas o hash e prefixo são guardados. |
| `DELETE /keys/:id` | A | Revoga chave. |
| `GET /overview` | S | Visão agregada do Studio. |
| `GET /snapshot` | S | Snapshot completo para o CRM. |
| `GET /customers`, `/plans`, `/subscriptions`, `/payments`, `/invoices`, `/refunds` | S | Listas espelhadas do Studio. |
| `GET /sync-log` | S | Log de sincronização. |

`requireStudioKey` aceita `X-API-Key` ou Bearer. Valida primeiro `STUDIO_API_KEY` com comparação timing-safe e, se não corresponder, procura `studio_api_keys` activa/não expirada pelo hash SHA-256. As rotas de leitura com `requireAuth` não usam a chave de máquina.

## 14. Diferenças do `apps/api`

O workspace TypeScript contém `apps/api/src/app.ts` e `apps/api/src/routes/*.ts` com routers para health, auth, portal auth, leads, customers, plans, payments, payments É-Kwanza, integrations, webhooks, dashboard, users, Cademi, WhatsApp, automations, audit logs, settings, API keys, check-ins, portal, promoções e notificações. Não é o deploy actual.

Diferenças confirmadas que importam para quem integra:

- `apps/api` aplica headers de segurança, incluindo HSTS, **em todos os ambientes**; o standalone aplica HSTS apenas em produção.
- `apps/api` usa `authorize()` com papéis e não bloqueia o principal sintético `api-key` como o standalone faz em `requireRole`.
- O portal token em `apps/api` não define `aud: "portal"`, enquanto o standalone exige esse audience.
- `apps/api` regista uma segunda rota `POST /webhooks/ekwanza` que **marca pagamento como confirmado sem a verificação GPO** do standalone. Não publicar nem chamar essa rota.
- Erros 404 do `apps/api` incluem método e caminho; o standalone responde apenas `Não encontrado`.

Para inventário exaustivo dessa API paralela, ler `apps/api/src/routes/index.ts` e os ficheiros de router; não a usar como contrato de produção sem a tornar explicitamente o backend servido.
