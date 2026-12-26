import { cargar, nombreComunidad, tributa, type Residencia, type Territorios } from '../data/comunidades.ts';
import { ANIOS, type Anio } from '../data/madrid.ts';
import { SITUACIONES, aniosUtiles, propias, usaHijos, type Situacion } from '../data/situaciones.ts';
import { conAutonomicas } from '../lib/autonomicas.ts';
import { leerImporte } from '../lib/importe.ts';
import { fechaLarga, utiles } from '../lib/informe.ts';
import { evaluar, type Hijo, type Ingresos } from '../lib/motor.ts';
import { aMarcas, aRespuestas, type Estado } from '../lib/respuestas.ts';
import { leerGuardado, type Anotaciones, type Cumplidos, type Guardado } from '../lib/seguimiento.ts';
import { el, hoyLocal, porId } from './dom.ts';
import { pintar, ponerDeclaraciones } from './resultado.ts';
import type { Declaraciones } from '../lib/ahorro.ts';

const form = porId<HTMLFormElement>('asistente');
const inicio = porId('inicio');
const fin = porId('resultado');
const grupos = [...form.querySelectorAll<HTMLElement>('.grupo')];
let datos: Territorios = {};
/** Las comunes y las propias de las comunidades elegidas. */
let situaciones: Situacion[] = SITUACIONES;

const marcados = (nombre: string) => [...form.querySelectorAll<HTMLInputElement>(`input[name="${nombre}"]:checked`)].map((i) => i.value);
const anios = (nombre: string) => marcados(nombre).map(Number) as Anio[];
const elegidas = () => { const m = new Set(marcados('situacion')); return situaciones.filter((s) => m.has(s.id)); };
const ficha = (id: string) => [...form.querySelectorAll<HTMLElement>('.situacion')].find((f) => f.dataset.situacion === id)!;
const caja = (f: HTMLElement) => f.querySelector<HTMLInputElement>('input[name="situacion"]')!;
const elegidasEn = (g: HTMLElement) => elegidas().filter((s) => g.contains(ficha(s.id)));

// ------------------------------------------------------------------ Pantallas
let pantalla = 0;
const pantallas = () => [inicio, ...grupos.filter((g) => !g.dataset.vacio), fin];

// ------------------------------------------------------------------ Errores
function fallo(zona: HTMLElement, texto: string, foco?: HTMLElement | null) {
  const p = el('p', 'error', texto);
  p.setAttribute('role', 'alert');
  zona.append(p);
  zona.classList.add('con-error');
  if (!zona.contains(document.activeElement)) (foco ?? zona.querySelector<HTMLElement>('input, button'))?.focus();
  zona.scrollIntoView({ block: 'center' });
}
function limpiarFallos() {
  for (const e of form.querySelectorAll('.error')) e.remove();
  for (const z of form.querySelectorAll('.con-error')) z.classList.remove('con-error');
}

// ------------------------------------------------------------------ Sobre ti
const comunidad = porId<HTMLSelectElement>('comunidad');
const mudado = porId<HTMLInputElement>('mudado');
const porAnio = ANIOS.map((a) => [a, porId<HTMLSelectElement>(`comunidad-${a}`)] as const);
const donde = (): Residencia => Object.fromEntries(porAnio.map(([a, s]) => [a, mudado.checked ? s.value : comunidad.value]));
const aniosMadrid = () => { const d = donde(); return ANIOS.filter((a) => d[a] === 'madrid'); };
mudado.addEventListener('change', () => {
  porId('por-anio').hidden = !mudado.checked;
  porId('una-comunidad').hidden = mudado.checked;
  // Lo ya elegido sirve de punto de partida para todos los años.
  if (mudado.checked) for (const [, s] of porAnio) if (!s.value) s.value = comunidad.value;
});
function nacimiento(): number | null {
  const v = porId<HTMLInputElement>('nacimiento').value.trim();
  if (!v) return null;
  return /^(19\d\d|200\d|2010)$/.test(v) ? Number(v) : NaN;
}

