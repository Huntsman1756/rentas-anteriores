import { ANIOS, type Anio } from '../data/madrid.ts';
import { avisosCuota, incompatiblesDe, LIMITES, NIVEL, reglaDe, revisar, type Declaraciones, type Fila } from '../lib/ahorro.ts';
import { informeAsesor, type Contexto, type Normas } from '../lib/asesor.ts';
import { AVISO_PLAZO, casilla, COMO, documentos, ETIQUETA, GUIA, fechaLarga, mayores, nombreAmbito, papeles, porDeduccion, quedan, recordatorio, resumen, utiles, VENCIDO, VER, type Deduccion, type Tramo } from '../lib/informe.ts';
import { enumerar, euros, type ResultadoAnio } from '../lib/motor.ts';
import type { Caso, Concepto, ReglaCalculo } from '../data/calculo.ts';
import { leerImporte } from '../lib/importe.ts';
import { MARCAS, MAX_ENTRE, MAX_UNIDADES, clave, contar, marcaDe, type Anotacion, type Anotaciones, type Cuenta, type Cumplidos, type GastosHijo, type Marca } from '../lib/seguimiento.ts';
import { el, enlace, hoyLocal, porId } from './dom.ts';

const anioDe = (a: Anio) => el('span', `anio copia-${a}`, String(a));

/** Años con la misma respuesta. Si entre ellos cambia algún requisito, hay una lista por cada versión. */
function bloque(regla: string, ts: Tramo[], solo: boolean) {
  const t = ts[0]!;
  const s = el('div', 'tramo');
  if (!solo) s.append(el('h3', '', enumerar(ts.flatMap((x) => x.anios))));
  s.append(el('p', `estado ${t.estado}`, ETIQUETA[t.estado]));
  if (t.maximo) s.append(el('p', `cuantia${t.maximo.length > 70 ? ' larga' : ''}`, t.maximo));
  if (t.estado !== 'podria' && t.motivo) s.append(el('p', '', t.motivo));
  if (t.nota) s.append(el('p', '', t.nota));
  const porques = [...new Set(ts.flatMap((x) => x.porque ?? []))];
  if (porques.length === 1) s.append(el('p', '', porques[0]!));
  else if (porques.length) s.append(el('ul', 'porques', ...ts.filter((x) => x.porque).map((x) => el('li', '', `${enumerar(x.anios)}: ${x.porque}`))));
  const listas = new Map<string, { anios: Anio[]; comprobar: string[] }>();
  for (const x of ts) {
    const k = x.comprobar.join();
    if (k) listas.set(k, { comprobar: x.comprobar, anios: [...(listas.get(k)?.anios ?? []), ...x.anios] });
  }
  for (const { anios, comprobar } of listas.values())
    s.append(requisitos(regla, anios, comprobar, listas.size > 1));
  return s;
}
/** Los requisitos de esos años, para ir marcando los que se cumplen. No cambian la cuenta: solo dicen qué queda por mirar. */
function requisitos(regla: string, anios: Anio[], comprobar: string[], varias: boolean) {
  const titulo = el('summary');
  const claves = anios.map((a) => clave(regla, a));
  const marcado = (c: string) => claves.every((k) => cumplidos[k]?.includes(c));
  const poner = () => {
    const faltan = comprobar.filter((c) => !marcado(c)).length;
    const hechos = faltan && faltan < comprobar.length ? `${comprobar.length - faltan} de ${comprobar.length} marcados, ` : '';
    titulo.textContent = `Requisitos${varias ? ` de ${enumerar(anios)}` : ''}: ${faltan ? `${hechos}${faltan === 1 ? 'queda 1' : `quedan ${faltan}`} por comprobar` : 'los has marcado todos'}`;
  };
  const filas = comprobar.map((c) => {
    const i = el('input');
    i.type = 'checkbox';
    i.checked = marcado(c);
    i.addEventListener('change', () => {
      for (const k of claves) {
        const otros = (cumplidos[k] ?? []).filter((x) => x !== c);
        if (i.checked) cumplidos[k] = [...otros, c];
        else if (otros.length) cumplidos[k] = otros;
        else delete cumplidos[k];
      }
      poner();
      alAnotar();
    });
    return el('li', '', el('label', '', i, el('span', '', c)));
  });
  poner();
  return el('details', 'requisitos', titulo, el('p', 'ayuda', 'Marca los que cumples o ya has tenido en cuenta.'), el('ul', '', ...filas));
}
const juntar = (ts: Tramo[]) => {
  const m = new Map<string, Tramo[]>();
  for (const t of ts) { const k = JSON.stringify([t.estado, t.maximo, t.motivo, t.nota]); m.set(k, [...(m.get(k) ?? []), t]); }
  return [...m.values()];
};

