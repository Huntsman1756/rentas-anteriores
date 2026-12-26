// Avisa de lo que caduca o cambia fuera de las fichas. No modifica ninguna regla.
//   npm run vigilar               → leyes en el BOE, plazos, Renta nueva y textos temporales
//   npm run vigilar -- --aceptar  → registra las leyes de hoy como leídas (solo tras leer lo que cambió)
//   npm run vigilar -- --fecha 2027-07-01  → prueba los plazos en otra fecha, sin red
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { AEAT, ANIOS } from '../src/data/madrid.ts';
import { porTandas } from './ficha.mjs';

const RUTA = new URL('../src/data/normativa.json', import.meta.url);
const API = 'https://www.boe.es/datosabiertos/api/legislacion-consolidada/id/';
const DIA = 86_400_000;

/** Lo que toca hacer por la fecha. `textos` son los archivos con frases temporales. */
export function porFecha(hoy, anios, textos) {
  const avisos = [];
  const quedan = (fin) => Math.round((Date.parse(fin) - Date.parse(hoy)) / DIA);
  for (const a of anios) {
    const fin = `${a + 5}-06-30`, dias = quedan(fin);
    if (dias < 0) avisos.push(`La fecha orientativa de la Renta ${a} pasó el ${fin}. Decide si se retira el ejercicio (docs/mantenimiento.md).`);
    else if (dias <= 60) avisos.push(`Quedan ${dias} días para la fecha orientativa de la Renta ${a} (${fin}).`);
  }
  // La campaña de cada Renta empieza en abril del año siguiente.
  const ultima = Math.max(...anios);
  if (hoy >= `${ultima + 2}-04-01`) avisos.push(`Ya ha empezado la campaña de la Renta ${ultima + 1} y no está incorporada (docs/mantenimiento.md).`);
  if (hoy >= '2027-03-01' && textos.aviso.includes('Las copias de seguridad anteriores')) avisos.push('Quita de src/pages/aviso.astro la frase temporal sobre las copias de seguridad.');
  return avisos;
}

/** Artículos cuya redacción es posterior a la última lectura. */
export const cambiados = (bloques, leida) => bloques.filter((b) => b.fecha_actualizacion > leida);

const pedir = async (url) => {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(20_000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.json();
    } catch (e) {
      if (i === 3) throw e;
      await new Promise((ok) => setTimeout(ok, i * 1000));
    }
  }
};

async function principal() {
  const i = process.argv.indexOf('--fecha');
  const hoy = i > 0 ? process.argv[i + 1] : new Date().toISOString().slice(0, 10);
  const avisos = porFecha(hoy, ANIOS, { aviso: readFileSync(new URL('../src/pages/aviso.astro', import.meta.url), 'utf8') });
  if (i < 0) {
    const aceptar = process.argv.includes('--aceptar');
    const leyes = JSON.parse(readFileSync(RUTA, 'utf8'));
    let fallo = false;
    await porTandas(Object.entries(leyes), 4, async ([id, ley]) => {
      try {
        const { data } = await pedir(`${API}${id}/texto/indice`);
        const bloques = data.flatMap((d) => d.bloque);
        if (!bloques.length) throw new Error('el índice está vacío');
        const nuevos = cambiados(bloques, ley.leida);
        if (nuevos.length && !aceptar) avisos.push(`${ley.ambito}: cambios desde el ${ley.leida} en ${nuevos.slice(0, 12).map((b) => b.titulo || b.id).join('; ')}${nuevos.length > 12 ? ` y ${nuevos.length - 12} más` : ''}.\n    https://www.boe.es/buscar/act.php?id=${id}`);
        if (aceptar) ley.leida = bloques.map((b) => b.fecha_actualizacion).sort().at(-1);
      } catch (e) { fallo = true; avisos.push(`${ley.ambito}: no se pudo leer ${id} en el BOE (${e.message}).`); }
    });
    const nueva = Math.max(...ANIOS) + 1;
    const r = await fetch(`${AEAT}irpf-${nueva}-deducciones-autonomicas/comunidad-madrid.html`, { signal: AbortSignal.timeout(20_000) }).catch(() => null);
    if (r?.ok) avisos.push(`La AEAT ya ha publicado las deducciones autonómicas de la Renta ${nueva} (docs/mantenimiento.md).`);
    if (aceptar && !fallo) writeFileSync(RUTA, `${JSON.stringify(leyes, null, 1)}\n`);
  }
  if (avisos.length) { console.error(`${avisos.length} aviso(s):\n- ${avisos.sort().join('\n- ')}`); process.exitCode = 1; } else console.log('Leyes, plazos y textos temporales: nada que hacer.');
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await principal();
