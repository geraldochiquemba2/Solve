# Arquitetura do Solve Corporate CRM

> **Documento canónico.** Fonte da auditoria: [`docs/AUDIT_REPORT.md`](AUDIT_REPORT.md) (2026-11-25).

Este documento substitui o conteúdo anterior de `docs/architecture.md`. Descreve a arquitetura verificada no código e no deploy, não a arquitetura histórica referida em documentação antiga.

## 1. Visão geral

O repositório é um monorepo pnpm com duas aplicações de frontend/backend e um runtime de produção distinto:

- `apps/web` — SPA React/Vite com landing, portal do cliente e backoffice.
- `standalone-server/index.js` — **runtime de produção real**: monólito Express com `pg`, SQL raw, rotas, jobs, SSE e webhooks.
- `apps/api` — backend TypeScript paralelo (Express + Drizzle + Zod + Vitest), usado em desenvolvimento/teste e nos atalhos Windows, **mas não deployado**.
- `packages/*` — contrato OpenAPI, código gerado e schema Drizzle.
- `supabase/functions/push-lead-to-crm` — edge function para o funil Fit90.
- `scripts/` — tarefas operacionais para base de dados, WhatsApp e importação.

A prova do runtime vem do `Dockerfile` e de `render.yaml`: o stage `frontend` compila apenas `apps/web`; a imagem final copia `standalone-server/`, instala as dependências com `npm ci --omit=dev`, copia o build para `public/` e termina com `CMD ["node", "index.js"]`. `apps/api` não é copiado nem iniciado.

Consequência direta: **o comportamento de produção é o de `standalone-server/index.js`**, incluindo o seu DDL de arranque. O schema Drizzle em `packages/db` descreve o backend paralelo e não é a fonte autoritativa do runtime deployado.

## 2. Diagrama de arquitetura

```mermaid
flowchart TB
    subgraph Browser[Navegador]
        L[Área pública / landing]
        P[Portal /conta]
        A[Backoffice /admin]
    end

    subgraph FE[apps/web]
        W[React 19 + Vite 7 + Tailwind 4]
        RQ[React Query / cliente gerado]
    end

    subgraph Prod[Runtime de produção]
        S[standalone-server/index.js<br/>Express + pg + SQL raw]
        M[portal.js<br/>studio-integration.js<br/>automation.js<br/>journey.js<br/>whatsapp.js<br/>wipay.js]
        UI[public/pay-widget.js]
        S --- M
        S --- UI
    end

    subgraph Parallel[Backend paralelo - não deployado]
        API[apps/api<br/>Express + TypeScript + Drizzle + Zod]
    end

    DB[(PostgreSQL<br/>Supabase pooler transacional)]

    L --> W
    P --> W
    A --> W
    W --> RQ
    W -->|HTTPS /api/v1/*| S
    S --> DB
    API -. desenvolvimento/teste .-> DB

    S --> EK[É-kwanza / AppyPay]
    S --> WI[WiPay]
    S --> CA[Cademi]
    S --> WA[WhatsApp Cloud API]
    S --> ST[SamoraFit Studio]
    S <--> SB[Supabase Fit90<br/>fit90_leads]

    SF[Supabase Edge Function<br/>push-lead-to-crm] -->|POST /api/v1/leads| S
    EK -->|webhooks| S
    WI -->|webhook| S
    WA -->|webhook| S
    CA -->|webhook| S
    S -->|SSE| W
```

## 3. Componentes e responsabilidades

