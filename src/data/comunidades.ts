// Las otras catorce comunidades de régimen común. Aquí no se evalúan requisitos: se señala la deducción
// que encaja con lo marcado y se enumera lo que pide la ficha de cada año.
import type { Anio } from './madrid.ts';

export interface AnioAutonomico {
  url: string;
  cuantia?: string;
  requisitos?: string[];
  /** Mismo contenido que la ficha de ese otro año. */
  como?: Anio;
  /** Años siguientes al hecho en los que también se aplica. */
  sigue?: number;
  /** Situaciones a las que alcanza `sigue`. Si falta, a todas. */
  siguen?: string[];
  /** Solo si la edad es la de quien declara y no hay alternativa. */
  menorDe?: number;
  /** El año de nacimiento no basta para decidir en el año del cumpleaños límite. */
  edadAlGasto?: boolean;
  /** Tope de 0435 + 0460 en individual y en conjunta, el más alto si hay varios. Solo si la ficha lo dice sin excepciones; `null` si no aclara cómo se mira en conjunta. */
  limite?: [number, number | null];
  /** La ficha dice «inferior a»: con la cifra exacta ya no hay derecho. */
  limiteExcluido?: true;
  /** Hay que tener al menos esta edad. */
  desdeEdad?: number;
  /** El tope es el del año del hecho, no el de los siguientes. */
  limiteAlHecho?: true;
  /** La ficha existe, pero aún no se ha confirmado qué cambia ese año. */
  sinConfirmar?: boolean;
}
export interface DeduccionAutonomica {
  id: string;
  nombre: string;
  /** Basta con una; «a&b» exige las dos. */
  situaciones: string[];
  /** Pregunta propia, si ninguna de las comunes sirve. */
  otra?: string;
  anios: Partial<Record<Anio, AnioAutonomico>>;
}
export interface Territorio { id: string; nombre: string; deducciones: DeduccionAutonomica[] }
export type Territorios = Record<string, Territorio>;
/** Dónde se vivía cada año. */
export type Residencia = Partial<Record<Anio, string>>;

export const COMUNIDADES = [
  ['andalucia', 'Andalucía'], ['aragon', 'Aragón'], ['asturias', 'Asturias'], ['canarias', 'Canarias'], ['cantabria', 'Cantabria'],
  ['castilla-la-mancha', 'Castilla-La Mancha'], ['castilla-y-leon', 'Castilla y León'], ['cataluna', 'Cataluña'], ['ceuta-melilla', 'Ceuta o Melilla'],
  ['madrid', 'Comunidad de Madrid'], ['comunitat-valenciana', 'Comunitat Valenciana'], ['extremadura', 'Extremadura'], ['galicia', 'Galicia'],
  ['illes-balears', 'Illes Balears'], ['la-rioja', 'La Rioja'], ['murcia', 'Región de Murcia'], ['navarra', 'Navarra'], ['pais-vasco', 'País Vasco'],
  ['fuera', 'Residencia fiscal fuera de España'],
] as const;
export const nombreComunidad = (id: string) => COMUNIDADES.find(([c]) => c === id)?.[1] ?? id;
/** Ámbitos que cubre el cuestionario de IRPF de régimen común. */
export const tributa = (id: string) => !['navarra', 'pais-vasco', 'fuera'].includes(id);

const archivos = import.meta.glob<Territorio>('./comunidades/*.json', { import: 'default' });
/** Descarga solo las comunidades elegidas. Las que no tienen archivo no necesitan ninguno. */
export async function cargar(ids: string[]): Promise<Territorios> {
  const pares = await Promise.all([...new Set(ids)].map(async (id) => [id, await archivos[`./comunidades/${id}.json`]?.()] as const));
  return Object.fromEntries(pares.filter((p): p is [string, Territorio] => !!p[1]));
}

export const idOtra = (texto: string) => `otra:${texto}`;
/** Situaciones que activan algo en esa comunidad y ese año. */
export function claves(t: Territorio | undefined, anio: Anio): Set<string> {
  const de = (d: DeduccionAutonomica) => d.situaciones.flatMap((s) => s.split('&')).map((s) => (s === 'otra' ? idOtra(d.otra!) : s));
  return new Set(t?.deducciones.filter((d) => d.anios[anio]).flatMap(de));
}
/** Contenido de un año, siguiendo la referencia a otro si son iguales. */
export function contenido(d: DeduccionAutonomica, anio: Anio) {
  const g = d.anios[anio]!;
  const c = g.como ? d.anios[g.como]! : g;
  return { cuantia: c.cuantia ?? null, requisitos: c.requisitos ?? [], menorDe: c.menorDe ?? null, edadAlGasto: c.edadAlGasto ?? false, limite: c.limite ?? null, limiteExcluido: c.limiteExcluido ?? false, desdeEdad: c.desdeEdad ?? null, limiteAlHecho: c.limiteAlHecho ?? false };
}
