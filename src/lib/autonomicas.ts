import { contenido, idOtra, nombreComunidad, tributa, type DeduccionAutonomica, type Residencia, type Territorio, type Territorios } from '../data/comunidades.ts';
import type { Anio } from '../data/madrid.ts';
import { edadFinDeAnio, type Hijo, type Resultado, type ResultadoAnio } from './motor.ts';

export interface Marcas {
  /** Años de cada situación, por su clave autonómica. */
  anios: Record<string, Anio[]>;
  hijos: Hijo[];
  nacimiento: number | null;
}

/** Hechos que activan la deducción ese año: el propio año o alguno anterior si la deducción dura varios. */
function hechos(clave: string, d: DeduccionAutonomica, m: Marcas, anio: Anio): number[] {
  const k = clave === 'otra' ? idOtra(d.otra!) : clave;
  const todos = k === 'nacimiento' ? m.hijos.map((h) => h.adopcion ?? h.nacimiento) : (m.anios[k] ?? []);
  return todos.filter((e) => e <= anio && anio <= e + (d.anios[anio]!.sigue ?? 0));
}

function mirar(t: Territorio, d: DeduccionAutonomica, anio: Anio, m: Marcas): Resultado | null {
  const g = d.anios[anio];
  if (!g) return null;
  const opciones = d.situaciones.map((s) => s.split('&').map((k) => ({ k, si: hechos(k, d, m, anio) })));
  const completa = opciones.find((o) => o.every((x) => x.si.length));
  const base = { regla: `${t.id}/${d.id}`, ambito: t.id, nombre: d.nombre, anio, url: g.url, porque: null, faltaEdad: false, nota: null } as const;
  const no = (motivo: string): Resultado => ({ ...base, estado: 'no', motivo, maximo: null, comprobar: [] });
  if (!completa) {
    const soloPueblo = opciones.some((o) => o.every((x) => x.si.length || x.k === 'vivirPueblo') && o.some((x) => x.si.length && x.k !== 'vivirPueblo'));
    return soloPueblo ? no('Es para pueblos pequeños o en riesgo de despoblación, y no has marcado que vivieras en uno.') : null;
  }
  const { cuantia, requisitos, menorDe } = contenido(d, anio);
  const hecho = Math.max(...completa.flatMap((x) => x.si));
  if (menorDe !== null && m.nacimiento !== null) {
    const edad = edadFinDeAnio(hecho, m.nacimiento);
    if (edad >= menorDe) return no(`Tenías ${edad} años a 31 de diciembre de ${hecho}, y había que tener menos de ${menorDe}.`);
  }
  return {
    ...base,
    estado: 'mirar',
    motivo: g.sinConfirmar ? 'No hemos confirmado qué pedía ese año. Míralo en la ficha oficial.' : '',
    porque: hecho < anio ? `Se aplica también en años posteriores, por lo que marcaste en ${hecho}.` : null,
    faltaEdad: menorDe !== null && m.nacimiento === null,
    maximo: cuantia,
    comprobar: requisitos,
  };
}

/** Añade las autonómicas y vacía los años en que no se declaraba el IRPF común. */
export function conAutonomicas(anios: ResultadoAnio[], donde: Residencia, datos: Territorios, m: Marcas): ResultadoAnio[] {
  return anios.map((a) => {
    const id = donde[a.anio];
    if (!id || !tributa(id)) return { ...a, resultados: [], aviso: id === 'fuera' ? 'Vivías fuera de España: ese año no declarabas aquí tu renta como residente.' : `${nombreComunidad(id ?? '')} tiene su propio IRPF, que esta web no cubre.` };
    const t = datos[id];
    if (!t) return a;
    return { ...a, resultados: [...a.resultados, ...t.deducciones.map((d) => mirar(t, d, a.anio, m)).filter((r) => r !== null)] };
  });
}
