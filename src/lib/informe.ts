// Textos del resultado que no dependen de la pantalla: resumen para copiar y recordatorio de calendario.
import casillas from '../data/casillas.json';
import { nombreComunidad } from '../data/comunidades.ts';
import type { Anio } from '../data/madrid.ts';
import { CALCULO } from '../data/calculo.ts';
import { frases, LIMITES, NIVEL, revisar, type Declaraciones, type Nivel, type Revision } from './ahorro.ts';
import { enumerar, euros, type Estado, type Resultado, type ResultadoAnio } from './motor.ts';
import { MARCAS, clave, marcaDe, type Anotaciones } from './seguimiento.ts';

const AYUDA = 'https://sede.agenciatributaria.gob.es/Sede/ayuda/consultas-informaticas/renta-ayuda-tecnica/';
/** Ver una declaración ya presentada. */
export const VER = 'https://sede.agenciatributaria.gob.es/Sede/ayuda/consultas-informaticas/otros-servicios-ayuda-tecnica/consulta-declaraciones-presentadas.html';
export const COMO: Record<Anio, { nombre: string; url: string }> = {
  2022: { nombre: 'solicitud de rectificación', url: `${AYUDA}renta-2022/modificacion-declaracion-presentada-renta-2022.html` },
  2023: { nombre: 'solicitud de rectificación', url: `${AYUDA}renta-2023/modificacion-declaracion-presentada-renta-2023.html` },
  2024: { nombre: 'autoliquidación rectificativa', url: `${AYUDA}renta-2024/modificacion-declaracion-presentada-renta-2024.html` },
  2025: { nombre: 'autoliquidación rectificativa', url: `${AYUDA}modificar-declaracion-presentada.html` },
};
/** Guías propias, por ejercicio. */
export const GUIA: Record<Anio, string> = { 2022: '/rectificar-renta/2022/', 2023: '/rectificar-renta/2023/', 2024: '/rectificar-renta/2024/', 2025: '/rectificar-renta/2025/' };
/** Dónde se declara cada deducción, según el modelo 100 de cada año. El mismo número puede ser otra cosa al año siguiente. */
const CASILLAS: Record<Anio, Record<string, string[]>> = casillas;
export function casilla(regla: string, anio: Anio): string | null {
  const c = CASILLAS[anio][regla];
  return c ? `${c.length > 1 ? 'casillas' : 'casilla'} ${enumerar(c)}` : null;
}
/** Qué conviene guardar para poder justificarla. Los requisitos dicen si hace falta algo más. */
export function documentos(regla: string): string {
  const r = Object.hasOwn(CALCULO, regla) ? CALCULO[regla]! : null;
  if (/dona|partidos/.test(regla)) return 'el certificado de la entidad con lo que donaste';
  if (r?.tipo === 'sueldo') return 'el certificado de retenciones de tu empresa';
  if (r?.tipo === 'hijos') return 'las facturas, los justificantes de pago y lo que recibiste en becas o ayudas';
  if (/mudanza|traslado|despobla|residir|residencia-|zonas?-rural/i.test(regla) && r?.tipo === 'fija') return 'el certificado de empadronamiento con sus fechas y lo que pruebe el resto, como el contrato de trabajo';
  if (r?.tipo === 'cuota') return 'el certificado de empadronamiento o el documento que demuestre tu situación';
  if (r?.tipo === 'fija') return 'los documentos que demuestren tu situación, como el libro de familia, el título de familia numerosa o el certificado de discapacidad';
  if (/obras|rehabilitacion-vivienda|adquisicion|inversion-vivienda/.test(regla)) return 'las facturas, los justificantes de pago y, si compraste, la escritura y el certificado del banco';
  if (/alquiler|arrendamiento-vivienda/i.test(regla)) return 'el contrato y los justificantes de pago del alquiler';
  if (/interes|hipoteca|prestamo/i.test(regla)) return 'el certificado del banco con lo que pagaste';
  return 'las facturas y los justificantes de pago';
}
export const nombreAmbito = (id: string) => (id === 'estatal' ? 'Estatal' : nombreComunidad(id));
export const ETIQUETA: Record<Estado, string> = {
  podria: 'Podría corresponderte',
  comprobar: 'Depende de un dato',
  mirar: 'Mira si cumples los requisitos',
  no: 'No parece',
};
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const fechaLarga = (iso: string) => {
  const [a, m, d] = iso.split('-').map(Number) as [number, number, number];
  return `${d} de ${MESES[m - 1]} de ${a}`;
};
export const diasHasta = (hoy: string, fin: string) => Math.round((Date.parse(fin) - Date.parse(hoy)) / 86_400_000);
export function quedan(hoy: string, fin: string) {
  const dias = diasHasta(hoy, fin);
  if (dias < 0) return 'Fecha orientativa pasada';
  if (dias === 0) return 'Hoy';
  if (dias < 60) return `Queda${dias === 1 ? '' : 'n'} ${dias} día${dias === 1 ? '' : 's'}`;
  const meses = Math.floor(dias / 30.44);
  if (meses < 24) return `Quedan ${meses} meses`;
  return `Quedan ${Math.floor(meses / 12)} años${meses % 12 >= 6 ? ' y medio' : ''}`;
}

