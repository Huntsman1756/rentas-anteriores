// Segunda lectura: dos modelos comparan, por separado, lo que dice la web con la ficha oficial.
//   npm run segunda-lectura            → solo lo nuevo o cambiado
//   npm run segunda-lectura -- --todo  → todo otra vez
// Necesita NAN_API_KEY (o NAN_BUILDERS_API_KEY). Solo se envía texto público: fichas y reglas.
// No cambia ninguna regla: señala qué revisar. En cada consulta va una afirmación falsa de control.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { evaluar } from '../src/lib/motor.ts';
import { FICHAS, leerRegla, normalizar, porTandas } from './ficha.mjs';

const MODELOS = ['gemma4', 'qwen4-35b-a3b']; // sin cuota mensual
const POR_MODELO = 2; // la cuenta admite 7 a la vez y la comparten otros proyectos
const BASE = process.env.NAN_BASE_URL ?? 'https://api.nan.builders/v1';
const CLAVE = process.env.NAN_API_KEY ?? process.env.NAN_BUILDERS_API_KEY;
const SALIDA = new URL('../src/data/segunda-lectura.json', import.meta.url);
// Consulta de verdad a los modelos: ante una opción que no existe, no se hace nada.
const raras = process.argv.slice(2).filter((x) => x !== '--todo');
if (raras.length) throw new Error(`No conozco ${raras.join(', ')}. Solo existe --todo.`);
if (!CLAVE) throw new Error('Falta NAN_API_KEY.');

const previo = existsSync(SALIDA) && !process.argv.includes('--todo') ? JSON.parse(readFileSync(SALIDA, 'utf8')).lecturas : {};

/** Lo que un usuario llega a leer sobre esa regla, sacado del propio motor. */
function afirmaciones(f) {
  const { id, anio } = f;
  const casos = [];
  const caso = (d, nacimiento = anio - 25, hijos = []) => casos.push({ d, nacimiento, hijos });
  const bebe = [{ nacimiento: anio }];
  if (id === 'alquiler') { caso({ alquiler: true }); caso({ alquiler: true }, anio - 36); }
  else if (id === 'nacimiento') { caso({}, 1990, bebe); caso({}, 1990, [{ nacimiento: anio - 2 }]); }
  else if (id === 'educacion') for (const g of ['primerCiclo', 'privado', 'idiomas', 'uniforme']) caso({ gastos: [g] }, 1985, [{ nacimiento: 2015 }]);
  else if (id === 'cuidado') {
    caso({ empleadaHogar: true }, 1985, bebe);
    caso({ empleadaHogar: true, familiaNumerosa: true }, 1985, [{ nacimiento: anio - 3 }]);
    if (f.admiteDependientes) caso({ empleadaHogar: true, dependiente: true }, 1985);
  } else if (id === 'maternidad') { caso({}, 1990, bebe); caso({}, 1990, [{ nacimiento: anio - 3 }]); }
  else if (id === 'guarderia') { caso({ gastos: ['primerCiclo'] }, 1990, bebe); caso({ gastos: ['primerCiclo'] }, 1990, [{ nacimiento: anio - 3 }]); }
  else if (id === 'intereses') { caso({ hipoteca: true }); caso({ hipoteca: true }, anio - 30); }
  else caso({ sucesos: [id] });

  const frases = new Set();
  let cuantia = '';
  for (const c of casos) {
    const r = evaluar({ nacimiento: c.nacimiento, hijos: c.hijos, anios: { [anio]: { madrid: true, ...c.d } } }, `${anio + 1}-07-01`)[0]
      .resultados.find((x) => x.regla === id);
    if (r.estado === 'no') { frases.add(r.motivo); continue; }
    cuantia ||= r.maximo;
    frases.add(`Cuantía${id === 'cuidado' && c.d.familiaNumerosa ? ' para familias numerosas' : ''}: ${r.maximo}.`);
    if (r.estado === 'comprobar') frases.add(r.motivo);
    if (r.nota) frases.add(r.nota);
    for (const t of r.comprobar) frases.add(t);
  }
  const edad = f.menorDe ?? { mudanzaPueblo: 35, compraPueblo: 35, primerAutonomo: 35 }[id];
  if (edad) frases.add(`Hay que tener menos de ${edad} años${f.menorDeConCondiciones ? `, o menos de ${f.menorDeConCondiciones} en ciertas condiciones` : ''}.`);
  // Lo que se atribuye a la ficha de otro año se comprueba allí, no en esta.
  const ciertas = [...frases].filter((t) => !t.startsWith('Según aclara la ficha de'));
  // Control: la misma cuantía con una cifra cambiada. Un lector atento tiene que rechazarla.
  const falsa = /\d/.test(cuantia)
    ? `Cuantía: ${cuantia.replace(/\d[\d.]*(?:,\d+)?/, (n) => String(Math.round(Number(n.replace(/\./g, '').replace(',', '.')) * 1.7) + 3))}.`
    : 'Para aplicarla hay que tener más de 71 años.';
  const lista = [...ciertas];
  const control = parseInt(createHash('sha256').update(f.clave).digest('hex').slice(0, 6), 16) % (lista.length + 1);
  lista.splice(control, 0, falsa);
  return { lista, control };
}

