import { expect, test } from 'vitest';
import { leerImporte } from '../src/lib/importe.ts';

test.each([
  ['', null], ['  ', null], ['21500', 21500], ['21.500', 21500], ['21.500,75', 21500.75],
  ['21500,5', 21500.5], ['1.234.567', 1234567], [' 21.500 € ', 21500], ['0', 0], ['-300', -300],
])('%j → %j', (texto, n) => expect(leerImporte(texto)).toBe(n));

// "21500.75" podría ser decimal inglés o un error: se pide corregirlo en vez de leer 2.150.075.
test.each(['21500.75', '21.50', '1,234.50', 'abc', '21,500,75'])('%j no se entiende', (t) => expect(leerImporte(t)).toBeNaN());
