# Workflows

> **Documento canónico.** Fonte de verdade: [`docs/AUDIT_REPORT.md`](AUDIT_REPORT.md). Em caso de conflito com documentação antiga, prevalece o relatório de auditoria.

Substitui o antigo `docs/workflows.md`. Fluxos verificados por leitura do código e pelo relatório de auditoria de 2026-11-25. A integração com ginásio/catraca/OVG **não está activa** no código atual; restam apenas referências históricas noutros documentos.

Existem **duas implementações do mesmo domínio**: `standalone-server/index.js` (produção, Docker/Render) e `apps/api` (TypeScript, dev/teste, não deployada). Onde divergem, está assinalado.

## 1. Convenções

|Símbolo|Significado|
|---|---|
|⛔|Token de staff (`Authorization: Bearer` / sessão CRM)|
|👤|Sessão de cliente (`portal_token`)|
|🔑|Chave de API (`X-API-Key`)|
|📡|Superfície HTTP pública|
|🔁|Job automático (timer interno)|

## 2. Workflow de desenvolvimento

|Acção|Comando|Notas|
|---|---|---|
|Instalar workspace|`pnpm install --frozen-lockfile`|Políticas de supply chain em `pnpm-workspace.yaml`.|
|Instalar standalone|`npm ci --prefix standalone-server`|Lockfile próprio; não pertence ao workspace pnpm.|
|Frontend dev|`$env:PORT='5173'; $env:BASE_PATH='/'; pnpm --filter @workspace/solve-crm dev`|`vite.config.ts` exige ambas as variáveis.|
|API TS dev|`pnpm --filter @workspace/api-server build; pnpm --filter @workspace/api-server dev`|`dev:unix` para shells Unix.|
|Standalone local|`node index.js` a partir de `standalone-server/`, com o `.env` carregado|Sem script `start`; exige BD e segredos.|
|Preparar BD|`node scripts/bootstrap-db.mjs`|Aplica migrations 0000–0009 e DDL auxiliar; verificar destino por causa de `0007_drop_gym.sql`.|
|Testar|`npm test --prefix standalone-server`; `pnpm --filter @workspace/api-server test`|Baseline em [`TESTING.md`](TESTING.md).|
|Typecheck/build|`pnpm run typecheck`; `$env:PORT='5173'; $env:BASE_PATH='/'; pnpm run build`|Build sem `PORT`/`BASE_PATH` falha por configuração do Vite.|

## 3. Workflow de deploy

```text
commit/push -> Render (autoDeploy: true)
            -> Dockerfile stage "frontend" (node:20 + pnpm) -> apps/web/dist/public
            -> stage runtime (node:20) -> COPY standalone-server/ -> npm ci --omit=dev
            -> COPY --from=frontend .../dist/public ./public
            -> USER node -> CMD ["node","index.js"] -> porta 3000
            -> healthCheckPath: /healthz
```

A CI versionada em `.github/workflows/ci.yml` valida typecheck, testes e build em cada PR e em `push` a `main`/`prod`. O deploy depende das variáveis configuradas no painel Render (`sync: false` para segredos) e dos gates descritos em [`GOVERNANCE.md`](GOVERNANCE.md). Detalhes em [`DEPLOYMENT.md`](DEPLOYMENT.md).

## 4. Fluxos visíveis para o utilizador

### 4.1 Login de staff ⛔

```text
POST /api/v1/auth/login { email, password }
  -> users por email -> bcrypt.compare
  -> last_login_at / login_count
  -> JWT { sub, role } (JWT_EXPIRES_IN, default 24h)
  -> cookie httpOnly (secure em produção) + { token, user }
```

`standalone-server/index.js:996+`; equivalente em `apps/api/src/routes/auth.ts`. Rate limit dedicado na API TypeScript e limite global de 200/15 min no standalone. Registo público limitado a `comercial | financeiro | operacional`; recuperação de password devolve sempre resposta genérica e não escreve o token nos logs (`index.js:1123+`).

