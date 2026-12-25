// Las cuentas con varios hijos, varios porcentajes, meses y topes de la declaración.
import { describe, expect, test } from 'vitest';
import { CALCULO, INCOMPATIBLES } from '../src/data/calculo.ts';
import type { Anio } from '../src/data/madrid.ts';
import { avisosCuota, calcular, frases, revisar, type Declaracion } from '../src/lib/ahorro.ts';
import type { Resultado } from '../src/lib/motor.ts';
import { clave, type Anotacion } from '../src/lib/seguimiento.ts';

const res = (regla: string, anio: Anio): Resultado => ({ regla, ambito: 'x', nombre: regla.split('/').at(-1)!, anio, estado: 'mirar', motivo: '', porque: null, faltaEdad: false, maximo: null, comprobar: [], nota: null, url: null });
const cuenta = (k: string, anio: Anio, a: Omit<Anotacion, 'marca'>, d?: Declaracion) => calcular(res(k, anio), anio, { marca: 'no', ...a }, d);
const bruto = (...x: Parameters<typeof cuenta>) => { const c = cuenta(...x); return 'bruto' in c ? c.bruto : null; };
function caso(anio: Anio, notas: Record<string, Anotacion>, d: Declaracion = {}) {
  const r = revisar([{ anio, caduca: `${anio + 5}-06-30`, abierto: true, resultados: Object.keys(notas).map((k) => res(k, anio)) }], Object.fromEntries(Object.entries(notas).map(([k, a]) => [clave(k, anio), a])), { [anio]: d });
  return { ...r, fila: r.filas[0]!, linea: (k: string) => r.lineas[clave(k, anio)]! };
}
test('las incompatibles entre sí se descuentan de la misma cuota', () => {
  for (const g of INCOMPATIBLES) expect(new Set(g.map((k) => CALCULO[k]?.imputa ?? 'autonomica')).size, g.join()).toBe(1);
});
const TODOS: Anio[] = [2022, 2023, 2024, 2025];
const h = (etapa: string, gastos: Record<string, number>, mas = {}) => ({ etapa, gastos, ...mas });

describe('educación en Madrid', () => {
  const educ = (anio: Anio, hijos: Anotacion['hijos'], entre = 1) => bruto('educacion', anio, { hijos: hijos!, entre });
  test('cada gasto con su porcentaje, y los máximos de cada etapa', () => {
    expect(educ(2022, [h('colegio', { escolaridad: 1000, idiomas: 500, uniforme: 200 })])).toBe(210);
    expect(educ(2023, [h('colegio', { escolaridad: 1000, idiomas: 500, uniforme: 200 })])).toBe(235);
    // Idiomas y uniforme, 412,40 €; con la escolaridad, 927,90 €.
    expect(educ(2024, [h('colegio', { idiomas: 9000, uniforme: 1000 })])).toBe(412.4);
    expect(educ(2024, [h('colegio', { escolaridad: 9000, idiomas: 9000 })])).toBe(927.9);
    expect(educ(2024, [h('colegio', { escolaridad: 1000, idiomas: 9000 })])).toBe(562.4);
    expect(TODOS.map((a) => educ(a, [h('ciclo', { escolaridad: 9000 })]))).toEqual([1000, 1031, 1031, 1031]);
    expect(educ(2024, [h('cambio', { escolaridad: 9000, idiomas: 100 })])).toBe(1031);
  });
  test('justo por debajo, en el máximo y por encima', () => {
    expect([6660, 6666.67, 6680].map((x) => educ(2022, [h('ciclo', { escolaridad: x })]))).toEqual([999, 1000, 1000]);
  });
  test('varios hijos: el máximo es de cada uno, y se reparte entre los padres', () => {
    const dos = [h('ciclo', { escolaridad: 9000 }), h('colegio', { escolaridad: 1000 })];
    expect([educ(2024, dos), educ(2024, dos, 2)]).toEqual([1181, 590.5]);
  });
  test('un gasto escrito para otra etapa no cuenta', () => {
    expect(educ(2024, [h('ciclo', { escolaridad: 1000, idiomas: 5000 })])).toBe(150);
    expect(educ(2024, [h('ciclo', { idiomas: 5000 })])).toBeNull();
    expect(educ(2024, [h('', { escolaridad: 1000 })])).toBeNull();
    expect(educ(2024, [])).toBeNull();
  });
});

