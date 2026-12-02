# Estrutura do repositório

> **Documento canónico.** Fonte da auditoria: [`docs/AUDIT_REPORT.md`](AUDIT_REPORT.md) (2026-11-25).

Este documento descreve a árvore versionada e os ficheiros ignorados/gerados. A contagem de referência é de **360 ficheiros versionados** no baseline (`git ls-files`, HEAD `dfac6d7`). Os documentos canónicos criados nesta intervenção ainda não estão commitados e, por isso, não entram nessa contagem.

## 1. Árvore de diretórios

```text
.
├── .github/
│   ├── workflows/ci.yml               (typecheck, testes e build)
│   ├── dependabot.yml                 (actualizações semanais)
│   ├── CODEOWNERS                     (responsável por revisão)
│   ├── pull_request_template.md
│   └── ISSUE_TEMPLATE/                (bug, feature, config)
├── .agents/
│   └── skills/impeccable/scripts/data/
│       ├── font-index-failures.json
│       └── font-index.json
├── .claude/
│   └── settings.local.json
├── .dockerignore
├── .editorconfig                      (utf-8, LF, 2 espaços; CRLF em .cmd)
├── .env.example
├── .gitignore
├── .impeccable/
│   └── critique/                      (artefactos de revisão de UI, 2 .md)
├── .npmrc
├── CHANGELOG.md                       (histórico funcional do produto; registo documental em docs/CHANGELOG.md)
├── CODE_OF_CONDUCT.md                 (regras de convivência)
├── Dockerfile
├── LICENSE                            (MIT, conforme package.json)
├── README.md
├── apps/
│   ├── api/                           (backend paralelo, NÃO deployado)
│   │   ├── build.mjs
│   │   ├── fix-password.mjs
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   ├── vitest.config.ts
│   │   └── src/
│   │       ├── app.ts
│   │       ├── index.ts
│   │       ├── __tests__/             (auth, customers, ekwanza, health, payments,
│   │       │                          plans, portal, promos, security-regression, setup)
│   │       ├── middlewares/           (auth, error, portal-auth, rate-limit, validate)
│   │       ├── routes/                (23 ficheiros .ts; ver docs/MODULES.md)
│   │       └── lib/                   (11 ficheiros .ts; ver docs/MODULES.md)
│   └── web/                           (frontend React/Vite)
│       ├── components.json
│       ├── dev.ps1
│       ├── index.html
│       ├── package.json
│       ├── public/                    (favicon.svg, robots.txt, logos PNG)
│       ├── tsconfig.json
│       ├── vite.config.ts
│       └── src/
│           ├── App.tsx
│           ├── main.tsx
│           ├── index.css
│           ├── components/            (error-boundary.tsx, ui/toast, toaster, tooltip)
│           ├── hooks/                 (use-api, use-auth, use-notifications, use-toast)
│           ├── lib/                   (api, marca, random, relatorios, utils, xlsx)
│           ├── landing/               (FitStudio, LandingLayout, Login, context/,
│           │                          hooks/, layout/, legal/, sections/, services/,
│           │                          ui/)
│           └── portal/                (ContaLogin, MinhaConta, Pagamentos, PortalShell,
│                                        Recibo, api.ts)
├── docs/
│   ├── AUDIT_REPORT.md                (ainda não versionado; fonte da auditoria)
│   ├── CHANGELOG.md                   (novo nesta intervenção)
│   ├── MODULES.md                     (novo nesta intervenção)
│   ├── GOVERNANCE.md                  (papéis, branching, gates e mudanças)
│   ├── PROJECT_STRUCTURE.md           (novo nesta intervenção)
│   ├── API.md                         (novo nesta intervenção)
│   ├── AUTHENTICATION.md              (novo nesta intervenção)
│   ├── CONFIGURATION.md               (novo nesta intervenção)
│   ├── CONTRIBUTING.md                (novo nesta intervenção)
│   ├── DEPLOYMENT.md                  (novo nesta intervenção)
│   ├── INSTALLATION.md                (novo nesta intervenção)
│   ├── SECURITY.md                    (novo nesta intervenção)
│   ├── TESTING.md                     (novo nesta intervenção)
│   ├── TROUBLESHOOTING.md             (novo nesta intervenção)
│   ├── architecture.md                (canónico; minúsculas, sem ARCHITECTURE.md)
│   ├── database.md                    (canónico; minúsculas, sem DATABASE.md)
│   ├── workflows.md                   (canónico; minúsculas, sem WORKFLOWS.md)
│   ├── INTEGRACAO-SAMORAFIT-STUDIO.md (integração Studio)
│   ├── archive/                       (documentação histórica; ver secção abaixo)
│   │   ├── README.md                  (índice do arquivo)
│   │   ├── ENTREGA-SAMORAFIT.md
│   │   ├── PRODUCTION_READINESS_AUDIT.md
│   │   ├── REPOSITORY_CLEANUP_REPORT.md
│   │   ├── REPOSITORY_FILE_CLASSIFICATION.md
│   │   ├── BASELINE_REPORT.md
│   │   ├── TEST_BASELINE.md
│   │   ├── REPOSITORY_ARCHITECTURE.md
│   │   └── repository-structure.md
│   ├── cliente/                       (5 manuais de utilização)
│   └── tecnica/                       (manuais técnicos anteriores, incl. ARQUITETURA.md
│                                        e RUNBOOK.md; preservados, não canónicos)
├── iniciar-crm.cmd
├── iniciar-tunnel.cmd
├── migrar-render-env.cmd
├── package.json                       (workspace raiz: build, typecheck, typecheck:libs)
├── packages/
│   ├── api-client-react/
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── src/
│   │       ├── custom-fetch.ts
│   │       ├── index.ts
│   │       └── generated/             (api.ts, api.schemas.ts — gerado)
│   ├── api-spec/
│   │   ├── openapi.yaml
│   │   ├── orval.config.ts
│   │   └── package.json               (script codegen)
│   ├── api-zod/
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── src/
│   │       ├── index.ts
│   │       └── generated/             (api.ts + 111 ficheiros em types/ — gerado)
│   └── db/
│       ├── drizzle.config.ts
│       ├── package.json               (scripts push e push-force)
│       ├── tsconfig.json
│       ├── drizzle/                   (0000–0009 .sql, meta/ com snapshots e _journal.json)
│       ├── src/
│       │   ├── index.ts
│       │   └── schema/index.ts        (schema Drizzle)
│       └── *.cjs / *.mjs              (seeds, fix-ups e migrações one-off)
├── pnpm-lock.yaml
├── pnpm-workspace.yaml                (apps/*, packages/*, scripts; defesas supply-chain)
├── render.yaml                        (serviço solve-crm-api, healthz, autoDeploy)
├── scripts/
│   ├── package.json                   (scripts operacionais)
│   ├── backup-database.mjs            (backup Postgres/Supabase; alias backup-db)
│   ├── bootstrap-db.mjs
│   ├── check-whatsapp-readiness.mjs
│   ├── configure-automation.mjs
│   ├── create-whatsapp-templates.mjs
│   ├── import-leads.mjs
│   ├── push-schema.mjs
│   └── migrar-render-env.ps1
├── standalone-server/                 (API de produção)
│   ├── index.js                       (entrypoint do Docker: node index.js)
│   ├── portal.js
│   ├── studio-integration.js
│   ├── automation.js
│   ├── journey.js
│   ├── whatsapp.js
│   ├── wipay.js
│   ├── package.json                   (apenas script test)
│   ├── package-lock.json
│   ├── public/
│   │   └── pay-widget.js
│   └── tests/
│       ├── modules.test.mjs
│       ├── security.test.mjs
│       ├── studio.test.mjs
│       └── harnesses/                 (admin-guard, audit-log, csrf, headers-cors,
│                                        login-timing, promo-schema, public-lookup,
│                                        sessao-reset, webhook-ekwanza)
├── supabase/
│   ├── .env.supabase.example
│   ├── config.toml
│   ├── migrations/
│   │   └── 0001_fit90_leads.sql
│   └── functions/
│       └── push-lead-to-crm/index.ts
├── tsconfig.base.json
└── tsconfig.json
```