// ---------------------------------------------------------------- Situaciones
/** Situación propia de una comunidad, con el mismo aspecto que las que ya trae la página. */
function crear(s: Situacion) {
  const opcion = (name: string, value: string, ...dentro: Node[]) => {
    const c = el('input');
    c.type = 'checkbox';
    c.name = name;
    c.value = value;
    return el('label', '', c, el('span', '', ...dentro));
  };
  const todos = el('button', 'enlace', 'Marcar todos');
  todos.type = 'button';
  todos.dataset.todos = '';
  const cuando = el('fieldset', 'cuando', el('legend', '', s.cuando!),
    el('div', 'anios', ...ANIOS.map((a) => opcion(`anio-${s.id}`, String(a), document.createTextNode(String(a))))), todos);
  cuando.hidden = true;
  const f = el('div', 'situacion', opcion('situacion', s.id, el('b', '', s.texto)), cuando);
  f.dataset.situacion = s.id;
  return f;
}

/** Deja solo lo que puede dar algo en las comunidades elegidas, con los años que valen para cada cosa. */
function preparar() {
  const d = donde();
  const nuevas = propias(d, datos);
  situaciones = [...SITUACIONES, ...nuevas];
  const caben = new Set(nuevas.map((s) => s.id));
  for (const f of [...porId('propias').children] as HTMLElement[]) if (!caben.delete(f.dataset.situacion!)) f.remove();
  for (const s of nuevas) if (caben.has(s.id)) porId('propias').append(crear(s));
  for (const s of situaciones) {
    const f = ficha(s.id);
    const valen = aniosUtiles(s, d, datos);
    f.hidden = !valen.length;
    if (f.hidden) caja(f).checked = false;
    acotar(f.querySelector('.cuando'), valen);
    abrir(f);
  }
  acotar(porId('dependiente'), aniosMadrid());
  porId('dependiente').hidden = !aniosMadrid().length;
  for (const g of grupos) {
    if (g.querySelector('.situacion:not([hidden])')) delete g.dataset.vacio;
    else g.dataset.vacio = 'si';
  }
}
function acotar(zona: HTMLElement | null, valen: Anio[]) {
  if (!zona) return;
  for (const c of zona.querySelectorAll<HTMLInputElement>('.anios input')) {
    const sirve = valen.includes(Number(c.value) as Anio);
    c.closest('label')!.hidden = !sirve;
    if (!sirve) c.checked = false;
  }
  const todos = zona.querySelector<HTMLElement>('[data-todos]');
  if (todos) todos.hidden = valen.length < 2;
}
/** Al marcar una situación se piden sus años ahí mismo. */
function abrir(f: HTMLElement) {
  const cuando = f.querySelector<HTMLElement>('.cuando');
  if (!cuando) return;
  cuando.hidden = !caja(f).checked;
  const posibles = [...cuando.querySelectorAll<HTMLInputElement>(':scope > .anios input')].filter((c) => !c.closest('label')!.hidden);
  // Con un solo año posible no hay nada que elegir.
  if (!cuando.hidden && posibles.length === 1) posibles[0]!.checked = true;
}
/** Los hijos se piden en la primera pantalla en la que hacen falta sus edades. */
function prepararHijos(g: HTMLElement) {
  const madrid = aniosMadrid().length > 0;
  const piden = (x: HTMLElement) => elegidasEn(x).some((s) => usaHijos(s, madrid));
  const antes = grupos.slice(0, grupos.indexOf(g)).some((x) => !x.dataset.vacio && piden(x));
  const zona = porId('hijos');
  if (!antes && zona.parentElement !== g) g.append(zona);
  zona.hidden = !grupos.some((x) => !x.dataset.vacio && piden(x));
  porId('ayuda-hijos').textContent = elegidas().some((s) => s.id === 'nacimiento')
    ? 'Añade a cada hijo que viviera contigo.'
    : 'Añade a los que vivían contigo. Sirve para comprobar sus edades.';
  if (!zona.hidden && !porId('lista-hijos').children.length) anadirHijo(false);
}
const grupoActual = () => grupos.find((g) => g === pantallas()[pantalla]);
function rotulo() {
  const g = grupoActual();
  if (!g) return;
  const ultima = pantalla === pantallas().length - 2;
  porId('seguir').textContent = ultima ? 'Ver resultado' : elegidasEn(g).length ? 'Seguir' : 'Nada de esto';
}
form.addEventListener('change', (e) => {
  const t = e.target as HTMLInputElement;
  if (t.name !== 'situacion') return;
  abrir(t.closest<HTMLElement>('.situacion')!);
  prepararHijos(grupoActual()!);
  rotulo();
});
// Al escribir, no al salir del campo: si el mensaje desapareciera al tocar el botón, este se movería bajo el dedo.
form.addEventListener('input', (e) => { if ((e.target as HTMLElement).closest('.con-error')) limpiarFallos(); });
form.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-todos]');
  if (!b) return;
  const cajas = [...b.parentElement!.querySelectorAll<HTMLInputElement>(':scope > .anios input')].filter((c) => !c.closest('label')!.hidden);
  const poner = cajas.some((c) => !c.checked);
  for (const c of cajas) c.checked = poner;
  limpiarFallos();
});

