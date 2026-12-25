import { describe, expect, test } from 'vitest';
import casillas from '../src/data/casillas-2022.json';
import { COMUNIDADES, cargar } from '../src/data/comunidades.ts';
import { ESTATALES } from '../src/data/estatales.ts';
import { REGLAS } from '../src/data/madrid.ts';
import { OTRAS } from '../src/data/otras.ts';
import { casilla } from '../src/lib/informe.ts';

const datos = await cargar(COMUNIDADES.map(([id]) => id));
const de2022 = [
  ...Object.entries({ ...ESTATALES, ...REGLAS, ...OTRAS }).filter(([, r]) => (r.anios as Record<number, unknown>)[2022]).map(([id]) => id),
  ...Object.values(datos).flatMap((t) => t.deducciones.filter((d) => d.anios[2022]).map((d) => `${t.id}/${d.id}`)),
];
/** Sin apoyo literal en el modelo, o que ese año no se aplicaba. */
const SIN_CASILLA = ['hipotecaVariable', 'cataluna/tramo-autonomico-deduccion-inversion-vivienda-habitual', 'murcia/regimen-transitorio-deduccion-inversion-vivienda-habitual'];

describe('casillas de 2022', () => {
  test('cada deducción de 2022 tiene la suya, salvo las que se sabe que faltan', () => {
    expect([...Object.keys(casillas), ...SIN_CASILLA].sort()).toEqual([...de2022].sort());
  });
  test('son números de cuatro cifras y ninguno sirve para dos deducciones', () => {
    const todas = Object.values(casillas).flat();
    expect(todas.every((c) => /^\d{4}$/.test(c))).toBe(true);
    expect(new Set(todas).size).toBe(todas.length);
  });
  test('solo se dan en su año', () => {
    expect(casilla('alquiler', 2022)).toBe('casilla 1043');
    expect(casilla('viviendaAntes2013', 2022)).toBe('casillas 0547 y 0548');
    expect(casilla('alquiler', 2023)).toBeNull();
  });
});
