import { contenido, idOtra, nombreComunidad, tributa, type DeduccionAutonomica, type Residencia, type Territorio, type Territorios } from '../data/comunidades.ts';
import type { Anio } from '../data/madrid.ts';
import { comprobarIngresos, edadFinDeAnio, euros, porConyuge, type Hijo, type Ingresos, type Resultado, type ResultadoAnio } from './motor.ts';

export interface Marcas {
  /** Años de cada situación, por su clave autonómica. */
  anios: Record<string, Anio[]>;
  hijos: Hijo[];
  nacimiento: number | null;
  ingresos?: Partial<Record<Anio, Ingresos>>;
}

/** Solo descarta si se pasa seguro. Si depende de cómo se declaró, lo dice. */
function porIngresos(limite: [number, number | null] | null, i: Ingresos = {}, excluido = false): { descarta: string | null; duda: string | null } {
  if (!limite) return { descarta: null, duda: null };
  // «Inferior a» 30.000 € es lo mismo que hasta 29.999,99 €.
  const [individual, conjunta] = excluido ? [limite[0] - 0.01, limite[1] === null ? null : limite[1] - 0.01] : limite;
  if (conjunta !== null) return comprobarIngresos({ tipo: 'doble', individual, conjunta, familia: null }, i);
  const pasa = i.modalidad === 'individual' && i.base != null && i.base > individual;
  return { descarta: pasa ? `Tu base (${euros(i.base!)}) supera el límite de ${euros(individual)}.` : null, duda: null };
}

/** Hechos que activan la deducción ese año: el propio año o alguno anterior si la deducción dura varios. */
function hechos(clave: string, d: DeduccionAutonomica, m: Marcas, anio: Anio): number[] {
  const k = clave === 'otra' ? idOtra(d.otra!) : clave;
  const todos = k === 'nacimiento' ? m.hijos.map((h) => h.adopcion ?? h.nacimiento) : (m.anios[k] ?? []);
  const { sigue = 0, siguen } = d.anios[anio]!;
  return todos.filter((e) => e <= anio && anio <= e + (siguen && !siguen.includes(clave) ? 0 : sigue));
}

function mirar(t: Territorio, d: DeduccionAutonomica, anio: Anio, m: Marcas): Resultado | null {
  const g = d.anios[anio];
  if (!g) return null;
  const opciones = d.situaciones.map((s) => s.split('&').map((k) => ({ k, si: hechos(k, d, m, anio) })));
  const completas = opciones.filter((o) => o.every((x) => x.si.length));
  const base = { regla: `${t.id}/${d.id}`, ambito: t.id, nombre: d.nombre, anio, url: g.url, porque: null, faltaEdad: false, nota: null } as const;
  const no = (motivo: string): Resultado => ({ ...base, estado: 'no', motivo, maximo: null, comprobar: [] });
  if (!completas.length) {
    const soloPueblo = opciones.some((o) => o.every((x) => x.si.length || x.k === 'vivirPueblo') && o.some((x) => x.si.length && x.k !== 'vivirPueblo'));
    return soloPueblo ? no('Es para pueblos pequeños o en riesgo de despoblación, y no has marcado que vivieras en uno.') : null;
  }
  const { cuantia, requisitos, menorDe, edadAlGasto, desdeEdad, limiteExcluido, limiteAlHecho } = contenido(d, anio);
  // Lo que se cuenta es el hecho más reciente. La edad se mira en el más favorable: si por uno encaja, no se descarta.
  const reciente = Math.max(...completas.flatMap((o) => o.flatMap((x) => x.si)));
  const hecho = menorDe === null ? reciente : Math.min(...completas.map((o) => Math.max(...o.map((x) => Math.min(...x.si)))));
  let dudaEdad: string | null = null;
  if (menorDe !== null && m.nacimiento !== null) {
    const edad = edadFinDeAnio(hecho, m.nacimiento);
    if (edad >= menorDe && !(edadAlGasto && edad === menorDe) && m.ingresos?.[anio]?.modalidad === 'conjunta') {
      dudaEdad = porConyuge(edad, menorDe);
    } else if (edadAlGasto && edad === menorDe) {
      dudaEdad = `En ${hecho} cumpliste ${menorDe} años. Comprueba qué gastos hiciste antes de tu cumpleaños.`;
    } else if (edadAlGasto && edad > menorDe) {
      return no(`Ya tenías al menos ${menorDe} años al empezar ${hecho}. Solo se consideran gastos anteriores a esa edad.`);
    } else if (edad >= menorDe) return no(`Tenías ${edad} años a 31 de diciembre de ${hecho}, y había que tener menos de ${menorDe}.`);
  }
  if (desdeEdad !== null && m.nacimiento !== null && m.ingresos?.[anio]?.modalidad !== 'conjunta') {
    const edad = edadFinDeAnio(reciente, m.nacimiento);
    if (edad < desdeEdad) return no(`Tenías ${edad} años a 31 de diciembre de ${reciente}, y había que tener al menos ${desdeEdad}.`);
  }
  const delTope = limiteAlHecho ? (reciente as Anio) : anio;
  const tope = d.anios[delTope] ? contenido(d, delTope).limite : null;
  const { descarta, duda } = porIngresos(tope, m.ingresos?.[delTope], limiteExcluido);
  if (descarta) return no(descarta);
  return {
    ...base,
    estado: 'mirar',
    motivo: g.sinConfirmar ? 'No hemos confirmado qué pedía ese año. Míralo en la ficha oficial.' : [dudaEdad, duda].filter(Boolean).join(' '),
    porque: reciente < anio ? `Se aplica también en años posteriores, por lo que marcaste en ${reciente}.` : null,
    faltaEdad: menorDe !== null && m.nacimiento === null,
    maximo: cuantia,
    comprobar: requisitos,
  };
}

/** Añade las autonómicas y vacía los años en que no se declaraba el IRPF común. */
export function conAutonomicas(anios: ResultadoAnio[], donde: Residencia, datos: Territorios, m: Marcas): ResultadoAnio[] {
  return anios.map((a) => {
    const id = donde[a.anio];
    if (!id || !tributa(id)) return { ...a, resultados: [], aviso: id === 'fuera' ? 'Has indicado residencia fiscal fuera de España. No revisamos ese año. Si solo pasaste parte del año fuera, verifica tu residencia fiscal con tu asesor.' : `${nombreComunidad(id ?? '')} tiene su propio IRPF, que esta web no cubre.` };
    const t = datos[id];
    if (!t) return a;
    return { ...a, resultados: [...a.resultados, ...t.deducciones.map((d) => mirar(t, d, a.anio, m)).filter((r) => r !== null)] };
  });
}