// --------------------------------------------------------------------- Hijos
let serie = 0;
function anadirHijo(foco = true) {
  const n = ++serie;
  const campo = (tipo: 'nacido' | 'adoptado', texto: string) => {
    const label = el('label', '', texto);
    const input = el('input');
    input.id = `${tipo}-${n}`;
    label.htmlFor = input.id;
    input.type = 'text';
    input.inputMode = 'numeric';
    input.maxLength = 4;
    input.autocomplete = 'off';
    input.dataset.campo = tipo;
    return el('div', '', label, input);
  };
  const quitar = el('button', 'enlace', 'Quitar');
  quitar.type = 'button';
  const fila = el('div', 'hijo', campo('nacido', 'Año en que nació'), campo('adoptado', 'Año de adopción, si la hubo'), quitar);
  quitar.addEventListener('click', () => { fila.remove(); porId('anadir-hijo').focus(); });
  porId('lista-hijos').append(fila);
  if (foco) fila.querySelector('input')?.focus();
}
porId('anadir-hijo').addEventListener('click', () => anadirHijo());

function leerHijos(avisar = true): Hijo[] | null {
  const lista: Hijo[] = [];
  if (porId('hijos').hidden) return lista;
  const mal = (zona: HTMLElement, texto: string, foco: HTMLElement | null) => { if (avisar) fallo(zona, texto, foco); return null; };
  for (const fila of porId('lista-hijos').children as Iterable<HTMLElement>) {
    const n = fila.querySelector<HTMLInputElement>('[data-campo="nacido"]')!;
    const a = fila.querySelector<HTMLInputElement>('[data-campo="adoptado"]')!;
    const [vn, va] = [n.value.trim(), a.value.trim()];
    if (!vn && !va) continue;
    const vale = (v: string) => /^(19[89]\d|20[01]\d|202[0-5])$/.test(v);
    if (!vale(vn)) return mal(fila, 'Escribe el año completo en que nació, entre 1980 y 2025.', n);
    if (va && (!vale(va) || Number(va) < Number(vn))) return mal(fila, 'El año de adopción no puede ser anterior al de nacimiento ni posterior a 2025.', a);
    lista.push({ nacimiento: Number(vn), adopcion: va ? Number(va) : null });
  }
  if (!lista.length && elegidas().some((s) => s.id === 'nacimiento')) return mal(porId('hijos'), 'Escribe al menos el año en que nació un hijo.', porId('lista-hijos').querySelector('input'));
  return lista;
}

