# Relatório de Auditoria Integral do Repositório

Data da auditoria: 2026-11-25.
Branch onde a auditoria foi iniciada: `audit/restructure-docs`; limpeza executada na branch `cleanup/audit-2026-11-25` (a partir de `main`, sem commits).
HEAD auditado: `dfac6d7` — `fix(pagamentos): confirma wipay sem conciliacao manual`.
Base: leitura directa do código, `git ls-files` (360 ficheiros versionados) e execução dos comandos de validação existentes.

## 1. Estado inicial

O repositório tinha três ficheiros modificados e não commitados, todos preservados integralmente durante a auditoria:

| Ficheiro | Natureza das alterações do utilizador |
|---|---|
| `standalone-server/index.js` | Adiciona `POST /api/v1/member-journey/runs/:id/retry` |
| `standalone-server/journey.js` | Backoff exponencial, classificação de falhas permanentes/transitórias, `retryRun()` |
| `standalone-server/tests/modules.test.mjs` | Três testes cobrindo o novo comportamento |

No início da auditoria não existiam ficheiros novos não rastreados fora de diretórios ignorados. A branch `main` e os remotos não foram alterados. A criação posterior de documentação canónica e de `docs/archive/` está descrita em §8.

## 2. Tecnologias e arquitetura identificadas

- **Monorepo pnpm**: `apps/web`, `apps/api`, `packages/*`, `scripts`.
- **Frontend**: React 19 + TypeScript + Vite 7 + Tailwind 4 + React Query + wouter.
- **Backend em produção**: `standalone-server/index.js` — Express + `pg`, SQL raw, monólito com rotas, jobs, SSE e webhooks.
- **Backend paralelo (não usado pelo Docker)**: `apps/api` — Express + TypeScript + Drizzle + Zod + Vitest.
- **Base de dados**: PostgreSQL (Supabase no deploy atual, pooler transacional); schema Drizzle versionado em `packages/db` e DDL adicional criado no arranque pelo servidor standalone.
- **Integrações**: É-kwanza/AppyPay, WiPay, Cademi, WhatsApp Cloud API, SamoraFit Studio, Supabase/Fit90.
- **Deploy**: Render (`render.yaml`) com `Dockerfile` multi-stage; health check `/healthz`; `autoDeploy: true`.
- **Sem CI/CD versionado**: não existe `.github/workflows`; não existe script `lint` nem script `test` na raiz.
- **Sem funcionalidade OVG/catraca activa no código actual**; restam apenas referências históricas em documentação antiga.

### Prova de qual backend corre em produção

`Dockerfile` compila apenas `apps/web` e copia `standalone-server/` para a imagem final (`CMD ["node", "index.js"]`). `render.yaml` aponta para esse Dockerfile. `apps/api` não é copiado nem iniciado pela imagem.

## 3. Estrutura actual (topo)

```text
apps/web/                 React/Vite: landing, portal do cliente, backoffice CRM
apps/api/                 API TypeScript paralela (dev/test; não é o runtime do Docker)
packages/db/              Schema Drizzle, migrações 0000–0009, seeds e scripts DB
packages/api-spec/        openapi.yaml + configuração Orval
packages/api-zod/         Schemas Zod gerados (111 ficheiros versionados)
packages/api-client-react/ Cliente React Query gerado
scripts/                  Tarefas operacionais (BD, WhatsApp, importação, Render)
standalone-server/        API de produção + testes + public/pay-widget.js
supabase/                 Edge function push-lead-to-crm e config.toml
docs/                     Documentação técnica e manuals de cliente
Root: Dockerfile, render.yaml, .env.example, tsconfig*, pnpm*, .cmd de arranque
```

## 4. Classificação dos ficheiros

