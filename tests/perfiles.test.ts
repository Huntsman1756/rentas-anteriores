// Personas inventadas, de principio a fin: que salga lo que debe, que no salga lo que no, y que el ahorro sea coherente.
// Cada error confirmado en una incidencia se añade aquí, con datos inventados, antes de corregirlo.
import { expect, test } from 'vitest';
import { chocan } from '../src/data/calculo.ts';
import { COMUNIDADES, cargar } from '../src/data/comunidades.ts';
import { ANIOS, type Anio } from '../src/data/madrid.ts';
import { SITUACIONES } from '../src/data/situaciones.ts';
import { revisar, type Declaracion } from '../src/lib/ahorro.ts';
import { conAutonomicas } from '../src/lib/autonomicas.ts';
import { evaluar, type Hijo, type Ingresos } from '../src/lib/motor.ts';
import { aMarcas, aRespuestas, type Estado } from '../src/lib/respuestas.ts';
import { clave, type Anotacion } from '../src/lib/seguimiento.ts';

const datos = await cargar(COMUNIDADES.map(([id]) => id));
const TODOS = [...ANIOS];

interface Perfil {
  vive: string | Record<Anio, string>;
  nacimiento: number | null;
  marca: Record<string, Anio[]>;
  hijos?: Hijo[];
  /** Los mismos ingresos los cuatro años. */
  ingresos?: Ingresos;
  /** Más de esto por año ya sería ruido. */
  maximo: number;
}
function ver(p: Perfil) {
  for (const k of Object.keys(p.marca)) expect(SITUACIONES.map((s) => s.id)).toContain(k);
  const donde = typeof p.vive === 'string' ? Object.fromEntries(ANIOS.map((a) => [a, p.vive as string])) : p.vive;
  const e: Estado = {
    madrid: ANIOS.filter((a) => donde[a] === 'madrid'), nacimiento: p.nacimiento, elegidas: p.marca, hijos: p.hijos ?? [], dependiente: [],
    ingresos: p.ingresos ? Object.fromEntries(ANIOS.map((a) => [a, p.ingresos!])) : {},
  };
  const anios = conAutonomicas(evaluar(aRespuestas(e), '2026-12-25'), donde, datos, aMarcas(e));
  const de = (a: Anio, no = false) => anios.find((x) => x.anio === a)!.resultados.filter((r) => (r.estado === 'no') === no).map((r) => r.regla);
  for (const a of anios) {
    // Nada repetido, nada de otra comunidad y poco ruido.
    expect(new Set(a.resultados.map((r) => r.regla)).size, `${a.anio}`).toBe(a.resultados.length);
    for (const r of a.resultados) if (r.regla.includes('/')) expect(r.regla.split('/')[0]).toBe(donde[a.anio]);
    expect(de(a.anio).length, `${a.anio}: ${de(a.anio).join(', ')}`).toBeLessThanOrEqual(p.maximo);
    // Lo descartado siempre dice por qué.
    for (const r of a.resultados) if (r.estado === 'no') expect(r.motivo).not.toBe('');
  }
  return { anios, salen: (a: Anio) => de(a), descartadas: (a: Anio) => de(a, true) };
}
/** Lo que suma un año, con sus topes. Comprueba que nunca pase de la cuota ni sume dos incompatibles. */
function ahorro(p: Perfil, anio: Anio, notas: Record<string, Omit<Anotacion, 'marca'>>, d: Declaracion) {
  const { anios, salen } = ver(p);
  for (const k of Object.keys(notas)) expect(salen(anio)).toContain(k);
  const r = revisar(anios, Object.fromEntries(Object.entries(notas).map(([k, n]) => [clave(k, anio), { marca: 'no' as const, ...n }])), { [anio]: d });
  const f = r.filas.find((x) => x.anio === anio)!;
  const suma = Math.round((f.calculada + f.condicionada) * 100) / 100;
  expect(suma).toBeLessThanOrEqual(f.teorico);
  return { suma, teorico: f.teorico, lineas: r.lineas };
}

test('28 años, de alquiler en Cataluña con 22.000 €: sale cada año, y su límite no se decide por esa base', () => {
  const p: Perfil = { vive: 'cataluna', nacimiento: 1997, marca: { alquiler: TODOS }, ingresos: { modalidad: 'individual', base: 22000 }, maximo: 2 };
  // Al límite de 20.000 € se le resta el mínimo personal: con 22.000 € puede tener derecho.
  for (const a of ANIOS) expect(ver(p).salen(a)).toContain('cataluna/alquiler-vivienda-habitual');
});

