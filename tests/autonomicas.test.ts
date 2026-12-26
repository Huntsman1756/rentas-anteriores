import { describe, expect, test } from 'vitest';
import { COMUNIDADES, cargar, contenido, idOtra, tributa, type DeduccionAutonomica, type Residencia, type Territorio } from '../src/data/comunidades.ts';
import { ANIOS, type Anio } from '../src/data/madrid.ts';
import { SITUACIONES, aniosUtiles, propias } from '../src/data/situaciones.ts';
import { conAutonomicas, type Marcas } from '../src/lib/autonomicas.ts';
import { resumen } from '../src/lib/informe.ts';
import type { ResultadoAnio } from '../src/lib/motor.ts';

const OTRAS = COMUNIDADES.map(([id]) => id).filter((id) => tributa(id) && !['madrid', 'ceuta-melilla'].includes(id));
const datos = await cargar(OTRAS);
const siempre = (id: string): Residencia => Object.fromEntries(ANIOS.map((a) => [a, id]));
const vacios = (): ResultadoAnio[] => ANIOS.map((anio) => ({ anio, caduca: `${anio + 5}-06-30`, abierto: true, resultados: [] }));
const nada: Marcas = { anios: {}, hijos: [], nacimiento: null };
const cada = (f: (t: Territorio, d: DeduccionAutonomica, a: Anio) => void) => {
  for (const t of Object.values(datos)) for (const d of t.deducciones) for (const a of Object.keys(d.anios)) f(t, d, Number(a) as Anio);
};

describe('varios hechos para la misma deducción', () => {
  const t: Territorio = { id: 'andalucia', nombre: 'X', deducciones: [{ id: 'd', nombre: 'D', situaciones: ['mudanza', 'compraPueblo'], anios: { 2024: { url: 'u', cuantia: '1 €', requisitos: [], menorDe: 36, sigue: 2 } } }] };
  const ver = (anios: Marcas['anios'], nacimiento: number) => conAutonomicas(vacios(), siempre('andalucia'), { andalucia: t }, { anios, hijos: [], nacimiento })[2]!.resultados[0]!;
  test('si por uno de ellos cumplía la edad, no se descarta', () => {
    // Con 35 años en 2022 y 37 en 2024.
    expect(ver({ mudanza: [2022, 2024] }, 1987).estado).toBe('mirar');
    expect(ver({ mudanza: [2024], compraPueblo: [2022] }, 1987).estado).toBe('mirar');
    expect(ver({ mudanza: [2024] }, 1987).estado).toBe('no');
  });
});

/** La propia ficha dice que vale para años anteriores: «ejercicios 2023 y sucesivos», con la casilla en la que se pide. */
const FICHA_DE_OTRO_ANIO: Record<string, Anio> = {
  'galicia/ayudas-recibidas-personas-afectadas-talidomida-1985 2023': 2025,
  'galicia/ayudas-recibidas-personas-afectadas-talidomida-1985 2024': 2025,
};

