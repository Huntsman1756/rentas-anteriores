// Lo que la persona ha comprobado en sus declaraciones y cómo se guarda, si quiere, en su dispositivo.
import { ANIOS, type Anio } from '../data/madrid.ts';
import type { ResultadoAnio } from './motor.ts';

export const MARCAS = { nose: 'No lo sé', si: 'Ya la apliqué', parte: 'La apliqué en parte', no: 'No la apliqué' } as const;
export type Marca = keyof typeof MARCAS;
/** Lo pagado por un hijo, por conceptos de data/calculo.ts. */
export interface GastosHijo { etapa?: string; gastos: Record<string, number>; meses?: number; ayudas?: number }
export interface Anotacion {
  marca: Marca;
  /** Lo que se declaró, si se aplicó entera o en parte. */
  importe?: number;
  /** Lo que se pagó. */
  gasto?: number;
  gastoOtro?: number;
  /** Caso de data/calculo.ts, si la regla tiene varios. */
  caso?: string;
  /** Cuántos hijos, en las que son por cada uno. */
  unidades?: number;
  /** Entre cuántas personas se reparte. Sin contestar, no se sabe. */
  entre?: number;
  /** Meses con derecho, en las que se cuentan por meses. */
  meses?: number;
  /** Lo pagado por conceptos, en las que tienen varios porcentajes. */
  gastos?: Record<string, number>;
  hijos?: GastosHijo[];
  /** Lo que hay que restar de la deducción: ayudas, u otra deducción por lo mismo. */
  resta?: number;
  /** El gasto que se suma aparte, con su propio porcentaje y máximo. */
  suma?: number;
  /** Cuántos dan derecho a la cantidad que se suma aparte, en las que la tienen. */
  extra?: number;
}
export const MAX_UNIDADES = 9;
/** Cuatro hijos, doce meses. Ninguna regla cuenta más. */
const MAX_CUENTA = 48;
export const MAX_ENTRE = 4;
/** Por deducción y año. Lo que no está es «No lo sé». */
export type Anotaciones = Record<string, Anotacion>;

/** Requisitos que la persona dice cumplir, por deducción y año. Se guarda el texto: si la regla cambia, hay que volver a mirarlo. */
export type Cumplidos = Record<string, string[]>;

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
  cumplidos: Cumplidos;
}

const objeto = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const texto = (x: unknown) => (typeof x === 'string' ? x : '');
const hasta = (x: unknown, max: number): x is number => typeof x === 'number' && Number.isInteger(x) && x >= 1 && x <= max;
const deAnios = (x: unknown): Anio[] => (Array.isArray(x) ? ANIOS.filter((a) => x.includes(a)) : []);
const importe = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x >= 0;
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
    cumplidos: mapa(x.cumplidos, (v) => (Array.isArray(v) ? v.filter((t): t is string => typeof t === 'string') : null)),
    anotaciones: mapa(x.anotaciones, (v) => {
      if (!objeto(v) || !Object.hasOwn(MARCAS, texto(v.marca)) || v.marca === 'nose') return null;
      const a: Anotacion = { marca: v.marca as Marca };
      if (a.marca !== 'no' && importe(v.importe)) a.importe = v.importe;
      if (a.marca === 'si') return a;
      if (importe(v.gasto)) a.gasto = v.gasto;
      if (importe(v.gastoOtro)) a.gastoOtro = v.gastoOtro;
      if (texto(v.caso)) a.caso = texto(v.caso);
      if (hasta(v.unidades, MAX_CUENTA)) a.unidades = v.unidades;
      if (hasta(v.entre, MAX_ENTRE)) a.entre = v.entre;
      if (hasta(v.meses, MAX_CUENTA)) a.meses = v.meses;
      if (hasta(v.extra, MAX_UNIDADES)) a.extra = v.extra;
      if (importe(v.resta)) a.resta = v.resta;
      if (importe(v.suma)) a.suma = v.suma;
      if (objeto(v.gastos)) a.gastos = mapa(v.gastos, (g) => (importe(g) ? g : null));
      if (Array.isArray(v.hijos)) a.hijos = v.hijos.filter(objeto).slice(0, MAX_UNIDADES).map((h) => ({
        gastos: mapa(h.gastos, (g) => (importe(g) ? g : null)),
        ...(texto(h.etapa) ? { etapa: texto(h.etapa) } : {}), ...(hasta(h.meses, 12) ? { meses: h.meses } : {}), ...(importe(h.ayudas) ? { ayudas: h.ayudas } : {}),
      }));
      return a;
    }),
  };
}
