# Instalação

> **Documento canónico.** Fonte de verdade: [`docs/AUDIT_REPORT.md`](AUDIT_REPORT.md). Em caso de conflito com documentação antiga, prevalece o relatório de auditoria.

Este guia descreve a instalação local do monorepo. O runtime de produção é `standalone-server/index.js` (copiado pelo `Dockerfile` e executado no Render); `apps/api` é uma implementação paralela usada em dev/teste e não é iniciada pelo contentor.

## 1. Pré-requisitos

|Item|Requisito|Onde se verifica|
|---|---|---|
|Node.js|20 (imagem `node:20` do Docker; é a versão de referência do deploy)|`Dockerfile:1,19`|
|pnpm|Qualquer versão compatível com o lockfile v9; no Docker é ativada via Corepack (`corepack prepare pnpm@latest --activate`)|`pnpm-workspace.yaml`, `Dockerfile:2`|
|npm|Necessário para o `standalone-server` (tem `package-lock.json` próprio)|`standalone-server/package.json`, `Dockerfile:22`|
|PostgreSQL|Uma base acessível. Em produção: Supabase por pooler transacional (porta 6543); local pode ser outro Postgres|`render.yaml:7-14`, `.env.example`|
|Opcional: `cloudflared`|Apenas para os scripts `.cmd` históricos que expõem o `apps/api` local; não é necessário para o deploy|`iniciar-crm.cmd`, `iniciar-tunnel.cmd`|

Notas sobre o workspace (`pnpm-workspace.yaml`): `minimumReleaseAge: 10080` (7 dias), `trustPolicy: no-downgrade`, `blockExoticSubdeps: true`, `autoInstallPeers: false`. Não desativar estas políticas sem decisão explícita.

## 2. Instalação do workspace

Na raiz do repositório:

```powershell
pnpm install --frozen-lockfile
```

O workspace inclui `apps/*`, `packages/*` e `scripts`. A instalação incompleta do workspace foi a causa observada de falhas de typecheck (`@tanstack/react-query` em falta em `packages/api-client-react`) na baseline antiga — ver [`TEST_BASELINE.md`](archive/TEST_BASELINE.md) e [`BASELINE_REPORT.md`](archive/BASELINE_REPORT.md).

## 3. Variáveis de ambiente

O template é `.env.example` (apenas nomes e placeholders; **sem valores reais**):

```powershell
Copy-Item .env.example .env
```

- Nunca commitar `.env` nem qualquer ficheiro com segredos; o `.env` é ignorado pelo Git.
- Em produção, os segredos vivem no painel do Render e aparecem como `sync: false` em `render.yaml`; não devem ser copiados para ficheiros versionados.
- A lista completa de nomes, obrigatoriedade, defaults e diferenças dev/prod está em [`CONFIGURATION.md`](CONFIGURATION.md).
- O servidor standalone lê `CRM_DATABASE_URL` primeiro e `DATABASE_URL` como alternativa; remove as variáveis `PGHOST`/`PGPORT`/`PGUSER`/`PGPASSWORD`/`PGDATABASE`/`PGSSLMODE` ao arrancar para impedir que o `pg` as use (`index.js:22-39`).
- A configuração dinâmica da tabela `settings` tem prioridade sobre os valores por omissão do código; os valores de ambiente do servidor são a primeira opção em `cfg()` (`index.js:85-102`).

## 4. Instalação do servidor standalone

O `standalone-server` não pertence ao workspace pnpm; usa npm e o seu próprio lockfile:

```powershell
npm ci --prefix standalone-server
```

O `Dockerfile` usa `npm ci --omit=dev`. Não existe script `start` no `package.json` do standalone; o contentor executa `node index.js` a partir de `standalone-server/`.

## 5. Comandos de desenvolvimento

### 5.1 Frontend (`apps/web`)

`vite.config.ts` exige `PORT` e `BASE_PATH`; sem eles o comando falha antes de iniciar.

```powershell
$env:PORT='5173'; $env:BASE_PATH='/'; pnpm --filter @workspace/solve-crm dev
```

Outros scripts: `pnpm --filter @workspace/solve-crm build` e `pnpm --filter @workspace/solve-crm serve` (preview).

### 5.2 API TypeScript paralela (`apps/api`)