### A. Essenciais (preservar sem alteração)
- `standalone-server/index.js`, `portal.js`, `studio-integration.js`, `automation.js`, `journey.js`, `whatsapp.js`, `wipay.js`, `public/pay-widget.js`.
- `apps/web/src/**`, `apps/web/index.html`, `apps/web/vite.config.ts`.
- `packages/db/src/schema/index.ts`, `packages/db/drizzle/**` (inclui `meta/` e `_journal.json`).
- `pnpm-lock.yaml`, `standalone-server/package-lock.json`, `Dockerfile`, `render.yaml`, `.env.example`, `.npmrc`, `tsconfig*.json`.
- `scripts/*.mjs`, `supabase/functions/**`.
- Testes: `standalone-server/tests/**`, `apps/api/src/__tests__/**`.

### B. Necessários (ferramentas/automação)
- `.agents/**`, `.claude/**`, `.impeccable/**`, `scripts/migrar-render-env.ps1`, ficheiros `.cmd`, documentação histórica de entrega/auditoria.
- Código gerado versionado (`packages/api-client-react/src/generated`, `packages/api-zod/src/generated`) — faz parte do contrato e do build; não editar manualmente.

### C. Redundantes (identificados, **não eliminados**)
- `packages/db/run-migration.cjs` e `packages/db/run-migration.js` eram byte-idênticos (mesmo SHA-256). Não existia qualquer referência interna a `.js`; o duplicado foi removido na limpeza final (secção 9).
- Variantes próximas: `push-schema.cjs`/`.mjs`, `fix-encoding.cjs`/`fix-encoding2.cjs`, `fix-pw.cjs`/`fix-pw-bcrypt.cjs`. Mantidas: podem ser comandos de recuperação pontuais.

### D. Temporários / gerados localmente (ignorados pelo Git; não versionados)
- `node_modules/`, `dist/`, `*.tsbuildinfo`, `.env`, `supabase/.temp/`, `tools/`.
- `apps/web/dist/public` é o output que o Dockerfile copia para `standalone-server/public`.

### E. Obsoletos (documentação desatualizada, **não eliminada**)
- `docs/archive/ENTREGA-SAMORAFIT.md`, `docs/archive/PRODUCTION_READINESS_AUDIT.md`, `docs/archive/REPOSITORY_CLEANUP_REPORT.md`, `docs/archive/REPOSITORY_FILE_CLASSIFICATION.md`, `docs/archive/BASELINE_REPORT.md`, `docs/archive/REPOSITORY_ARCHITECTURE.md`, `docs/archive/TEST_BASELINE.md`, `docs/tecnica/00-VISAO-GERAL.md`, `docs/tecnica/01-CRM-ADMIN.md`, `docs/tecnica/04-PORTAL-CLIENTE.md`, `docs/tecnica/06-DEPLOY-OPERACAO.md`, `docs/tecnica/07-BASE-DADOS.md`, `docs/tecnica/09-WORKFLOW-GAP.md`, `docs/tecnica/RUNBOOK.md`, `docs/cliente/**`. `docs/workflows.md` e `README.md` foram reescritos; as referências antigas a OVG/catraca e a `sincronizar-ovg.cmd` foram removidas.
- `docs/archive/repository-structure.md` refere 316 ficheiros e scripts removidos.
- Foram mantidos, exceto `run-migration.js`: a remoção dos restantes não é necessária ao funcionamento e a sua utilização por pessoas/processos externos não foi comprovada.

### F. Suspeitos (mantidos intactos)
- `apps/web/src/landing/services/pay4all.ts` — implementação de checkout ainda simulada (URL mock); não alterar sem decisão de negócio.
- `standalone-server/public/pay-widget.js` — usa `X-API-Key: ""` e faz scraping do perfil Cademi; é integração externa em produção.
- `.claude/settings.local.json` com caminho absoluto local e `.impeccable/critique/**` — artefactos de ferramentas, versionados; não remover sem confirmação.
- `render.yaml` com `DB_SSL_REJECT_UNAUTHORIZED=false` — decisão explícita de operação com pooler Supabase; documentada, não alterada.

## 5. Problemas encontrados (sem correção automática)

