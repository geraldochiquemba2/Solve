# Contribuição

> **Documento canónico.** Fonte da auditoria: [`docs/AUDIT_REPORT.md`](AUDIT_REPORT.md).

Este repositório tem uma regra operacional dominante: **preservar o comportamento existente**. Antes de propor qualquer alteração estrutural, confirmar todos os consumidores do ficheiro (imports, scripts, Dockerfile, `render.yaml`, testes e documentação). Papéis, branching e critérios de aprovação estão em [`GOVERNANCE.md`](GOVERNANCE.md).

## 1. Ambiente

- Node 20 e pnpm com Corepack; `npm` apenas para `standalone-server` (tem `package-lock.json` próprio).
- Seguir [`INSTALLATION.md`](INSTALLATION.md) e [`CONFIGURATION.md`](CONFIGURATION.md).
- Nunca commitar `.env`, credenciais, tokens ou valores de segredos, nem colar valores reais em PRs, issues ou documentação. Usar apenas os templates versionados `.env.example` e `supabase/.env.supabase.example`, ambos com placeholders.
- Valores sensíveis de desenvolvimento ficam no `.env` local (ignorado); em produção, no Render (`sync: false`) ou via `supabase secrets set`. O Supabase é o único fornecedor de base de dados; não introduzir dependências ou URLs do Neon.
- Não editar manualmente ficheiros sob `packages/api-client-react/src/generated/` ou `packages/api-zod/src/generated/`: são gerados a partir de `packages/api-spec/openapi.yaml` (Orval).

## 2. Convenções de código e nomenclatura

- Manter o estilo existente de cada área: JavaScript ESM (`"type": "module"`) em `standalone-server`, TypeScript nos pacotes do workspace.
- Não renomear ficheiros ou diretórios sem actualizar todas as referências e sem executar testes, typecheck e build.
- Rotas novas devem seguir o prefixo `/api/v1` e o padrão de resposta da área correspondente (`{ data: ... }` ou `{ error: ... }`).
- Alterações a regras de negócio, autenticação, webhooks, migrações ou variáveis de ambiente exigem avaliação explícita de impacto antes da implementação.
- Evitar introduzir nova arquitetura "por limpeza": o projecto já tem duas APIs e a mudança de uma delas não deve arrastar a outra sem necessidade.

## 3. Antes de abrir uma alteração

```powershell
pnpm install --frozen-lockfile
npm ci --prefix standalone-server
pnpm run verify
$env:PORT='5173'; $env:BASE_PATH='/'; pnpm run build
```

`pnpm run verify` agrupa typecheck, testes standalone e testes da API. A mesma sequência é executada automaticamente pela CI em `.github/workflows/ci.yml` em cada PR e em `push` a `main`/`prod`. Não existe lint obrigatório; `prettier` está disponível mas não é gate. Usar sempre `pnpm install --frozen-lockfile` e não desactivar `minimumReleaseAge`, `trustPolicy` ou `blockExoticSubdeps` sem decisão explícita. Regenerar clientes com `pnpm --filter @workspace/api-spec codegen` e nunca editar `src/generated/` à mão. Ver [`TESTING.md`](TESTING.md) para baseline e limitações.

## 4. Convenção de commits

O histórico usa **Conventional Commits** em português, com o título do PR a seguir o mesmo formato:

```text
fix(pagamentos): confirma wipay sem conciliacao manual
feat(pagamentos): reconcilia estados wipay
docs(auditoria): documenta estrutura e configuração
```

Tipos aceites: `feat`, `fix`, `docs`, `chore`, `refactor`, `test`. O escopo deve ser a área funcional (`pagamentos`, `auth`, `journey`, `studio`, `api`, `web`, `docs`, `db`). Não existe validação automática do formato.

## 5. Checklist de entrega

1. Confirmar a branch de entrega e o `HEAD` de referência; preservar alterações não commitadas alheias. Nunca usar `git reset --hard`, `git clean -fd` ou `git stash` sobre trabalho existente.
2. Delimitar as alterações e confirmar que nenhum path de runtime, import, script, build, deploy, migration, lockfile ou teste foi mudado quando a alteração for apenas documental.
3. Executar os quatro comandos da secção 3; se algum não puder ser executado, registá-lo como "não verificado".
4. Actualizar o documento canónico da área afectada no mesmo conjunto de alterações.
5. Classificar a entrada: funcional → `CHANGELOG.md` da raiz; estrutural/documental → [`docs/CHANGELOG.md`](CHANGELOG.md).
6. Se documentação histórica for arquivada: nota de estado no início, actualização de links relativos e entrada no índice `docs/archive/README.md`.
7. Preencher o template `.github/pull_request_template.md`: ficheiros, issue ligada, comandos, resultados, riscos, excepções não verificadas e confirmação de que os ficheiros WIP foram preservados.
8. Abrir o PR com a CI verde e aguardar revisão do owner em `.github/CODEOWNERS`.

Branches de trabalho: criar a partir de `main` (ex.: `entrega`); `audit/restructure-docs` permanece apenas como referência histórica da auditoria.

## 6. Documentação

A documentação canónica está ligada no [`README.md`](../README.md). Documentação histórica com referências a OVG/catraca ou baselines antigos foi preservada em `docs/archive/` com índice, mas não deve ser usada como fonte de verdade. `docs/tecnica/`, `docs/cliente/` e `docs/INTEGRACAO-SAMORAFIT-STUDIO.md` mantêm os caminhos originais por referências em mensagens da API ou na interface. Ao alterar código, actualizar o documento canónico correspondente no mesmo PR.
