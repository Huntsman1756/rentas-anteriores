import { describe, expect, test } from 'vitest';
import { COMUNIDADES, cargar, contenido, tributa, type DeduccionAutonomica, type Residencia, type Territorio } from '../src/data/comunidades.ts';
import { ANIOS, type Anio } from '../src/data/madrid.ts';
import { SITUACIONES, aniosUtiles, propias } from '../src/data/situaciones.ts';
import { conAutonomicas, type Marcas } from '../src/lib/autonomicas.ts';
import type { ResultadoAnio } from '../src/lib/motor.ts';

const OTRAS = COMUNIDADES.map(([id]) => id).filter((id) => tributa(id) && !['madrid', 'ceuta-melilla'].includes(id));
const datos = await cargar(OTRAS);
const siempre = (id: string): Residencia => Object.fromEntries(ANIOS.map((a) => [a, id]));
const vacios = (): ResultadoAnio[] => ANIOS.map((anio) => ({ anio, caduca: `${anio + 5}-06-30`, abierto: true, resultados: [] }));
const nada: Marcas = { anios: {}, hijos: [], nacimiento: null };
const cada = (f: (t: Territorio, d: DeduccionAutonomica, a: Anio) => void) => {
  for (const t of Object.values(datos)) for (const d of t.deducciones) for (const a of Object.keys(d.anios)) f(t, d, Number(a) as Anio);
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
      expect(g.url, donde).toContain(`irpf-${a}`);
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
  test('la edad solo descarta si es la de quien declara', () => {
    const rioja = (nacimiento: number | null) => mirar(siempre('la-rioja'), { anios: { internet: [2025] }, nacimiento })[3]!.resultados[0]!;
    expect([rioja(1970).estado, rioja(2000).estado]).toEqual(['no', 'mirar']);
    expect(rioja(null).faltaEdad).toBe(true);
    // Los tres años de la guardería son los del hijo.
    expect(mirar(siempre('cantabria'), { anios: { guarderia: [2025] }, nacimiento: 1980 })[3]!.resultados.some((x) => x.estado === 'mirar')).toBe(true);
  });
});
