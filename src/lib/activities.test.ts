import { describe, expect, it } from 'vitest';
import { ACTIVITY_FOLDER, activityLinks, activitySeries } from './activities';

describe('actividades de los reels', () => {
  it('la carpeta da la serie y los enlaces', () => {
    expect(activitySeries('machine-learning/01-knn')).toBe('machine-learning');
    expect(activityLinks('quantum/01-silent-night')).toEqual({
      notebook: 'https://colab.research.google.com/github/JalilSynth/jalilsynth-lab/blob/main/quantum/01-silent-night/activity.ipynb',
      solution: 'https://colab.research.google.com/github/JalilSynth/jalilsynth-lab/blob/main/quantum/01-silent-night/solution.ipynb',
      code: 'https://github.com/JalilSynth/jalilsynth-lab/tree/main/quantum/01-silent-night',
      build: 'https://github.com/JalilSynth/jalilsynth-lab/blob/main/quantum/01-silent-night/BUILD.md',
      buildEs: 'https://github.com/JalilSynth/jalilsynth-lab/blob/main/quantum/01-silent-night/BUILD.es.md',
    });
  });
  it('solo acepta serie/NN-nombre', () => {
    expect('quantum/01-silent-night').toMatch(ACTIVITY_FOLDER);
    for (const bad of ['quantum/silent-night', 'otra/01-x', 'quantum/01-Silent', 'quantum/01-x/activity.ipynb']) expect(bad).not.toMatch(ACTIVITY_FOLDER);
  });
});
