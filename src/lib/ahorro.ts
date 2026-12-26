// Cuánto se podría recuperar con lo que la persona ha anotado. Las cifras están en data/calculo.ts; aquí solo la cuenta.
import { CALCULO, chocan, type Caso, type Condicion, type ReglaCalculo } from '../data/calculo.ts';
import type { Anio } from '../data/madrid.ts';
import { MOTIVO, PENDIENTES } from '../data/pendientes.ts';
import { enumerar, euros, type Resultado, type ResultadoAnio } from './motor.ts';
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

/** Lo que la persona copia de su declaración de ese año. Sirve para los topes; sin ello se avisa. */
export interface Declaracion {
  /** Base liquidable: casillas 0500 y 0510. */
  base?: number;
  /** Cómo se declaró. Se elige con los ingresos, no aquí. */
  modalidad?: 'individual' | 'conjunta';
  /** Cuota íntegra autonómica: 0546. */
  integra?: number;
  /** Cuotas líquidas, estatal (0570) y autonómica (0571): lo que aún se puede rebajar. */
  estatal?: number;
  autonomica?: number;
  /** Base imponible: 0435 y 0460. Se escribe con los ingresos, no aquí. */
  imponible?: number;
}
export type Declaraciones = Partial<Record<Anio, Declaracion>>;

interface Cuenta { bruto: number; texto: string; condiciones: string[]; nota?: string }
interface Parcial { bruto: number; texto: string }
type Falta = { falta: string };

/** Gastos de cada hijo, con sus topes propios y el de todos juntos. */
function porHijos(regla: ReglaCalculo, caso: Caso, a: Anotacion, entre: number, avisar: (t: string) => void): Parcial | Falta {
  const hijos = (a.hijos ?? []).filter((h) => Object.keys(h.gastos).length);
  if (!hijos.length) return { falta: 'Para calcularla, escribe lo que pagaste por cada hijo.' };
  const partes: number[] = [];
  const formulas: string[] = [];
  for (const h of hijos) {
    const etapa = caso.etapas!.length === 1 ? caso.etapas![0]! : caso.etapas!.find((e) => e.id === h.etapa);
    if (!etapa) return { falta: 'Para calcularla, elige la situación de cada hijo.' };
    if (etapa.meses && h.meses === undefined) return { falta: 'Para calcularla, elige los meses con derecho de cada hijo.' };
    // Lo escrito para otra etapa no cuenta en esta.
    const de = (ids?: string[]) => etapa.conceptos.filter((c) => !ids || ids.includes(c.id)).reduce((t, c) => t + (h.gastos[c.id] ?? 0) * c.pct / 100, 0);
    if (!etapa.conceptos.some((c) => h.gastos[c.id] !== undefined)) return { falta: 'Para calcularla, escribe lo que pagaste por cada hijo.' };
    const menor = etapa.sub ? de(etapa.sub.de) : 0;
    const sinTope = (de() - menor + Math.min(menor, etapa.sub?.max ?? 0)) / (regla.reparto === 'gasto' ? entre : 1);
    const max = etapa.max === undefined ? Infinity : etapa.max * (etapa.meses ? h.meses! / 12 : 1) / (regla.reparto === 'limite' ? entre : 1);
    let v = Math.min(sinTope, max);
    if (regla.ayudas === 'hijo') {
      if (h.ayudas === undefined) avisar('Si recibiste becas o ayudas para lo mismo, hay que restarlas.');
      else v = Math.max(0, v - h.ayudas / (regla.reparto === 'gasto' ? entre : 1));
    }
    partes.push(centimos(v));
    const sumas = etapa.conceptos.filter((c) => h.gastos[c.id]).map((c) => `${pct(c.pct)} de ${euros(h.gastos[c.id]!)}`);
    formulas.push(`${sumas.join(' + ') || '0 €'}${centimos(sinTope) > centimos(max) || menor > (etapa.sub?.max ?? Infinity) ? ', con su máximo' : ''}${h.ayudas ? `, menos ${euros(h.ayudas)} de ayudas` : ''}`);
  }
  let bruto = partes.reduce((t, v) => t + v, 0);
  let tope = '';
  if (caso.global) {
    const max = (caso.global.primero + caso.global.resto * (Math.max(1, partes.filter((v) => v > 0).length) - 1)) / (regla.reparto === 'limite' ? entre : 1);
    if (bruto > max) { bruto = max; tope = `, con el máximo de ${euros(centimos(max))} para todos`; }
  }
  return { bruto, texto: formulas.map((f, i) => (hijos.length > 1 ? `hijo ${i + 1}, ${f} (${euros(partes[i]!)})` : f)).join('; ') + tope };
}