let anotaciones: Anotaciones = {};
let cumplidos: Cumplidos = {};
let contexto: () => Contexto;
let alAnotar = () => {};

/** Qué hacer según lo respondido. Ni una casilla vacía da derecho, ni una rellena prueba que se aplicara entera. */
function consejo(d: Deduccion, anio: Anio, m: Marca): (Node | string)[] {
  if (m === 'si') return ['No cuenta como pendiente. Si el importe te parece bajo para lo que pagaste, elige «La apliqué en parte».'];
  const c = casilla(d.regla, anio);
  if (m === 'no') {
    const { abierto, caduca } = ultimos.find((a) => a.anio === anio)!;
    return [
      'Según lo que indicaste, podría quedar pendiente. Antes de pedirla, comprueba que cumples los requisitos. ',
      ...(abierto ? [`Puedes consultar cómo solicitarla con una ${COMO[anio].nombre}${c ? `, en ${c.startsWith('casillas') ? 'las' : 'la'} ${c}` : ''}. La fecha orientativa es el ${fechaLarga(caduca)}. `] : []),
      `Guarda ${documentos(d.regla)}. `, enlace('Cómo se pide', GUIA[anio]),
    ];
  }
  const donde = c
    ? [`${c.startsWith('casillas') ? 'las' : 'la'} `, el('strong', '', c), ` de tu declaración de ${anio}`]
    : [`el apartado de deducciones de tu declaración de ${anio}`];
  return m === 'parte'
    ? ['Podría quedar pendiente la diferencia. El importe está en ', ...donde, '.']
    : ['Mira si hay un importe en ', ...donde, '. ', enlace('Cómo ver tu declaración', VER)];
}

function elegir(opciones: [string, string][], previo: string | undefined) {
  const c = el('select');
  for (const [v, t] of opciones) {
    const o = el('option', '', t);
    o.value = v;
    c.append(o);
  }
  c.value = opciones.some(([v]) => v === previo) ? previo! : opciones[0]![0];
  return c;
}
const numeros = (desde: number, hasta: number, f: (n: number) => string): [string, string][] =>
  Array.from({ length: hasta - desde + 1 }, (_, i) => [String(desde + i), f(desde + i)]);
function campoEuros(ejemplo: string, previo: number | undefined) {
  const c = el('input');
  c.type = 'text';
  c.inputMode = 'decimal';
  c.placeholder = ejemplo;
  if (previo !== undefined) c.value = String(previo).replace('.', ',');
  return c;
}
/** null si está vacío; NaN, y marcado como error, si no se entiende o es negativo. */
function leer(c: HTMLInputElement) {
  const v = leerImporte(c.value);
  const mal = v !== null && !(v >= 0);
  c.setAttribute('aria-invalid', String(mal));
  return mal ? NaN : v;
}

const enTexto = (n: number | undefined) => (n === undefined ? '' : String(n).replace('.', ','));
const mesesDe = (hasta: number): [string, string][] => [['', 'Elige una opción'], ...numeros(1, hasta, String)];

/** Los importes de cada concepto. `valores` guarda lo escrito, para no perderlo al volver a pintar. */
function camposConceptos(conceptos: Concepto[], valores: Record<string, string>, cambiar: () => void) {
  return conceptos.map((c) => {
    const i = campoEuros('300,00', undefined);
    i.value = valores[c.id] ?? '';
    leer(i);
    i.addEventListener('input', () => { valores[c.id] = i.value; leer(i); cambiar(); });
    return el('label', 'importe', `${c.nombre}, en euros`, i);
  });
}
/** Solo lo que se entiende. Lo mal escrito se marca y no cuenta. */
function importes(valores: Record<string, string>) {
  const xs = Object.entries(valores).map(([k, v]) => [k, leerImporte(v)] as const).filter((x): x is readonly [string, number] => x[1] !== null);
  return { gastos: Object.fromEntries(xs.filter(([, v]) => v >= 0)), mal: xs.some(([, v]) => !(v >= 0)) };
}

