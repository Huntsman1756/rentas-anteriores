// Perfiles inventados, sacados de leer la ficha oficial de su año y no de lo que responde la web: qué tiene que salir, qué no y cuánto.
// No son casos comparados con Renta WEB Open; esos están en evaluacion-oficial.test.ts.
import { expect, test } from 'vitest';
import { COMUNIDADES, cargar } from '../src/data/comunidades.ts';
import { ANIOS, type Anio } from '../src/data/madrid.ts';
import { SITUACIONES } from '../src/data/situaciones.ts';
import { calcular, type Declaracion } from '../src/lib/ahorro.ts';
import { conAutonomicas } from '../src/lib/autonomicas.ts';
import { propias } from '../src/data/situaciones.ts';
import { evaluar, type Hijo, type Ingresos } from '../src/lib/motor.ts';
import { aMarcas, aRespuestas, type Estado } from '../src/lib/respuestas.ts';
import type { Anotacion } from '../src/lib/seguimiento.ts';
import perfiles from './perfiles-fichas.json';

interface Perfil {
  vive: string;
  anio: Anio;
  nacimiento: number;
  hijos: Hijo[];
  marca: string[];
  /** Año en que pasó lo marcado, si no es el de la declaración. */
  desde?: Anio;
  ingresos: Ingresos | null;
  declaracion?: Declaracion;
  salen: string[];
  no: string[];
  /** Regla, lo que se anota y lo que corresponde. */
  cuentas?: [string, Omit<Anotacion, 'marca'>, number][];
  quien: string;
  ficha: string;
}
const datos = await cargar(COMUNIDADES.map(([id]) => id));

test.each((perfiles as unknown as Perfil[]).map((p) => [`${p.vive} ${p.anio}: ${p.quien}`, p] as const))('%s', (_, p) => {
  for (const m of p.marca) if (!m.startsWith('otra:')) expect(SITUACIONES.map((s) => s.id)).toContain(m);
  const e: Estado = {
    madrid: p.vive === 'madrid' ? [...ANIOS] : [], nacimiento: p.nacimiento, elegidas: Object.fromEntries(p.marca.map((m) => [m, [p.desde ?? p.anio]])),
    hijos: p.hijos, dependiente: [], ingresos: p.ingresos ? { [p.anio]: p.ingresos } : {},
  };
  const donde = Object.fromEntries(ANIOS.map((a) => [a, p.vive]));
  const { resultados } = conAutonomicas(evaluar(aRespuestas(e), '2026-12-25'), donde, datos, aMarcas(e, [...SITUACIONES, ...propias(donde, datos)])).find((x) => x.anio === p.anio)!;
  const vivas = resultados.filter((r) => r.estado !== 'no');
  for (const k of p.salen) expect(vivas.map((r) => r.regla), p.ficha).toContain(k);
  for (const k of p.no) expect(vivas.map((r) => r.regla), p.ficha).not.toContain(k);
  for (const [k, nota, esperado] of p.cuentas ?? []) {
    const c = calcular(vivas.find((r) => r.regla === k)!, p.anio, { marca: 'no', ...nota }, p.declaracion);
    expect('bruto' in c ? c.bruto : c.falta, `${k}: ${p.ficha}`).toBe(esperado);
  }
});

test('son al menos cien, de las quince comunidades y los cuatro años', () => {
  const ps = perfiles as unknown as Perfil[];
  expect(ps.length).toBeGreaterThanOrEqual(100);
  expect(new Set(ps.map((p) => p.vive)).size).toBe(15);
  expect(new Set(ps.map((p) => p.anio)).size).toBe(4);
});