## 2. Finalidade dos diretórios e ficheiros

| Caminho | Finalidade |
|---|---|
| `apps/web/` | Landing, portal do cliente e backoffice; build de produção em `apps/web/dist/public` |
| `apps/api/` | Backend TypeScript paralelo com Drizzle e Vitest; desenvolvimento/teste, não deployado |
| `packages/api-spec/` | `openapi.yaml` e configuração Orval; `pnpm --filter @workspace/api-spec codegen` regenera clientes |
| `packages/api-zod/` | Schemas Zod gerados (111 ficheiros versionados em `src/generated/types/`) |
| `packages/api-client-react/` | Cliente React Query gerado e `custom-fetch.ts` |
| `packages/db/` | Schema Drizzle, migrações `0000`–`0009`, seeds e scripts de reparação de dados |
| `scripts/` | Bootstrap/backup de BD (`backup-db`), importação de leads, configuração de automações e WhatsApp |
| `standalone-server/` | Runtime de produção, módulos, widget de pagamento e testes |
| `supabase/` | Edge function, migração `fit90_leads` e configuração local do Supabase CLI |
| `docs/` | Documentação canónica na raiz; documentação histórica em `docs/archive/`, `docs/cliente/` e `docs/tecnica/` |
| `.github/` | CI (`workflows/ci.yml`), Dependabot, CODEOWNERS, templates de issue e PR |
| `.editorconfig` | Convenções de codificação: UTF-8, LF, 2 espaços, CRLF apenas em `.cmd` |
| `LICENSE`, `CODE_OF_CONDUCT.md` | Licença MIT declarada no `package.json` e regras de convivência |
| `.agents/`, `.claude/`, `.impeccable/` | Artefactos de ferramentas de apoio; mantidos intactos |
| `Dockerfile`, `render.yaml`, `.dockerignore` | Definição do build e do serviço em produção |
| `.env.example`, `supabase/.env.supabase.example` | Únicos templates `.env*` versionados, ambos com placeholders; nenhum valor real |
| `pnpm-lock.yaml`, `standalone-server/package-lock.json` | Lockfiles; o `pnpm-lock.yaml` foi actualizado apenas para remover dependências directas do Neon e adicionar `pg` em `apps/api` |
| `package.json`, `tsconfig*.json`, `pnpm-workspace.yaml` | Configuração do workspace e do TypeScript |
| `iniciar-crm.cmd`, `iniciar-tunnel.cmd`, `migrar-render-env.cmd` | Atalhos Windows para arranque local/túnel/migração de environment |
| `CHANGELOG.md` na raiz | Histórico funcional do produto; sofreu apenas duas correções de caminho nesta intervenção |

