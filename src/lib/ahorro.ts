// Cuánto se podría recuperar, solo en las deducciones que son un porcentaje de lo pagado con un único máximo.
import type { Anio } from '../data/madrid.ts';
import { euros, type ResultadoAnio } from './motor.ts';
import { clave, type Anotacion, type Anotaciones } from './seguimiento.ts';

const ALQUILER = 'Alquiler que pagaste ese año, menos las ayudas';
const CUOTAS = 'Cuotas a la Seguridad Social que pagaste por la empleada, menos las ayudas';
const VETERINARIO = 'Gastos veterinarios que pagaste ese año';
const SEGURO = 'Primas del seguro que pagaste ese año';
/**
 * Elegidas a mano tras leer sus requisitos: qué gasto hay que sumar.
 * El porcentaje y el máximo no se repiten aquí: salen del texto de cada año, y si ese texto no es así de simple no se calcula.
 * `grupo`: incompatibles entre sí; en el total solo cuenta la mayor de cada año.
 */
export const CALCULABLES: Record<string, { gasto: string; grupo?: string }> = {
  alquiler: { gasto: ALQUILER },
  intereses: { gasto: 'Intereses de la hipoteca que pagaste ese año' },
  cuidado: { gasto: CUOTAS },
  'andalucia/ayuda-domestica': { gasto: CUOTAS },
  'andalucia/donativos-finalidad-ecologica-nueva': { gasto: 'Lo que donaste ese año' },
  'andalucia/donativos-finalidad-ecologica': { gasto: 'Lo que donaste ese año' },
  'andalucia/gastos-veterinarios-derivados-adquisicion-animales-compania': { gasto: VETERINARIO },
  'canarias/alquiler-vivienda-habitual': { gasto: ALQUILER },
  'canarias/cuotas-satisfechas-seguridad-social-contratacion-hogar': { gasto: CUOTAS },
  'canarias/gastos-primas-seguros-credito-cubrir-impagos': { gasto: SEGURO },
  'cantabria/ayuda-domestica': { gasto: CUOTAS },
  'castilla-la-mancha/arrendamiento-vivienda-habitual-familias-monoparentales': { gasto: ALQUILER, grupo: 'alquiler' },
  'castilla-la-mancha/arrendamiento-vivienda-habitual-familias-numerosas': { gasto: ALQUILER, grupo: 'alquiler' },
  'castilla-la-mancha/arrendamiento-vivienda-habitual-vinculado-dacion-pago': { gasto: ALQUILER, grupo: 'alquiler' },
  'castilla-la-mancha/arrendamiento-vivienda-habitual-personas-discapacidad': { gasto: ALQUILER, grupo: 'alquiler' },
  'castilla-y-leon/cuotas-seguridad-social-empleados-hogar': { gasto: CUOTAS },
  'extremadura/cuidado-hijos-menores-hasta-14-inclusive': { gasto: 'Lo que pagaste ese año por el cuidado de tus hijos' },
  'galicia/contribuyentes-discapacidad-edad-igual-superior-anos': { gasto: 'Lo que pagaste ese año a quien te ayuda' },
  'galicia/inversion-instalaciones-climatizacion-y_o-agua-sanitaria': { gasto: 'Lo que pagaste ese año por la instalación' },
  'galicia/gastos-dirigidos-uso-nuevas-tecnologias-gallegos': { gasto: 'Lo que pagaste ese año por internet' },
  'illes-balears/arrendamiento-vivienda-habitual-favor-determinados-colectivos': { gasto: ALQUILER },
  'illes-balears/arrendamiento-illes-balears-derivado-traslado-laboral': { gasto: ALQUILER },
  'illes-balears/arrendamiento-bienes-inmuebles-illes-balears-vivienda': { gasto: SEGURO },
  'illes-balears/arrendamiento-bienes-inmuebles-primas-seguros': { gasto: SEGURO },
  'la-rioja/destinada-enfermos-ela': { gasto: 'Gastos por la ELA que pagaste ese año' },
  'murcia/conciliacion': { gasto: CUOTAS },
  'murcia/cristales-graduados-lentes-contacto-soluciones-limpieza': { gasto: 'Lo que pagaste ese año en gafas y lentillas' },
  'murcia/gastos-acceso-internet': { gasto: 'Lo que pagaste ese año por internet' },
  'murcia/gastos-asociados-enfermedades-raras': { gasto: 'Gastos por la enfermedad que pagaste ese año' },
  'murcia/gastos-veterinarios': { gasto: VETERINARIO },
};

