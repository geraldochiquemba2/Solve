# Configuração

> **Documento canónico.** Fonte de verdade: [`docs/AUDIT_REPORT.md`](AUDIT_REPORT.md). Em caso de conflito com documentação antiga, prevalece o relatório de auditoria.

Este documento lista **apenas nomes de variáveis**. Não reproduz segredos nem credenciais reais: o template `.env.example` contém placeholders e o Render guarda os valores sensíveis com `sync: false` em `render.yaml`. Consultar [`INSTALLATION.md`](INSTALLATION.md) para o procedimento de instalação.

## 1. Regras gerais

- **Prioridade no `standalone-server`:** `cfg(chave, valor_env)` usa primeiro a variável de ambiente do servidor e, se vazia, o valor da tabela `settings` (editável na UI do CRM). O cache da tabela é refrescado a cada 60 s (`index.js:85-102`).
- **Obrigatório em produção:** `API_KEY` e `JWT_SECRET`. Sem qualquer um deles, `NODE_ENV=production` faz o servidor terminar no arranque (`index.js:64-69`). Fora de produção, o arranque prossegue em modo dev inseguro com aviso.
- **Fail-closed:** com `NODE_ENV=production`, o código não devolve `devCode` no OTP do portal e recusa segredos por omissão na API TypeScript (`middlewares/auth.ts`). Cookies ficam com `secure: true`.
- **`VITE_*`:** são embutidos no bundle do browser; servem para URLs/IDs públicos. Nunca colocar credenciais reais numa variável `VITE_*`.
- O `.env.example` repete `FIT90_SYNC_INTERVAL_MS` em duas secções; é o mesmo nome, não uma variável distinta.

## 2. Aplicação, autenticação e rede

|Nome|Obrigatória|Default observado no código|Notas|
|---|---|---|---|
|`NODE_ENV`|Recomendada|— (só `?` no log de boot)|`production` ativa cookies `secure`, fail-closed de segredos e supressão do `devCode`.|
|`PORT`|Sim no frontend; no standalone tem default|Standalone: `3000`; Vite: **sem default, falha se ausente**|`vite.config.ts:8-28` exige `PORT` e `BASE_PATH` numéricos/válidos; `Dockerfile` fixa `PORT=5173` no stage frontend e `render.yaml` fixa `PORT=3000`.|
|`BASE_PATH`|Sim no build frontend|—|Exigido por `vite.config.ts`; usado como `base` do Vite. `Dockerfile` e `.env.example` usam `/`.|
|`JWT_SECRET`|Sim em produção|Vazio|Usado também para HMAC do CSRF.|
|`JWT_EXPIRES_IN`|Não|`24h`|Assinatura de JWT no standalone e na API TypeScript.|
|`API_KEY`|Sim em produção|Vazio|Chave mestra; comparação com `timingSafeEqual`.|
|`STUDIO_API_KEY`|Não|Vazio|Fallback de servidor para ingestão SamoraFit Studio; preferir chaves geradas no CRM.|
|`APP_URL`|Não|Vazio|Usado em allowlists de CORS e `return_url`; `wipayBase()` prefere `FRONTEND_URL` / `RENDER_EXTERNAL_URL` / `http://localhost:5173`.|
|`FRONTEND_URL`|Não|Vazio|Faz parte da allowlist de `return_url` e da base de retorno WiPay.|
|`CORS_ORIGIN`|Não|`RENDER_EXTERNAL_URL`, `http://localhost:5173` e domínio Cademi (quando presentes)|`render.yaml` omite esta variável e `FRONTEND_URL` intencionalmente: o Render injeta `RENDER_EXTERNAL_URL`, usado como fallback.|
|`RETURN_URL_ALLOWED_ORIGINS`|Não|Vazio|Origens permitidas para `return_url` do checkout (separadas por vírgula). Sem origens, o `return_url` é ignorado (fail-closed).|
|`RENDER_EXTERNAL_URL`|Não (injectado pelo Render)|Vazio|Base do próprio host; usado em CORS, `return_url`, self-ping e base de retorno.|
|`RENDER_URL`|Não|Vazio|Referenciado no mapa de variáveis; não aparece em `render.yaml`.|
|`RENDER_API_KEY`|Não|Vazio|Referenciado no mapa de variáveis; não aparece em `render.yaml`.|
|`LOG_LEVEL`|Não|`info`|API TypeScript (`lib/logger.ts`).|
|`ADMIN_EMAIL`|Não (seeds)|`admin@solvecorporate.ao` em `seed-cademi-db.cjs` / `fix-password.mjs`|Apenas seeds/admin local.|
|`ADMIN_PASSWORD`|Sim para `seed-cademi-db.cjs`|Vazio|Nunca definir em ficheiros versionados.|
|`ADMIN_PHONE`|Sim para `seed-cademi-db.cjs`|Vazio|—|
|`REPL_ID`|Não|—|Se definido com `NODE_ENV != production`, ativa plugins Replit no Vite.|

