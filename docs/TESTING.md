# Testes

> **Documento canónico.** Fonte de verdade: [`docs/AUDIT_REPORT.md`](AUDIT_REPORT.md). Em caso de conflito com documentação antiga, prevalece o relatório de auditoria.

## 1. Estado atual (baseline de 2026-11-25)

|Verificação|Comando|Resultado observado|
|---|---|---|
|Testes standalone (Node)|`npm test --prefix standalone-server`|**31/31 passaram**|
|Testes API (Vitest, padrão)|`pnpm --filter @workspace/api-server test`|**125/125 passaram, 9 suites**|
|Testes API (com timeout alargado)|`pnpm --filter @workspace/api-server exec vitest run --hookTimeout=60000`|**125/125 passaram, 9 suites**|
|Typecheck|`pnpm run typecheck`|OK|
|Verificação completa|`pnpm run verify`|OK (typecheck + 31/31 + 125/125)|
|Build sem `PORT`/`BASE_PATH`|`pnpm run build`|Falha pré-existente (exigência do `vite.config.ts`)|
|Build com `PORT`/`BASE_PATH`|`$env:PORT='5173'; $env:BASE_PATH='/'; pnpm run build`|OK, com aviso de chunk > 500 kB|
|Lint|—|Não configurado como gate obrigatório|
|CI|`.github/workflows/ci.yml`|Typecheck, testes e build em PR e `push` a `main`/`prod`|

Os números **31/31** e **125/125 (sem timeout)** reflectem a execução atual registada no relatório de auditoria. Os documentos antigos [`TEST_BASELINE.md`](archive/TEST_BASELINE.md) e [`BASELINE_REPORT.md`](archive/BASELINE_REPORT.md) registam 25 testes standalone e uma falha de hook no Vitest; **não representam o estado atual** e foram preservados em `docs/archive/`.

## 2. Testes standalone (Node)

O `standalone-server/package.json` define:

```json
"test": "node --test \"tests/*.test.mjs\""
```

Comando:

```powershell
npm test --prefix standalone-server
```

Estado de trabalho preservado pela auditoria: três ficheiros modificados e não commitados (`standalone-server/index.js`, `journey.js`, `tests/modules.test.mjs`) acrescentam `POST /api/v1/member-journey/runs/:id/retry`, backoff exponencial, classificação de falhas permanentes/transitórias e `retryRun()`, com três testes correspondentes. Os 31/31 incluem esse trabalho WIP.

Limitações: os testes usam harnesses que extraem lógica do `index.js` e não arrancam o servidor completo com Express, pool Postgres e variáveis de produção. Não validam arranque do contentor, DDL de bootstrap nem um smoke test Render.

### Mapa de ficheiros

|Ficheiro|Cobertura|
|---|---|
|`standalone-server/tests/security.test.mjs`|Ponto de entrada que lança os nove harnesses de segurança em processos separados e verifica as contagens esperadas de verificações OK.|
|`standalone-server/tests/modules.test.mjs`|Módulos extraídos: automação e canonicalização de eventos, outbox/idempotência/dry-run e opt-out; WhatsApp (HMAC, challenge, normalização, timeout, erros da Meta, webhook idempotente); portal e resposta genérica; jornada (backoff, falha permanente e `retryRun`); WiPay (mapeamento de estados finais e assinatura HMAC sobre o corpo cru).|
|`standalone-server/tests/studio.test.mjs`|Registo dos endpoints de ingestão e leitura Studio, autenticação por chave (incluindo fallback `STUDIO_API_KEY`), upsert por evento e evento `deleted`.|
|`standalone-server/tests/harnesses/*`|Auxiliares que extraem lógica do `index.js` (por exemplo `webhook-ekwanza.mjs`); não são ficheiros de teste executados directamente pelo glob.|

## 3. Testes da API TypeScript (Vitest)

Configuração em `apps/api/vitest.config.ts`: `globals: true`, `environment: "node"`, `setupFiles: ["./src/__tests__/setup.ts"]`, `include: ["src/__tests__/**/*.test.ts"]`, aliases para `@workspace/db`, `@workspace/db/schema` e `@workspace/api-zod`, cobertura com provider `v8` (sem `hookTimeout` definido).

Comando do package:

```powershell
pnpm --filter @workspace/api-server test
```

Comando com timeout de hook alargado (workaround documentado):

```powershell
pnpm --filter @workspace/api-server exec vitest run --hookTimeout=60000
```

Ambos registam 125/125 no estado atual. A baseline antiga descrevia `security-regression.test.ts` a falhar com `Hook timed out in 10000ms` no `beforeAll` (importação dinâmica de `../app`, árvore extensa de rotas/schema, cache frio em Windows), deixando 33 testes skipped; `--hookTimeout=60000` confirma que são testes de arranque, não falhas de lógica. O número 125 vem de expansões `it.each`, não de 125 ficheiros.

Cobertura:

```powershell
pnpm --filter @workspace/api-server run test:coverage
```

O script é `vitest run --coverage` e o provider `v8` está configurado; não há resultado de cobertura registado na auditoria.

### Mapa de ficheiros (9 suites)

|Ficheiro|Área|
|---|---|
|`apps/api/src/__tests__/auth.test.ts`|Login/registo/sessão|
|`customers.test.ts`|Clientes|
|`ekwanza.test.ts`|Integração É-kwanza|
|`health.test.ts`|Health/checks|
|`payments.test.ts`|Pagamentos|
|`plans.test.ts`|Planos|
|`portal.test.ts`|OTP e portal do cliente|
|`promos.test.ts`|Códigos promocionais|
|`security-regression.test.ts`|Redirects `/api/*` → `/api/v1/*`, bytes crus/CRLF/travessia, `resolveAllowedOrigin`, CORS sem wildcard|

O setup (`apps/api/src/__tests__/setup.ts`) mocka `@workspace/db` e `@workspace/api-zod`: **não há base de dados real** nos testes da API.

## 4. Typecheck e build

```powershell
# Instalação congelada
pnpm install --frozen-lockfile

# Typecheck da raiz (tsc --build + typecheck de apps/packages/scripts)
pnpm run typecheck

# Build: PORT e BASE_PATH são obrigatórios
$env:PORT='5173'; $env:BASE_PATH='/'; pnpm run build
```

O build gera `apps/api/dist/index.mjs` e `apps/web/dist/public`. O aviso de chunk > 500 kB é não fatal. Uma instalação incompleta do workspace já causou `TS2307`/`TS6305` no passado; repetir `pnpm install --frozen-lockfile` numa máquina limpa antes de interpretar falhas de typecheck.

## 5. Qualidade e automação

- Não existe script `lint` obrigatório na raiz, em `apps/api`, `apps/web` nem `standalone-server`.
- A raiz expõe `test`, `test:standalone`, `test:api`, `typecheck`, `build` e `verify`.
- A CI versionada em `.github/workflows/ci.yml` executa instalação congelada, typecheck, ambos os conjuntos de testes e build com `PORT=5173`/`BASE_PATH=/`. Usa Node 20 para coincidir com o runtime do Docker.
- `.github/dependabot.yml` propõe actualizações semanais de dependências e actions; cada PR de actualização passa pelos mesmos gates.
- Não foram executados na auditoria: `pnpm audit`, E2E (sem Playwright/Cypress), testes de carga/acessibilidade, build Docker, smoke test de contentor/Render e migrações em BD real.
- Ver [`DEPLOYMENT.md`](DEPLOYMENT.md) para as verificações pós-deploy e [`workflows.md`](workflows.md) para os fluxos de runtime.