```powershell
pnpm --filter @workspace/api-server build
pnpm --filter @workspace/api-server dev
```

`dev` compila com `build.mjs` e arranca `dist/index.mjs` com source maps; `dev:unix` é a variante para shells Unix. Esta API **não** é o runtime do Docker/Render.

### 5.3 Servidor de produção em local

Com as variáveis de ambiente definidas (incluindo `CRM_DATABASE_URL` ou `DATABASE_URL`, `JWT_SECRET`, `API_KEY` e `PORT`):

```powershell
cd standalone-server
node index.js
```

Em `NODE_ENV=production`, o arranque é recusado se `API_KEY` ou `JWT_SECRET` estiverem vazios (`index.js:64-69`). Sem esses segredos o servidor entra em modo dev local inseguro.

### 5.4 Scripts `.cmd` históricos

`iniciar-crm.cmd` e `iniciar-tunnel.cmd` arrancam `apps/api/dist/index.mjs` e um túnel `cloudflared`; exigem build prévio da API e `cloudflared` no `PATH`. Estão associados ao antigo fluxo de catraca/ginásio, que **não está activo** no código atual — ver [`workflows.md`](workflows.md).

## 6. Preparação da base de dados

Todos os comandos abaixo exigem `CRM_DATABASE_URL` ou `DATABASE_URL` no ambiente; não usar valores reais em comandos partilhados ou logs.

|Comando|Finalidade|
|---|---|
|`node scripts/bootstrap-db.mjs`|Aplica os ficheiros `.sql` de `packages/db/drizzle` (0000–0009) por ordem e garante tabelas/colunas auxiliares usadas pelo standalone. Tolerante a erros “já existe”.|
|`pnpm --filter @workspace/db run push`|`drizzle-kit push --config ./drizzle.config.ts` (variante `push-force` com `--force`).|
|`node packages/db/run-migration.cjs`|Aplica apenas `0000_empty_hydra.sql`; ignora erros “already exists”.|
|`node packages/db/migrate-delta.cjs`|Aproxima a BD do schema atual (enum `expirado`, colunas em `payments`/`customers`/`subscriptions`, tabelas auxiliares).|
|`node packages/db/seed-cademi-db.cjs`|Cria admin e integrações na BD do CRM; exige `ADMIN_PHONE` e `ADMIN_PASSWORD` no ambiente (e usa `ADMIN_EMAIL` se definido).|
|`pnpm --filter @workspace/scripts run bootstrap-db`|Alias do script de bootstrap em `scripts/package.json`.|

Atenção: `bootstrap-db.mjs` aplica **todos** os `.sql` ordenados, incluindo `0007_drop_gym.sql`, que é uma migração destrutiva com `CASCADE` (risco P0 registado em [`BASELINE_REPORT.md`](archive/BASELINE_REPORT.md)). Confirmar sempre a BD de destino antes de executar.

O `standalone-server` cria no arranque, com `CREATE TABLE IF NOT EXISTS`, as estruturas de WhatsApp, automações, jornada, portal, promos e Studio (`index.js:552-893`, `studio-integration.js`, `whatsapp.js`, `automation.js`, `journey.js`, `portal.js`). Não é preciso criá-las manualmente.

Outros scripts operacionais disponíveis em `scripts/package.json`: `push-schema`, `backup-db`, `bootstrap-db`, `import-leads`, `configure-automation`, `create-wa-templates`, `check-wa-readiness`. O backup usa `pg` e grava em `backups/postgres-*.sql.gz`.

## 7. Verificação da instalação

```powershell
# 1. Instalação congelada
pnpm install --frozen-lockfile

# 2. Typecheck
pnpm run typecheck

# 3. Testes do standalone (31/31 no estado atual)
npm test --prefix standalone-server

# 4. Testes da API (125/125, 9 suites)
pnpm --filter @workspace/api-server test

# 5. Build (PORT e BASE_PATH são obrigatórios)
$env:PORT='5173'; $env:BASE_PATH='/'; pnpm run build

# 6. Serviço em pé
# GET http://localhost:3000/healthz -> { "status": "ok", "timestamp": ... }
```

O health check não consulta a base de dados. Não há script `lint` nem CI versionada; ver [`TESTING.md`](TESTING.md) para a baseline completa e limitações.