describe('guarderías y libros en otras comunidades', () => {
  test('el año que cumple 3: mitad, por meses o entero según la comunidad', () => {
    expect(bruto('aragon/gastos-guarderia-hijos-menores-3-anos', 2022, { hijos: [h('cumple', { guarderia: 5000 })] })).toBe(125);
    expect(bruto('canarias/gastos-guarderia', 2022, { hijos: [h('cumple', { guarderia: 5000 }, { meses: 6 })] })).toBe(240);
    expect(bruto('canarias/gastos-guarderia', 2022, { hijos: [h('cumple', { guarderia: 5000 })] })).toBeNull();
    expect(bruto('murcia/gastos-guarderia', 2024, { hijos: [h('', { guarderia: 9000 })], entre: 2 })).toBe(500);
    expect(bruto('castilla-la-mancha/gastos-guarderia', 2024, { hijos: [h('menor', { guarderia: 1000 })], entre: 2 })).toBe(250);
  });
  test('las becas se restan después del máximo donde lo dice la ficha', () => {
    const f = (ayudas?: number, entre = 1) => cuenta('asturias/gastos-descendientes-centros-cero-tres-anos', 2024, { caso: 'general', entre, hijos: [h('menor', { guarderia: 9000 }, ayudas === undefined ? {} : { ayudas })] });
    expect([f(), f(0), f(200), f(900), f(200, 2)].map((x) => 'bruto' in x && x.bruto)).toEqual([500, 500, 300, 0, 150]);
    expect(JSON.stringify(f())).toContain('becas o ayudas');
    expect(JSON.stringify(f(0))).not.toContain('becas o ayudas');
  });
  test('tope de todos los hijos juntos', () => {
    const n = (...xs: number[]) => bruto('canarias/gastos-estudios-no-superiores', 2024, { hijos: xs.map((x) => h('', { estudios: x })) });
    expect([n(500), n(500, 500), n(50, 500), n(500, 0)]).toEqual([133, 199, 199, 133]);
    // Castilla-La Mancha: el gasto de un hijo aprovecha el hueco del otro, pero un hijo sin gastos no da hueco.
    const clm = (...xs: number[]) => bruto('castilla-la-mancha/gastos-adquisicion-libros-texto-ensenanza-idiomas', 2024, { caso: 'c1', resta: 0, hijos: xs.map((x) => h('', { libros: x })) });
    expect([clm(400, 50), clm(400, 0), clm(400)]).toEqual([400, 200, 200]);
  });
  test('Asturias: en los libros se reparte lo pagado, no el máximo', () => {
    const f = (libros: number) => bruto('asturias/adquisicion-libros-texto-material-escolar', 2024, { caso: 'i1', entre: 2, hijos: [h('', { libros }, { ayudas: 0 })] });
    expect([f(90), f(300)]).toEqual([45, 50]);
  });
  test('Castilla y León: el incremento estatal se resta en la guardería, no en la empleada', () => {
    const k = 'castilla-y-leon/cuidado-hijos-menores';
    expect(bruto(k, 2024, { caso: 'guarderia', gasto: 3000, resta: 1000 })).toBe(320);
    expect(bruto(k, 2024, { caso: 'hogar', gasto: 1000, resta: 1000 })).toBe(300);
  });
  test('Valencia: la guardería y la empleada para lo mismo no se suman', () => {
    const [a, b] = ['comunitat-valenciana/cantidades-destinadas-custodia-no-ocasional-guarderias', 'comunitat-valenciana/contratar-manera-indefinida-personas-afiliadas'] as const;
    expect(caso(2024, { [a]: { marca: 'no', entre: 1, hijos: [h('menor', { guarderia: 9000 })] }, [b]: { marca: 'no', entre: 1, caso: 'm1', gasto: 2000 } }).total.condicionada).toBe(660);
  });
});