/** Varios gastos con distinto porcentaje, y los primeros euros con otro. */
function porEscala(regla: ReglaCalculo, caso: Caso, a: Anotacion, d: Declaracion): Parcial | Falta {
  const conceptos = caso.conceptos!.filter((c) => a.gastos?.[c.id]);
  if (!conceptos.length) return caso.conceptos!.some((c) => a.gastos?.[c.id] === 0) ? { bruto: 0, texto: 'el importe es 0 €' } : { falta: 'Para calcularla, escribe los importes.' };
  const limite = regla.topeBase && d.base !== undefined ? d.base * regla.topeBase / 100 : Infinity;
  const suma = conceptos.reduce((t, c) => t + a.gastos![c.id]!, 0);
  // Con un solo tipo no hay nada que elegir. En las actividades prioritarias el límite puede ser mayor.
  const porque = conceptos.length > 1 ? 'habría que decidir qué donativos cuentan' : /prioritario/i.test(conceptos[0]!.id) ? 'en las actividades prioritarias el límite puede ser mayor' : null;
  if (suma > limite && porque) return { falta: `Lo donado pasa del ${pct(regla.topeBase!)} de tu base liquidable (${euros(centimos(limite))}), y ${porque}. Ese caso no lo calculamos.` };
  let tramo = caso.tramo?.hasta ?? 0;
  let bruto = 0;
  const trozos: string[] = [];
  const anotar = (n: number, p: number) => { if (n > 0) { bruto += n * p / 100; trozos.push(`el ${pct(p)} de ${euros(centimos(n))}`); } };
  for (const c of conceptos) {
    const g = Math.min(a.gastos![c.id]!, limite);
    const alto = caso.tramo?.pct[c.id];
    const n = alto === undefined ? 0 : Math.min(tramo, g);
    tramo -= n;
    anotar(n, alto ?? 0);
    anotar(g - n, c.pct);
  }
  const max = caso.max ?? Infinity;
  return { bruto: Math.min(bruto, max), texto: trozos.join(' más ') + (suma > limite ? `, contando solo hasta el ${pct(regla.topeBase!)} de tu base liquidable` : '') + (bruto > max ? `, con el máximo de ${euros(max)}` : '') };
}

function porPorcentaje(regla: ReglaCalculo, caso: Caso, a: Anotacion, d: Declaracion, entre: number): Parcial | Falta {
  if (a.gasto === undefined) return { falta: 'Para calcularla, escribe el importe.' };
  const limite = regla.topeBase && d.base !== undefined ? d.base * regla.topeBase / 100 : Infinity;
  let gasto = Math.min(a.gasto, limite) / (regla.reparto === 'gasto' ? entre : 1);
  let base = caso.base;
  const { baseSegun: s, resta } = regla;
  if (s && d.imponible !== undefined) {
    if (d.imponible >= s.hasta) return { bruto: 0, texto: `con una base imponible de ${euros(s.hasta)} o más no corresponde` };
    base = Math.max(0, base! - Math.max(0, d.imponible - s.desde) * s.por);
  }
  if (resta?.deBase && a.resta) {
    const contado = Math.min(gasto, base! / (regla.reparto === 'limite' ? entre : 1));
    gasto = Math.max(0, contado - a.resta);
    return { bruto: gasto * caso.pct! / 100, texto: `el ${pct(caso.pct!)} de ${euros(centimos(gasto))} (${euros(centimos(contado))} que cuentan, menos ${euros(a.resta)})` };
  }
  if (regla.reparto === 'proporcional' && entre > 1) {
    if (entre !== 2 || a.gastoOtro === undefined) return { falta: 'Se reparte según lo que pagó cada persona y falta el gasto de la otra. Confirma el reparto con un asesor fiscal.' };
    const total = centimos(gasto + a.gastoOtro);
    const limiteFamiliar = caso.max!;
    const conjunto = Math.min(total * caso.pct! / 100, limiteFamiliar);
    const bruto = total ? conjunto * gasto / total : 0;
    return { bruto, texto: total
      ? `tu parte de ${euros(centimos(conjunto))} según el gasto atribuido (${euros(gasto)} de ${euros(total)})`
      : 'sin gastos atribuidos' };
  }
  const entero = base !== undefined ? base * caso.pct! / 100 : caso.max ?? Infinity;
  const max = regla.reparto === 'limite' && entre > 1 ? Math.min(entero, (caso.maxTotal ?? entero) / entre) : entero;
  const sinTope = gasto * caso.pct! / 100;
  return { bruto: Math.min(sinTope, max), texto: `el ${pct(caso.pct!)} de ${euros(centimos(gasto))}${a.gasto > limite ? `, que es el ${pct(regla.topeBase!)} de tu base liquidable` : ''}${sinTope > max ? `, con el máximo de ${euros(centimos(max))}${max < entero ? ` que te toca entre ${entre}` : ''}` : ''}` };
}

