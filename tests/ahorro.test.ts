import { describe, expect, test } from 'vitest';
import { CALCULO, chocan, INCOMPATIBLES, type Caso } from '../src/data/calculo.ts';
import { COMUNIDADES, cargar, contenido } from '../src/data/comunidades.ts';
import { ESTATALES } from '../src/data/estatales.ts';
import { alquiler, ANIOS, REGLAS, type Anio } from '../src/data/madrid.ts';
import { OTRAS } from '../src/data/otras.ts';
import { PENDIENTES } from '../src/data/pendientes.ts';
import { calcular, frases, LIMITES, revisar } from '../src/lib/ahorro.ts';
import { resumen } from '../src/lib/informe.ts';
import { evaluar, type Estado, type Resultado, type ResultadoAnio } from '../src/lib/motor.ts';
import { clave, leerGuardado, type Anotacion, type Anotaciones } from '../src/lib/seguimiento.ts';

const datos = await cargar(COMUNIDADES.map(([id]) => id));
const HOY = '2026-12-25';
const deduccion = (k: string) => {
  const [c, id] = k.split('/') as [string, string];
  return datos[c]?.deducciones.find((x) => x.id === id);
};
const DE_COMUNIDAD = Object.entries(CALCULO).filter(([k]) => k.includes('/'));

const res = (regla: string, anio: Anio, estado: Estado = 'mirar'): Resultado => ({ regla, ambito: 'x', nombre: regla.split('/').at(-1)!, anio, estado, motivo: '', porque: null, faltaEdad: false, maximo: null, comprobar: [], nota: null, url: null });
/** Un año con esas deducciones detectadas y anotadas así. `undefined` es «No lo sé». */
function caso(anio: Anio, notas: Record<string, Anotacion | undefined>, abierto = true) {
  const anios: ResultadoAnio[] = [{ anio, caduca: `${anio + 5}-06-30`, abierto, resultados: Object.keys(notas).map((k) => res(k, anio)) }];
  const as: Anotaciones = Object.fromEntries(Object.entries(notas).flatMap(([k, a]) => (a ? [[clave(k, anio), a]] : [])));
  const r = revisar(anios, as);
  return { ...r, linea: (k: string) => r.lineas[clave(k, anio)] };
}
const bruto = (k: string, anio: Anio, a: Omit<Anotacion, 'marca'>) => {
  const c = calcular(res(k, anio), anio, { marca: 'no', ...a });
  return 'bruto' in c ? c.bruto : null;
};

/** Todas las cifras de un caso. */
const cifrasDe = (c: Caso): number[] => [c.pct, c.max, c.base, c.importe, c.global?.primero, c.global?.resto, c.tramo?.hasta, ...Object.values(c.tramo?.pct ?? {}), ...(c.conceptos ?? []).map((x) => x.pct),
  ...(c.etapas ?? []).flatMap((e) => [e.max, e.sub?.max, ...e.conceptos.map((x) => x.pct)])].filter((x) => x !== undefined);