/** La fecha calculada es prudente/orientativa, no una determinación de la prescripción. */
export const VENCIDO = 'Esta referencia no determina por sí sola si ha prescrito tu derecho. Consulta tu caso antes de descartarlo.';
export const AVISO_PLAZO = 'El plazo puede variar si presentaste tarde o hubo actuaciones que lo interrumpieron.';

export const utiles = (anios: ResultadoAnio[]) => anios.flatMap((a) => a.resultados).filter((r) => r.estado !== 'no');

export interface Tramo extends Pick<Resultado, 'estado' | 'motivo' | 'maximo' | 'porque' | 'comprobar' | 'nota'> { anios: Anio[] }
export interface Deduccion { regla: string; nombre: string; ambito: string; tramos: Tramo[]; fichas: [Anio, string][] }
export interface Descartada { nombre: string; anios: Anio[]; motivo: string; fichas: [Anio, string][] }
const ORDEN: Record<Estado, number> = { podria: 0, comprobar: 1, mirar: 2, no: 3 };

/** Cada deducción una sola vez, juntando los años en los que dice exactamente lo mismo. */
export function porDeduccion(anios: ResultadoAnio[]): { mirar: Deduccion[]; descartadas: Descartada[] } {
  const mirar = new Map<string, Deduccion>();
  const descartadas = new Map<string, Descartada>();
  for (const r of anios.flatMap((a) => a.resultados)) {
    if (r.estado === 'no') {
      const k = r.regla + r.motivo;
      const d: Descartada = descartadas.get(k) ?? { nombre: r.nombre, anios: [], motivo: r.motivo, fichas: [] };
      if (r.url) d.fichas.push([r.anio, r.url]);
      d.anios.push(r.anio);
      descartadas.set(k, d);
      continue;
    }
    const d = mirar.get(r.regla) ?? { regla: r.regla, nombre: r.nombre, ambito: r.ambito, tramos: [], fichas: [] };
    mirar.set(r.regla, d);
    if (r.url) d.fichas.push([r.anio, r.url]);
    const { estado, motivo, maximo, porque, comprobar, nota } = r;
    const nuevo = { estado, motivo, maximo, porque, comprobar, nota };
    const igual = d.tramos.find(({ anios: _, ...t }) => JSON.stringify(t) === JSON.stringify(nuevo));
    if (igual) igual.anios.push(r.anio);
    else d.tramos.push({ ...nuevo, anios: [r.anio] });
  }
  const mejor = (d: Deduccion) => Math.min(...d.tramos.map((t) => ORDEN[t.estado]));
  return { mirar: [...mirar.values()].sort((a, b) => mejor(a) - mejor(b)), descartadas: [...descartadas.values()] };
}

export interface Papel { documento: string; para: { nombre: string; anios: Anio[] }[] }
/** Qué papeles hay que reunir y para qué. Lo que ya se aplicó no cuenta. */
export function papeles(anios: ResultadoAnio[], as: Anotaciones): Papel[] {
  const m = new Map<string, Map<string, Anio[]>>();
  for (const r of utiles(anios)) {
    if (marcaDe(as, r.regla, r.anio) === 'si') continue;
    const d = documentos(r.regla);
    const para = m.get(d) ?? new Map<string, Anio[]>();
    m.set(d, para.set(r.nombre, [...(para.get(r.nombre) ?? []), r.anio]));
  }
  return [...m].map(([d, para]) => ({ documento: d.charAt(0).toUpperCase() + d.slice(1), para: [...para].map(([nombre, xs]) => ({ nombre, anios: xs })) }))
    .sort((a, b) => b.para.length - a.para.length);
}
export interface Mayor { nombre: string; anio: Anio; importe: number; nivel: Nivel }
/** Las pendientes que más suman, de las que se han podido calcular. */
export function mayores(anios: ResultadoAnio[], lineas: Revision['lineas'], cuantas = 3): Mayor[] {
  return anios.filter((a) => a.abierto).flatMap((a) => utiles([a])).flatMap((r) => {
    const l = lineas[clave(r.regla, r.anio)];
    return l?.importe ? [{ nombre: r.nombre, anio: r.anio, importe: l.importe, nivel: l.nivel }] : [];
  }).sort((a, b) => b.importe - a.importe).slice(0, cuantas);
}