function porFija(regla: ReglaCalculo, caso: Caso, a: Anotacion, anio: Anio): Parcial | Falta {
  if (regla.unidad && a.unidades === undefined) return { falta: 'Para calcularla, escribe cuántos.' };
  if (regla.meses && a.meses === undefined) return { falta: 'Para calcularla, elige los meses.' };
  const n = regla.unidad ? a.unidades! : 1;
  const parte = regla.meses ? a.meses! / 12 : 1;
  const v = caso.importe! * n * parte;
  const max = caso.max ?? Infinity;
  const cada = regla.extra?.segunCaso?.[caso.id] ?? (typeof regla.extra?.importe === 'object' ? regla.extra.importe[anio] ?? 0 : regla.extra?.importe ?? 0);
  const mas = regla.extra?.anios.includes(anio) ? (a.extra ?? 0) * cada * parte : 0;
  return { bruto: Math.min(v, max) + mas, texto: `${n > 1 ? `${n} × ` : ''}${euros(caso.importe!)}${regla.meses ? ` al año, por ${a.meses} ${a.meses === 1 ? 'mes' : 'meses'}` : ''}${v > max ? `, con el máximo de ${euros(max)}` : ''}${mas ? `, más ${euros(centimos(mas))} por ${a.extra} ${(regla.extra!.unidad ?? ['hijo', 'hijos'])[a.extra === 1 ? 0 : 1]}` : ''}` };
}

function porSueldo(caso: Caso, a: Anotacion): Parcial | Falta {
  if (a.gasto === undefined) return { falta: 'Para calcularla, escribe tu sueldo.' };
  const { desde, pct: p, hasta } = caso.baja!;
  if (a.gasto >= hasta) return { bruto: 0, texto: `con un sueldo de ${euros(hasta)} o más no corresponde` };
  const quita = Math.max(0, a.gasto - desde) * p / 100;
  return { bruto: Math.max(0, caso.importe! - quita), texto: quita ? `${euros(caso.importe!)} menos el ${pct(p)} de lo que tu sueldo pasa de ${euros(desde)}` : euros(caso.importe!) };
}

function porCuota(regla: ReglaCalculo, caso: Caso, a: Anotacion, d: Declaracion): Parcial | Falta {
  // La líquida ya lleva restado lo que se declaró de esta misma deducción.
  const de = regla.de === 'integra' ? d.integra : d.autonomica === undefined ? undefined : d.autonomica + (a.marca === 'parte' ? a.importe ?? 0 : 0);
  const [cual, n] = regla.de === 'integra' ? ['íntegra', '0546'] : ['líquida', '0571'];
  if (de === undefined) return { falta: `Para calcularla, escribe la casilla ${n} de tu declaración en «Comprobar los límites con tu declaración».` };
  const sinTope = de * caso.pct! / 100, max = caso.max ?? Infinity;
  return { bruto: Math.min(sinTope, max), texto: `el ${pct(caso.pct!)} de tu cuota ${cual} autonómica (${euros(centimos(de))})${sinTope > max ? `, con el máximo de ${euros(max)}` : ''}` };
}