### 4.2 OTP do portal do cliente 📡 → 👤

```text
POST /api/v1/portal/otp/request { phone }
  -> normaliza 9XXXXXXXX -> rate limit por telefone (5/hora)
  -> reenvio mínimo 30 s; código 6 dígitos, TTL 5 min, hash SHA-256
  -> envio via WhatsApp Cloud API (template quando WHATSAPP_OTP_TEMPLATE existe)
  -> resposta genérica; devCode apenas fora de produção
POST /api/v1/portal/otp/verify { phone, code }
  -> comparação do hash, consumed = true, máx. 3 tentativas
  -> JWT { sub: customer_id, scope: 'cliente' } -> portal_token
```

Ficheiros: `standalone-server/portal.js` (TTL 5 min, 3 tentativas, reenvio 30 s), `apps/api/src/lib/portal-otp.ts` (sem `WHATSAPP_TOKEN` em produção não devolve código). Rotas do portal: `/conta/login`, `/conta`, `/conta/pagamentos`, `/conta/recibos/:id`; sessão separada da staff. A API TypeScript usa `WHATSAPP_WEBHOOK_VERIFY_TOKEN` no webhook (`routes/whatsapp.ts`), enquanto o standalone usa `WHATSAPP_VERIFY_TOKEN` via `whatsapp.js` — ver [`CONFIGURATION.md`](CONFIGURATION.md) para a divergência de nomes legados.

### 4.3 Pagamentos: referência, WiPay e É-kwanza 📡

```text
POST /api/v1/payments
  -> valida valor contra settings['cademi_entregas'] (anti-tampering)
  -> procura cliente por telefone/email -> INSERT payments (pendente, expires_at +24h)
  -> resposta 201 imediata -> cobrança em background
```

- **WiPay (`mcx_express`):** `fireWipayCharge()` obtém token OAuth2 (`payment`), cria cobrança em `https://api.wipay.ao` e guarda `wipay_id`/`hosted_url` em `payments.metadata`. O widget `public/pay-widget.js` lê `hosted_url` via `GET /api/v1/payments/:code`. `POST /webhooks/wipay` valida HMAC sobre o corpo cru com token `signature` e só aceita estados finais mapeados (`confirmado`/`rejeitado`); `settleWipayPayment()` atualiza o pagamento, difunde SSE `payment_update` e dispara entrega Cademi. Sem credenciais WiPay, o método cai no GPO É-kwanza.
- **`return_url`:** permitido apenas se a origem estiver em `RETURN_URL_ALLOWED_ORIGINS`, `FRONTEND_URL`, `CORS_ORIGIN`, `APP_URL` ou `RENDER_EXTERNAL_URL`; limite de 300 caracteres, só HTTP(S). Fora da allowlist o campo é ignorado (pagamento conclui sem redirecionar).
- **É-kwanza / AppyPay (GPO/GPR):** OAuth2 com token em cache, `POST /charges`, guarda `ekwanza_code`/`ekwanza_operation_code`. `POST /webhooks/ekwanza` valida o formato da notificação, **nunca cria pagamentos** e só muda o estado com confirmação GPO e valor consistente; caso contrário mantém `pendente` com metadata. `WIPAY_CONFIRM_INTERVAL_MS` e `AUTOSYNC_INTERVAL_MS` são redes de segurança.
- **Cancelamento:** `POST /api/v1/payments/:code/cancel` verifica identidade do dono (email ou telefone), marca `rejeitado`, emite SSE e remove o bloco no widget.

Ficheiros: `index.js:1166-2274`, `wipay.js`, `public/pay-widget.js`. A API TypeScript tem um webhook É-kwanza em `app.ts:112` que **não** usa o processador verificado `ekwanza-callback.ts` (risco documentado, não corrigido; essa API não é deployada).

### 4.4 Entrega de cursos Cademi 📡/⛔

