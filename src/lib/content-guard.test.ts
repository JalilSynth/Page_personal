import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** Ningún marcador «{{…}}» ni «[INSTITUCIÓN]» llega al sitio: se llenan antes de publicar. */
function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? files(join(dir, d.name)) : [join(dir, d.name)]));
}

describe('contenido sin marcadores pendientes', () => {
  it('src/i18n y src/content no tienen {{…}} ni [INSTITUCIÓN]', () => {
    const bad = [...files('src/i18n'), ...files('src/content')]
      .filter((f) => /\.(ts|ya?ml|md|mdx)$/.test(f))
      .filter((f) => /\{\{[A-Z_]+\}\}|\[INSTITUCI[OÓ]N\]/.test(readFileSync(f, 'utf-8')));
    expect(bad).toEqual([]);
  });
});
