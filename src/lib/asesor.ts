// Informe para llevar al asesor fiscal: un documento suelto, que se crea en el navegador y no se envía a ningún sitio.
// Cada resultado lleva de dónde sale: norma, ficha del ejercicio, casilla, cuenta y requisitos que faltan por comprobar.
import { nombreComunidad, type Residencia } from '../data/comunidades.ts';
import { ANIOS, type Anio } from '../data/madrid.ts';
import { avisosCuota, frases, LIMITES, NIVEL, revisar, type Declaraciones } from './ahorro.ts';
import { AVISO_PLAZO, casilla, COMO, documentos, ETIQUETA, fechaLarga, nombreAmbito, porDeduccion, VENCIDO } from './informe.ts';
import { enumerar, euros, type Hijo, type Ingresos, type ResultadoAnio } from './motor.ts';
import { clave, contar, MARCAS, marcaDe, type Anotaciones, type Cumplidos } from './seguimiento.ts';

/** Lo que la persona ha contado, para que se pueda contrastar. Sin nombre ni NIF: no se piden. */
export interface Contexto {
  fecha: string;
  donde: Residencia;
  nacimiento: number | null;
  hijos: Hijo[];
  situaciones: { texto: string; anios: Anio[] }[];
  ingresos: Partial<Record<Anio, Ingresos>>;
}
/** Texto de la normativa → deducciones y años que la citan. */
export type Normas = Record<string, string[]>;

