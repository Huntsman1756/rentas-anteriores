export const porId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

/** Que «€» y «%» no salten de línea sin su cifra. */
const pegar = (h: Node | string) => (typeof h === 'string' ? h.replace(/(\d) ([€%])/g, '$1\u00a0$2') : h);

/** Crea un elemento. Siempre texto, nunca HTML. */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, clase = '', ...hijos: (Node | string)[]): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  if (clase) n.className = clase;
  n.append(...hijos.map(pegar));
  return n;
}
export function enlace(texto: string, url: string) {
  const a = el('a', '', texto);
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  return a;
}
export function hoyLocal() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