| Camada / componente | Caminho | Responsabilidade |
|---|---|---|
| Apresentação | `apps/web/src/` | Landing, portal do cliente, CRM, contexts, hooks e utilitários (XLSX próprio, relatórios, marca) |
| Configuração do frontend | `apps/web/vite.config.ts`, `dev.ps1` | Exige `PORT` e `BASE_PATH`; output em `apps/web/dist/public` |
| Runtime de produção | `standalone-server/index.js` | Autenticação, RBAC, CSRF, rotas REST, webhooks, SSE, DDL no arranque e jobs periódicos |
| Módulos do runtime | `standalone-server/*.js` | Portal, Studio, automações, jornada, WhatsApp e mapeamento WiPay |
| Widget de pagamento | `standalone-server/public/pay-widget.js` | Checkout embebido em páginas de terceiros |
| Backend paralelo | `apps/api/src/` | Mesmo domínio de negócio em TypeScript, com Drizzle, validação Zod e testes Vitest |
| Contrato | `packages/api-spec/openapi.yaml`, `orval.config.ts` | Fonte da geração de cliente React Query e schemas Zod |
| Código gerado | `packages/api-client-react/src/generated`, `packages/api-zod/src/generated` | Tipos e hooks derivados do OpenAPI; não editar manualmente |
| Schema e migrações | `packages/db/src/schema/index.ts`, `packages/db/drizzle/` | Definição Drizzle, migrações `0000`–`0009`, snapshots e scripts de manutenção |
| Operação | `scripts/`, ficheiros `.cmd`, `scripts/migrar-render-env.ps1` | Bootstrap, backup, importação, automação, WhatsApp e atalhos locais |
| Edge function | `supabase/functions/push-lead-to-crm/index.ts` | Recebe lead da landing, grava em `fit90_leads` e envia para o CRM |
| Deploy | `Dockerfile`, `render.yaml`, `.dockerignore` | Build multi-stage, serviço Render `solve-crm-api`, health check `/healthz`, `autoDeploy: true` |

## 4. Realidade de dois backends

| Aspecto | `standalone-server` | `apps/api` |
|---|---|---|
| Estado | **Deployado em produção** | Paralelo, não deployado |
| Linguagem | JavaScript ESM | TypeScript ESM |
| Acesso a dados | `pg` com SQL raw | Drizzle ORM sobre `@workspace/db` |
| Validação | Validações locais nas rotas | Zod via middlewares e schemas gerados |
| Segurança | CSRF assinado, epoch de sessão, fail-closed em produção | `authenticate`/`authorize`, rate limits, logger com redact |
| Testes | `npm test --prefix standalone-server` | `pnpm --filter @workspace/api-server test` |
| Build | Cópia direta para a imagem | `build.mjs` gera `dist/index.mjs` |
| Contrato de dados | DDL no arranque + migrações aplicadas | Schema Drizzle e migrações versionadas |

Riscos documentados e não corrigidos na auditoria:

1. Correções de segurança ou regras de negócio podem precisar de duplicação nos dois backends.
2. O webhook É-kwanza em `apps/api/src/app.ts:112` não usa o processador verificado `apps/api/src/lib/ekwanza-callback.ts`; como `apps/api` não é deployado, o impacto é limitado ao backend paralelo.
3. As tabelas `member_journey_steps` e `member_journey_runs` existem na migração `0009` e no SQL raw da jornada, mas não no schema Drizzle; a representação divergiu.
4. `standalone-server/index.js` usa `DB_SSL_REJECT_UNAUTHORIZED === "true"`, enquanto outras ferramentas usam `!== "false"`; `render.yaml` define explicitamente `"false"` para o pooler Supabase.
5. Estado em memória (rate limits, clientes SSE, cache de epoch de sessão e guards de sincronização) não é partilhado entre instâncias.

## 5. Comunicação entre componentes

### 5.1 Navegador → API

O frontend usa URLs relativas em produção (`VITE_API_URL` vazio no bundle; `Dockerfile` mantém o valor vazio por omissão). Em desenvolvimento, `VITE_API_URL=http://localhost:3000` liga ao backend paralelo.

Não existe uma camada HTTP única: o cliente gerado, os hooks do CRM, o portal e as páginas do backoffice montam cabeçalhos em pontos diferentes (`Authorization: Bearer` com `token`, `portal_token` ou, em recursos específicos, `X-API-Key`). O frontend **não** acede diretamente à base de dados; todas as operações passam pelo backend.

Sessões independentes no mesmo browser:

| Sessão | Chave local | Emissão | Uso |
|---|---|---|---|
| Staff | `token` | login da API | CRM e rotas administrativas |
| Cliente | `portal_token` | verificação OTP via WhatsApp | Portal `/conta` |
| Landing | `samora_user` | contexto da landing | Estado de UI da área pública |

