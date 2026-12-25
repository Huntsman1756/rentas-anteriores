// Cuánto se podría recuperar con lo que la persona ha anotado. Las cifras están en data/calculo.ts; aquí solo la cuenta.
import { CALCULO, chocan, type Caso, type ReglaCalculo } from '../data/calculo.ts';
import type { Anio } from '../data/madrid.ts';
import { euros, type Resultado, type ResultadoAnio } from './motor.ts';
import { clave, marcaDe, type Anotacion, type Anotaciones } from './seguimiento.ts';

/** calculada: con los datos aportados · condicionada: además hay algo que comprobar que puede bajarla · sin: falta un dato o no sabemos calcularla. */
export type Nivel = 'calculada' | 'condicionada' | 'sin';
export const NIVEL: Record<Nivel, string> = { calculada: 'Estimación calculada', condicionada: 'Estimación condicionada', sin: 'Sin calcular' };

const centimos = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const pct = (n: number) => `${String(n).replace('.', ',')} %`;

/** Regla y casos de ese año, o null si no se calcula. */
export function reglaDe(r: Pick<Resultado, 'regla' | 'fijo'>, anio: Anio): { regla: ReglaCalculo; casos: Caso[] } | null {
  const regla = Object.hasOwn(CALCULO, r.regla) ? CALCULO[r.regla]! : null;
  if (!regla) return null;
  const casos = r.fijo ? [{ id: 'unico', nombre: '', importe: r.fijo }] : regla.anios[anio];
  return casos ? { regla, casos } : null;
}

interface Cuenta { bruto: number; texto: string; condiciones: string[]; nota?: string }
/** Lo que correspondería ese año en total, sin mirar lo ya declarado; o por qué no se puede decir. */
export function calcular(r: Pick<Resultado, 'regla' | 'fijo' | 'estado'>, anio: Anio, a: Anotacion): Cuenta | { falta: string } {
  const x = reglaDe(r, anio);
  if (!x) return { falta: 'No sabemos calcular esta deducción. Mira la cuantía y la ficha oficial.' };
  const { regla, casos } = x;
  const caso = casos.length === 1 ? casos[0]! : casos.find((c) => c.id === a.caso);
  if (!caso) return { falta: 'Para calcularla, elige tu caso.' };
  if (caso.sinCalcular) return { falta: 'Ese caso no lo calculamos. Mira la cuantía y la ficha oficial.' };
  const entre = regla.reparto ? (a.entre ?? 1) : 1;
  const condiciones = [...(regla.condiciones ?? [])];
  if (regla.reparto && a.entre === undefined) condiciones.push('Si hay que repartirla con otra persona, te tocará menos.');
  if (r.estado === 'comprobar') condiciones.push('Antes hay que aclarar la duda que se indica arriba.');
  const con = (bruto: number, texto: string): Cuenta => ({ bruto: centimos(bruto), texto, condiciones, ...(regla.nota ? { nota: regla.nota } : {}) });

  if (regla.tipo === 'fija') {
    if (regla.unidad && a.unidades === undefined) return { falta: 'Para calcularla, escribe cuántos.' };
    const n = regla.unidad ? a.unidades! : 1;
    return con(caso.importe! * n / entre, `${n > 1 ? `${n} × ` : ''}${euros(caso.importe!)}${entre > 1 ? `, entre ${entre}` : ''}`);
  }
  if (a.gasto === undefined) return { falta: 'Para calcularla, escribe lo que pagaste.' };
  const max = caso.base !== undefined
    ? caso.base * caso.pct! / 100
    : entre > 1 ? Math.min(caso.max!, (caso.maxTotal ?? caso.max!) / entre) : caso.max!;
  const sinTope = a.gasto * caso.pct! / 100;
  const repartido = entre > 1 && max < caso.max!;
  return con(Math.min(sinTope, max), `el ${pct(caso.pct!)} de ${euros(a.gasto)}${sinTope > max ? `, con el máximo de ${euros(centimos(max))}${repartido ? ` que te toca entre ${entre}` : ''}` : ''}`);
}