describe('donativos', () => {
  const ong = (anio: Anio, gastos: Record<string, number>, d?: Declaracion) => bruto('donativosOng', anio, { gastos }, d);
  test('el ejemplo del manual: 867,50 € en 2022 y 1.000 € en 2024', () => {
    expect(TODOS.map((a) => ong(a, { general: 1000, reiteradoPrioritario: 1000 }))).toEqual([867.5, 867.5, 1000, 1000]);
  });
  test('los primeros euros solo cuentan una vez', () => {
    expect([ong(2022, { general: 150 }), ong(2022, { general: 151 }), ong(2024, { general: 250 })]).toEqual([120, 120.35, 200]);
    expect(ong(2024, { general: 200, reiterado: 100 })).toBe(222.5);
    expect(ong(2024, { otras: 100 })).toBe(10);
    expect(ong(2024, {})).toBeNull();
    expect(ong(2024, { general: 0 })).toBe(0);
  });
  test('el 10 % de la base liquidable', () => {
    expect(ong(2024, { general: 1000 }, { base: 10000 })).toBe(500);
    // Con un solo tipo cuenta hasta el límite; con varios, o en actividades prioritarias, no se calcula.
    expect(ong(2024, { general: 1001 }, { base: 10000 })).toBe(500);
    expect(ong(2024, { general: 900, reiterado: 101 }, { base: 10000 })).toBeNull();
    expect(ong(2024, { prioritario: 1001 }, { base: 10000 })).toBeNull();
    expect(ong(2024, { prioritario: 1000 }, { base: 10000 })).toBe(550);
    expect(bruto('donativos', 2024, { gasto: 3000 }, { base: 20000 })).toBe(300);
    expect(bruto('donativos', 2024, { gasto: 3000 })).toBe(450);
  });
  test('autonómicos: tramo propio y tope de la cuota íntegra', () => {
    expect(bruto('canarias/donaciones-entidades-sin-animo-lucro', 2024, { gastos: { general: 250, reiterado: 100 } })).toBe(62.5);
    expect(([2024, 2025] as const).map((a) => bruto('comunitat-valenciana/donaciones-finalidad-ecologica', a, { gastos: { donado: 350 } }))).toEqual([80, 75]);
    const k = 'galicia/donaciones-finalidad-investigacion-desarrollo-cientifico';
    expect(bruto(k, 2024, { gasto: 1000 }, { integra: 2000 })).toBe(200);
    expect(caso(2024, { [k]: { marca: 'no', gasto: 1000 } }).linea(k).nivel).toBe('condicionada');
    expect(caso(2024, { [k]: { marca: 'no', gasto: 1000 } }, { integra: 9000 }).linea(k).nivel).toBe('calculada');
  });
  test('dos incompatibles por lo mismo no se suman', () => {
    const r = caso(2024, { 'canarias/donaciones-entidades-sin-animo-lucro': { marca: 'no', gastos: { general: 1000 } }, 'canarias/donaciones-finalidad-ecologica': { marca: 'no', gasto: 1000 } }, { base: 50000, integra: 5000, autonomica: 5000 });
    expect(r.fila.teorico).toBe(157.5);
  });
  test('lo ya declarado se descuenta', () => {
    expect(caso(2024, { donativosOng: { marca: 'parte', importe: 200, gastos: { general: 1000 } } }).linea('donativosOng').importe).toBe(300);
  });
});

