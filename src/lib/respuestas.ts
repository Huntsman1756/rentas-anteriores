import { ANIOS, type Anio } from '../data/madrid.ts';
import { SITUACIONES } from '../data/situaciones.ts';
import type { DatosAnio, Hijo, Ingresos, Respuestas } from './motor.ts';

/** Lo que la persona ha marcado, sin nada de la interfaz. */
export interface Estado {
  madrid: Anio[];
  nacimiento: number | null;
  /** Situaciones elegidas y los años de cada una. */
  elegidas: Record<string, Anio[]>;
  hijos: Hijo[];
  /** Solo se pregunta con empleada de hogar. */
  dependiente: Anio[];
  ingresos: Partial<Record<Anio, Ingresos>>;
}

export function aRespuestas(e: Estado): Respuestas {
  const elegidas = SITUACIONES.filter((s) => e.elegidas[s.id]);
  // Sin una situación de hijos elegida, los años que quedaran escritos no cuentan.
  const anios: Respuestas['anios'] = {};
  for (const anio of ANIOS) {
    const d: DatosAnio = { madrid: e.madrid.includes(anio), gastos: [], sucesos: [], ingresos: e.ingresos[anio] ?? {} };
    for (const s of elegidas) {
      if (!e.elegidas[s.id]!.includes(anio)) continue;
      if ('campo' in s.efecto) d[s.efecto.campo] = true;
      else if ('gasto' in s.efecto) d.gastos!.push(s.efecto.gasto);
      else if ('sucesos' in s.efecto) d.sucesos!.push(...s.efecto.sucesos);
    }
    if (d.empleadaHogar) {
      d.dependiente = e.dependiente.includes(anio);
      d.familiaNumerosa = d.sucesos!.includes('familiaNumerosa');
    }
    anios[anio] = d;
  }
  return { nacimiento: e.nacimiento, hijos: e.hijos, anios };
}
