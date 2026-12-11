/**
 * «Ultraviola» (marca ficticia, sitio de muestra): audífonos over-ear con tira RGB. Contenido del sitio y
 * datos de la escena 3D (capítulos, cámara y puntos anclados). Coordenadas en las del GLB (Y arriba,
 * 1 = 10 cm; frente hacia +Z). Modelo: tools/blender/ultraviola_c.py (v1, a partir de la foto C).
 */
export const SITE_NAME = 'Ultraviola';
export const BASE = '/es/muestras/ultraviola';
export const MODEL = '/models/ultraviola/v1/headphones.glb';
export const IMG = '/samples/ultraviola/v1';

type V3 = [number, number, number];
export interface Chapter {
  id: string;
  kicker: string;
  title: string;
  body: string;
  specs: [string, string][];
  /** Imagen fija del capítulo (respaldo sin 3D). */
  still: 'front' | 'back' | 'profile' | 'poster' | 'top';
  stillAlt: string;
  cam: { pos: V3; target: V3 };
  /** Puntos del modelo con etiqueta corta; el texto completo está en el capítulo. */
  hotspots: { label: string; at: V3 }[];
}

export const chapters: Chapter[] = [
  {
    id: 'diseno',
    kicker: '01 · Diseño',
    title: 'Hechos para la noche larga.',
    body: 'Diadema de aluminio cepillado con almohadilla continua y copas facetadas que giran 90° para guardarse planas. Pesan 248 g: los olvidas puestos.',
    specs: [['Peso', '248 g'], ['Diadema', 'Aluminio 6061 cepillado'], ['Plegado', 'Copas giratorias 90°']],
    still: 'front',
    stillAlt: 'Audífonos Ultraviola de frente: diadema negra con tira de luz verde ácido y dos copas facetadas de grafito con remates metálicos.',
    cam: { pos: [3.6, 2.0, 7.2], target: [0, 0.12, 0] },
    hotspots: [{ label: 'Aluminio cepillado', at: [0, 1.05, 0.17] }, { label: '248 g', at: [-0.62, -0.42, 0.45] }],
  },
  {
    id: 'almohadillas',
    kicker: '02 · Almohadillas',
    title: 'Silencio que no aprieta.',
    body: 'Espuma con memoria envuelta en piel vegana perforada, con un canal de aire que baja el calor en sesiones de horas. Se cambian sin herramientas.',
    specs: [['Espuma', 'Memoria, 22 mm'], ['Cubierta', 'Piel vegana perforada'], ['Repuesto', 'A presión, sin herramientas']],
    still: 'back',
    stillAlt: 'Audífonos Ultraviola por detrás: se ven las almohadillas gruesas y la tira de luz de la diadema.',
    cam: { pos: [-1.4, 0.5, 3.4], target: [0.9, -0.36, 0] },
    hotspots: [{ label: 'Espuma con memoria', at: [0.18, -0.4, 0.24] }],
  },
  {
    id: 'drivers',
    kicker: '03 · Drivers',
    title: '40 mm de grafeno, afinados de noche.',
    body: 'Drivers dinámicos de 40 mm con diafragma recubierto de grafeno: graves que llenan sin tapar las voces. Cancelación activa de ruido con cuatro micrófonos.',
    specs: [['Driver', 'Dinámico 40 mm, grafeno'], ['Respuesta', '10 Hz – 40 kHz'], ['Cancelación', 'Activa, 4 micrófonos']],
    still: 'profile',
    stillAlt: 'Perfil de una copa de Ultraviola: tapa facetada de grafito, remates de metal y rejillas inclinadas.',
    cam: { pos: [4.6, 0.4, 1.4], target: [1.15, -0.42, 0] },
    hotspots: [{ label: 'Driver de 40 mm', at: [0.955, -0.4, 0] }, { label: '4 micrófonos', at: [0.8, -0.72, 0.3] }],
  },
  {
    id: 'bateria',
    kicker: '04 · Batería',
    title: '60 horas. Diez minutos de carga, cinco horas más.',
    body: 'Batería para dos semanas de uso normal, carga rápida por USB-C y modo con cable cuando la batería se acaba. Bluetooth 5.4 con dos dispositivos a la vez.',
    specs: [['Autonomía', '60 h (40 h con luces)'], ['Carga rápida', '10 min = 5 h'], ['Conexión', 'Bluetooth 5.4, multipunto']],
    still: 'poster',
    stillAlt: 'Ultraviola en vista tres cuartos, con la copa izquierda al frente.',
    cam: { pos: [-3.0, -2.2, 3.4], target: [-1.1, -0.8, 0] },
    hotspots: [{ label: 'USB-C', at: [-0.55, -0.97, 0] }],
  },
  {
    id: 'luces',
    kicker: '05 · Luces',
    title: 'Tu color. O todos.',
    body: 'Tira RGB a lo largo de la diadema, sincronizable con lo que suena. Se apagan con un toque para ahorrar batería.',
    specs: [['Zona', 'Diadema completa'], ['Colores', '16.7 millones'], ['Modos', 'Fijo, ciclo y ritmo']],
    still: 'top',
    stillAlt: 'Ultraviola desde arriba: la tira de luz recorre toda la diadema.',
    cam: { pos: [0.6, 3.6, 5.0], target: [0, 0.55, 0] },
    hotspots: [{ label: 'Tira RGB', at: [0, 1.13, 0] }],
  },
];

export const PRICE = '$3,490 MXN';
