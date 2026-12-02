# Deploy

> **Documento canónico.** Fonte de verdade: [`docs/AUDIT_REPORT.md`](AUDIT_REPORT.md). Em caso de conflito com documentação antiga, prevalece o relatório de auditoria.

O deploy em produção é feito no Render a partir do `Dockerfile` da raiz. O backend executado é **`standalone-server/index.js`**; `apps/api` não é copiado nem iniciado pela imagem.

## 1. Dockerfile — estágios

|Estágio|Base|Acções|
|---|---|---|
|`frontend`|`node:20`|`corepack enable` + `corepack prepare pnpm@latest --activate`; copia `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `package.json`, `tsconfig.base.json`, `apps/web/package.json`, `packages/api-client-react/package.json`; `pnpm install --frozen-lockfile`; copia `apps/web/` e `packages/api-client-react/`; define `PORT=5173`, `BASE_PATH=/` e `ARG VITE_API_URL=` (vazio por omissão); `pnpm --filter @workspace/solve-crm run build`.|
|runtime|`node:20`|`WORKDIR /app`; `COPY standalone-server/ .`; `npm ci --omit=dev`; `COPY --from=frontend /frontend/apps/web/dist/public ./public`; `EXPOSE 3000`; `USER node`; `CMD ["node", "index.js"]`.|

O output do frontend é `apps/web/dist/public` (`vite.config.ts:57-60`) e é servido pelo `standalone-server` como ficheiros estáticos. A imagem final não contém a API TypeScript.

## 2. `PORT` e `BASE_PATH` no build

`apps/web/vite.config.ts:8-28` lança erro se `PORT` estiver ausente, não numérico ou `<= 0`, e se `BASE_PATH` estiver ausente. Consequentemente:

```powershell
# Build local correto
$env:PORT='5173'; $env:BASE_PATH='/'; pnpm run build
```

Sem essas variáveis, `pnpm run build` falha (problema pré-existente #10 da auditoria). O `Dockerfile` já define ambos no estágio `frontend`, por isso o build no Render não precisa de os receber do exterior. O aviso de chunk > 500 kB é não fatal.

`VITE_API_URL` entra no bundle como **argumento de build** (`ARG VITE_API_URL=`); por omissão fica vazio e o frontend usa URLs relativas (same-origin). Só definir se a API viver noutro host.

## 3. Configuração no Render (`render.yaml`)

|Item|Valor/efeito|
|---|---|
|`type` / `name` / `runtime`|`web` / `solve-crm-api` / `docker`|
|`dockerfilePath`|`./Dockerfile`|
|Variáveis com `sync: false`|`DATABASE_URL`, `CRM_DATABASE_URL`, `JWT_SECRET`, `API_KEY`, `STUDIO_API_KEY`, credenciais É-kwanza e WiPay, `SUPABASE_SERVICE_KEY`, Cademi e WhatsApp. Devem ser preenchidas no painel; nunca versionar valores.|
|Valores fixos não secretos|`NODE_ENV=production`, `PORT=3000`, `DB_SSL_REJECT_UNAUTHORIZED="false"`, intervalos de jobs, `AUTOMATION_*`, `MEMBER_JOURNEY_TICK_MS`, `WHATSAPP_API_VERSION`, `WHATSAPP_DISPLAY_NAME`, `WHATSAPP_OTP_LANGUAGE`, `SUPABASE_URL`, `EKWANZA_ACCOUNT`. Confirmar por ambiente/conta — ver [`CONFIGURATION.md`](CONFIGURATION.md).|
|`FRONTEND_URL` / `CORS_ORIGIN`|Intencionalmente ausentes: o backend usa `RENDER_EXTERNAL_URL` (injetado pelo Render) como fallback.|
|`healthCheckPath`|`/healthz`|
|`autoDeploy`|`true`|

`DB_SSL_REJECT_UNAUTHORIZED="false"` é uma decisão explícita para o pooler do Supabase (cadeia self-signed). Atenção à inconsistência de interpretação entre ferramentas documentada em [`CONFIGURATION.md`](CONFIGURATION.md).

## 4. Arranque e health check

```text
node index.js
  -> remove PGHOST/PGPORT/PGUSER/PGPASSWORD/PGDATABASE/PGSSLMODE
  -> CRM_DATABASE_URL || DATABASE_URL -> Pool pg (TLS conforme DB_SSL_REJECT_UNAUTHORIZED)
  -> fail-closed se NODE_ENV=production e API_KEY/JWT_SECRET em falta
  -> log [boot] com NODE_ENV, presença de API_KEY/JWT_SECRET e SUPABASE (só nomes/estado)
  -> DDL IF NOT EXISTS: WhatsApp, automações, jornada, portal, promos, Studio
  -> app.listen(PORT || 3000)
  -> timers: self-ping, EXPIRY, WIPAY-CONFIRM, AUTOSYNC, CADEMI-RETRY, FIT90, AUTOMATION, JOURNEY, higiene