/** Salen de sumar cifras de la ficha. Comprobadas a mano. */
const DERIVADAS: Record<string, number[]> = {
  'canarias/contribuyentes-discapacidad-mayores-65-anos': [360 + 144, 400 + 160],
  'canarias/gasto-enfermedad': [600 + 100, 500 + 100],
  'cantabria/obras-mejora': [1500 + 500, 1500 + 1000],
  // Un menor o varios, más un ascendiente o varios.
  'comunitat-valenciana/contratar-manera-indefinida-personas-afiliadas': [660 + 330, 660 + 550, 1100 + 330, 1100 + 550],
  'comunitat-valenciana/residir-habitualmente-municipio-riesgo-despoblamiento': [330 + 132, 330 + 198, 330 + 264],
  // La mitad, y la mitad de lo que toca por dos nacimientos.
  'castilla-y-leon/partos-adopciones-multiples': [901 / 2, (1010 + 1475) / 2, (1475 + 2351) / 2, 2351, (1420 + 2070) / 2, (2070 + 3300) / 2, 3300],
  // El doble, con discapacidad, y dos hijos a la vez.
  'castilla-y-leon/nacimiento-adopcion-hijos': [2020, 2950, 4702, 2840, 4140, 6600, 1010 + 1475, 1475 + 2351, 1420 + 2070, 2070 + 3300],
  // Dos hijos a la vez, con 60 € más por cada uno.
  'la-rioja/nacimiento-adopcion-hijos': [600 + 750 + 120, 750 + 900 + 120, 900 + 900 + 120],
  // Por tener la enfermedad y por un familiar.
  'extremadura/destinada-enfermos-esclerosis-lateral-amiotrofica-familiares': [2000 + 2000],
  // El 20 % más de los municipios pequeños.
  'galicia/nacimiento-adopcion-hijos': [360 * 1.2, 1200 * 1.2, 2400 * 1.2] /* 432 también en el parto múltiple */,
  // El doble, con discapacidad.
  'galicia/alquiler-vivienda-habitual': [40, 600, 1200],
  // El 15 % de los 300 € de material escolar que cuentan.
  'galicia/adquisicion-libros-texto-material-escolar': [45],
  // El 15 % de 45.000 €.
  'murcia/gastos-adquisicion-vehiculos-electricos': [6750],
  'canarias/gastos-enfermedad-residentes-isla-palma': [500 + 100],
};
/** Están en la ficha oficial, pero el resumen que enseñamos no las detalla. */
const SIN_DETALLAR: Record<string, number[]> = {
  'aragon/adquisicion-libros-texto-material-escolar': [30, 45, 60, 90, 120, 180],
  'castilla-la-mancha/gastos-adquisicion-libros-texto-ensenanza-idiomas': [75, 150, 200],
  'castilla-la-mancha/residencia-habitual-zonas-rurales': [15, 20],
};

const CLM = (x: string) => `castilla-la-mancha/${x}`;
const NUM = CLM('arrendamiento-vivienda-habitual-familias-numerosas');
const DIS = CLM('arrendamiento-vivienda-habitual-personas-discapacidad');
const JOV = CLM('arrendamiento-vivienda-habitual-menores-36-anos');
const FAM = CLM('familia-numerosa');

describe('las reglas', () => {
  test('cada una existe y cubre justo los años de su deducción', () => {
    for (const [k, r] of DE_COMUNIDAD) {
      const d = deduccion(k);
      expect(d, k).toBeDefined();
      expect(Object.keys(r.anios), k).toEqual(ANIOS.filter((a) => d!.anios[a]).map(String));
    }
  });
  test('cada cifra está en la cuantía de ese mismo año', () => {
    const n = (t: string) => Number(t.replace(/[.,]+$/, '').replace(/\./g, '').replace(',', '.'));
    for (const [k, r] of DE_COMUNIDAD) for (const [a, casos] of Object.entries(r.anios)) {
      const cifras = (contenido(deduccion(k)!, Number(a) as Anio).cuantia!.match(/\d[\d.,]*/g) ?? []).map(n);
      // El 100 % suele venir con palabras: «lo que pagaste», «los intereses».
      for (const x of casos!.flatMap(cifrasDe)) if (x !== 100) expect([...cifras, ...(DERIVADAS[k] ?? []), ...(SIN_DETALLAR[k] ?? [])], `${k} ${a}`).toContain(x);
    }
  });
  test('los casos se distinguen y tienen con qué calcularse', () => {
    for (const [k, r] of Object.entries(CALCULO)) for (const casos of Object.values(r.anios)) {
      expect(new Set(casos.map((c) => c.id)).size, k).toBe(casos.length);
      if (casos.length > 1) for (const c of casos) expect(c.nombre, k).not.toBe('');
      for (const c of casos) {
        if (c.sinCalcular) continue;
        expect({ fija: c.importe, porcentaje: c.pct, cuota: c.pct, hijos: c.etapas?.length, escala: c.conceptos?.length, sueldo: c.importe }[r.tipo], k).toBeGreaterThan(0);
        for (const e of c.etapas ?? []) {
          expect(e.max ?? c.global?.primero, k).toBeGreaterThan(0);
          for (const x of e.sub?.de ?? []) expect(e.conceptos.map((y) => y.id), k).toContain(x);
        }
        for (const x of Object.keys(c.tramo?.pct ?? {})) expect(c.conceptos!.map((y) => y.id), k).toContain(x);
      }
      if (r.tipo === 'cuota') expect(r.de, k).toBeTruthy();
      if (r.tipo === 'porcentaje') expect(r.gasto, k).toBeTruthy();
    }
  });
  test('lo que no se calcula tiene un motivo, y nada tiene las dos cosas', () => {
    const autonomicas = Object.entries(datos).flatMap(([c, t]) => t.deducciones.map((d) => `${c}/${d.id}`));
    const todas = [...autonomicas, ...Object.keys({ ...ESTATALES, ...REGLAS, ...OTRAS })];
    expect(todas.filter((k) => Object.hasOwn(CALCULO, k) === Object.hasOwn(PENDIENTES, k))).toEqual([]);
    expect(Object.keys(PENDIENTES).filter((k) => !todas.includes(k))).toEqual([]);
  });
  test('las incompatibles existen', () => {
    for (const k of INCOMPATIBLES.flat().filter((x) => x.includes('/'))) expect(deduccion(k), k).toBeDefined();
  });
  test('si los requisitos dicen que es incompatible, está en un grupo', () => {
    for (const [k] of DE_COMUNIDAD) for (const a of ANIOS) {
      if (!deduccion(k)!.anios[a]) continue;
      const dice = contenido(deduccion(k)!, a).requisitos.some((q) => /que no apliques(?! dos cuantías)/i.test(q));
      if (dice) expect(INCOMPATIBLES.some((g) => g.includes(k)) || CALCULO[k]!.condiciones?.some((c) => /no se suma|no vale si/i.test(typeof c === 'string' ? c : c.texto)), `${k} ${a}`).toBe(true);
    }
  });
});

