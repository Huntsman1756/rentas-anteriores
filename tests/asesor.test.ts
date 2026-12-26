import { describe, expect, test } from 'vitest';
import normas from '../src/data/normas.json';
import { COMUNIDADES, cargar } from '../src/data/comunidades.ts';
import { ANIOS, REGLAS } from '../src/data/madrid.ts';
import { ESTATALES } from '../src/data/estatales.ts';
import { OTRAS } from '../src/data/otras.ts';
import { revisar } from '../src/lib/ahorro.ts';
import { informeAsesor, type Contexto, type Normas } from '../src/lib/asesor.ts';
import { mayores, papeles } from '../src/lib/informe.ts';
import { evaluar } from '../src/lib/motor.ts';
import { aRespuestas, type Estado } from '../src/lib/respuestas.ts';
import { clave, type Anotaciones } from '../src/lib/seguimiento.ts';
import { cambiados, porFecha } from '../scripts/vigilar.mjs';

const estado: Estado = { madrid: [...ANIOS], nacimiento: 1995, elegidas: { alquiler: [2023, 2024], ong: [2024], mudanza: [2024] }, hijos: [], dependiente: [], ingresos: { 2024: { modalidad: 'individual', base: 21000 } } };
const anios = evaluar(aRespuestas(estado), '2026-12-26');
const as: Anotaciones = {
  [clave('alquiler', 2023)]: { marca: 'si' },
  [clave('alquiler', 2024)]: { marca: 'no', gasto: 9000 },
  [clave('donativosOng', 2024)]: { marca: 'no', gastos: { general: 100 } },
};
const x: Contexto = {
  fecha: '2026-12-26', donde: Object.fromEntries(ANIOS.map((a) => [a, 'madrid'])), nacimiento: 1995, hijos: [], ingresos: estado.ingresos,
  situaciones: [{ texto: 'Vivía de alquiler <b>', anios: [2023, 2024] }],
};
const requisito = anios.find((a) => a.anio === 2024)!.resultados.find((r) => r.regla === 'alquiler')!.comprobar[0]!;
const informe = (cumplidos = {}) => informeAsesor(anios, as, { 2024: { estatal: 1000, autonomica: 2000 } }, cumplidos, x, normas as Normas);

describe('informe para el asesor', () => {
  test('cada resultado dice de dónde sale: norma, casilla, ficha y cuenta', () => {
    const t = informe();
    const alquiler = t.slice(t.indexOf('Alquiler de la vivienda habitual · 2024'));
    const uno = alquiler.slice(0, alquiler.indexOf('</section>'));
    expect(uno).toMatch(/De dónde sale:<\/b> Art/);
    expect(uno).toMatch(/casilla \d{4}/);
    expect(uno).toContain('irpf-2024-deducciones-autonomicas/comunidad-madrid/arrendamiento-vivienda-habitual.html');
    expect(uno).toContain('1.237,20 €');
    expect(t).toContain('0571: 2.000 €');
  });
  test('lo aplicado no se repite como pendiente, y lo marcado como cumplido se distingue', () => {
    expect(informe()).not.toContain('Alquiler de la vivienda habitual · 2023');
    const t = informe({ [clave('alquiler', 2024)]: [requisito] });
    expect(t.match(/☑/g)).toHaveLength(1);
    expect(t).toMatch(/faltan \d+ de \d+ por comprobar/);
  });
  test('avisa de sus límites y no deja pasar HTML', () => {
    const t = informe();
    expect(t).toContain('no un dictamen');
    expect(t).toContain('Vivía de alquiler &lt;b&gt;');
    expect(t).not.toMatch(/undefined|NaN|null|<script/);
  });
  test('impreso, los títulos no se quedan solos y el aviso se distingue sin el fondo', () => {
    const impreso = informe().split('@media print')[1]!.split('</style>')[0];
    expect(impreso).toContain('h2{break-after:avoid}h2+p{break-inside:avoid}');
    expect(impreso).toContain('.aviso{border:');
  });
  test('todas las deducciones y años tienen su norma, y no sobra ninguna', async () => {
    const datos = await cargar(COMUNIDADES.map(([id]) => id));
    const hay = [
      ...Object.entries({ ...ESTATALES, ...REGLAS, ...OTRAS }).flatMap(([id, r]) => Object.entries(r.anios).filter(([, g]) => g).map(([a]) => `${id}-${a}`)),
      ...Object.values(datos).flatMap((t) => t.deducciones.flatMap((d) => Object.keys(d.anios).map((a) => `${t.id}/${d.id}-${a}`))),
    ];
    expect(Object.values(normas).flat().sort()).toEqual(hay.sort());
  });
});

describe('por dónde empezar', () => {
  test('las que más pesan salen de mayor a menor', () => {
    const m = mayores(anios, revisar(anios, as).lineas);
    expect(m.map((y) => [y.nombre, y.importe])).toEqual([['Alquiler de la vivienda habitual', 1237.2], [expect.stringContaining('ona'), 80]]);
  });
  test('los papeles se agrupan, y no se piden los de lo ya aplicado', () => {
    const alquiler = papeles(anios, as).find((p) => p.para.some((y) => y.nombre === 'Alquiler de la vivienda habitual'))!;
    expect(alquiler.documento).toMatch(/^El contrato/);
    expect(alquiler.para.find((y) => y.nombre === 'Alquiler de la vivienda habitual')!.anios).toEqual([2024]);
  });
});

describe('vigilante', () => {
  const con = { aviso: 'Las copias de seguridad anteriores al 26' };
  test('hoy no hay nada que hacer; al acercarse o pasar el plazo, avisa', () => {
    expect(porFecha('2026-12-26', ANIOS, con)).toEqual([]);
    expect(porFecha('2027-05-01', ANIOS, { aviso: '' }).join()).toMatch(/Quedan 60 días.*2022.*Renta 2026/s);
    expect(porFecha('2027-04-30', [2022, 2023, 2024, 2025, 2026], { aviso: '' })).toEqual([]);
    expect(porFecha('2027-07-01', ANIOS, { aviso: '' }).join()).toContain('Renta 2022 pasó');
    expect(porFecha('2027-03-01', ANIOS, con).join()).toContain('copias de seguridad');
  });
  test('solo señala los artículos posteriores a la última lectura', () => {
    expect(cambiados([{ id: 'a1', fecha_actualizacion: '20251231' }, { id: 'a2', fecha_actualizacion: '20260101' }], '20251231').map((b: { id: string }) => b.id)).toEqual(['a2']);
  });
});