export interface Linea { nivel: Nivel; importe: number | null; texto: string; /** Lo que hay que comprobar o tener en cuenta. */ avisos: string[] }
interface Nodo { r: Resultado; a: Anotacion; cuenta: Cuenta | null; falta: string | null; declarado: number | undefined }
interface Total { calculada: number; condicionada: number }
export interface Revision { lineas: Record<string, Linea>; filas: (Total & { anio: Anio })[]; total: Total; calculadas: number; pendientes: number }

/** ¿Hay en ese año otra deducción detectada con la que esta no se puede sumar? Entonces importa cuánto se declaró en cada una. */
export const incompatiblesDe = (regla: string, a: ResultadoAnio) => a.resultados.filter((r) => r.estado !== 'no' && chocan(regla, r.regla, a.anio));

/** La combinación de más valor en la que ninguna choca con otra. Los grupos son de media docena como mucho. */
function mejorCombinacion(ns: { n: Nodo; valor: number }[], anio: Anio): { valor: number; elegidas: Nodo[] } {
  const [x, ...resto] = ns;
  if (!x) return { valor: 0, elegidas: [] };
  const sin = mejorCombinacion(resto, anio);
  const con = mejorCombinacion(resto.filter((y) => !chocan(x.n.r.regla, y.n.r.regla, anio)), anio);
  return con.valor + x.valor >= sin.valor ? { valor: con.valor + x.valor, elegidas: [x.n, ...con.elegidas] } : sin;
}

/** Nodos unidos, directa o indirectamente, por alguna incompatibilidad. */
function grupos(nodos: Nodo[], anio: Anio): Nodo[][] {
  const quedan = new Set(nodos);
  const gs: Nodo[][] = [];
  for (const n of nodos) {
    if (!quedan.delete(n)) continue;
    const g = [n];
    for (const x of g) for (const y of [...quedan]) if (chocan(x.r.regla, y.r.regla, anio)) { quedan.delete(y); g.push(y); }
    gs.push(g);
  }
  return gs;
}

const comillas = (ns: Pick<Nodo, 'r'>[]) => ns.map((n) => `«${n.r.nombre}»`).join(' y ');

