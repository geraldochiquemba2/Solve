# Registo de alterações estruturais — documentação e limpeza 2026-11-25

> **Documento canónico.** Fonte da auditoria: [`docs/AUDIT_REPORT.md`](AUDIT_REPORT.md) (2026-11-25).

## 0. Reestruturação de governança e remoção do Neon (branch `reestruturaçã`)

Sem commits. Branch criada a partir de `cleanup/audit-2026-11-25`, preservando o trabalho WIP do utilizador em `standalone-server/`.

| Alteração | Ficheiros | Resultado |
|---|---|---|
| Governança e CI | `.github/workflows/ci.yml`, `.github/dependabot.yml`, `.github/CODEOWNERS`, `.github/ISSUE_TEMPLATE/*`, `.github/pull_request_template.md` | Gate automático de typecheck, testes e build; revisão e templates padronizados |
| Convenções e comunidade | `.editorconfig`, `LICENSE`, `CODE_OF_CONDUCT.md`, `docs/GOVERNANCE.md` | Documentação de papéis, branching, mudanças e convivência |
| Scripts de verificação | `package.json` (raiz) | Novos scripts `test`, `test:standalone`, `test:api` e `verify` |
| Fim do Neon em produção | `package.json`, `apps/api/package.json`, `packages/db/package.json`, `pnpm-lock.yaml` | Dependências directas `@neondatabase/serverless` removidas; `pg` adicionado em `apps/api` |
| Script de admin | `apps/api/fix-password.mjs` | Passou a usar `pg.Client` com `DB_SSL_REJECT_UNAUTHORIZED` |
| Backup genérico | `scripts/backup-neon.mjs` → `scripts/backup-database.mjs`, `scripts/package.json` | Alias `backup-db`; saída `backups/postgres-*.sql.gz` |
| Documentação | `README.md` e documentos canónicos/técnicos aplicáveis | Supabase como único fornecedor; CI e governança referenciadas |

Validação executada antes e depois da alteração: `pnpm run typecheck` OK, 31/31 testes standalone, 125/125 testes da API em 9 suítes. Build com `PORT=5173` e `BASE_PATH=/` mantém o aviso pré-existente de chunk > 500 kB. Documentação histórica em `docs/archive/` e a narrativa do incidente em `docs/tecnica/10-SEGURANCA.md` / `11-DEPLOY-NOVA-CONTA.md` mantêm o registo original; os documentos canónicos prevalecem.

## 1. Identificação

| Campo | Valor |
|---|---|
| Data | 2026-11-25 |
| Branch | `cleanup/audit-2026-11-25` (a partir de `main`) |
| HEAD de referência | `dfac6d7` — `fix(pagamentos): confirma wipay sem conciliacao manual` |
| Natureza | Documentação canónica + limpeza confirmada de código morto/duplicados |
| Commit | Nenhum criado; `main` e remotos não alterados; snapshot de recuperação criado |

## 2. Ficheiros criados e atualizados

| Ficheiro | Ação | Conteúdo |
|---|---|---|
| `README.md` | Reescrito | Índice canónico: descrição, objetivos, funcionalidades, stack, requisitos, instalação, configuração, arranque, testes, build, deploy, estrutura resumida e ligações para toda a documentação canónica. Estado do runtime e do backend paralelo explicitado. |
| `docs/architecture.md` | Sobrescrito | Visão geral, componentes, fluxos, dependências, diagrama Mermaid, realidade de dois backends, jobs, mapa de integrações e limites conhecidos. Ficheiro mantido em minúsculas; **não** foi criado `docs/ARCHITECTURE.md`. |
| `docs/PROJECT_STRUCTURE.md` | Criado | Árvore dos diretórios de topo e subdiretórios importantes, finalidade de cada pasta/ficheiro, convenções, contagem de 360 ficheiros versionados e outputs ignorados. |
| `docs/MODULES.md` | Criado | Módulos do runtime standalone, routers e libs de `apps/api`, pacotes partilhados, scripts, edge function do Supabase e matriz de interações. |
| `docs/CHANGELOG.md` | Criado | Este registo. |
| `docs/AUDIT_REPORT.md` | Criado | Auditoria inicial, classificação de ficheiros, riscos e baseline de validação. |
| `docs/INSTALLATION.md` | Criado | Pré-requisitos, instalação e preparação de ambiente. |
| `docs/CONFIGURATION.md` | Criado | Inventário de nomes de variáveis, defaults observados e diferenças entre ambientes. |
| `docs/workflows.md` | Sobrescrito no caminho já versionado | Workflows reais de desenvolvimento, execução, testes, build, deploy e integrações. Não existiu ficheiro em maiúsculas. |
| `docs/DEPLOYMENT.md` | Criado | Dockerfile, Render, verificações pós-deploy e rollback. |
| `docs/TESTING.md` | Criado | Comandos, baseline actual e mapa das suítes. |
| `docs/database.md` | Sobrescrito no caminho já versionado | Schema, migrações, drift e regras de integridade. Não existiu ficheiro em maiúsculas. |
| `docs/API.md` | Criado | Referência das rotas dos dois backends. |
| `docs/AUTHENTICATION.md` | Criado | Staff, portal, API keys, CSRF e papéis. |
| `docs/SECURITY.md` | Criado | Mecanismos existentes, gestão de segredos e riscos confirmados. |
| `docs/TROUBLESHOOTING.md` | Criado | Diagnóstico e recuperação de problemas conhecidos. |
| `docs/CONTRIBUTING.md` | Criado | Convenções, comandos, commits e revisão. |