const ESQUEMA = {
  type: 'object', additionalProperties: false, required: ['afirmaciones', 'faltan'],
  properties: {
    afirmaciones: { type: 'array', items: {
      type: 'object', additionalProperties: false, required: ['id', 'cita', 'motivo', 'veredicto'],
      properties: { id: { type: 'integer' }, cita: { type: 'string' }, motivo: { type: 'string' }, veredicto: { type: 'string', enum: ['correcta', 'incorrecta', 'no_consta'] } },
    } },
    faltan: { type: 'array', items: {
      type: 'object', additionalProperties: false, required: ['requisito', 'cita'],
      properties: { requisito: { type: 'string' }, cita: { type: 'string' } },
    } },
  },
};
const instrucciones = `Comparas afirmaciones con una ficha oficial del IRPF. Usa solo el texto de la ficha, no lo que sepas.
Para cada afirmación devuelve:
- cita: el fragmento literal más breve de la ficha que la confirma o la contradice (cadena vacía si no hay).
- motivo: una frase.
- veredicto: "correcta" si la ficha la respalda, aunque use otras palabras más sencillas; "incorrecta" si la contradice en algo (una cifra, un plazo, una edad, a quién se aplica); "no_consta" si la ficha no dice nada de eso.
Revisa cada cifra. Puede haber afirmaciones falsas.
En "faltan" pon solo requisitos de la ficha que dejarían fuera a una persona y que ninguna afirmación menciona. Si no hay, lista vacía. No incluyas detalles de cálculo, normativa ni definiciones.`;

