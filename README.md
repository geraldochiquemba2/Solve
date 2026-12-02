# Solve Corporate CRM — SamoraFit (Luanda)

> **Documento canónico.** Fonte da auditoria: [`docs/AUDIT_REPORT.md`](docs/AUDIT_REPORT.md) (2026-11-25).

Sistema de gestão comercial e operacional da SamoraFit: landing de captação, portal do cliente, backoffice CRM, cobranças, cursos Cademi, automações via WhatsApp e integração com o SamoraFit Studio. O objetivo é concentrar leads, clientes, planos, pagamentos, entregas de cursos e comunicação num único fluxo operacional.

A base de dados de produção é **exclusivamente PostgreSQL no Supabase** (pooler transacional); não existe base Neon nem cliente `@neondatabase/serverless` no workspace. Regras de decisão, papéis e gates estão em [`docs/GOVERNANCE.md`](docs/GOVERNANCE.md).

Urls operacionais já existentes:

- **Admin (equipa):** https://solve-sqoh.onrender.com/admin
- **Portal (cliente):** https://solve-sqoh.onrender.com/conta
- **Saúde do serviço:** https://solve-sqoh.onrender.com/healthz

> O plano Render Free adormece após cerca de 15 minutos sem tráfego; o primeiro acesso do dia pode demorar cerca de 1 minuto. O servidor de produção inclui um self-ping de keep-alive quando `SELF_PING_URL` ou `RENDER_EXTERNAL_URL` estão definidos.

## Funcionalidades principais

- Landing e funil de leads Fit90, com entrada direta em `fit90_leads` (Supabase) e sincronização para o CRM.
- Backoffice `/admin` com clientes, leads, planos, subscrições, pagamentos, promoções, notificações, auditoria, integrações e automações.
- Portal do cliente `/conta` com sessão própria por OTP WhatsApp, histórico de pagamentos e recibos.
- Cobranças por referência É-kwanza/AppyPay e checkout WiPay, com webhooks e reconciliação periódica.
- Entrega e sincronização de acessos na Cademi após confirmação de pagamento.
- Motor de automações e jornada do membro com envio de mensagens pela WhatsApp Cloud API.
- Ingestão de eventos do SamoraFit Studio através de chave de API dedicada.
- Serviço de saúde `/healthz`, SSE para atualizações de pagamentos e logs de auditoria.

**Não existe funcionalidade OVG/catraca ativa no código atual.** Referências antigas permanecem apenas em documentação histórica preservada.

## Stack tecnológica

| Camada | Tecnologia |
|---|---|
| Frontend | React 19, TypeScript, Vite 7, Tailwind 4, React Query, wouter |
| Backend de produção | `standalone-server/index.js` — Express 5, `pg`, SQL raw, monólito |
| Backend paralelo | `apps/api` — Express 5, TypeScript, Drizzle, Zod, Vitest; **não é deployado** |
| Base de dados | PostgreSQL no Supabase (único fornecedor em produção, pooler transacional) |
| Contrato da API | OpenAPI em `packages/api-spec`, geração com Orval |
| Pacotes partilhados | `packages/db`, `packages/api-zod`, `packages/api-client-react` |
| Operação | scripts Node, pnpm workspaces, Docker multi-stage, Render |
| Qualidade | Scripts `typecheck`, `test`, `verify` e `build` na raiz; CI em `.github/workflows/ci.yml`; sem lint obrigatório |

## Requisitos

- Node 20 (o `Dockerfile` usa `node:20`).
- pnpm 9+ com Corepack ativado.
- PostgreSQL acessível através de `DATABASE_URL` / `CRM_DATABASE_URL`.
- Opcional: Docker para reproduzir o build de produção; `cloudflared` apenas para os atalhos Windows de exposição local.

## Instalar e configurar

```sh
cp .env.example .env
pnpm install
```

