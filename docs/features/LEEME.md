# Fichas de features

Un archivo por feature implementada: `AAAA-MM-DD-<slug>.md`. Plantilla:

```markdown
---
feature: <slug>
fecha: AAAA-MM-DD
estado: experimental   # experimental | viable | probada | obsoleta
reutilizada: no        # o <nombre>@<versión> de la biblioteca
---
## Qué
Una o dos líneas.
## Por qué
## Archivos
- src/...
## Cómo probarla
Pasos concretos o comando de test.
```

**Regla de promoción:** `experimental` → `viable` cuando pasa pruebas aquí;
`viable` → `probada` cuando un segundo sitio la reutiliza sin cambios.
Una feature `probada` es candidata a subir a la biblioteca
(`PROYECTOS\PROYECTO_sistema\desarrollo_web\web-features`).
