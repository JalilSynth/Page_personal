/**
 * Datos de «Clínica Alba», sitio de muestra (clínica ficticia de medicina general y especialidades).
 * Todo es inventado: marca, médicos, cédulas, teléfono, dirección, precios y cifras. Copy informativo
 * y neutral: sin promesas de curación, diagnósticos, tratamientos ni cifras clínicas. Sin DOM ni Astro.
 */
export const BASE = '/es/muestras/clinica-alba';
export const SITE_NAME = 'Clínica Alba';
/** Número de ejemplo (no atiende nadie). */
export const WHATSAPP = '5210000000000';
export const PHONE_TEXT = '00 0000 0000';
export const ADDRESS = { street: 'Calle Almendro 123, Col. Ficticia', city: 'Ciudad de México', zip: '00000' };

export type Icon = 'general' | 'pediatria' | 'gineco' | 'derma' | 'cardio' | 'nutricion';

export interface Specialty { slug: string; name: string; icon: Icon; blurb: string; price: number; schema: string }
export const specialties: Specialty[] = [
  { slug: 'medicina-general', name: 'Medicina general', icon: 'general', blurb: 'Primera consulta, revisión general y seguimiento. Punto de partida para orientarte hacia otra especialidad.', price: 600, schema: 'PrimaryCare' },
  { slug: 'pediatria', name: 'Pediatría', icon: 'pediatria', blurb: 'Consulta para niñas, niños y adolescentes, con espacio para que las familias hagan sus preguntas.', price: 750, schema: 'Pediatric' },
  { slug: 'ginecologia', name: 'Ginecología', icon: 'gineco', blurb: 'Consulta y seguimiento ginecológico en un ambiente tranquilo y con trato respetuoso.', price: 850, schema: 'Gynecologic' },
  { slug: 'dermatologia', name: 'Dermatología', icon: 'derma', blurb: 'Consulta sobre la piel, el cabello y las uñas, con revisión y recomendaciones del especialista.', price: 850, schema: 'Dermatology' },
  { slug: 'cardiologia', name: 'Cardiología', icon: 'cardio', blurb: 'Consulta de cardiología y seguimiento, con la información de tu historial a la mano.', price: 950, schema: 'Cardiovascular' },
  { slug: 'nutricion', name: 'Nutrición', icon: 'nutricion', blurb: 'Consulta de orientación alimentaria, con un plan conversado a tu ritmo y tus hábitos.', price: 650, schema: 'DietNutrition' },
];

export interface Doctor { slug: string; name: string; specialty: string; cedula: string; bio: string; skin: string; hair: string; hairStyle: 0 | 1 | 2; coat: string }
export const doctors: Doctor[] = [
  { slug: 'elodia-marbella', name: 'Dra. Elodia Marbella', specialty: 'medicina-general', cedula: '0000001', bio: 'Atiende consulta general y coordina con el resto del equipo.', skin: '#e0b090', hair: '#3b2a22', hairStyle: 0, coat: '#ffffff' },
  { slug: 'teodoro-albarran', name: 'Dr. Teodoro Albarrán', specialty: 'medicina-general', cedula: '0000002', bio: 'Consulta general para personas adultas y seguimiento de rutina.', skin: '#c68e69', hair: '#26211f', hairStyle: 1, coat: '#ffffff' },
  { slug: 'ximena-torrealba', name: 'Dra. Ximena Torrealba', specialty: 'pediatria', cedula: '0000003', bio: 'Consulta pediátrica con explicaciones claras para madres, padres y tutores.', skin: '#f0c8a8', hair: '#7a4a2a', hairStyle: 2, coat: '#ffffff' },
  { slug: 'casilda-montenegro', name: 'Dra. Casilda Montenegro', specialty: 'ginecologia', cedula: '0000004', bio: 'Consulta ginecológica y orientación en un trato cercano.', skin: '#b87f5c', hair: '#1e1a1a', hairStyle: 0, coat: '#ffffff' },
  { slug: 'ofelia-zarzamora', name: 'Dra. Ofelia Zarzamora', specialty: 'dermatologia', cedula: '0000005', bio: 'Consulta dermatológica con revisión tranquila y sin prisas.', skin: '#e8bd9a', hair: '#a8672f', hairStyle: 2, coat: '#ffffff' },
  { slug: 'fausto-bellavista', name: 'Dr. Fausto Bellavista', specialty: 'cardiologia', cedula: '0000006', bio: 'Consulta de cardiología y seguimiento con estudios que traigas contigo.', skin: '#d2a07a', hair: '#8a8a8a', hairStyle: 1, coat: '#ffffff' },
  { slug: 'renata-cumbres', name: 'Lic. Renata Cumbres', specialty: 'nutricion', cedula: '0000007', bio: 'Orientación alimentaria conversada, adaptada a tus horarios y gustos.', skin: '#c99774', hair: '#3a2519', hairStyle: 2, coat: '#e5f2f0' },
];