```text
pagamento confirmado -> kickCademiDelivery(code)
  -> automation.applyPaymentConfirmed(code)
  -> sendCademiDelivery(code) em 0 s / 15 s / 45 s / 90 s
  -> POST /entrega/enviar (codigo, status=aprovado, produto_id, cliente_nome, cliente_email)
  -> verifica acesso real em /usuario e /usuario/acesso
  -> metadata: sent | sent_unverified | cademi_attempts | cademi_rate_limited_at
```

- Produto: `metadata.cademi_produto` (escolha no widget) ou `settings.cademi_produto_id`; sem produto explícito é exigido `cademi_auto_delivery=1`.
- Nome/email da metadata da compra têm prioridade sobre o `customer_id` (o pagador pode ser outra pessoa).
- Resposta 429 da Cademi não conta tentativa e volta a tentar depois; acesso não confirmado fica `sent_unverified`.
- Rede de segurança: job `CADEMI_RETRY` a cada 2 min, até `CADEMI_RETRY_MAX` tentativas, para pagamentos confirmados sem `cademi_delivery='sent'` (janela de 48 h, limite 8 por ciclo, pausa de 300 ms entre registos).
- Rotas: `POST /api/v1/cademi/sync` ⛔ (produtos, utilizadores, acessos, subscrições, progresso), `GET /api/v1/cademi/entregas`, `POST /api/v1/webhooks/cademi` 📡, `POST /api/v1/payments/:code/cademi-delivery` ⛔ (entrega manual).

Ficheiros: `index.js:2531-3137`, `index.js:2842-2958`, `index.js:4983-5011`.

### 4.5 Automações ⛔

```text
evento (lead, cliente, pagamento, subscrição...)
  -> automation.enqueue(...) -> tabela automation_events (outbox, dedupe_key)
  -> AUTOMATION_TICK_MS -> processPending(20)
  -> ações: send_notification (sino do CRM), send_whatsapp, sync Cademi
  -> sucesso: processed_at; falha: attempts + available_at (backoff)
  -> AUTOMATION_HYGIENE_MS (24 h; 1.ª execução aos 15 s)
```

- `AUTOMATION_ENABLED` / `settings.automation_enabled` é o interruptor geral (ligado por omissão; editável em CRM > Automações).
- `AUTOMATION_DRY_RUN=true` regista eventos sem ações externas.
- Regras base são criadas apenas se não existir nenhuma, para não sobrepor configuração da equipa.
- Rotas: `GET/POST/PATCH/DELETE /api/v1/automations`, `/automations/events`, `/automations/status`, `POST /automations/activate-all`.

Ficheiros: `standalone-server/automation.js`, `index.js:3400-3578`, `index.js:5064-5095`.

### 4.6 Jornada do membro e retry ⛔

```text
lead entra no CRM (criação, Fit90 hook/sync)
  -> journey.scheduleLead(lead) -> member_journey_runs por passo ativo
  -> passos por omissão: 0 h, 24 h, 72 h, 120 h, 168 h
  -> MEMBER_JOURNEY_TICK_MS -> processDue(20) -> WhatsApp (texto ou template)
```

- Idempotente por `(lead_id, step_id)`: receber a mesma lead duas vezes não reinicia a jornada.
- Sem WhatsApp ligado à Cloud API (`verifyConnection`), os envios ficam `pending` (não falham nem são perdidos); execuções presas em `sending` há mais de 15 min voltam a `pending`.
- Falhas transitórias (códigos Meta 2/4/17/32/613/131000, 429, 5xx, timeout/rede) reagem com backoff `base * 2^(tentativa-1)` — base 15 min, máx. 4 tentativas por omissão (`MEMBER_JOURNEY_RETRY_BASE_MINUTES`, `MEMBER_JOURNEY_MAX_ATTEMPTS`).
- Falhas permanentes (opt-out, número inválido, template rejeitado, credenciais inválidas) marcam `failed` sem reagendar.
- **Retry manual:** `POST /api/v1/member-journey/runs/:id/retry` só repete execuções `failed`, repondo `pending`, `due_at=NOW()`, `attempts=0` e `last_error=NULL`. Este comportamento está no estado de trabalho atual (WIP) preservado pela auditoria; ver [`TESTING.md`](TESTING.md).
- Outras rotas: `GET /api/v1/member-journey`, `PATCH /steps/:id`, `POST /activate`, `POST /leads/:leadId`.