Preencher no `.env` local, no mínimo, `DATABASE_URL`, `CRM_DATABASE_URL`, `JWT_SECRET` e `API_KEY`; as restantes chaves estão mapeadas em `.env.example`. Em produção os segredos vivem no dashboard do Render (`sync: false` em `render.yaml`) — **nunca** commitar `.env`, valores em PRs/issues/docs nem credenciais reais. Os únicos templates `.env*` versionados são `.env.example` e `supabase/.env.supabase.example`, ambos com placeholders.

`vite.config.ts` exige `PORT` e `BASE_PATH` para arrancar ou compilar o frontend. O `Dockerfile` define `PORT=5173` e `BASE_PATH=/`; em desenvolvimento, `apps/web/dev.ps1` define `PORT=5173`, `BASE_PATH=/` e `VITE_API_URL=http://localhost:3000`.

## Correr localmente

Backend de produção (o mesmo código que corre no Render):

```sh
cd standalone-server
npm ci
node index.js
```

Frontend:

```sh
pnpm --filter @workspace/solve-crm run dev
```

Em Windows também existe `apps/web/dev.ps1`, que prepara as variáveis acima antes de `pnpm dev`.

Backend TypeScript paralelo, apenas para desenvolvimento/teste:

```sh
pnpm --filter @workspace/api-server run dev
```

Os atalhos `iniciar-crm.cmd` e `iniciar-tunnel.cmd` arrancam o backend local e, no segundo caso, um túnel Cloudflare; não fazem parte do deploy.

## Testar e validar

```sh
pnpm run verify
```

`pnpm run verify` executa `typecheck`, `test:standalone` (31/31) e `test:api` (125/125 em 9 suítes). Os comandos individuais continuam disponíveis:

```sh
pnpm run typecheck
pnpm run test:standalone
pnpm run test:api
```

A mesma sequência corre na CI em cada PR e em `push` a `main`/`prod`, incluindo build com `PORT=5173` e `BASE_PATH=/`. Não existe script `lint` obrigatório; `prettier` está disponível mas não é gate. Detalhe em [`docs/TESTING.md`](docs/TESTING.md), [`docs/GOVERNANCE.md`](docs/GOVERNANCE.md) e [`docs/AUDIT_REPORT.md`](docs/AUDIT_REPORT.md).

## Build e deploy

```sh
$env:PORT='5173'; $env:BASE_PATH='/'; pnpm run build
```

Sem `PORT`/`BASE_PATH` o build falha por configuração exigida por `vite.config.ts`; com essas variáveis termina com um aviso de chunk superior a 500 kB (não é erro).

O deploy usa `render.yaml` → `Dockerfile`: o stage `frontend` compila apenas `apps/web`; a imagem final copia `standalone-server/` e serve `public/`, com `CMD ["node", "index.js"]`. `apps/api` não é copiado nem iniciado. O serviço Render `solve-crm-api` tem `healthCheckPath: /healthz` e `autoDeploy: true`; o fluxo habitual é `git push main` seguido de hard refresh no browser.

## Estrutura resumida

```text
.github/             CI, Dependabot, CODEOWNERS e templates de issue/PR
apps/web/            landing, portal e CRM (React/Vite)
apps/api/            backend TypeScript paralelo, não deployado
packages/db/         schema Drizzle, migrações e seeds
packages/api-spec/   openapi.yaml + configuração Orval
packages/api-zod/    schemas Zod gerados
packages/api-client-react/ cliente React Query gerado
scripts/             tarefas operacionais (inclui backup-db)
standalone-server/   API de produção, módulos, testes e pay-widget
supabase/            edge function push-lead-to-crm, migração e config
docs/                documentação canónica + archive/ histórico + tecnica/ + cliente/
.editorconfig        convenções de editor e quebra de linha
LICENSE              licença MIT
CODE_OF_CONDUCT.md   regras de convivência
```

Árvore completa, convenções e ficheiros ignorados: [`docs/PROJECT_STRUCTURE.md`](docs/PROJECT_STRUCTURE.md).
Responsabilidades módulo a módulo: [`docs/MODULES.md`](docs/MODULES.md).

## Documentação canónica