interface HijoEscrito { etapa: string; meses: string; ayudas: string; gastos: Record<string, string> }
/** Un bloque por hijo, con los gastos que cuentan en su situación. */
function camposHijos(regla: ReglaCalculo, casoElegido: () => Caso | undefined, previos: GastosHijo[], cambiar: () => void) {
  const vacio = (): HijoEscrito => ({ etapa: '', meses: '', ayudas: '', gastos: {} });
  const hijos: HijoEscrito[] = previos.map((h) => ({ etapa: h.etapa ?? '', meses: String(h.meses ?? ''), ayudas: enTexto(h.ayudas), gastos: Object.fromEntries(Object.entries(h.gastos).map(([k, v]) => [k, enTexto(v)])) }));
  if (!hijos.length) hijos.push(vacio());
  const nodo = el('div', 'hijos-gastos');
  const etapaDe = (h: HijoEscrito) => { const es = casoElegido()?.etapas ?? []; return es.length === 1 ? es[0] : es.find((e) => e.id === h.etapa); };
  const pintar = (foco?: number) => {
    const etapas = casoElegido()?.etapas;
    nodo.hidden = !etapas;
    if (!etapas) return;
    nodo.replaceChildren(...hijos.map((h, n) => {
      const etapa = etapaDe(h);
      const f = el('fieldset', 'hijo-gastos', el('legend', '', `Hijo ${n + 1}`));
      f.tabIndex = -1;
      if (etapas.length > 1) {
        const s = elegir([['', 'Elige una opción'], ...etapas.map((e): [string, string] => [e.id, e.nombre])], h.etapa);
        s.addEventListener('change', () => { h.etapa = s.value; pintar(); nodo.querySelectorAll('fieldset')[n]!.querySelector('select')!.focus(); cambiar(); });
        f.append(el('label', 'importe', 'Su situación', s));
      }
      if (etapa) {
        f.append(...camposConceptos(etapa.conceptos, h.gastos, cambiar));
        if (etapa.meses) {
          const s = elegir(mesesDe(12), h.meses);
          s.addEventListener('change', () => { h.meses = s.value; cambiar(); });
          f.append(el('label', 'importe', 'Meses con derecho ese año', s));
        }
        if (regla.ayudas === 'hijo') {
          const i = campoEuros('0', undefined);
          i.value = h.ayudas;
          leer(i);
          i.addEventListener('input', () => { h.ayudas = i.value; leer(i); cambiar(); });
          f.append(el('label', 'importe', 'Becas y ayudas para lo mismo, en euros (0 si no hubo)', i));
        }
      }
      if (hijos.length > 1) {
        const b = el('button', 'enlace', `Quitar hijo ${n + 1}`);
        b.type = 'button';
        b.addEventListener('click', () => { hijos.splice(n, 1); pintar(Math.max(0, n - 1)); cambiar(); });
        f.append(b);
      }
      return f;
    }));
    if (hijos.length < MAX_UNIDADES) {
      const b = el('button', 'enlace', 'Añadir otro hijo');
      b.type = 'button';
      b.addEventListener('click', () => { hijos.push(vacio()); pintar(hijos.length - 1); cambiar(); });
      nodo.append(b);
    }
    if (!regla.ayudas) nodo.prepend(el('p', 'ayuda', 'Escribe lo pagado ese año, menos las becas y ayudas que recibiste para lo mismo.'));
    if (foco !== undefined) nodo.querySelectorAll('fieldset')[foco]?.focus();
  };
  const leerHijos = () => {
    let mal = false;
    const xs = hijos.map((h): GastosHijo => {
      const etapa = etapaDe(h);
      // Solo los gastos de su situación: los que ya no se ven no se guardan.
      const g = importes(Object.fromEntries((etapa?.conceptos ?? []).map((c) => [c.id, h.gastos[c.id] ?? ''])));
      const ay = leerImporte(h.ayudas);
      if (g.mal || (ay !== null && !(ay >= 0))) mal = true;
      return { gastos: g.gastos, ...(h.etapa ? { etapa: h.etapa } : {}), ...(h.meses && etapa?.meses ? { meses: Number(h.meses) } : {}), ...(ay !== null && ay >= 0 ? { ayudas: ay } : {}) };
    });
    return { hijos: xs.filter((h) => h.etapa || Object.keys(h.gastos).length), mal };
  };
  return { nodo, pintar, leer: leerHijos };
}