No runtime de produção, `NODE_ENV=production` exige `API_KEY` e `JWT_SECRET`; se faltarem, o processo termina (`process.exit(1)`). As rotas de gestão aplicam `requireRole` com os papéis administrativo, gestão, financeiro e operacional definidos no código.

### 5.2 API → base de dados

`standalone-server/index.js` cria um `Pool` `pg` a partir de `CRM_DATABASE_URL` (com fallback para `DATABASE_URL`) e executa DDL idempotente no arranque para colunas, índices e tabelas que podem faltar em bases antigas — por exemplo `lead_contacts`, `notifications`, `lead_campaigns`, `settings`, `promo_codes` e `promo_usages`. Não usa Drizzle nem importa `packages/*`.

`apps/api` usa `@workspace/db` e `drizzle-orm/node-postgres`, com as migrações em `packages/db/drizzle`. Ambas as stacks apontam para a mesma base Supabase; não existe dependência de cliente serverless.

### 5.3 API → serviços externos

| Serviço | Direção | Finalidade | Notas |
|---|---|---|---|
| É-kwanza / AppyPay | bidirecional | Referências, cobranças GPO, webhooks e reconciliação | Webhooks `/webhooks/ekwanza`; token OAuth2 client-credentials |
| WiPay | bidirecional | Checkout hospedado Multicaixa Express | Webhook com assinatura HMAC verificada em `wipay.js` e `index.js` |
| Cademi | bidirecional | Utilizadores, produtos, entregas e progresso de aulas | Webhook `/api/v1/webhooks/cademi` e job de reentrega |
| WhatsApp Cloud API | bidirecional | OTP do portal, automações, jornada e webhooks de mensagens | Verificação de assinatura e estado de ligação em `whatsapp.js` |
| SamoraFit Studio | entrada | Ingestão de eventos/sync com chave dedicada | Rotas registadas por `studio-integration.js` |
| Supabase / Fit90 | bidirecional | `fit90_leads` → CRM e gravação de leads da landing | Edge function e job de varrimento no `standalone-server` |
| Render | saída/entrada | Deploy, `RENDER_EXTERNAL_URL`, self-ping `/healthz` | `render.yaml` com `autoDeploy: true` |
| Cloudflare Tunnel | saída | Exposição local dos atalhos Windows | Não é usado pelo deploy |
| Pay4All | — | `apps/web/src/landing/services/pay4all.ts` | Implementação simulada; código real comentado |

### 5.4 Server-to-server e tempo real

- `supabase/functions/push-lead-to-crm` envia `POST /api/v1/leads` com `X-API-Key` e atualiza `fit90_leads`.
- O job Fit90 no `standalone-server` lê linhas com `pushed=false` e faz `PATCH` ao Supabase após criar a lead no CRM.
- Webhooks de É-kwanza, WiPay, WhatsApp e Cademi atualizam pagamentos, mensagens e entregas; as respostas são emitidas aos clientes do browser por SSE em `/api/v1/payments/stream`.

## 6. Dependências

```text
apps/web ──► @workspace/api-client-react ──► (tipos) @workspace/api-zod
   │                    │
   │                    └──► definido por @workspace/api-spec/openapi.yaml
   └──► react, wouter, @tanstack/react-query, tailwindcss, jspdf

apps/api ──► @workspace/db ──► drizzle-orm/node-postgres ──► pg
   │              └──► src/schema/index.ts + drizzle/*.sql
   ├──► @workspace/api-zod (Zod)
   └──► express, jsonwebtoken, cookie-parser, bcryptjs, pino, ws, zod

standalone-server ──► express, cors, pg, jsonwebtoken, bcryptjs
   └──► SQL raw (sem drizzle e sem dependências de packages/*)

supabase/functions/push-lead-to-crm ──► fetch(CRM_API_URL)

@workspace/api-spec ──► orval ──► api-client-react + api-zod  (geração)
```

Não foram detetadas dependências circulares: `packages/*` não importa `apps/*`. As defesas de supply-chain do `pnpm-workspace.yaml` (`minimumReleaseAge`, `trustPolicy: no-downgrade`, `blockExoticSubdeps`, `onlyBuiltDependencies` e `overrides`) fazem parte da configuração de instalação e não devem ser desativadas sem revisão.

## 7. Jobs em segundo plano

