import { describe, expect, it } from 'vitest';
import { encaja } from '../src/lib/buscar.ts';

describe('buscador de deducciones', () => {
  it('no distingue tildes, mayúsculas ni plurales', () => {
    expect(encaja('GUARDERIA', 'Gastos de guardería', '')).toBe(2);
    expect(encaja('alquileres', 'Alquiler de la vivienda habitual', '')).toBe(2);
    expect(encaja('libros', 'Libro de texto', '')).toBe(2);
    expect(encaja('gimnasios', 'Cuotas de gimnasio y deporte', '')).toBe(2);
  });
  it('separa lo que está en el nombre de lo que solo sale en los requisitos', () => {
    expect(encaja('alquiler', 'Alquiler de la vivienda', 'x')).toBe(2);
    expect(encaja('alquiler', 'Cuidado de familiares', 'Que no cobres un alquiler')).toBe(1);
    expect(encaja('alquiler', 'Donativos', 'Que dones dinero')).toBe(0);
  });
  it('pide todas las palabras, sin contar las vacías', () => {
    expect(encaja('alquiler de jóvenes', 'Alquiler', 'Para jóvenes')).toBe(1);
    expect(encaja('alquiler barco', 'Alquiler', 'Para jóvenes')).toBe(0);
  });
  it('entiende algunas palabras de la calle', () => {
    expect(encaja('coche', 'Compra de vehículos eléctricos', '')).toBe(2);
    expect(encaja('guarderías', 'Escuelas infantiles para hijos de 0 a 3 años', '')).toBe(2);
    expect(encaja('inglés', 'Clases de idiomas de los hijos', '')).toBe(2);
  });
  it('sin nada escrito encaja todo', () => {
    expect(encaja('  ', 'Donativos', '')).toBe(2);
  });
});