/** Una fila por año: si se aplicó y, si queda algo pendiente, los importes para calcularlo. */
function revision(d: Deduccion, anio: Anio) {
  const k = clave(d.regla, anio);
  const id = `rev-${k.replace(/[^\w-]/g, '_')}`;
  const lista = elegir(Object.entries(MARCAS), marcaDe(anotaciones, d.regla, anio));
  lista.id = id;
  lista.setAttribute('aria-label', `${d.nombre}: ¿la aplicaste en ${anio}?`);
  lista.setAttribute('aria-describedby', `${id}-ayuda`);
  const delAnio = ultimos.find((a) => a.anio === anio)!;
  const x = reglaDe(delAnio.resultados.find((r) => r.regla === d.regla)!, anio);
  const previo = anotaciones[k];
  const choca = incompatiblesDe(d.regla, delAnio).length > 0;
  const importe = campoEuros('120,50', previo?.importe);
  const campo = el('label', 'importe', 'Importe que declaraste, en euros', importe);
  const caso = elegir([['', 'Elige una opción'], ...(x?.casos ?? []).map((c): [string, string] => [c.id, c.nombre])], previo?.caso);
  const gasto = campoEuros('4.800,00', previo?.gasto);
  const proporcional = x?.regla.reparto === 'proporcional';
  const otro = campoEuros('1.800,00', previo?.gastoOtro);
  const campoOtro = el('label', 'importe', 'Gasto atribuido al otro progenitor, en euros', otro);
  const unidades = elegir([['', 'Elige una opción'], ...numeros(1, x?.regla.maxUnidades ?? MAX_UNIDADES, String)], previo?.unidades?.toString());
  const meses = elegir(mesesDe(x?.regla.maxMeses ?? 12), previo?.meses?.toString());
  const mas = x?.regla.extra?.anios.includes(anio) ? x.regla.extra : null;
  const extra = elegir([['', 'Ninguno'], ...numeros(1, MAX_UNIDADES, String)], previo?.extra?.toString());
  const aparte = x?.regla.suma?.anios.includes(anio) ? x.regla.suma : null;
  const suma = campoEuros('0', previo?.suma);
  const resta = campoEuros('0', previo?.resta);
  const quita = x?.regla.resta?.texto ?? (x?.regla.ayudas === 'total' ? 'Becas y ayudas para lo mismo' : null);
  const campoResta = el('label', 'importe', `${quita}, en euros (0 si no hubo)`, resta);
  const casoElegido = () => (x?.casos.length === 1 ? x.casos[0] : x?.casos.find((c) => c.id === caso.value));
  const hijos = x?.regla.tipo === 'hijos' ? camposHijos(x.regla, casoElegido, previo?.hijos ?? [], () => cambiar()) : null;
  const escrito: Record<string, string> = Object.fromEntries(Object.entries(previo?.gastos ?? {}).map(([c, v]) => [c, enTexto(v)]));
  const conceptos = el('div', 'conceptos');
  /** Los campos que dependen del caso elegido. */
  const segunCaso = () => {
    hijos?.pintar();
    if (x?.regla.tipo === 'escala') conceptos.replaceChildren(...camposConceptos(casoElegido()?.conceptos ?? [], escrito, () => cambiar()));
    campoResta.hidden = !!x?.regla.resta?.caso && x.regla.resta.caso !== casoElegido()?.id;
  };
  const entre = elegir([['', 'No lo sé'], ['1', 'Solo yo, o en conjunta'], ...numeros(2, proporcional ? 2 : MAX_ENTRE, (n) => `Entre ${n}`)], previo?.entre?.toString());
  /** Solo se pregunta lo que esta regla necesita. */
  const datos = el('div', 'datos',
    ...(x && x.casos.length > 1 ? [el('label', 'importe', 'Tu caso', caso)] : []),
    ...(x?.regla.gasto ? [el('label', 'importe', `${x.regla.gasto}, en euros`, gasto)] : []),
    ...(hijos ? [hijos.nodo] : []),
    ...(x?.regla.tipo === 'escala' ? [conceptos] : []),
    ...(x?.regla.unidad ? [el('label', 'importe', x.regla.unidad, unidades)] : []),
    ...(x?.regla.meses ? [el('label', 'importe', x.regla.meses, meses)] : []),
    ...(mas ? [el('label', 'importe', mas.texto, extra)] : []),
    ...(aparte ? [el('label', 'importe', `${aparte.texto}, en euros (0 si no hubo)`, suma)] : []),
    ...(quita ? [campoResta] : []),
    ...(x?.regla.reparto ? [el('label', 'importe', 'Personas con derecho a ella', entre),
      ...(proporcional ? [campoOtro, el('p', 'ayuda', 'En conjunta, indica el gasto total. En individuales, separad los gastos que corresponden a cada uno. Si se pagaron con dinero ganancial, revisad el reparto por mitades en la ficha oficial.')] : []),
      ...(x.regla.reparto !== 'limite' && x.regla.reparto !== 'proporcional' && x.regla.tipo !== 'fija' ? [el('p', 'ayuda', 'Si la repartís, escribe lo que pagasteis entre todos, no solo tu parte.')] : [])] : []));
  const cuenta = el('div', 'cuenta');
  cuentas.set(k, cuenta);
  const ayuda = el('p', 'ayuda');
  ayuda.id = `${id}-ayuda`;
  const poner = () => {
    const m = lista.value as Marca;
    campo.hidden = m !== 'parte' && !(m === 'si' && choca);
    datos.hidden = !datos.childElementCount || (m !== 'parte' && m !== 'no');
    const declarado = leer(importe);
    const pagado = leer(gasto);
    campoOtro.hidden = !proporcional || entre.value !== '2';
    const pagadoOtro = campoOtro.hidden ? null : leer(otro);
    const restado = leer(resta);
    const sumado = leer(suma);
    const deHijos = hijos?.leer();
    const porConceptos = importes(Object.fromEntries((casoElegido()?.conceptos ?? []).map((c) => [c.id, escrito[c.id] ?? ''])));
    const mal = (!campo.hidden && Number.isNaN(declarado)) || (!datos.hidden && ([pagado, pagadoOtro, restado, sumado].some(Number.isNaN) || deHijos?.mal || porConceptos.mal));
    ayuda.replaceChildren(...(mal ? ['Escribe el importe así: 1.120,50'] : consejo(d, anio, m)));
    const a: Anotacion = { marca: m };
    if (!campo.hidden && declarado !== null && !Number.isNaN(declarado)) a.importe = declarado;
    if (!datos.hidden) {
      if (pagado !== null && !Number.isNaN(pagado)) a.gasto = pagado;
      if (pagadoOtro !== null && !Number.isNaN(pagadoOtro)) a.gastoOtro = pagadoOtro;
      if (caso.value) a.caso = caso.value;
      if (unidades.value) a.unidades = Number(unidades.value);
      if (entre.value) a.entre = Number(entre.value);
      if (meses.value) a.meses = Number(meses.value);
      if (extra.value) a.extra = Number(extra.value);
      if (quita && !campoResta.hidden && restado !== null && !Number.isNaN(restado)) a.resta = restado;
      if (sumado !== null && !Number.isNaN(sumado)) a.suma = sumado;
      if (deHijos?.hijos.length) a.hijos = deHijos.hijos;
      if (Object.keys(porConceptos.gastos).length) a.gastos = porConceptos.gastos;
    }
    if (m === 'nose') delete anotaciones[k];
    else anotaciones[k] = a;
  };
  function cambiar() { poner(); recuento(); alAnotar(); }
  segunCaso();
  poner();
  lista.addEventListener('change', () => {
    cambiar();
    const { total } = contar(ultimos, anotaciones);
    porId('aviso-accion').textContent = `Pendientes: ${total.pendientes}. Sin mirar: ${total.sinComprobar}.`;
  });
  importe.addEventListener('input', cambiar);
  gasto.addEventListener('input', cambiar);
  otro.addEventListener('input', cambiar);
  resta.addEventListener('input', cambiar);
  suma.addEventListener('input', cambiar);
  caso.addEventListener('change', () => { segunCaso(); cambiar(); });
  for (const c of [unidades, entre, meses, extra]) c.addEventListener('change', cambiar);
  return el('li', '', el('div', 'fila', anioDe(anio), lista), campo, datos, cuenta, ayuda);
}