/** Qué parte queda con la rebaja por renta: 1 si no baja, 0 si no corresponde, null si faltan datos. */
function queda({ desde, hasta }: NonNullable<Condicion['baja']>, d: Declaracion): number | null {
  if (d.base === undefined) return null;
  const parte = (i: 0 | 1) => (d.base! >= hasta[i] ? 0 : d.base! <= desde[i] ? 1 : 1 - (d.base! - desde[i]) / (hasta[i] - desde[i]));
  if (d.modalidad) return parte(d.modalidad === 'conjunta' ? 1 : 0);
  // Sin saber cómo se declaró, solo vale lo que daría lo mismo de las dos formas.
  return parte(0) === parte(1) ? parte(0) : null;
}
/** Qué parte queda según la base imponible: 1, la de `queda`, o null si con los datos no se sabe. */
function trasTope({ hasta, ampliado, nunca, queda: resto }: NonNullable<Condicion['tope']>, caso: Caso, d: Declaracion): number | null {
  const base = d.imponible;
  if (base === undefined) return null;
  const parte = (i: 0 | 1) => (base <= hasta[i] ? 1 : nunca.includes(caso.id) || base > ampliado[i] ? resto : null);
  if (d.modalidad) return parte(d.modalidad === 'conjunta' ? 1 : 0);
  return parte(0) === parte(1) ? parte(0) : null;
}
const rebajar = (caso: Caso, f: number): Caso => ({
  ...caso,
  ...(caso.max === undefined ? {} : { max: caso.max * f }), ...(caso.maxTotal === undefined ? {} : { maxTotal: caso.maxTotal * f }),
  ...(caso.importe === undefined ? {} : { importe: caso.importe * f }), ...(caso.base === undefined ? {} : { base: caso.base * f }),
  ...(caso.etapas ? { etapas: caso.etapas.map((e) => (e.max === undefined ? e : { ...e, max: e.max * f })) } : {}),
});

