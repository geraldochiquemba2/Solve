# Changelog

## Integração SamoraFit Studio (ginásio)
- Ingestão autenticada por chave dedicada (`X-API-Key`/Bearer) em
  `/api/v1/integrations/samorafit-studio` (`/sync`, `/events`, `/status`).
- Tabelas `studio_*` para clientes, planos, subscrições, pagamentos, faturas,
  reembolsos, alocações, chaves e log de sincronização (migração 0008).
- Ligação automática de clientes/planos ao CRM e área no front
  **Ecossistema → SamoraFit Studio**, com dados sincronizados, filtros,
  exportação para Excel e ligações profundas por vista. A gestão de chaves
  fica na mesma página, restrita a administradores.
- Documentação de entrega em `docs/INTEGRACAO-SAMORAFIT-STUDIO.md`.

## Remoção da integração do ginásio (Solve Access / OVG)
- Removidas rotas, páginas, hooks, jobs e colunas OVG/catraca do standalone, apps/api e apps/web.
- Nova migração packages/db/drizzle/0007_drop_gym.sql (DROP das tabelas e colunas legadas).
- Portal do cliente mantém aulas via subscriptions.lessons_total/lessons_done.

## Segurança ronda 2 (resposta ao relatório externo 24/09/2026, 17 itens)
- RBAC no standalone (`requireRole`): settings/planos/automações/import/syncs
  externas→gestor+; convites/toggle users→admin; cancelar pagamento→financeiro+;
  apagar lead→gestor+. `apps/api` já tinha `authorize()`; fechado `GET /users/:id`
  (próprio-ou-chefia).
- Erros 500 genéricos em 52 rotas + handler global + `x-powered-by` off.
- Chave API só via header (`?api_key=` removido); streams SSE via cookie
  httpOnly (`withCredentials`); cookies lidos sem dependências.
- Password mínima 8 também no reset; convites com papel validado.
- Frontend: `authHeaders()` (Bearer primeiro) em todas as páginas; removido
  `?api_key=` dos streams.
- Linha falsa `AUDIT_NONEXISTENT_TEST` + 10 testes sem cliente apagados da BD.
- Docs: tabela VULN-01..17 em `10-SEGURANCA.md` + checklist de rotação/histórico.
- Por fazer (cliente): rodar Neon/OVG/É-kwanza/Cademi + purgar histórico Git.

## Segurança Set/2026 (parte 1: apps/api · parte 2: standalone · parte 3: scripts/front/deploy)
- Auth fail-closed (`JWT_SECRET`/`API_KEY` sem fallbacks públicos; recusa
  arranque em prod; timing-safe); portal isolado (tokens `cliente` fora do staff).
- Registo público só `comercial|financeiro|operacional`; removido backdoor dev;
  reset token fora dos logs; logout com flags de cookie.
- OTP anti-enumeração (resposta genérica, sem `devCode`, sem OTP para
  desconhecidos; comparação timing-safe). Testes atualizados ao novo contrato.
- Webhook É-kwanza verificado (`lib/ekwanza-callback.ts` + standalone):
  valida formato, nunca cria pagamentos, só muda estado com confirmação GPO,
  divergência de valor e falta de confirmação ficam `pendente` + metadata.
- Standalone: `/db-*` removido (410); `/terminal/unlock`, streams, `ovg-status`,
  `sync-status`, proxy `solve-access` e ingestão (`sync`, `ovg-sync`, `edge/*`)
  com auth (`X-API-Key` nas máquinas do ginásio); headers mínimos; rate-limit
  em memória; `express.json` 100kb; webhook Cademi validado; logs OVG
  sem despejos; unlock `502 ok:false` em falha.
- Scripts `packages/db/*` + `apps/api/fix-password.mjs` sem segredos (tudo via
  env, bcrypt, abortam sem env); `apps/api/src/standalone.ts` morto apagado.
- Frontend sem chaves (`App.tsx`, `use-api.ts`, `pay-widget.js`, `dev.ps1`);
  Supabase `push-lead-to-crm` fail-closed; `Dockerfile` com `USER node` +
  `npm ci --omit=dev`.
- Docs: `docs/tecnica/10-SEGURANCA.md` (auditoria, máquinas do ginásio, rotação,
  riscos residuais). Verificação: typecheck `apps/api` 0 erros; `apps/web`
  16 erros pré-existentes (eram 17); testes API com 48 falhas pré-existentes
  de mocks neste ambiente (iguais antes/depois) + 1 teste novo de segurança.

## Limpeza entrega Set/2026 (não publicado)
- Removidos scripts de diagnóstico com segredos hardcoded (`check-data.cjs`,
  `check-today.cjs`, `check-ghosts.py`, `check-neon.py`, `packages/db/check-data.cjs`),
  `temp-install.json`, `apps/mockup-sandbox/`, ficheiros Replit
  (`replit.md`, `.replit`, `.replitignore`, `.replit-artifact/`),
  pastas vazias `artifacts/`, `.agents/skills/`.
- `.gitignore` passa a ignorar `.replit-artifact/`.
- Docs reescritos para entrega: `README.md`, `docs/archive/ENTREGA-SAMORAFIT.md`,
  `docs/cliente/00–04` em português simples de Angola.
- Entrega exclui sempre: `node_modules/`, `dist/`, `*.tsbuildinfo`, `.env*` com valores.

## Quota Neon Set/2026 (não publicado)
- Causa do login cair: projeto `academia` excedeu transferência (5.99/5GB) → Neon bloqueia.
- Corte de consumo: frontend dashboards/listas 30s→5min, pagamentos 20–30s→2min,
  catraca crítica 1min, `refetchOnWindowFocus/Reconnect: false`; OVG 2min→30min;
  auto-sync É-kwanza standalone 60s→5min; SSE 3–5s→10–15s (só com clientes).
- Typecheck: `apps/api` passa; `apps/web` mantém 17 erros pré-existentes.
- Desbloqueio exige upgrade do plano Neon ou reset do ciclo (ação no dashboard).

## Reorg Set/2026 (não publicado)
- `artifacts/*` → `apps/*`, `lib/*` → `packages/*` (histórico preservado com `git mv`).
- `render.yaml` sem segredos (tudo `sync: false`); `.gitignore` saneado; `.env.example` criado.
- `Dockerfile` com `ARG VITE_API_URL`; `.dockerignore` com `.env*`.
- `iniciar-crm.cmd` / `iniciar-tunnel.cmd` portáteis (path relativo + `cloudflared` no PATH).
- Docs: `docs/tecnica/*` + `docs/cliente/*` + `ARQUITETURA.md` + `RUNBOOK.md` + `README.md` + `docs/archive/ENTREGA-SAMORAFIT.md`.
- Segurança pendente: rodar `OVG_PASSWORD` / `EKWANZA_SECRET` / `JWT_SECRET` expostos; fechar `db-*`/sync/unlock sem auth; remover fallbacks hardcoded.
