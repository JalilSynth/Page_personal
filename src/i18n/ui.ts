export const languages = { en: 'English', es: 'Español' } as const;
export type Lang = keyof typeof languages;
export const defaultLang: Lang = 'en';

export const ui = {
  en: {
    'meta.title': 'Jalil Muñoz Robles · Physicist & data scientist',
    'meta.description':
      'Physicist and data scientist in Toluca, Mexico. Probabilistic forecasting, machine learning in production and data engineering.',
    'nav.label': 'Main',
    'nav.home': 'Home',
    'nav.about': 'About',
    'nav.projects': 'Projects',
    'nav.now': 'Now',
    'nav.contact': 'Contact',
    'nav.skip': 'Skip to content',
    'lang.label': 'Language',
    'lang.switch': 'Español',

    'home.eyebrow': 'Physicist · Data scientist',
    'home.title': 'Jalil Muñoz Robles',
    'home.lead':
      'I build probabilistic forecasts and machine-learning systems that run in production: from the physics of the problem to the pipeline that keeps it honest.',
    'home.cta.projects': 'See projects',
    'home.cta.contact': 'Get in touch',
    'home.open': 'Open to data science and ML roles · Remote, Toluca or Mexico City · EN / ES / DE',
    'home.featured': 'Featured projects',
    'home.allProjects': 'All projects',
    'home.now': 'Right now',
    'home.nowMore': 'More on the Now page',

    'hero.hud.date': 'Sky computed for',
    'hero.hud.earth': 'Earth mean longitude',
    'hero.hud.stars': 'Catalogued stars',
    'hero.hud.bodies': 'Rocks with physics',
    'hero.hud.nearest': 'Nearest to cursor',
    'hero.hud.speed': 'Its speed',
    'hero.hud.event': 'Last sky event',
    'hero.hud.idle': 'no cursor',
    'hero.hud.waiting': 'waiting',
    'sky.meteor': 'meteor',
    'sky.satellite': 'satellite',
    'sky.bolide': 'fireball',
    'sky.comet': 'comet',
    'sky.nova': 'nova',
    'sky.supernova': 'supernova',
    'hero.alt':
      'Illustration: the inner solar system seen from the asteroid belt, with the planets placed at their real mean longitudes for the date shown.',

    'about.title': 'About',
    'about.lead':
      'Physicist by training, data scientist by trade. I like problems where uncertainty matters and models have to survive contact with real data.',
    'about.education': 'Education',
    'about.education.body':
      'B.Sc. in Physics, Faculty of Sciences, Universidad Autónoma del Estado de México (UAEMex), class of 2025. Machine Learning diploma program at UAEMex.',
    'about.experience': 'What I work on',
    'about.experience.body':
      'Anti-money-laundering and financial-risk modeling; data platforms on Snowflake (medallion architecture, dynamic data masking, role-based access); distributed processing with PySpark; Azure Machine Learning, AI Foundry and OpenAI Service.',
    'about.stack': 'Stack',
    'about.languages': 'Languages',
    'about.languages.body': 'Spanish (native) · English (C1) · German (B1)',
    'about.cv': 'CV (PDF) coming soon',

    'projects.title': 'Projects',
    'projects.lead': 'Problem, approach and stack for each one. Links go to the code or the running thing.',
    'projects.problem': 'Problem',
    'projects.approach': 'Approach',
    'projects.role': 'My role',
    'projects.stack': 'Stack',
    'status.active': 'In development',
    'status.research': 'Research',
    'status.production': 'In production',
    'status.archived': 'Archived',
    'link.repo': 'Code',
    'link.demo': 'Demo',
    'link.site': 'Website',
    'link.video': 'Video',
    'link.channel': 'Channel',

    'now.title': 'Now',
    'now.lead': 'What I am working on and learning at the moment.',
    'now.updated': 'Updated',
    'now.items': [
      'Looking for data science and machine-learning roles in Mexico or remote.',
      'GridForecast: probabilistic electricity-demand and renewables forecasting with a team of three. I run data, infrastructure and modeling.',
      'Physics-informed neural networks for atmospheric water harvesting (UAEMex research seedbed grant, 2026).',
      'Machine Learning diploma program at UAEMex.',
      'This website: built step by step with a workflow of AI agents.',
    ],

    'contact.title': 'Contact',
    'contact.lead': 'The contact form arrives in the next phase. Meanwhile, find me here:',

    'footer.built': 'Static site built with Astro. No cookies, no tracking.',
    '404.title': 'Signal lost',
    '404.body':
      'This page fell outside the 95% prediction interval. It does not exist, or it moved.',
    '404.home': 'Back to home',
  },
  es: {
    'meta.title': 'Jalil Muñoz Robles · Físico y científico de datos',
    'meta.description':
      'Físico y científico de datos en Toluca, México. Pronóstico probabilístico, machine learning en producción e ingeniería de datos.',
    'nav.label': 'Principal',
    'nav.home': 'Inicio',
    'nav.about': 'Sobre mí',
    'nav.projects': 'Proyectos',
    'nav.now': 'Ahora',
    'nav.contact': 'Contacto',
    'nav.skip': 'Saltar al contenido',
    'lang.label': 'Idioma',
    'lang.switch': 'English',

    'home.eyebrow': 'Físico · Científico de datos',
    'home.title': 'Jalil Muñoz Robles',
    'home.lead':
      'Construyo pronósticos probabilísticos y sistemas de machine learning que corren en producción: desde la física del problema hasta el pipeline que lo mantiene honesto.',
    'home.cta.projects': 'Ver proyectos',
    'home.cta.contact': 'Contacto',
    'home.open': 'Busco roles de ciencia de datos y ML · Remoto, Toluca o CDMX · ES / EN / DE',
    'home.featured': 'Proyectos destacados',
    'home.allProjects': 'Todos los proyectos',
    'home.now': 'Ahora mismo',
    'home.nowMore': 'Más en la página Ahora',

    'hero.hud.date': 'Cielo calculado para',
    'hero.hud.earth': 'Longitud media de la Tierra',
    'hero.hud.stars': 'Estrellas catalogadas',
    'hero.hud.bodies': 'Rocas con física',
    'hero.hud.nearest': 'Más cercana al cursor',
    'hero.hud.speed': 'Su rapidez',
    'hero.hud.event': 'Último suceso del cielo',
    'hero.hud.idle': 'sin cursor',
    'hero.hud.waiting': 'en espera',
    'sky.meteor': 'meteoro',
    'sky.satellite': 'satélite',
    'sky.bolide': 'bólido',
    'sky.comet': 'cometa',
    'sky.nova': 'nova',
    'sky.supernova': 'supernova',
    'hero.alt':
      'Ilustración: el sistema solar interior visto desde el cinturón de asteroides, con los planetas en sus longitudes medias reales para la fecha indicada.',

    'about.title': 'Sobre mí',
    'about.lead':
      'Físico de formación y científico de datos de oficio. Me gustan los problemas donde la incertidumbre importa y los modelos tienen que aguantar datos reales.',
    'about.education': 'Formación',
    'about.education.body':
      'Licenciatura en Física, Facultad de Ciencias, Universidad Autónoma del Estado de México (UAEMex), generación 2025. Diplomado en Machine Learning en la UAEMex.',
    'about.experience': 'En qué trabajo',
    'about.experience.body':
      'Modelado de prevención de lavado de dinero (AML) y riesgo financiero; plataformas de datos en Snowflake (arquitectura medallion, enmascaramiento dinámico, acceso por roles); procesamiento distribuido con PySpark; Azure Machine Learning, AI Foundry y OpenAI Service.',
    'about.stack': 'Stack',
    'about.languages': 'Idiomas',
    'about.languages.body': 'Español (nativo) · Inglés (C1) · Alemán (B1)',
    'about.cv': 'CV (PDF) muy pronto',

    'projects.title': 'Proyectos',
    'projects.lead': 'Problema, enfoque y stack de cada uno. Los enlaces llevan al código o a lo que ya corre.',
    'projects.problem': 'Problema',
    'projects.approach': 'Enfoque',
    'projects.role': 'Mi rol',
    'projects.stack': 'Stack',
    'status.active': 'En desarrollo',
    'status.research': 'Investigación',
    'status.production': 'En producción',
    'status.archived': 'Archivado',
    'link.repo': 'Código',
    'link.demo': 'Demo',
    'link.site': 'Sitio',
    'link.video': 'Video',
    'link.channel': 'Canal',

    'now.title': 'Ahora',
    'now.lead': 'En qué estoy trabajando y qué estoy aprendiendo en este momento.',
    'now.updated': 'Actualizado',
    'now.items': [
      'Busco roles de ciencia de datos y machine learning en México o remotos.',
      'GridForecast: pronóstico probabilístico de demanda eléctrica y renovables con un equipo de tres. Llevo datos, infraestructura y modelado.',
      'Redes neuronales informadas por física para captación de agua atmosférica (Beca Semillero de Investigación UAEMex, 2026).',
      'Diplomado en Machine Learning en la UAEMex.',
      'Este sitio: construido paso a paso con un flujo de agentes de IA.',
    ],

    'contact.title': 'Contacto',
    'contact.lead': 'El formulario de contacto llega en la siguiente fase. Mientras tanto, me encuentras aquí:',

    'footer.built': 'Sitio estático hecho con Astro. Sin cookies ni rastreo.',
    '404.title': 'Señal perdida',
    '404.body':
      'Esta página quedó fuera del intervalo de predicción del 95 %. No existe o se movió.',
    '404.home': 'Volver al inicio',
  },
} as const;

export type UIKey = keyof (typeof ui)['en'];