// ---------------------------------------------------------------- Validación
function residenciaValida(): boolean {
  const zona = porId('zona-residencia');
  const ids = Object.values(donde());
  const vacio = mudado.checked ? porAnio.find(([, s]) => !s.value)?.[1] : comunidad;
  if (ids.some((c) => !c)) { fallo(zona, mudado.checked ? 'Elige una opción para cada año.' : 'Elige tu comunidad.', vacio); return false; }
  if (ids.some((c) => tributa(c))) return true;
  fallo(zona, ids.includes('fuera')
    ? 'Esta revisión requiere algún año de IRPF de régimen común. Vivir fuera de España no determina por sí solo tu residencia fiscal. Si tienes dudas, consúltalo con tu asesor.'
    : 'País Vasco y Navarra tienen su propio IRPF, con otras deducciones y otros plazos. Esta web no las cubre.', vacio);
  return false;
}
function valido(): boolean {
  limpiarFallos();
  if (pantalla === 0) {
    if (!residenciaValida()) return false;
    if (Number.isNaN(nacimiento())) { fallo(porId('zona-nacimiento'), 'Escribe el año completo, como 1992.'); return false; }
    return true;
  }
  const g = grupoActual()!;
  for (const s of elegidasEn(g)) {
    if (!s.cuando || anios(`anio-${s.id}`).length) continue;
    fallo(ficha(s.id), 'Marca al menos un año, o desmarca esta opción.', ficha(s.id).querySelector<HTMLElement>('.anios label:not([hidden]) input'));
    return false;
  }
  if (g.contains(porId('hijos')) && !leerHijos()) return false;
  if (pantalla === pantallas().length - 2 && !elegidas().length) {
    fallo(g.querySelector<HTMLElement>('.situaciones')!, 'No has marcado nada en ninguna pantalla. Si no te suena ninguna, no hay nada que mirar.');
    return false;
  }
  return true;
}