Ficheiros: `standalone-server/journey.js`, `index.js:3579-3653`, `tests/modules.test.mjs`.

### 4.7 Ingestão SamoraFit Studio 🔑/⛔

Base: `/api/v1/integrations/samorafit-studio` (`studio-integration.js:6`).

|Endpoint|Autenticação|Finalidade|
|---|---|---|
|`POST /sync`|`X-API-Key` (ou `Bearer`) dedicated / `STUDIO_API_KEY`|Lote de `customers`, `plans`, `subscriptions`, `payments`, `invoices`, `refunds`, `payment_allocations`; upsert por `external_id`; resposta 200 ou 207 parcial.|
|`POST /events`|Chave Studio|Evento `created`/`updated`/`deleted`; entidades desconhecidas devolvem 400.|
|`GET /status`|Chave Studio|Estado e contagens.|
|`GET /overview`, `/snapshot`, `/customers`, `/plans`, `/subscriptions`, `/payments`, `/invoices`, `/refunds`, `/sync-log`|Sessão de staff no CRM|Leitura no backoffice.|
|`GET/POST/DELETE /keys`, `/keys/:id`|Staff com perfil administrador|Gestão de chaves (a chave é mostrada uma única vez).|

Corpo máximo 100 kB; chaves geradas no CRM são preferíveis ao fallback `STUDIO_API_KEY`. Detalhe em [`INTEGRACAO-SAMORAFIT-STUDIO.md`](INTEGRACAO-SAMORAFIT-STUDIO.md).

### 4.8 Fit90 (landing → CRM) 📡/🔁

```text
landing grava fit90_leads no Supabase
  -> edge function push-lead-to-crm (trigger INSERT) chama CRM_API_URL com CRM_API_KEY
  -> POST /api/v1/leads/fit90-hook (X-API-Key = API_KEY) -> UPSERT por external_id
  -> notificarLeadNova() + journey.scheduleLead(reason=fit90_hook)
```

- Alternativa automática: job `FIT90_SYNC` lê `fit90_leads` com `pushed=false` (lotes de 50) via Supabase REST, cria leads no CRM e faz `PATCH` com `pushed`, `pushed_at`, `crm_lead_id`. Sem `SUPABASE_SERVICE_KEY`, fica desligado.
- Botões/manual no CRM: `GET /api/v1/leads/fit90-pendentes`, `POST /api/v1/leads/fit90-sync`.
- Ficheiros: `supabase/functions/push-lead-to-crm/index.ts`, `index.js:4724-4784`, `index.js:5017-5061`.

### 4.9 CRM comum

Leads (CRUD, conversão `POST /api/v1/leads/:id/convert`, contactos, resumo, follow-ups), clientes, planos, subscrições, utilizadores, integrações, auditoria, dashboard e notificações: `index.js` (rotas `/api/v1/*`) com equivalentes em `apps/api/src/routes/*`. Relatórios Excel/PDF são gerados **no browser** por `apps/web/src/lib/relatorios.ts` (sem backend; escritor XLSX próprio em `src/lib/xlsx.ts`).

## 5. Timers e intervalos (código)

Todos os valores abaixo são milissegundos e podem ser sobrescritos pelas variáveis indicadas; os defaults são os do `standalone-server` salvo nota.