function tarjeta(d: Deduccion) {
  const bloques = juntar(d.tramos);
  const li = el('li', 'deduccion',
    el('p', 'ambito', nombreAmbito(d.ambito)), el('h2', '', d.nombre),
    el('p', 'anios-de', ...d.tramos.flatMap((t) => t.anios).sort().map(anioDe)),
    ...bloques.map((b) => bloque(d.regla, b, bloques.length === 1)));
  li.append(el('h3', '', '¿La aplicaste en tu declaración?'), el('ul', 'revision', ...d.tramos.flatMap((t) => t.anios).sort().map((a) => revision(d, a))));
  if (d.fichas.length) {
    const p = el('p', 'fichas', d.fichas.length === 1 ? 'Ficha oficial: ' : 'Fichas oficiales: ');
    d.fichas.forEach(([anio, url], i) => {
      if (i) p.append(', ');
      const a = enlace(String(anio), url);
      a.setAttribute('aria-label', `Ficha oficial de ${d.nombre}, ${anio}`);
      p.append(a);
    });
    li.append(p);
  }
  return li;
}

function avisar(boton: HTMLButtonElement, texto: string) {
  const antes = boton.dataset.texto ?? (boton.dataset.texto = boton.textContent ?? '');
  boton.textContent = texto;
  porId('aviso-accion').textContent = texto;
  setTimeout(() => { boton.textContent = antes; }, 2500);
}

