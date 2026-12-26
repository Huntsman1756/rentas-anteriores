import { describe, expect, test } from 'vitest';
import { ANIOS } from '../src/data/madrid.ts';
import { ESTATALES } from '../src/data/estatales.ts';
import { OTRAS } from '../src/data/otras.ts';
import { SITUACIONES as TODAS, aniosUtiles } from '../src/data/situaciones.ts';
import { fechaLarga, mismosRequisitos, porDeduccion, quedan, recordatorio, resumen } from '../src/lib/informe.ts';
import { evaluar } from '../src/lib/motor.ts';
import { aRespuestas, type Estado } from '../src/lib/respuestas.ts';

const base: Estado = { madrid: [...ANIOS], nacimiento: 1995, elegidas: {}, hijos: [], dependiente: [], ingresos: {} };
const vivia = (c: string) => Object.fromEntries(ANIOS.map((a) => [a, c]));
/** Las que dan algo estatal o de Madrid; las de otras comunidades se prueban en autonomicas.test.ts. */
const SITUACIONES = TODAS.filter((s) => aniosUtiles(s, vivia('madrid'), {}).length);
const HOY = '2026-12-24';

describe('de lo marcado a las reglas', () => {
  test('toda deducción tiene su pregunta y no hay identificadores repetidos', () => {
    const sucesos: string[] = SITUACIONES.flatMap((s) => ('sucesos' in s.efecto ? s.efecto.sucesos : []));
    // Maternidad sale de los hijos y guardería, de los gastos.
    expect([...sucesos, 'maternidad', 'guarderia'].sort()).toEqual([...Object.keys(OTRAS), ...Object.keys(ESTATALES)].sort());
    expect(new Set(TODAS.map((s) => s.id)).size).toBe(TODAS.length);
  });
  test('cada situación, sola, da algún resultado que mirar', () => {
    for (const s of SITUACIONES) {
      const r = evaluar(aRespuestas({ ...base, elegidas: { [s.id]: [...ANIOS] }, hijos: [{ nacimiento: 2023 }] }), HOY);
      expect(r.flatMap((a) => a.resultados).some((x) => x.estado !== 'no'), s.id).toBe(true);
    }
  });
  test('las de Madrid solo cuentan los años marcados y vividos allí', () => {
    const r = evaluar(aRespuestas({ ...base, madrid: [2024, 2025], elegidas: { alquiler: [2023, 2024] } }), HOY);
    expect(r.map((a) => [a.anio, a.resultados.length])).toEqual([[2022, 0], [2023, 0], [2024, 1], [2025, 0]]);
  });
  test('fuera de Madrid: cada situación que se ofrece da alguna estatal, y ninguna de Madrid', () => {
    for (const s of SITUACIONES) {
      const hijos = s.id === 'nacimiento' || s.id === 'guarderia' ? [{ nacimiento: 2023 }] : [];
      const rs = evaluar(aRespuestas({ ...base, madrid: [], elegidas: { [s.id]: s.anios ?? [...ANIOS] }, hijos }), HOY).flatMap((a) => a.resultados);
      expect(rs.every((x) => x.ambito === 'estatal'), s.id).toBe(true);
      expect(rs.some((x) => x.estado !== 'no'), s.id).toBe(aniosUtiles(s, vivia('ceuta-melilla'), {}).length > 0);
    }
  });
  test('la dependencia no cuenta sin empleada de hogar', () => {
    const r = aRespuestas({ ...base, dependiente: [2024] });
    expect(r.anios[2024]).not.toHaveProperty('dependiente');
  });
  test('el título de familia numerosa sube también la deducción por empleada de hogar', () => {
    const r = aRespuestas({ ...base, elegidas: { empleada: [2023, 2024], titulo: [2024] } });
    expect([r.anios[2023]!.familiaNumerosa, r.anios[2024]!.familiaNumerosa]).toEqual([false, true]);
  });
});