- [Relatório de auditoria integral](docs/AUDIT_REPORT.md) — fonte de verdade desta intervenção.
- [Arquitetura](docs/architecture.md) — componentes, fluxos, dependências, jobs e mapa de integrações.
- [Estrutura do repositório](docs/PROJECT_STRUCTURE.md) — árvore, finalidade e convenções.
- [Módulos](docs/MODULES.md) — runtime standalone, `apps/api`, pacotes, scripts e Supabase.
- [Instalação](docs/INSTALLATION.md) e [Configuração](docs/CONFIGURATION.md).
- [Base de dados](docs/database.md), [API](docs/API.md) e [Autenticação](docs/AUTHENTICATION.md).
- [Workflows](docs/workflows.md), [Testes](docs/TESTING.md) e [Deploy](docs/DEPLOYMENT.md).
- [Segurança](docs/SECURITY.md), [Resolução de problemas](docs/TROUBLESHOOTING.md) e [Contribuição](docs/CONTRIBUTING.md).
- [Governança](docs/GOVERNANCE.md) — papéis, branching, gates, gestão de mudanças e decisões.
- [Código de conduta](CODE_OF_CONDUCT.md) e [Licença MIT](LICENSE).
- [Registo de alterações documentais](docs/CHANGELOG.md) — intervenções documentais e estruturais.
- [CHANGELOG histórico da raiz](CHANGELOG.md) — histórico de produto; não substitui o registo acima.

> Nota de caminho: em Windows o sistema de ficheiros não distingue maiúsculas de minúsculas. Os documentos canónicos de arquitetura, base de dados e workflows mantêm os caminhos já versionados `docs/architecture.md`, `docs/database.md` e `docs/workflows.md`; não foram criados ficheiros duplicados com nomes em maiúsculas.

## Documentação histórica preservada

Os ficheiros abaixo foram mantidos, mas não são a fonte de verdade técnica: contêm referências a funcionalidades já removidas (OVG/catraca), contagens antigas de ficheiros, valores de baseline desatualizados ou menções ao antigo fornecedor de base de dados. Para o estado actual, prevalecem os documentos canónicos acima — em especial [`database.md`](docs/database.md) e [`CONFIGURATION.md`](docs/CONFIGURATION.md), que registam Supabase como único fornecedor.

- [`docs/cliente/`](docs/cliente/) — manuais de utilização do ginásio.
- [`docs/tecnica/`](docs/tecnica/) — manuais técnicos e operacionais anteriores.
- [`docs/archive/`](docs/archive/) — índice de toda a documentação histórica, incluindo `repository-structure.md`, `REPOSITORY_ARCHITECTURE.md`, `BASELINE_REPORT.md`, `TEST_BASELINE.md`, `ENTREGA-SAMORAFIT.md`, `PRODUCTION_READINESS_AUDIT.md`, `REPOSITORY_CLEANUP_REPORT.md` e `REPOSITORY_FILE_CLASSIFICATION.md`.
- Nota: `docs/tecnica/` e `docs/cliente/` mantêm os caminhos originais porque a API devolve mensagens que citam `docs/tecnica/10-SEGURANCA.md`.

## Estado desta branch

Branch de trabalho: **`reestruturaçã`**, criada a partir de `cleanup/audit-2026-11-25` (HEAD de referência `dfac6d7`). Nenhum commit foi criado e nenhuma branch existente foi alterada. Foram preservadas as alterações pré-existentes do utilizador em `standalone-server/index.js`, `journey.js` e `tests/modules.test.mjs` (retry da jornada com backoff exponencial).

Nesta branch acrescentaram-se governança e CI (`.github/`, `.editorconfig`, `LICENSE`, `CODE_OF_CONDUCT.md`, `docs/GOVERNANCE.md`), scripts de verificação na raiz e a remoção completa do Neon: dependências directas, `fix-password.mjs` (agora com `pg`), renomeação de `scripts/backup-neon.mjs` para `scripts/backup-database.mjs` e actualização da documentação. O `pnpm-lock.yaml` foi actualizado apenas para reflectir essas dependências. Migrations, configs de build/deploy e contratos de API não foram alterados.