describe('la cuenta de cada una', () => {
  test('porcentaje y máximo', () => {
    expect(bruto('alquiler', 2022, { gasto: 2400 })).toBe(720);
    expect(bruto('alquiler', 2022, { gasto: 9000 })).toBe(1000);
    for (const a of ANIOS) expect(bruto('alquiler', a, { gasto: 90000 })).toBe(alquiler[a].maximo);
    expect(bruto('alquiler', 2022, { gasto: 33.35 })).toBe(10.01);
    expect(bruto('alquiler', 2022, { gasto: 0 })).toBe(0);
  });
  test('alquileres con varios casos: sin elegir no se calcula', () => {
    const k = 'castilla-y-leon/alquiler-vivienda-habitual-jovenes';
    expect(bruto(k, 2024, { gasto: 2000 })).toBeNull();
    expect(bruto(k, 2024, { gasto: 2000, caso: 'general' })).toBe(400);
    expect(bruto(k, 2024, { gasto: 9000, caso: 'general' })).toBe(459);
    expect(bruto(k, 2024, { gasto: 9000, caso: 'rural' })).toBe(612);
    expect(bruto(k, 2024, { gasto: 9000, caso: 'constructor' })).toBeNull();
    expect(bruto(JOV, 2024, { gasto: 9000, caso: 'general' })).toBe(450);
    expect(bruto(JOV, 2025, { gasto: 9000, caso: 'general' })).toBe(500);
    expect(bruto('extremadura/arrendamiento-vivienda-habitual', 2022, { gasto: 9000, caso: 'rural' })).toBe(400);
    expect(bruto('extremadura/arrendamiento-vivienda-habitual', 2023, { gasto: 9000, caso: 'rural' })).toBe(1500);
  });
  test('Castilla y León, alquiler: las ayudas limitan el resultado, no se restan antes', () => {
    const k = 'castilla-y-leon/alquiler-vivienda-habitual-jovenes';
    const da = (gasto: number, resta?: number) => bruto(k, 2024, { gasto, caso: 'general', ...(resta === undefined ? {} : { resta }) });
    expect([da(3600), da(3600, 0), da(3600, 3000), da(3600, 3300), da(3600, 3600), da(3600, 4000)]).toEqual([459, 459, 459, 300, 0, 0]);
    const c = calcular(res(k, 2024), 2024, { marca: 'no', gasto: 3600, caso: 'general', entre: 1 });
    expect('condiciones' in c && c.condiciones.join()).toContain('menos las ayudas públicas');
  });
  test('si la ley limita la base, el máximo sale de ella', () => {
    expect(bruto('aragon/arrendamiento-vivienda-habitual-vinculado-operaciones-pago', 2024, { gasto: 9000 })).toBe(480);
  });
  test('al compartir el alquiler se divide el máximo, no lo pagado', () => {
    const k = 'asturias/arrendamiento-vivienda-habitual';
    expect(bruto(k, 2024, { gasto: 9000, caso: 'general', entre: 2 })).toBe(250);
    expect(bruto(k, 2024, { gasto: 1000, caso: 'general', entre: 2 })).toBe(100);
    // Andalucía no lo reparte: cada persona tiene su máximo.
    expect(bruto('andalucia/cantidades-invertidas-alquiler-vivienda-habitual', 2024, { gasto: 9000, caso: 'general', entre: 2 })).toBe(600);
  });
  test('Cataluña: 300 € cada uno y 600 € entre todos', () => {
    const f = (entre: number) => bruto('cataluna/alquiler-vivienda-habitual', 2024, { gasto: 9000, caso: 'general', entre });
    expect([1, 2, 3].map(f)).toEqual([300, 300, 200]);
  });
  test('cantidades fijas: por hijo, por orden y a medias', () => {
    expect(bruto('andalucia/nacimiento-adopcion-acogimiento', 2024, { caso: 'general' })).toBeNull();
    expect(bruto('andalucia/nacimiento-adopcion-acogimiento', 2024, { caso: 'general', unidades: 2, entre: 2 })).toBe(200);
    expect(bruto('murcia/nacimiento-adopcion', 2024, { caso: 'h3', entre: 2 })).toBe(150);
    expect(bruto('cantabria/nacimiento-adopcion-hijos', 2023, { unidades: 1, entre: 1 })).toBe(100);
    expect(bruto('cantabria/nacimiento-adopcion-hijos', 2024, { unidades: 1, entre: 2 })).toBe(700);
    expect(bruto('castilla-y-leon/nacimiento-adopcion-hijos', 2023, { caso: 'h1', entre: 2 })).toBe(505);
    expect(bruto('castilla-y-leon/nacimiento-adopcion-hijos', 2023, { caso: 'discapacidad', entre: 2 })).toBeNull();
    expect(bruto('castilla-y-leon/familia-numerosa', 2022, { caso: 'general' })).toBe(500);
    expect(bruto('castilla-y-leon/familia-numerosa', 2023, { caso: 'general' })).toBe(600);
  });
  test('el nacimiento de Madrid sale de los años de los hijos', () => {
    const anios = evaluar({ nacimiento: 1990, hijos: [{ nacimiento: 2022, adopcion: null }, { nacimiento: 2023, adopcion: null }], anios: { 2023: { madrid: true }, 2024: { madrid: true } } }, HOY);
    const as: Anotaciones = { [clave('nacimiento', 2024)]: { marca: 'no', entre: 2 } };
    expect(revisar(anios, as).lineas[clave('nacimiento', 2024)]).toMatchObject({ importe: 660.85, nivel: 'calculada' });
  });
});