Nota de caminho: em Windows, `docs/ARCHITECTURE.md`, `docs/DATABASE.md` e `docs/WORKFLOWS.md` colidiriam com os ficheiros já versionados em minúsculas. Para evitar duplicação e renomeação com risco, os conteúdos canónicos foram escritos nos caminhos existentes. O `CHANGELOG.md` da raiz sofreu apenas duas correções de caminho (linhas 66 e 83) para apontar para `docs/archive/ENTREGA-SAMORAFIT.md`; o histórico funcional não foi alterado.

## 3. Ficheiros deliberadamente não movidos, renomeados ou eliminados

Nenhum ficheiro de configuração, teste, lockfile, migration ou git state foi tocado. A limpeza de código ficou registada na secção 10. Em particular:

- `standalone-server/`, `apps/web/`, `apps/api/` e `packages/*` — intactos.
- `Dockerfile`, `render.yaml`, `.env.example`, `.npmrc`, `tsconfig*.json`, `pnpm-lock.yaml` e `standalone-server/package-lock.json` — intactos.
- `packages/db/run-migration.cjs` — mantido; o duplicado `run-migration.js` foi removido na secção 10.
- Variantes `push-schema.cjs`/`.mjs`, `fix-encoding.cjs`/`fix-encoding2.cjs`, `fix-pw.cjs`/`fix-pw-bcrypt.cjs` — mantidas como ferramentas one-off.
- Documentação histórica com conteúdo desatualizado — mantida em `docs/archive/`: `ENTREGA-SAMORAFIT.md`, `PRODUCTION_READINESS_AUDIT.md`, `REPOSITORY_CLEANUP_REPORT.md`, `REPOSITORY_FILE_CLASSIFICATION.md`, `BASELINE_REPORT.md`, `REPOSITORY_ARCHITECTURE.md`, `TEST_BASELINE.md` e `repository-structure.md`. Também foram mantidos `docs/cliente/**`, `docs/tecnica/**` e a antiga `docs/tecnica/ARQUITETURA.md` nos caminhos originais. Os ficheiros `docs/architecture.md`, `docs/database.md` e `docs/workflows.md` foram actualizados e passaram a ser canónicos.
- O link inexistente `sincronizar-ovg.cmd`, referido no README anterior, não foi recriado: o ficheiro não existe e a funcionalidade OVG/catraca não está ativa no código.

A decisão segue a auditoria: mover ou renomear ficheiros de runtime exigiria atualizar imports, build, Dockerfile e testes, com risco para o comportamento de produção.

## 4. Trabalho em curso do utilizador preservado

| Ficheiro | Alteração não commitada | Estado |
|---|---|---|
| `standalone-server/index.js` | Adiciona `POST /api/v1/member-journey/runs/:id/retry` | Preservada integralmente |
| `standalone-server/journey.js` | Backoff exponencial, classificação de falhas permanentes/transitórias e `retryRun()` | Preservada integralmente |
| `standalone-server/tests/modules.test.mjs` | Três testes cobrindo o novo comportamento | Preservada integralmente |

`standalone-server/journey.js` e `standalone-server/tests/modules.test.mjs` não foram alterados; as alterações pré-existentes continuam por commitar. `standalone-server/index.js` recebeu apenas remoção de `_DB_HOST` não usado e correção de dois comentários de intervalo (5min → 15min), preservando a funcionalidade do retry. Não foram feitos `git add`, `git commit`, `git checkout` ou alterações de remotos; `git stash create` foi usado apenas para criar um objeto de snapshot sem modificar a árvore.