// ---------------------------------------------------------------- Resultado
function leerIngresos(): Estado['ingresos'] {
  const todos: Estado['ingresos'] = {};
  for (const f of form.querySelectorAll<HTMLElement>('.ingresos')) {
    const valor = (n: string) => f.querySelector<HTMLInputElement | HTMLSelectElement>(`[name="${n}"]`)!;
    const i: Ingresos = { modalidad: (valor('modalidad').value || null) as Ingresos['modalidad'] };
    for (const campo of ['base', 'baseFamilia'] as const) {
      const c = valor(campo);
      const v = leerImporte(c.value);
      const mal = Number.isNaN(v);
      c.setAttribute('aria-invalid', String(mal));
      // Un importe que no se entiende no se usa, y se avisa junto al campo.
      c.parentElement!.classList.toggle('mal', mal);
      i[campo] = mal ? null : v;
    }
    const m = valor('miembros').value;
    i.miembros = m ? Number(m) : null;
    todos[Number(f.dataset.anio) as Anio] = i;
  }
  return todos;
}
/** Las casillas copiadas de cada declaración, para los topes. Lo que no se entiende se marca y no se usa. */
function leerDeclaraciones(): Declaraciones {
  const todas: Declaraciones = {};
  const ingresos = leerIngresos();
  for (const f of form.querySelectorAll<HTMLElement>('.declaracion')) {
    const valor = (n: string) => {
      const c = f.querySelector<HTMLInputElement>(`[name="${n}"]`)!;
      const v = leerImporte(c.value);
      const mal = v !== null && !(v >= 0);
      c.setAttribute('aria-invalid', String(mal));
      c.parentElement!.classList.toggle('mal', mal);
      return mal ? null : v;
    };
    const [general, ahorro, integra, estatal, autonomica] = ['c0500', 'c0510', 'c0546', 'c0570', 'c0571'].map(valor);
    todas[Number(f.dataset.anio) as Anio] = {
      // Sin rentas del ahorro la 0510 está vacía, pero basta con la general para no pasarse.
      ...(general != null ? { base: general + (ahorro ?? 0) } : {}),
      ...(integra != null ? { integra } : {}), ...(estatal != null ? { estatal } : {}), ...(autonomica != null ? { autonomica } : {}),
    };
  }
  for (const [a, i] of Object.entries(ingresos)) {
    const anio = Number(a) as Anio;
    todas[anio] = { ...todas[anio], ...(i.base != null ? { imponible: i.base } : {}), ...(i.modalidad ? { modalidad: i.modalidad } : {}) };
  }
  return todas;
}
function calcular() {
  const estado: Estado = {
    madrid: aniosMadrid(),
    nacimiento: nacimiento(),
    elegidas: Object.fromEntries(elegidas().map((s) => [s.id, anios(`anio-${s.id}`)])),
    hijos: leerHijos(false) ?? [],
    dependiente: anios('dependiente'),
    ingresos: leerIngresos(),
  };
  const resultado = conAutonomicas(evaluar(aRespuestas(estado), hoyLocal()), donde(), datos, aMarcas(estado, situaciones));
  const sinEdad = new Set(utiles(resultado).filter((r) => r.faltaEdad).map((r) => r.regla)).size;
  porId('falta-edad').hidden = !sinEdad && !edadAqui;
  porId('ayuda-edad').textContent = sinEdad
    ? `Así sabremos si cumples la edad en ${sinEdad === 1 ? 'una deducción' : `${sinEdad} deducciones`}.`
    : 'El resultado ya tiene en cuenta tu edad.';
  const contexto = () => ({
    fecha: hoyLocal(), donde: donde(), nacimiento: estado.nacimiento, hijos: estado.hijos, ingresos: estado.ingresos,
    situaciones: elegidas().map((s) => ({ texto: s.texto, anios: estado.elegidas[s.id]! })),
  });
  const n = pintar(resultado, anotaciones, cumplidos, leerDeclaraciones(), contexto, guardar);
  guardar();
  return n;
}
/** Ha escrito el año de nacimiento en el propio resultado: el campo sigue ahí para poder corregirlo. */
let edadAqui = false;
const edad = porId<HTMLInputElement>('edad-resultado');
edad.addEventListener('input', () => {
  const guardado = porId<HTMLInputElement>('nacimiento');
  guardado.value = edad.value;
  const mal = Number.isNaN(nacimiento());
  const completo = edad.value.trim().length === 4;
  if (mal) guardado.value = '';
  else if (completo) edadAqui = true;
  edad.setAttribute('aria-invalid', String(mal && completo));
  const total = calcular();
  if (mal && completo) porId('ayuda-edad').textContent = 'Escribe el año completo, como 1992.';
  if (!mal) porId('aviso-accion').textContent = `Resultado actualizado: ${total} que mirar.`;
});
let espera = 0;
porId('afinar').addEventListener('input', () => {
  clearTimeout(espera);
  espera = window.setTimeout(() => {
    const n = calcular();
    porId('aviso-accion').textContent = `Resultado actualizado: ${n} que mirar.`;
  }, 400);
});

porId('limites').addEventListener('input', () => { ponerDeclaraciones(leerDeclaraciones()); guardar(); });