```

`GET /healthz` responde `{ "status": "ok", "timestamp": ... }` e **não consulta a base de dados**: o Render pode considerar o serviço saudável com a BD indisponível. Verificar a BD separadamente.

## 5. Verificações pós-deploy

1. `GET https://<host>/healthz` → `200` e `status: "ok"`.
2. Logs de boot: confirmar `[boot]` com `API_KEY=ok`, `JWT_SECRET=ok` e `SUPABASE=ok` (ou `varrimento OFF` se o varrimento Fit90 estiver desligado de propósito).
3. Login de staff (`POST /api/v1/auth/login`) e carregamento do CRM/backoffice.
4. Portal: pedido/verificação de OTP (depende de WhatsApp Cloud API e template aprovado).
5. Pagamentos: criar um pagamento de teste controlado, confirmar webhook WiPay/É-kwanza e SSE `/api/v1/payments/stream`.
6. Cademi: `GET /api/v1/cademi/health` e verificação do acesso real após uma entrega confirmada (`metadata.cademi_delivery='sent'`).
7. Automações e jornada: `GET /api/v1/automations/status` e `GET /api/v1/member-journey`; confirmar que as filas processam sem erros nos logs.
8. Studio: `GET /api/v1/integrations/samorafit-studio/status` e leitura no backoffice.
9. Fit90: `GET /api/v1/leads/fit90-pendentes` e, se aplicável, o hook Supabase com `X-API-Key`.
10. Confirmar configuração de CORS/return_url para o domínio real (o `render.yaml` não define `FRONTEND_URL`/`CORS_ORIGIN`).

Não usar o health check como único sinal de saúde.

## 6. Reversão (rollback)

- `autoDeploy: true`: um push para a branch ligada dispara deploy. Para estabilizar uma reversão, confirmar o fluxo de deploy da conta Render e evitar pushes entretanto.
- A reversão costuma passar por reimplementar um commit/imagem anterior no painel do Render; confirmar a opção exata disponível na conta antes de precisar dela.
- **Variáveis não são revertidas automaticamente** com o código: os valores `sync: false` têm de ser conferidos depois de qualquer mudança de serviço/conta. O script `scripts/migrar-render-env.ps1` (lançado por `migrar-render-env.cmd`) migra variáveis entre IDs de serviço; usa IDs, não segredos em ficheiros.
- **Schema da BD não reverte com o deploy.** As DDL do standalone são aditivas (`IF NOT EXISTS`), mas as migrations em `packages/db/drizzle` incluem `0007_drop_gym.sql` com `CASCADE` — nunca executar no ambiente errado.
- Se o deploy anterior usou outro `VITE_API_URL`, o bundle muda consoante o build; confirmar se o rollback precisa de reconstruir o frontend com o argumento correto.
- Estado em memória (rate limits, SSE, guards de sync, `_cademiKick`) reinicia com o contentor; não é persistido.

## 7. Supabase / edge function

- `supabase/functions/push-lead-to-crm/index.ts` usa `CRM_API_URL`, `CRM_API_KEY`, `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY`; é acionada por trigger em `fit90_leads` e chama `POST /api/v1/leads/fit90-hook` (com `X-API-Key = API_KEY`). A idempotência é por `external_id`.
- O job `FIT90_SYNC` do standalone é uma via alternativa para leads com `pushed=false`; depende de `SUPABASE_SERVICE_KEY`. Se ambas estiverem ativas, verificar duplicação/estado `pushed` antes de mudar uma delas.
- `supabase/config.toml` acompanha a configuração local da edge function; não contém segredos.

## 8. Caveats operacionais

- Uma única instância é assumida: estado em memória não é partilhado; rate limits e SSE não sobrevivem a múltiplas réplicas.
- Keep-alive anti-hibernação depende de `SELF_PING_URL` ou `RENDER_EXTERNAL_URL`; sem eles, o serviço pode adormecer em planos free.
- `DB_SSL_REJECT_UNAUTHORIZED="false"` mantém a ligação cifrada mas sem validação de certificado no standalone: avaliar o risco com a equipa de segurança.
- Divergência `standalone-server` vs `apps/api` (rotas, defaults de `EXPIRY_INTERVAL_MS`, webhook É-kwanza da API TypeScript sem o processador verificado). Correções em produção devem visar o standalone.
- Checkout Pay4All na landing é simulado; não o tratar como cobrança real.
- CI versionada em `.github/workflows/ci.yml` valida PRs e `push` a `main`/`prod`; não existe gate de lint obrigatório. O deploy manual continua documentado em [`TESTING.md`](TESTING.md) e [`GOVERNANCE.md`](GOVERNANCE.md).
- Documentação histórica em `docs/archive/`, `docs/tecnica/*` e `docs/cliente/*` contém referências a OVG/catraca e contagens desatualizadas; não a usar como fonte operacional. `README.md` e `docs/workflows.md` estão atualizados e não descrevem OVG/catraca como funcionalidade ativa.