const e = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const lista = (xs: string[], clase = '') => (xs.length ? `<ul${clase ? ` class="${clase}"` : ''}>${xs.map((x) => `<li>${x}</li>`).join('')}</ul>` : '');
const fila = (celdas: string[]) => `<tr>${celdas.map((c, i) => (i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`)).join('')}</tr>`;
const tabla = (cabecera: string[], filas: string[][]) => `<table><thead><tr>${cabecera.map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${filas.map(fila).join('')}</tbody></table>`;
const enlace = (url: string, texto: string) => `<a href="${e(url)}">${e(texto)}</a>`;

const ESTILO = `:root{color-scheme:light;background:#fff}body{font:15px/1.45 system-ui,sans-serif;color:#15173f;max-width:52rem;margin:2rem auto;padding:0 1rem}h1{font-size:1.6rem}h2{font-size:1.25rem;margin-top:2rem;border-bottom:2px solid #262a83;padding-bottom:.2rem}h3{font-size:1.05rem;margin:0 0 .3rem}table{border-collapse:collapse;width:100%;margin:.6rem 0}th,td{border:1px solid #c9cce2;padding:.35rem .5rem;text-align:left;vertical-align:top}thead th{background:#f1f2fa}section.d{border:1px solid #c9cce2;padding:.8rem 1rem;margin:.8rem 0;break-inside:avoid}p{margin:.35rem 0}ul{margin:.3rem 0;padding-left:1.2rem}ul.req{list-style:none;padding-left:0}a{color:#262a83;overflow-wrap:anywhere}.aviso{background:#fff6d6;padding:.6rem .8rem}@media print{body{margin:0;max-width:none}h2{break-after:avoid}h2+p{break-inside:avoid}a{color:#000}.aviso{border:1px solid #15173f}}`;

export function informeAsesor(anios: ResultadoAnio[], as: Anotaciones, ds: Declaraciones, cumplidos: Cumplidos, x: Contexto, normas: Normas): string {
  const r = revisar(anios, as, ds);
  const norma = new Map(Object.entries(normas).flatMap(([t, ks]) => ks.map((k) => [k, t] as const)));
  const { filas } = contar(anios, as);
  const { descartadas } = porDeduccion(anios);

  const datos: string[][] = [];
  const vive = Map.groupBy(ANIOS, (a) => x.donde[a] ?? '');
  datos.push(['Residencia fiscal', [...vive].map(([c, xs]) => `${e(nombreComunidad(c))} (${enumerar(xs)})`).join('; ')]);
  datos.push(['Año de nacimiento', x.nacimiento === null ? 'No indicado' : String(x.nacimiento)]);
  if (x.hijos.length) datos.push(['Hijos', x.hijos.map((h) => `${h.nacimiento}${h.adopcion ? ` (adopción en ${h.adopcion})` : ''}`).join('; ')]);
  for (const a of ANIOS) {
    const i = x.ingresos[a], d = ds[a];
    const xs = [
      ...(i?.modalidad ? [`declaración ${i.modalidad}`] : []),
      ...(i?.base != null ? [`0435 + 0460: ${euros(i.base)}`] : []),
      ...(i?.baseFamilia != null ? [`misma suma de la unidad familiar: ${euros(i.baseFamilia)}`] : []),
      ...(i?.miembros != null ? [`miembros: ${i.miembros}`] : []),
      ...(d?.base !== undefined ? [`0500 + 0510: ${euros(d.base)}`] : []), ...(d?.integra !== undefined ? [`0546: ${euros(d.integra)}`] : []),
      ...(d?.estatal !== undefined ? [`0570: ${euros(d.estatal)}`] : []), ...(d?.autonomica !== undefined ? [`0571: ${euros(d.autonomica)}`] : []),
    ];
    if (xs.length) datos.push([`Declaración de ${a}`, e(xs.join('; '))]);
  }

  const resumen = filas.map((f) => {
    const a = anios.find((y) => y.anio === f.anio)!, c = r.filas.find((y) => y.anio === f.anio);
    return [`Renta ${f.anio}`, `${fechaLarga(a.caduca)}${a.abierto ? '' : ' (pasada)'}`, COMO[f.anio].nombre, `Pendientes: ${f.pendientes}. Sin mirar: ${f.sinComprobar}. Aplicadas: ${f.aplicadas}.`, c ? `Calculado: ${euros(c.calculada)}. Condicionado: ${euros(c.condicionada)}. Sin calcular: ${c.sin}.` : 'Sin cuentas'];
  });

  const porAnio = anios.map((a) => {
    const todas = a.resultados.filter((y) => y.estado !== 'no');
    const ya = todas.filter((y) => marcaDe(as, y.regla, a.anio) === 'si');
    const fichas = todas.filter((y) => !ya.includes(y)).map((y) => {
      const k = clave(y.regla, a.anio), n = as[k], l = r.lineas[k], ok = cumplidos[k] ?? [];
      const c = casilla(y.regla, a.anio), ley = norma.get(`${y.regla}-${a.anio}`);
      const faltan = y.comprobar.filter((t) => !ok.includes(t)).length;
      return `<section class="d"><h3>${e(y.nombre)} · ${a.anio}</h3>
<p>${e(nombreAmbito(y.ambito))}. ${ETIQUETA[y.estado]}. En su declaración: ${MARCAS[n?.marca ?? 'nose'].toLowerCase()}${n?.importe === undefined ? '' : `, con ${euros(n.importe)}`}.</p>
${y.motivo && y.estado !== 'podria' ? `<p>${e(y.motivo)}</p>` : ''}${y.porque ? `<p>${e(y.porque)}</p>` : ''}
${y.maximo ? `<p><b>Cuantía:</b> ${e(y.maximo)}</p>` : ''}
${l ? `<p><b>${NIVEL[l.nivel]}:</b> ${e(l.texto)}</p>${lista(l.avisos.map(e))}` : ''}
${y.nota ? `<p>${e(y.nota)}</p>` : ''}
${y.comprobar.length ? `<p><b>Requisitos:</b> ${faltan ? `faltan ${faltan} de ${y.comprobar.length} por comprobar` : 'la persona los ha marcado todos'}</p>${lista(y.comprobar.map((t) => `${ok.includes(t) ? '☑' : '☐'} ${e(t)}`), 'req')}` : ''}
<p><b>Justificantes:</b> ${e(documentos(y.regla))}.</p>
<p><b>De dónde sale:</b> ${ley ? `${e(ley)}. ` : ''}${c ? `Va en ${c.startsWith('casillas') ? 'las' : 'la'} ${c}. ` : ''}${y.url ? enlace(y.url, `Ficha oficial de ${a.anio}`) : ''}</p></section>`;
    });
    if (!a.aviso && !fichas.length && !ya.length) return '';
    return `<h2>Renta ${a.anio}</h2>${a.aviso ? `<p>Sin revisar. ${e(a.aviso)}</p>` : ''}${a.abierto ? '' : `<p class="aviso">${VENCIDO}</p>`}${ya.length ? `<p>Ya aplicadas, según la persona: ${e(ya.map((y) => y.nombre).join('; '))}.</p>` : ''}${fichas.join('\n')}`;
  });

  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'"><title>Deducciones por revisar</title><style>${ESTILO}</style></head><body>
<h1>Deducciones de la Renta por revisar</h1>
<p>Preparado el ${fechaLarga(x.fecha)} con <a href="https://rentas.h1756.es/">rentas.h1756.es</a>, a partir de lo que ha contado la persona interesada.</p>
<p class="aviso"><b>Es un punto de partida, no un dictamen.</b> Son respuestas sin verificar y estimaciones de importe máximo. Ningún asesor fiscal ha revisado las reglas de la web. Ante cualquier diferencia valen la norma y la ficha de cada ejercicio. ${AVISO_PLAZO}</p>
<h2>Lo que ha contado</h2>${tabla(['Dato', 'Respuesta'], datos)}
${lista(x.situaciones.map((s) => `${e(s.texto)}${s.anios.length ? `: ${enumerar(s.anios)}` : ''}`))}
<h2>Resumen</h2>${resumen.length ? tabla(['Ejercicio', 'Fecha orientativa', 'Vía', 'Deducciones', 'Estimación'], resumen) : '<p>No ha salido ninguna deducción.</p>'}
${[...frases(r), ...(r.calculadas ? [LIMITES] : avisosCuota(r.filas))].map((t) => `<p>${e(t)}</p>`).join('')}
${porAnio.join('\n')}
${descartadas.length ? `<h2>Descartadas, y por qué</h2>${lista(descartadas.map((d) => `<b>${e(d.nombre)}</b>, ${enumerar(d.anios)}. ${e(d.motivo)} ${d.fichas.map(([a, u]) => enlace(u, `Ficha de ${a}`)).join(', ')}`))}` : ''}
<h2>Criterios</h2><p>Las dudas de interpretación y lo que se ha decidido en cada una están en ${enlace('https://github.com/Huntsman1756/rentas-anteriores/blob/main/docs/interpretaciones.md', 'docs/interpretaciones.md')}. No se calcula la declaración completa ni se miran las reducciones.</p>
</body></html>`;
}
