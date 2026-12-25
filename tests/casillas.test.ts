import { describe, expect, test } from 'vitest';
import casillas from '../src/data/casillas.json';
import { COMUNIDADES, cargar } from '../src/data/comunidades.ts';
import { ESTATALES } from '../src/data/estatales.ts';
import { ANIOS, REGLAS, type Anio } from '../src/data/madrid.ts';
import { OTRAS } from '../src/data/otras.ts';
import { casilla } from '../src/lib/informe.ts';

const datos = await cargar(COMUNIDADES.map(([id]) => id));
const deAnio = (a: Anio) => [
  ...Object.entries({ ...ESTATALES, ...REGLAS, ...OTRAS }).filter(([, r]) => (r.anios as Record<number, unknown>)[a]).map(([id]) => id),
  ...Object.values(datos).flatMap((t) => t.deducciones.filter((d) => d.anios[a]).map((d) => `${t.id}/${d.id}`)),
];
/** El modelo no las identifica con claridad, no tienen línea propia o ese año no se aplicaban. */
const TRANSITORIAS = ['cataluna/tramo-autonomico-deduccion-inversion-vivienda-habitual', 'murcia/regimen-transitorio-deduccion-inversion-vivienda-habitual'];
const SIN_CASILLA: Record<Anio, string[]> = {
  2022: [...TRANSITORIAS, 'hipotecaVariable'],
  2023: [...TRANSITORIAS, 'hipotecaVariable'],
  2024: [...TRANSITORIAS, 'la-rioja/adquisicion-vehiculos-electricos-nuevos', 'extremadura/arrendadores-viviendas-vacias', 'extremadura/inversiones-rehabilitacion-viviendas-zonas-rurales-alquiler'],
  2025: [...TRANSITORIAS, 'castilla-la-mancha/ahorro-inversion-adquisicion-vivienda-habitual', 'castilla-la-mancha/gastos-derivados-controles-veterinarios-vacunacion', 'comunitat-valenciana/cantidades-satisfechas-gastos-vinculados-fomento-musicales'],
};

describe.each([...ANIOS])('casillas de %i', (a) => {
  test('cada deducción tiene la suya, salvo las que se sabe que faltan', () => {
    expect([...Object.keys(casillas[a]), ...SIN_CASILLA[a]].sort()).toEqual(deAnio(a).sort());
  });
  test('son números de cuatro cifras y ninguno sirve para dos deducciones', () => {
    const todas = Object.values(casillas[a]).flat();
    expect(todas.filter((c) => !/^\d{4}$/.test(c))).toEqual([]);
    expect(todas.filter((c, i) => todas.indexOf(c) !== i)).toEqual([]);
  });
});

describe('cada año usa su modelo', () => {
  test('un mismo número cambia de deducción', () => {
    expect(casilla('la-rioja/adquisicion-vehiculos-electricos-nuevos', 2022)).toBe('casilla 1077');
    expect(casilla('la-rioja/adquisicion-vehiculos-electricos-nuevos', 2025)).toBe('casilla 0255');
    expect(casilla('galicia/inversion-adquisicion-acciones-participaciones-sociales-interes', 2025)).toBe('casilla 1077');
  });
  test('varias casillas, y ninguna si no consta', () => {
    expect(casilla('viviendaAntes2013', 2022)).toBe('casillas 0547 y 0548');
    expect(casilla('la-rioja/adquisicion-vehiculos-electricos-nuevos', 2024)).toBeNull();
  });
});

/** Un año sin ninguna deducción es casi seguro un dato que falta: pasó con Castilla y León en 2024 y 2025. */
test('ninguna comunidad se queda un año sin deducciones', () => {
  for (const t of Object.values(datos)) for (const a of ANIOS) expect(t.deducciones.filter((d) => d.anios[a]).length, `${t.id} ${a}`).toBeGreaterThan(5);
});
