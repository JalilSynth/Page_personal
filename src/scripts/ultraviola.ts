/**
 * Ultraviola: decide entre la escena 3D y el respaldo fijo, y carga la escena en un chunk aparte.
 * Respaldo fijo (capítulos con imagen): prefers-reduced-motion (también por CSS), sin WebGL, Save-Data o
 * gama muy baja (deviceMemory ≤ 2). En celular la escena baja de calidad (DPR ≤ 1.5, sin antialias) en vez
 * de quitarse: muchos teléfonos de gama media reportan 4 GB o 4 núcleos y deben ver el modelo girando. El póster AVIF es lo primero que se pinta (LCP).
 */
const story = document.querySelector<HTMLElement>('[data-uv-story]');
const stage = document.querySelector<HTMLElement>('[data-uv-stage]');

const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
const lowEnd = (nav.deviceMemory ?? 8) <= 2 || nav.connection?.saveData === true;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const webgl = (() => {
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
})();

const toStatic = () => document.body.classList.add('uv-static');

if (story && stage) {
  if (reduced || !webgl || lowEnd) toStatic();
  else {
    const start = () =>
      import('../scene/ultraviola-scene')
        .then(({ mountUltraviola }) => mountUltraviola(story, stage))
        .catch(() => toStatic());
    // después del primer pintado del póster
    if ('requestIdleCallback' in window) requestIdleCallback(start, { timeout: 1500 });
    else setTimeout(start, 200);
  }
}
