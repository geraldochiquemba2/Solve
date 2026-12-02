# Arquivo documental

> **Documento canónico.** Fonte da auditoria: [`../AUDIT_REPORT.md`](../AUDIT_REPORT.md).

Esta pasta contém documentação histórica movida da raiz e da raiz de `docs/` em 2026-11-25. Os ficheiros foram preservados integralmente, com apenas as referências relativas necessárias actualizadas.

## Conteúdo

| Ficheiro | Origem anterior | Estado |
|---|---|---|
| `ENTREGA-SAMORAFIT.md` | raiz do repositório | Registo de entrega; contém contexto histórico OVG/catraca |
| `PRODUCTION_READINESS_AUDIT.md` | raiz do repositório | Auditoria point-in-time com contagem antiga de ficheiros |
| `REPOSITORY_CLEANUP_REPORT.md` | raiz do repositório | Relatório de limpeza point-in-time |
| `REPOSITORY_FILE_CLASSIFICATION.md` | raiz do repositório | Anexo de classificação do relatório anterior |
| `BASELINE_REPORT.md` | `docs/BASELINE_REPORT.md` | Baseline antigo de ambiente/build/testes |
| `TEST_BASELINE.md` | `docs/TEST_BASELINE.md` | Baseline antigo de testes (25 testes standalone; hook timeout no Vitest) |
| `REPOSITORY_ARCHITECTURE.md` | `docs/REPOSITORY_ARCHITECTURE.md` | Arquitetura descrita em outubro de 2026 |
| `repository-structure.md` | `docs/repository-structure.md` | Árvore antiga (316 ficheiros) |

## Regras

- Estes ficheiros **não** são a fonte de verdade técnica. Em caso de conflito, prevalecem o [`README.md`](../../README.md) da raiz, os documentos canónicos em [`docs/`](../) e o [`relatório de auditoria`](../AUDIT_REPORT.md).
- Não apagar estes documentos sem confirmação: podem ser usados em auditorias, handovers e processos externos.
- `docs/tecnica/` e `docs/cliente/` permanecem nos caminhos originais porque `standalone-server/index.js` referencia `docs/tecnica/10-SEGURANCA.md` em mensagens de erro devolvidas pela API; mover essa pasta alteraria texto observável da aplicação.
- Novos documentos históricos devem entrar aqui com uma nota de data e estado no início do ficheiro.