|Timer|Default| Variável|Acção|
|---|---:|---|---|
|Cache de rate limit global|300000 (5 min)|—|`_hits.clear()` (`index.js:385`)|
|Cache de rate limit por chave|600000 (10 min)|—|`_hitsByKey.clear()` (`index.js:407`)|
|Cache de `settings`|60000 (1 min)|—|`getSetting()` (`index.js:88`)|
|CSRF cookie|86400000 (24 h)|—|`CSRF_MAX_AGE` (`index.js:143`)|
|Keep-alive self-ping|600000 (10 min); abort 20000|`SELF_PING_URL`, `SELF_PING_INTERVAL_MS`|`GET /healthz` na URL pública (`index.js:4873-4889`)|
|Expiração de pagamentos|1800000 (30 min)|`EXPIRY_INTERVAL_MS`|`pendente -> expirado` quando `expires_at < NOW()` (`index.js:4895-4907`); na API TypeScript o default é 900000|
|Confirmação WiPay|1800000 (30 min)|`WIPAY_CONFIRM_INTERVAL_MS`|`confirmWipayPending(20)` (`index.js:4915-4923`)|
|Auto-sync É-kwanza|900000 (15 min)|`AUTOSYNC_INTERVAL_MS`|Até 15 pendentes com menos de 48 h; pausa 300 ms entre registos (`index.js:4926-4975`)|
|Reentrega Cademi|120000 (2 min); teto 25|`CADEMI_RETRY_INTERVAL_MS`, `CADEMI_RETRY_MAX`|`sendCademiDelivery(code, true)`, até 8 por ciclo, pausa 300 ms (`index.js:4983-5011`)|
|Kick inicial Cademi|0 / 15000 / 45000 / 90000|—|Tentativas rápidas após confirmação (`index.js:2945-2958`)|
|Varrimento Fit90|900000 (15 min)|`FIT90_SYNC_INTERVAL_MS`|Até 50 linhas `pushed=false` por ciclo (`index.js:5017-5061`)|
|Fila de automações|60000 (1 min)|`AUTOMATION_TICK_MS`|`processPending(20)` (`index.js:5064-5073`)|
|Higiene de automações|86400000 (24 h), 1.ª aos 15000|`AUTOMATION_HYGIENE_MS`|`runScheduledHygiene()` (`index.js:5086-5095`)|
|Jornada do membro|60000 (1 min)|`MEMBER_JOURNEY_TICK_MS`|`processDue(20)` (`index.js:5075-5084`)|
|Envio WhatsApp|15000; verificação 8000; cache de health 60000|`WHATSAPP_TIMEOUT_MS`, `WHATSAPP_CHECK_TIMEOUT_MS`|`whatsapp.js:5-7`|
|OTP portal|TTL 300000; reenvio 30000; 3 tentativas|—|`portal.js:3-5`|
|Jornada: recuperação de `sending`|900000 (15 min)|—|Run presas voltam a `pending` (`journey.js:259-263`)|
|Jornada: reagendamento `not_configured`|3600000 (1 h)|—|`journey.js:316-323`|
|Timeout de chamadas externas|10000 / 45000 / 20000 (consoante a rota)|—|AbortControllers em `index.js`|

## 6. Limitações conhecidas

- Estado em memória (rate limits, SSE, epoch de sessão, guards de sincronização e `_cademiKick`) não é partilhado entre instâncias.
- `/healthz` devolve apenas `status` e `timestamp`; não verifica a base de dados.
- Nenhuma BD real, serviço externo ou deploy foi exercitado na auditoria; os testes da API usam mocks e os testes standalone extraem lógica sem arrancar Express/Postgres.
- `apps/web/src/landing/services/pay4all.ts` é uma implementação simulada (URL mock, código real comentado); não ativar sem decisão de negócio.
- O link `/dashboard` no header da landing não tem rota correspondente e cai no fallback “Página não encontrada”.
- CI versionada mas sem gate de lint obrigatório; ver [`TESTING.md`](TESTING.md) e [`GOVERNANCE.md`](GOVERNANCE.md).
