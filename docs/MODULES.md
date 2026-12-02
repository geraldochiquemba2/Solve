# Módulos e responsabilidades

> **Documento canónico.** Fonte da auditoria: [`docs/AUDIT_REPORT.md`](AUDIT_REPORT.md) (2026-11-25).

Este inventário cobre os módulos do runtime de produção, os módulos do backend paralelo `apps/api`, os pacotes partilhados, os scripts operacionais e a edge function do Supabase. Endpoints citados abaixo foram verificados no código; não é uma especificação exaustiva de rotas.

## 1. Runtime de produção — `standalone-server/`

`index.js` importa os módulos em `index.js:9-14` e injeta as dependências (`pool`, `cfg`, `requireAuth`, `requireRole`, `rateLimit`, `audit`, serviço WhatsApp). Todos os módulos são ESM e usam o mesmo `Pool` `pg`.

| Módulo | Exportações | Responsabilidade | Dependências / interações |
|---|---|---|---|
| `index.js` | entrypoint do Docker (`node index.js`) | Configura Express/CORS, `pg`, JWT, CSRF assinado, epoch de sessão, RBAC, rotas REST, webhooks, SSE, DDL no arranque, fallback SPA e todos os jobs periódicos | Express, `pg`, `jsonwebtoken`, `bcryptjs`, `cors`; chama os restantes módulos; serve `public/` |
| `portal.js` | `createPortalRoutes`, `ensureSchema`, `portalAuth` | Sessão do cliente por OTP WhatsApp, `/api/v1/portal/*` (login, logout, minha-conta, pagamentos, pagar, recibos), validação de promoções e emissão de referência/checkout | `whatsapp`, `automation`, `rateLimit`, `ensurePromoSchema`, `validatePromo`, `fireEkwanzaCharge`, `kickCademiDelivery`; registado em `index.js:876` |
| `studio-integration.js` | `registerStudioIntegration(app, …)` | Ingestão e leitura do SamoraFit Studio sob `/api/v1/integrations/samorafit-studio`: `sync`, `events`, `status`, gestão de chaves, `overview`, `snapshot` e `sync-log`; cria tabelas `studio_*` | `pool`, `requireAuth`, `requireRole`, `rateLimit`, `audit`; autenticação de máquina por `X-API-Key` com hash em `studio_api_keys`; chamado em `index.js:532` |
| `automation.js` | `canonicalTrigger`, `createAutomationEngine` | Motor de automações: normalização de gatilhos, `ensureSchema`/`ensureDefaults`, fila persistida (`enqueue`, `processPending`), `processEvent`, `executeAction`, `reconcilePayments`, higiene agendada e modo `dryRun` | `pool`, `whatsapp`, `onSyncCademi`, `getSetting`; o `index.js` liga ações a envio WhatsApp, sincronização Cademi e confirmação de pagamentos |
| `journey.js` | `createJourneyEngine` | Jornada do membro: passos configuráveis, agendamento de leads (`scheduleLead`, `activateAllLeads`, `cancelLead`), `processDue`, `listRuns`, `stats`, `render`, `whatsappReady` e `retryRun` (WIP preservado) | `pool`, `whatsapp`, `env`; falhas transitórias reagem com backoff exponencial; falhas permanentes marcadas como `failed` |
| `whatsapp.js` | `normalizeWhatsAppNumber`, `createWhatsAppService` | WhatsApp Cloud API: configuração, saúde da ligação, `sendOtp`, `sendText`, `sendTemplate`, verificação de webhook (`verifyChallenge`, `verifySignature`), `processWebhook`, `saveMessage` e `ensureSchema` | `pool`, `cfg`, `env`, `fetch`; tabelas `whatsapp_messages`/configuração; usado por portal, automações, jornada e rotas administrativas |
| `wipay.js` | `mapWipayStatus`, `verifyWipaySignature` | Mapeia estados finais WiPay para `confirmado`/`rejeitado` e valida assinatura HMAC do payload raw | Usado por `index.js` no webhook `/webhooks/wipay` e na confirmação pendente |
| `public/pay-widget.js` | widget browser | Checkout embebido em páginas de terceiros, com chamadas à API e scraping do perfil Cademi | Servido por `express.static` com `Cache-Control: no-store`; integração externa em produção, mantida intacta pela auditoria |

