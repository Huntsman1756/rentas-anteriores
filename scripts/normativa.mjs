import { readFile } from 'node:fs/promises';
import path from 'node:path';

// Dos copias locales permiten comparar textos sin publicar su contenido.
const [repo, anterior] = process.argv.slice(2);
if (!repo) {
  console.error('Uso: node scripts/normativa.mjs <legalize-es> [copia anterior]');
  process.exit(1);
}
const targets = [
  { file: 'es-as/BOE-A-2015-945.md', id: 'BOE-A-2015-945', articles: ['14 sexdecies'] },
  { file: 'es/BOE-A-2006-20764.md', id: 'BOE-A-2006-20764', articles: ['9', '72'] },
];

function metadata(text, key) {
  const match = text.match(new RegExp(`^${key}:\\s*["']?([^\\r\\n"']+)`, 'm'));
  return match?.[1]?.trim() ?? 'no consta';
}
function extractArticle(text, article) {
  const heading = new RegExp(`^#{2,6}\\s+Art[ií]culo\\s+${article}(?:\\.|\\s|$).*`, 'mi');
  const match = heading.exec(text);
  if (!match) return null;
  const rest = text.slice(match.index + match[0].length);
  const next = rest.search(/^#{2,6}\\s+/m);
  return `${match[0]}${next < 0 ? rest : rest.slice(0, next)}`.trim();
}

let failed = false;
for (const target of targets) {
  let text, previo;
  try {
    text = await readFile(path.join(repo, target.file), 'utf8');
    if (anterior) previo = await readFile(path.join(anterior, target.file), 'utf8');
  } catch {
    console.error(`No se pudo leer ${target.file} en una de las copias.`);
    failed = true;
    continue;
  }
  console.log(`\n${target.id} — ${target.file}`);
  console.log(`Publicación de la norma: ${metadata(text, 'publication_date')}`);
  console.log(`Consolidación indicada por el repositorio: ${metadata(text, 'last_updated')}`);
  console.log(`BOE: https://www.boe.es/buscar/act.php?id=${target.id}`);
  for (const article of target.articles) {
    const section = extractArticle(text, article);
    console.log(`\n--- Artículo ${article} ---`);
    if (!section) {
      console.log('No encontrado en el archivo local.');
      failed = true;
    } else if (anterior) {
      const antes = extractArticle(previo, article);
      if (antes !== section) {
        console.log(antes ? 'Texto modificado. Revisar la regla.' : 'Artículo nuevo o ausente en la copia anterior.');
        failed = true;
      } else console.log('Sin cambios de texto.');
    } else console.log(section);
  }
}
console.log('\nAviso: contraste basado únicamente en los archivos locales. Verifica en el BOE la fecha de cada modificación y la vigencia aplicable antes de usarlo jurídicamente.');
if (failed) process.exitCode = 1;
