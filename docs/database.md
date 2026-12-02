# Base de dados

> **Documento canónico.** Fonte de verdade: [`docs/AUDIT_REPORT.md`](AUDIT_REPORT.md). Em caso de conflito com documentação antiga, prevalece o relatório de auditoria.

 Este documento descreve o estado do código em 2026-11-25. **Nenhuma ligação foi aberta a nenhuma base de dados durante a auditoria**: o estado físico de uma instalação específica só pode ser confirmado com `psql`/consola da base. O runtime de produção é `standalone-server/index.js`; ele cria e repara estruturas no arranque, pelo que as migrations e o schema Drizzle não descrevem, por si só, a base real.

## 1. SGBD e ligação

| Item | Estado verificado |
|---|---|
| SGBD | PostgreSQL. O deploy usa Supabase através do pooler transacional (porta 6543, conforme comentário em `render.yaml`). |
| Cliente de produção | `pg` (`node-postgres`) em `standalone-server/index.js`. |
| Cliente Drizzle | `drizzle-orm/node-postgres` em `packages/db/src/index.ts`, sobre o driver `pg`. Não existe dependência directa de cliente serverless no workspace. |
| URL | `CRM_DATABASE_URL || DATABASE_URL`. `render.yaml` declara ambas com o mesmo valor previsto. |
| Variáveis `PG*` | O standalone elimina `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGDATABASE` e `PGSSLMODE` antes de criar o `Pool`, para impedir que o Render injecte uma ligação diferente da connection string. |
| `channel_binding` | Removido da connection string tanto no standalone como em `packages/db/src/index.ts`, porque o `pg` não suporta esse parâmetro. |
| TLS | Divergência documentada: `packages/db` usa `rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== "false"`; o standalone usa `rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED === "true"`. Em `render.yaml` o valor é explicitamente `"false"`. Não alterar esta configuração sem decisão operacional. |

A configuração dinâmica em `settings` é lida por `cfg()` como alternativa às variáveis de ambiente; a prioridade verificada é: valor de ambiente não vazio → valor em `settings` → valor por omissão no código (`standalone-server/index.js:96-102`).

## 2. Schema Drizzle

Fonte: `packages/db/src/schema/index.ts`. Contém **9 enums** e **32 tabelas**, além de 4 relações Drizzle.

### 2.1 Enums

| Enum | Valores |
|---|---|
| `user_role` | `administrador`, `gestor`, `comercial`, `financeiro`, `operacional` |
| `lead_status` | `novo_lead`, `contacto`, `qualificado`, `proposta`, `negociacao`, `convertido`, `perdido` |
| `customer_state` | `activo`, `inactivo`, `em_atraso`, `suspenso` |
| `payment_status` | `pendente`, `confirmado`, `rejeitado`, `reembolsado`, `em_atraso`, `expirado` |
| `integration_status` | `operacional`, `atencao`, `erro`, `inativo` |
| `plan_periodicity` | `mensal`, `trimestral`, `semestral`, `anual` |
| `webhook_status` | `pendente`, `entregue`, `falha`, `reprocessado` |
| `automation_status` | `activo`, `inactivo` |
| `promo_type` | `percent`, `fixed` |

### 2.2 Tabelas declaradas

| Grupo | Tabelas | Notas |
|---|---|---|
| Utilizadores e leads | `users`, `leads`, `lead_contacts`, `lead_campaigns`, `notifications` | `leads.owner_id` referencia `users`; contactos/campanhas referenciam `leads`; notificações referenciam `users` e `leads`. |
| Clientes e negócio | `customers`, `plans`, `subscriptions`, `payments`, `checkins` | `subscriptions` referencia clientes e planos; `payments` referencia clientes e, opcionalmente, subscrições. |
| Resíduos históricos de ginásio/Cademi | `access`, `courses`, `customer_courses` | Continuam no schema Drizzle, mas a integração Solve Access/OVG/catraca não está activa no código actual. |
| Integração e infra-estrutura | `integrations`, `webhooks`, `webhook_deliveries`, `automations`, `audit_logs`, `settings`, `api_keys`, `portal_otps` | `webhook_deliveries` referencia `webhooks`; `api_keys` pode referenciar `users`. |
| SamoraFit Studio | `studio_customers`, `studio_plans`, `studio_subscriptions`, `studio_payments`, `studio_invoices`, `studio_refunds`, `studio_payment_allocations`, `studio_api_keys`, `studio_sync_log` | Espelho isolado dos dados recebidos por ingestão; `studio_customers.crm_customer_id` e `studio_plans.crm_plan_id` ligam ao CRM quando existe correspondência. |
| Promoções | `promo_codes`, `promo_usages` | `promo_usages` referencia `promo_codes`, `users` e `customers`; `user_key` suporta o limite de uso por utilizador. |

