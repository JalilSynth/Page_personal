---
feature: turnstile-hostname
fecha: 2026-12-01
estado: probada
reutilizada: no
---
## Qué
El Worker de contacto acepta un token de Turnstile solo si siteverify devuelve `success: true` **y**
`hostname` igual a `personal.jalilsynth.workers.dev`. Un token emitido en otro sitio con la misma clave
pública se rechaza con 403 `captcha` y no se manda correo.

## Por qué
Pedido de Jalil (2026-12-01) tras el reporte de integración: antes solo se validaba `success`.

## Cómo
- `TURNSTILE_HOSTNAME` en `src/lib/contact.ts`: único lugar con el hostname esperado. Si el sitio pasa a
  dominio propio, se cambia ahí (y en el widget del panel de Cloudflare).
- `verifyTurnstile(token, secret, ip, f, hostname)` compara `success === true && hostname === esperado`.
- `env.TURNSTILE_HOSTNAME` (opcional, solo `.dev.vars`) lo sustituye para probar en local con la clave de
  prueba, que no devuelve el hostname real.

## Archivos
- `src/lib/contact.ts`, `src/lib/contact.test.ts` (5 pruebas nuevas: hostname correcto, otro hostname,
  sin hostname, success falso, sustitución por entorno).

## Cómo probarla
`npm test` (38 pruebas).
