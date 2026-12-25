import { ANIOS, type Anio } from '../data/madrid.ts';
import { frases, incompatiblesDe, LIMITES, NIVEL, reglaDe, revisar } from '../lib/ahorro.ts';
import { casilla, COMO, ETIQUETA, GUIA, fechaLarga, nombreAmbito, porDeduccion, quedan, recordatorio, resumen, utiles, VENCIDO, VER, type Deduccion, type Tramo } from '../lib/informe.ts';
import { enumerar, type ResultadoAnio } from '../lib/motor.ts';
import { leerImporte } from '../lib/importe.ts';
import { MARCAS, MAX_ENTRE, MAX_UNIDADES, clave, contar, marcaDe, type Anotacion, type Anotaciones, type Cuenta, type Marca } from '../lib/seguimiento.ts';
import { el, enlace, hoyLocal, porId } from './dom.ts';

const anioDe = (a: Anio) => el('span', `anio copia-${a}`, String(a));

/** Años con la misma respuesta. Si entre ellos cambia algún requisito, hay una lista por cada versión. */
function bloque(ts: Tramo[], solo: boolean) {
  const t = ts[0]!;
  const s = el('div', 'tramo');
  if (!solo) s.append(el('h3', '', enumerar(ts.flatMap((x) => x.anios))));
  s.append(el('p', `estado ${t.estado}`, ETIQUETA[t.estado]));
  if (t.maximo) s.append(el('p', 'cuantia', t.maximo));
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
    s.append(el('details', '',
      el('summary', '', `Qué tienes que comprobar${listas.size > 1 ? ` en ${enumerar(anios)}` : ''} (${comprobar.length})`),
      el('ul', '', ...comprobar.map((c) => el('li', '', c)))));
  return s;
}
const juntar = (ts: Tramo[]) => {
  const m = new Map<string, Tramo[]>();
  for (const t of ts) { const k = JSON.stringify([t.estado, t.maximo, t.motivo, t.nota]); m.set(k, [...(m.get(k) ?? []), t]); }
  return [...m.values()];
};

let anotaciones: Anotaciones = {};
let alAnotar = () => {};

/** Qué hacer según lo respondido. Ni una casilla vacía da derecho, ni una rellena prueba que se aplicara entera. */
function consejo(d: Deduccion, anio: Anio, m: Marca): (Node | string)[] {
  if (m === 'si') return ['No cuenta como pendiente. Si el importe te parece bajo para lo que pagaste, elige «La apliqué en parte».'];
  if (m === 'no') return ['Queda pendiente. Antes de pedirla, comprueba que cumples los requisitos.'];
  const c = casilla(d.regla, anio);
  const donde = c
    ? [`${c.startsWith('casillas') ? 'las' : 'la'} `, el('strong', '', c), ` de tu declaración de ${anio}`]
    : [`el apartado de deducciones de tu declaración de ${anio}`];
  return m === 'parte'
    ? ['Queda pendiente la diferencia. El importe está en ', ...donde, '.']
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
  const unidades = elegir([['', 'Elige una opción'], ...numeros(1, MAX_UNIDADES, String)], previo?.unidades?.toString());
  const entre = elegir([['', 'No lo sé'], ['1', 'Solo yo, o en conjunta'], ...numeros(2, MAX_ENTRE, (n) => `Entre ${n}`)], previo?.entre?.toString());
  /** Solo se pregunta lo que esta regla necesita. */
  const datos = el('div', 'datos',
    ...(x && x.casos.length > 1 ? [el('label', 'importe', 'Tu caso', caso)] : []),
    ...(x?.regla.tipo === 'porcentaje' ? [el('label', 'importe', `${x.regla.gasto}, en euros`, gasto)] : []),
    ...(x?.regla.unidad ? [el('label', 'importe', x.regla.unidad, unidades)] : []),
    ...(x?.regla.reparto ? [el('label', 'importe', 'Personas con derecho a ella', entre)] : []));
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
    const mal = (!campo.hidden && Number.isNaN(declarado)) || (!datos.hidden && Number.isNaN(pagado));
    ayuda.replaceChildren(...(mal ? ['Escribe el importe así: 1.120,50'] : consejo(d, anio, m)));
    const a: Anotacion = { marca: m };
    if (!campo.hidden && declarado !== null && !Number.isNaN(declarado)) a.importe = declarado;
    if (!datos.hidden) {
      if (pagado !== null && !Number.isNaN(pagado)) a.gasto = pagado;
      if (caso.value) a.caso = caso.value;
      if (unidades.value) a.unidades = Number(unidades.value);
      if (entre.value) a.entre = Number(entre.value);
    }
    if (m === 'nose') delete anotaciones[k];
    else anotaciones[k] = a;
  };
  poner();
  const cambiar = () => { poner(); recuento(); alAnotar(); };
  lista.addEventListener('change', () => {
    cambiar();
    const { total } = contar(ultimos, anotaciones);
    porId('aviso-accion').textContent = `Pendientes: ${total.pendientes}. Sin mirar: ${total.sinComprobar}.`;
  });
  importe.addEventListener('input', cambiar);
  gasto.addEventListener('input', cambiar);
  for (const c of [caso, unidades, entre]) c.addEventListener('change', cambiar);
  return el('li', '', el('div', 'fila', anioDe(anio), lista), campo, datos, cuenta, ayuda);
}

