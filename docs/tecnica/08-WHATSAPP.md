# WhatsApp — estado e o que falta

> Documento histórico atualizado em 2026-11-25. Fonte canónica: [`../architecture.md`](../architecture.md) e `render.yaml`.

## Hoje
- Produção (`standalone-server/index.js` + `whatsapp.js`) já expõe health, envio de texto/template, verificação GET do webhook e webhook POST, com idempotência e tabela `whatsapp_messages`.
- `render.yaml` configura `WHATSAPP_API_VERSION=v23.0`, verify token, app secret, WABA e template OTP; sem credenciais o health reporta `nao_configurado`.
- A API TypeScript paralela mantém `lib/whatsapp.ts` com default `v17.0`; não é o runtime usado pelo Docker.
- Marca configurada: `WHATSAPP_DISPLAY_NAME=SamoraFit Studio`.

## Pendente
1. Credenciais Meta reais em produção (`WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, verify token e app secret).
2. Template(s) aprovado(s) e `WHATSAPP_OTP_TEMPLATE` para OTP.

## SMS (canal separado)
SMS verdadeiro exige outro provedor (Vonage/Africa's Talking/agregador local)
— nada existe hoje para isso.