## 5. Validação de referência (antes da intervenção)

Resultados registados em `docs/AUDIT_REPORT.md`, obtidos com os três ficheiros WIP já presentes na árvore de trabalho. A limpeza da secção 10 foi validada com os mesmos comandos; o resumo final está na secção 10.

| Verificação | Comando | Resultado |
|---|---|---|
| Testes standalone | `npm test --prefix standalone-server` | 31/31 passaram |
| Testes API (padrão) | `pnpm --filter @workspace/api-server test` | 125/125 passaram, 9 suítes |
| Testes API (hookTimeout) | `pnpm --filter @workspace/api-server exec vitest run --hookTimeout=60000` | 125/125 passaram, 9 suítes |
| Typecheck | `pnpm run typecheck` | OK |
| Build sem variáveis | `pnpm run build` sem `PORT`/`BASE_PATH` | Falha pré-existente, exigida por `vite.config.ts` |
| Build com variáveis | `$env:PORT='5173'; $env:BASE_PATH='/'; pnpm run build` | OK, com aviso de chunk > 500 kB |
| Lint | — | Não configurado |
| CI | — | Não existe |

Os valores antigos em `docs/archive/TEST_BASELINE.md` e `docs/archive/BASELINE_REPORT.md` (25 testes standalone e timeout no hook do Vitest) não refletem esta execução e não foram alterados.

## 6. Factos verificados durante a redação

- `Dockerfile` compila apenas `apps/web` e copia `standalone-server/`; `CMD ["node", "index.js"]`. `apps/api` não entra na imagem.
- `render.yaml` define `healthCheckPath: /healthz` e `autoDeploy: true` para o serviço `solve-crm-api`.
- `git ls-files` reporta 360 ficheiros versionados no baseline; os documentos recém-criados ainda não estão versionados.
- `apps/web/vite.config.ts` exige `PORT` e `BASE_PATH`.
- `standalone-server/index.js:9-14` importa os módulos descritos em `docs/MODULES.md`; `index.js:4867` inicia o servidor e os jobs seguintes usam `setInterval`.
- `apps/api/src/routes/index.ts` regista 23 routers; `apps/api/src/lib/` contém 11 ficheiros.
- Não existem `.github/workflows` versionados nem scripts `lint`/`test` na raiz.

## 7. Coordenação da escrita documental

Os documentos foram produzidos em três blocos paralelos (núcleo/arquitetura, operação/testes, dados/segurança) e depois revistos. A secção 2 lista o resultado consolidado. Não foi detectada sobreposição de escrita: cada bloco editou apenas os ficheiros que lhe foram atribuídos. Os três ficheiros WIP do utilizador foram preservados; a secção 10 regista as únicas alterações de código subsequentes.

## 8. Período coberto

Esta entrada cobre exclusivamente a intervenção documental de 2026-11-25. Para o histórico funcional anterior, consultar o `CHANGELOG.md` da raiz; para a auditoria completa, consultar `docs/AUDIT_REPORT.md`.

Política de referência: não existe tag ou versão de release publicada; o estado é identificado por data, HEAD `dfac6d7` e branch. `CHANGELOG.md` da raiz regista alterações funcionais; `docs/CHANGELOG.md` regista alterações estruturais e documentais. Não criar tags, versões de release ou entradas funcionais artificiais para "fechar" a entrega.

## 9. Reorganização física da documentação (mesma data)

| Origem | Destino | Justificação |
|---|---|---|
| `ENTREGA-SAMORAFIT.md` | `docs/archive/ENTREGA-SAMORAFIT.md` | Registo de entrega point-in-time; não referenciado por código |
| `PRODUCTION_READINESS_AUDIT.md` | `docs/archive/PRODUCTION_READINESS_AUDIT.md` | Auditoria histórica; não referenciada por código |
| `REPOSITORY_CLEANUP_REPORT.md` | `docs/archive/REPOSITORY_CLEANUP_REPORT.md` | Relatório histórico; não referenciado por código |
| `REPOSITORY_FILE_CLASSIFICATION.md` | `docs/archive/REPOSITORY_FILE_CLASSIFICATION.md` | Anexo do relatório anterior; links internos corrigidos |
| `docs/BASELINE_REPORT.md` | `docs/archive/BASELINE_REPORT.md` | Baseline antigo; valores já superados |
| `docs/TEST_BASELINE.md` | `docs/archive/TEST_BASELINE.md` | Baseline antigo; valores já superados |
| `docs/REPOSITORY_ARCHITECTURE.md` | `docs/archive/REPOSITORY_ARCHITECTURE.md` | Arquitetura histórica; substituída por `docs/architecture.md` |
| `docs/repository-structure.md` | `docs/archive/repository-structure.md` | Árvore antiga; substituída por `docs/PROJECT_STRUCTURE.md` |