/** Primer año, anterior al de `r`, en el que ya se piden exactamente los mismos requisitos. */
export function mismosRequisitos(r: Resultado, anios: ResultadoAnio[]): Anio | null {
  const igual = utiles(anios).find((x) => x.regla === r.regla && x.comprobar.join() === r.comprobar.join());
  return igual && igual.anio < r.anio && r.comprobar.length ? igual.anio : null;
}

export function resumen(anios: ResultadoAnio[], anotaciones: Anotaciones = {}, declaraciones: Declaraciones = {}): string {
  const cuentas = revisar(anios, anotaciones, declaraciones);
  const lineas = ['Deducciones de la Renta para revisar', 'Orientación automática. No confirma el derecho a deducir ni garantiza una devolución. Revisa la norma de cada año y tus justificantes con tu asesor fiscal.', AVISO_PLAZO, ''];
  for (const a of anios) {
    if (a.aviso) lineas.push(`RENTA ${a.anio} · Sin revisar. ${a.aviso}`, '');
    const todas = a.resultados.filter((r) => r.estado !== 'no');
    if (!todas.length) continue;
    const ya = todas.filter((r) => marcaDe(anotaciones, r.regla, r.anio) === 'si');
    const rs = todas.filter((r) => !ya.includes(r));
    lineas.push(`RENTA ${a.anio} (fecha orientativa: ${fechaLarga(a.caduca)}, con una ${COMO[a.anio].nombre})`);
    if (!a.abierto) lineas.push(VENCIDO);
    for (const r of rs) {
      lineas.push(`- ${r.nombre} (${nombreAmbito(r.ambito)}). ${ETIQUETA[r.estado]}.`);
      const nota = anotaciones[clave(r.regla, r.anio)];
      if (nota) lineas.push(`  En mi declaración: ${MARCAS[nota.marca].toLowerCase()}${nota.importe === undefined ? '' : `, declaré ${euros(nota.importe)}`}.`);
      const cuenta = cuentas.lineas[clave(r.regla, r.anio)];
      if (cuenta) lineas.push(`  ${[`${NIVEL[cuenta.nivel]}.`, cuenta.texto, ...cuenta.avisos].join(' ')}`);
      if (r.estado !== 'podria' && r.motivo) lineas.push(`  ${r.motivo}`);
      if (r.porque) lineas.push(`  ${r.porque}`);
      if (r.maximo) lineas.push(`  Cuantía: ${r.maximo}.`);
      if (r.nota) lineas.push(`  ${r.nota}`);
      const mismos = mismosRequisitos(r, anios);
      if (mismos) lineas.push(`  [ ] Los mismos requisitos que en la Renta ${mismos}.`);
      else for (const c of r.comprobar) lineas.push(`  [ ] ${c}`);
      const c = casilla(r.regla, r.anio);
      if (c && nota) lineas.push(`  Va en ${c.startsWith('casillas') ? 'las' : 'la'} ${c}. Guarda ${documentos(r.regla)}.`);
      if (c && !nota) lineas.push(`  Para saber si ya la aplicaste en ${r.anio}: ${c} de aquella declaración.`);
      if (r.url) lineas.push(`  Ficha oficial: ${r.url}`);
    }
    if (ya.length) lineas.push(`Ya aplicadas: ${ya.map((r) => r.nombre).join('; ')}.`);
    lineas.push('');
  }
  const total = frases(cuentas);
  if (total.length) lineas.push('AHORRO POSIBLE', ...total, LIMITES);
  return lineas.join('\n').trim();
}

/** Aviso de calendario 30 días antes del fin del plazo. No incluye ninguna respuesta. */
export function recordatorio(anio: Anio, caduca: string, ahora: Date): string {
  const dia = caduca.replace(/-/g, '');
  const siguiente = new Date(Date.parse(caduca) + 86_400_000).toISOString().slice(0, 10).replace(/-/g, '');
  const sello = `${ahora.toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`;
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//rentas-anteriores//ES', 'BEGIN:VEVENT',
    `UID:renta-${anio}-${sello}@rentas-anteriores`, `DTSTAMP:${sello}`,
    `DTSTART;VALUE=DATE:${dia}`, `DTEND;VALUE=DATE:${siguiente}`,
    `SUMMARY:Fecha orientativa para revisar la Renta ${anio}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:Revisar el plazo de la Renta ${anio}`, 'TRIGGER:-P30D', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n');
}