## 3. Base de dados

|Nome|Obrigatória|Default observado no código|Notas|
|---|---|---|---|
|`DATABASE_URL`|Sim (ou `CRM_DATABASE_URL`)|Vazio|URL Postgres. `render.yaml` pede o pooler transacional do Supabase (porta 6543) e `sync: false`.|
|`CRM_DATABASE_URL`|Recomendada em produção|Vazio|Precede `DATABASE_URL` no standalone, scripts de bootstrap e seeds. `render.yaml` pede a mesma URL da BD do CRM.|
|`DB_SSL_REJECT_UNAUTHORIZED`|Não|**Inconsistente — ver §7**|Controla validação do certificado TLS do Postgres.|
|`PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGDATABASE`, `PGSSLMODE`|Não|Apagadas ao arrancar|`index.js:22-24` remove estas variáveis para impedir que o driver `pg` as use em vez da connection string.|

O único fornecedor de base de dados em produção é o **Supabase**, através do pooler transacional (porta 6543). Não existe base Neon nem variável específica de Neon; `channel_binding=require` é removido das connection strings legadas antes da ligação.

## 4. Pagamentos — É-kwanza / AppyPay

|Nome|Obrigatória|Default observado no código|Notas|
|---|---|---|---|
|`EKWANZA_CLIENT_ID`|Não|Vazio (também lido de `settings`)|OAuth2 client-credentials.|
|`EKWANZA_CLIENT_SECRET`|Não|Vazio (também lido de `settings`)|—|
|`EKWANZA_RESOURCE`|Não|Vazio (também lido de `settings`)|—|
|`EKWANZA_GPO_URL`|Não|Standalone: `https://gwy-api.appypay.co.ao/v2.0`; API TS: URL de teste `gwy-api-tst`|Também lido de `settings`.|
|`EKWANZA_GPO_API_KEY`|Não|Vazio|Chave GPO; fallback para GPR quando `EKWANZA_GPR_API_KEY` não existe.|
|`EKWANZA_GPR_API_KEY`|Não|Vazio|Usado em operações GPR.|
|`EKWANZA_GPO_PAYMENT_METHOD`|Não|Vazio|Método de pagamento GPO.|
|`EKWANZA_REF_PAYMENT_METHOD`|Não|Vazio|Método de pagamento por referência.|
|`EKWANZA_ACCOUNT`|Não|Valor fixo em `render.yaml` e `.env.example`|Conta comerciante; valor não reproduzido aqui. Confirmar por ambiente.|
|`EKWANZA_ACCOUNT_NUMBER`|Não|Vazio|Também lido de `settings`; usado como `MerchantIdentifier`.|
|`EKWANZA_API_URL`|Não|API TS: URL de teste AppyPay `v2.0`|Não aparece em `render.yaml`.|
|`EKWANZA_AUTH_URL`|Não|API TS: URL de token Microsoft/AppyPay|Não aparece em `render.yaml`.|
|`EKWANZA_API_KEY`|Não|Vazio|Detalhe da integração na API TypeScript.|
|`EKWANZA_NOTIFICATION_TOKEN`|Não|Vazio|Detalhe da integração na API TypeScript.|
|`EKWANZA_MERCHANT_ID`|Não|Vazio|Detalhe da integração na API TypeScript.|
|`EKWANZA_MERCHANT_REGISTER_NUMBER`|Não|Vazio|Detalhe da integração na API TypeScript.|

## 5. Pagamentos — WiPay

|Nome|Obrigatória|Default observado no código|Notas|
|---|---|---|---|
|`WIPAY_CLIENT_ID`|Para checkout WiPay|Vazio (também lido de `settings`)|Sem credenciais, `mcx_express` cai no GPO É-kwanza.|
|`WIPAY_CLIENT_SECRET`|Para checkout WiPay|Vazio (também lido de `settings`)|—|
|`WIPAY_CHECKOUT_API`|Não|`https://api.wiza.ao`|Lida no código; não está no `.env.example`. O host de cobrança `WIPAY_HOST` é fixo (`https://api.wipay.ao`).|

## 6. Integrações