export const specialtyOf = (slug: string) => specialties.find((s) => s.slug === slug)!;

/**
 * Espacios de la clínica para el recorrido de la portada. Hoy cada uno es una ilustración hecha por código
 * (`spaceSvg(slug)`); hoy `photo` es la captura renderizada de su maqueta 3D (tools/blender/clinica-alba.py); con fotos propias (sin personas identificables), basta con cambiar `photo`
 * (ruta absoluta en /public) y `photoAlt` y la página usa un <img> en lugar de la ilustración.
 */
export interface Space { slug: 'recepcion' | 'consultorio' | 'sala-de-espera'; name: string; caption: string; photo?: string; photoAlt?: string }
export const spaces: Space[] = [
  { slug: 'recepcion', name: 'Recepción', caption: 'Un mostrador despejado, luz natural y alguien que te recibe sin prisa para confirmar tu cita.', photo: '/samples/clinica-alba/v1/recepcion-520.webp', photoAlt: 'Recepción en maqueta 3D: mostrador de madera con cubierta blanca, ventana amplia, banca y plantas.' },
  { slug: 'consultorio', name: 'Consultorio', caption: 'Un espacio privado y ordenado, con tiempo para platicar y hacer todas tus preguntas.', photo: '/samples/clinica-alba/v1/consultorio-520.webp', photoAlt: 'Consultorio en maqueta 3D: escritorio con dos sillas, camilla, mueble con lavabo y ventana.' },
  { slug: 'sala-de-espera', name: 'Sala de espera', caption: 'Asientos cómodos, plantas y un ambiente tranquilo mientras llega tu turno.', photo: '/samples/clinica-alba/v1/sala-de-espera-520.webp', photoAlt: 'Sala de espera en maqueta 3D: sillas tapizadas en verde azulado, mesa de centro, cuadros, reloj y plantas.' },
];

export const mxn = (n: number) => `$${n.toLocaleString('es-MX')} MXN`;

export const hours = [
  { days: 'Lunes a viernes', time: '8:00 a 20:00', dow: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '08:00', closes: '20:00' },
  { days: 'Sábado', time: '9:00 a 14:00', dow: ['Saturday'], opens: '09:00', closes: '14:00' },
  { days: 'Domingo', time: 'Cerrado', dow: [], opens: '', closes: '' },
];

export const faq: { q: string; a: string }[] = [
  { q: '¿Clínica Alba es una clínica real?', a: 'No. Es un sitio de muestra hecho por J. Muñoz Robles para enseñar cómo se vería el sitio de una clínica. La marca, los médicos, las cédulas, el teléfono, la dirección, los precios y los testimonios son ficticios y no se atiende a nadie.' },
  { q: '¿Cómo agendo una cita?', a: 'En la página de agenda eliges especialidad, médico, día y hora, y confirmas. En este sitio de muestra la agenda es una simulación: no reserva nada ni envía tus datos a ningún lado.' },
  { q: '¿Qué debo llevar a mi primera consulta?', a: 'Una identificación oficial y, si los tienes, tus estudios o recetas anteriores y la lista de los medicamentos que tomas. Es una recomendación general de ejemplo.' },
  { q: '¿Cuáles son los horarios de atención?', a: 'Ejemplo: de lunes a viernes de 8:00 a 20:00 y los sábados de 9:00 a 14:00. Los domingos permanece cerrado.' },
  { q: '¿Cuánto cuesta una consulta?', a: 'Ejemplo: desde $600 MXN la consulta de medicina general. El precio de cada especialidad aparece en la lista y es un dato inventado para esta muestra.' },
  { q: '¿Qué hago si tengo una emergencia?', a: 'Llama al 911. La clínica no sustituye a los servicios de emergencia ni este sitio sirve para atender urgencias.' },
  { q: '¿Cómo cuidan mis datos personales?', a: 'En una clínica real se publica un aviso de privacidad. Aquí hay una plantilla de ejemplo; no es asesoría legal y debe revisarla un abogado antes de usarse.' },
];

