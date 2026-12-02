# Governança do projeto

> **Documento canónico.** Complementa [`CONTRIBUTING.md`](CONTRIBUTING.md) e [`AUDIT_REPORT.md`](AUDIT_REPORT.md).

Este documento define quem decide, como se propõe uma alteração, quais os gates obrigatórios e como se regista uma decisão. A regra dominante continua a ser **preservar o comportamento existente**: nenhuma reorganização deve mudar rotas, contratos, migrações ou configuração de produção sem necessidade demonstrada.

## 1. Papéis

| Papel | Responsabilidade |
|---|---|
| Maintainer | Dono do repositório; aprova PRs, decide conflitos de arquitetura, gere segredos no Render/Supabase e autoriza excepções aos gates. Identificado em `.github/CODEOWNERS`. |
| Revisor | Analisa o diff, executa os comandos de verificação e confirma que a documentação canónica foi actualizada. |
| Contribuidor | Abre issue ou PR, segue as convenções e fornece evidência de verificação. |

Os papéis são funcionais, não necessariamente pessoas distintas. Quando o maintainer é autor da alteração, deve procurar uma revisão independente sempre que a alteração toque em autenticação, pagamentos, base de dados ou deploy.

## 2. Branching

| Branch | Função |
|---|---|
| `main` | Estado estável; origem do deploy automático (`autoDeploy: true` em `render.yaml`). |
| `prod` | Referência operacional quando for necessário congelar uma entrega. |
| `reestruturaçã` | Trabalho de reestruturação organizacional e documental. |
| `audit/*`, `cleanup/*`, `entrega` | Branches históricas de auditoria e entrega; não recebem novo trabalho. |
| `feat/*`, `fix/*`, `docs/*` | Branches de trabalho criadas a partir de `main`. |

Nunca reescrever `main` ou `prod` com force-push. Alterações com impacto em produção entram por PR, com CI verde.

## 3. Fluxo de alteração

1. Registar o trabalho numa issue com um dos templates de `.github/ISSUE_TEMPLATE/`.
2. Criar branch a partir de `main`.
3. Implementar o menor conjunto de ficheiros possível; preservar alterações não commitadas alheias.
4. Actualizar a documentação canónica da área no mesmo PR.
5. Abrir PR com o template `.github/pull_request_template.md`, ligando a issue e listando verificações, riscos e excepções.
6. Obter revisão do owner indicado em `.github/CODEOWNERS`.
7. Fazer merge apenas com CI verde.

## 4. Gates automáticos

`.github/workflows/ci.yml` executa, em `push` a `main`/`prod` e em todo o PR:

| Gate | Comando |
|---|---|
| Instalação congelada | `pnpm install --frozen-lockfile` |
| Dependências do runtime | `npm ci --prefix standalone-server` |
| Typecheck | `pnpm run typecheck` |
| Testes do runtime | `pnpm run test:standalone` |
| Testes da API | `pnpm run test:api` |
| Build | `PORT=5173 BASE_PATH=/ pnpm run build` |

Não existe lint configurado. `prettier` está disponível como dependência de desenvolvimento, mas não é gate obrigatório para não reformatar código gerado e histórico. Um PR só pode ser mergeado com excepção registada se algum gate não puder correr; a excepção deve ser descrita no PR.

Os scripts equivalentes na raiz são `pnpm run typecheck`, `pnpm run test`, `pnpm run test:standalone`, `pnpm run test:api`, `pnpm run build` e `pnpm run verify`.

## 5. Gestão de mudanças

| Tipo de mudança | Exige | Registo |
|---|---|---|
| Funcional (rotas, regras, UI) | Issue + PR + CI + revisão | `CHANGELOG.md` da raiz |
| Estrutural ou documental | PR + validação adequada | `docs/CHANGELOG.md` |
| Base de dados (migração) | Revisão explícita + plano de rollback | `docs/database.md` e ambos os changelogs |
| Segredo ou variável de ambiente | Actualização de `.env.example` e `docs/CONFIGURATION.md`; nunca commitar valores | `docs/SECURITY.md` |
| Dependência | PR do Dependabot ou manual com lockfile actualizado | `docs/CHANGELOG.md` se estrutural |

`pnpm-lock.yaml` e `standalone-server/package-lock.json` são atualizados apenas quando as dependências mudam, nunca de forma opportunista. Ficheiros sob `src/generated/` são regenerados via Orval e não editados à mão.

## 6. Decisões e excepções

Uma decisão técnica relevante deve ser registada no documento canónico da área e no changelog correspondente, com: contexto, opções consideradas, decisão, consequências e responsável. Excepções temporárias a gates ou a convenções precisam de data de revisão e não se tornam permanentes sem nova decisão.

São decisões já registadas e que não devem ser revertidas sem novo debate: existência de dois backends (`standalone-server/` em produção e `apps/api/` para desenvolvimento/teste), preservação de documentação histórica em `docs/archive/`, uso de PostgreSQL/Supabase como única base de produção e ausência de lint obrigatório.

## 7. Segurança e responsável

Reportes de segurança seguem [`SECURITY.md`](SECURITY.md) e o canal privado de advisories. `.github/dependabot.yml` propõe actualizações semanais de dependências e actions. `.github/CODEOWNERS` identifica o responsável por revisão; se o repositório for transferido ou mudar de dono, actualizar esse ficheiro no mesmo PR.