/** Lo que correspondería ese año en total, sin mirar lo ya declarado ni si cabe en la cuota; o por qué no se puede decir. */
export function calcular(r: Pick<Resultado, 'regla' | 'fijo' | 'estado'>, anio: Anio, a: Anotacion, d: Declaracion = {}): Cuenta | Falta {
  const x = reglaDe(r, anio);
  if (!x) return { falta: `No la calculamos${Object.hasOwn(PENDIENTES, r.regla) ? `: ${MOTIVO[PENDIENTES[r.regla]!]}` : ''}. Mira la cuantía y la ficha oficial.` };
  const { regla, casos } = x;
  let caso = casos.length === 1 ? casos[0]! : casos.find((c) => c.id === a.caso);
  if (!caso) return { falta: 'Para calcularla, elige tu caso.' };
  if (caso.sinCalcular) return { falta: 'Ese caso no lo calculamos. Mira la cuantía y la ficha oficial.' };
  const entre = regla.reparto && !caso.sinReparto ? (a.entre ?? 1) : 1;
  const condiciones: string[] = [];
  let parte = 1, sobreImporte = 1, trasLimite = 1;
  for (const c of regla.condiciones ?? []) {
    if (typeof c === 'string') { condiciones.push(c); continue; }
    if (!c.anios.includes(anio) || (c.caso && c.caso !== caso.id)) continue;
    if (c.tope) {
      const q = trasTope(c.tope, caso, d);
      if (q === null) condiciones.push(c.texto);
      else trasLimite = q;
      continue;
    }
    const f = c.baja ? queda(c.baja, d) : null;
    if (f === null) condiciones.push(c.texto);
    else if (f === 0) return { bruto: 0, texto: 'con tu base liquidable no corresponde', condiciones: [] };
    else if (f < 1) {
      parte = f;
      if (c.baja!.sobre === 'importe') sobreImporte = f;
      else caso = rebajar(caso, f);
    }
  }
  const avisar = (t: string) => { if (!condiciones.includes(t)) condiciones.push(t); };
  if (regla.reparto === 'proporcional' && entre > 1) avisar('Confirma que ambos podéis aplicar la deducción y cómo se atribuyen los gastos comunes.');
  const p = regla.tipo === 'hijos' ? porHijos(regla, caso, a, entre, avisar)
    : regla.tipo === 'escala' ? porEscala(regla, caso, a, d)
    : regla.tipo === 'cuota' ? porCuota(regla, caso, a, d)
    : regla.tipo === 'fija' ? porFija(regla, caso, a, anio)
    : regla.tipo === 'sueldo' ? porSueldo(caso, a)
    : porPorcentaje(regla, caso, a, d, entre);
  if ('falta' in p) return p;
  let { bruto, texto } = p;
  bruto *= sobreImporte * trasLimite;
  if (trasLimite < 1) texto += `, y solo el ${pct(trasLimite * 100)} porque tu base imponible pasa del límite`;
  if (parte < 1) texto += `, con ${sobreImporte < 1 ? 'el importe rebajado' : 'el máximo rebajado'} al ${pct(centimos(parte * 100))} por tu base liquidable`;
  const quita = regla.resta && (!regla.resta.caso || regla.resta.caso === caso.id) ? regla.resta.texto : regla.ayudas === 'total' ? 'Becas y ayudas para lo mismo' : null;
  if (quita) {
    if (regla.resta?.techo) {
      if (a.resta === undefined) avisar('No puede pasar de lo que pagaste menos las ayudas públicas que tuviste.');
      else {
        const max = Math.max(0, a.gasto! - a.resta);
        if (bruto > max) { bruto = max; texto += `, sin pasar de ${euros(centimos(max))}: lo que pagaste menos las ayudas`; }
      }
    }
    else if (a.resta === undefined) avisar(`Hay que restar: ${quita.charAt(0).toLowerCase()}${quita.slice(1)}.`);
    else if (a.resta && !regla.resta?.deBase) { bruto = Math.max(0, bruto - a.resta); texto += `, menos ${euros(a.resta)}`; }
  }
  if (regla.reparto === 'importe' && entre > 1) { bruto /= entre; texto += `, entre ${entre}`; }
  const suma = regla.suma?.anios.includes(anio) ? regla.suma : null;
  if (suma && a.suma) {
    const mas = Math.min(a.suma * suma.pct / 100, suma.max);
    bruto += mas;
    texto += `, más ${euros(centimos(mas))} (el ${pct(suma.pct)} de ${euros(a.suma)}${a.suma * suma.pct / 100 > suma.max ? ', con su máximo' : ''})`;
  }
  if (regla.baseSegun && d.imponible === undefined) avisar(regla.baseSegun.texto);
  if (regla.topeBase && d.base === undefined) avisar(`Solo cuenta lo donado hasta el ${pct(regla.topeBase)} de tu base liquidable.`);
  if (regla.topeCuota) {
    if (d.integra === undefined) avisar(`No puede pasar del ${pct(regla.topeCuota)} de tu cuota íntegra autonómica (casilla 0546).`);
    else {
      const max = d.integra * regla.topeCuota / 100;
      if (bruto > max) { bruto = max; texto += `, con el tope del ${pct(regla.topeCuota)} de tu cuota íntegra autonómica`; }
    }
  }
  if (regla.reparto && !caso.sinReparto && a.entre === undefined) avisar('Si hay que repartirla con otra persona, te tocará menos.');
  if (r.estado === 'comprobar') avisar('Antes hay que aclarar la duda que se indica arriba.');
  const nota = [
    regla.extra?.anios.includes(anio) && !a.extra ? regla.extra.nota : null,
    suma && a.suma === undefined ? suma.nota : null,
    typeof regla.nota === 'string' ? regla.nota : regla.nota?.find((n) => n.anios.includes(anio))?.texto,
  ].filter(Boolean).join(' ');
  return { bruto: centimos(bruto), texto, condiciones, ...(nota ? { nota } : {}) };
}

