// Comprueba las fichas de la AEAT contra nuestros datos. Nunca los modifica.
//   npm run fuentes                 → estatales y Madrid: falla si falta una cita o si cambió el texto
//   npm run fuentes -- comunidades  → las otras catorce comunidades: falla si cambió el texto
//                                     o si el resumen lleva una cifra que no está en la ficha de su año
//   … --aceptar                     → registra el texto actual como leído (solo tras leerlo)
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { FICHAS, FICHAS_COMUNIDADES, callaRebaja, cifrasSinFicha, leerRegla, normalizar, porTandas } from './ficha.mjs';

const otras = process.argv.includes('comunidades');
const fichas = otras ? FICHAS_COMUNIDADES : FICHAS;
const HUELLAS = new URL(`../src/data/${otras ? 'huellas-comunidades' : 'huellas'}.json`, import.meta.url);
const aceptar = process.argv.includes('--aceptar');
const previas = existsSync(HUELLAS) ? JSON.parse(readFileSync(HUELLAS, 'utf8')) : {};
const nuevas = {};
const problemas = [];
const aviso = (f, t) => problemas.push(`${f.clave}: ${t}\n    ${f.url}`);

// Pocas peticiones a la vez: es un servicio público.
await porTandas(fichas, 6, async (f) => {
  try {
    const { texto, fecha } = await leerRegla(f);
    for (const c of f.citas) if (!texto.includes(normalizar(c))) aviso(f, `no aparece «${c}»`);
    // «36» puede ser nuestra forma de decir «hasta 35 años».
    const raras = cifrasSinFicha(f.resumen ?? [], texto).filter((n) => !f.resumen.some((t) => t.includes('año') && t.includes(String(n)) && !cifrasSinFicha([String(n - 1)], texto).length));
    if (raras.length) aviso(f, `cifras que no están en la ficha de ese año: ${raras.join(', ')}`);
    if (callaRebaja(f.resumen ?? [], texto)) aviso(f, 'la deducción se reduce con la renta y el resumen no lo dice');
    if (!fecha) aviso(f, 'la página no indica su fecha de actualización');
    const huella = createHash('sha256').update(texto).digest('hex').slice(0, 16);
    nuevas[f.clave] = { huella, fecha };
    if (!aceptar && previas[f.clave]?.huella !== huella) aviso(f, 'el texto ha cambiado desde la última lectura');
  } catch (e) {
    aviso(f, `no se pudo leer (${e.message})`);
  }
});

if (problemas.length) {
  console.error(`${problemas.length} aviso(s):\n- ${problemas.sort().join('\n- ')}`);
  process.exitCode = 1;
} else {
  if (aceptar) writeFileSync(HUELLAS, `${JSON.stringify(Object.fromEntries(Object.entries(nuevas).sort()), null, 1)}\n`);
  console.log(`${fichas.length} fichas, ${fichas.reduce((n, f) => n + f.citas.length, 0)} citas: ${aceptar ? 'registradas' : 'sin cambios'}.`);
}