|Nome|Obrigatória|Default observado no código|Notas|
|---|---|---|---|
|`CADEMI_API_URL`|Não|Standalone: `https://brunosamora.cademi.com.br/api/v1`; API TS: vazio|Também lido de `settings`.|
|`CADEMI_API_KEY`|Não|Vazio|Auth das rotas Cademi.|
|`SUPABASE_URL`|Não|URL Supabase fixa no código/template/render|Valor não reproduzido aqui; confirmar por ambiente.|
|`SUPABASE_SERVICE_KEY`|Não|Vazio|Sem ela, o varrimento Fit90 e as rotas Supabase ficam desligados.|
|`SUPABASE_SERVICE_ROLE_KEY`|Não|Vazio|Usada por `scripts/import-leads.mjs` e pela edge function.|
|`CRM_API_URL`|Não|Vazio|Edge function e `import-leads.mjs`.|
|`CRM_API_KEY`|Não|Vazio|Edge function e `import-leads.mjs`.|
|`WHATSAPP_TOKEN`|Não|Vazio|Também lido de `settings`; sem ele, o OTP e as mensagens não são enviados.|
|`WHATSAPP_PHONE_NUMBER_ID`|Não|Vazio|Número ligado à Cloud API.|
|`WHATSAPP_VERIFY_TOKEN`|Não|Vazio|Verificação GET do webhook no standalone (`whatsapp.js`).|
|`WHATSAPP_WEBHOOK_VERIFY_TOKEN`|Não|Vazio|Nome alternativo usado em `apps/api/src/routes/whatsapp.ts`; divergência de nome em relação ao standalone.|
|`WHATSAPP_APP_SECRET`|Não|Vazio|Validação de `X-Hub-Signature-256`.|
|`WHATSAPP_API_VERSION`|Não|`v23.0`|Validado por regex `vN.N`; valor inválido cai no default.|
|`WHATSAPP_WABA_ID`|Não|Vazio|Scripts de templates/diagnóstico.|
|`WHATSAPP_DISPLAY_NAME`|Não|`SAMORAFIT` no código; `SamoraFit Studio` no template/render|Confirmar por ambiente.|
|`WHATSAPP_OTP_TEMPLATE`|Não|Vazio|Quando definido, o portal usa sempre template (nunca texto livre).|
|`WHATSAPP_OTP_LANGUAGE`|Não|`pt_PT`|—|
|`WHATSAPP_TIMEOUT_MS`|Não|`15000`|Timeout de envio à Graph API.|
|`WHATSAPP_CHECK_TIMEOUT_MS`|Não|`8000`|Timeout de verificação de ligação.|
|`WHATSAPP_API_URL`|Não|`https://graph.facebook.com/v17.0`|Apenas na API TypeScript; o standalone usa `WHATSAPP_API_VERSION`.|
|`WHATSAPP_API_KEY`|Não|Vazio|Legado na API TypeScript; o webhook atual não o usa.|
|`VITE_PAY4ALL_API_URL`|Não|Vazio|Frontend; o checkout Pay4All em `apps/web` é uma implementação simulada.|
|`VITE_PAY4ALL_API_KEY`|Não|Vazio|Frontend (valor público por definição `VITE_*`).|
|`VITE_VIRTUAGYM_API_URL`|Não|Vazio|Frontend; integração histórica.|
|`VITE_VIRTUAGYM_API_KEY`|Não|Vazio|Frontend (valor público por definição `VITE_*`).|
|`VITE_VIRTUAGYM_CLUB_ID`|Não|Vazio|Frontend; integração histórica.|
|`VITE_API_URL`|Não|Vazio no template; vazio no build Docker por omissão|Base da API no bundle. O `Dockerfile` só a define se passada como `ARG VITE_API_URL`.|
|`PORTAL_OTP_DEV_CODE`|Não|Vazio|Força devolução do `devCode` fora de produção; em produção é ignorado.|

## 7. Jobs, automações e timers

|Nome|Obrigatória|Default observado no código|Notas|
|---|---|---|---|
|`AUTOMATION_ENABLED`|Não|Ligado por omissão na lógica (`automationEnabled()` devolve `true` se vazio); `true` no template/render|Também lido de `settings` (`automation_enabled`).|
|`AUTOMATION_DRY_RUN`|Não|`false`|`true` ou `1` ativa simulação (eventos registados, sem ações externas).|
|`AUTOMATION_TICK_MS`|Não|`60000`|Fila de automações; `60000` no render.|
|`AUTOMATION_HYGIENE_MS`|Não|`86400000` (24 h)|Higiene diária; primeira execução aos 15 s após arranque.|
|`MEMBER_JOURNEY_TICK_MS`|Não|`60000`|Envios da jornada do membro; `60000` no render.|
|`MEMBER_JOURNEY_MAX_ATTEMPTS`|Não|`4` (limitado a 1–20)|Lida no código; não está no template.|
|`MEMBER_JOURNEY_RETRY_BASE_MINUTES`|Não|`15` (limitado a 1–1440)|Backoff exponencial; lida no código.|
|`EXPIRY_INTERVAL_MS`|Não|Standalone: `1800000` (30 min); API TS: `900000` (15 min)|`1800000` no render. Divergência documentada.|
|`WIPAY_CONFIRM_INTERVAL_MS`|Não|`1800000` (30 min)|Lida no código; não está no template/render.|
|`AUTOSYNC_INTERVAL_MS`|Não|`900000` (15 min)|Reconciliação de pendentes; `900000` no render.|
|`CADEMI_RETRY_INTERVAL_MS`|Não|`120000` (2 min)|Reentrega Cademi; `120000` no render.|
|`CADEMI_RETRY_MAX`|Não|`25`|Teto de tentativas; lida no código.|
|`FIT90_SYNC_INTERVAL_MS`|Não|`900000` (15 min)|Varrimento Fit90; `900000` no render.|
|`SELF_PING_URL`|Não|Vazio (cai em `RENDER_EXTERNAL_URL`)|Se vazio e sem `RENDER_EXTERNAL_URL`, keep-alive desligado.|
|`SELF_PING_INTERVAL_MS`|Não|`600000` (10 min)|Ping a `/healthz` com abort aos 20 s.|