test('familia con dos hijos que pasa de Andalucía a Madrid en 2024: cada año, su comunidad', () => {
  const { salen } = ver({
    vive: { 2022: 'andalucia', 2023: 'andalucia', 2024: 'madrid', 2025: 'madrid' }, nacimiento: 1985,
    marca: { hijosACargo: TODOS, idiomas: TODOS, uniforme: TODOS, colegio: TODOS }, ingresos: { modalidad: 'conjunta', base: 45000 }, maximo: 3,
  });
  expect([salen(2022), salen(2023)]).toEqual([['andalucia/gastos-educativos-nueva'], ['andalucia/gastos-educativos']]);
  expect([salen(2024), salen(2025)]).toEqual([['educacion'], ['educacion']]);
});

test('mayor de 65 en Canarias con gastos médicos: con pocos ingresos salen las dos; con muchos, solo la que sigue teniendo', () => {
  const p = (base: number): Perfil => ({ vive: 'canarias', nacimiento: 1955, marca: { mayor: TODOS, salud: TODOS }, ingresos: { modalidad: 'individual', base }, maximo: 2 });
  for (const a of ANIOS) expect(ver(p(18000)).salen(a)).toEqual(['canarias/contribuyentes-discapacidad-mayores-65-anos', 'canarias/gasto-enfermedad']);
  // Desde 2024, por encima del límite los gastos médicos siguen contando, con un máximo de 150 €.
  expect(ANIOS.map((a) => ver(p(60000)).salen(a))).toEqual([[], [], ['canarias/gasto-enfermedad'], ['canarias/gasto-enfermedad']]);
});

test('pareja en Madrid con casa anterior a 2013, donativos y poca cuota: nunca más de lo que cabe', () => {
  const p: Perfil = { vive: 'madrid', nacimiento: 1975, marca: { casaAntigua: TODOS, ong: TODOS }, ingresos: { modalidad: 'conjunta', base: 30000 }, maximo: 2 };
  const notas = { viviendaAntes2013: { gasto: 9500 }, donativosOng: { gastos: { general: 500 } } };
  const holgada = ahorro(p, 2024, notas, { estatal: 3000, autonomica: 3000, base: 28000 });
  expect(holgada.suma).toBe(9040 * 0.15 + 250 * 0.8 + 250 * 0.4);
  const justa = ahorro(p, 2024, notas, { estatal: 400, autonomica: 150, base: 28000 });
  expect([justa.suma, justa.teorico]).toEqual([550, holgada.teorico]);
});

test('alquiler en Galicia: a los dos lados del límite de 22.000 €', () => {
  const p = (base: number, modalidad: 'individual' | 'conjunta'): Perfil => ({ vive: 'galicia', nacimiento: 1998, marca: { alquiler: [2024] }, ingresos: { modalidad, base }, maximo: 1 });
  for (const m of ['individual', 'conjunta'] as const) {
    expect(ver(p(22000, m)).salen(2024)).toEqual(['galicia/alquiler-vivienda-habitual']);
    expect(ver(p(22000.01, m)).descartadas(2024)).toEqual(['galicia/alquiler-vivienda-habitual']);
  }
});

test('madre en Murcia con un hijo de 2023 en la guardería: nacimiento solo ese año, y maternidad hasta los tres', () => {
  const { salen } = ver({ vive: 'murcia', nacimiento: 1988, marca: { nacimiento: TODOS, guarderia: [2024, 2025] }, hijos: [{ nacimiento: 2023 }], ingresos: { modalidad: 'individual', base: 28000 }, maximo: 3 });
  expect(salen(2022)).toEqual([]);
  expect(salen(2023)).toEqual(['maternidad', 'murcia/nacimiento-adopcion']);
  for (const a of [2024, 2025] as const) expect(salen(a)).toEqual(['maternidad', 'guarderia', 'murcia/gastos-guarderia']);
});

test('Comunitat Valenciana: su límite es sobre la base liquidable, así que la imponible no descarta', () => {
  const p: Perfil = { vive: 'comunitat-valenciana', nacimiento: 1990, marca: { alquiler: TODOS, bici: [2024], deporte: TODOS }, ingresos: { modalidad: 'individual', base: 31000 }, maximo: 4 };
  const { salen, descartadas } = ver(p);
  expect(ANIOS.flatMap(descartadas)).toEqual([]);
  expect(salen(2022).some((r) => r.includes('deporte') || r.includes('saludables'))).toBe(false);
  // El alquiler y la bici se suman; en el alquiler manda el máximo.
  const { suma } = ahorro(p, 2024, {
    'comunitat-valenciana/arrendamiento-pago-cesion-uso-vivienda-habitual': { caso: 'c0', gasto: 9000, entre: 1 },
    'comunitat-valenciana/adquisicion-vehiculos-nuevos-pertenecientes-categorias-2020': { caso: 'urbana', gasto: 400, entre: 1, resta: 0 },
  }, { estatal: 2000, autonomica: 2000, base: 26000 });
  expect(suma).toBe(840);
});