### Trabalho não commitado preservado

A árvore de trabalho contém alterações do utilizador, **não incluídas nesta documentação como comportamento estável**:

- `standalone-server/index.js` — rota `POST /api/v1/member-journey/runs/:id/retry`.
- `standalone-server/journey.js` — classificação de falhas permanentes/transitórias, backoff exponencial e `retryRun()`.
- `standalone-server/tests/modules.test.mjs` — três testes para esse comportamento.

Foram preservadas integralmente; nenhuma foi revertida, editada ou commitada.

## 2. Backend paralelo — `apps/api/`

`src/index.ts` arranca o servidor; `src/app.ts` configura segurança, CORS, logging Pino, rate limits, `/healthz`, SSE em `/api/v1/payments/stream`, o webhook `/webhooks/ekwanza`, redirecionamentos `/api/*` → `/api/v1/*`, erros e um job de expiração. `src/routes/index.ts` agrega os routers sob `/api/v1`. **Este backend não é deployado pelo Docker/Render.**

### 2.1 Routers (`src/routes/`, 23 ficheiros)

| Ficheiro | Responsabilidade |
|---|---|
| `index.ts` | Agregação dos routers e handlers de erro |
| `health.ts` | Health check com schema Zod `HealthCheckResponse` |
| `auth.ts` | Registo, login, reset e gestão de sessão staff |
| `portal-auth.ts` | Pedido/verificação de OTP e token do portal |
| `portal.ts` | Conta do cliente, subscrições e pagamentos do portal |
| `customers.ts` | Clientes e subscrições |
| `plans.ts` | Planos e subscrições |
| `payments.ts` | Pagamentos, validação de promoções e entrega Cademi |
| `payments-ekwanza.ts` | Cobranças/reconciliação É-kwanza e processamento de callback |
| `leads.ts` | Funil de leads, contactos, campanhas e notificações |
| `dashboard.ts` | Estatísticas e gráficos do backoffice |
| `users.ts` | Utilizadores da equipa |
| `cademi.ts` | Integração e sincronização Cademi |
| `whatsapp.ts` | Envio e webhook WhatsApp |
| `automations.ts` | Regras de automação e processamento de eventos |
| `audit-logs.ts` | Consulta de logs de auditoria |
| `settings.ts` | Definições do workspace |
| `api-keys.ts` | Chaves de API |
| `checkins.ts` | Check-ins |
| `integrations.ts` | Integrações ativas |
| `webhooks.ts` | Registo e entregas de webhooks |
| `promos.ts` | Códigos promocionais e usos |
| `notifications.ts` | Notificações internas |

### 2.2 Bibliotecas (`src/lib/`, 11 ficheiros)

| Ficheiro | Responsabilidade |
|---|---|
| `automation-engine.ts` | Processamento de eventos e fila de automações com Drizzle |
| `cademi-delivery.ts` | Entrega de acessos Cademi após pagamento confirmado |
| `cademi.ts` | Cliente da API Cademi |
| `cors.ts` | Allowlist de origens para SSE e CORS |
| `ekwanza-callback.ts` | Processador verificado de callbacks É-kwanza |
| `ekwanza.ts` | Cliente É-kwanza/AppyPay (OAuth2, cobranças, consultas) |
| `logger.ts` | Pino com redact de headers sensíveis |
| `portal-otp.ts` | Normalização de telefone, hash/TTL do OTP e envio via WhatsApp |
| `promo.ts` | Geração, validação e registo de uso de códigos |
| `webhook-delivery.ts` | Entrega e retry de webhooks registados |
| `whatsapp.ts` | Cliente WhatsApp com suporte a Graph API e BSPs |

### 2.3 Middlewares e testes

- `src/middlewares/`: `auth.ts` (`authenticate`/`authorize`), `portal-auth.ts`, `rate-limit.ts`, `validate.ts` (Zod) e `error.ts`.
- `src/__tests__/`: 9 suítes (`auth`, `customers`, `ekwanza`, `health`, `payments`, `plans`, `portal`, `promos`, `security-regression`) mais `setup.ts`, executadas com Vitest.
- `build.mjs` compila para `dist/index.mjs`; `fix-password.mjs` é uma ferramenta one-off de recuperação de credencial.

