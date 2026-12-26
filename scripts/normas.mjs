// Artículo en el que se basa cada deducción, copiado de la línea «Normativa» de su ficha oficial.
//   node scripts/normas.mjs → rehace src/data/normas.json. Solo lee la web de la AEAT.
// La agrupa por texto: muchas deducciones citan lo mismo varios años.
import { writeFileSync } from 'node:fs';
import { FICHAS, FICHAS_COMUNIDADES, decodificar, porTandas } from './ficha.mjs';

/** Fichas estatales que no llevan esa línea: el artículo es el de la Ley 35/2006, del IRPF. */
const IRPF = 'Ley 35/2006, de 28 de noviembre, del IRPF';
const SIN_LINEA = {
  maternidad: `Art. 81 ${IRPF}`, guarderia: `Art. 81 ${IRPF}`,
  familiaNumerosa: `Art. 81 bis ${IRPF}`, discapacidadACargo: `Art. 81 bis ${IRPF}`, dosHijosSinPension: `Art. 81 bis ${IRPF}`,
  obrasVivienda: `Disposición adicional quincuagésima ${IRPF}`, obrasEdificio: `Disposición adicional quincuagésima ${IRPF}`,
  cocheElectrico: `Disposición adicional quincuagésima octava ${IRPF}`,
};
const linea = (html) => {
  const cuerpo = (html.match(/<main[\s\S]*?<\/main>/i)?.[0] ?? html).replace(/<\/(p|div|h\d|li|td)>/gi, '\u0000').replace(/<[^>]+>/g, '');
  const p = cuerpo.split('\u0000').map((t) => decodificar(t).trim()).find((t) => /^Normativa/i.test(t));
  return p ? p.replace(/^Normativa\s*:?\s*/i, '').replace(/ ([,.;:)])/g, '$1') : null;
};

const mal = [];
const porTexto = {};
await porTandas([...FICHAS, ...FICHAS_COMUNIDADES], 6, async (f) => {
  try {
    const r = await fetch(f.url, { signal: AbortSignal.timeout(20_000) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const t = linea(await r.text()) ?? SIN_LINEA[f.id];
    if (!t) mal.push(`${f.clave}: la ficha no dice la normativa`);
    else (porTexto[t] ??= []).push(f.clave);
  } catch (e) { mal.push(`${f.clave}: ${e.message}`); }
});
if (mal.length) { console.error(mal.join('\n')); process.exitCode = 1; } else {
  const xs = Object.entries(porTexto).map(([t, ks]) => [t, ks.sort()]).sort((a, b) => a[1][0].localeCompare(b[1][0]));
  writeFileSync(new URL('../src/data/normas.json', import.meta.url), `${JSON.stringify(Object.fromEntries(xs), null, 1)}\n`);
  console.log(`${xs.length} referencias para ${xs.reduce((n, [, ks]) => n + ks.length, 0)} fichas.`);
}