describe('incompatibilidades con lo ya aplicado', () => {
  test('300 € aplicados y 450 € sin aplicar: la mejora es 150 €, y condicionada', () => {
    const r = caso(2024, { [NUM]: { marca: 'si', importe: 300 }, [DIS]: { marca: 'no', gasto: 9000, entre: 1 } });
    expect(r.linea(DIS)).toMatchObject({ nivel: 'condicionada', importe: 150 });
    expect(r.linea(DIS)!.avisos.join()).toContain('si no, no ganas nada');
    expect(r.total).toEqual({ calculada: 0, condicionada: 150 });
  });
  test('si no se sabe lo que se declaró, no se calcula', () => {
    for (const marca of ['si', 'parte'] as const) {
      const r = caso(2024, { [NUM]: { marca }, [DIS]: { marca: 'no', gasto: 9000, entre: 1 } });
      expect(r.linea(DIS)).toMatchObject({ nivel: 'sin', importe: null });
      expect(r.total).toEqual({ calculada: 0, condicionada: 0 });
      expect(frases(r)).toEqual([]);
    }
  });
  test('si la aplicada es mejor, no se gana nada', () => {
    const r = caso(2024, { [NUM]: { marca: 'si', importe: 450 }, [DIS]: { marca: 'no', gasto: 2000, entre: 1 } });
    expect(r.linea(DIS)!.importe).toBe(0);
    expect(r.total).toEqual({ calculada: 0, condicionada: 0 });
  });
  test('una aplicada en parte: se completa la misma si no conviene cambiar', () => {
    const r = caso(2024, { [NUM]: { marca: 'parte', importe: 100, gasto: 2400, entre: 1 }, [DIS]: { marca: 'no', gasto: 2400, entre: 1 } });
    expect(r.total).toEqual({ calculada: 0, condicionada: 260 }); // El máximo depende de los días de alquiler.
    expect(r.linea(NUM)!.importe).toBe(260);
    expect(r.linea(DIS)!.importe).toBe(0);
  });
  test('una aplicada en parte y otra mejor: se descuenta lo declarado', () => {
    const r = caso(2024, { [NUM]: { marca: 'parte', importe: 100, gasto: 1000, entre: 1 }, [DIS]: { marca: 'no', gasto: 3000, entre: 1 } });
    expect(r.total).toEqual({ calculada: 0, condicionada: 350 });
  });
  test('sin aplicar ninguna, solo cuenta la mayor', () => {
    const r = caso(2024, { [NUM]: { marca: 'no', gasto: 2000, entre: 1 }, [DIS]: { marca: 'no', gasto: 2400, entre: 1 }, [JOV]: { marca: 'no', gasto: 9000, caso: 'rural' } });
    expect(r.total).toEqual({ calculada: 612, condicionada: 0 });
    expect(r.calculadas).toBe(3);
  });
  test('A choca con B y B con C, pero A y C se suman', () => {
    // El alquiler por discapacidad no choca con la de familia numerosa; el de familia numerosa choca con las dos.
    expect([chocan(NUM, DIS, 2024), chocan(NUM, FAM, 2024), chocan(DIS, FAM, 2024)]).toEqual([true, true, false]);
    const notas = { [NUM]: { marca: 'no', gasto: 9000, entre: 1 }, [DIS]: { marca: 'no', gasto: 2000, entre: 1 }, [FAM]: { marca: 'no', caso: 'general', entre: 1 } } as const;
    expect(caso(2024, notas).total).toEqual({ calculada: 0, condicionada: 500 });
    expect(caso(2024, { ...notas, [NUM]: { marca: 'si', importe: 450 } }).total).toEqual({ calculada: 0, condicionada: 50 });
  });
  test('si la otra está en «No lo sé», queda condicionada', () => {
    expect(caso(2024, { [NUM]: undefined, [JOV]: { marca: 'no', gasto: 2000, caso: 'general' } }).linea(JOV)).toMatchObject({ nivel: 'condicionada', importe: 300 });
  });
  test('las incompatibilidades son las de cada año', () => {
    const [a, b] = ['cantabria/nacimiento-adopcion-hijos', 'cantabria/cuidado-familiares'] as const;
    expect(ANIOS.map((x) => chocan(a, b, x))).toEqual([false, false, true, true]);
  });
  test('no aplicar una no afecta a las que no chocan', () => {
    const r = caso(2024, { alquiler: { marca: 'si', importe: 500 }, [FAM]: { marca: 'no', caso: 'especial', entre: 1 } });
    expect(r.total).toEqual({ calculada: 400, condicionada: 0 });
  });
});