async function preguntar(modelo, f, texto, lista) {
  const cuerpo = {
    model: modelo, temperature: 0, reasoning_effort: 'low', max_tokens: 9000,
    messages: [
      { role: 'system', content: instrucciones },
      { role: 'user', content: `DEDUCCIÓN: ${f.nombre}. AÑO DE LA RENTA: ${f.anio}. ${f.ambito === 'estatal' ? 'DEDUCCIÓN ESTATAL' : 'COMUNIDAD DE MADRID'}.\n\n<ficha>\n${texto}\n</ficha>\n\nAFIRMACIONES:\n${lista.map((t, i) => `${i}. ${t}`).join('\n')}` },
    ],
    response_format: { type: 'json_schema', json_schema: { name: 'lectura', strict: true, schema: ESQUEMA } },
  };
  for (let intento = 1; ; intento++) {
    try {
      const r = await fetch(`${BASE}/chat/completions`, {
        method: 'POST', signal: AbortSignal.timeout(120_000),
        headers: { authorization: `Bearer ${CLAVE}`, 'content-type': 'application/json' }, body: JSON.stringify(cuerpo),
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const j = JSON.parse((await r.json()).choices[0].message.content);
      if (new Set(j.afirmaciones.map((a) => a.id)).size !== lista.length) throw new Error('respuesta incompleta');
      return j;
    } catch (e) {
      if (intento === 6) throw e;
      await new Promise((ok) => setTimeout(ok, Math.min(30_000, 2000 * 2 ** intento)));
    }
  }
}

const textos = new Map();
await porTandas(FICHAS, 4, async (f) => textos.set(f.clave, (await leerRegla(f)).texto));

const lecturas = {};
let hechas = 0, reutilizadas = 0;
// Mientras dura se conserva lo anterior, para poder cortar y seguir otro día.
const guardar = (todo = { ...previo, ...lecturas }) =>
  writeFileSync(SALIDA, `${JSON.stringify({ modelos: MODELOS, lecturas: Object.fromEntries(Object.entries(todo).sort()) }, null, 1)}\n`);
const hoy = new Date().toLocaleDateString('sv-SE');

await Promise.all(MODELOS.map((modelo) => porTandas(FICHAS, POR_MODELO, async (f) => {
  const { lista, control } = afirmaciones(f);
  const texto = textos.get(f.clave);
  const huella = createHash('sha256').update(JSON.stringify([modelo, instrucciones, texto, lista])).digest('hex').slice(0, 16);
  const clave = `${f.clave}|${modelo}`;
  if (previo[clave]?.huella === huella && !previo[clave].error) { lecturas[clave] = previo[clave]; reutilizadas++; return; }
  try {
    const j = await preguntar(modelo, f, texto, lista);
    const por = new Map(j.afirmaciones.map((a) => [a.id, a]));
    // Una cita que no está en la ficha no prueba nada.
    const real = (c) => {
      const trozos = normalizar(c).split(/\s*(?:\.\.\.|…|\[|\]|\n)\s*/).map((t) => t.replace(/^[«"“'. -]+|[»"”'., -]+$/g, '')).filter((t) => t.length > 3);
      return trozos.length > 0 && trozos.every((t) => texto.includes(t));
    };
    lecturas[clave] = {
      huella, fecha: hoy,
      controlDetectado: por.get(control).veredicto !== 'correcta',
      total: lista.length - 1,
      correctas: lista.filter((_, i) => i !== control && por.get(i).veredicto === 'correcta' && real(por.get(i).cita)).length,
      dudas: lista.flatMap((t, i) => {
        const a = por.get(i);
        if (i === control || (a.veredicto === 'correcta' && real(a.cita))) return [];
        return [{ afirmacion: t, veredicto: a.veredicto === 'correcta' ? 'correcta_sin_cita_literal' : a.veredicto, motivo: a.motivo, cita: a.cita }];
      }),
      faltan: j.faltan.filter((x) => real(x.cita)),
    };
    hechas++;
  } catch (e) {
    lecturas[clave] = { huella, fecha: hoy, error: e.message };
  }
  guardar();
})));
guardar(lecturas);

const v = Object.values(lecturas), suma = (k) => v.reduce((n, x) => n + (x[k] ?? 0), 0);
console.log(`${hechas} lecturas nuevas, ${reutilizadas} sin cambios, ${v.filter((x) => x.error).length} con error.`);
for (const m of MODELOS) {
  const x = Object.entries(lecturas).filter(([k, l]) => k.endsWith(`|${m}`) && !l.error).map(([, l]) => l);
  console.log(`${m}: controles falsos detectados ${x.filter((l) => l.controlDetectado).length}/${x.length}; afirmaciones con dudas ${x.reduce((n, l) => n + l.dudas.length, 0)}`);
}
console.log(`Total: ${suma('correctas')} de ${suma('total')} confirmadas con cita literal.`);
if (v.some((x) => x.error)) process.exitCode = 1;