## 8. Inconsistência de `DB_SSL_REJECT_UNAUTHORIZED`

O mesmo nome é interpretado de **duas formas diferentes** no repositório (problema #4 do relatório de auditoria; não foi alterado em código):

|Localização|Expressão|Resultado se a variável estiver vazia|
|---|---|---|
|`standalone-server/index.js:38`|`=== "true"`|`rejectUnauthorized: false` — certificado **não** validado|
|`standalone-server/automation.js` (`configure-automation` via `scripts/configure-automation.mjs:66`)|`=== "true"`|Validação desligada|
|`scripts/bootstrap-db.mjs:29-32`|`=== "false" ? false : true`|Validação **ligada**|
|`scripts/push-schema.mjs:9`|`!== 'false'`|Validação ligada|
|`packages/db/*.cjs` (seeds, `run-migration.cjs`)|`!== 'false'`|Validação ligada|

`render.yaml` define explicitamente `"false"` por causa do pooler do Supabase (cadeia self-signed); `.env.example` recomenda não definir em produção e reservar `false` para BD local com certificado self-signed. Operacionalmente, confirmar sempre qual ferramenta está a ser usada antes de alterar esta variável.

## 9. Diferenças dev vs. produção e valores do `render.yaml`

- `render.yaml` declara `NODE_ENV=production`, `PORT=3000`, `DB_SSL_REJECT_UNAUTHORIZED="false"`, os intervalos `EXPIRY_INTERVAL_MS=1800000`, `AUTOSYNC_INTERVAL_MS=900000`, `CADEMI_RETRY_INTERVAL_MS=120000`, `FIT90_SYNC_INTERVAL_MS=900000`, `AUTOMATION_TICK_MS=60000`, `MEMBER_JOURNEY_TICK_MS=60000`, `AUTOMATION_ENABLED="true"`, `AUTOMATION_DRY_RUN="false"`, `WHATSAPP_API_VERSION=v23.0`, `WHATSAPP_OTP_LANGUAGE=pt_PT` e `WHATSAPP_DISPLAY_NAME=SamoraFit Studio`. São valores **não secretos**, mas devem ser revistos em cada ambiente/conta.
- `SUPABASE_URL` e `EKWANZA_ACCOUNT` também têm valores fixos no `render.yaml`; são não secretos, mas igualmente dependentes do ambiente — confirmar antes de migrar ou clonar o serviço (os valores não são reproduzidos neste documento).
- Todos os segredos (`DATABASE_URL`, `CRM_DATABASE_URL`, `JWT_SECRET`, `API_KEY`, `STUDIO_API_KEY`, credenciais É-kwanza/WiPay/Supabase/Cademi/WhatsApp) estão com `sync: false`: têm de ser introduzidos no painel do Render por um operador.
- `FRONTEND_URL` e `CORS_ORIGIN` estão **intencionalmente ausentes** do `render.yaml`; o backend usa `RENDER_EXTERNAL_URL` (injetado pelo Render) como fallback.
- Em dev: segredos ausentes geram apenas aviso, cookies não `secure`, `devCode` pode ser devolvido no OTP (inclusive com `PORTAL_OTP_DEV_CODE=true`). Em produção: arranque recusado sem `API_KEY`/`JWT_SECRET`, cookies `secure`, sem `devCode`, e a API TypeScript não aceita chaves por omissão.
- O build Docker usa `PORT=5173` e `BASE_PATH=/` no stage frontend, e `ARG VITE_API_URL` vazio por omissão (URLs relativas, mesmo domínio). A imagem final usa `PORT=3000` por configuração do Render.