describe('los tres niveles', () => {
  test('sin decir si se reparte, condicionada', () => {
    const f = (entre?: number) => caso(2024, { [FAM]: { marca: 'no', caso: 'general', ...(entre ? { entre } : {}) } }).linea(FAM);
    expect(f()).toMatchObject({ nivel: 'condicionada', importe: 200 });
    expect(f(2)).toMatchObject({ nivel: 'calculada', importe: 100 });
  });
  test('lo que depende de la renta es siempre condicionado', () => {
    const k = 'comunitat-valenciana/familia-numerosa-monoparental';
    expect(caso(2024, { [k]: { marca: 'no', caso: 'general', entre: 1 } }).linea(k)!.nivel).toBe('condicionada');
  });
  test('sin datos, o si no sabemos calcularla, se dice y no suma', () => {
    const r = caso(2024, Object.fromEntries(['empresaNueva', 'constructor', 'alquiler'].map((k) => [k, { marca: 'no' } as const])));
    expect(Object.values(r.lineas).map((l) => l.nivel)).toEqual(['sin', 'sin', 'sin']);
    expect(r).toMatchObject({ calculadas: 0, pendientes: 3 });
  });
  test('una parcial necesita también lo declarado, y nunca sale negativa', () => {
    expect(caso(2022, { alquiler: { marca: 'parte', gasto: 1000 } }).linea('alquiler')!.nivel).toBe('sin');
    expect(caso(2022, { alquiler: { marca: 'parte', gasto: 9000, importe: 250.5 } }).linea('alquiler')!.importe).toBe(749.5);
    expect(caso(2022, { alquiler: { marca: 'parte', gasto: 1000, importe: 400 } }).linea('alquiler')).toMatchObject({ importe: 0, texto: expect.stringMatching(/^Con los datos indicados, no estimamos ahorro adicional/) });
  });
  test('lo aplicado y lo que no se sabe no llevan cuenta', () => {
    expect(caso(2022, { alquiler: { marca: 'si', importe: 3 } }).lineas).toEqual({});
    expect(caso(2022, { alquiler: undefined }).lineas).toEqual({});
  });
});