| # | Problema | Impacto | Acção tomada |
|---|---|---|---|
| 1 | Duas implementações do mesmo domínio (`standalone-server` e `apps/api`) | Risco de drift de rotas/regras; corrections podem precisar de duplicação | Documentado; nenhuma fusão executada |
| 2 | Documentação antiga com OVG/catraca, contagens 316/346 e links quebrados | Confusão operacional | Novo conjunto de documentos canónicos; antigos preservados |
| 3 | Tabelas `member_journey_steps`/`member_journey_runs` existem na migração `0009` e em SQL raw, mas não no schema Drizzle | Divergência de representação | Documentado; schema não alterado |
| 4 | `standalone-server/index.js` usa `DB_SSL_REJECT_UNAUTHORIZED === "true"`, enquanto outras ferramentas usam `!== "false"` | Comportamento TLS inconsistente | Documentado; não alterado (config de produção sensível) |
| 5 | Webhook É-kwanza da API TypeScript em `app.ts:112` não usa o processador verificado `ekwanza-callback.ts` | Risco de segurança na API paralela (não deployada) | Documentado; não alterado |
| 6 | Estado em memória (rate limits, SSE, epoch de sessão, guards de sync) | Não partilhado entre instâncias | Documentado |
| 7 | `/dashboard` link no header da landing sem rota correspondente | Navegação cai no fallback "Página não encontrada" | Documentado; não alterado (comportamento visível do utilizador) |
| 8 | Cart checkout e modal de termos sem dispatch activo na UI | Código dormant mas seguro | Documentado |
| 9 | Chunk do frontend > 500 kB | Aviso de build, não erro | Documentado |
| 10 | `pnpm build` exige `PORT` e `BASE_PATH` | Falha em ambiente limpo sem essas variáveis | Documentado; commando de build correto registado |
| 11 | Sem lint e sem CI versionados | Sem gate automático de qualidade | Documentado; nenhum pipeline criado |

## 6. Riscos de reorganização

Mover ou renomear qualquer ficheiro de `standalone-server`, `apps/web`, `apps/api` ou `packages/*` exigiria actualizar imports, configuração de build, Dockerfile e testes. Como a prioridade absoluta é preservar 100% do comportamento e dos workflows, **nenhum ficheiro de código foi movido ou renomeado**. Na limpeza final (secção 9) foram eliminados apenas duplicados/órfãos confirmados; a reorganização estrutural permanece documental.

## 7. Resultados das verificações (antes de qualquer alteração)

| Verificação | Comando | Resultado |
|---|---|---|
| Testes standalone | `npm test --prefix standalone-server` | 31/31 passaram |
| Testes API (padrão) | `pnpm --filter @workspace/api-server test` | 125/125 passaram, 9 suites |
| Testes API (hookTimeout) | `pnpm --filter @workspace/api-server exec vitest run --hookTimeout=60000` | 125/125 passaram, 9 suites |
| Typecheck | `pnpm run typecheck` | OK |
| Build | `pnpm run build` sem `PORT`/`BASE_PATH` | Falha (configuração exigida por `vite.config.ts`) — pré-existente |
| Build | `$env:PORT='5173'; $env:BASE_PATH='/'; pnpm run build` | OK (com aviso de chunk > 500 kB) |
| Lint | — | Não configurado |
| CI | — | Não existe |

Os documentos `docs/archive/TEST_BASELINE.md` e `docs/archive/BASELINE_REPORT.md` registam valores antigos (25 testes standalone e timeout no hook do Vitest); esses valores **não** reflectem a execução actual acima.

## 8. Reorganização física subsequente

Em 2026-11-25, oito documentos históricos foram movidos para `docs/archive/` e todas as referências relativas foram actualizadas. Nenhum ficheiro de código, configuração, teste, lockfile, migration, script ou workflow foi movido: os caminhos são referenciados por imports, Dockerfile, scripts ou mensagens de erro da API, pelo que a sua movimentação exigiria alterações funcionais. O detalhe está em [`CHANGELOG.md`](CHANGELOG.md) e [`PROJECT_STRUCTURE.md`](PROJECT_STRUCTURE.md).

## 9. Limpeza final executada

Na branch `cleanup/audit-2026-11-25`, com snapshot prévio e sem commits, foram removidos apenas itens com inutilidade confirmada:

