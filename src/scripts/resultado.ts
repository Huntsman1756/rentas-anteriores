import { ANIOS, type Anio } from '../data/madrid.ts';
import { casilla, COMO, ETIQUETA, GUIA, fechaLarga, nombreAmbito, porDeduccion, quedan, recordatorio, resumen, utiles, VENCIDO, type Deduccion, type Tramo } from '../lib/informe.ts';
import { enumerar, type ResultadoAnio } from '../lib/motor.ts';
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

function tarjeta(d: Deduccion) {
  const bloques = juntar(d.tramos);
  const li = el('li', 'deduccion',
    el('p', 'ambito', nombreAmbito(d.ambito)), el('h2', '', d.nombre),
    el('p', 'anios-de', ...d.tramos.flatMap((t) => t.anios).sort().map(anioDe)),
    ...bloques.map((b) => bloque(b, bloques.length === 1)));
  for (const anio of d.tramos.flatMap((t) => t.anios).sort()) {
    const c = casilla(d.regla, anio);
    if (c) li.append(el('p', '', `¿Ya la aplicaste en ${anio}? Mira si hay un importe en `, el('strong', '', `${c.startsWith('casillas') ? 'las' : 'la'} ${c}`), ' de aquella declaración.'));
  }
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
  const guia = GUIA[a.anio];
  if (guia) como.append(' · ', enlace('Guía paso a paso', guia));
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

let ultimo = '';
export function pintar(anios: ResultadoAnio[]) {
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
  porId('descartadas').hidden = !descartadas.length;
  porId('titulo-descartadas').textContent = `Descartadas (${descartadas.length})`;
  porId('lista-descartadas').replaceChildren(...descartadas.map((d) => el('li', '', el('strong', '', `${d.nombre}, ${enumerar(d.anios)}. `), d.motivo)));
  porId('texto-copia').hidden = true;
  ultimo = resumen(anios);
  return n;
}

porId('imprimir').addEventListener('click', () => window.print());
porId('copiar').addEventListener('click', (e) => void copiar(ultimo, e.currentTarget as HTMLButtonElement));
// En papel no se puede desplegar nada: se abre todo y luego se deja como estaba.
let cerrados: HTMLDetailsElement[] = [];
addEventListener('beforeprint', () => {
  cerrados = [...document.querySelectorAll<HTMLDetailsElement>('#deducciones details:not([open])')];
  for (const d of cerrados) d.open = true;
});
addEventListener('afterprint', () => { for (const d of cerrados) d.open = false; });
