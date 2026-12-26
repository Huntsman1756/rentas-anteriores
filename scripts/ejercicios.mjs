// Una huella por deducción y ejercicio, para ver qué años toca un cambio y que ninguno cambie sin querer.
//   node scripts/ejercicios.mjs            → escribe docs/ejercicios.json y dice qué ha cambiado
//   node scripts/ejercicios.mjs --mirar    → falla si algo ha cambiado y no se ha escrito
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { CALCULO, INCOMPATIBLES, SOLO_EN } from '../src/data/calculo.ts';
import { ESTATALES } from '../src/data/estatales.ts';
import { ANIOS, REGLAS } from '../src/data/madrid.ts';
import { OTRAS } from '../src/data/otras.ts';

const DESTINO = new URL('../docs/ejercicios.json', import.meta.url);
const CARPETA = new URL('../src/data/comunidades/', import.meta.url);
const casillas = JSON.parse(readFileSync(new URL('../src/data/casillas.json', import.meta.url), 'utf8'));

/** Lo que vale para ese año: fuera lo que es solo de otros. */
function de(x, anio) {
  if (Array.isArray(x)) return x.map((y) => de(y, anio)).filter((y) => y !== undefined);
  if (!x || typeof x !== 'object') return x;
  const claves = Object.keys(x);
  if (claves.length && claves.every((k) => /^20\d\d$/.test(k))) return de(x[anio], anio);
  if (Array.isArray(x.anios) && !x.anios.includes(anio)) return undefined;
  return Object.fromEntries(claves.filter((k) => !(k === 'anios' && Array.isArray(x.anios))).sort().map((k) => [k, de(x[k], anio)]));
}
const fichas = { ...ESTATALES, ...REGLAS, ...OTRAS };
for (const f of readdirSync(CARPETA)) {
  const t = JSON.parse(readFileSync(new URL(f, CARPETA), 'utf8'));
  for (const d of t.deducciones) fichas[`${t.id}/${d.id}`] = { ...d, anios: Object.fromEntries(Object.entries(d.anios).map(([a, x]) => [a, x.como ? { ...x, igual: d.anios[x.como] } : x])) };
}
const huella = (clave, anio) => createHash('sha256').update(JSON.stringify([
  de(fichas[clave], anio), de(CALCULO[clave], anio), casillas[anio]?.[clave],
  INCOMPATIBLES.filter((g) => g.includes(clave)).map((g) => g.filter((k) => !SOLO_EN[k] || SOLO_EN[k].includes(anio))),
]) ?? '').digest('hex').slice(0, 10);

const ahora = Object.fromEntries(ANIOS.map((a) => [a, Object.fromEntries(Object.keys(fichas).filter((k) => fichas[k].anios[a]).sort().map((k) => [k, huella(k, a)]))]));
const antes = existsSync(DESTINO) ? JSON.parse(readFileSync(DESTINO, 'utf8')) : {};
let total = 0;
for (const a of ANIOS) {
  const claves = [...new Set([...Object.keys(ahora[a]), ...Object.keys(antes[a] ?? {})])].filter((k) => ahora[a][k] !== antes[a]?.[k]);
  total += claves.length;
  if (claves.length) console.log(`Renta ${a}: ${claves.length} con cambios${claves.length <= 20 ? `: ${claves.join(', ')}` : ''}`);
}
if (!total) console.log('Ningún ejercicio cambia.');
else if (process.argv.includes('--mirar')) {
  console.error('Si has cambiado justo esos años, ejecuta «node scripts/ejercicios.mjs» y súbelo. Si hay alguno que no esperabas, revísalo.');
  process.exit(1);
} else writeFileSync(DESTINO, `${JSON.stringify(ahora, null, 1)}\n`);