Relações Drizzle explícitas: `payments → customers`, `customers → payments`, `leads → lead_contacts`/`lead_campaigns`, `lead_campaigns → leads`. Outras relações existem como FK nas definições das tabelas.

## 3. Estruturas criadas ou reparadas no arranque

O standalone executa DDL com `CREATE TABLE IF NOT EXISTS` e `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` (`standalone-server/index.js:552-893`) e nos módulos importados. Isto torna a aplicação dependente de permissões de DDL na base de produção.

| Estrutura | Origem |
|---|---|
| `lead_contacts`, `notifications`, `lead_campaigns`, `settings`, `promo_codes`, `promo_usages` | `standalone-server/index.js` |
| Colunas adicionadas | `customers.cademi_id`, `customers.joined_at`, `customers.gender`, `customers.whatsapp_opt_in`; `payments.expires_at`, `payments.entity`; `leads.external_id`, `whatsapp`, `produto_interesse`, `proximo_contato`, `motivo_perda`, `ultimo_contato_at`, `owner_id`; `users.login_count`; `subscriptions.lessons_total`, `lessons_done` |
| `payments.customer_id` | O standalone executa `ALTER COLUMN DROP NOT NULL` para aceitar pagamentos criados por webhook. |
| `whatsapp_messages` | `standalone-server/whatsapp.js` |
| `automation_events` | `standalone-server/automation.js` |
| `member_journey_steps`, `member_journey_runs` | `standalone-server/journey.js` e migration `0009` |
| `portal_otps` | `standalone-server/portal.js` e schema Drizzle |
| Tabelas `studio_*` | `standalone-server/studio-integration.js`, migration `0008` e schema Drizzle |

`ensurePromoSchema()` também converte uma forma antiga das tabelas de promoções (`id` `SERIAL`/`INT`, `customer_id` texto) para UUID com `md5` determinístico e preserva apenas referências válidas.

## 4. Migrations versionadas

`packages/db/drizzle/meta/_journal.json` regista, por ordem:

1. `0000_empty_hydra`
2. `0001_bruno_samora`
3. `0002_lead_tracking`
4. `0003_user_login_count`
5. `0004_add_promo_codes`
6. `0005_promo_usages_user_key`
7. `0006_notifications`
8. `0007_drop_gym`
9. `0008_studio`
10. `0009_lead_interests_journey`

`0007_drop_gym.sql` é destrutiva: remove `acessos`, `clientes`, `terminais`, `ovg_members`, `sync_log` e `solve_access_logs` com `CASCADE`, além de colunas `ovg_*` em várias tabelas. O comando `node scripts/bootstrap-db.mjs` aplica todos os ficheiros `.sql` por ordem; confirmar sempre a base de destino antes de o executar.

## 5. Drift conhecido

| Drift | Impacto |
|---|---|
| `member_journey_steps` e `member_journey_runs` existem na migration `0009` e no DDL do journey, mas **não** no schema Drizzle. | Clientes Drizzle não têm estes modelos; a API de jornada usa SQL raw. |
| `whatsapp_messages` e `automation_events` existem no DDL de runtime, mas não no schema Drizzle. | O mesmo efeito: escrita e consulta feitas em SQL raw. |
| `settings` no Drizzle é `id uuid`, `key` única e `value jsonb`; no DDL do standalone é `key TEXT PRIMARY KEY`, `value TEXT`. | A forma real depende de qual DDL criou a tabela primeiro. O código tolera `value` como texto ou objecto. |
| `payments.customer_id` é `NOT NULL` no schema, mas o standalone remove a restrição. | Uma base criada apenas pelas migrations pode rejeitar pagamentos sem cliente que o produção aceita. |
| `users.login_count`, `subscriptions.lessons_total`/`lessons_done`, `customers.joined_at`, `gender` e `whatsapp_opt_in` nem todos estão representados no Drizzle da mesma forma que no runtime. | Drizzle e SQL raw podem ver conjuntos de colunas diferentes. |
| `DB_SSL_REJECT_UNAUTHORIZED` tem semântica invertida entre o standalone e as restantes ferramentas `pg`. | Uma mudança de valor pode alterar a verificação TLS apenas em alguns processos. |

Não corrigir estes desvios sem decisão explícita: o objectivo da auditoria foi preservar o comportamento actual.

## 6. Operação segura

- Usar `CRM_DATABASE_URL` como fonte principal; manter `DATABASE_URL` alinhada quando o Render exigir ambas.
- Não registar connection strings em logs, comandos partilhados ou ficheiros versionados.
- Antes de `bootstrap-db.mjs`, `drizzle-kit push` ou qualquer migração, confirmar o ambiente e fazer backup.
- Para o estado real de uma instalação, inspecionar tabelas/colunas directamente; este documento descreve intenção de código, não um snapshot da base.

Ver também [`INSTALLATION.md`](INSTALLATION.md) para os comandos de preparação e [`AUDIT_REPORT.md`](AUDIT_REPORT.md) para o inventário completo.