export interface Linea { nivel: Nivel; importe: number | null; texto: string; /** Lo que hay que comprobar o tener en cuenta. */ avisos: string[] }
interface Nodo { r: Resultado; a: Anotacion; cuenta: Cuenta | null; falta: string | null; declarado: number | undefined }
interface Total { calculada: number; condicionada: number }
export interface Fila extends Total {
  anio: Anio;
  /** Pendientes de ese año que quedan sin calcular. */
  sin: number;
  /** Lo que suman las cuentas antes de mirar si cabe en la cuota. */
  teorico: number;
  /** Falta saber si alguna cabe en la cuota. */
  sinCuota: boolean;
  /** Lo que se puede hacer con lo que no cabe, si la ficha lo dice. */
  arrastre: string[];
}
/** `total` y los importes de cada fila ya tienen descontado lo que no cabe en la cuota. */
export interface Revision { lineas: Record<string, Linea>; filas: Fila[]; total: Total; calculadas: number; pendientes: number }

type Imputa = NonNullable<ReglaCalculo['imputa']> | 'autonomica';
interface Ganancia { gana: number; condicionada: boolean; imputa: Imputa; arrastres: string[] }
/** Reparte lo ganado entre lo que queda de cada cuota. Las que pueden salir a devolver no tienen tope. Primero entra lo que no depende de nada más. */
function caben(gs: Ganancia[], d: Declaracion) {
  const queda = { autonomica: d.autonomica ?? Infinity, estatal: d.estatal ?? Infinity };
  const t: Total = { calculada: 0, condicionada: 0 };
  const recorte = { autonomica: 0, estatal: 0 };
  for (const k of ['calculada', 'condicionada'] as const) {
    const xs = gs.filter((g) => g.condicionada === (k === 'condicionada'));
    const suma = (i: Imputa) => xs.filter((g) => g.imputa === i).reduce((s, g) => s + g.gana, 0);
    t[k] = suma('ninguna');
    for (const c of ['autonomica', 'estatal'] as const) {
      const quiere = suma(c) + suma('mitad') / 2;
      const cabe = Math.min(quiere, queda[c]);
      queda[c] -= cabe;
      recorte[c] += quiere - cabe;
      t[k] = centimos(t[k] + cabe);
    }
  }
  // Las que bajan las dos cuotas juntas van al final, con lo que quede de ambas.
  let resto = queda.autonomica + queda.estatal;
  for (const k of ['calculada', 'condicionada'] as const) {
    const cabe = Math.min(resto, gs.filter((g) => g.imputa === 'total' && g.condicionada === (k === 'condicionada')).reduce((s, g) => s + g.gana, 0));
    resto -= cabe;
    t[k] = centimos(t[k] + cabe);
  }
  const falta = (i: Imputa) => (i !== 'ninguna' && i !== 'estatal' && d.autonomica === undefined) || ((i === 'estatal' || i === 'mitad' || i === 'total') && d.estatal === undefined);
  return {
    ...t, teorico: centimos(gs.reduce((s, g) => s + g.gana, 0)), sinCuota: gs.some((g) => g.gana > 0 && falta(g.imputa)),
    arrastre: centimos(recorte.autonomica) > 0 ? [...new Set(gs.flatMap((g) => (g.gana > 0 ? g.arrastres : [])))] : [],
  };
}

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