export interface Formula { gasto: string; pct: number; maximo: number }
const NUMERO = String.raw`\d+(?:\.\d{3})*(?:,\d+)?`;
/** Cualquier cola que no esté aquí («por hijo», «sobre una base de…», otro tramo) deja la deducción sin calcular. */
const SIMPLE = new RegExp(String.raw`^(${NUMERO}) % de[^%€]+, con un (?:máximo|límite) de (${NUMERO})\s€(?: al año| anuales)?(?: por contribuyente(?: al año)?| por declaración| por unidad familiar| por cuidar hijos)?(?:, tanto en (?:tributación )?individual como en conjunta| \(si cotizaste a la vez por varias, solo cuenta una\))?$`);
const numero = (t: string) => Number(t.replace(/\./g, '').replace(',', '.'));

export function formula(regla: string, cuantia: string | null): Formula | null {
  const c = Object.hasOwn(CALCULABLES, regla) ? CALCULABLES[regla]! : null;
  const m = c && cuantia?.match(SIMPLE);
  return m ? { gasto: c.gasto, pct: numero(m[1]!), maximo: numero(m[2]!) } : null;
}

const centimos = (n: number) => Math.round(n * 100) / 100;
/** Lo que falta por aplicar, como mucho. null si no está pendiente o falta algún importe. */
export function posible(f: Formula | null, a: Anotacion | undefined): number | null {
  if (!f || !a || a.gasto === undefined) return null;
  if (a.marca !== 'no' && (a.marca !== 'parte' || a.importe === undefined)) return null;
  return Math.max(0, centimos(Math.min(a.gasto * f.pct / 100, f.maximo) - (a.marca === 'parte' ? a.importe! : 0)));
}

/** «Hasta 720 €: el 30 % de 2.400 €.» */
export function explicar(f: Formula, a: Anotacion): string | null {
  const n = posible(f, a);
  if (n === null) return null;
  const topa = a.gasto! * f.pct / 100 > f.maximo;
  const cuenta = `el ${String(f.pct).replace('.', ',')} % de ${euros(a.gasto!)}${topa ? `, con el máximo de ${euros(f.maximo)}` : ''}${a.marca === 'parte' ? `, menos ${euros(a.importe!)} que ya declaraste` : ''}`;
  return n ? `Hasta ${euros(n)}: ${cuenta}.` : `No queda nada por recuperar: ${cuenta}.`;
}

export interface Ahorro { filas: { anio: Anio; importe: number }[]; importe: number; calculadas: number; pendientes: number }
/** Solo años con el plazo general abierto. */
export function ahorro(anios: ResultadoAnio[], as: Anotaciones): Ahorro {
  const filas: Ahorro['filas'] = [];
  let calculadas = 0, pendientes = 0;
  for (const { anio, abierto, resultados } of anios) {
    if (!abierto) continue;
    const mejores = new Map<string, number>();
    let alguna = false;
    for (const r of resultados) {
      const a = as[clave(r.regla, anio)];
      if (r.estado === 'no' || !a || a.marca === 'si') continue;
      pendientes++;
      const n = posible(formula(r.regla, r.maximo), a);
      if (n === null) continue;
      calculadas++;
      alguna = true;
      const grupo = CALCULABLES[r.regla]!.grupo;
      const k = grupo ? `${r.ambito}:${grupo}` : r.regla;
      mejores.set(k, Math.max(mejores.get(k) ?? 0, n));
    }
    if (alguna) filas.push({ anio, importe: centimos([...mejores.values()].reduce((x, y) => x + y, 0)) });
  }
  return { filas, importe: centimos(filas.reduce((t, f) => t + f.importe, 0)), calculadas, pendientes };
}

export const LIMITES = 'Es una estimación. Será menos si no cumples algún requisito, si hay que repartirla con otra persona o si tu cuota autonómica no da para todo.';
export function fraseAhorro(x: Ahorro): string | null {
  if (!x.calculadas) return null;
  const porAnio = x.filas.length > 1 ? ` (${x.filas.map((f) => `${f.anio}: ${euros(f.importe)}`).join('; ')})` : '';
  return `Ahorro posible: hasta ${euros(x.importe)}${porAnio}. Calculado en ${x.calculadas} de ${x.pendientes} ${x.pendientes === 1 ? 'pendiente' : 'pendientes'} con el plazo abierto.`;
}
