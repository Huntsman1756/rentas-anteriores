// Examen con los ejemplos resueltos de los manuales de Renta de la Agencia Tributaria (docs/manuales.json).
// De principio a fin: lo que marcaría esa persona → deducciones que salen → lo que se calcula con lo que anota.
// El resultado esperado es el del manual, nunca el nuestro. Si uno falla, se corrige la regla, no el ejemplo.
import { readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { COMUNIDADES, cargar } from '../src/data/comunidades.ts';
import { ANIOS, type Anio } from '../src/data/madrid.ts';
import { calcular, revisar, type Declaracion, type Linea } from '../src/lib/ahorro.ts';
import { conAutonomicas } from '../src/lib/autonomicas.ts';
import { evaluar, type Hijo, type Ingresos } from '../src/lib/motor.ts';
import { aMarcas, aRespuestas, type Estado } from '../src/lib/respuestas.ts';
import { clave, type Anotacion } from '../src/lib/seguimiento.ts';

const datos = await cargar(COMUNIDADES.map(([id]) => id));
const HOY = '2026-12-25';

interface Persona {
  /** Lo que marca en el asistente. */
  marca: string[];
  anio: Anio;
  vive?: string;
  nacimiento?: number;
  hijos?: Hijo[];
  ingresos?: Ingresos;
  casillas?: Declaracion;
}
type Nota = Omit<Anotacion, 'marca'> & { marca?: Anotacion['marca'] };

function responder(p: Persona, notas: Record<string, Nota>) {
  const estado: Estado = {
    madrid: p.vive === 'madrid' ? [p.anio] : [], nacimiento: p.nacimiento ?? 1980, elegidas: Object.fromEntries(p.marca.map((m) => [m, [p.anio]])),
    hijos: p.hijos ?? [], dependiente: [], ingresos: p.ingresos ? { [p.anio]: p.ingresos } : {},
  };
  const donde = Object.fromEntries(ANIOS.map((a) => [a, p.vive ?? 'ceuta-melilla']));
  const anios = conAutonomicas(evaluar(aRespuestas(estado), HOY), donde, datos, aMarcas(estado)).filter((a) => a.anio === p.anio);
  const as = Object.fromEntries(Object.entries(notas).map(([k, a]) => [clave(k, p.anio), { marca: 'no' as const, ...a }]));
  const r = revisar(anios, as, { [p.anio]: { ...p.casillas, ...(p.ingresos?.base != null ? { imponible: p.ingresos.base } : {}) } });
  return { anios, fila: r.filas[0], linea: (k: string): Linea | undefined => r.lineas[clave(k, p.anio)] };
}
/** Lo que se recupera por esa deducción, según la web. */
function sale(p: Persona, regla: string, nota: Nota): number | null | undefined {
  const { anios, linea } = responder(p, { [regla]: nota });
  const r = anios[0]!.resultados.find((x) => x.regla === regla);
  expect(r?.estado, `${regla} ${p.anio}: tiene que salir en la lista`).toMatch(/mirar|comprobar|podria/);
  return linea(regla)?.importe;
}
const cada = (paginas: Partial<Record<Anio, string>>) => ANIOS.filter((a) => paginas[a]).map((anio) => ({ anio, pagina: paginas[anio]! }));

describe('estatales', () => {
  test.each(cada({ 2022: 'p. 1103', 2023: 'p. 1303', 2024: 'tomo 1, p. 1398', 2025: 'parte 1, p. 1286' }))('donativos: 1.000 € a una ONG nueva y 1.000 € a una fundación de siempre, prioritaria · $anio, $pagina', ({ anio }) => {
    expect(sale({ marca: ['ong'], anio }, 'donativosOng', { gastos: { general: 1000, reiteradoPrioritario: 1000 } })).toBe(anio < 2024 ? 867.5 : 1000);
  });

  test.each(cada({ 2022: 'p. 1117', 2023: 'p. 1317', 2024: 'tomo 1, p. 1414', 2025: 'parte 1, p. 1303' }))('alquiler anterior a 2015 con una base de 22.100 € · $anio, $pagina', ({ anio }) => {
    const p: Persona = { marca: ['alquilerAntiguo'], anio, ingresos: { modalidad: 'individual', base: 21500 + 600 } };
    expect(sale(p, 'alquilerAntes2015', { gasto: 6900 })).toBeCloseTo(284.93, 2);
    // Sin la base no se puede afinar: sale el máximo, y avisado.
    const sin = responder({ ...p, ingresos: {} }, { alquilerAntes2015: { gasto: 6900 } }).linea('alquilerAntes2015')!;
    expect([sin.nivel, sin.avisos.some((x) => x.includes('17.707,20'))]).toEqual(['condicionada', true]);
  });

  test.each(cada({ 2022: 'p. 1130', 2023: 'p. 1331', 2024: 'tomo 1, p. 1428', 2025: 'parte 1, p. 1316' }))('obras en la vivienda, por demanda y por consumo · $anio, $pagina', ({ anio }) => {
    const p: Persona = { marca: ['obras'], anio };
    const total = anio === 2025 ? 8900 + 3500 + 100 - 1500 : 8900 + 100 - 1500;
    const obra = (caso: string, gasto: number) => sale(p, 'obrasVivienda', { caso, gasto });
    expect([obra('demanda', total / 2), obra('demanda', total)]).toEqual([anio === 2025 ? 1000 : 750, 1000]);
    expect([obra('consumo', (28000 - 8000) / 2), obra('consumo', 28000 - 8000)]).toEqual([3000, 3000]);
  });

  test.each(cada({ 2022: 'p. 1137', 2023: 'p. 1339', 2024: 'tomo 1, p. 1436', 2025: 'parte 1, p. 1325' }))('obras en el edificio: 12.000 € entre dos o en conjunta · $anio, $pagina', ({ anio }) => {
    const obra = (gasto: number) => sale({ marca: ['edificio'], anio }, 'obrasEdificio', { gasto });
    // 3.000 € cada uno, y los 1.000 € que sobran, otro año: 600 €.
    expect([obra(6000), obra(12000), obra(1000)]).toEqual([3000, 3000, 600]);
  });

  test.each(cada({ 2023: 'pp. 1352-1353', 2024: 'tomo 1, pp. 1452-1453', 2025: 'parte 1, pp. 1341-1342' }))('coche eléctrico y punto de recarga · $anio, $pagina', ({ anio }) => {
    expect(sale({ marca: ['coche'], anio }, 'cocheElectrico', { gasto: 48000 - 4500 })).toBe(3000);
    expect(sale({ marca: ['recarga'], anio }, 'puntoRecarga', { gasto: 2500 })).toBe(375);
  });

  describe('sueldo bajo · 2025, parte 1, pp. 1372-1374', () => {
    const p = (casillas?: Declaracion): Persona => ({ marca: ['sueldo'], anio: 2025, vive: 'madrid', ...(casillas ? { casillas } : {}) });
    test('ejemplo 1: 340 €, que se quedan en los 187,19 € de cuota', () => {
      expect(sale(p(), 'sueldoBajo', { gasto: 16500 })).toBe(340);
      const f = responder(p({ estatal: 100, autonomica: 87.19 }), { sueldoBajo: { gasto: 16500 } }).fila!;
      expect(f.calculada + f.condicionada).toBeCloseTo(187.19, 2);
    });
    test('ejemplo 2: con otras rentas de más de 6.500 € no hay derecho. No se preguntan: se avisa', () => {
      const r = responder(p(), {}).anios[0]!.resultados.find((x) => x.regla === 'sueldoBajo')!;
      expect(r.comprobar.join(' ')).toContain('6.500');
    });
    test('ejemplo 3: 17.500 € de sueldo', () => expect(sale(p(), 'sueldoBajo', { gasto: 17500 })).toBe(155.2));
  });
});

describe('las que se cobran aunque no haya cuota', () => {
  const hijos = (anio: Anio): Persona => ({ marca: ['nacimiento', 'guarderia'], anio, hijos: [{ nacimiento: anio }, { nacimiento: anio }, { nacimiento: anio - 2 }] });

  test('maternidad y guardería · 2022, p. 1622', () => {
    const p: Persona = { marca: ['nacimiento', 'guarderia'], anio: 2022, hijos: [{ nacimiento: 2020 }, { nacimiento: 2022 }] };
    expect(sale(p, 'maternidad', { unidades: 12 + 5 })).toBe(1700);
    // El manual redondea cada mes: 666,64 €.
    expect(sale(p, 'guarderia', { hijos: [{ gastos: { guarderia: 2050 }, meses: 8 }] })).toBeCloseTo(666.64, 1);
  });
  const PAGINAS = { 2023: 'pp. 1860-1863', 2024: 'tomo 1, pp. 1502-1505', 2025: 'parte 1, pp. 1389-1394' };
  test.each(cada(PAGINAS))('caso a: mellizos y otro hijo, alta después del parto · $anio, $pagina', ({ anio }) => {
    expect(sale(hijos(anio), 'maternidad', { unidades: 8 + 8 + 4, extra: 3 })).toBe(2450);
    expect(sale(hijos(anio), 'guarderia', { hijos: [{ gastos: { guarderia: 2290 }, meses: 2 }] })).toBe(166.67);
  });
  test.each(cada(PAGINAS))('caso b: en paro · $anio, $pagina', ({ anio }) => {
    expect(sale(hijos(anio), 'maternidad', { unidades: 12 + 12 + 8 })).toBe(3200);
    expect(sale(hijos(anio), 'guarderia', { hijos: [{ gastos: { guarderia: 2290 }, meses: 6 }] })).toBe(500);
  });

  const CARGO = cada({ 2022: 'pp. 1636-1641', 2023: 'pp. 1878-1883', 2024: 'tomo 1, pp. 1519-1525', 2025: 'parte 1, pp. 1407-1412' });
  test.each(CARGO)('discapacidad a cargo: hijo, padre entre dos hermanos y cónyuge · $anio, $pagina', ({ anio }) => {
    const da = (n: Nota) => sale({ marca: ['discapacidad'], anio }, 'discapacidadACargo', n);
    // Lo cobrado por adelantado se cuenta como ya declarado.
    expect(da({ marca: 'parte', importe: 600, meses: 12 })).toBe(600);
    expect([da({ meses: 10, entre: 2 }), da({ meses: 12, entre: 2 })]).toEqual([500, 600]);
    expect(da({ marca: 'parte', importe: 300, meses: 12 })).toBe(900);
  });
  test.each(CARGO)('familia numerosa con un hijo más del mínimo · $anio, $pagina', ({ anio }) => {
    const da = (n: Nota) => sale({ marca: ['titulo'], anio }, 'familiaNumerosa', { caso: 'general', meses: 12, extra: 1, ...n });
    expect([da({}), da({ marca: 'parte', importe: 1500 })]).toEqual([1800, 300]);
  });
  test.each(CARGO)('dos hijos sin pensión, todo cobrado por adelantado · $anio, $pagina', ({ anio }) => {
    const p: Persona = { marca: ['sola', 'discapacidad'], anio };
    expect(sale(p, 'dosHijosSinPension', { marca: 'parte', importe: 1200, meses: 12 })).toBe(0);
    expect(sale(p, 'discapacidadACargo', { marca: 'parte', importe: 1200, meses: 12 })).toBe(0);
    // Las dos se suman; ninguna excluye a la otra.
    const { fila } = responder(p, { dosHijosSinPension: { meses: 12 }, discapacidadACargo: { meses: 12 } });
    expect(fila!.calculada + fila!.condicionada).toBe(2400);
  });
});

describe('autonómicas', () => {
  test.each(cada({ 2022: 'p. 1466', 2023: 'p. 1703', 2024: 'tomo 2, p. 431', 2025: 'parte 2, p. 483' }))('La Rioja, nacimiento del primer y el segundo hijo · $anio, $pagina', ({ anio }) => {
    const da = (caso: string, entre: number) => sale({ marca: ['nacimiento'], hijos: [{ nacimiento: anio }], anio, vive: 'la-rioja' }, 'la-rioja/nacimiento-adopcion-hijos', { caso, entre });
    expect([da('h1', 2), da('h2', 2)]).toEqual([300, 375]);
  });
  test.each(cada({ 2022: 'p. 1470', 2023: 'p. 1707', 2024: 'tomo 2, p. 436', 2025: 'parte 2, p. 488' }))('La Rioja, acogimientos de 120, 210 y 200 días · $anio, $pagina', ({ anio }) => {
    const p: Persona = { marca: ['acogerMenores'], anio, vive: 'la-rioja' };
    const da = (caso: string) => sale(p, 'la-rioja/menor-regimen-acogimiento-familiar-urgencia', { caso, unidades: 1, entre: 1 });
    expect([da('medio'), da('entero')]).toEqual([150, 300]);
  });
  test.each(cada({ 2022: 'p. 1388', 2023: 'p. 1607', 2024: 'tomo 2, p. 314', 2025: 'parte 2, pp. 338-339' }))('Extremadura, cuidado de hijos: 400 € para los dos · $anio, $pagina', ({ anio }) => {
    const p: Persona = { marca: ['guarderia'], anio, vive: 'extremadura' };
    const k = 'extremadura/cuidado-hijos-menores-hasta-14-inclusive';
    expect(sale(p, k, { gasto: 1600 + 3600, entre: 1 })).toBe(400);
    expect(sale(p, k, { gasto: 3400, gastoOtro: 1800, entre: 2 })).toBe(261.54);
    expect(sale(p, k, { gasto: 1800, gastoOtro: 3400, entre: 2 })).toBe(138.46);
    expect(sale(p, k, { gasto: 500, gastoOtro: 200, entre: 2 })).toBe(50);
    expect(sale(p, k, { gasto: 0, gastoOtro: 0, entre: 2 })).toBe(0);
    const suya = responder(p, { [k]: { gasto: 1600 + 1800, entre: 2 } }).linea(k)!;
    expect([suya.importe, suya.nivel, suya.texto]).toEqual([null, 'sin', expect.stringContaining('según lo que pagó cada persona')]);
    expect(suya.texto).toContain('asesor fiscal');
  });

  const cv = (marca: string, anio: Anio): Persona => ({ marca: [marca], anio, vive: 'comunitat-valenciana' });
  test.each(cada({ 2022: 'p. 1525', 2023: 'p. 1761', 2024: 'tomo 2, p. 491', 2025: 'parte 2, p. 558' }))('C. Valenciana, empleada para dos hijos y un abuelo · $anio, $pagina', ({ anio }) => {
    const da = (gasto: number) => sale(cv('empleada', anio), 'comunitat-valenciana/contratar-manera-indefinida-personas-afiliadas', { caso: 'm2a1', gasto, entre: 1 });
    expect([da(2541.42), da(9000)]).toEqual([1270.71, 1430]);
  });
  test.each(cada({ 2022: 'p. 1569', 2023: 'p. 1804', 2024: 'tomo 2, p. 535', 2025: 'parte 2, pp. 604-605' }))('C. Valenciana, bicicletas · $anio, $pagina', ({ anio }) => {
    const da = (caso: string, gasto: number, resta = 0) => sale(cv('bici', anio), 'comunitat-valenciana/adquisicion-vehiculos-nuevos-pertenecientes-categorias-2020', { caso, gasto, resta, entre: 1 })!;
    expect(da('electrica', 1600) * 2).toBe(308);
    expect([da('electrica', 1600, 200), da('urbana', 700)]).toEqual([134, 55]);
    expect(da('electrica', 1200) + da('urbana', 350)).toBe(155);
  });
  test('C. Valenciana, pueblo en riesgo de despoblamiento · 2025, parte 2, pp. 611-612', () => {
    const k = 'comunitat-valenciana/residir-habitualmente-municipio-riesgo-despoblamiento';
    const da = (caso: string) => sale(cv('vivirPueblo', 2025), k, { caso });
    // En conjunta, 528 €. Con hijos que comparte con quien declara aparte (495 y 396 €) no se calcula.
    expect([da('sin'), da('h2'), da('con')]).toEqual([330, 528, null]);
  });
});

// La regla es la de la consulta o la resolución; las cantidades son nuestras.
describe('condiciones que cambian de un año a otro', () => {
  const nota = (regla: string, anio: Anio, n: Nota = {}) => { const c = calcular({ regla, estado: 'mirar' }, anio, { marca: 'no', entre: 1, ...n }); return 'bruto' in c ? [...c.condiciones, c.nota ?? ''].join(' ') : c.falta; };
  test('Murcia, idiomas: 20.000 € exactos valen en 2024 y no en 2025 con 25.000 €', () => {
    const estado = (anio: Anio, base: number) => responder({ marca: ['idiomas'], anio, vive: 'murcia', hijos: [{ nacimiento: 2014 }], ingresos: { modalidad: 'individual', base } }, {})
      .anios[0]!.resultados.find((x) => x.regla === 'murcia/gastos-ensenanza-idiomas')?.estado ?? 'no';
    expect([estado(2024, 20000), estado(2024, 20000.01), estado(2025, 24999.99), estado(2025, 25000)].map((x) => x !== 'no')).toEqual([true, false, true, false]);
  });
  test('Canarias: el máximo por persona en conjunta', () => {
    for (const k of ['canarias/donaciones-finalidad-ecologica', 'canarias/donaciones-rehabilitacion-conservacion-patrimonio-historico-canarias'])
      expect(([2022, 2023, 2024, 2025] as const).map((a) => nota(k, a, { gasto: 100 }).includes('por persona'))).toEqual([false, false, false, true]);
    expect(['i', 'c', 'alta'].map((caso) => nota('canarias/gasto-enfermedad', 2024, { gasto: 100, caso }).includes('por persona'))).toEqual([false, false, true]);
  });
  test('Cantabria: la mitad aunque el otro progenitor no tenga derecho, desde 2024', () => {
    expect(([2023, 2024, 2025] as const).map((a) => nota('cantabria/nacimiento-adopcion-hijos', a, { unidades: 1 }).includes('la mitad a cada progenitor'))).toEqual([false, true, true]);
  });
});

describe('doctrina de la DGT y del TEAC', () => {
  test('V1565-26: los primeros 250 € de los donativos son para el conjunto, no para cada entidad', () => {
    expect(sale({ marca: ['ong'], anio: 2024 }, 'donativosOng', { gastos: { general: 400 } })).toBe(250 * 0.8 + 150 * 0.4);
  });
  test('V1621-26: donativos repetidos sin bajar, el 45 % desde los 250 €', () => {
    expect(sale({ marca: ['ong'], anio: 2024 }, 'donativosOng', { gastos: { reiterado: 1000 } })).toBe(250 * 0.8 + 750 * 0.45);
  });
  test('V0949-24: un punto de recarga pagado en 2022 no da derecho', () => {
    const { anios } = responder({ marca: ['recarga'], anio: 2022 }, {});
    expect(anios[0]!.resultados.filter((r) => r.regla === 'puntoRecarga' && r.estado !== 'no')).toEqual([]);
  });
  test.each(ANIOS)('TEAC 00/05409/2025: el convenio especial de cuidadores vale para las ayudas por personas a cargo · %i', (anio) => {
    const { anios } = responder({ marca: ['discapacidad', 'titulo'], anio }, {});
    for (const regla of ['discapacidadACargo', 'familiaNumerosa'])
      expect(JSON.stringify(anios[0]!.resultados.find((r) => r.regla === regla)), regla).toContain('00/05409/2025');
  });
});

// Resultados anotados a mano en Renta WEB Open, el simulador de Hacienda, el 25-12-2026: lo que bajan la 0570 y la 0571.
describe('Renta WEB Open', () => {
  // Qué deducciones y años se han comparado de verdad: al final se contrasta con tests/contrastadas.json.
  const vistas: Record<string, Anio[]> = {};
  const apunta = (regla: string, anio: Anio) => { if (!vistas[regla]?.includes(anio)) (vistas[regla] ??= []).push(anio); };
  const suma = (p: Persona, notas: Record<string, Nota>) => { for (const k of Object.keys(notas)) apunta(k, p.anio); const f = responder(p, notas).fila!; return f.calculada + f.condicionada; };
  const justa: Declaracion = { estatal: 842.44, autonomica: 698.55 };
  const madrid: Persona = { marca: ['alquiler', 'ong'], anio: 2024, vive: 'madrid', nacimiento: 1995, casillas: justa };

  test.each([[2022, 417.5], [2024, 500]] as const)('donativo de 1.000 € · %i', (anio, sale) => {
    expect(suma({ marca: ['ong'], anio, casillas: { estatal: 3000, autonomica: 3000 } }, { donativosOng: { gastos: { general: 1000 } } })).toBeCloseTo(sale, 2);
  });
  test('donativo de 2.000 € con una base liquidable de 8.707 €: solo cuenta el 10 %', () => {
    expect(suma({ marca: ['ong'], anio: 2024, casillas: { estatal: 3000, autonomica: 3000, base: 8707 } }, { donativosOng: { gastos: { general: 2000 } } })).toBeCloseTo(448.28, 2);
  });
  test('alquiler en Madrid de 5.000 €: 1.237,20 € que se quedan en la cuota autonómica', () => {
    expect(responder(madrid, { alquiler: { gasto: 5000 } }).linea('alquiler')?.importe).toBeCloseTo(1237.2, 2);
    expect(suma(madrid, { alquiler: { gasto: 5000 } })).toBeCloseTo(698.55, 2);
  });
  test('el mismo alquiler y 600 € en donativos: de estos solo cabe la parte estatal', () => {
    expect(suma(madrid, { alquiler: { gasto: 5000 }, donativosOng: { gastos: { general: 600 } } })).toBeCloseTo(868.55, 2);
  });
  test('alquiler en Andalucía de 4.500 €: el máximo, 600 €', () => {
    const p: Persona = { marca: ['alquiler'], anio: 2024, vive: 'andalucia', nacimiento: 1995, casillas: { estatal: 3000, autonomica: 3000 } };
    expect(suma(p, { 'andalucia/cantidades-invertidas-alquiler-vivienda-habitual': { caso: 'general', gasto: 4500 } })).toBeCloseTo(600, 2);
  });

  // Casos de docs/casos-renta-web-open.md, anotados el 26-12-2026: el importe de la casilla de cada deducción.
  const individual = (base: number): Declaracion => ({ base, modalidad: 'individual' });
  const alquilerCV = 'comunitat-valenciana/arrendamiento-pago-cesion-uso-vivienda-habitual';
  test.each<[string, string, Anio, Nota, Declaracion, number]>([
    ['1 · Galicia, alquiler de 4.000 € con discapacidad: 20 %', 'galicia/alquiler-vivienda-habitual', 2025, { caso: 'generald', gasto: 4000 }, {}, 600],
    ['2 · C. Valenciana, obras de 3.000 € con base de 28.500 €: baja el máximo', 'comunitat-valenciana/obras-conservacion-mejora-calidad-sostenibilidad___', 2025, { caso: 'general', gasto: 3000 }, individual(28500), 550],
    ['3 · Cantabria 2022, hijo de 1 año con discapacidad', 'cantabria/cuidado-familiares', 2022, { unidades: 1, extra: 1 }, {}, 300],
    ['3 · Cantabria 2022, hijo de 1 año sin discapacidad', 'cantabria/cuidado-familiares', 2022, { unidades: 1 }, {}, 150],
    ['4 · C. Valenciana, alquiler de 9.000 € con base de 28.500 €', alquilerCV, 2025, { caso: 'c0', gasto: 9000 }, individual(28500), 400],
    ['5 · C. Valenciana, el mismo con base de 30.000 €', alquilerCV, 2025, { caso: 'c0', gasto: 9000 }, individual(30000), 0],
    ['6 · C. Valenciana, familia numerosa especial con base de 33.000 €', 'comunitat-valenciana/familia-numerosa-monoparental', 2025, { caso: 'especial' }, individual(33000), 330],
    ['7 · Andalucía, mellizos', 'andalucia/nacimiento-adopcion-acogimiento', 2025, { caso: 'general', unidades: 2, extra: 2 }, {}, 800],
    ['9 · Galicia, obras de 10.000 € y certificado de 200 €', 'galicia/obras-mejora-eficiencia-energetica-edificios-viviendas', 2025, { gasto: 10000, suma: 200 }, {}, 1500],
    ['10 · Cantabria 2025, hijo de 1 año con discapacidad', 'cantabria/cuidado-familiares', 2025, { unidades: 1, extra: 1 }, {}, 200],
    ['10 · Cantabria 2025, hijo de 1 año sin discapacidad', 'cantabria/cuidado-familiares', 2025, { unidades: 1 }, {}, 100],
    ['12 · Canarias, madre con discapacidad y 3.000 € de cuotas', 'canarias/familiares-dependientes-discapacidad', 2025, { unidades: 1, suma: 3000 }, {}, 1100],
    ['13 · Castilla-La Mancha, 10.000 € en una empresa nueva', 'castilla-la-mancha/inversion-adquisicion-acciones-participaciones', 2025, { gasto: 10000 }, {}, 2000],
  ])('%s', (_, regla, anio, nota, d, importe) => {
    apunta(regla, anio);
    expect(calcular({ regla, estado: 'mirar' }, anio, { marca: 'no', entre: 1, ...nota }, d)).toMatchObject({ bruto: importe });
  });
  test.each<[string, string, Nota, Declaracion, number]>([
    ['17 · Castilla y León, mellizos: nacimiento', 'castilla-y-leon/nacimiento-adopcion-hijos', { caso: 'g12' }, {}, 2485],
    ['17 · Castilla y León, mellizos: parto múltiple', 'castilla-y-leon/partos-adopciones-multiples', { caso: 'g12' }, {}, 1242.5],
    ['18 · Castilla y León, primer hijo con discapacidad', 'castilla-y-leon/nacimiento-adopcion-hijos', { caso: 'dh1' }, {}, 2020],
    ['19 · Cataluña, paga 6.000 € de un alquiler entre dos', 'cataluna/alquiler-vivienda-habitual', { caso: 'general', gasto: 6000, entre: 2 }, {}, 500],
    ['19 · Cataluña, paga 3.000 € de un alquiler entre dos', 'cataluna/alquiler-vivienda-habitual', { caso: 'general', gasto: 3000, entre: 2 }, {}, 300],
    ['20 · Illes Balears, primer hijo con base de 60.000 €: la mitad', 'illes-balears/nacimiento', { caso: 'h1' }, { modalidad: 'individual', imponible: 60000 }, 400],
    ['21 · Illes Balears, guardia civil en Menorca', 'illes-balears/ocupacion-plazas-declaradas-dificil-cobertura-balears', { caso: 'baja', gasto: 6000 }, {}, 2000],
    ['22 · La Rioja, mellizos', 'la-rioja/nacimiento-adopcion-hijos', { caso: 'g12' }, {}, 1470],
    ['22 · La Rioja, mellizos que viven con los dos', 'la-rioja/nacimiento-adopcion-hijos', { caso: 'g12', entre: 2 }, {}, 735],
    ['23 · Extremadura, ELA propia y de la madre', 'extremadura/destinada-enfermos-esclerosis-lateral-amiotrofica-familiares', { caso: 'ambos' }, {}, 4000],
    ['23 · Extremadura, solo la de la madre', 'extremadura/destinada-enfermos-esclerosis-lateral-amiotrofica-familiares', { caso: 'familiar' }, {}, 2000],
  ])('%s', (_, regla, nota, d, importe) => {
    apunta(regla, 2025);
    expect(calcular({ regla, estado: 'mirar' }, 2025, { marca: 'no', entre: 1, ...nota }, d)).toMatchObject({ bruto: importe });
  });
  test.each<[string, string, Anio, Nota, Declaracion, number]>([
    ['14 · C. Valenciana, bici eléctrica de 700 € con base de 28.500 €: baja el máximo', 'comunitat-valenciana/adquisicion-vehiculos-nuevos-pertenecientes-categorias-2020', 2025, { caso: 'electrica', gasto: 700, resta: 0 }, individual(28500), 70],
    ['15 · Galicia, alquiler con dos hijos y discapacidad: 40 %', 'galicia/alquiler-vivienda-habitual', 2025, { caso: 'hijosd', gasto: 2500 }, {}, 1000],
    ['16 · Cantabria 2022, madre de 75 años con discapacidad', 'cantabria/cuidado-familiares', 2022, { unidades: 1, extra: 1 }, {}, 300],
    ['25 · Aragón, guardería el año en que cumple 3', 'aragon/gastos-guarderia-hijos-menores-3-anos', 2025, { caso: 'general', hijos: [{ etapa: 'cumple', gastos: { guarderia: 1200 } }] }, {}, 125],
    ['26 · Aragón, tercer hijo con la renta baja tras restar los mínimos', 'aragon/nacimiento-adopcion-tercer-hijo-sucesivos', 2025, { caso: 'baja', unidades: 1 }, {}, 600],
    ['31 · Extremadura, pueblo pequeño: 15 % de la cuota íntegra', 'extremadura/residir-habitualmente-municipios-menos-3000-habitantes', 2025, {}, { integra: 2107 }, 316.05],
    ['31 · Extremadura, mudanza: 50 % de la misma cuota íntegra', 'extremadura/contribuyentes-que-trasladen-residencia-habitual-extremadura', 2025, { caso: 'general' }, { integra: 2107 }, 1053.5],
  ])('%s', (_, regla, anio, nota, d, importe) => {
    apunta(regla, anio);
    expect(calcular({ regla, estado: 'mirar' }, anio, { marca: 'no', entre: 1, ...nota }, d)).toMatchObject({ bruto: importe });
  });
  // De 2022 a 2024. El 35 va aparte, más abajo.
  const de = (vive: string, anio: Anio, marca: string[], nacimiento: number, base: number, hijos: number[] = [], modalidad: 'individual' | 'conjunta' = 'individual'): Persona => ({ marca, anio, vive, nacimiento, hijos: hijos.map((n) => ({ nacimiento: n })), ingresos: { modalidad, base } });
  const gastos = (...xs: Record<string, number>[]) => xs.map((g) => ({ gastos: g }));
  const catalana = 'cataluna/alquiler-vivienda-habitual', gallega = 'galicia/familia-numerosa';
  test.each<[string, Persona, string, Nota, number]>([
    ['33 · Castilla y León 2022, cuatro hijos', de('castilla-y-leon', 2022, ['titulo'], 1980, 36000, [2010, 2012, 2015, 2018]), 'castilla-y-leon/familia-numerosa', { caso: 'general', extra: 1 }, 1320],
    ['34 · Illes Balears 2023, libros entre dos', de('illes-balears', 2023, ['libros'], 1985, 25000, [2014]), 'illes-balears/gastos-adquisicion-libros-texto', { caso: 'general', entre: 2, hijos: gastos({ libros: 600 }) }, 110],
    ['36 · Canarias 2023, estudios con un hijo sin gasto', de('canarias', 2023, ['libros'], 1985, 25000, [2014, 2016]), 'canarias/gastos-estudios-educacion-infantil-primaria-gm', { hijos: gastos({ estudios: 400 }, { estudios: 0 }) }, 120],
    ['37 · Canarias 2023, vivienda de 2011', de('canarias', 2023, ['compraCasa', 'casaAntigua'], 1980, 32000), 'canarias/inversion-vivienda-habitual', { caso: 'alta', gasto: 10000 }, 316.4],
    ['38 · Asturias 2023, guardería entre dos', de('asturias', 2023, ['guarderia'], 1990, 20000, [2022]), 'asturias/gastos-descendientes-centros-cero-tres-anos', { caso: 'general', entre: 2, hijos: [{ etapa: 'menor', gastos: { guarderia: 4000 } }] }, 250],
    ['39 · Aragón 2023, libros en familia numerosa', de('aragon', 2023, ['libros', 'titulo'], 1980, 20000, [2011, 2013, 2015]), 'aragon/adquisicion-libros-texto-material-escolar', { caso: 'ni', hijos: gastos({ libros: 40 }, { libros: 40 }, { libros: 40 }) }, 120],
    ['40 · Cataluña 2023, alquiler en conjunta', de('cataluna', 2023, ['alquiler'], 1995, 30000, [], 'conjunta'), catalana, { caso: 'especial', gasto: 8000 }, 600],
    ['41 · Galicia 2023, pueblo pequeño el año siguiente al nacimiento', de('galicia', 2023, ['nacimiento', 'vivirPueblo'], 1990, 20000, [2022]), 'galicia/nacimiento-adopcion-hijos', { caso: 'h1' }, 360],
    ['42 · Galicia 2023, cinco hijos, especial', de('galicia', 2023, ['titulo'], 1980, 60000, [2009, 2011, 2013, 2015, 2018]), gallega, { caso: 'especial', extra: 3 }, 1150],
    ['42 · Galicia 2023, cinco hijos, general', de('galicia', 2023, ['titulo'], 1980, 60000, [2009, 2011, 2013, 2015, 2018]), gallega, { caso: 'general', extra: 3 }, 1000],
    ['43 · C. Valenciana 2023, hijo que no da derecho a la de nacimiento', de('comunitat-valenciana', 2023, ['vivirPueblo'], 1990, 40000, [2023]), 'comunitat-valenciana/residir-habitualmente-municipio-riesgo-despoblamiento', { caso: 'h1' }, 462],
    ['44 · Andalucía 2024, hijo con discapacidad en conjunta', de('andalucia', 2024, ['discapacidad'], 1980, 24000, [2014], 'conjunta'), 'andalucia/contribuyentes-discapacidad', { unidades: 1 }, 150],
    ['44 · Andalucía 2024, la de asistencia por el mismo hijo', de('andalucia', 2024, ['discapacidad'], 1980, 24000, [2014], 'conjunta'), 'andalucia/asistencia-personas-discapacidad', { unidades: 1, suma: 0 }, 100],
    ['45 · Castilla y León 2024, alquiler con ayudas', de('castilla-y-leon', 2024, ['alquiler'], 1996, 20000), 'castilla-y-leon/alquiler-vivienda-habitual-jovenes', { caso: 'general', gasto: 3600, resta: 3000 }, 459],
    ['46 · Cantabria 2024, alquiler sin límite de renta', de('cantabria', 2024, ['alquiler'], 1995, 50000), 'cantabria/arrendamiento-vivienda-habitual-jovenes-mayores-discapacidad', { caso: 'individual', gasto: 6000 }, 300],
    ['47 · Castilla-La Mancha 2024, guardería al cumplir 3 entre dos', de('castilla-la-mancha', 2024, ['guarderia'], 1990, 20000, [2021]), 'castilla-la-mancha/gastos-guarderia', { entre: 2, hijos: [{ etapa: 'cumple', gastos: { guarderia: 600 } }] }, 125],
    ['48 · Madrid 2024, cambio de ciclo de infantil', de('madrid', 2024, ['colegio'], 1988, 30000, [2021]), 'educacion', { hijos: [{ etapa: 'cambio', gastos: { escolaridad: 7000 } }] }, 1031],
  ])('%s', (_, p, regla, nota, importe) => {
    apunta(regla, p.anio);
    expect(sale(p, regla, { entre: 1, ...nota })).toBe(importe);
  });
  // Muestra al azar de 2022, comparada a ciegas: los importes de la web se guardaron antes de ver los del simulador.
  test.each<[string, Persona, string, Nota, number]>([
    ['49 · andalucia', de('andalucia', 2022, ['ong'], 1980, 30000, []), 'andalucia/donativos-finalidad-ecologica-nueva', { gasto: 1000 }, 100],
    ['50 · aragon', de('aragon', 2022, ['ong'], 1980, 35000, []), 'aragon/donaciones-finalidad-ecologica-investi-desarrollo-tecnico', { gasto: 1000 }, 200],
    ['51 · asturias', de('asturias', 2022, ['titulo'], 1980, 45000, [2008, 2010, 2012, 2015, 2018]), 'asturias/familias-numerosas', { caso: 'especial' }, 2000],
    ['52 · canarias', de('canarias', 2022, ['discapacidad'], 1975, 30000, []), 'canarias/familiares-dependientes-discapacidad', { unidades: 1 }, 600],
    ['53 · cantabria', de('cantabria', 2022, ['guarderia', 'vivirPueblo'], 1990, 25000, [2021]), 'cantabria/gastos-guarderia-contribytes-residencia-zonas-riesgo', { hijos: [{ gastos: { guarderia: 2500 } }] }, 750],
    ['54 · castilla-la-mancha', de('castilla-la-mancha', 2022, ['libros'], 1985, 8500, [2014]), 'castilla-la-mancha/gastos-adquisicion-libros-texto-ensenanza-idiomas', { caso: 'i1', resta: 0, hijos: [{ gastos: { libros: 150 } }] }, 100],
    ['55 · castilla-y-leon', de('castilla-y-leon', 2022, ['nacimiento'], 1985, 30000, [2016, 2019, 2022]), 'castilla-y-leon/nacimiento-adopcion-hijos', { caso: 'r3' }, 3300],
    ['56 · cataluna', de('cataluna', 2022, ['ong'], 1980, 35000, []), 'cataluna/donativos-entidades-que-fomentan-investigacion', { gasto: 500 }, 125],
    ['57 · comunitat-valenciana', { ...de('comunitat-valenciana', 2022, ['ascendientes'], 1970, 28500, []), casillas: { base: 28500, modalidad: 'individual' } }, 'comunitat-valenciana/ascendientes-mayores-75-anos-mayores-discapacidad', { unidades: 1 }, 98.5],
    ['58 · extremadura', de('extremadura', 2022, ['guarderia'], 1985, 22000, [2017]), 'extremadura/cuidado-hijos-menores-hasta-14-inclusive', { gasto: 3000 }, 300],
    ['59 · galicia', de('galicia', 2022, ['obras'], 1975, 35000, []), 'galicia/obras-mejora-eficiencia-energetica-edificios-viviendas', { gasto: 6000, suma: 100 }, 1000],
    ['60 · illes-balears', de('illes-balears', 2022, ['guarderia'], 1988, 30000, [2020]), 'illes-balears/gastos-descendientes-acogidos-menores-seis-conciliacion', { gasto: 1500 }, 600],
    ['61 · la-rioja', de('la-rioja', 2022, ['guarderia', 'vivirPueblo'], 1990, 17000, [2021]), 'la-rioja/gastos-escuelas-infantiles-centros-infantiles-contratado', { hijos: [{ gastos: { guarderia: 1500 } }] }, 450],
    ['62 · murcia', de('murcia', 2022, ['libros'], 1982, 18000, [2012, 2015]), 'murcia/gastos-adquisicion-material-escolar-libros-texto', { unidades: 2, resta: 0 }, 240],
    ['63 · comunitat-valenciana', { ...de('comunitat-valenciana', 2022, ['nacimiento', 'discapacidad'], 1988, 25000, [2018, 2022]), casillas: { base: 25000, modalidad: 'individual' } }, 'comunitat-valenciana/nacimiento-adopcion-hijos-discapacidad', { caso: 'mas' }, 303],
    ['64 · castilla-la-mancha', de('castilla-la-mancha', 2022, ['alquiler', 'titulo'], 1982, 20000, [2010, 2013, 2016]), 'castilla-la-mancha/arrendamiento-vivienda-habitual-familias-numerosas', { gasto: 2400 }, 360],
    ['65 · illes-balears', de('illes-balears', 2022, ['discapacidadPropia'], 1975, 25000, []), 'illes-balears/declarantes-discapacidad-descendientes-condicion', { caso: 'f33', unidades: 1 }, 88],
    ['66 · castilla-y-leon', { ...de('castilla-y-leon', 2022, ['ong'], 1980, 30000, []), casillas: { base: 30000, modalidad: 'individual' } }, 'castilla-y-leon/cantidades-donadas-fomento-investigacion-desarrollo-innov_', { gasto: 800 }, 120],
    ['67 · castilla-y-leon', de('castilla-y-leon', 2022, ['alquiler'], 1995, 20000, []), 'castilla-y-leon/alquiler-vivienda-habitual-jovenes', { caso: 'general', gasto: 2000, resta: 0 }, 400],
    ['68 · cantabria', de('cantabria', 2022, ['obras'], 1970, 35000, []), 'cantabria/obras-mejora', { caso: 'd1', gasto: 12000 }, 1500],
    ['69 · comunitat-valenciana', { ...de('comunitat-valenciana', 2022, ['compraCasa', 'discapacidadPropia'], 1980, 25000, []), casillas: { base: 25000, modalidad: 'individual' } }, 'comunitat-valenciana/adquisicion-vivienda-habitual-personas-discapacidad', { gasto: 5000 }, 250],
    ['70 · illes-balears', de('illes-balears', 2022, ['ong'], 1980, 30000, []), 'illes-balears/donaciones-entidades-tercer-sector', { gasto: 300 }, 41.25],
    ['71 · comunitat-valenciana', de('comunitat-valenciana', 2022, ['obras'], 1975, 40000, []), 'comunitat-valenciana/inversiones-instalaciones-autoconsumo-energia-electrica', { caso: 'habitual', gasto: 6000 }, 2400],
    ['72 · canarias', de('canarias', 2022, ['titulo'], 1980, 35000, [2010, 2013, 2016]), 'canarias/familia-numerosa', { caso: 'general' }, 540],
    ['73 · madrid', de('madrid', 2022, ['colegio'], 1985, 30000, [2012]), 'educacion', { hijos: [{ etapa: 'colegio', gastos: { escolaridad: 3000, uniforme: 200 } }] }, 460],
  ])('muestra de 2022: %s', (_, p, regla, nota, importe) => {
    apunta(regla, p.anio);
    expect(sale(p, regla, { entre: 1, ...nota })).toBe(importe);
  });
  test('los cortes comprobados: vivienda en Canarias desde 33.000 € y alquiler en Castilla y León con 36 años', () => {
    const estado = (p: Persona, regla: string) => responder(p, {}).anios[0]!.resultados.find((r) => r.regla === regla)?.estado;
    const canaria = (base: number) => estado(de('canarias', 2023, ['compraCasa', 'casaAntigua'], 1980, base), 'canarias/inversion-vivienda-habitual');
    expect([32999, 33000, 40000].map(canaria)).toEqual(['mirar', 'no', 'no']);
    const joven = (nacimiento: number) => estado(de('castilla-y-leon', 2024, ['alquiler'], nacimiento, 20000), 'castilla-y-leon/alquiler-vivienda-habitual-jovenes');
    expect([1988, 1989].map(joven)).toEqual(['no', 'mirar']);
  });
  test('35 · Illes Balears 2023, idiomas: solo sube el máximo por los hijos con gasto', () => {
    apunta('illes-balears/gastos-aprendizaje-extraescolar-idiomas-extranjeros', 2023);
    const da = (...idiomas: number[]) => sale(de('illes-balears', 2023, ['idiomas'], 1985, 30000, [2012, 2014]), 'illes-balears/gastos-aprendizaje-extraescolar-idiomas-extranjeros', { entre: 1, hijos: gastos(...idiomas.map((n) => ({ idiomas: n }))) });
    expect(da(1000, 0)).toBe(110);
    expect(da(1000, 100)).toBe(165);
  });
  test('por analogía con los comparados, según la ficha: Cataluña 2022 y Galicia con discapacidad', () => {
    const da = (regla: string, anio: Anio, nota: Nota) => calcular({ regla, estado: 'mirar' }, anio, { marca: 'no', entre: 1, ...nota });
    expect(da(catalana, 2022, { caso: 'especial', gasto: 8000 })).toMatchObject({ bruto: 600 });
    expect(da(gallega, 2025, { caso: 'generald', extra: 1 })).toMatchObject({ bruto: 1000 });
    expect(da(gallega, 2022, { caso: 'general', extra: 1 })).toMatchObject({ bruto: 250 });
  });
  // En estos importa además que la deducción salga con esa renta o esa edad.
  const en2025 = (vive: string, marca: string, nacimiento: number, base: number, hijos: Hijo[] = []): Persona => ({ marca: [marca], anio: 2025, vive, nacimiento, hijos, ingresos: { modalidad: 'individual', base } });
  const vitales = 'asturias/gastos-vitales-que-incurran-contribuyentes-anos';
  test.each<[string, Persona, string, Nota, number]>([
    ['24 · Aragón, guardería con 35.500 € de base imponible y 34.000 € de liquidable', en2025('aragon', 'guarderia', 1990, 35500, [{ nacimiento: 2024 }]), 'aragon/gastos-guarderia-hijos-menores-3-anos', { caso: 'general', hijos: [{ etapa: 'menor', gastos: { guarderia: 1200 } }] }, 180],
    ['27 · Asturias, alquiler el año en que cumple 36', en2025('asturias', 'alquiler', 1989, 25000), 'asturias/arrendamiento-vivienda-habitual', { caso: 'especial', gasto: 6000 }, 1500],
    ['28 · Asturias, gastos vitales el año en que cumple 36', en2025('asturias', 'alquiler', 1989, 25000), vitales, { caso: 'a35', gasto: 1200 }, 1000],
    ['29 · Asturias, gastos vitales el año en que cumple 31', en2025('asturias', 'alquiler', 1994, 25000), vitales, { caso: 'a30', gasto: 2000 }, 1500],
    ['30 · Cataluña, alquiler con 35.000 € de base imponible', en2025('cataluna', 'alquiler', 1995, 35000), 'cataluna/alquiler-vivienda-habitual', { caso: 'general', gasto: 8000 }, 500],
    ['32 · La Rioja, luz con 18.030 € exactos de base liquidable', { ...en2025('la-rioja', 'suministros', 1995, 18030), casillas: { base: 18030 } }, 'la-rioja/suministro-luz-gas-uso-domestico-emancipados', { caso: 'general', gasto: 800 }, 120],
  ])('%s', (_, p, regla, nota, importe) => {
    apunta(regla, p.anio);
    expect(sale(p, regla, { entre: 1, ...nota })).toBe(importe);
  });
  test('11 · Murcia, idiomas con una base de 25.000 € exactos: no hay derecho', () => {
    apunta('murcia/gastos-ensenanza-idiomas', 2025);
    const idiomas = (base: number) => responder({ marca: ['idiomas'], anio: 2025, vive: 'murcia', hijos: [{ nacimiento: 2015 }], ingresos: { modalidad: 'individual', base } }, {})
      .anios[0]!.resultados.find((r) => r.regla === 'murcia/gastos-ensenanza-idiomas')?.estado;
    expect(idiomas(25000)).toBe('no');
    expect(idiomas(24999.99)).toBe('mirar');
  });
  test('la lista de contrastadas está al día', () => {
    const orden = Object.fromEntries(Object.keys(vistas).sort().map((k) => [k, vistas[k]!.sort()]));
    if (process.env.ESCRIBIR) writeFileSync(new URL('contrastadas.json', import.meta.url), `{\n${Object.entries(orden).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n}\n`);
    expect(JSON.parse(readFileSync(new URL('contrastadas.json', import.meta.url), 'utf8'))).toEqual(orden);
  });
});
