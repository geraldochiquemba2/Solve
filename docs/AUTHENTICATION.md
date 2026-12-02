# Autenticação

> **Documento canónico.** Fonte de verdade: [`docs/AUDIT_REPORT.md`](AUDIT_REPORT.md). Em caso de conflito com documentação antiga, prevalece o relatório de auditoria.

A produção corre em `standalone-server/index.js` com `standalone-server/portal.js` e `standalone-server/studio-integration.js`. Existem três domínios de identidade separados: **staff**, **cliente do portal** e **máquinas/integrações**. Não misturar tokens entre domínios.

## 1. Regras comuns de segredos

- `JWT_SECRET` e `API_KEY` vêm apenas de variáveis de ambiente. Não existem valores por omissão seguros: se `NODE_ENV=production` e faltar algum, o processo termina com `process.exit(1)`.
- Em desenvolvimento, a ausência de segredos gera apenas aviso e modo inseguro local; nunca usar esse modo em produção.
- Comparações de chaves, tokens de reset, OTP e assinaturas usam `crypto.timingSafeEqual` quando há comparação directa.
- Nunca passar chaves em query string (`?api_key=`). O standalone só aceita `X-API-Key` no header.
- Rodar `JWT_SECRET` invalida imediatamente todos os JWT antigos; atualizar também o `API_KEY` em todos os agentes e integrações.

## 2. Autenticação de staff

### 2.1 Login

`POST /api/v1/auth/login`, com `rateLimit(20)` por IP:

1. Aceita `email` **ou** `phone` mais `password`.
2. Conta desconhecida executa um `bcrypt.compare` contra um hash fictício para reduzir enumeração por tempo de resposta, e responde `401 Credenciais inválidas`.
3. Conta com `active === false` responde `403 Conta desactivada`.
4. Password incorrecta responde `401 Credenciais inválidas`.
5. Password válida cria JWT com:
   - `userId`, `role`, `email`, `name`;
   - `se` = epoch actual da sessão;
   - validade por omissão `24h` (`JWT_EXPIRES_IN`).
6. O login emite ao mesmo tempo:
   - cookie `token`, `httpOnly`, `sameSite: strict`, `secure` em produção, `maxAge` 24 h;
   - cookie `csrf`, legível pelo browser, com o mesmo `sameSite`/`secure`;
   - corpo da resposta com `token`, `csrfToken` e `user`.

`POST /api/v1/auth/register` é público, exige nome/email/password com pelo menos 8 caracteres e só pode criar `comercial`, `financeiro` ou `operacional`; qualquer outro valor cai para `comercial`. Devolve JWT mas **não** cria cookie, logo não emite CSRF. Contas `administrador` e `gestor` criam-se por seed ou convite de administrador.

### 2.2 Como o servidor aceita credenciais

`requireAuth` tenta, por ordem:

1. `Authorization: Bearer <jwt>`;
2. cookie `token`;
3. `X-API-Key` — apenas se não houver JWT/cookie.

Um JWT com `role: "cliente"` é rejeitado nas rotas staff com `403`. Um token com `se` diferente do epoch actual é rejeitado com `401 Sessão invalidada. Faz login de novo.`.

### 2.3 Papéis

| Papel | Uso |
|---|---|
| `administrador` | Acesso total; gestão de utilizadores, convites, chaves e promoções. |
| `gestor` | Operação, configurações, automações, integrações e aprovações. |
| `financeiro` | Operação financeira quando a rota usa `requireFinance`. |
| `comercial`, `operacional` | Operação geral; não podem gerir utilizadores nem configuração protegida. |

- `requireAdmin`: apenas `administrador`.
- `requireManager`: `administrador` ou `gestor`.
- `requireFinance`: `administrador`, `gestor` ou `financeiro`.
- O principal sintético `api-key` passa `requireAuth` para ingestão, mas `requireRole` **sempre** o bloqueia em rotas de gestão. Isto impede que a chave de máquina crie utilizadores ou altere configuração.

### 2.4 CSRF

Só pedidos autenticados **exclusivamente por cookie** e com método que muda estado são verificados. `GET`, `HEAD` e `OPTIONS` estão isentos; Bearer e `X-API-Key` também.

O mecanismo é double-submit assinado:

- o cookie `csrf` contém `<random>.<HMAC-SHA256 base64url do random, com JWT_SECRET>`;
- o browser/frontend envia o mesmo valor no header `x-csrf-token`;
- o servidor compara header e cookie e valida o HMAC com comparação timing-safe;
- falha regista `auth.csrf_rejected` e responde `403 Token CSRF em falta ou inválido. Recarrega a página.`.

O frontend deve guardar o `csrfToken` devolvido no login e enviá-lo em `POST`/`PUT`/`PATCH`/`DELETE` quando usar credenciais de cookie (`withCredentials: true`).

### 2.5 Revogação e logout

- O epoch de sessão está em `settings`, chave `session_epoch_<userId>`, e é colocado no JWT como `se`.
- O standalone mantém uma cache de 30 segundos por utilizador; mudanças no valor podem demorar até 30 s a ser vistas por processo.
- `POST /api/v1/auth/reset-password` roda o epoch com `crypto.randomBytes(16)`, invalidando JWT emitidos antes da mudança.
- `POST /api/v1/auth/logout` apaga os cookies, mas **não revoga** um JWT que o cliente ainda tenha em `localStorage`; esse token só deixa de valer por expiração ou rotação de epoch.
- O HTML de `/admin` é protegido por `adminPageGuard`: exige cookie de staff válido, sem papel `cliente` e com epoch actual; senão redirecciona para `/login` ou responde `403`. Bearer e API key não abrem a página.

