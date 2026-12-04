import type { Lang } from './ui';
import { section } from './bundle';

/**
 * Textos de componentes con mucho texto propio. en/es viven aquí; pt/fr/de, en src/i18n/locales/<lang>.ts
 * (sección del mismo nombre), con el tipo derivado del inglés en bundle.ts.
 */
/** Figura «máquina de pronóstico» (AnatomyForecast.astro). */
export const anatomy = {
  en: {
    label: 'Forecast machine',
    alt: 'Diagram of a forecasting pipeline. Monthly history enters; a seasonal-naive baseline and a model run side by side; a rolling backtest scores both on earlier windows; the forecast leaves with a prediction interval, a WAPE against the baseline and an interval coverage.',
    hist: 'History',
    histN: '72 months',
    base: 'Baseline',
    baseSub: 'Seasonal naive',
    model: 'Model',
    modelSub: 'Holt-Winters',
    back: 'Backtest',
    backSub: 'rolling windows',
    fc: 'Forecast',
    fcSub: 'with interval',
    metrics: 'WAPE and coverage',
    train: 'train',
    test: 'test',
    cap: 'Every forecast I deliver goes through these four stages: a baseline it has to beat, a backtest on earlier windows, and an interval whose coverage is measured instead of assumed.',
    tryLab: 'Try the forecast lab',
    tryKpi: 'Try the KPI dashboard',
  },
  es: {
    label: 'Máquina de pronóstico',
    alt: 'Diagrama de un pipeline de pronóstico. Entra el historial mensual; una línea base naive estacional y un modelo corren lado a lado; un backtest móvil califica a los dos en ventanas anteriores; sale el pronóstico con intervalo de predicción, un WAPE contra la línea base y la cobertura del intervalo.',
    hist: 'Historial',
    histN: '72 meses',
    base: 'Línea base',
    baseSub: 'Naive estacional',
    model: 'Modelo',
    modelSub: 'Holt-Winters',
    back: 'Backtest',
    backSub: 'ventanas móviles',
    fc: 'Pronóstico',
    fcSub: 'con intervalo',
    metrics: 'WAPE y cobertura',
    train: 'entrena',
    test: 'prueba',
    cap: 'Cada pronóstico que entrego pasa por estas cuatro etapas: una línea base que tiene que superar, un backtest en ventanas anteriores y un intervalo cuya cobertura se mide en lugar de suponerse.',
    tryLab: 'Prueba el laboratorio de pronóstico',
    tryKpi: 'Prueba el dashboard de KPI',
  },
} as const;

/** Bloque GEO/AEO de las fichas (GeoBlock.astro). */
export const geo = {
  es: {
    title: 'Que te encuentren en Google… y en ChatGPT, Gemini, Perplexity y Copilot',
    text: 'Cada vez más clientes preguntan a asistentes de IA en lugar de buscar en Google. Optimizamos tu sitio para que los modelos de lenguaje entiendan quién eres, qué ofreces y dónde estás (GEO/AEO):',
    items: [
      'Datos estructurados schema.org (LocalBusiness, Product, FAQPage, MedicalClinic, etc.)',
      'Archivo llms.txt y contenido legible para rastreadores de IA',
      'Preguntas frecuentes redactadas como las haría un cliente a un asistente',
      'Perfil de Google Business, fichas y menciones consistentes (nombre, dirección, teléfono)',
      'Revisión periódica de cómo te describen ChatGPT, Gemini y Perplexity',
    ],
    legal: 'Ningún proveedor puede garantizar apariciones en respuestas de IA; trabajamos para maximizar la probabilidad y medimos resultados.',
  },
  en: {
    title: 'Get found on Google… and on ChatGPT, Gemini, Perplexity and Copilot',
    text: 'More and more customers ask AI assistants instead of searching on Google. We optimize your site so language models understand who you are, what you offer and where you are (GEO/AEO):',
    items: [
      'schema.org structured data (LocalBusiness, Product, FAQPage, MedicalClinic, etc.)',
      'An llms.txt file and content that AI crawlers can read',
      'FAQs written the way a customer would ask an assistant',
      'Consistent Google Business profile, listings and mentions (name, address, phone)',
      'Periodic check of how ChatGPT, Gemini and Perplexity describe you',
    ],
    legal: 'No provider can guarantee appearances in AI answers; we work to maximize the probability and we measure results.',
  },
} as const;

/** Índice de sitios de muestra (views/samples/Index.astro). */
export const samplesIndex = {
  es: {
    title: 'Sitios de muestra',
    eyebrow: 'Hechos para enseñar',
    lead: 'Sitios completos con marcas inventadas, para ver cómo se vería el tuyo: funciones reales, datos de ejemplo y recursos con licencia libre.',
    view: 'Ver demo',
    note: 'Las marcas, los precios, los testimonios y las cifras son ficticios. Cada sitio indica qué incluye.',
    credits: 'Créditos y licencias de los recursos',
    only: 'La demo está en español.',
    esNote: 'Los sitios de muestra son negocios mexicanos ficticios, por eso están en español.',
    alt: (n: string) => `Captura de la página de inicio de ${n}`,
  },
  en: {
    title: 'Sample sites',
    eyebrow: 'Built to show',
    lead: 'Complete sites with invented brands, so you can see how yours would look: real features, example data and freely licensed assets.',
    view: 'View demo',
    note: 'Brands, prices, testimonials and figures are fictional. Each site says what it includes.',
    credits: 'Credits and licenses for the assets',
    only: 'The demo is in Spanish.',
    esNote: 'The sample sites are fictional Mexican businesses, so they are in Spanish.',
    alt: (n: string) => `Screenshot of the ${n} home page`,
  },
} as const;

/** Barra fija de demos y muestras (SampleBar.astro). */
export const sampleBar = {
  es: { by: 'Sitio de muestra de J. Muñoz Robles', back: 'Volver', label: 'Sitio de muestra', switch: 'Cambiar a English' },
  en: { by: 'Sample site by J. Muñoz Robles', back: 'Back', label: 'Sample site', switch: 'Switch to Español' },
} as const;

export const anatomyT = (lang: Lang) => section('anatomy', anatomy, lang);
export const geoT = (lang: Lang) => section('geo', geo, lang);
export const samplesIndexT = (lang: Lang) => section('samplesIndex', samplesIndex, lang);
export const sampleBarT = (lang: Lang) => section('sampleBar', sampleBar, lang);