Criado `docs/archive/README.md` como índice. Referências actualizadas em `README.md`, `CHANGELOG.md` da raiz, `docs/AUDIT_REPORT.md`, `docs/CHANGELOG.md`, `docs/INSTALLATION.md`, `docs/TESTING.md`, `docs/PROJECT_STRUCTURE.md`, `docs/tecnica/RUNBOOK.md` e nos documentos movidos para `docs/archive/`, incluindo os dois links relativos quebrados.

**Não movidos:** qualquer ficheiro de `apps/`, `packages/`, `scripts/`, `standalone-server/`, `supabase/` ou configuração de raiz; `docs/tecnica/**` e `docs/cliente/**` (a API devolve mensagens que citam `docs/tecnica/10-SEGURANCA.md`); `.agents/`, `.claude/` e `.impeccable/`. A movimentação destes ficheiros exigiria mudanças em imports, scripts, build ou texto observável da API, o que violaria a preservação integral do comportamento.

## 10. Limpeza confirmada (continuação da auditoria)

Executada na branch `cleanup/audit-2026-11-25`, sem commits e com snapshot prévio (`git stash create` + cópia de `docs/` em `%TEMP%`).

- Removidos: `packages/db/run-migration.js` (duplicado byte-idêntico de `.cjs`), `apps/web/src/landing/sections/CTAFinal.tsx` e `apps/web/src/landing/hooks/useScrollProgress.ts` (sem consumidor após limpeza de imports), `supabase/.temp/linked-project.json` e `packages/db/tsconfig.tsbuildinfo` (ignorados/regeneráveis), diretórios vazios `tools/` e `supabase/.temp/`.
- `apps/api`: imports não usados removidos em `app.ts`, `audit-logs.ts`, `customers.ts`, `plans.ts`, `routes/whatsapp.ts`, `routes/cademi.ts`, `dashboard.ts`, `lib/automation-engine.ts`; parâmetros `req` não usados renomeados para `_req` mantendo assinaturas; comentário corrompido em `routes/index.ts` corrigido.
- `apps/web`: ícones/hooks/tipos não usados removidos de `App.tsx`; locais sem uso removidos ou substituídos por `_` em `App.tsx`, `FitStudio.tsx`, `Header.tsx`, `Footer.tsx`, `ProgramCheckoutModal.tsx`, `hooks/use-api.ts` e `hooks/use-auth.ts`.
- `standalone-server/index.js`: `_DB_HOST` removido; comentários de auto-sync corrigidos para 15 min; `studio-integration.js`: helper `scalar` removido.
- `iniciar-crm.cmd`: texto «PC da catraca» substituído por «equipa de operacoes».
- Documentação canónica atualizada para refletir branch, remoção do duplicado e estado real de automações/WhatsApp.
- Não removidos por dúvida/impacto funcional: dependências do manifest e lockfile, variantes one-off de `push-schema`/`fix-*`, endpoint `/api/v1/debug/egress-ip`, `requireFinance`, mocks Pay4All e stacks paralelas `apps/api` vs `standalone-server`.
- Verificação estrita (`--noUnusedLocals --noUnusedParameters`): corrigidos `syncMsg` e props `userName` em `App.tsx`, imports em `routes/whatsapp.ts`, `testData` → `_testData` em `automation-engine.ts`, `requestWithAuth` e `operationStatus` em `ekwanza.ts`, `WHATSAPP_API_KEY`/`apiKey` e parâmetros ignorados em `lib/whatsapp.ts`.
- Mantidos sob verificação estrita por decisão de risco: `merchantId`/`merchantRegisterNumber` em `ekwanza.ts` (config documentada em `.env.example`) e `PAY4ALL_API_URL`/`PAY4ALL_API_KEY`/`data` em `pay4all.ts` (mock com implementação real comentada). O typecheck oficial permanece OK.
- Validação final repetida após estes ajustes: `pnpm run typecheck`, `npm test --prefix standalone-server` (31/31), `pnpm --filter @workspace/api-server exec vitest run --hookTimeout=60000` (125/125) e build com `PORT`/`BASE_PATH` definidos; avisos pré-existentes de sourcemap em `tooltip.tsx` e chunk > 500 kB não bloquearam o build.