// ------------------------------------------------------------------ Guardado
// Solo si se pide, y solo en este navegador. La política de seguridad de la página impide enviarlo.
const LLAVE = 'rentas-anteriores';
const anotaciones: Anotaciones = {};
const cumplidos: Cumplidos = {};
const quiere = porId<HTMLInputElement>('guardar');
const camposIngresos = () => [...form.querySelectorAll<HTMLInputElement | HTMLSelectElement>('.ingresos input, .ingresos select, .declaracion input')];
const campoHijo = (fila: Element, c: 'nacido' | 'adoptado') => fila.querySelector<HTMLInputElement>(`[data-campo="${c}"]`)!;
function foto(): Guardado {
  return {
    version: 1, fecha: hoyLocal(), comunidad: comunidad.value, mudado: mudado.checked,
    porAnio: Object.fromEntries(porAnio.map(([a, s]) => [a, s.value])),
    nacimiento: porId<HTMLInputElement>('nacimiento').value,
    situaciones: Object.fromEntries(elegidas().map((s) => [s.id, anios(`anio-${s.id}`)])),
    dependiente: anios('dependiente'),
    hijos: porId('hijos').hidden ? [] : [...porId('lista-hijos').children].map((f) => ({ nacido: campoHijo(f, 'nacido').value, adoptado: campoHijo(f, 'adoptado').value })),
    ingresos: Object.fromEntries(camposIngresos().map((c) => [c.id, c.value])),
    anotaciones, cumplidos,
  };
}
function guardar() {
  if (!quiere.checked) return;
  try {
    localStorage.setItem(LLAVE, JSON.stringify(foto()));
  } catch {
    quiere.checked = false;
    porId('ayuda-guardar').textContent = 'Este navegador no deja guardar. Puedes copiar o imprimir el resumen.';
  }
}
function guardado(): Guardado | null {
  try { return leerGuardado(localStorage.getItem(LLAVE)); } catch { return null; }
}
function borrar() {
  try { localStorage.removeItem(LLAVE); } catch { /* sin permiso tampoco hay nada guardado */ }
}
quiere.addEventListener('change', () => {
  if (quiere.checked) guardar(); else borrar();
  porId('aviso-accion').textContent = quiere.checked ? 'Guardado en este dispositivo.' : 'No queda nada guardado en este dispositivo.';
});
function ofrecer() {
  const g = guardado();
  porId('guardado').hidden = !g;
  if (g) porId('fecha-guardado').textContent = `Está en este navegador, del ${fechaLarga(g.fecha)}.`;
}
porId('borrar-guardado').addEventListener('click', () => { quiere.checked = false; borrar(); ofrecer(); comunidad.focus(); });
porId('recuperar').addEventListener('click', async () => {
  const g = guardado();
  if (!g || ocupado) return;
  comunidad.value = g.comunidad;
  if (mudado.checked !== g.mudado) mudado.click();
  for (const [a, s] of porAnio) s.value = g.porAnio[a] ?? '';
  porId<HTMLInputElement>('nacimiento').value = g.nacimiento;
  if (!valido() || !(await descargar(porId('recuperar')))) return;
  preparar();
  const marcar = (nombre: string, as: Anio[]) => {
    for (const c of form.querySelectorAll<HTMLInputElement>(`input[name="${nombre}"]`)) c.checked = !c.closest('label')!.hidden && as.includes(Number(c.value) as Anio);
  };
  for (const s of situaciones) {
    const f = ficha(s.id);
    const as = g.situaciones[s.id];
    caja(f).checked = !!as && !f.hidden;
    marcar(`anio-${s.id}`, caja(f).checked ? as! : []);
    abrir(f);
  }
  marcar('dependiente', g.dependiente);
  porId('lista-hijos').replaceChildren();
  for (const h of g.hijos) {
    anadirHijo(false);
    const f = porId('lista-hijos').lastElementChild!;
    campoHijo(f, 'nacido').value = h.nacido;
    campoHijo(f, 'adoptado').value = h.adoptado;
  }
  for (const c of camposIngresos()) c.value = g.ingresos[c.id] ?? '';
  for (const k of Object.keys(anotaciones)) delete anotaciones[k];
  Object.assign(anotaciones, g.anotaciones);
  for (const k of Object.keys(cumplidos)) delete cumplidos[k];
  Object.assign(cumplidos, g.cumplidos);
  quiere.checked = true;
  // Se dejan las pantallas intermedias en el historial para que «atrás» funcione igual que siempre.
  const ps = pantallas();
  ps.forEach((p, n) => {
    if (!n) return;
    if (p !== fin) prepararHijos(p);
    history.pushState({ pantalla: n }, '');
  });
  mostrar(ps.length - 1);
});

