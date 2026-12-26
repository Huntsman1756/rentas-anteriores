import { expect, test } from 'vitest';
import { COMUNIDADES, cargar } from '../src/data/comunidades.ts';
import { CORRECCIONES } from '../src/data/correcciones.ts';

const datos = await cargar(COMUNIDADES.map(([id]) => id));

test('cada corrección es de una deducción y unos años que existen, y no se repite', () => {
  for (const c of CORRECCIONES) {
    const [t, id] = c.regla.split('/') as [string, string];
    const d = datos[t]?.deducciones.find((x) => x.id === id);
    expect(d, c.regla).toBeDefined();
    for (const a of c.anios) expect(d!.anios[a], `${c.regla} ${a}`).toBeDefined();
    expect(c.fecha).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(c.texto).toMatch(/\.$/);
  }
  const claves = CORRECCIONES.map((c) => `${c.fecha} ${c.regla} ${c.efecto}`);
  expect(new Set(claves).size).toBe(claves.length);
});
