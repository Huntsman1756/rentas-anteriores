import { encaja } from '../lib/buscar.ts';

/** Filtra las fichas de la página. Lo que se escribe no sale del navegador. */
const caja = document.getElementById('buscador')!;
const campo = document.getElementById('buscar') as HTMLInputElement;
const cuantas = document.getElementById('encontradas')!;
const grupos = [...document.querySelectorAll<HTMLElement>('.fichas')].map((nodo) => ({
  nodo,
  titulo: nodo.previousElementSibling as HTMLElement,
  fichas: [...nodo.querySelectorAll<HTMLElement>(':scope > details')].map((ficha) => ({
    ficha,
    nombre: ficha.querySelector('summary')!.firstChild!.textContent!,
    texto: ficha.textContent!,
  })),
}));

function filtrar() {
  let enNombre = 0;
  let enTexto = 0;
  for (const g of grupos) {
    const con = g.fichas.map((f) => ({ ...f, nota: encaja(campo.value, f.nombre, f.texto) }));
    for (const f of con) {
      f.ficha.hidden = !f.nota;
      if (f.nota === 2) enNombre++;
      if (f.nota === 1) enTexto++;
    }
    // Primero las que lo llevan en el nombre; dentro de cada grupo se conserva el orden.
    g.nodo.append(...con.sort((a, b) => b.nota - a.nota).map((f) => f.ficha));
    g.titulo.hidden = g.nodo.hidden = con.every((f) => !f.nota);
  }
  const total = enNombre + enTexto;
  cuantas.textContent = !campo.value.trim() ? ''
    : !total ? 'No hay ninguna con esas palabras. Prueba con una sola, por ejemplo «alquiler».'
    : `${total} ${total === 1 ? 'deducción' : 'deducciones'}.${enTexto ? ` ${enTexto === total ? (total === 1 ? 'Lo menciona' : 'Lo mencionan') : `${enTexto} solo lo ${enTexto === 1 ? 'menciona' : 'mencionan'}`} en el detalle.` : ''}`;
}
caja.hidden = false;
campo.addEventListener('input', filtrar);
// Al volver atrás, el navegador puede devolver el texto que había.
addEventListener('pageshow', () => { if (campo.value) filtrar(); });
