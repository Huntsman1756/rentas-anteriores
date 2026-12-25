import { describe, expect, test } from 'vitest';
import { COMUNIDADES, cargar, contenido } from '../src/data/comunidades.ts';
import { ANIOS, alquiler, type Anio } from '../src/data/madrid.ts';
import { ahorro, CALCULABLES, explicar, formula, fraseAhorro, posible } from '../src/lib/ahorro.ts';
import { resumen } from '../src/lib/informe.ts';
import { euros, evaluar, type Resultado, type ResultadoAnio } from '../src/lib/motor.ts';
import { clave, leerGuardado, type Anotaciones } from '../src/lib/seguimiento.ts';

const datos = await cargar(COMUNIDADES.map(([id]) => id));
const HOY = '2026-12-25';
const madrid = evaluar({ nacimiento: 1995, hijos: [], anios: Object.fromEntries(ANIOS.map((a) => [a, { madrid: true, alquiler: true, hipoteca: a === 2024 }])) }, HOY);
const f = formula('alquiler', '30 % de lo pagado, con un máximo de 1.000 €')!;

describe('de dónde sale la fórmula', () => {
  test('en Madrid, el porcentaje y el máximo son los de los datos de cada año', () => {
    for (const { anio, resultados } of madrid) {
      const r = resultados.find((x) => x.regla === 'alquiler')!;
      expect(formula(r.regla, r.maximo)).toMatchObject({ pct: 30, maximo: alquiler[anio].maximo });
    }
  });
  test('en las comunidades se calcula cada año, salvo los que tienen varios máximos', () => {
    const sin: string[] = [];
    for (const k of Object.keys(CALCULABLES).filter((x) => x.includes('/'))) {
      const [c, id] = k.split('/') as [string, string];
      const d = datos[c]?.deducciones.find((x) => x.id === id);
      expect(d, k).toBeDefined();
      for (const a of ANIOS) {
        if (!d!.anios[a]) continue;
        const { cuantia } = contenido(d!, a);
        const x = formula(k, cuantia);
        if (!x) { sin.push(`${k} ${a}`); continue; }
        // Las dos únicas cifras del texto son las que se usan.
        const n = (t: string) => Number(t.replace(/\./g, '').replace(',', '.'));
        expect((cuantia!.match(/\d[\d.,]*/g) ?? []).map(n), k).toEqual([x.pct, x.maximo]);
      }
    }
    expect(sin.sort()).toEqual(['canarias/alquiler-vivienda-habitual 2024', 'canarias/alquiler-vivienda-habitual 2025', 'murcia/conciliacion 2024', 'murcia/conciliacion 2025']);
  });
  test('sin un único máximo no se calcula', () => {
    for (const t of ['30 % de lo pagado, con un máximo de 480 € al año por niño', '15 % de lo pagado, sobre un máximo de 5.000 €', '20 % de lo pagado, con un máximo de 459 €; 25 % en pueblos', '600 € por hijo', null])
      expect(formula('alquiler', t)).toBeNull();
    expect(formula('donativosOng', '30 % de lo pagado, con un máximo de 1.000 €')).toBeNull();
    expect(formula('constructor', '30 % de lo pagado, con un máximo de 1.000 €')).toBeNull();
  });
});

describe('cuánto queda', () => {
  test('porcentaje, máximo y lo ya declarado', () => {
    expect(posible(f, { marca: 'no', gasto: 2400 })).toBe(720);
    expect(posible(f, { marca: 'no', gasto: 9000 })).toBe(1000);
    expect(posible(f, { marca: 'parte', gasto: 9000, importe: 250.5 })).toBe(749.5);
    expect(posible(f, { marca: 'parte', gasto: 1000, importe: 400 })).toBe(0);
    expect(posible(f, { marca: 'no', gasto: 0 })).toBe(0);
    expect(posible(f, { marca: 'no', gasto: 33.35 })).toBe(10.01);
  });
  test('si falta un dato o ya se aplicó, no se dice nada', () => {
    for (const a of [undefined, { marca: 'no' }, { marca: 'parte', gasto: 100 }, { marca: 'si', gasto: 100 }, { marca: 'nose', gasto: 100 }] as const) expect(posible(f, a)).toBeNull();
  });
  test('la explicación enseña la cuenta', () => {
    expect(explicar(f, { marca: 'no', gasto: 2400 })).toBe(`Hasta ${euros(720)}: el 30 % de ${euros(2400)}.`);
    expect(explicar(f, { marca: 'parte', gasto: 9000, importe: 1000 })).toMatch(/^No queda nada/);
  });
});

describe('el total', () => {
  const as: Anotaciones = { [clave('alquiler', 2022)]: { marca: 'no', gasto: 2400 }, [clave('alquiler', 2023)]: { marca: 'si', gasto: 9000 }, [clave('alquiler', 2024)]: { marca: 'parte', gasto: 1000, importe: 100 }, [clave('intereses', 2024)]: { marca: 'no' } };
  test('suma lo pendiente calculado y dice cuánto falta por calcular', () => {
    expect(ahorro(madrid, as)).toEqual({ filas: [{ anio: 2022, importe: 720 }, { anio: 2024, importe: 200 }], importe: 920, calculadas: 2, pendientes: 3 });
    expect(fraseAhorro(ahorro(madrid, as))).toContain('Calculado en 2 de 3 pendientes');
    expect(fraseAhorro(ahorro(madrid, {}))).toBeNull();
  });
  test('un año con el plazo terminado no suma', () => {
    expect(ahorro(madrid.map((a) => ({ ...a, abierto: a.anio !== 2022 })), as).importe).toBe(200);
  });
  test('de las incompatibles solo cuenta la mayor', () => {
    const r = (id: string): Resultado => ({ ...madrid[0]!.resultados[0]!, regla: `castilla-la-mancha/${id}`, ambito: 'castilla-la-mancha', maximo: '15 % de lo pagado por el alquiler, con un máximo de 450 € al año' });
    const [x, y] = ['arrendamiento-vivienda-habitual-familias-numerosas', 'arrendamiento-vivienda-habitual-personas-discapacidad'] as const;
    const anio: ResultadoAnio = { ...madrid[0]!, resultados: [r(x), r(y)] };
    const k = (id: string) => clave(`castilla-la-mancha/${id}`, 2022 as Anio);
    expect(ahorro([anio], { [k(x)]: { marca: 'no', gasto: 2000 }, [k(y)]: { marca: 'no', gasto: 2400 } })).toMatchObject({ importe: 360, calculadas: 2 });
  });
  test('sale en el resumen y se recupera de lo guardado', () => {
    const t = resumen(madrid, as);
    expect(t).toContain('Posible ahorro: hasta');
    expect(t).toContain('Ahorro posible: hasta');
    expect(resumen(madrid, {})).not.toContain('Ahorro posible');
    const g = (gasto: unknown) => leerGuardado(JSON.stringify({ version: 1, fecha: HOY, anotaciones: { a: { marca: 'no', gasto } } }))!.anotaciones;
    expect(g(2400)).toEqual({ a: { marca: 'no', gasto: 2400 } });
    for (const mal of [-1, 'x', null]) expect(g(mal)).toEqual({ a: { marca: 'no' } });
  });
});