Todos os jobs abaixo vivem no processo `standalone-server/index.js` e usam `setInterval` com guards locais para evitar execuções sobrepostas.

| Job | Gatilho / intervalo | Ação |
|---|---|---|
| Limpeza de contadores de rate limit | 5 min e 10 min | Limpa mapas em memória |
| Keep-alive | `SELF_PING_INTERVAL_MS`, por omissão 10 min, quando `SELF_PING_URL`/`RENDER_EXTERNAL_URL` existe | GET `/healthz` à URL pública |
| Expiração de pagamentos | `EXPIRY_INTERVAL_MS` (em `render.yaml`: 1 800 000 ms) | Marca pendentes expirados como `expirado` |
| Confirmação WiPay | `WIPAY_CONFIRM_INTERVAL_MS` (por omissão 30 min) | Confirma pagamentos pendentes guardados com `wipay_id` |
| Auto-sync É-kwanza | `AUTOSYNC_INTERVAL_MS` (em `render.yaml`: 900 000 ms) | Rede de segurança para webhooks perdidos; ignora pagamentos WiPay |
| Reentrega Cademi | `CADEMI_RETRY_INTERVAL_MS` (em `render.yaml`: 120 000 ms) | Reenvia entregas confirmadas sem acesso verificado, com teto de tentativas |
| Varrimento Fit90 | `FIT90_SYNC_INTERVAL_MS` (em `render.yaml`: 900 000 ms) | `fit90_leads` → `leads`, idempotente por `external_id` |
| Fila de automações | `AUTOMATION_TICK_MS` (em `render.yaml`: 60 000 ms) | Processa eventos persistidos com retry/backoff |
| Jornada do membro | `MEMBER_JOURNEY_TICK_MS` (em `render.yaml`: 60 000 ms) | Envia passos devidos; falhas transitórias são reagendadas com backoff exponencial |
| Higiene das automações | `AUTOMATION_HYGIENE_MS` (por omissão 24 h; primeira execução após 15 s) | Semeia regras e cria eventos recorrentes |

Como o estado é local ao processo, várias instâncias não partilham estes guards nem os clientes SSE.

## 8. Mapa de integrações

```text
Landing / Fit90 ──► Supabase fit90_leads ──┬─► Edge Function push-lead-to-crm ──► CRM
                                           └─► job Fit90 no standalone ─────────► CRM

Cliente ──► Portal /conta ──► OTP WhatsApp ──► sessão portal_token
Cliente ──► checkout ──► É-kwanza / WiPay ──► webhook ──► payments ──► Cademi

Equipa ──► /admin ──► standalone-server ──► leads, customers, planos, promoções
                                  ├──► automações ──► WhatsApp Cloud API
                                  ├──► jornada ────► WhatsApp Cloud API
                                  └──► Studio ─────► sync/events/overview
```

## 9. Limites conhecidos

- CI versionada em `.github/workflows/ci.yml` (typecheck, testes e build); não existe gate de lint obrigatório.
- `pnpm run build` exige `PORT` e `BASE_PATH`; sem eles falha antes do build (comportamento pré-existente).
- O bundle do frontend gera aviso de chunk superior a 500 kB; é aviso, não erro.
- Documentação antiga descreve OVG/catraca, contagens de ficheiros desatualizadas e baseline de testes antigo; foi preservada e não é fonte de verdade.
- `packages/db/run-migration.js` (duplicado byte-idêntico de `run-migration.cjs`) foi removido; as outras variantes one-off de push/fix foram mantidas por não haver confirmação de que não são usadas em recuperações pontuais.
- `docs/cliente/` e `docs/tecnica/` permanecem como documentação histórica; a arquitetura atual é a deste documento e a auditoria em `docs/AUDIT_REPORT.md`.

## 10. Referências

- [`docs/AUDIT_REPORT.md`](AUDIT_REPORT.md) — auditoria integral e baseline.
- [`docs/PROJECT_STRUCTURE.md`](PROJECT_STRUCTURE.md) — árvore e convenções.
- [`docs/MODULES.md`](MODULES.md) — responsabilidade de cada módulo.
- [`docs/CHANGELOG.md`](CHANGELOG.md) — alterações desta intervenção documental.
