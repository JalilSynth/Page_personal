# Seguridad: auditoría completa (2026-12-29)

Veredicto: **aprobado; nadie logró entrar**. Un hallazgo medio (HTTP sin cifrar) y el resto bajos.
Alcance: Worker, formulario, cabeceras, CSP, scripts del navegador, demos, dependencias, GitHub Actions e historial de git (234 commits).
Pruebas sobre una copia local (workerd y Chromium, con Turnstile y Resend simulados) y, sin mandar correos ni cargar el servidor, sobre el sitio en vivo.

## Hallazgos corregidos

| # | Severidad | Qué pasaba | Causa | Corrección |
|---|---|---|---|---|
| 0 | Media | `http://mrjalil.com` respondía la página sin pasar a HTTPS: en una red ajena se podía leer o cambiar, formulario incluido, en la primera visita | Ni Cloudflare ni el Worker redirigían | El Worker redirige las páginas y `/api/*`. Los archivos sueltos dependen de «Always Use HTTPS» en Cloudflare |
| 1 | Baja | Un .docx de 150 KB tumbaba la pestaña de Inkeleon | Solo se medía el tamaño comprimido; adentro traía 100 MB | `src/lib/inkeleon/zip.ts` infla contando bytes y corta a 8 MB |
| 2 | Baja | El formulario aceptaba cuerpos de 60 MB | El tope confiaba en `Content-Length`, que puede faltar | Se cuentan los bytes leídos; 413 al pasar 60 KB |
| 3 | Baja | Los envíos inválidos no contaban para el límite de tasa | El límite corría después de leer y validar | Corre primero; en IPv6 cuenta la red /64 |
| 4 | Baja | Se podía disfrazar el asunto o el remitente del correo con caracteres invisibles | Solo se rechazaban saltos de línea | Se rechazan controles y marcas de dirección; ZWJ y ZWNJ siguen (hindi, persa) |
| 5 | Baja | Un proveedor colgado dejaba el formulario en «enviando»; un fallo del límite de tasa daba 500 | Sin tiempo límite ni captura | 5 s para Turnstile y 10 s para Resend; el fallo del límite deja pasar y Turnstile sigue protegiendo |
| 6 | Baja (defensa) | Un script colado habría podido mandar datos a otro dominio | La CSP no tenía `default-src` ni `connect-src` | `default-src 'self'` y listas cortas en `astro.config.mjs` |
| 7 | Baja (defensa) | Redirecciones y `/api/*` salían sin cabeceras de seguridad | `_headers` solo cubre los assets | `secured()` en `worker/index.ts` |
| 8 | Info | Archivos `.pyc` en el repo con rutas de la computadora | Se subieron antes de ignorarlos | Fuera del repo (siguen en el historial; no son secretos) |
| 9 | No es seguridad | 9 reglas de caché de `_headers` no hacían nada | Cloudflare no agrupa rutas bajo un mismo bloque | Una línea por ruta, con prueba |

## Lo que se intentó y aguantó

- Redirecciones abiertas, salirse de carpetas, leer `/.env`, `/.git` o `/_headers`, métodos y rutas raras de `/api`.
- Inyectar destinatarios o cabeceras en el correo; enviar sin Turnstile o con un token de otro dominio.
- XSS por parámetros, hash, `localStorage`, pegado, .docx, .md y fórmulas, incluso con la CSP apagada.
- Meter el sitio en un marco ajeno.
- En vivo: archivos privados (404), formulario sin token o con token falso (403) y límite de tasa (429 al séptimo envío por la misma conexión).
- Secretos: gitleaks sin fugas en todo el historial. `npm audit`: 0 en producción; 4 moderadas en `@gltf-transform/cli`, que solo se usa a mano para preparar modelos.

## Pendiente en Cloudflare

- Encender «Always Use HTTPS» y subir la versión mínima de TLS a 1.2.

## Riesgos aceptados

- El formulario acepta POST desde otro origen: no hay sesión que robar y el envío exige Turnstile.
- No se revisa `action` de Turnstile: solo hay un widget.
- `api.js` de Turnstile va sin SRI: Cloudflare lo cambia y un hash fijo lo rompería.
- Los datos JSON-LD no escapan `<`: todo sale del repo.
