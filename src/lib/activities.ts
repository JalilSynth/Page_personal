/** Actividades de los reels: series, en el orden de la página, y enlaces al repositorio con el código. */
export const LAB_REPO = 'https://github.com/JalilSynth/jalilsynth-lab';
export const ACTIVITY_SERIES = ['robotics', 'machine-learning', 'ai', 'quantum'] as const;
export type ActivitySeries = (typeof ACTIVITY_SERIES)[number];

/** Carpeta de una actividad en el repositorio: serie/NN-nombre. */
export const ACTIVITY_FOLDER = new RegExp(`^(${ACTIVITY_SERIES.join('|')})/\\d{2}-[a-z0-9-]+$`);

/** La serie es la primera parte de la carpeta. */
export const activitySeries = (folder: string) => folder.split('/')[0] as ActivitySeries;

const COLAB = LAB_REPO.replace('https://github.com', 'https://colab.research.google.com/github');
/** Todos los enlaces de una actividad salen de su carpeta. */
export const activityLinks = (folder: string) => ({
  notebook: `${COLAB}/blob/main/${folder}/activity.ipynb`,
  solution: `${COLAB}/blob/main/${folder}/solution.ipynb`,
  code: `${LAB_REPO}/tree/main/${folder}`,
  build: `${LAB_REPO}/blob/main/${folder}/BUILD.md`,
  buildEs: `${LAB_REPO}/blob/main/${folder}/BUILD.es.md`,
});
