/** Grupos de Quantum + AI, en el orden de la página. Un grupo sin proyectos no se muestra. */
export const QUANTUM_GROUPS = ['pqc', 'qml', 'research'] as const;
export type QuantumGroup = (typeof QUANTUM_GROUPS)[number];

type Ranked = { data: { order: number; quantum?: { group: QuantumGroup } | undefined } };

/** Primero lo de Quantum + AI (por grupo) y luego lo demás; dentro de cada parte, por `order`. */
export function quantumFirst(a: Ranked, b: Ranked): number {
  const rank = (p: Ranked) => (p.data.quantum ? QUANTUM_GROUPS.indexOf(p.data.quantum.group) : QUANTUM_GROUPS.length);
  return rank(a) - rank(b) || a.data.order - b.data.order;
}

/** Página donde vive la ficha de un proyecto (sin prefijo de idioma). */
export const projectPage = (p: Ranked): string => (p.data.quantum ? '/quantum-ai' : '/projects');