Nota de auditoria: o webhook em `src/app.ts:112` mapeia estados diretamente e não usa `src/lib/ekwanza-callback.ts`. Não foi alterado porque o backend não é deployado e a mudança alteraria comportamento.

## 3. Pacotes partilhados

| Pacote | Ficheiros principais | Papel |
|---|---|---|
| `@workspace/api-spec` | `openapi.yaml`, `orval.config.ts` | Contrato OpenAPI e configuração de geração (`pnpm --filter @workspace/api-spec codegen`) |
| `@workspace/api-zod` | `src/generated/api.ts`, `src/generated/types/*` (111 ficheiros) | Schemas Zod gerados; validação em `apps/api` |
| `@workspace/api-client-react` | `src/generated/api.ts`, `api.schemas.ts`, `custom-fetch.ts` | Cliente React Query tipado, consumido por `apps/web` |
| `@workspace/db` | `src/schema/index.ts`, `src/index.ts`, `drizzle/0000`–`0009`, `meta/`, scripts `.cjs` | Schema Drizzle, migrações, seeds e reparações de dados; consumido por `apps/api` e scripts |

Os diretórios `src/generated/` são artefactos de geração: alterar tipos exige mexer no OpenAPI e regenerar, nunca editar os ficheiros gerados manualmente.

## 4. Scripts operacionais — `scripts/`

Comandos declarados em `scripts/package.json`:

| Comando | Ficheiro | Finalidade |
|---|---|---|
| `push-schema` | `push-schema.mjs` | Aplica o SQL base de `packages/db/drizzle/0000_empty_hydra.sql` |
| `backup-db` | `backup-database.mjs` | Backup da base PostgreSQL/Supabase para ficheiros SQL comprimidos |
| `bootstrap-db` | `bootstrap-db.mjs` | Aplica as migrações Drizzle a um Postgres idempotente |
| `import-leads` | `import-leads.mjs` | Reimporta leads Fit90 (Supabase) para o CRM, com dedup por `external_id` |
| `configure-automation` | `configure-automation.mjs` | Cria tabelas, semeia regras e opcionalmente ativa leads |
| `create-wa-templates` | `create-whatsapp-templates.mjs` | Cria/confirma templates da jornada na WhatsApp Cloud API |
| `check-wa-readiness` | `check-whatsapp-readiness.mjs` | Diagnóstico de prontidão do WhatsApp, sem imprimir segredos |

`migrar-render-env.ps1` apoia a migração de variáveis de ambiente no Render. Os ficheiros `.cmd` na raiz são atalhos Windows e não fazem parte do deploy.

## 5. Supabase — `supabase/functions/push-lead-to-crm/index.ts`

Deno edge function que:

1. Valida CORS preflight e exige `CRM_API_URL` e `CRM_API_KEY` (sem fallback).
2. Recebe `POST` com lead da landing e valida o nome.
3. Insere em `fit90_leads` via Supabase service role.
4. Envia `POST /api/v1/leads` ao CRM com `X-API-Key` e `externalId`.
5. Marca `pushed`, `pushed_at` e `crm_lead_id`, ou regista o erro devolvido pelo CRM.

`supabase/migrations/0001_fit90_leads.sql` cria a tabela usada pela função e pelo job Fit90 do runtime de produção. `supabase/config.toml` e `.env.supabase.example` completam a configuração local.

## 6. Matriz de interações

```text
apps/web ──HTTP /api/v1/*──► standalone-server ──SQL raw──► Postgres
                                   ├──► WhatsApp ──webhook──► standalone-server
                                   ├──► É-kwanza/WiPay ──webhook──► standalone-server
                                   ├──► Cademi
                                   ├──► Studio
                                   └──► Supabase fit90_leads ◄── push-lead-to-crm

apps/api ──Drizzle──► @workspace/db ──► Postgres   (paralelo, não deployado)
openapi.yaml ──Orval──► api-zod + api-client-react ──► apps/web
scripts ──pg/fetch──► Postgres / Supabase / CRM
```

Para detalhes de fluxos e jobs, ver [`docs/architecture.md`](architecture.md). Para a árvore completa, ver [`docs/PROJECT_STRUCTURE.md`](PROJECT_STRUCTURE.md).
