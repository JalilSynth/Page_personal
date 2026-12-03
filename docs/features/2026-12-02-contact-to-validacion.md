---
feature: contact-to-validacion
fecha: 2026-12-02
estado: probada
reutilizada: no
---
## Qué
Antes de llamar a Resend, el Worker revisa que `CONTACT_TO` no esté vacío y tenga forma de correo
(misma regex que el campo del formulario, tras `trim()`). Si no, registra
`console.error('contact: CONTACT_TO inválido')` sin el valor, no llama a Resend y responde 502 `send`.
Un valor con espacios o salto de línea alrededor se acepta y se manda recortado.

## Por qué
El correo en línea falló con Resend 422 (`to: [""]`) porque el secreto estaba vacío. Pedido de Jalil
(2026-12-02): cortar antes y dejar un log claro sin exponer el correo.

## Cómo
- `validContactTo(to)` en `src/lib/contact.ts`; `sendMail` la usa antes de leer la llave de Resend.

## Archivos
- `src/lib/contact.ts`, `src/lib/contact.test.ts` (5 pruebas nuevas: vacío, espacios, sin @, sin dominio,
  y recorte de espacios).

## Cómo probarla
`npm test` (43 pruebas). En producción: `npx wrangler tail personal` muestra el log si el secreto falla.
