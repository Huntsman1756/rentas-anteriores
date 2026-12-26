// Lectura de las fichas oficiales, común a los dos controles.
import { readFileSync, readdirSync } from 'node:fs';
import { REGLAS } from '../src/data/madrid.ts';
import { ESTATALES } from '../src/data/estatales.ts';
import { OTRAS } from '../src/data/otras.ts';

const ENTIDADES = { nbsp: ' ', euro: '€', amp: '&', quot: '"', aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', ntilde: 'ñ', Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú', Ntilde: 'Ñ', uuml: 'ü', shy: '', ordm: 'º', ordf: 'ª', ldquo: '“', rdquo: '”', laquo: '«', raquo: '»' };
export const decodificar = (t) =>
  t.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&(\w+);/g, (todo, n) => ENTIDADES[n] ?? todo)
    .replace(/\u00ad/g, '')
    .replace(/\s+/g, ' ');
export const normalizar = (t) =>
  decodificar(t)
    .replace(/ ([,.;:)])/g, '$1')
    .trim()
    .toLowerCase();

export function textoFicha(html) {
  const main = html.match(/<main[\s\S]*?<\/main>/i)?.[0] ?? html;
  const limpio = main.replace(/<(script|style|svg|nav)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ');
  return normalizar(limpio).split('generar pdf')[0].trim();
}
export const fechaFicha = (html) =>
  html.match(/id="last-update"[\s\S]{0,200}?datetime="(\d{4}-\d{2}-\d{2})/)?.[1] ?? null;

async function descargar(url) {
  for (let intento = 1; ; intento++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(20_000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.text();
    } catch (e) {
      if (intento === 3) throw e;
      await new Promise((ok) => setTimeout(ok, intento * 1000));
    }
  }
}
export async function leerFicha(url) {
  const html = await descargar(url);
  return { texto: textoFicha(html), fecha: fechaFicha(html) };
}

/** Texto de todas las páginas de una regla y la fecha de la más reciente. */
export async function leerRegla(f) {
  const partes = await Promise.all([f.url, ...(f.tambien ?? [])].map(leerFicha));
  return { texto: partes.map((p) => p.texto).join('\n'), fecha: partes.map((p) => p.fecha).sort().at(-1) ?? null };
}

/** Todas las reglas, una por deducción y año. */
export const FICHAS = Object.entries({ ...ESTATALES, ...REGLAS, ...OTRAS }).flatMap(([id, r]) =>
  Object.entries(r.anios)
    .filter(([, g]) => g)
    .map(([anio, g]) => ({ clave: `${id}-${anio}`, id, nombre: r.nombre, ambito: id in ESTATALES ? 'estatal' : 'madrid', anio: Number(anio), ...g })));

/** Fichas de las otras comunidades, con el resumen que se enseña de cada año. */
const CARPETA = new URL('../src/data/comunidades/', import.meta.url);
export const FICHAS_COMUNIDADES = readdirSync(CARPETA).flatMap((f) => {
  const t = JSON.parse(readFileSync(new URL(f, CARPETA), 'utf8'));
  return t.deducciones.flatMap((d) => Object.entries(d.anios).map(([anio, g]) => {
    const c = g.como ? d.anios[g.como] : g;
    return { clave: `${t.id}/${d.id}-${anio}`, url: g.url, citas: [], resumen: [c.cuantia, ...(c.requisitos ?? [])].filter(Boolean) };
  }));
});

const EN_LETRA = { un: 1, primer: 1, dos: 2, segundo: 2, tres: 3, tercer: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, doce: 12, quince: 15, dieciocho: 18, veinticinco: 25, treinta: 30, 'treinta y cinco': 35, 'treinta y seis': 36, cuarenta: 40, cincuenta: 50, 'sesenta y cinco': 65, setenta: 70, 'setenta y cinco': 75 };
const cifras = (t) => (t.match(/\d[\d.]*(?:,\d+)?/g) ?? []).map((x) => Number(x.replace(/[.,]$/, '').replaceAll('.', '').replace(',', '.')));
/** Cifras del resumen que la ficha de ese año no contiene, ni en número ni en letra. */
export function cifrasSinFicha(resumen, texto) {
  const hay = new Set(cifras(texto));
  for (const [p, n] of Object.entries(EN_LETRA)) if (texto.includes(p)) hay.add(n);
  return [...new Set(cifras(resumen.join(' \n ')))].filter((n) => !hay.has(n));
}

/** La ficha rebaja la deducción a partir de cierta renta y el resumen no lo dice. */
export function callaRebaja(resumen, texto) {
  return resumen.length > 0 && /coeficiente resultante de dividir/.test(texto) && !/redu[cz]|menor si|baja|disminu|progresiv/i.test(resumen.join(' '));
}

/** Ejecuta `tarea` sobre la lista con un máximo de `n` a la vez. */
export async function porTandas(lista, n, tarea) {
  const cola = [...lista];
  await Promise.all(Array.from({ length: n }, async () => {
    while (cola.length) await tarea(cola.shift());
  }));
}