## 3. Convenções observadas

- **Workspace pnpm:** `apps/*`, `packages/*` e `scripts`; nomes de pacote `@workspace/*`. Catálogo centraliza versões em `pnpm-workspace.yaml`.
- **Runtime de produção:** JavaScript ESM em `standalone-server/`, com SQL raw e DDL idempotente no arranque. Não importa `packages/*`.
- **Backend paralelo:** TypeScript ESM em `apps/api/`, com Drizzle, Zod e middlewares em `src/middlewares/`.
- **Contrato gerado:** `openapi.yaml` → Orval → `api-client-react` e `api-zod`. Ficheiros em `src/generated/` não devem ser editados à mão.
- **Migrações:** `packages/db/drizzle/0000`–`0009` com `meta/` e `_journal.json`; scripts `.cjs` one-off são ferramentas de recuperação e não devem ser removidos sem confirmação.
- **Testes:** `standalone-server/tests/*.test.mjs` com `node --test`; `apps/api/src/__tests__/*.test.ts` com Vitest.
- **Configuração:** variáveis em `.env` local (ignorado) e segredos no Render (`sync: false`); `PORT` e `BASE_PATH` obrigatórios para Vite. A base de produção é Supabase; não existe Neon nem dependência `@neondatabase/serverless` directa.
- **Governança:** papéis, branching, gates e registo de decisões em `docs/GOVERNANCE.md`; `.github/CODEOWNERS` identifica o revisor; `.github/dependabot.yml` propõe actualizações semanais. Nenhum commit é criado sem pedido explícito.
- **Documentação:** `docs/AUDIT_REPORT.md` é a fonte de verdade; documentos antigos com OVG/catraca ou contagens 316/346 foram movidos para `docs/archive/` e não são canónicos. `docs/tecnica/` e `docs/cliente/` foram mantidos no local original porque mensagens de erro em `standalone-server/index.js` referenciam `docs/tecnica/10-SEGURANCA.md`. `docs/INTEGRACAO-SAMORAFIT-STUDIO.md` também mantém o caminho: é citado na interface em `apps/web/src/App.tsx`.
- **Arquivo documental:** só arquivar um documento quando for point-in-time, tiver substituto canónico e não tiver consumidor em código/build. Exigir nota de estado no início, links relativos corrigidos e entrada em `docs/archive/README.md`; nunca apagar o original sem confirmação.
- **Responsabilidade por área:** cada pasta tem um papel definido na secção 2. Alterações que cruzem duas áreas devem ser revistas pelos responsáveis das áreas envolvidas; em caso de dúvida, prevalece a área de runtime (`standalone-server/`) e o princípio de preservação do comportamento.
- **Janelas de mudança:** alterações documentais e estruturais atualizam `docs/CHANGELOG.md`; alterações funcionais atualizam o `CHANGELOG.md` da raiz. Não criar tags, versões de release nem entradas funcionais artificiais apenas para fechar uma entrega.
- **Windows:** os ficheiros canónicos `docs/architecture.md`, `docs/database.md` e `docs/workflows.md` estão em minúsculas. Não criar variantes em maiúsculas: o sistema de ficheiros é case-insensitive.