### 2.6 Recuperação de password

- `POST /api/v1/auth/forgot-password`: `rateLimit(20)` por IP e 5 pedidos por conta em 15 min; resposta genérica para não revelar emails existentes.
- O token é gerado com 32 bytes aleatórios, expira em 1 h e é guardado como SHA-256 em `settings`, chave `password_reset_<userId>`.
- **Não existe fornecedor SMTP implementado no standalone.** Fora de produção o servidor só escreve um aviso no log a dizer que o pedido ficou em `settings`, sem expor o token; em produção nenhum email é enviado pelo código actual. A entrega do link depende de processo externo/manual.
- `POST /api/v1/auth/reset-password`: exige token e password com pelo menos 8 caracteres, procura o hash em `settings`, aceita também o formato antigo com token textual, apaga a entrada, actualiza o hash bcrypt (10 rounds) e roda o epoch. O token é de uso único.

## 3. Portal do cliente

- O portal usa **OTP por WhatsApp**, não password.
- `POST /api/v1/portal/otp/request` normaliza o telefone para 9 dígitos nacionais e exige `/^9\d{8}$/`.
- Limites: 20 pedidos/minuto por IP, 5 por telefone em 1 h e reenvio mínimo de 30 s.
- O código tem 6 dígitos e expira em 5 min. Só o hash SHA-256 de `<telefoneLocal>:<codigo>` é guardado em `portal_otps`; tentativas erradas são contadas até 3.
- O pedido responde sempre `ok` genérico, sem revelar se o número existe. `devCode` só pode aparecer quando `NODE_ENV !== "production"` e o envio falha ou `PORTAL_OTP_DEV_CODE=true`; em produção nunca deve ser usado.
- Cliente `inactivo` ou `suspenso` não recebe OTP nem consegue verificar código.
- `POST /api/v1/portal/otp/verify`: 30 tentativas/minuto por IP, 10 por telefone em 15 min, comparação timing-safe e emissão de JWT com `aud: "portal"`, `role: "cliente"`, `customerId`, `phone`, validade `12h`.
- Todas as rotas `/api/v1/portal/*` autenticadas usam `portalAuth`: exige Bearer, verifica assinatura e audience `portal`, papel `cliente` e `customerId`.
- Um JWT de staff não serve no portal; um token do portal é rejeitado nas rotas staff.
- `POST /api/v1/portal/logout` só confirma o logout do cliente; não existe blacklist nem revogação server-side do token do portal. O cliente deve descartar o token localmente.
- As respostas do portal são `no-store`/`no-cache`.

## 4. Chaves de máquina e Studio

### 4.1 `API_KEY`

- Uso previsto: scripts e agentes de máquina via `X-API-Key`.
- O standalone compara com `crypto.timingSafeEqual` e aceita a chave apenas em rotas que usam `requireAuth`.
- Não funciona em rotas com `requireAdmin`, `requireManager` ou `requireFinance`, porque `requireRole` bloqueia `userId === "api-key"`.
- Nunca incluir a chave em URL, body público, bundle frontend ou log.

### 4.2 SamoraFit Studio

- Variável `STUDIO_API_KEY` é verificada primeiro, com comparação timing-safe.
- Alternativa preferida: chaves geradas em `studio_api_keys`, com prefixo `sfs_` + 48 caracteres hex. Só o hash SHA-256 e o prefixo de 12 caracteres ficam guardados; não é possível recuperar uma chave depois de criada.
- Uma chave é válida se `active = true` e `expires_at` estiver no futuro; `last_used_at` é actualizado.
- `requireStudioKey` aceita `X-API-Key` ou `Authorization: Bearer`.
- As rotas administrativas de leitura/gestão do Studio (`/keys`, `/overview`, `/snapshot`, listas e `/sync-log`) usam `requireAuth`, não a chave de ingestão.

## 5. Divergências do `apps/api`

O backend TypeScript paralelo não é o deploy, mas partilha código/secretos e pode confundir diagnósticos:

- Em produção, `apps/api` também falha fechado sem `JWT_SECRET`; se `API_KEY` falta, a autenticação por chave fica desligada em vez de impedir o arranque.
- O JWT de `apps/api` não inclui `se` e não valida epoch de sessão; não há revogação por mudança de password nesse backend.
- `apps/api` não emite/valida o cookie CSRF assinado do standalone.
- `authorize()` do `apps/api` não bloqueia o principal `api-key`, ao contrário de `requireRole` no standalone.
- O portal token de `apps/api` não define `aud: "portal"` e `authenticatePortal` não exige esse audience.
- `apps/api` guarda o token de reset em texto em `settings`; o standalone guarda o hash. Não usar o fluxo de `apps/api` em produção sem o alinhar.

## 6. Regras práticas para integrações

1. Frontend staff: cookie `token` + `x-csrf-token`, `credentials: "include"`.
2. Scripts externos: Bearer JWT de staff ou `X-API-Key`; não enviar CSRF.
3. Portal: Bearer JWT OTP do cliente; nunca credenciais de staff.
4. Studio: `X-API-Key` ou Bearer com chave `sfs_`/`STUDIO_API_KEY` nas rotas de ingestão.
5. Webhooks: não usam credenciais de utilizador; são verificados por HMAC/confirmação server-side, conforme [`SECURITY.md`](SECURITY.md).
6. Após mudança de password, novo login é obrigatório; após rodar `JWT_SECRET`, todos os clientes precisam de novo token.
