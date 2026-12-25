/** Minúsculas y sin tildes, para que «guarderia» encuentre «Guardería». */
export const llano = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Palabras de la calle que las fichas dicen de otra manera. */
const TAMBIEN: Record<string, string[]> = {
  guarderia: ['escuela infantil', 'escuelas infantiles', 'educacion infantil'],
  coche: ['vehiculo'],
  ingles: ['idioma'],
  dentista: ['dental', 'odontolog'],
  gafas: ['lentes', 'optic'],
  solar: ['fotovoltaic', 'renovable'],
  paro: ['desemple'],
  minusvalia: ['discapacidad'],
};
/** Palabras que no ayudan a distinguir una deducción de otra. */
const VACIAS = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'en', 'por', 'para', 'con', 'mi', 'mis', 'un', 'una', 'y', 'o', 'a']);

/** Quita el plural para que «alquileres» y «libros» encuentren también el singular. */
const raiz = (p: string) => (p.length > 5 && /[lnrdz]es$/.test(p) ? p.slice(0, -2) : p.length > 3 && p.endsWith('s') ? p.slice(0, -1) : p);

/** 2 si todas las palabras están en el nombre, 1 si alguna solo sale en el texto, 0 si falta alguna. */
export function encaja(consulta: string, nombre: string, texto: string): 0 | 1 | 2 {
  const palabras = llano(consulta).split(/[^a-z0-9]+/).filter((p) => p && !VACIAS.has(p));
  const [n, t] = [llano(nombre), llano(texto)];
  const esta = (p: string, donde: string) => [raiz(p), ...(TAMBIEN[p] ?? TAMBIEN[raiz(p)] ?? [])].some((x) => donde.includes(x));
  if (palabras.every((p) => esta(p, n))) return 2;
  return palabras.every((p) => esta(p, n) || esta(p, t)) ? 1 : 0;
}
