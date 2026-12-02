---
name: Funcionalidade ou melhoria
about: Nova capacidade ou alteração de comportamento
title: 'feat: '
labels: enhancement
assignees: ''
---

## Problema ou oportunidade

## Resultado desejado

## Área afectada

- [ ] Landing / captação
- [ ] Portal do cliente
- [ ] Admin / CRM
- [ ] Pagamentos
- [ ] Automações / WhatsApp
- [ ] Integração Cademi / Studio
- [ ] Base de dados / infraestrutura
- [ ] Documentação

## Abordagem proposta

## Compatibilidade

- [ ] Não altera contratos de API existentes
- [ ] Não altera migrações aplicadas
- [ ] Não altera variáveis de ambiente sem actualizar `.env.example` e `docs/CONFIGURATION.md`
- [ ] Não duplica regras entre `standalone-server/` e `apps/api/`

## Critérios de aceitação

1.
2.

## Verificação

- [ ] `pnpm run typecheck`
- [ ] `pnpm run test`
- [ ] Build com `PORT` e `BASE_PATH`
- [ ] Documentação canónica actualizada