export function revisar(anios: ResultadoAnio[], as: Anotaciones): Revision {
  const lineas: Record<string, Linea> = {};
  const filas: Revision['filas'] = [];
  let calculadas = 0, pendientes = 0;
  for (const { anio, abierto, resultados } of anios) {
    const nodos: Nodo[] = resultados.flatMap((r) => {
      const a = as[clave(r.regla, anio)];
      if (r.estado === 'no' || !a || a.marca === 'nose') return [];
      const c = a.marca === 'si' ? null : calcular(r, anio, a);
      const sinMirar = resultados.filter((x) => x.estado !== 'no' && marcaDe(as, x.regla, anio) === 'nose' && chocan(r.regla, x.regla, anio));
      if (c && 'bruto' in c && sinMirar.length) c.condiciones.push(`No se puede sumar a ${comillas(sinMirar.map((x) => ({ r: x })))}, y aún no has dicho si ${sinMirar.length > 1 ? 'las' : 'la'} aplicaste.`);
      return [{ r, a, cuenta: c && 'bruto' in c ? c : null, falta: c && 'falta' in c ? c.falta : null, declarado: a.marca === 'no' ? 0 : a.importe }];
    });
    const t: Total = { calculada: 0, condicionada: 0 };
    let alguna = false;
    for (const g of grupos(nodos, anio)) {
      const pend = g.filter((n) => n.a.marca !== 'si');
      const poner = (n: Nodo, l: Omit<Linea, 'avisos'>, ...avisos: (string | undefined)[]) => { lineas[clave(n.r.regla, anio)] = { ...l, avisos: avisos.filter((x) => x !== undefined) }; };
      if (abierto) pendientes += pend.length;
      for (const n of pend) if (!n.cuenta) poner(n, { nivel: 'sin', importe: null, texto: n.falta! });
      const listas = pend.filter((n) => n.cuenta);
      if (!listas.length) continue;

      // Sin saber cuánto se declaró en todo el grupo no se sabe cuánto se gana.
      const ciegas = g.filter((n) => n.declarado === undefined);
      if (ciegas.length) {
        for (const n of listas) poner(n, { nivel: 'sin', importe: null, texto: ciegas.includes(n)
          ? 'Para calcular lo que falta, escribe también lo que declaraste.'
          : `No se puede sumar a ${comillas(ciegas)}. Escribe allí lo que declaraste para ver la diferencia.` });
        continue;
      }
      const declarado = centimos(g.reduce((s, n) => s + n.declarado!, 0));
      const { valor, elegidas } = mejorCombinacion(g.flatMap((n) => {
        const v = Math.max(n.cuenta?.bruto ?? 0, n.declarado!);
        return n.cuenta || v ? [{ n, valor: v }] : [];
      }), anio);
      const gana = Math.max(0, centimos(valor - declarado));
      const pierde = g.filter((n) => n.declarado! > 0 && !elegidas.includes(n));
      const condicionada = gana > 0 && (pierde.length > 0 || elegidas.some((n) => n.cuenta?.condiciones.length && n.cuenta.bruto > n.declarado!));
      for (const n of listas) {
        const { texto, condiciones, nota } = n.cuenta!;
        const otras = g.filter((x) => x !== n && chocan(x.r.regla, n.r.regla, anio));
        const suya = Math.max(0, centimos(n.cuenta!.bruto - n.declarado!));
        const resta = n.declarado ? `, menos ${euros(n.declarado)} que ya declaraste` : '';
        if (!otras.length) {
          poner(n, { nivel: condiciones.length && suya ? 'condicionada' : 'calculada', importe: suya, texto: suya
            ? `Hasta ${euros(suya)}: ${texto}${resta}.`
            : `No queda nada por recuperar: ${texto}${resta}.` }, ...(suya ? [...condiciones, nota] : []));
        } else if (!gana || !elegidas.includes(n)) {
          poner(n, { nivel: 'calculada', importe: 0, texto: `No suma nada más: ${texto}${resta}, pero no se puede aplicar junto con ${comillas(otras)}.` });
        } else {
          const cambio = pierde.filter((x) => otras.includes(x));
          poner(n, { nivel: condiciones.length || cambio.length ? 'condicionada' : 'calculada', importe: cambio.length ? gana : suya, texto: cambio.length
              ? `Hasta ${euros(gana)} más: serían ${euros(n.cuenta!.bruto)} (${texto}) en lugar de los ${euros(declarado)} que ya declaraste en total.`
              : `Hasta ${euros(suya)}: ${texto}${resta}.` },
          cambio.length
            ? `Es incompatible con ${comillas(cambio)}: habría que quitar esa para poner esta. Confirma antes con Hacienda que puedes cambiarla; si no, no ganas nada.`
            : `No se puede sumar a ${comillas(otras)}: solo contamos la mejor opción.`,
          ...condiciones, nota);
        }
      }
      if (!abierto) continue;
      calculadas += listas.length;
      alguna = true;
      t[condicionada ? 'condicionada' : 'calculada'] += gana;
    }
    if (alguna) filas.push({ anio, calculada: centimos(t.calculada), condicionada: centimos(t.condicionada) });
  }
  const suma = (k: keyof Total) => centimos(filas.reduce((s, f) => s + f[k], 0));
  return { lineas, filas, total: { calculada: suma('calculada'), condicionada: suma('condicionada') }, calculadas, pendientes };
}

export const LIMITES = 'No es lo que Hacienda te devolverá: depende de que cumplas los requisitos y de que tu cuota autonómica dé para todo.';
/** Una frase por nivel, y cuántas quedan fuera. Vacío si no hay nada calculado. */
export function frases({ filas, total, calculadas, pendientes }: Revision): string[] {
  if (!calculadas) return [];
  const de = (k: keyof Total) => {
    const xs = filas.filter((f) => f[k]);
    return `hasta ${euros(total[k])}${filas.length > 1 && xs.length ? ` (${xs.map((f) => `${f.anio}: ${euros(f[k])}`).join('; ')})` : ''}`;
  };
  const r: string[] = [];
  if (total.calculada || !total.condicionada) r.push(`${NIVEL.calculada}: ${de('calculada')}, con los datos aportados.`);
  if (total.condicionada) r.push(`${NIVEL.condicionada}: ${de('condicionada')}, pendiente de comprobar lo que se indica en cada una. Puede quedar en menos, o en nada.`);
  const fuera = pendientes - calculadas;
  if (fuera) r.push(`${NIVEL.sin}: ${fuera} ${fuera === 1 ? 'pendiente' : 'pendientes'}.`);
  return r;
}
