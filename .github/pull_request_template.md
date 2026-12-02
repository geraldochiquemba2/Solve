## Resumo

Descrever a alteração e a área afectada.

## Ligação à issue

Ex.: Closes #123

## Tipo de alteração

- [ ] `feat` — nova funcionalidade
- [ ] `fix` — correcção
- [ ] `docs` — documentação
- [ ] `chore` / `refactor` / `test` — manutenção

## Checklist

- [ ] Li `docs/CONTRIBUTING.md` e `docs/GOVERNANCE.md`
- [ ] Preservei alterações não commitadas alheias; não usei `reset --hard`, `clean -fd` ou `stash` destrutivo
- [ ] Não alterei lockfiles, migrações, deploy ou contratos sem necessidade
- [ ] Não commiti segredos nem valores reais de `.env`
- [ ] Não editei ficheiros sob `src/generated/`
- [ ] Actualizei a documentação canónica da área afectada
- [ ] Actualizei `CHANGELOG.md` (funcional) ou `docs/CHANGELOG.md` (estrutural/documental)

## Verificação executada

```text
pnpm run typecheck
pnpm run test
PORT=5173 BASE_PATH=/ pnpm run build
```

Resultado:

## Riscos e excepções

Listar comandos não executados, impactos em produção e decisões de risco.
