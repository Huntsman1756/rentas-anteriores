// Las cuentas con varios hijos, varios porcentajes, meses y topes de la declaración.
import { describe, expect, test } from 'vitest';
import { CALCULO, chocan, INCOMPATIBLES } from '../src/data/calculo.ts';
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

describe('vivienda, obras y otras de un solo dato', () => {
  test('Extremadura: sin el gasto de la otra persona no se estima el reparto proporcional', () => {
    const r = cuenta('extremadura/cuidado-hijos-menores-hasta-14-inclusive', 2025, { gasto: 3600, entre: 2 });
    expect(r).toMatchObject({ falta: expect.stringContaining('falta el gasto de la otra') });
    expect('falta' in r && r.falta).toContain('asesor fiscal');
    expect(bruto('extremadura/cuidado-hijos-menores-hasta-14-inclusive', 2025, { gasto: 3600, entre: 1 })).toBe(360);
  });
  test('el sueldo bajo de 2025: entero, bajando y nada', () => {
    const s = (gasto: number) => bruto('sueldoBajo', 2025, { gasto });
    expect([s(12000), s(16576), s(16577), s(17426), s(18275.99), s(18276), s(30000)]).toEqual([340, 340, 339.8, 170, 0, 0, 0]);
    expect(bruto('sueldoBajo', 2025, {})).toBeNull();
  });
  test('el sueldo bajo aprovecha lo que quede de las dos cuotas, después de las demás', () => {
    const r = (d: Declaracion) => caso(2025, { sueldoBajo: { marca: 'no', gasto: 15000 }, partidos: { marca: 'no', gasto: 600 } }, d);
    expect(r({ estatal: 1000, autonomica: 1000 }).fila).toMatchObject({ teorico: 460, sinCuota: false });
    expect(r({ estatal: 160, autonomica: 100 }).total).toEqual({ calculada: 120, condicionada: 140 });
    expect(r({ estatal: 0, autonomica: 0 }).total).toEqual({ calculada: 0, condicionada: 0 });
    expect(r({ autonomica: 1000 }).fila.sinCuota).toBe(true);
  });
  test('la compra de vivienda, con el máximo de cada año', () => {
    const v = (k: string, a: Anio, gasto: number, mas = {}) => bruto(k, a, { gasto, ...mas });
    expect(TODOS.map((a) => v('andalucia/inversion-vivienda-habitual-protegida-personas-jovenes', a, 20000))).toEqual([452, 452, 452, 542.4]);
    expect(TODOS.map((a) => v('castilla-y-leon/adquisicion-rehabilitacion-vivienda-jovenes-nucleos-rurales', a, 20000))).toEqual([1356, 1500, 1500, 1500]);
    expect(TODOS.map((a) => v('comunitat-valenciana/primera-adquisicion-vivienda-habitual-igual-anos', a, 20000))).toEqual([1000, 1000, 1000, 1000]);
    expect([5999, 6000, 6001].map((g) => v('murcia/inversion-vivienda-habitual-jovenes-edad-anos', 2024, g))).toEqual([299.95, 300, 300]);
    expect(TODOS.map((a) => v('canarias/inversion-vivienda-habitual', a, 9000, { caso: 'jbaja' }))).toEqual([null, null, 330, 330]);
    expect(v('asturias/adqu-rehabilit-vivienda-habitual-determinados-colectivos', 2025, 8000, { caso: 'mas', entre: 2 })).toBe(500);
  });
  test('Galicia: el 20 % más es solo para el año del nacimiento, y se reparte entre los dos', () => {
    const g = (c: string, entre = 1) => bruto('galicia/nacimiento-adopcion-hijos', 2024, { caso: c, entre });
    expect([g('h2'), g('h2', 2), g('r2'), g('ralta'), g('discapacidad')]).toEqual([1200, 600, 1440, 360, null]);
  });
  test('lo que señaló el segundo cotejo', () => {
    const p = (c: string, entre = 1) => bruto('castilla-y-leon/partos-adopciones-multiples', 2023, { caso: c, entre });
    expect([p('despues'), p('despues', 2), p('mitad'), p('mitad', 2)]).toEqual([901, 450.5, 450.5, 450.5]);
    const as = (a: Anio, c: string) => bruto('asturias/adquisicion-adecuacion-vivienda-habitual-contribuyentes-discapacidad', a, { caso: c, gasto: 20000, entre: 2 });
    expect([as(2022, 'unico'), as(2023, 'propia'), as(2023, 'familiar')]).toEqual([409.92, 450, 225]);
    expect([1, 2].map((entre) => bruto('canarias/cesion-uso-temporal-gratuita-inmuebles-palma', 2022, { unidades: 12, entre }))).toEqual([1500, 750]);
    expect(bruto('extremadura/inversiones-rehabilitacion-viviendas-zonas-rurales-alquiler', 2024, { gasto: 5000 })).toBeNull();
    expect([1, 2].map((entre) => bruto('comunitat-valenciana/obras-conservacion-mejora-calidad-sostenibilidad___', 2025, { caso: 'general', gasto: 5000, entre }))).toEqual([1000, 550]);
    expect(bruto('cantabria/obras-mejora', 2025, { caso: 'd3', gasto: 20000 })).toBe(2500);
    const aldea = 'galicia/adquisicion-rehabilitacion-viviendas-proyectos-aldeas-modelo';
    for (const a of TODOS) expect(chocan(aldea, 'galicia/obras-mejora-eficiencia-energetica-edificios-viviendas', a)).toBe(true);
    const clm = 'castilla-la-mancha/adquisicion-rehabilitacion-vivienda-habitual-zonas-rurales';
    expect(TODOS.map((a) => chocan(clm, 'castilla-la-mancha/gastos-intereses-financiacion-ajena', a))).toEqual([false, false, false, true]);
  });
  test('coche en Murcia y bici en Valencia', () => {
    const m = (c: string, gasto: number, entre = 1) => bruto('murcia/gastos-adquisicion-vehiculos-electricos', 2025, { caso: c, gasto, entre });
    expect([m('t30', 20000), m('t30', 45000), m('t30', 45000, 2), m('t15', 90000), m('g15', 53000), m('m22', 12000)]).toEqual([6000, 7000, 3500, 6750, 7000, 2250]);
    const b = 'comunitat-valenciana/adquisicion-vehiculos-nuevos-pertenecientes-categorias-2020';
    // El ejemplo de la ficha: 1.600 € por una eléctrica, 154 € por cada una.
    expect(bruto(b, 2025, { caso: 'electrica', gasto: 1600, entre: 1 })).toBe(154);
    expect(TODOS.map((a) => bruto(b, a, { caso: 'familiar', gasto: 900, entre: 1 }))).toEqual([75, 75, 75, 77]);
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
  test('Illes Balears, nacimiento: la mitad solo si es seguro que se pasa del límite', () => {
    const n = (c: string, anio: Anio, d: Declaracion) => {
      const r = calcular({ regla: 'illes-balears/nacimiento', estado: 'mirar' }, anio, { marca: 'no', caso: c, entre: 1 }, d);
      return 'bruto' in r ? [r.bruto, r.condiciones.length] : r.falta;
    };
    const ind = (imponible: number): Declaracion => ({ modalidad: 'individual', imponible });
    expect(n('h1', 2025, ind(52800))).toEqual([800, 0]);
    expect(n('h1', 2025, ind(52800.01))).toEqual([400, 0]);
    // Con más hijos puede valer el límite de familia numerosa: entre los dos límites solo se avisa.
    expect([n('h2', 2025, ind(60000)), n('h2', 2025, ind(63360.01))]).toEqual([[1000, 1], [500, 0]]);
    // Sin saber cómo se declaró, solo si da lo mismo de las dos formas.
    expect([n('h1', 2025, { imponible: 60000 }), n('h1', 2025, { imponible: 90000 }), n('h1', 2025, {})]).toEqual([[800, 1], [400, 0], [800, 1]]);
    expect(n('h1', 2023, ind(30000))).toEqual([800, 1]);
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

describe('lo que cambió la auditoría por comunidades', () => {
  const cuenta = (regla: string, anio: 2022 | 2023 | 2024 | 2025, nota: Omit<Anotacion, 'marca'>, d = {}) => calcular({ regla, estado: 'mirar' }, anio, { marca: 'no', ...nota }, d);
  const CV = 'comunitat-valenciana/arrendamiento-pago-cesion-uso-vivienda-habitual';

  test('la rebaja valenciana por renta se aplica sola si se conoce la base liquidable y la modalidad', () => {
    const con = (base: number, modalidad?: 'individual' | 'conjunta') => cuenta(CV, 2024, { caso: 'c0', gasto: 9000, entre: 1 }, { base, modalidad });
    expect([27000, 28500, 29999.99, 30000].map((b) => (con(b, 'individual') as { bruto: number }).bruto)).toEqual([800, 400, 0, 0]);
    expect([30000, 45500, 47000].map((b) => (con(b, 'conjunta') as { bruto: number }).bruto)).toEqual([800, 400, 0]);
    // Sin la modalidad no se adivina: el máximo, y el aviso.
    expect(con(31000)).toMatchObject({ bruto: 800, condiciones: expect.arrayContaining([expect.stringContaining('Baja si tu base liquidable')]) });
    // Da lo mismo de las dos formas.
    expect(con(47000)).toMatchObject({ bruto: 0, condiciones: [] });
    expect((con(26000) as { condiciones: string[] }).condiciones.some((c) => c.includes('base liquidable'))).toBe(false);
  });
  test('en las que la ficha rebaja el importe, y no el máximo, baja aunque no se llegue al máximo', () => {
    expect(cuenta('comunitat-valenciana/primera-adquisicion-vivienda-habitual-igual-anos', 2024, { gasto: 4000 }, { base: 28500, modalidad: 'individual' })).toMatchObject({ bruto: 100 });
    // En el alquiler solo baja el máximo: 20 % de 1.000 € cabe entero.
    expect(cuenta(CV, 2024, { caso: 'c0', gasto: 1000, entre: 1 }, { base: 28500, modalidad: 'individual' })).toMatchObject({ bruto: 200 });
  });
  test('cada categoría de familia numerosa valenciana tiene su tramo', () => {
    const f = (caso: string) => cuenta('comunitat-valenciana/familia-numerosa-monoparental', 2025, { caso, entre: 1 }, { base: 30000, modalidad: 'individual' });
    expect([f('general'), f('especial')]).toEqual([expect.objectContaining({ bruto: 0 }), expect.objectContaining({ bruto: 660 })]);
  });
  test('el gasto que se suma aparte tiene su máximo, y si no se contesta se dice', () => {
    const k = 'andalucia/asistencia-personas-discapacidad';
    expect(cuenta(k, 2025, { unidades: 1, entre: 1, suma: 2500 })).toMatchObject({ bruto: 600 });
    expect(cuenta(k, 2025, { unidades: 1, entre: 1, suma: 2500.01 })).toMatchObject({ bruto: 600 });
    expect(cuenta(k, 2025, { unidades: 1, entre: 1, suma: 0 })).not.toHaveProperty('nota');
    expect(cuenta(k, 2025, { unidades: 1, entre: 1 })).toMatchObject({ bruto: 100, nota: expect.stringContaining('500 €') });
  });
  test('Castilla y León cambia el reparto en 2025 y lo dice cada año a su manera', () => {
    const n = (a: 2024 | 2025) => (cuenta('castilla-y-leon/nacimiento-adopcion-hijos', a, { caso: 'h1', entre: 1 }) as { nota: string }).nota;
    expect(n(2024)).toContain('aunque solo uno tenga derecho');
    expect(n(2025)).toContain('no residió en Castilla y León');
  });
  test('una misma inversión no cuenta dos veces', () => {
    expect(chocan('empresaNueva', 'empresaExpansion', 2024)).toBe(true);
    expect(chocan('castilla-la-mancha/inversion-adquisicion-acciones-participaciones', 'castilla-la-mancha/inversion-entidades-economia-social', 2025)).toBe(true);
  });
});