describe('datos de las comunidades', () => {
  test.each([2022, 2023] as const)('reparto familiar en Castilla y León en %i', (anio) => {
    const resumen = (id: string) => {
      const d = datos['castilla-y-leon'].deducciones.find((d) => d.id === id)!;
      return contenido(d, anio).requisitos.join(' ');
    };
    for (const id of ['gastos-adopcion', 'familia-numerosa', 'nacimiento-adopcion-hijos', 'partos-adopciones-multiples']) {
      expect(resumen(id)).toContain('a partes iguales');
      expect(resumen(id)).toContain('la mitad');
      expect(resumen(id)).toContain(anio === 2022 ? 'límite de renta' : 'solo tú tienes derecho');
    }
    // Lo no aplicado por falta de cuota solo se arrastra si se generó hasta 2022.
    expect(/tres declaraciones siguientes/.test(resumen('familia-numerosa'))).toBe(anio === 2022);
    for (const id of ['familia-numerosa', 'nacimiento-adopcion-hijos', 'partos-adopciones-multiples']) expect(resumen(id)).toContain('no residió en Castilla y León');
    expect(resumen('cuidado-hijos-menores')).toContain('gastos a partes iguales');
    expect(resumen('cuotas-seguridad-social-empleados-hogar')).toMatch(/empleador.*gananciales/);
  });

  test('están las catorce', () => expect(Object.keys(datos).sort()).toEqual([...OTRAS].sort()));
  test('cada año tiene su ficha oficial y contenido, o dice que falta', () => {
    cada((t, d, a) => {
      const g = d.anios[a]!;
      const donde = `${t.id}/${d.id} ${a}`;
      expect(g.url, donde).toMatch(/^https:\/\/sede\.agenciatributaria\.gob\.es\//);
      expect(g.url, donde).toContain(`irpf-${FICHA_DE_OTRO_ANIO[donde] ?? a}`);
      const c = contenido(d, a);
      if (g.sinConfirmar) expect(c.requisitos, donde).toEqual([]);
      else { expect(c.cuantia, donde).toBeTruthy(); expect(c.requisitos.length, donde).toBeGreaterThan(0); }
    });
  });
  test('ninguna cifra negativa: el guion de una lista no es un signo menos', () => {
    cada((t, d, a) => {
      const c = contenido(d, a);
      expect([c.cuantia ?? '', ...c.requisitos].join('\n'), `${t.id}/${d.id} ${a}`).not.toMatch(/(^|\s)-\d/);
    });
  });
  test('toda deducción se puede alcanzar con alguna pregunta', () => {
    for (const t of Object.values(datos)) {
      const donde = siempre(t.id);
      const claves = new Set([...SITUACIONES, ...propias(donde, datos)].filter((s) => aniosUtiles(s, donde, datos).length).map((s) => s.autonomica));
      for (const d of t.deducciones) for (const k of d.situaciones.flatMap((s) => s.split('&'))) expect(claves.has(k === 'otra' ? `otra:${d.otra}` : k), `${t.id}/${d.id}: ${k}`).toBe(true);
    }
  });
});

describe('límites de ingresos', () => {
  const con = (t: Territorio, d: DeduccionAutonomica, a: Anio, modalidad: 'individual' | 'conjunta' | null, base: number) => {
    // Marca todo lo que la activa: lo único que puede descartarla es la base.
    const claves = d.situaciones.flatMap((s) => s.split('&')).map((k) => (k === 'otra' ? idOtra(d.otra!) : k));
    const m: Marcas = { anios: Object.fromEntries(claves.map((k) => [k, [a]])), hijos: [{ nacimiento: a }], nacimiento: null, ingresos: { [a]: { modalidad, base } } };
    return conAutonomicas(vacios(), siempre(t.id), datos, m).find((x) => x.anio === a)!.resultados.find((r) => r.regla === `${t.id}/${d.id}`)!;
  };
  const numero = (n: number) => n.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.').replace(/,00$/, '');

  test('justo en el límite sale; un céntimo por encima, no. En las dos modalidades', () => {
    let vistos = 0;
    cada((t, d, a) => {
      const { limite, limiteExcluido } = contenido(d, a);
      if (!limite) return;
      vistos++;
      // «Inferior a» la cifra: el último céntimo con derecho es el anterior.
      const menos = limiteExcluido ? 0.01 : 0;
      const individual = Math.round((limite[0] - menos) * 100) / 100;
      const conjunta = limite[1] === null ? null : Math.round((limite[1] - menos) * 100) / 100;
      expect([con(t, d, a, 'individual', individual).estado, con(t, d, a, 'individual', individual + 0.01).estado], `${t.id}/${d.id} ${a}`).toEqual(['mirar', 'no']);
      if (conjunta === null) expect(con(t, d, a, 'conjunta', 1e6).estado).toBe('mirar');
      else expect([con(t, d, a, 'conjunta', conjunta).estado, con(t, d, a, 'conjunta', conjunta + 0.01).estado], `${t.id}/${d.id} ${a}`).toEqual(['mirar', 'no']);
      // Sin saber cómo declaró, solo descarta lo que no cabe de ninguna forma.
      expect(con(t, d, a, null, individual + 0.01).estado).toBe(conjunta === individual ? 'no' : 'mirar');
    });
    expect(vistos).toBeGreaterThan(250);
  });
  test('la cifra está entre los requisitos de ese año, y es la más alta', () => cada((t, d, a) => {
    const { limite, requisitos } = contenido(d, a);
    if (!limite) return;
    const [individual, conjunta] = limite;
    const suyo = requisitos.filter((r) => r.includes(numero(individual)) && (conjunta === null || r.includes(numero(conjunta))));
    expect(suyo.length, `${t.id}/${d.id} ${a}`).toBeGreaterThan(0);
    const cifras = [...suyo[0]!.matchAll(/\d{1,3}(?:\.\d{3})+/g)].map((x) => Number(x[0].replaceAll('.', '')));
    expect(Math.max(...cifras), `${t.id}/${d.id} ${a}`).toBe(Math.floor(conjunta ?? individual));
  }));
  test('no hay límite si depende de otra casilla o tiene excepciones', () => cada((t, d, a) => {
    const { limite, requisitos } = contenido(d, a);
    if (!limite) return;
    const suyo = requisitos.filter((r) => r.includes(numero(limite[0])));
    for (const r of suyo) expect(r, `${t.id}/${d.id} ${a}`).not.toMatch(/liquidable|menos el mínimo|restado el mínimo|^Para /);
    // Un tope del año del hecho no vale para los siguientes.
    if (suyo.some((r) => /año del traslado/.test(r))) expect(contenido(d, a).limiteAlHecho, `${t.id}/${d.id} ${a}`).toBe(true);
    for (const r of requisitos) expect(r, `${t.id}/${d.id} ${a}`).not.toMatch(/no hay límite/);
  }));
});

describe('qué se enseña', () => {
  const mirar = (donde: Residencia, m: Partial<Marcas>) => conAutonomicas(vacios(), donde, datos, { ...nada, ...m });
  const cuales = (r: ResultadoAnio[], estado = 'mirar') => r.map((a) => a.resultados.filter((x) => x.estado === estado).length);

  test('sin marcar nada, nada', () => expect(cuales(mirar(siempre('galicia'), {}))).toEqual([0, 0, 0, 0]));
  test('solo la comunidad en la que se vivía cada año', () => {
    const r = mirar({ 2022: 'galicia', 2023: 'galicia', 2024: 'cataluna', 2025: 'madrid' }, { anios: { alquiler: [...ANIOS] } });
    expect(r.map((a) => [...new Set(a.resultados.map((x) => x.ambito))])).toEqual([['galicia'], ['galicia'], ['cataluna'], []]);
  });
  test('en País Vasco y Navarra no se mira nada, tampoco lo estatal, y se explica', () => {
    const [primero, segundo] = mirar({ ...siempre('galicia'), 2022: 'navarra', 2023: 'fuera' }, {});
    expect(primero!.aviso).toContain('su propio IRPF');
    expect(segundo!.aviso).toContain('fuera de España');
  });
  test('el informe identifica los ejercicios sin revisar aunque no haya coincidencias', () => {
    const texto = resumen(mirar({ ...siempre('galicia'), 2022: 'fuera', 2023: 'navarra' }, {}));
    expect(texto).toContain('RENTA 2022 · Sin revisar. Has indicado residencia fiscal fuera de España');
    expect(texto).toContain('RENTA 2023 · Sin revisar. Navarra');
    expect(texto).not.toContain('RENTA 2024 · Sin revisar');
  });
  test('Galicia: el nacimiento cuenta ese año y los dos siguientes', () => {
    const r = mirar(siempre('galicia'), { hijos: [{ nacimiento: 2022 }] });
    const de = r.map((a) => a.resultados.find((x) => x.regla === 'galicia/nacimiento-adopcion-hijos'));
    expect(de.map(Boolean)).toEqual([true, true, true, false]);
    expect(de[1]!.porque).toContain('2022');
  });
  test('Cantabria: la ampliación a tres años solo existe desde 2024', () => {
    const r = mirar(siempre('cantabria'), { hijos: [{ nacimiento: 2022 }] });
    expect(r.map((a) => a.resultados.some((x) => x.regla === 'cantabria/nacimiento-adopcion-hijos'))).toEqual([true, false, true, false]);
  });
  test('las de pueblos se descartan, con su motivo, si no se vivía en uno', () => {
    const sin = mirar(siempre('cantabria'), { anios: { guarderia: [2025] } })[3]!.resultados;
    expect(sin.some((x) => x.estado === 'no' && x.motivo.includes('pueblos pequeños'))).toBe(true);
    const con = mirar(siempre('cantabria'), { anios: { guarderia: [2025], vivirPueblo: [2025] } })[3]!.resultados;
    expect(con.filter((x) => x.estado === 'mirar').length).toBeGreaterThan(sin.filter((x) => x.estado === 'mirar').length);
  });
  test.each([2024, 2025] as const)('Asturias, gastos vitales en %i según edad al hacer el gasto', (anio) => {
    const gastos = (edad: number) => mirar(siempre('asturias'), {
      nacimiento: anio - edad, anios: { alquiler: [anio] },
    }).find((a) => a.anio === anio)!.resultados.find((r) => r.regla === 'asturias/gastos-vitales-que-incurran-contribuyentes-anos')!;
    expect(gastos(35).estado).toBe('mirar');
    expect(gastos(36)).toMatchObject({ estado: 'mirar', motivo: expect.stringContaining('antes de tu cumpleaños') });
    expect(gastos(37).estado).toBe('no');
  });
  test('la edad solo descarta si es la de quien declara', () => {
    const rioja = (nacimiento: number | null) => mirar(siempre('la-rioja'), { anios: { internet: [2025] }, nacimiento })[3]!.resultados[0]!;
    expect([rioja(1970).estado, rioja(2000).estado]).toEqual(['no', 'mirar']);
    expect(rioja(null).faltaEdad).toBe(true);
    // Los tres años de la guardería son los del hijo.
    expect(mirar(siempre('cantabria'), { anios: { guarderia: [2025] }, nacimiento: 1980 })[3]!.resultados.some((x) => x.estado === 'mirar')).toBe(true);
  });
});

describe('edades y años que no valen para todo', () => {
  const uno = (c: Parameters<typeof siempre>[0], regla: string, anio: Anio, m: Partial<Marcas>) => conAutonomicas(vacios(), siempre(c), datos, { ...nada, ...m }).find((a) => a.anio === anio)!.resultados.find((r) => r.regla === `${c}/${regla}`);
  const ingresos = (modalidad: 'individual' | 'conjunta', base: number) => Object.fromEntries(ANIOS.map((a) => [a, { modalidad, base }]));

  test('en conjunta la edad de quien responde no descarta: puede cumplirla el cónyuge', () => {
    const k = 'arrendamiento-vivienda-habitual-menores-36-anos';
    const con = (modalidad: 'individual' | 'conjunta', nacimiento: number) => uno('la-rioja', k, 2025, { nacimiento, anios: { alquiler: [2025] }, ingresos: ingresos(modalidad, 10000) })!;
    expect([con('individual', 1990).estado, con('individual', 1989).estado]).toEqual(['mirar', 'no']);
    expect(con('conjunta', 1989).motivo).toContain('cónyuge');
    expect(con('conjunta', 1989).estado).not.toBe('no');
  });
  test('Canarias, mudanza de isla: el segundo año se mira la renta del año del traslado', () => {
    const k = 'trasladar-residencia-habitual-otra-isla-ae';
    const con = (r2024: number, r2025: number) => uno('canarias', k, 2025, { anios: { mudanzaTrabajo: [2024] }, ingresos: { 2024: { modalidad: 'individual', base: r2024 }, 2025: { modalidad: 'individual', base: r2025 } } })?.estado;
    expect([con(45500, 90000), con(45500.01, 10000)]).toEqual(['mirar', 'no']);
  });
  test('la prórroga del nacimiento no alcanza al acogimiento', () => {
    const k = 'nacimiento-adopcion-acogimiento-familiar';
    expect(uno('comunitat-valenciana', k, 2024, { hijos: [{ nacimiento: 2022 }] })?.estado).toBe('mirar');
    expect(uno('comunitat-valenciana', k, 2024, { anios: { acogerMenores: [2022] } })).toBeUndefined();
    expect(uno('comunitat-valenciana', k, 2024, { anios: { acogerMenores: [2024] } })?.estado).toBe('mirar');
  });
});
