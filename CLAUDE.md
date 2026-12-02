# Página personal de Jalil — manual para Claude

Sitio web (astro) creado el 2026-11-25 con la plantilla de `PROYECTOS\PROYECTO_sistema\desarrollo_web`.

## Coordinación (léela primero)

Al empezar y cuando Jalil diga «revisa coordinación», lee `ops/COORDINACION.md`. Ahí están las tareas, las
preguntas abiertas y lo que espera aprobación. Sus reglas: lo más nuevo ARRIBA en Reportes y Bitácora, < 6 KB y nunca secretos.
La compacta cada noche la tarea `MCP-Compactar-Coordinaciones` (`PROYECTO_sistema\scripts\coordinaciones.py`), que
también la crea si el proyecto está en `proyectos.yaml` y aún no la tiene.

## Antes que nada
Lee `CONTEXTO.md` (propósito, secciones, stack, decisiones) y `CUENTAS_Y_ACCESOS.md`
(nunca usar el correo institucional; sin Azure). Nada se construye sin plan aprobado en `docs/plans/`.
Si existe `ops/ENCARGO_BOT.md` y no dice «COMPLETADO», ese es tu encargo pendiente: léelo y síguelo en orden.

## Reglas
1. **Reutiliza antes de escribir.** Consulta la skill `feature-library-index`; si existe una
   feature con estado `probada` o `viable`, intégrala siguiendo su SKILL.md en vez de
   reinventarla. Registra la reutilización en `docs/features/`.
2. **Toda feature nueva se documenta** en `docs/features/AAAA-MM-DD-<slug>.md` (plantilla en
   `docs/features/LEEME.md`) y deja una línea en `docs/CHANGELOG.md`. El hook `Stop` lo exige.
3. **Agentes nuevos**: nunca escribas en `.claude/agents/` directo. El agente `agent-factory`
   deja propuestas en `.agent-proposals/`; Jalil las aprueba desde Telegram.
4. Deploy: Cloudflare **Workers + Static Assets** (`wrangler.jsonc`). `wrangler deploy` y
   `git push` los puede correr el agente solo con confirmación explícita de Jalil en el chat.
   Desde 2026-12-01, **push a `main` = deploy** (GitHub Actions, tras pasar las pruebas).
5. Saltos de línea LF. Español mexicano, directo, sin relleno.

## Comandos
```
npm run dev      # servidor local
npm run build    # build de producción
git push origin main  # = deploy (GitHub Actions); solo con confirmación de Jalil
```

## Dónde está cada cosa
| Qué | Dónde |
|---|---|
| Features implementadas | `docs/features/` |
| Decisiones de arquitectura | `docs/adr/` |
| Biblioteca reutilizable | `.claude/skills/web-features/` (junction a `PROYECTOS\PROYECTO_sistema\desarrollo_web\web-features`) |
| Propuestas de agentes | `.agent-proposals/` |
| Herramientas gratuitas (repos, skills, conectores) | `Documents\HERRAMIENTAS_gratuitas\README.md` |

## Organización y política de modelos (regla global de Jalil)

- Este proyecto vive en `C:\Users\majaa\Documents\PAGINAS\PAGINA_personal`. Convención: proyectos en
  `Documents\PROYECTOS\PROYECTO_<nombre>`, páginas web en `Documents\PAGINAS\PAGINA_<nombre>`.
- **Modelos por tarea (ahorro de tokens):** haiku = tareas mecánicas (renombrar, formatear,
  fichas, resúmenes cortos) · sonnet = desarrollo normal (default) · opus = arquitectura,
  debugging difícil y decisiones de diseño. Los subagentes declaran `model:` en su frontmatter.
- Si Jalil pide **«potencia máxima»**: recomiéndale explícitamente cambiar a los modelos más
  potentes disponibles (Opus / Fable) y úsalos para esa tarea.
- **Herramientas gratuitas** (repos, skills, conectores, herramientas por servicio): antes de proponer una, busca en
  `C:\Users\majaa\Documents\HERRAMIENTAS_gratuitas\README.md`. Solo herramientas gratuitas u open source; revisa `licencias.md` antes de usarla con un cliente.
