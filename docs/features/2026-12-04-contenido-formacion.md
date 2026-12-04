---
feature: contenido-formacion
fecha: 2026-12-04
estado: viable
reutilizada: no
---
## Qué
Contenido de Ahora y Sobre mí (en/es) pedido por Jalil (Telegram 150 y 153):
- Ahora: busca roles de ciencia de datos, machine learning e ingeniería de IA (AI Engineer, ML Engineer y similares); estudia el Máster en IA Aplicada y Optimización de Procesos Productivos (Visual Business School, título de UTAMED); terminó el Diplomado en ML (UAEMex, 2026). Fecha de «Actualizado»: 2026-12-04.
- Formación, en orden cronológico inverso: Máster (en curso), Diplomado (concluido 2026), Licenciatura en Física (2025).
- Proyecto «Diplomado ML»: estado nuevo `completed` («Concluido» / «Completed») en lugar de «En desarrollo».
- `meta.description` («ingeniero de ML/IA») y el aviso del inicio («Busco roles de ciencia de datos y ML») no contradicen lo nuevo; no hay JSON-LD personal.
- Prueba `src/lib/content-guard.test.ts`: falla si en `src/i18n` o `src/content` queda un marcador `{{…}}` o «[INSTITUCIÓN]».
## Por qué
Actualizar el perfil para roles de ingeniería de IA y reflejar la formación vigente.
## Archivos
- `src/i18n/ui.ts`, `src/lib/site.ts`, `src/content.config.ts`, `src/content/projects/diplomado-ml.yaml`, `src/components/ProjectCard.astro`, `src/lib/content-guard.test.ts`
## Cómo probarla
`npx vitest run` · abrir `/now`, `/es/now`, `/about`, `/es/about` y `/projects`.