describe('lo que cabe en la cuota', () => {
  const A: Record<string, Anotacion> = { alquiler: { marca: 'no', gasto: 2666.67 }, intereses: { marca: 'no', gasto: 1800 }, educacion: { marca: 'no', entre: 1, hijos: [h('ciclo', { escolaridad: 4000 })] } };
  test('800 + 450 + 600 = 1.850 €, y con 750 € de cuota solo 750 €', () => {
    const r = caso(2024, A, { autonomica: 750 });
    expect(r.fila).toMatchObject({ teorico: 1850, calculada: 750, condicionada: 0, sinCuota: false });
    expect(avisosCuota(r.filas).join()).toMatch(/1\.850 €.*750 €/);
    expect(caso(2024, A, { autonomica: 1850 }).fila).toMatchObject({ teorico: 1850, calculada: 1850 });
    expect(caso(2024, A, { autonomica: 0 }).total).toEqual({ calculada: 0, condicionada: 0 });
  });
  test('sin las casillas no se recorta, y se dice', () => {
    const r = caso(2024, A);
    expect(r.fila).toMatchObject({ calculada: 1850, sinCuota: true });
    expect(frases(r).join()).toContain('No hemos comprobado si te cabe en la cuota de 2024');
  });
  test('las estatales van a su cuota y no usan la autonómica', () => {
    const f = (d: Declaracion) => { const r = caso(2024, { puntoRecarga: { marca: 'no', gasto: 1000 } }, d); return r.total.calculada + r.total.condicionada; };
    expect([f({ autonomica: 0, estatal: 500 }), f({ autonomica: 500, estatal: 100 })]).toEqual([150, 100]);
  });
  test('los donativos van a medias entre las dos', () => {
    const f = (d: Declaracion) => caso(2024, { partidos: { marca: 'no', gasto: 600 } }, d).fila;
    expect(f({ autonomica: 500, estatal: 500 }).calculada).toBe(120);
    expect(f({ autonomica: 0, estatal: 500 }).calculada).toBe(60);
    expect(f({ autonomica: 500 })).toMatchObject({ calculada: 120, sinCuota: true });
  });
  test('las que pueden salir a devolver no tienen tope', () => {
    expect(caso(2024, { maternidad: { marca: 'no', unidades: 12 } }, { autonomica: 0, estatal: 0 }).fila).toMatchObject({ calculada: 0, condicionada: 1200, sinCuota: false });
  });
  test('lo seguro ocupa la cuota antes que lo condicionado', () => {
    expect(caso(2024, { alquiler: { marca: 'no', gasto: 2000 }, educacion: { marca: 'no', hijos: [h('ciclo', { escolaridad: 2000 })] } }, { autonomica: 700 }).total).toEqual({ calculada: 600, condicionada: 100 });
  });
  test('lo que se puede arrastrar solo se dice los años en que la ficha lo permite, y si sobra', () => {
    const f = (anio: Anio, autonomica: number) => avisosCuota(caso(anio, { 'castilla-y-leon/nacimiento-adopcion-hijos': { marca: 'no', caso: 'h1', entre: 1 } }, { autonomica }).filas).join();
    expect(f(2022, 10)).toContain('tres años siguientes');
    expect(f(2023, 10)).toContain('solo podrías recuperar');
    expect(f(2023, 10)).not.toContain('siguientes');
    expect(f(2022, 5000)).toBe('');
  });
  test('una parcial: la cuota líquida ya lleva restado lo declarado', () => {
    expect(caso(2024, { alquiler: { marca: 'parte', gasto: 9000, importe: 200 } }, { autonomica: 300 }).fila).toMatchObject({ teorico: 1037.2, calculada: 300 });
  });
  test('las que son un porcentaje de la cuota la necesitan', () => {
    const k = 'castilla-la-mancha/residencia-habitual-zonas-rurales';
    expect(bruto(k, 2024, { caso: 'p20' })).toBeNull();
    expect(bruto(k, 2024, { caso: 'p20' }, { integra: 1500 })).toBe(300);
    expect(bruto('familiaNumerosaNueva', 2024, { caso: 'gi' }, { integra: 20000 })).toBe(6186);
  });
});

describe('meses y personas', () => {
  test('por meses', () => {
    expect(bruto('familiaNumerosa', 2024, { caso: 'general', meses: 6, entre: 2 })).toBe(300);
    expect(bruto('familiaNumerosa', 2024, { caso: 'general' })).toBeNull();
    expect(bruto('discapacidadACargo', 2024, { meses: 24 })).toBe(2400);
  });
  test('en conjunta pueden ser dos, y hay topes de varias personas', () => {
    expect(bruto('murcia/contribuyentes-discapacidad', 2025, { unidades: 2 })).toBe(300);
    expect([3, 4].map((n) => bruto('aragon/acogimiento-personas-familias-ucranianas-desplazadas-conflicto', 2022, { unidades: n }))).toEqual([900, 1000]);
  });
  test('un caso que no se reparte', () => {
    const f = (c: string) => bruto('extremadura/destinada-enfermos-esclerosis-lateral-amiotrofica-familiares', 2025, { caso: c, entre: 2 });
    expect([f('enfermo'), f('familiar')]).toEqual([2000, 1000]);
  });
  test('familia numerosa y dos hijos sin pensión no se suman', () => {
    expect(caso(2024, { familiaNumerosa: { marca: 'no', caso: 'general', meses: 12, entre: 1 }, dosHijosSinPension: { marca: 'no', meses: 12 } }).total.condicionada).toBe(1200);
  });
  test('lo que solo era para personas fallecidas no se calcula', () => {
    expect(bruto('illes-balears/gastos-relativos-ascendentes-mayores-65-anos', 2024, { gasto: 9000 })).toBeNull();
    expect(bruto('extremadura/arrendadores-viviendas-vacias', 2024, { gasto: 9000 })).toBeNull();
  });
  test('las condiciones son las de cada año', () => {
    const f = (a: Anio) => JSON.stringify(cuenta('donativosOng', a, { gastos: { general: 1 } }));
    expect(f(2023)).toContain('tres años anteriores');
    expect(f(2024)).toContain('dos años anteriores');
  });
});
