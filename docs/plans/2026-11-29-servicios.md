---
plan: servicios
fecha: 2026-11-29
estado: aprobado   # propuesto | aprobado | en-curso | hecho
aprobado: 2026-11-30 (Jalil, chat de claude.ai; decisiones 1–3; 4 y 5 quedan con la propuesta)
autor: Claude (chat de claude.ai, con investigación)
---
# Servicios: catálogo, precios, demos y marketing personalizado

Objetivo: vender servicios desde la página sin que se vea como plantilla de agencia. El
diferenciador es que un físico y científico de datos **mide** lo que entrega: cada servicio
lleva un número que se rastrea.

Fuentes: informe de investigación del 2026-11-29 (precios de mercado, licencias, herramientas)
y catálogo `Documents\HERRAMIENTAS_gratuitas\`. Look: `docs/design/2026-11-26-direccion-unsc.md`.

## 0. Decisiones que necesito de Jalil

| # | Tema | Propuesta |
|---|---|---|
| 1 | ¿Servicios y portafolio en el mismo sitio? | Sí, pero separados: `/services` es una «consola de misión» aparte. Inicio, Sobre mí y Proyectos siguen siendo portafolio para reclutadores. Alternativa: una submarca propia |
| 2 | ¿Qué se lanza primero? | **Ola 1**: Datos e IA, Páginas web, Chatbots, SEO y Productos digitales (los entregas tú solo). **Ola 2**: Editor, Diseñador, Creativo y Clipping. **Ola 3**: Trafficker, Setter y Shadow operator (requieren contrato y comisión) |
| 3 | ¿Precios públicos? | Sí, con la etiqueta «desde» y «+ IVA» en MXN. Toggle MXN/USD. Los paquetes con comisión dicen «cotización» |
| 4 | Cobro | Mercado Pago (MXN) y Stripe (USD) por link de pago. Nada de checkout en el sitio para la v1: el botón lleva al formulario de contacto con el paquete ya elegido |
| 5 | Fiscal | Alta en RESICO antes del primer cobro. Confirmar con contador: IVA 0 % por exportación y la reforma de 2027 |

## Respuestas de Jalil (2026-11-30)

| # | Tema | Decisión |
|---|---|---|
| 1 | Mismo sitio | **Sí**: `/services` aparte; Inicio, Sobre mí y Proyectos siguen como portafolio |
| 2 | Primera ola | **Datos e IA + Web**: forecasting, dashboards-kpi, ml-custom, data-engineering, marketing-measurement, chatbots, websites, seo, digital-products |
| 3 | Precios | **Públicos**: «desde» + IVA en MXN, toggle MXN/USD; los de comisión dicen «cotización» |
| 4 | Cobro | Se queda la propuesta (sin checkout en v1; links de Mercado Pago/Stripe) |
| 5 | RESICO | Pendiente personal de Jalil; no bloquea la construcción |

Contenido y Crecimiento (olas 2 y 3) se construyen en la colección pero quedan **sin publicar** (`draft: true`) hasta que Jalil los active.

## 1. Estructura: 4 divisiones, 16 servicios

Cada división es un «módulo de la nave» en el índice `/services`. Cada servicio tiene su página.

| División | Servicios (slug) |
|---|---|
| **Datos e IA** (va primero) | `forecasting`, `dashboards-kpi`, `ml-custom`, `data-engineering`, `marketing-measurement`, `chatbots` |
| **Web** | `websites`, `seo`, `digital-products` |
| **Contenido** | `video-editing`, `design`, `creative`, `clipping` |
| **Crecimiento** | `ads` (trafficker), `setter`, `shadow-operator` |

Además: `/services/custom` (**marketing personalizado**) y `/demos/*` (muestras).

Plantilla de cada servicio, siempre en el mismo orden: problema → proceso en 3–4 pasos →
**métrica que se rastrea** → paquetes → demo o caso → herramientas (todas gratuitas) → FAQ → CTA.

## 2. Rutas y datos

```
src/content/services/<slug>.md      # frontmatter: división, paquetes, precios MXN/USD, métrica, demo
src/content/services/<slug>.es.md   # texto en español (o i18n según el patrón actual)
src/pages/services/index.astro          + es/services/index.astro
src/pages/services/[slug].astro         + es/services/[slug].astro
src/pages/services/custom.astro         # diagnóstico de marketing personalizado
src/pages/demos/<demo>/index.astro      # cada demo con su propio layout y tokens
```
- **Una sola fuente de precios**: la colección `services` (esquema zod). El cotizador lee un
  `pricing.json` que se **genera en el build** a partir de esa colección, para que los precios
  nunca se dupliquen a mano.
- El toggle MXN/USD y el cotizador son islas pequeñas sin framework (TS plano, como el hero),
  para no meter Preact solo para esto. Todo es estático en Workers: gratis.
- El formulario de contacto (ya en línea) recibe `?service=<slug>&package=<id>` y lo antepone
  al mensaje.

## 3. Demos (muestras de trabajo)

Cada demo tiene una identidad visual **distinta de UNSC**, para mostrar rango, con un banner
«Demo — built by Jalil» y un enlace al paquete que la produce. Los datos son sintéticos y realistas.

| Demo | Muestra el servicio | Qué tiene |
|---|---|---|
| `restaurante` | Páginas web (sitio de negocio) + Chatbots | Menú, reservas, mapa, bot de pedidos simulado |
| `ecommerce` | Páginas web (tienda) | Catálogo, filtros, carrito simulado, checkout de prueba (sin cobro real) |
| `tienda-local` | Páginas web + Chatbots | Catálogo corto con pedido por WhatsApp |
| `infoproducto` | Productos digitales + Shadow operator | Landing con VSL, módulos, contador y testimonios marcados como ficticios |
| `kpi-dashboard` | Dashboards y KPI | Panel interactivo de una tienda ficticia (ventas, CAC, ROAS, retención) |
| `forecast-lab` | Forecasting | Serie de demanda con pronóstico, intervalos y backtesting que el usuario mueve. Cuando GridForecast esté listo se usa ese caso real |

Orden: `kpi-dashboard` y `forecast-lab` primero (son tu diferenciador), luego `restaurante` e
`infoproducto`, al final `ecommerce` y `tienda-local`.

## 4. Marketing personalizado (`/services/custom`)

Un diagnóstico de 6 preguntas (giro, ticket promedio, margen, canal principal, presupuesto,
plazo) que **calcula en el navegador** y arma un stack de módulos con su precio. Se muestra la
cuenta, no solo el resultado:
- CPA máximo = ticket × margen; ROAS de equilibrio = 1 / margen.
- Pedidos mensuales necesarios para cubrir el stack.
- Recomendación (ejemplo: restaurante = web + chatbot + trafficker básico).

No guarda nada. El botón final abre el formulario de contacto con el stack ya escrito.

## 5. Animaciones técnicas

- El three.js se queda **solo en el hero**.
- Para las divisiones, una figura **Anatomy** (SVG, se queda quieta con reduced motion) por división:
  Datos = «máquina de pronóstico», Web = «anatomía de una petición», Contenido = «de podcast a
  Short», Crecimiento = «el embudo como instrumento». Tema oscuro y tokens UNSC.
- Botones de nave existentes para los CTA. Sin animaciones nuevas fuera de la spec.

## 6. Anti «AI slop» (obligatorio antes de publicar)

1. frontend-design para la dirección de cada demo; taste-skill para el layout; emil-kowalski para el motion.
2. `npx impeccable detect --github src/` en el CI, junto a gitleaks. Bloquea si encuentra algo.
3. `/impeccable critique` sobre cada página de servicio y cada demo.
4. Copy: sin «Unlock», «Elevate», «Seamless» ni «potencia tu negocio». Cada promesa lleva un
   número o un entregable concreto.
5. Fotos: propias, o de bancos con licencia anotada en `HERRAMIENTAS_gratuitas\licencias.md`.

## 7. Precios (desde, MXN + IVA / USD)

Tipo de cambio de referencia ≈ $18 MXN/USD. El precio en USD va 20–40 % arriba de la conversión
directa, porque ese comprador compara contra tarifas de EE. UU. Son propuestas: **ajustar
después de 3–5 ventas**.

### Datos e IA
Referencias de mercado:
- Data scientist en Fiverr: $42–$75 USD/h; proyectos de $109–$500.
- Puja promedio en Freelancer por un dashboard de Power BI: $534 USD.
- Freelancer intermedio en EE. UU.: $92–$145 USD/h.
- Freelancers de BI mexicanos en Fiverr: $15–$50 USD/h.

Los precios de esta división salen de una búsqueda corta, no de la investigación a fondo.

| Servicio | Paquete | MXN | USD | Entregables |
|---|---|---|---|---|
| Dashboards y KPI | Diagnóstico | 4,900 | 290 | Auditoría de datos, 10 KPIs propuestos, informe |
| | Tablero | 6,900 | 400 | 1 tablero (Looker Studio o Evidence), hasta 10 KPIs, 1 fuente |
| | Tablero conectado | 14,900 | 850 | Hasta 3 fuentes, actualización automática, alertas |
| | Monitoreo | 3,500/mes | 210/mes | Mantenimiento y lectura mensual de los números |
| Forecasting | Básico | 8,900 | 500 | 1–3 series, baseline + Prophet, backtesting, informe |
| | Estándar | 19,900 | 1,150 | Hasta 50 series, GBM o jerárquico, intervalos, tablero |
| | Operativo | 34,900 + 2,900/mes | 1,950 + 170/mes | Pipeline automático, reentrenamiento, alertas de desvío |
| ML a medida | Prueba de concepto | 14,900 | 850 | Churn, lead scoring o fraude; métricas y SHAP |
| | En producción | 34,900 | 1,950 | Modelo servido, monitoreo y documentación |
| | Retainer | 9,900/mes | 560/mes | Mejoras y reentrenos |
| Ingeniería de datos | Automatización | 7,900 | 450 | 1 flujo ETL programado |
| | Data stack | 24,900 | 1,400 | DuckDB + dbt con capas bronce/plata/oro, documentado |
| | Snowflake | 39,900 | 2,200 | Medallion, RBAC, enmascaramiento (el cliente paga Snowflake) |
| Medición de marketing | Atribución / MMM | 19,900 | 1,150 | Modelo de mezcla (PyMC-Marketing o Meridian) y reasignación de presupuesto |
| Chatbots | Básico | 7,900 + 990/mes | 450 + 60/mes | FAQ en WhatsApp/web, captura de leads, paso a humano |
| | Estándar | 16,900 + 1,900/mes | 950 + 120/mes | IA con catálogo (RAG), agenda, Instagram + WhatsApp |
| | Premium | 34,900 + 3,900/mes | 1,900 + 230/mes | CRM o Sheets, reportes de conversión, tablero |

Chatbots: Meta cobra aparte los mensajes de WhatsApp (ver `conectores/README.md`).

### Web
| Servicio | Paquete | MXN | USD | Entregables |
|---|---|---|---|---|
| Páginas web | Landing | 6,900 | 450 | 1 página Astro, copy, formulario/WhatsApp, SEO on-page, deploy |
| | Negocio / restaurante | 14,900 | 950 | Hasta 6 secciones, menú o catálogo, Google Business, bilingüe |
| | Tienda | 24,900 | 1,600 | Catálogo, carrito, checkout Stripe/Mercado Pago, hasta 50 productos |
| | Extras | desde 3,500 / 790/mes | 220 / 50/mes | Animación técnica Anatomy / mantenimiento |
| SEO | Auditoría | 4,900 | 300 | Técnica + Core Web Vitals + plan de 90 días |
| | Local | 7,900/mes | 480/mes | Google Business, 4 artículos, schema, citas locales |
| | Crecimiento | 14,900/mes | 900/mes | 8 artículos, enlaces, análisis en Search Console, respuestas de IA |
| Productos digitales | Lead magnet | 3,900 | 250 | Ebook o plantilla de 15–25 pág., entrega automática |
| | Infoproducto | 14,900 | 900 | Curso de 5 módulos, landing, checkout, área de miembros |
| | Lanzamiento | 14,900 + 15 % | 900 + 15 % | Lo anterior + embudo de correo + campaña |

### Contenido
| Servicio | Paquete | MXN | USD | Entregables |
|---|---|---|---|---|
| Editor de video | Básico | 3,900/mes | 250/mes | 8 reels ≤60 s, subtítulos, música, 1 ronda |
| | Estándar | 8,900/mes | 550/mes | 16 reels + 1 video ≤10 min, B-roll, 2 rondas |
| | Premium | 16,900/mes | 1,100/mes | 30 piezas, motion, sound design, miniaturas |
| Diseñador | Básico | 4,500 | 300 | Logo + 2 variantes + paleta y tipografías |
| | Estándar | 12,500 | 750 | Identidad, manual básico, 10 plantillas de redes |
| | Premium | 24,900 | 1,500 | Identidad completa + 20 piezas + figura Anatomy |
| Creativo | Básico | 4,900 | 300 | 3 conceptos, 6 estáticos, 9 hooks |
| | Estándar | 11,900/mes | 700/mes | Ángulos, 4 conceptos, 12 estáticos + 4 videos |
| | Premium | 22,900/mes | 1,400/mes | Briefs, guiones UGC, matriz hook × body × CTA, análisis |
| Clipping | Básico | 3,500/mes | 220/mes | 15 clips de 1 episodio por semana |
| | Estándar | 7,900/mes | 480/mes | 40 clips, 3 plataformas, programados |
| | Premium | 14,900/mes + bono | 900/mes + CPM | 80+ clips, red de cuentas, métricas |

### Crecimiento
| Servicio | Paquete | MXN | USD | Entregables |
|---|---|---|---|---|
| Trafficker | Básico | 6,500/mes | 450/mes | Meta, hasta 2 campañas, pixel/CAPI, reporte mensual |
| | Estándar | 11,900/mes | 800/mes | Meta + Google, A/B, reporte quincenal, tablero |
| | Premium | 19,900/mes o 12 % de la pauta | 1,400/mes | + TikTok, modelado de atribución, llamada semanal |
| Setter | Por cita | 450 por cita que asiste | 30 | Prospección, guion, calificación |
| | Híbrido | 5,900/mes + 5 % | 350/mes + 5 % | 20 h/semana, CRM, seguimiento |
| | Sistema | 9,900 | 600 | Guiones, CRM, agenda y bot de precalificación para su equipo |
| Shadow operator | Diagnóstico | 4,900 (se descuenta si se firma) | 290 | Audiencia, idea de producto, proyección |
| | Lanzamiento | 0 + 30–40 % de ventas | 0 + 30–40 % | Producto, landing, checkout, 4 semanas de historias |
| | Socio | 9,900/mes + 20 % | 600/mes + 20 % | Operación continua y reportes |

Trafficker: la pauta va aparte, con un mínimo recomendado de $6,000 MXN/mes. Setter y Shadow
operator: contrato escrito con % sobre lo **efectivamente cobrado**, plazo, reembolsos y acceso
a métricas.

## 7b. Proceso con el cliente (servicio `websites`)

Mismo patrón técnico que este sitio (push a `main` → pruebas → deploy); cambian los dueños y quién
aprueba. Referencia: `PROYECTO_sistema\sistema_claude\guias\01-bot-telegram-nuevo-proyecto.md`, paso 8.

1. **Cuentas a nombre del cliente desde el día uno:** dominio, Cloudflare y facturación. Repo en su
   GitHub (o en el de Jalil y se transfiere al final). Nunca se piden contraseñas.
2. **Llamada de alta guiada (30 min):** el cliente crea sus cuentas, activa 2FA y guarda sus
   contraseñas; luego invita a Jalil como miembro (Cloudflare: rol limitado a Workers; GitHub:
   colaborador). El token de deploy se crea desde ese acceso, limitado al Worker, como secret del repo.
3. **Vistas previas + aprobación escrita:** cada rama o PR tiene URL de vista previa; el cliente
   aprueba por WhatsApp o correo. Producción usa el environment `production` de GitHub con revisor
   requerido: Jalil aprueba solo tras el sí por escrito del cliente.
4. **CMS sin código solo si el cliente edita contenido:** Keystatic, Decap o TinaCMS (gratuitos),
   guardando en el repo y pasando por el mismo CI. Si no edita, los cambios van en el mantenimiento.
5. **`ENTREGA.md`** de una página: cuentas y dueños, cómo se publica, nombres de secretos (sin
   valores) y contacto de soporte. Más una sesión de 20 min solo sobre lo que sí tocará (el CMS).
   Al cerrar el contrato, el cliente quita los accesos de Jalil.
6. **Plan de mantenimiento opcional:** el extra de la tabla de Web (desde 790 MXN/mes · 50 USD/mes).
   Excepción: si el hosting se vende como suscripción, el sitio puede vivir en la cuenta de Jalil con
   un contrato que diga cómo se entrega; el dominio siempre es del cliente.

## 8. Fases (una rama por fase; push y deploy solo con tu confirmación)

| Fase | Rama | Qué | Listo cuando |
|---|---|---|---|
| S0 | `servicios-base` | Skills anti-slop instalados en el proyecto; `impeccable detect` en CI; `/impeccable audit` del sitio actual | El CI corre el detector y el informe está en `docs/` |
| S1 | `servicios-catalogo` | Colección `services` (16 fichas en/es), índice `/services`, plantilla `[slug]`, toggle MXN/USD, `pricing.json` generado | Build sin errores; e2e y axe en verde |
| S2 | `demos-datos` | `kpi-dashboard` + `forecast-lab` + figura Anatomy de Datos | `/impeccable critique` sin P0/P1 |
| S3 | `demos-web` | `restaurante` + `infoproducto` + figura de Web | Ídem |
| S4 | `servicios-custom` | Diagnóstico de marketing personalizado + cotizador | Pruebas Vitest de las fórmulas |
| S5 | `demos-tienda` | `ecommerce` + `tienda-local` + figuras de Contenido y Crecimiento | Ídem |

Cada fase deja su ficha en `docs/features/` y una línea en `docs/CHANGELOG.md`.

## 9. Fuera de este plan

- Checkout real en el sitio, cuentas de clientes, CRM propio.
- Pagos o registros en cualquier servicio: los hace Jalil.
- Precios definitivos: se ajustan con las primeras ventas.

## 10. Cambios de Jalil (2026-12-03)

1. **Precios.**
   - «Lanzamiento» (digital-products) pierde el «+ 15 %»: queda «desde $14,900 MXN + IVA» / «USD 900».
   - Siempre el código de moneda junto a la cifra («$14,900 MXN», «USD 850», «$990 MXN/mes»); nunca solo «$» ni «MX$». Todos los precios MXN llevan «+ IVA».
   - Moneda por defecto con JS: MXN en español, USD en inglés.
   - Dashboards: el «desde» del índice y de la ficha es el Diagnóstico (desde USD 290 / $4,900 MXN). El Monitoreo mensual es un complemento (`addon: true`): se muestra aparte como «Monitoreo desde USD 210/mes» / «Monitoreo desde $3,500 MXN/mes». Regla general: los paquetes addon nunca definen el «desde».
2. **Bloque GEO/AEO** visible en las fichas `websites` y `digital-products` (es y en): título «Que te encuentren en Google… y en ChatGPT, Gemini, Perplexity y Copilot», texto, lista de 5 puntos y nota legal de que nadie garantiza apariciones. Campo `geo: true` en el esquema y componente `GeoBlock`. Cada paquete de `websites` suma la línea «Optimización para buscadores de IA (GEO/AEO)».
3. **Servicio nuevo «Auditoría de visibilidad en IA»** (`ai-visibility`, división Web, publicado). Un paquete «Cotización · desde $3,900 MXN + IVA» / «Quote · from USD 250» (Jalil, 2026-12-04; USD con el mismo criterio que los otros paquetes de $3,900 MXN). Como el servicio solo tiene cotización, su «desde» es ese piso. Incluye la misma nota legal.
4. **Barra delgada** fija en las demos de datos (`kpi-dashboard`, `forecast-lab`) en lugar del banner «Demo — built by Jalil»: «Sitio de muestra de J. Muñoz Robles · Volver» (en: «Sample site by J. Muñoz Robles · Back»), con enlace de idioma. «Volver» lleva a la ficha del servicio. Componente reutilizable `SampleBar`.

### Sitios de muestra (reemplaza a S3 y S5 del §8)

Sección nueva «Sitios de muestra»: `/samples` y `/es/muestras`, con redirección `/muestras` → `/es/muestras` y créditos en `/es/muestras/creditos`. Demos: Tierra Alta, Café Nebulosa, Clínica Alba, Grupo Basalto, Rivera & Ochoa, Academia Polar y, opcional, Habitat Toluca.

Reglas de cada sitio de muestra:

- Marcas 100 % ficticias.
- «Ejemplo» en testimonios, precios y cifras.
- Responsive.
- Lighthouse ≥ 90.
- schema.org del giro.
- FAQ.
- Botón de WhatsApp.
- Recuadro «Qué incluye este sitio».
- Recursos con licencia libre comercial, registrados en los créditos.

No se construye en este cambio: queda como fase pendiente de plan.