function tarjeta(d: Deduccion) {
  const bloques = juntar(d.tramos);
  const li = el('li', 'deduccion',
    el('p', 'ambito', nombreAmbito(d.ambito)), el('h2', '', d.nombre),
    el('p', 'anios-de', ...d.tramos.flatMap((t) => t.anios).sort().map(anioDe)),
    ...bloques.map((b) => bloque(b, bloques.length === 1)));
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

function descargarRecordatorio(anio: Anio, caduca: string) {
  const url = URL.createObjectURL(new Blob([recordatorio(anio, caduca, new Date())], { type: 'text/calendar;charset=utf-8' }));
  const a = el('a');
  a.href = url;
  a.download = `plazo-renta-${anio}.ics`;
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

/** Una hoja por declaración: cuánto queda, cuántas hay que mirar y cómo se corrige. */
function hoja(a: ResultadoAnio, hoy: string) {
  const n = a.resultados.filter((r) => r.estado !== 'no').length;
  const s = el('li', `hoja copia-${a.anio}`,
    el('p', 'renta', `Renta ${a.anio}`),
    el('p', 'cuantas', n ? `${n} ${n === 1 ? 'deducción' : 'deducciones'}` : 'Nada que mirar'));
  if (!n) { if (a.aviso) s.append(el('p', '', a.aviso)); return s; }
  const como = el('p', '', enlace(`Cómo se pide: ${COMO[a.anio].nombre}`, COMO[a.anio].url));
  como.append(' · ', enlace('Guía paso a paso', GUIA[a.anio]));
  if (!a.abierto) {
    s.append(el('p', '', el('strong', '', 'El plazo general ha terminado'), `, el ${fechaLarga(a.caduca)}. ${VENCIDO}`), como);
    return s;
  }
  const calendario = el('button', 'enlace', 'Avisarme en mi calendario');
  calendario.type = 'button';
  calendario.setAttribute('aria-label', `Avisarme en mi calendario del plazo de la Renta ${a.anio}`);
  calendario.addEventListener('click', () => descargarRecordatorio(a.anio, a.caduca));
  s.append(el('p', '', el('strong', '', quedan(hoy, a.caduca)), `, hasta el ${fechaLarga(a.caduca)}`),
    como, calendario);
  return s;
}

let ultimos: ResultadoAnio[] = [];
/** La línea de cálculo de cada deducción y año: anotar una puede cambiar la de otra incompatible. */
const cuentas = new Map<string, HTMLElement>();
/** Tabla por años de lo detectado, lo aplicado y lo que falta. */
function recuento() {
  const { filas, total } = contar(ultimos, anotaciones);
  const fila = (nombre: string, c: Cuenta) => {
    const th = el('th', '', nombre);
    th.scope = 'row';
    return el('tr', '', th, ...[c.detectadas, c.aplicadas, c.pendientes, c.sinComprobar].map((n) => el('td', '', String(n))));
  };
  porId('recuento').replaceChildren(...filas.map((f) => fila(String(f.anio), f)), ...(filas.length > 1 ? [fila('Total', total)] : []));
  const r = revisar(ultimos, anotaciones);
  for (const [k, p] of cuentas) {
    const l = r.lineas[k];
    p.hidden = !l;
    p.className = `cuenta ${l?.nivel ?? ''}`;
    p.replaceChildren(...(l ? [el('p', '', el('strong', '', `${NIVEL[l.nivel]}.`), ` ${l.texto}`), ...(l.avisos.length ? [el('ul', '', ...l.avisos.map((x) => el('li', '', x)))] : [])] : []));
  }
  const fs = frases(r);
  porId('ahorro').hidden = !fs.length;
  porId('ahorro').replaceChildren(...fs.map((f) => el('p', '', f)), el('p', 'ayuda', LIMITES));
}
/** `notas` se modifica al anotar; `avisarCambio` se llama después, para guardarlo si se ha pedido. */
export function pintar(anios: ResultadoAnio[], notas: Anotaciones, avisarCambio: () => void) {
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
    ? `En ${conAlgo.length === 1 ? 'la Renta' : 'las Rentas'} de ${enumerar(conAlgo)}. ${n === 1 ? 'Tiene' : 'Tienen'} que ver con lo que has contado, pero puede que ya ${n === 1 ? 'la' : 'las'} aplicaras o que falte algún requisito.`
    : 'Con lo que has marcado no encaja ninguna. En Comunidades y en Reglas puedes ver todas las que miramos.';
  porId('con-resultado').hidden = !n;
  porId('hojas').replaceChildren(...anios.map((a) => hoja(a, hoyLocal())));
  porId('deducciones').replaceChildren(...mirar.map(tarjeta));
  recuento();
  porId('descartadas').hidden = !descartadas.length;
  porId('titulo-descartadas').textContent = `Descartadas (${descartadas.length})`;
  porId('lista-descartadas').replaceChildren(...descartadas.map((d) => el('li', '', el('strong', '', `${d.nombre}, ${enumerar(d.anios)}. `), d.motivo)));
  porId('texto-copia').hidden = true;
  return n;
}

porId('imprimir').addEventListener('click', () => window.print());
porId('copiar').addEventListener('click', (e) => void copiar(resumen(ultimos, anotaciones), e.currentTarget as HTMLButtonElement));
// En papel no se puede desplegar nada: se abre todo y luego se deja como estaba.
let cerrados: HTMLDetailsElement[] = [];
addEventListener('beforeprint', () => {
  cerrados = [...document.querySelectorAll<HTMLDetailsElement>('#deducciones details:not([open])')];
  for (const d of cerrados) d.open = true;
});
addEventListener('afterprint', () => { for (const d of cerrados) d.open = false; });