test('viuda de 80 años en Castilla-La Mancha con 14.000 €: la de mayores de 75, y nada más', () => {
  const { salen } = ver({ vive: 'castilla-la-mancha', nacimiento: 1945, marca: { mayor: TODOS, viudedad: [2023] }, ingresos: { modalidad: 'individual', base: 14000 }, maximo: 1 });
  for (const a of ANIOS) expect(salen(a)).toEqual(['castilla-la-mancha/contribuyentes-mayores-75-anos']);
});

test('joven en Asturias con 36.000 €: si no dice cómo declaró, se le avisa en vez de descartar', () => {
  const p = (modalidad: Ingresos['modalidad']): Perfil => ({ vive: 'asturias', nacimiento: 1995, marca: { alquiler: TODOS }, ingresos: { modalidad: modalidad ?? null, base: 36000 }, maximo: 2 });
  expect(ANIOS.flatMap((a) => ver(p('individual')).salen(a))).toEqual([]);
  const r = ver(p(null)).anios[3]!.resultados.find((x) => x.regla === 'asturias/arrendamiento-vivienda-habitual')!;
  expect([r.estado, r.motivo.includes('declaración conjunta')]).toEqual(['mirar', true]);
});

test('familia numerosa en Illes Balears con 60.000 € en conjunta: vale su límite, que es más alto', () => {
  const { salen, descartadas } = ver({ vive: 'illes-balears', nacimiento: 1980, marca: { titulo: TODOS, libros: TODOS, idiomas: TODOS }, ingresos: { modalidad: 'conjunta', base: 60000 }, maximo: 3 });
  // 2022 no tenía límite propio para ellas.
  expect(ANIOS.map((a) => salen(a).includes('illes-balears/gastos-adquisicion-libros-texto'))).toEqual([false, true, true, true]);
  for (const a of ANIOS) expect(descartadas(a)).toContain('illes-balears/gastos-aprendizaje-extraescolar-idiomas-extranjeros');
});

test('de Navarra a Aragón en 2024: los años de Navarra, ni lo estatal', () => {
  const { salen, anios } = ver({ vive: { 2022: 'navarra', 2023: 'navarra', 2024: 'aragon', 2025: 'aragon' }, nacimiento: 1980, marca: { ong: TODOS, libros: TODOS, coche: [2024] }, ingresos: { modalidad: 'individual', base: 20000 }, maximo: 5 });
  expect([salen(2022), salen(2023), !!anios[0]!.aviso]).toEqual([[], [], true]);
  expect(salen(2024)).toEqual(expect.arrayContaining(['cocheElectrico', 'donativosOng', 'aragon/adquisicion-libros-texto-material-escolar']));
});

test('primer trabajo en Extremadura con 11.000 € en 2025: sueldo bajo y alquiler, y solo ese año', () => {
  const p: Perfil = { vive: 'extremadura', nacimiento: 2001, marca: { sueldo: [2025], alquiler: [2025] }, ingresos: { modalidad: 'individual', base: 11000 }, maximo: 2 };
  expect(ANIOS.map((a) => ver(p).salen(a).length)).toEqual([0, 0, 0, 2]);
  // Sin cuota no se recupera nada, por mucho que sumen.
  expect(ahorro(p, 2025, { sueldoBajo: { gasto: 14000 } }, { estatal: 0, autonomica: 0 }).suma).toBe(0);
});

test('Castilla-La Mancha, hijo con discapacidad y familia numerosa: dos incompatibles nunca se suman', () => {
  const p: Perfil = { vive: 'castilla-la-mancha', nacimiento: 1982, marca: { titulo: [2024], alquiler: [2024], discapacidadPropia: [2024] }, ingresos: { modalidad: 'conjunta', base: 24000 }, maximo: 8 };
  const { salen } = ver(p);
  const [a, b] = ['castilla-la-mancha/arrendamiento-vivienda-habitual-familias-numerosas', 'castilla-la-mancha/arrendamiento-vivienda-habitual-personas-discapacidad'] as const;
  expect(salen(2024)).toEqual(expect.arrayContaining([a, b]));
  expect(chocan(a, b, 2024)).toBe(true);
  const nota = { gasto: 6000, entre: 1 };
  const cuota = { estatal: 3000, autonomica: 3000 };
  const una = ahorro(p, 2024, { [a]: nota }, cuota).suma;
  expect(una).toBeGreaterThan(0);
  expect(ahorro(p, 2024, { [a]: nota, [b]: nota }, cuota).suma).toBe(una);
});