export function revisar(anios: ResultadoAnio[], as: Anotaciones, ds: Declaraciones = {}): Revision {
  const lineas: Record<string, Linea> = {};
  const filas: Revision['filas'] = [];
  let calculadas = 0, pendientes = 0;
  for (const { anio, abierto, resultados } of anios) {
    const nodos: Nodo[] = resultados.flatMap((r) => {
      const a = as[clave(r.regla, anio)];
      if (r.estado === 'no' || !a || a.marca === 'nose') return [];
      const c = a.marca === 'si' ? null : calcular(r, anio, a, ds[anio]);
      const sinMirar = resultados.filter((x) => x.estado !== 'no' && marcaDe(as, x.regla, anio) === 'nose' && chocan(r.regla, x.regla, anio));
      if (c && 'bruto' in c && sinMirar.length) c.condiciones.push(`No se puede sumar a ${comillas(sinMirar.map((x) => ({ r: x })))}, y aún no has dicho si ${sinMirar.length > 1 ? 'las' : 'la'} aplicaste.`);
      return [{ r, a, cuenta: c && 'bruto' in c ? c : null, falta: c && 'falta' in c ? c.falta : null, declarado: a.marca === 'no' ? 0 : a.importe }];
    });
    const ganancias: Ganancia[] = [];
    let sin = 0;
    for (const g of grupos(nodos, anio)) {
      const pend = g.filter((n) => n.a.marca !== 'si');
      const poner = (n: Nodo, l: Omit<Linea, 'avisos'>, ...avisos: (string | undefined)[]) => { lineas[clave(n.r.regla, anio)] = { ...l, avisos: avisos.filter((x) => x !== undefined) }; };
      if (abierto) { pendientes += pend.length; sin += pend.length; }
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
            ? `Estimación de hasta ${euros(suya)}: ${texto}${resta}.`
            : `Con los datos indicados, no estimamos ahorro adicional: ${texto}${resta}.` }, ...(suya ? [...condiciones, nota] : []));
        } else if (!gana || !elegidas.includes(n)) {
          poner(n, { nivel: 'calculada', importe: 0, texto: `No suma nada más: ${texto}${resta}, pero no se puede aplicar junto con ${comillas(otras)}.` });
        } else {
          const cambio = pierde.filter((x) => otras.includes(x));
          poner(n, { nivel: condiciones.length || cambio.length ? 'condicionada' : 'calculada', importe: cambio.length ? gana : suya, texto: cambio.length
              ? `Estimación de hasta ${euros(gana)} más: serían ${euros(n.cuenta!.bruto)} (${texto}) en lugar de los ${euros(declarado)} que ya declaraste en total.`
              : `Estimación de hasta ${euros(suya)}: ${texto}${resta}.` },
          cambio.length
            ? `Es incompatible con ${comillas(cambio)}: habría que quitar esa para poner esta. Confirma antes con Hacienda que puedes cambiarla; si no, no ganas nada.`
            : `No se puede sumar a ${comillas(otras)}: solo contamos la mejor opción.`,
          ...condiciones, nota);
        }
      }
      if (!abierto) continue;
      calculadas += listas.length;
      sin -= listas.length;
      // Las incompatibles entre sí van todas a la misma cuota: lo exige una prueba.
      const { imputa = 'autonomica' } = CALCULO[g[0]!.r.regla] ?? {};
      const arrastres = elegidas.flatMap((n) => {
        const t = n.cuenta && n.cuenta.bruto > n.declarado! ? CALCULO[n.r.regla]?.arrastre?.[anio] : undefined;
        return t ? [`De «${n.r.nombre}»: ${t.charAt(0).toLowerCase()}${t.slice(1)}`] : [];
      });
      ganancias.push({ gana, condicionada, imputa, arrastres });
    }
    if (ganancias.length || sin) filas.push({ anio, sin, ...caben(ganancias, ds[anio] ?? {}) });
  }
  const suma = (k: keyof Total) => centimos(filas.reduce((s, f) => s + f[k], 0));
  return { lineas, filas, total: { calculada: suma('calculada'), condicionada: suma('condicionada') }, calculadas, pendientes };
}

export const LIMITES = 'No es lo que Hacienda te devolverá: depende de que cumplas los requisitos y de que las deducciones te quepan en la cuota.';
export const cabe = (f: Fila) => centimos(f.calculada + f.condicionada) >= f.teorico;
/** Avisos sobre la cuota: qué no cabe y qué no se ha podido comprobar. */
export function avisosCuota(filas: Fila[]): string[] {
  const r = filas.filter((f) => !cabe(f)).map((f) => [`En la Renta ${f.anio} las cuentas suman ${euros(f.teorico)}, pero con lo que queda de tu cuota solo podrías recuperar ${euros(centimos(f.calculada + f.condicionada))}.`, ...f.arrastre].join(' '));
  const sin = filas.filter((f) => f.sinCuota).map((f) => f.anio);
  if (sin.length) r.push(`No hemos comprobado si te cabe en la cuota de ${enumerar(sin)}. Puede quedar en menos, o en nada.`);
  return r;
}
/** Una frase por nivel, cuántas quedan fuera y los avisos de la cuota. Vacío si no hay nada calculado. */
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
  return [...r, ...avisosCuota(filas)];
}
