// Lo que la persona ha comprobado en sus declaraciones y cómo se guarda, si quiere, en su dispositivo.
import { ANIOS, type Anio } from '../data/madrid.ts';
import type { ResultadoAnio } from './motor.ts';

export const MARCAS = { nose: 'No lo sé', si: 'Ya la apliqué', parte: 'La apliqué en parte', no: 'No la apliqué' } as const;
export type Marca = keyof typeof MARCAS;
export interface Anotacion {
  marca: Marca;
  /** Lo que se declaró, si se aplicó entera o en parte. */
  importe?: number;
  /** Lo que se pagó. */
  gasto?: number;
  /** Caso de data/calculo.ts, si la regla tiene varios. */
  caso?: string;
  /** Cuántos hijos, en las que son por cada uno. */
  unidades?: number;
  /** Entre cuántas personas se reparte. Sin contestar, no se sabe. */
  entre?: number;
}
export const MAX_UNIDADES = 9;
export const MAX_ENTRE = 4;
/** Por deducción y año. Lo que no está es «No lo sé». */
export type Anotaciones = Record<string, Anotacion>;

export const clave = (regla: string, anio: Anio) => `${regla}|${anio}`;
export const marcaDe = (as: Anotaciones, regla: string, anio: Anio): Marca => as[clave(regla, anio)]?.marca ?? 'nose';

export interface Cuenta { detectadas: number; aplicadas: number; pendientes: number; sinComprobar: number }
/** Una fila por año con algo detectado. Detectadas = aplicadas + pendientes + sin comprobar. */
export function contar(anios: ResultadoAnio[], as: Anotaciones): { filas: (Cuenta & { anio: Anio })[]; total: Cuenta } {
  const filas = anios.map(({ anio, resultados }) => {
    const ms = resultados.filter((r) => r.estado !== 'no').map((r) => marcaDe(as, r.regla, anio));
    const n = (...xs: Marca[]) => ms.filter((m) => xs.includes(m)).length;
    return { anio, detectadas: ms.length, aplicadas: n('si'), pendientes: n('no', 'parte'), sinComprobar: n('nose') };
  }).filter((f) => f.detectadas);
  const suma = (k: keyof Cuenta) => filas.reduce((t, f) => t + f[k], 0);
  return { filas, total: { detectadas: suma('detectadas'), aplicadas: suma('aplicadas'), pendientes: suma('pendientes'), sinComprobar: suma('sinComprobar') } };
}

export interface Guardado {
  version: 1;
  /** AAAA-MM-DD */
  fecha: string;
  comunidad: string;
  mudado: boolean;
  porAnio: Record<string, string>;
  nacimiento: string;
  situaciones: Record<string, Anio[]>;
  dependiente: Anio[];
  hijos: { nacido: string; adoptado: string }[];
  /** Los campos de ingresos, tal como se escribieron. */
  ingresos: Record<string, string>;
  anotaciones: Anotaciones;
}

const objeto = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const texto = (x: unknown) => (typeof x === 'string' ? x : '');
const hasta = (x: unknown, max: number): x is number => typeof x === 'number' && Number.isInteger(x) && x >= 1 && x <= max;
const deAnios = (x: unknown): Anio[] => (Array.isArray(x) ? ANIOS.filter((a) => x.includes(a)) : []);
function mapa<T>(x: unknown, f: (v: unknown) => T | null): Record<string, T> {
  const r: Record<string, T> = {};
  for (const [k, v] of Object.entries(objeto(x) ? x : {})) { const y = f(v); if (y !== null) r[k] = y; }
  return r;
}

/** Lee lo guardado sin fiarse de ello: puede ser de otra versión o estar a medias. */
export function leerGuardado(crudo: string | null): Guardado | null {
  let x: unknown;
  try { x = JSON.parse(crudo ?? ''); } catch { return null; }
  if (!objeto(x) || x.version !== 1 || !/^\d{4}-\d\d-\d\d$/.test(texto(x.fecha))) return null;
  return {
    version: 1,
    fecha: texto(x.fecha),
    comunidad: texto(x.comunidad),
    mudado: x.mudado === true,
    porAnio: mapa(x.porAnio, (v) => texto(v) || null),
    nacimiento: texto(x.nacimiento),
    situaciones: mapa(x.situaciones, deAnios),
    dependiente: deAnios(x.dependiente),
    hijos: (Array.isArray(x.hijos) ? x.hijos : []).filter(objeto).map((h) => ({ nacido: texto(h.nacido), adoptado: texto(h.adoptado) })),
    ingresos: mapa(x.ingresos, (v) => texto(v) || null),
    anotaciones: mapa(x.anotaciones, (v) => {
      if (!objeto(v) || !Object.hasOwn(MARCAS, texto(v.marca)) || v.marca === 'nose') return null;
      const a: Anotacion = { marca: v.marca as Marca };
      if (a.marca !== 'no' && typeof v.importe === 'number' && v.importe >= 0) a.importe = v.importe;
      if (a.marca === 'si') return a;
      if (typeof v.gasto === 'number' && v.gasto >= 0) a.gasto = v.gasto;
      if (texto(v.caso)) a.caso = texto(v.caso);
      if (hasta(v.unidades, MAX_UNIDADES)) a.unidades = v.unidades;
      if (hasta(v.entre, MAX_ENTRE)) a.entre = v.entre;
      return a;
    }),
  };
}