export const testimonials = [
  { who: 'Laura (nombre ficticio)', text: 'Me dieron cita para el mismo día en que escribí y no tuve que esperar mucho en la sala.' },
  { who: 'Javier (nombre ficticio)', text: 'Me explicaron cada paso con calma y me dejaron preguntar todo lo que quise.' },
  { who: 'Paulina (nombre ficticio)', text: 'La recepción fue amable y encontré rápido el consultorio. Todo estaba muy limpio.' },
];

export const stats = [
  { n: '7', l: 'médicos y especialistas (cifra de ejemplo)' },
  { n: '6', l: 'especialidades (cifra de ejemplo)' },
  { n: '6', l: 'consultorios (cifra de ejemplo)' },
];

const id = (site: string, f: string) => `${site}${BASE}#${f}`;

export const clinicJsonLd = (site: string) => ({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'MedicalClinic',
      '@id': id(site, 'clinic'),
      name: SITE_NAME,
      url: `${site}${BASE}`,
      description: 'Clínica ficticia de medicina general y especialidades. Sitio de muestra: no existe ni atiende pacientes.',
      telephone: '+520000000000',
      address: { '@type': 'PostalAddress', streetAddress: ADDRESS.street, addressLocality: ADDRESS.city, postalCode: ADDRESS.zip, addressCountry: 'MX' },
      areaServed: 'MX',
      availableLanguage: 'es',
      medicalSpecialty: specialties.map((s) => s.schema),
      openingHoursSpecification: hours.filter((h) => h.opens).map((h) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: h.dow, opens: h.opens, closes: h.closes })),
    },
    ...doctors.map((d) => ({
      '@type': 'Physician',
      '@id': id(site, d.slug),
      name: d.name,
      description: `${d.bio} Perfil ficticio de ejemplo.`,
      medicalSpecialty: specialtyOf(d.specialty).schema,
      worksFor: { '@id': id(site, 'clinic') },
      url: `${site}${BASE}#medicos`,
    })),
  ],
});

export const faqJsonLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
});

export const llmsTxt = (site: string) => `# ${SITE_NAME}
> EJEMPLO: sitio de muestra de J. Muñoz Robles. ${SITE_NAME} es una clínica ficticia de medicina general y especialidades. No existe ni atiende pacientes; sirve para enseñar qué contiene un llms.txt. Nada de este sitio es orientación médica.

## Qué es
- Seis especialidades de ejemplo: ${specialties.map((s) => s.name).join(', ')}.
- Siete médicos ficticios, con cédulas marcadas como ejemplo.
- Horarios de ejemplo: lunes a viernes 8:00 a 20:00; sábado 9:00 a 14:00; domingo cerrado.
- Agenda de citas simulada: no reserva nada ni envía datos.
- En una emergencia se llama al 911.

## Páginas
- [Inicio](${site}${BASE}): especialidades, médicos, horarios, ubicación y preguntas frecuentes.
- [Agenda de citas (simulada)](${site}${BASE}/agenda): elige especialidad, médico, día y hora.
- [Aviso de privacidad (plantilla de ejemplo)](${site}${BASE}/privacidad): no es asesoría legal.

## Datos estructurados
- MedicalClinic y Physician (JSON-LD, schema.org) y FAQPage en el inicio.

## Preguntas frecuentes
${faq.map((f) => `- ${f.q} ${f.a}`).join('\n')}
`;