// --------------------------------------------------------------- Navegación
function mostrar(n: number, foco = true) {
  if (n > 0) preparar();
  const ps = pantallas();
  pantalla = Math.min(n, ps.length - 1);
  const actual = ps[pantalla]!;
  for (const p of [inicio, ...grupos, fin]) p.hidden = p !== actual;
  const g = grupoActual();
  porId('barra-grupos').hidden = !g;
  if (g) { prepararHijos(g); rotulo(); }
  if (actual === fin) { edadAqui = false; edad.value = ''; edad.removeAttribute('aria-invalid'); calcular(); }
  document.body.dataset.pantalla = actual === inicio ? 'inicio' : actual === fin ? 'fin' : 'grupo';
  porId('progreso').textContent = g ? `${pantalla} de ${ps.length - 2}` : '';
  porId<HTMLElement>('avance').style.setProperty('--avance', String(pantalla / (ps.length - 1)));
  if (!foco) return;
  scrollTo(0, 0);
  actual.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
}
let ocupado = false;
/** Trae las deducciones de las comunidades elegidas. Si no se puede, lo dice. */
async function descargar(boton: HTMLElement): Promise<boolean> {
  ocupado = true;
  const texto = boton.textContent;
  // Con buena conexión no llega a verse; con mala, se nota que ha respondido.
  const lento = window.setTimeout(() => {
    boton.setAttribute('aria-busy', 'true');
    boton.textContent = 'Cargando…';
    porId('aviso-accion').textContent = 'Cargando las deducciones de tu comunidad.';
  }, 150);
  try {
    datos = await cargar(Object.values(donde()).filter((c) => c && c !== 'madrid'));
    return true;
  } catch {
    fallo(porId('zona-residencia'), 'No se han podido cargar las deducciones de tu comunidad. Revisa tu conexión y recarga la página.');
    return false;
  } finally {
    clearTimeout(lento);
    boton.removeAttribute('aria-busy');
    boton.textContent = texto;
    ocupado = false;
  }
}
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (ocupado || pantallas()[pantalla] === fin || !valido()) return;
  if (pantalla === 0 && !(await descargar(inicio.querySelector<HTMLElement>('button[type="submit"]')!))) return;
  history.pushState({ pantalla: pantalla + 1 }, '');
  mostrar(pantalla + 1);
});
// El botón «atrás» del navegador vuelve a la pantalla anterior sin perder nada.
addEventListener('popstate', (e) => {
  limpiarFallos();
  mostrar(Math.min((e.state as { pantalla?: number } | null)?.pantalla ?? 0, pantalla + 1));
});
for (const b of document.querySelectorAll('[data-atras]')) b.addEventListener('click', () => history.back());
// Si no está guardado, se perdería todo con un toque: hay que pulsar dos veces.
const denuevo = porId('empezar-de-nuevo');
let avisado = 0;
let desarmar = 0;
function calmar() {
  clearTimeout(desarmar);
  avisado = 0;
  denuevo.textContent = 'Empezar de nuevo';
}
denuevo.addEventListener('click', () => {
  // Un doble toque sin querer no cuenta como confirmación.
  if (avisado && Date.now() - avisado < 500) return;
  if (quiere.checked || avisado) { location.replace(location.pathname); return; }
  avisado = Date.now();
  denuevo.textContent = '¿Borrar todo?';
  porId('aviso-accion').textContent = 'Se borrará lo que has marcado. Pulsa otra vez para confirmarlo.';
  desarmar = window.setTimeout(calmar, 6000);
});
denuevo.addEventListener('blur', calmar);

form.noValidate = true;
form.reset(); // algunos navegadores restauran lo escrito al recargar
history.replaceState({ pantalla: 0 }, '');
// Desde la página de una comunidad se llega con ella ya elegida.
const pedida = location.hash.slice(1);
if (pedida && nombreComunidad(pedida) !== pedida) comunidad.value = pedida;
ofrecer();
document.body.classList.add('listo');
mostrar(0, false);