function descargar(nombre: string, tipo: string, contenido: string) {
  const url = URL.createObjectURL(new Blob([contenido], { type: `${tipo};charset=utf-8` }));
  const a = el('a');
  a.href = url;
  a.download = nombre;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

async function copiar(texto: string, boton: HTMLButtonElement) {
  try {
    await navigator.clipboard.writeText(texto);
    avisar(boton, 'Copiado');
  } catch {
    // Sin permiso o en navegadores antiguos: se deja el texto seleccionado para copiarlo a mano.
    const caja = porId<HTMLTextAreaElement>('texto-copia');
    caja.value = texto;
    caja.hidden = false;
    caja.focus();
    caja.select();
    avisar(boton, 'Selecciona y copia');
  }
}

/** Una hoja por declaración: cuánto queda, cuántas hay que mirar y cómo se corrige. La del plazo más próximo se destaca. */
function hoja(a: ResultadoAnio, hoy: string, proxima: boolean) {
  const n = a.resultados.filter((r) => r.estado !== 'no').length;
  const s = el('div', 'cuerpo', el('p', 'cuantas', `${n} ${n === 1 ? 'deducción' : 'deducciones'}`));
  const li = el('li', `hoja copia-${a.anio}${proxima ? ' proxima' : ''}`, el('p', 'renta', `Renta ${a.anio}`), s);
  const como = el('p', '', enlace(`Cómo se pide: ${COMO[a.anio].nombre}`, COMO[a.anio].url));
  como.append(' · ', enlace('Guía paso a paso', GUIA[a.anio]));
  if (!a.abierto) {
    s.append(el('p', '', el('strong', '', `La fecha orientativa (${fechaLarga(a.caduca)}) ya pasó`), `. ${VENCIDO}`), como);
    return li;
  }
  const calendario = el('button', 'enlace', 'Avisarme en mi calendario');
  calendario.type = 'button';
  calendario.setAttribute('aria-label', `Avisarme en mi calendario del plazo de la Renta ${a.anio}`);
  calendario.addEventListener('click', () => descargar(`plazo-renta-${a.anio}.ics`, 'text/calendar', recordatorio(a.anio, a.caduca, new Date())));
  s.append(el('p', '', el('strong', '', quedan(hoy, a.caduca)), `, fecha orientativa: ${fechaLarga(a.caduca)}. ${AVISO_PLAZO}`),
    como, calendario);
  return li;
}

let ultimos: ResultadoAnio[] = [];
let declaraciones: Declaraciones = {};
/** Los topes de la declaración han cambiado: solo hay que rehacer las cuentas. */
export function ponerDeclaraciones(ds: Declaraciones) {
  declaraciones = ds;
  recuento();
}
/** La línea de cálculo de cada deducción y año: anotar una puede cambiar la de otra incompatible. */
const cuentas = new Map<string, HTMLElement>();
/** Lo mismo que la tabla de debajo, a la vista: una barra por Renta, en la misma escala. Los lectores de pantalla usan la tabla. */
function barras(filas: Fila[]) {
  const tope = Math.max(0, ...filas.map((f) => f.calculada + f.condicionada));
  porId('barras').hidden = !tope;
  const trozo = (clase: string, v: number, texto: string) => {
    const b = el('i', clase);
    b.style.width = `${v / tope * 100}%`;
    b.title = `${texto}: ${euros(v)}`;
    return b;
  };
  porId('barras-anios').replaceChildren(...(tope ? filas : []).map((f) => el('div', 'barra-anio', el('span', '', String(f.anio)),
    el('div', 'pista',
      ...(f.calculada ? [trozo('calculada', f.calculada, `Renta ${f.anio}, calculado`)] : []),
      ...(f.condicionada ? [trozo('condicionada', f.condicionada, `Renta ${f.anio}, condicionado`)] : [])),
    el('b', '', euros(f.calculada + f.condicionada)))));
}
/** Tabla por años de lo detectado, lo aplicado y lo que falta. */
function recuento() {
  const { filas, total } = contar(ultimos, anotaciones);
  const fila = (nombre: string, c: Cuenta) => {
    const th = el('th', '', nombre);
    th.scope = 'row';
    return el('tr', '', th, ...[c.detectadas, c.aplicadas, c.pendientes, c.sinComprobar].map((n) => el('td', '', String(n))));
  };
  porId('recuento').replaceChildren(...filas.map((f) => fila(String(f.anio), f)), ...(filas.length > 1 ? [fila('Total', total)] : []));
  const r = revisar(ultimos, anotaciones, declaraciones);
  for (const [k, p] of cuentas) {
    const l = r.lineas[k];
    p.hidden = !l;
    p.className = `cuenta ${l?.nivel ?? ''}`;
    p.replaceChildren(...(l ? [el('p', '', el('strong', '', `${NIVEL[l.nivel]}.`), ` ${l.texto}`), ...(l.avisos.length ? [el('ul', '', ...l.avisos.map((x) => el('li', '', x)))] : [])] : []));
  }
  porId('ahorro').hidden = !r.filas.length;
  const importes = (nombre: string, calculada: number, condicionada: number, sin: number) => {
    const th = el('th', '', nombre);
    th.scope = 'row';
    return el('tr', '', th, el('td', '', euros(calculada)), el('td', '', euros(condicionada)), el('td', '', String(sin)));
  };
  porId('ahorro-anios').replaceChildren(
    ...r.filas.map((f) => importes(String(f.anio), f.calculada, f.condicionada, f.sin)),
    ...(r.filas.length > 1 ? [importes('Total', r.total.calculada, r.total.condicionada, r.pendientes - r.calculadas)] : []));
  barras(r.filas);
  const altas = mayores(ultimos, r.lineas);
  porId('mayores').hidden = altas.length < 2;
  porId('lista-mayores').replaceChildren(...altas.map((m) => el('li', '', `${m.nombre}, Renta ${m.anio}: `, el('strong', '', `hasta ${euros(m.importe)}`), m.nivel === 'condicionada' ? ', condicionada' : '')));
  const docs = papeles(ultimos, anotaciones);
  porId('papeles').hidden = !docs.length;
  porId('lista-papeles').replaceChildren(...docs.map((p) => el('li', '', el('strong', '', `${p.documento}. `), `Para ${p.para.map((x) => `«${x.nombre}» (${enumerar(x.anios)})`).join('; ')}.`)));
  porId('ahorro-avisos').replaceChildren(
    ...avisosCuota(r.filas).map((t) => el('p', '', t)),
    el('p', 'ayuda', `Son importes máximos. Lo condicionado puede quedar en menos, o en nada. ${LIMITES}`));
}
/** `notas` se modifica al anotar; `avisarCambio` se llama después, para guardarlo si se ha pedido. */
export function pintar(anios: ResultadoAnio[], notas: Anotaciones, hechos: Cumplidos, ds: Declaraciones, datos: () => Contexto, avisarCambio: () => void) {
  cumplidos = hechos;
  contexto = datos;
  declaraciones = ds;
  ultimos = anios;
  anotaciones = notas;
  alAnotar = avisarCambio;
  cuentas.clear();
  const { mirar, descartadas } = porDeduccion(anios);
  const n = mirar.length;
  const conAlgo = ANIOS.filter((a) => utiles(anios).some((r) => r.anio === a));
  porId('titulo-resultado').textContent = n
    ? `Tienes ${n} ${n === 1 ? 'deducción' : 'deducciones'} que mirar`
    : 'No hemos encontrado nada que mirar';
  porId('entrada-resultado').textContent = n
    ? `En ${conAlgo.length === 1 ? 'la Renta de' : `${conAlgo.length} Rentas:`} ${enumerar(conAlgo)}. ${n === 1 ? 'Tiene' : 'Tienen'} que ver con lo que has contado, pero puede que ya ${n === 1 ? 'la' : 'las'} aplicaras o que falte algún requisito.`
    : 'No hemos detectado coincidencias con tus respuestas en los ejercicios revisados. Puedes consultar la cobertura en Comunidades y en Reglas.';
  porId('con-resultado').hidden = porId('con-revision').hidden = !n;
  // Si los ingresos lo descartan todo, el campo sigue ahí para poder corregirlos.
  porId('afinar').hidden = !n && !descartadas.length;
  porId('titulo-lista').hidden = n < 2;
  porId('nota-recuento').hidden = conAlgo.length < 2;
  // Los años sin nada no gastan una hoja: basta una línea.
  const vacios = anios.filter((a) => !conAlgo.includes(a.anio));
  const mudos = vacios.filter((a) => !a.aviso).map((a) => a.anio);
  const nada = [...(mudos.length ? [`En ${enumerar(mudos)} no ha salido nada que mirar.`] : []), ...vacios.flatMap((a) => (a.aviso ? [`Renta ${a.anio}: ${a.aviso}`] : []))];
  porId('nada-que-mirar').textContent = nada.join(' ');
  porId('nada-que-mirar').hidden = !nada.length;
  const proxima = conAlgo.find((a) => anios.some((x) => x.anio === a && x.abierto));
  porId('hojas').replaceChildren(...anios.filter((a) => conAlgo.includes(a.anio)).map((a) => hoja(a, hoyLocal(), a.anio === proxima)));
  porId('deducciones').replaceChildren(...mirar.map(tarjeta));
  recuento();
  porId('descartadas').hidden = !descartadas.length;
  porId('titulo-descartadas').textContent = `Por qué se han descartado (${descartadas.length})`;
  porId('lista-descartadas').replaceChildren(...descartadas.map((d) => el('li', '', el('strong', '', `${d.nombre}, ${enumerar(d.anios)}. `), d.motivo,
    ...d.fichas.flatMap(([anio, url]) => [' ', enlace(`Ficha oficial de ${anio}`, url)]))));
  porId('texto-copia').hidden = true;
  return n;
}

porId('imprimir').addEventListener('click', () => window.print());
porId('para-asesor').addEventListener('click', async (e) => {
  const boton = e.currentTarget as HTMLButtonElement;
  try {
    const normas = (await import('../data/normas.json')).default as Normas;
    descargar('deducciones-por-revisar.html', 'text/html', informeAsesor(ultimos, anotaciones, declaraciones, cumplidos, contexto(), normas));
    avisar(boton, 'Descargado');
  } catch { avisar(boton, 'No se ha podido crear'); }
});
porId('copiar').addEventListener('click', (e) => void copiar(resumen(ultimos, anotaciones, declaraciones), e.currentTarget as HTMLButtonElement));
// En papel no se puede desplegar nada: se abre todo y luego se deja como estaba.
let cerrados: HTMLDetailsElement[] = [];
addEventListener('beforeprint', () => {
  cerrados = [...document.querySelectorAll<HTMLDetailsElement>('#deducciones details:not([open]), #papeles:not([open])')];
  for (const d of cerrados) d.open = true;
});
addEventListener('afterprint', () => { for (const d of cerrados) d.open = false; });
