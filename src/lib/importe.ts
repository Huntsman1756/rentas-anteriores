/**
 * Lee un importe escrito a la española: "21.500,75", "21500", "21500,5", "21.500".
 * null si está vacío; NaN si no se entiende (mejor avisar que suponer).
 */
export function leerImporte(texto: string): number | null {
  const t = texto.replace(/[\s€]/g, '');
  if (!t) return null;
  if (!/^-?(\d+|\d{1,3}(\.\d{3})+)(,\d{1,2})?$/.test(t)) return NaN;
  return Number(t.replace(/\./g, '').replace(',', '.'));
}