describe('informe', () => {
  const anios = evaluar(aRespuestas({ ...base, elegidas: { alquiler: [2022], variable: [2022] } }), HOY);
  test('los descartes conservan la ficha del ejercicio correspondiente', () => {
    const descartes = porDeduccion(anios).descartadas;
    const referencias = anios.flatMap((a) => a.resultados.filter((r) => r.estado === 'no' && r.url));
    expect(referencias.length).toBeGreaterThan(0);
    for (const r of referencias) {
      expect(descartes.find((d) => d.nombre === r.nombre && d.motivo === r.motivo)?.fichas).toContainEqual([r.anio, r.url]);
    }
  });
  test('el resumen lleva plazo y enlaces, y no incluye lo descartado', () => {
    const t = resumen(anios);
    expect(t).toContain('RENTA 2022 (fecha orientativa: 30 de junio de 2027, con una solicitud de rectificación)');
    expect(t).toContain('El plazo puede variar');
    expect(t).toContain('con tu asesor fiscal');
    expect(t).toContain('https://sede.agenciatributaria.gob.es/');
    expect(t).not.toContain('Subida de los intereses');
    expect(t).not.toContain('RENTA 2023');
  });
  test('pasado el plazo general, el resumen lo dice y conserva la deducción', () => {
    const t = resumen(evaluar(aRespuestas({ ...base, elegidas: { alquiler: [2022] } }), '2027-07-01'));
    expect(t).toContain('RENTA 2022 (fecha orientativa: 30 de junio de 2027');
    expect(t).toContain('no determina por sí sola si ha prescrito tu derecho');
    expect(t).toContain('lquiler');
  });
  test('una mudanza en 2024 explica el segundo año, aunque falte la edad, y no repite los requisitos', () => {
    const r = evaluar(aRespuestas({ ...base, nacimiento: null, elegidas: { mudanza: [2024] } }), HOY);
    const [uno, dos] = r.flatMap((a) => a.resultados);
    expect([uno!.anio, dos!.anio, uno!.maximo, dos!.maximo]).toEqual([2024, 2025, '1.000 € en esta renta', '1.000 € en esta renta']);
    expect(uno!.porque).toBe('Se aplica durante dos años y este es el primero.');
    expect(dos!.porque).toBe('Se aplica durante dos años y este es el segundo, por lo que marcaste en 2024.');
    expect([uno!.faltaEdad, dos!.faltaEdad]).toEqual([true, true]);
    expect([mismosRequisitos(uno!, r), mismosRequisitos(dos!, r)]).toEqual([null, 2024]);
    const t = resumen(r);
    expect(t.match(/2\.500 habitantes/g)).toHaveLength(1);
    expect(t).toContain('Los mismos requisitos que en la Renta 2024');
  });
  test('solo pide la edad si sirve para aclarar algo', () => {
    const falta = (nacimiento: number | null, id: string) =>
      evaluar(aRespuestas({ ...base, nacimiento, elegidas: { [id]: [2024] } }), HOY).flatMap((a) => a.resultados).some((r) => r.faltaEdad);
    expect([falta(null, 'alquiler'), falta(1995, 'alquiler'), falta(null, 'ong')]).toEqual([true, false, false]);
  });
  test('tiempo restante', () => {
    expect(quedan(HOY, '2027-06-30')).toBe('Quedan 6 meses');
    expect(quedan('2027-06-29', '2027-06-30')).toBe('Queda 1 día');
    expect(quedan('2027-06-30', '2027-06-30')).toBe('Hoy');
    expect(quedan('2027-07-01', '2027-06-30')).toBe('Fecha orientativa pasada');
    expect(quedan(HOY, '2030-06-30')).toBe('Quedan 3 años y medio');
    expect(quedan(HOY, '2029-01-30')).toBe('Quedan 2 años');
    expect(fechaLarga('2027-06-30')).toBe('30 de junio de 2027');
  });
  test('el recordatorio es un calendario válido y no lleva respuestas', () => {
    const t = recordatorio(2022, '2027-06-30', new Date('2026-12-24T10:00:00Z'));
    expect(t).toContain('DTSTART;VALUE=DATE:20270630\r\nDTEND;VALUE=DATE:20270701');
    expect(t).toContain('SUMMARY:Fecha orientativa para revisar la Renta 2022');
    expect(t).toContain('DESCRIPTION:Revisar el plazo de la Renta 2022');
    expect(t).toContain('DTSTAMP:20261224T100000Z');
    expect(t.split('\r\n').every((l) => new TextEncoder().encode(l).length <= 75)).toBe(true);
    expect(t).not.toMatch(/alquiler|1995/i);
  });
});
