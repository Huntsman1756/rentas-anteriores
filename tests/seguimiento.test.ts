import { describe, expect, test } from 'vitest';
import { resumen } from '../src/lib/informe.ts';
import { evaluar } from '../src/lib/motor.ts';
import { clave, contar, leerGuardado, type Anotaciones } from '../src/lib/seguimiento.ts';

test('un número guardado que no es finito se descarta', () => {
  const crudo = '{"version":1,"fecha":"2026-12-25","anotaciones":{"a":{"marca":"parte","importe":1e999,"gasto":1e999},"b":{"marca":"parte","importe":10,"gasto":20}}}';
  expect(leerGuardado(crudo)!.anotaciones).toEqual({ a: { marca: 'parte' }, b: { marca: 'parte', importe: 10, gasto: 20 } });
});

const anios = evaluar({ nacimiento: 1995, hijos: [], anios: {
  2022: { madrid: true, alquiler: true, sucesos: ['donativosOng'] },
  2023: { madrid: true, alquiler: true },
  2024: { madrid: true },
} }, '2026-12-25');

describe('seguimiento', () => {
  test('sin anotar nada, todo está sin mirar y los años vacíos no salen', () => {
    const { filas, total } = contar(anios, {});
    expect(filas.map((f) => f.anio)).toEqual([2022, 2023]);
    expect(total).toEqual({ detectadas: 3, aplicadas: 0, pendientes: 0, sinComprobar: 3 });
  });
  test('aplicada en parte sigue pendiente, y las columnas cuadran', () => {
    const as: Anotaciones = { [clave('alquiler', 2022)]: { marca: 'si' }, [clave('donativosOng', 2022)]: { marca: 'parte', importe: 50 }, [clave('alquiler', 2023)]: { marca: 'no' } };
    const { filas, total } = contar(anios, as);
    expect(filas[0]).toEqual({ anio: 2022, detectadas: 2, aplicadas: 1, pendientes: 1, sinComprobar: 0 });
    expect(total.aplicadas + total.pendientes + total.sinComprobar).toBe(total.detectadas);
  });
  test('una anotación de algo que ya no sale no cuenta', () => {
    expect(contar(anios, { [clave('nacimiento', 2022)]: { marca: 'no' } }).total.pendientes).toBe(0);
  });
  test('el resumen aparta lo aplicado y dice lo declarado en parte', () => {
    const t = resumen(anios, { [clave('alquiler', 2022)]: { marca: 'si' }, [clave('donativosOng', 2022)]: { marca: 'parte', importe: 50.5 } });
    const de2022 = t.slice(t.indexOf('RENTA 2022'), t.indexOf('RENTA 2023'));
    expect(de2022).toContain('Ya aplicadas: Alquiler de la vivienda habitual.');
    expect(de2022).not.toContain('- Alquiler');
    expect(de2022).toContain('la apliqué en parte, declaré 50,50 €');
    expect(t.slice(t.indexOf('RENTA 2023'))).toContain('- Alquiler');
  });
});

describe('lo guardado en el dispositivo', () => {
  const bueno = {
    version: 1, fecha: '2026-12-25', comunidad: 'madrid', mudado: false, porAnio: {}, nacimiento: '1995', situaciones: { alquiler: [2022, 2023] },
    dependiente: [], hijos: [{ nacido: '2020', adoptado: '' }], ingresos: { 'base-2022': '20.000' }, anotaciones: { 'alquiler|2022': { marca: 'parte', importe: 100 } },
    cumplidos: { 'alquiler|2022': ['Que fuera tu vivienda habitual.'] },
  };
  test('lo guardado antes de poder marcar requisitos sigue valiendo', () => {
    const { cumplidos: _, ...antes } = bueno;
    expect(leerGuardado(JSON.stringify(antes))).toEqual({ ...antes, cumplidos: {} });
  });
  test('se recupera igual que se guardó', () => expect(leerGuardado(JSON.stringify(bueno))).toEqual(bueno));
  test('lo que no se entiende no rompe nada', () => {
    for (const x of [null, '', '{', '[]', 'null', '{"version":2}', '{"version":1}']) expect(leerGuardado(x)).toBeNull();
    const raro = leerGuardado(JSON.stringify({ ...bueno, hijos: 3, situaciones: { alquiler: 'x', b: [1999, 2024] }, anotaciones: { a: { marca: 'constructor' }, b: 'no', c: { marca: 'parte', importe: -4 } } }))!;
    expect(raro.hijos).toEqual([]);
    expect(raro.situaciones).toEqual({ alquiler: [], b: [2024] });
    expect(raro.anotaciones).toEqual({ c: { marca: 'parte' } });
  });
});
