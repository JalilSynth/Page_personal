import { describe, expect, it } from 'vitest';
import { courses, groups } from './academia-polar';
import { avanceRuta, desfaseTrazo, hitoEncendido, paradasRuta } from './academia-polar-ruta';
import { CAPACIDAD, cupoDe, cupos } from './academia-polar-cupo';
import { TOTAL, preguntas, puntaje, resumen, revisar } from './academia-polar-quiz';

describe('ruta del temario', () => {
  it('un hito por nivel, en orden, y una meta al final', () => {
    expect(paradasRuta().map((p) => p.key)).toEqual(['primaria', 'secundaria', 'preparatoria', 'ingreso']);
    expect(paradasRuta().at(-1)!.sobre).toBe('La meta');
  });
  it('cada curso aparece una sola vez en la ruta', () => {
    const total = paradasRuta().reduce((s, p) => s + p.items.length, 0);
    expect(total).toBe(courses.length);
    for (const p of paradasRuta()) for (const i of p.items) { expect(i.etiqueta).toBeTruthy(); expect(i.texto).toBeTruthy(); }
  });
  it('el avance se recorta entre 0 y 1 y es proporcional entre el primer y el último hito', () => {
    expect(avanceRuta(-50, 20, 420)).toBe(0);
    expect(avanceRuta(20, 20, 420)).toBe(0);
    expect(avanceRuta(220, 20, 420)).toBe(0.5);
    expect(avanceRuta(9999, 20, 420)).toBe(1);
    expect(avanceRuta(5, 30, 30)).toBe(0);
    expect(avanceRuta(40, 30, 30)).toBe(1);
  });
  it('un hito se enciende cuando el trazo lo alcanza', () => {
    expect(hitoEncendido(99, 200)).toBe(false);
    expect(hitoEncendido(199.6, 200)).toBe(true);
    expect(hitoEncendido(300, 200)).toBe(true);
  });
  it('el desfase del trazo va de 1 (oculto) a 0 (completo)', () => {
    expect(desfaseTrazo(0)).toBe(1);
    expect(desfaseTrazo(1)).toBe(0);
    expect(desfaseTrazo(0.25)).toBe(0.75);
    expect(desfaseTrazo(7)).toBe(0);
    expect(desfaseTrazo(-3)).toBe(1);
  });
});

describe('cupo de los grupos', () => {
  it('todos los grupos tienen cupo válido', () => {
    expect(cupos()).toHaveLength(groups.length);
    for (const c of cupos()) {
      expect(c.ocupados + c.libres, c.id).toBe(CAPACIDAD);
      expect(c.proporcion).toBeGreaterThanOrEqual(0);
      expect(c.proporcion).toBeLessThanOrEqual(1);
    }
  });
  it('el texto cuida singular, plural y grupo lleno', () => {
    expect(cupoDe({ id: 'g03' }).texto).toBe('Grupo lleno');
    expect(cupoDe({ id: 'g03' }).proporcion).toBe(0);
    expect(cupoDe({ id: 'g02' }).texto).toBe('1 lugar libre de 10');
    expect(cupoDe({ id: 'g01' }).texto).toBe('3 lugares libres de 10');
    expect(cupoDe({ id: 'g01' }).pocos).toBe(false);
    expect(cupoDe({ id: 'g02' }).pocos).toBe(true);
  });
  it('un grupo desconocido cuenta como vacío (nunca lanza)', () => {
    expect(cupoDe({ id: 'zzz' }).libres).toBe(CAPACIDAD);
  });
});

describe('mini quiz', () => {
  it('son 3 preguntas con ids únicos y una sola respuesta correcta que existe', () => {
    expect(TOTAL).toBe(3);
    expect(new Set(preguntas.map((p) => p.id)).size).toBe(3);
    for (const p of preguntas) {
      expect(p.opciones.length, p.id).toBeGreaterThanOrEqual(3);
      expect(new Set(p.opciones.map((o) => o.id)).size, p.id).toBe(p.opciones.length);
      expect(p.opciones.filter((o) => o.id === p.correcta), p.id).toHaveLength(1);
      expect(p.explicacion).toBeTruthy();
      expect(p.pista).toBeTruthy();
    }
  });
  it('la pista no revela la respuesta correcta', () => {
    for (const p of preguntas) {
      const texto = p.opciones.find((o) => o.id === p.correcta)!.texto;
      expect(p.pista.includes(texto), p.id).toBe(false);
    }
  });
  it('revisa aciertos, fallos, vacío y datos inválidos', () => {
    expect(revisar('mate', 'c').veredicto).toBe('correcta');
    expect(revisar('mate', 'c').mensaje).toMatch(/^Correcto\./);
    expect(revisar('mate', 'a').veredicto).toBe('incorrecta');
    expect(revisar('mate', 'a').mensaje).toMatch(/^Todavía no\./);
    expect(revisar('mate', '').veredicto).toBe('vacia');
    expect(revisar('mate', null).veredicto).toBe('vacia');
    expect(revisar('mate', undefined).mensaje).toContain('Elige una respuesta');
    expect(revisar('mate', 'z').veredicto).toBe('desconocida');
    expect(revisar('nada', 'a').veredicto).toBe('desconocida');
  });
  it('cada pregunta se acierta solo con su opción correcta', () => {
    for (const p of preguntas) for (const o of p.opciones) expect(revisar(p.id, o.id).veredicto, `${p.id}/${o.id}`).toBe(o.id === p.correcta ? 'correcta' : 'incorrecta');
  });
  it('el puntaje cuenta solo lo comprobado y no cuenta ids ajenos', () => {
    expect(puntaje({})).toEqual({ aciertos: 0, comprobadas: 0, total: 3, completo: false });
    expect(puntaje({ mate: true, fisica: false })).toEqual({ aciertos: 1, comprobadas: 2, total: 3, completo: false });
    expect(puntaje({ mate: true, fisica: true, ingles: true })).toEqual({ aciertos: 3, comprobadas: 3, total: 3, completo: true });
    expect(puntaje({ otra: true }).comprobadas).toBe(0);
  });
  it('el resumen cambia con el avance y siempre aclara que es un ejemplo al terminar', () => {
    expect(resumen(puntaje({}))).toBe('');
    expect(resumen(puntaje({ mate: true }))).toBe('Llevas 1 correcta de 1 comprobada.');
    expect(resumen(puntaje({ mate: true, fisica: false }))).toBe('Llevas 1 correcta de 2 comprobadas.');
    expect(resumen(puntaje({ mate: true, fisica: true, ingles: true }))).toMatch(/^Las 3 correctas\./);
    const parcial = resumen(puntaje({ mate: true, fisica: false, ingles: true }));
    expect(parcial).toContain('2 de 3 correctas');
    expect(parcial).toContain('no se guarda nada');
  });
  it('no hay frases de garantía en el quiz', () => {
    const todo = JSON.stringify(preguntas).toLowerCase();
    expect(todo).not.toMatch(/garantiz|aprobar[áa]s|100 ?%/);
  });
});