| Categoria | Itens | Risco | Resultado |
|---|---|---|---|
| Duplicado exato | `packages/db/run-migration.js` | Médio | Removido; `.cjs` mantido como caminho documentado |
| Componente/hook órfão | `CTAFinal.tsx`, `useScrollProgress.ts` | Baixo | Removidos após limpeza dos últimos imports |
| Artefactos ignorados | `tsconfig.tsbuildinfo`, `supabase/.temp/linked-project.json`, `tools/` vazio | Baixo | Removidos; regeneráveis |
| Imports/locais | 20+ ficheiros em `apps/api`, `apps/web`, `standalone-server` | Baixo | Removidos/renomeados sem alterar contratos |
| Documentação | `README.md`, `docs/*.md`, `docs/tecnica/*.md`, `iniciar-crm.cmd` | Baixo | Atualizada para o estado real |

Não alterados: dependências/lockfiles, migrations, configs de deploy, rotas, autenticação, integrações, contratos de API e comportamento funcional. O endpoint de diagnóstico `GET /api/v1/debug/egress-ip`, o mock Pay4All e as duas stacks paralelas foram deliberadamente preservados e permanecem como recomendações de decisão separada.

Uma verificação estrita adicional (`--noUnusedLocals --noUnusedParameters`) encontrou resíduos sem uso real. Foram corrigidos: estado `syncMsg` e props `userName` em `App.tsx`; imports mortos em `routes/whatsapp.ts`; `testData` renomeado para `_testData` em `automation-engine.ts`; método privado `requestWithAuth` e binding `operationStatus` em `ekwanza.ts`; `WHATSAPP_API_KEY`/`apiKey` e parâmetros ignorados renomeados para `_to`/`_previewUrl`/`_status` em `lib/whatsapp.ts`. A remoção da chave antiga do WhatsApp está alinhada com `.env.example`, que já a identifica como não usada pelo webhook atual.

Validação final executada com sucesso: `pnpm run typecheck`; `npm test --prefix standalone-server` (31/31); `pnpm --filter @workspace/api-server exec vitest run --hookTimeout=60000` (125/125); build com `PORT=5173` e `BASE_PATH=/` (avisos pré-existentes de sourcemap em `tooltip.tsx` e chunk > 500 kB). A verificação estrita restante reporta apenas `merchantId`/`merchantRegisterNumber` em `ekwanza.ts` (config documentada em `.env.example`) e `PAY4ALL_API_URL`/`PAY4ALL_API_KEY`/`data` em `pay4all.ts` (mock com implementação real comentada). Todos foram mantidos por decisão de risco; `tsconfig.base.json` continua com `noUnusedLocals: false`.

## 10. Follow-up na branch `reestruturaçã`

Este relatório continua a ser a fonte da auditoria de 2026-11-25. As secções 2, 5 e 7 descrevem o estado **antes** do follow-up abaixo, que não foi commitado:

- **Lacuna 11 (sem CI/lint)** parcialmente resolvida: adicionada CI em `.github/workflows/ci.yml` e scripts de verificação na raiz (`test`, `test:standalone`, `test:api`, `verify`). Lint continua sem gate obrigatório, por decisão registada.
- **Fornecedor de base de dados:** passou a haver uma única regra explícita — Supabase. Foram removidas as dependências directas `@neondatabase/serverless`, reescrito `apps/api/fix-password.mjs` com `pg`, e renomeado o script de backup para `scripts/backup-database.mjs`.
- **Governança:** `.github/CODEOWNERS`, templates de issue/PR, Dependabot, `.editorconfig`, `LICENSE`, `CODE_OF_CONDUCT.md` e `docs/GOVERNANCE.md`.
- **Riscos 1–10** permanecem em aberto: não houve fusão de backends, alteração de migrações, contratos, autenticação, webhooks nem configuração TLS de produção.

O detalhe está em [`CHANGELOG.md`](CHANGELOG.md) §0 e [`GOVERNANCE.md`](GOVERNANCE.md).
