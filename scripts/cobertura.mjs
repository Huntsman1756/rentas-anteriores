// Escribe docs/cobertura.md: qué se calcula y qué no, por comunidad y ejercicio, con el motivo.
//   node scripts/cobertura.mjs            → lo escribe
//   node scripts/cobertura.mjs --mirar    → falla si está desactualizado
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { CALCULO } from '../src/data/calculo.ts';
import { ESTATALES } from '../src/data/estatales.ts';
import { ANIOS, REGLAS } from '../src/data/madrid.ts';
import { OTRAS } from '../src/data/otras.ts';
import { MOTIVO, PENDIENTES } from '../src/data/pendientes.ts';

const DESTINO = new URL('../docs/cobertura.md', import.meta.url);
const CONTRASTADAS = JSON.parse(readFileSync(new URL('../tests/contrastadas.json', import.meta.url), 'utf8'));
const CARPETA = new URL('../src/data/comunidades/', import.meta.url);
const propias = (xs) => Object.entries(xs).map(([clave, r]) => ({ clave, nombre: r.nombre, anios: ANIOS.filter((a) => r.anios[a] && !r.anios[a].noAplicable) }));
const ambitos = [
  { nombre: 'Estatales', filas: propias(ESTATALES) },
  { nombre: 'Comunidad de Madrid', filas: propias({ ...REGLAS, ...OTRAS }) },
  ...readdirSync(CARPETA).map((f) => JSON.parse(readFileSync(new URL(f, CARPETA), 'utf8')))
    .map((t) => ({ nombre: t.nombre, filas: t.deducciones.map((d) => ({ clave: `${t.id}/${d.id}`, nombre: d.nombre, anios: ANIOS.filter((a) => d.anios[a]) })) })),
];
/** sí · parcial: algún caso queda sin calcular · no */
function estado(clave, anio) {
  if (clave === 'nacimiento') return 'sí';
  const casos = CALCULO[clave]?.anios[anio];
  if (!casos || casos.every((c) => c.sinCalcular)) return 'no';
  return casos.some((c) => c.sinCalcular) ? 'parcial' : 'sí';
}
const porcentaje = (a, b) => (b ? `${a}/${b} (${Math.round((a / b) * 100)} %)` : '—');
const cuenta = (filas, anio) => {
  const xs = filas.flatMap((f) => f.anios.filter((a) => !anio || a === anio).map((a) => estado(f.clave, a)));
  return porcentaje(xs.filter((x) => x !== 'no').length, xs.length);
};
const tabla = (cabecera, filas) => [`| ${cabecera.join(' | ')} |`, `|${cabecera.map(() => '---').join('|')}|`, ...filas.map((f) => `| ${f.join(' | ')} |`)].join('\n');
const todas = ambitos.flatMap((a) => a.filas);
const motivoDe = (f) => MOTIVO[PENDIENTES[f.clave]] ?? (f.clave.startsWith('canarias/') ? 'la ficha de esos años no dice el máximo: remite a la norma estatal' : 'la ficha de ese año solo la reconoce para personas fallecidas');
const pendientes = ambitos.flatMap((a) => a.filas.flatMap((f) => {
  const anios = f.anios.filter((x) => estado(f.clave, x) === 'no');
  return anios.length ? [[a.nombre, f.nombre, anios.join(', '), motivoDe(f)]] : [];
}));
const parciales = ambitos.flatMap((a) => a.filas.flatMap((f) => {
  const casos = [...new Set(f.anios.flatMap((x) => (estado(f.clave, x) === 'parcial' ? CALCULO[f.clave].anios[x].filter((c) => c.sinCalcular).map((c) => c.nombre) : [])))];
  return casos.length ? [[a.nombre, f.nombre, casos.join('; ')]] : [];
}));

const contrastadas = ambitos.flatMap((a) => a.filas.filter((f) => CONTRASTADAS[f.clave]).map((f) => [a.nombre, f.nombre, CONTRASTADAS[f.clave].join(', ')]));
const nContrastadas = (filas) => filas.reduce((n, f) => n + (CONTRASTADAS[f.clave]?.length ?? 0), 0);

const texto = `# Cobertura del cálculo

Lo genera \`node scripts/cobertura.mjs\`. No se edita a mano.

Cada casilla cuenta deducciones de ese ejercicio: las que se calculan (enteras o en algunos casos) entre todas las que se muestran. Que se calcule no quiere decir que el importe sea definitivo: puede quedar condicionado. «Contrastadas» son las que tienen al menos un caso comparado con Renta WEB Open ese año.

${tabla(['Ámbito', ...ANIOS, 'Total', 'Contrastadas'], [...ambitos.map((a) => [a.nombre, ...ANIOS.map((x) => cuenta(a.filas, x)), cuenta(a.filas), nContrastadas(a.filas)]), ['**Todas**', ...ANIOS.map((x) => cuenta(todas, x)), `**${cuenta(todas)}**`, `**${nContrastadas(todas)}**`]])}

## Sin calcular, y por qué

${tabla(['Ámbito', 'Deducción', 'Rentas', 'Motivo'], pendientes)}

## Calculadas salvo en algunos casos

${tabla(['Ámbito', 'Deducción', 'Casos que no se calculan'], parciales)}

## Contrastadas con Renta WEB Open

El importe coincide en al menos un caso inventado. No quiere decir que se hayan probado todos sus supuestos, ni que el simulador compruebe todos los requisitos. Los casos, en \`casos-renta-web-open.md\`.

${tabla(['Ámbito', 'Deducción', 'Rentas'], contrastadas)}
`;
if (process.argv.includes('--mirar')) {
  const igual = existsSync(DESTINO) && readFileSync(DESTINO, 'utf8').replace(/\r/g, '') === texto;
  if (!igual) { console.error('docs/cobertura.md está desactualizado: node scripts/cobertura.mjs'); process.exit(1); }
} else writeFileSync(DESTINO, texto);
console.log(`Se calculan ${cuenta(todas)} fichas; ${pendientes.length} deducciones con algún año sin calcular.`);