describe('el total', () => {
  const madrid = evaluar({ nacimiento: 1995, hijos: [], anios: Object.fromEntries(ANIOS.map((a) => [a, { madrid: true, alquiler: true, hipoteca: a === 2024 }])) }, HOY);
  const as: Anotaciones = { [clave('alquiler', 2022)]: { marca: 'no', gasto: 2400 }, [clave('alquiler', 2023)]: { marca: 'si' }, [clave('alquiler', 2024)]: { marca: 'parte', gasto: 1000, importe: 100 }, [clave('intereses', 2024)]: { marca: 'no' } };
  const suma = (r: ReturnType<typeof revisar>) => r.total.calculada + r.total.condicionada;
  test('suma por años y cuenta lo que queda sin calcular', () => {
    const r = revisar(madrid, as);
    expect(suma(r)).toBe(920);
    expect(r).toMatchObject({ calculadas: 2, pendientes: 3 });
    expect(frases(r).join(' ')).toContain('Sin calcular: 1 pendiente.');
    expect(frases(revisar(madrid, {}))).toEqual([]);
  });
  test('un año con el plazo terminado no suma', () => {
    expect(suma(revisar(madrid.map((a) => ({ ...a, abierto: a.anio !== 2022 })), as))).toBe(200);
  });
  test('sale en el resumen, con sus límites', () => {
    const t = resumen(madrid, as);
    expect(t).toContain('AHORRO POSIBLE');
    expect(t).toContain(LIMITES);
    expect(t).not.toMatch(/te devolverán|vas a recuperar/i);
    expect(resumen(madrid, {})).not.toContain('AHORRO POSIBLE');
  });
});

describe('lo guardado', () => {
  const leer = (a: object) => leerGuardado(JSON.stringify({ version: 1, fecha: HOY, anotaciones: { a } }))!.anotaciones.a;
  test('se conservan los datos de la cuenta', () => {
    for (const a of [{ marca: 'no', gasto: 2400, caso: 'rural', unidades: 2, entre: 3 }, { marca: 'si', importe: 300 }, { marca: 'parte', importe: 1, gasto: 2 }] as const) expect(leer(a)).toEqual(a);
  });
  test('también los datos por hijo, por concepto y por meses', () => {
    const a = { marca: 'no', meses: 6, resta: 0, gastos: { general: 5 }, hijos: [{ gastos: { escolaridad: 10 }, etapa: 'ciclo', meses: 3, ayudas: 0 }] };
    expect(leer(a)).toEqual(a);
    expect(leer({ marca: 'no', meses: 0, resta: -1, gastos: { general: 'x' }, hijos: [{ gastos: { a: -1 }, meses: 13, ayudas: 'x' }, 7] })).toEqual({ marca: 'no', gastos: {}, hijos: [{ gastos: {} }] });
  });
  test('lo que no vale se descarta', () => {
    for (const x of [-1, 0, 1.5, 99, 'x', null]) expect(leer({ marca: 'no', unidades: x, entre: x })).toEqual({ marca: 'no' });
    for (const x of [-1, 'x', null]) expect(leer({ marca: 'no', gasto: x, caso: 3 })).toEqual({ marca: 'no' });
    expect(leer({ marca: 'si', gasto: 5, caso: 'a' })).toEqual({ marca: 'si' });
  });
});
