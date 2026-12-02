# Standalone Endpoint Inventory

| Method | Path | Line | Auth/RBAC | Rate limit | Notes |
|---|---|---:|---|---|---|
| GET | "/healthz" | 555 | public/mixed | global only | |
| GET | "/api/v1/debug/egress-ip" | 560 | requireAuth, requireAdmin | rateLimit | |
| GET | "/api/v1/settings" | 924 | requireAuth, requireManager | global only | |
| PUT | "/api/v1/settings" | 937 | requireAuth, requireManager | rateLimit | |
| GET | "/api/v1/customers" | 971 | requireAuth | global only | |
| GET | "/api/v1/customers/:id" | 997 | requireAuth | global only | |
| POST | "/api/v1/auth/login" | 1018 | public/mixed | rateLimit | |
| POST | "/api/v1/auth/register" | 1090 | public/mixed | rateLimit | |
| POST | "/api/v1/auth/logout" | 1132 | public/mixed | global only | |
| POST | "/api/v1/auth/forgot-password" | 1145 | public/mixed | global only | |
| POST | "/api/v1/auth/reset-password" | 1192 | public/mixed | rateLimit | |
| GET | "/api/v1/payments/stream" | 1239 | requireAuth | global only | |
| POST | "/webhooks/ekwanza" | 1262 | public/mixed | rateLimit | |
| POST | "/webhooks/wipay" | 1577 | public/mixed | rateLimit | |
| POST | "/api/v1/payments/wipay/confirm" | 1699 | requireAuth, requireManager | rateLimit | |
| GET | "/api/v1/payments" | 1711 | requireAuth | global only | |
| GET | "/api/v1/payments/minha-historico" | 1776 | public/mixed | studentLookupLimit | |
| POST | "/api/v1/payments/:code/cancel" | 1801 | public/mixed | rateLimit | |
| POST | "/api/v1/payments" | 2152 | public/mixed | rateLimit | |
| GET | "/api/v1/promos" | 2355 | requireAuth, requireManager | global only | |
| GET | "/api/v1/promos/:id/usages" | 2372 | requireAuth, requireManager | global only | |
| POST | "/api/v1/promos" | 2396 | requireAuth, requireAdmin | global only | |
| PATCH | "/api/v1/promos/:id/toggle" | 2449 | requireAuth, requireAdmin | global only | |
| DELETE | "/api/v1/promos/:id" | 2464 | requireAuth, requireAdmin | global only | |
| PATCH | "/api/v1/promos/:id" | 2477 | requireAuth, requireAdmin | global only | |
| POST | "/api/v1/promos/validate" | 2514 | public/mixed | rateLimit | |
| GET | "/api/v1/plans" | 2529 | requireAuth | global only | |
| GET | "/api/v1/cademi/health" | 2593 | requireAuth | global only | |
| GET | "/api/v1/pay4all/health" | 2602 | requireAuth | global only | |
| GET | "/api/v1/cademi/products" | 2612 | requireAuth | global only | |
| GET | "/api/v1/cademi/users" | 2618 | requireAuth | global only | |
| GET | "/api/v1/cademi/users/:id" | 2632 | requireAuth | global only | |
| GET | "/api/v1/cademi/users/:id/access" | 2638 | requireAuth | global only | |
| GET | "/api/v1/cademi/users/:id/progress/:productId" | 2644 | requireAuth | global only | |
| GET | "/api/v1/cademi/tags" | 2650 | requireAuth | global only | |
| GET | "/api/v1/cademi/products/:id/lessons" | 2656 | requireAuth | global only | |
| PUT | "/api/v1/cademi/users/:id" | 2663 | requireAuth | global only | |
| POST | "/api/v1/cademi/users/:id/tags" | 2677 | requireAuth | global only | |
| DELETE | "/api/v1/cademi/users/:id/tags/:tagId" | 2686 | requireAuth | global only | |
| GET | "/api/v1/cademi/alunos-cobranca" | 2694 | requireAuth | global only | |
| POST | "/api/v1/cademi/sync" | 2731 | requireAuth, requireManager | global only | |
| GET | "/api/v1/cademi/entregas" | 3027 | public/mixed | rateLimit | |
| GET | "/api/v1/cademi/nome" | 3059 | public/mixed | studentLookupLimit | |
| GET | "/api/v1/cademi/acesso" | 3088 | public/mixed | studentLookupLimit | |
| POST | "/api/v1/payments/:code/cademi-delivery" | 3120 | requireAuth | global only | |
| POST | "/api/v1/payments/:code/cademi-sync" | 3130 | public/mixed | rateLimit | |
| GET | "/api/v1/whatsapp/health" | 3159 | requireAuth, requireManager | global only | |
| GET | "/api/v1/whatsapp/messages" | 3168 | requireAuth, requireManager | global only | |
| POST | "/api/v1/whatsapp/send-text" | 3188 | requireAuth, requireManager | rateLimit | |
| POST | "/api/v1/whatsapp/send-template" | 3207 | requireAuth, requireManager | rateLimit | |
| GET | ["/webhooks/whatsapp", "/api/v1/webhooks/whatsapp", "/api/v1/whatsapp/webhook"] | 3220 | public/mixed | global only | |
| POST | ["/webhooks/whatsapp", "/api/v1/webhooks/whatsapp", "/api/v1/whatsapp/webhook"] | 3230 | public/mixed | rateLimit | |
| POST | "/api/v1/webhooks/cademi" | 3247 | public/mixed | rateLimit | |
| GET | "/api/v1/dashboard/stats" | 3317 | requireAuth | global only | |
| GET | "/api/v1/dashboard/charts" | 3345 | requireAuth | global only | |
| GET | "/api/v1/integrations" | 3383 | requireAuth | global only | |
| GET | "/api/v1/audit-logs" | 3394 | requireAuth, requireManager | global only | |
| GET | "/api/v1/automations" | 3422 | requireAuth | global only | |
| POST | "/api/v1/automations" | 3432 | requireAuth, requireManager | global only | |
| PATCH | "/api/v1/automations/:id" | 3446 | requireAuth, requireManager | global only | |
| DELETE | "/api/v1/automations/:id" | 3467 | requireAuth, requireManager | global only | |
| PATCH | "/api/v1/automations/:id/toggle" | 3477 | requireAuth, requireManager | global only | |
| GET | "/api/v1/automations/events" | 3487 | requireAuth, requireManager | global only | |
| GET | "/api/v1/automations/status" | 3522 | requireAuth | global only | |
| POST | "/api/v1/automations/activate-all" | 3559 | requireAuth, requireManager | global only | |
| GET | "/api/v1/member-journey" | 3601 | requireAuth | global only | |
| PATCH | "/api/v1/member-journey/steps/:id" | 3616 | requireAuth, requireManager | global only | |
| POST | "/api/v1/member-journey/activate" | 3629 | requireAuth, requireManager | global only | |
| POST | "/api/v1/member-journey/leads/:leadId" | 3641 | requireAuth, requireManager | global only | |
| POST | "/api/v1/member-journey/runs/:id/retry" | 3654 | requireAuth, requireManager | global only | |
| GET | "/api/v1/users" | 3676 | requireAuth | global only | |
| POST | "/api/v1/users/invite" | 3694 | requireAuth, requireAdmin | rateLimit | |
| PATCH | "/api/v1/users/:id/toggle" | 3751 | requireAuth, requireAdmin | rateLimit | |
| PATCH | "/api/v1/customers/:id" | 3773 | requireAuth | global only | |
| GET | "/api/v1/leads" | 4046 | requireAuth | global only | |
| POST | "/api/v1/leads" | 4082 | requireAuth | global only | |
| GET | "/api/v1/leads/resumo" | 4161 | requireAuth | global only | |
| GET | "/api/v1/leads/followups/hoje" | 4185 | requireAuth | global only | |
| GET | "/api/v1/leads/:id/contacts" | 4200 | requireAuth | global only | |
| POST | "/api/v1/leads/:id/contacts" | 4228 | requireAuth | global only | |
| GET | "/api/v1/leads/:id" | 4290 | requireAuth | global only | |
| PATCH | "/api/v1/leads/:id" | 4306 | requireAuth | global only | |
| DELETE | "/api/v1/leads/:id" | 4392 | requireAuth, requireManager | global only | |
| POST | "/api/v1/leads/:id/convert" | 4402 | requireAuth | global only | |
| POST | "/api/v1/plans" | 4538 | requireAuth, requireManager | global only | |
| PUT | "/api/v1/plans/:id" | 4553 | requireAuth, requireManager | global only | |
| DELETE | "/api/v1/plans/:id" | 4578 | requireAuth, requireManager | global only | |
| GET | "/api/v1/subscriptions" | 4603 | requireAuth | global only | |
| GET | "/api/v1/payments/ekwanza/check-status/:id" | 4613 | public/mixed | rateLimit | |
| GET | "/api/v1/leads/fit90-pendentes" | 4748 | requireAuth | global only | |
| POST | "/api/v1/leads/fit90-sync" | 4762 | requireAuth | global only | |
| POST | "/api/v1/leads/fit90-hook" | 4778 | public/mixed | rateLimit | |
| GET | "/api/v1/notifications" | 4817 | requireAuth | global only | |
| GET | "/api/v1/notifications/unread-count" | 4833 | requireAuth | global only | |
| POST | "/api/v1/notifications/read-all" | 4846 | requireAuth | global only | |
| POST | "/api/v1/notifications/:id/read" | 4859 | requireAuth | global only | |