## 4. Ficheiros redundantes preservados

- `packages/db/run-migration.js` foi removido: era byte-idêntico a `run-migration.cjs` e não existia qualquer referência interna ao sufixo `.js`. `run-migration.cjs` continua a ser o caminho documentado.
- Variantes próximas também foram mantidas: `push-schema.cjs`/`.mjs`, `fix-encoding.cjs`/`fix-encoding2.cjs` e `fix-pw.cjs`/`fix-pw-bcrypt.cjs`.

## 5. Outputs gerados e ignorados

Não fazem parte das contagens versionadas:

- `node_modules/` — dependências instaladas.
- `dist/`, `*.tsbuildinfo`, `out-tsc/`, `tmp/`, `coverage/` — build e cache TypeScript.
- `.env*` (exceto `.env.example`) — configuração local com valores reais.
- `supabase/.temp/`, `tools/` — binários e temporários do Supabase CLI.
- `apps/web/dist/public` — output do Vite copiado pelo `Dockerfile` para `standalone-server/public`.
- Ficheiros de diagnóstico locais e outputs de scripts fora da árvore versionada.

Existe CI versionada em `.github/workflows/ci.yml`, com `pnpm install --frozen-lockfile`, `npm ci --prefix standalone-server`, typecheck, testes e build. Não existe script `lint` obrigatório na raiz; os scripts de verificação disponíveis são `test`, `test:standalone`, `test:api`, `typecheck`, `build` e `verify`.

## 6. Regras para adicionar novas pastas

1. Só criar uma pasta quando existir um grupo de ficheiros com a mesma responsabilidade e pelo menos dois elementos, ou quando uma convenção do framework a exigir.
2. Em `apps/web/src/`, seguir a separação já existente: `components/`, `hooks/`, `lib/`, `landing/`, `portal/`. Novas áreas da UI devem ser subpastas de `landing/` ou `portal/` quando pertencerem a esses fluxos.
3. Em `apps/api/src/`, rotas em `routes/`, middleware em `middlewares/`, lógica de integração em `lib/` e testes em `__tests__/`.
4. Em `standalone-server/`, novos módulos de runtime devem ser ficheiros `.js` no próprio directório e registados em `index.js`; testes em `tests/`.
5. Documentação nova e canónica vai directamente para `docs/`; documentação histórica vai para `docs/archive/` com uma nota de estado no início.
6. Não criar `docs/ARCHITECTURE.md`, `docs/DATABASE.md` ou `docs/WORKFLOWS.md` em Windows: os caminhos canónicos já existem em minúsculas.

## 7. Regras para adicionar novos ficheiros

- Usar nomes descritivos e o sufixo da tecnologia: `.tsx` para componentes React, `.ts` para lógica TypeScript, `.mjs`/`.cjs` para scripts Node, `.test.mjs`/`.test.ts` para testes.
- Componentes React: `PascalCase.tsx`; hooks e utilitários: `kebab-case.ts`; rotas do `apps/api`: `kebab-case.ts` com sufixo funcional claro.
- Não duplicar um ficheiro existente com outra extensão sem uma razão documentada (ex.: `run-migration.js` foi removido por ser idêntico a `run-migration.cjs`).
- Ao adicionar um ficheiro referenciado por configuração, actualizar `Dockerfile`, `render.yaml`, `vite.config.ts`, `tsconfig*.json` ou `package.json` apenas quando a referência existir.
- Ao mover um ficheiro, procurar todas as referências antes da movimentação e atualizar imports, scripts e documentação no mesmo conjunto de alterações.

## 8. Exemplos de organização de novos módulos

```text
Novo módulo de domínio na API TypeScript:
apps/api/src/routes/exemplo-modulo.ts        rotas HTTP
apps/api/src/lib/exemplo-modulo.ts            regras e integrações
apps/api/src/__tests__/exemplo-modulo.test.ts testes Vitest
(depois registar a rota em apps/api/src/routes/index.ts)

Novo módulo no runtime de produção:
standalone-server/exemplo-modulo.js           lógica isolada
standalone-server/tests/exemplo.test.mjs      testes com node --test
(depois importar e registar em standalone-server/index.js)

Nova área da interface:
apps/web/src/landing/exemplo/                 componentes da landing
apps/web/src/portal/exemplo/                  componentes do portal do cliente
```

Estes exemplos são padrões de localização, não funcionalidades existentes. Nenhum módulo `exemplo-*` existe actualmente no repositório.
