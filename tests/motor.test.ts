import { describe, expect, test } from 'vitest';
import { ANIOS, REGLAS, type Anio, type ReglaId } from '../src/data/madrid.ts';
import { ESTATALES, type EstatalId } from '../src/data/estatales.ts';
import { OTRAS, type Otra, type OtraId } from '../src/data/otras.ts';
import { abierto, euros, evaluar, type DatosAnio, type Hijo, type Resultado } from '../src/lib/motor.ts';

const HOY = '2026-12-24';

function uno(regla: ReglaId, anio: Anio, d: DatosAnio, nacimiento: number | null = null, hijos: Hijo[] = []): Resultado | undefined {
  const [r] = evaluar({ nacimiento, hijos, anios: { [anio]: { madrid: true, ...d } } }, HOY);
  return r!.resultados.find((x) => x.regla === regla);
}

describe('alquiler: la edad cambia según el año', () => {
  // [año, edad a 31 de diciembre, estado]
  const casos: [Anio, number, string][] = [
    [2022, 34, 'podria'], [2022, 35, 'comprobar'], [2022, 39, 'comprobar'], [2022, 40, 'no'],
    [2023, 34, 'podria'], [2023, 35, 'comprobar'], [2023, 39, 'comprobar'], [2023, 40, 'no'],
    [2024, 35, 'podria'], [2024, 39, 'podria'], [2024, 40, 'no'],
    [2025, 35, 'podria'], [2025, 39, 'podria'], [2025, 40, 'no'],
  ];
  test.each(casos)('%i con %i años → %s', (anio, edad, estado) => {
    expect(uno('alquiler', anio, { alquiler: true }, anio - edad)?.estado).toBe(estado);
  });
  test('sin año de nacimiento no se afirma nada', () => {
    expect(uno('alquiler', 2024, { alquiler: true })?.estado).toBe('comprobar');
  });
  test('el máximo de 2022 no es el de 2023', () => {
    expect(uno('alquiler', 2022, { alquiler: true }, 1995)?.maximo).toContain('1.000 €');
    expect(uno('alquiler', 2023, { alquiler: true }, 1995)?.maximo).toContain('1.237,20 €');
  });
  test('el ITP solo se avisa en 2022 y 2023', () => {
    for (const anio of ANIOS) {
      const aviso = uno('alquiler', anio, { alquiler: true }, 1995)!.comprobar.some((c) => c.includes('ITP'));
      expect(aviso).toBe(anio <= 2023);
    }
  });
  test('la fianza se avisa siempre', () => {
    for (const anio of ANIOS)
      expect(uno('alquiler', anio, { alquiler: true }, 1995)!.comprobar.join()).toContain('fianza');
  });
});

describe('límites de ingresos', () => {
  const con = (anio: Anio, ingresos: DatosAnio['ingresos']) => uno('alquiler', anio, { alquiler: true, ingresos }, 1995);
  test('justo en el límite vale; un céntimo más, no', () => {
    expect(con(2024, { modalidad: 'individual', base: 26414.22 })?.estado).toBe('podria');
    expect(con(2024, { modalidad: 'individual', base: 26414.23 })?.estado).toBe('no');
    expect(con(2022, { modalidad: 'individual', base: 25620 })?.estado).toBe('podria');
    expect(con(2022, { modalidad: 'individual', base: 25620.01 })?.estado).toBe('no');
    expect(con(2022, { modalidad: 'conjunta', base: 36200 })?.estado).toBe('podria');
    expect(con(2022, { modalidad: 'conjunta', base: 36200.01 })?.estado).toBe('no');
  });
  test('sin modalidad, entre los dos límites queda en duda', () => {
    expect(con(2024, { base: 30000 })?.estado).toBe('comprobar');
    expect(con(2024, { base: 40000 })?.estado).toBe('no');
  });
  test('la unidad familiar puede descartar aunque tu base encaje', () => {
    expect(con(2024, { modalidad: 'individual', base: 20000, baseFamilia: 61860 })?.estado).toBe('podria');
    expect(con(2024, { modalidad: 'individual', base: 20000, baseFamilia: 61860.01 })?.estado).toBe('no');
  });
  test('sin ingresos se pide comprobarlos', () => {
    expect(con(2024, undefined)!.comprobar.join()).toContain('0435');
  });
  test('por miembro: 30.000 en 2022 y 30.930 después', () => {
    const edu = (anio: Anio, baseFamilia: number) =>
      uno('educacion', anio, { gastos: ['idiomas'], ingresos: { baseFamilia, miembros: 3 } }, 1985, [{ nacimiento: 2015 }])?.estado;
    expect(edu(2022, 90000)).toBe('podria');
    expect(edu(2022, 90000.01)).toBe('no');
    expect(edu(2023, 92790)).toBe('podria');
    expect(edu(2023, 92790.01)).toBe('no');
  });
});

describe('nacimiento o adopción', () => {
  const de = (anio: Anio, ...hijos: Hijo[]) => uno('nacimiento', anio, {}, null, hijos);
  test('cuenta el año y los dos siguientes', () => {
    expect(de(2022, { nacimiento: 2019 })).toBeUndefined();
    expect(de(2022, { nacimiento: 2020 })?.estado).toBe('podria');
    expect(de(2025, { nacimiento: 2023 })?.estado).toBe('podria');
    expect(de(2025, { nacimiento: 2022 })).toBeUndefined();
    expect(de(2022, { nacimiento: 2023 })).toBeUndefined();
  });
  test('nacidos antes de 2023 siguen en 600 € aunque la declaración sea posterior', () => {
    expect(de(2024, { nacimiento: 2022 })?.maximo).toBe('600 € (hijo de 2022)');
    expect(de(2024, { nacimiento: 2023 })?.maximo).toBe('721,70 € (hijo de 2023)');
    expect(de(2023, { nacimiento: 2021 }, { nacimiento: 2023 })?.maximo).toBe('600 € (hijo de 2021) + 721,70 € (hijo de 2023)');
  });
  test('en una adopción manda el año de adopción', () => {
    expect(de(2025, { nacimiento: 2018, adopcion: 2024 })?.maximo).toBe('721,70 € (hijo de 2024)');
  });
});

describe('gastos educativos', () => {
  const de = (anio: Anio, gastos: DatosAnio['gastos'], hijos: Hijo[] = [{ nacimiento: 2018 }]) => uno('educacion', anio, { gastos }, 1985, hijos);
  test('los idiomas eran el 10 % en 2022 y el 15 % desde 2023', () => {
    expect(de(2022, ['idiomas'])?.maximo).toBe('10 % de los idiomas, con un máximo de 400 € por hijo');
    expect(de(2023, ['idiomas'])?.maximo).toBe('15 % de los idiomas, con un máximo de 412,40 € por hijo');
  });
  test('el tope depende del tipo de gasto', () => {
    expect(de(2025, ['privado', 'uniforme'])?.maximo).toBe('15 % de la escolaridad, con un máximo de 927,90 € por hijo; 5 % del uniforme, con un máximo de 412,40 € por hijo');
    expect(de(2025, ['idiomas', 'uniforme'])?.maximo).toBe('15 % de los idiomas y 5 % del uniforme, con un máximo de 412,40 € por hijo');
    expect(de(2025, ['primerCiclo'])?.maximo).toContain('primer ciclo (0 a 3 años), con un máximo de 1.031 €');
  });
  test('sin hijos indicados, duda', () => {
    expect(de(2025, ['idiomas'], [])?.estado).toBe('comprobar');
  });
  test('campamentos y estudios en el extranjero: solo los menciona Hacienda desde 2024', () => {
    const t = (a: Anio) => de(a, ['idiomas', 'privado'])!.comprobar.join();
    expect(t(2023)).toContain('Según aclara la ficha de 2024, los campamentos');
    expect(t(2024)).toContain('Los campamentos');
    expect(t(2024)).not.toContain('Según aclara');
  });
  test('sin gastos, no aparece', () => {
    expect(de(2025, [])).toBeUndefined();
  });
});

describe('cuidado con empleada de hogar', () => {
  const de = (anio: Anio, d: DatosAnio, hijos: Hijo[] = []) => uno('cuidado', anio, { empleadaHogar: true, ...d }, 1985, hijos);
  test('por dependientes solo desde 2023', () => {
    expect(de(2022, { dependiente: true })?.estado).toBe('no');
    expect(de(2023, { dependiente: true })?.estado).toBe('podria');
  });
  test('el año en que cumple 3 cuenta solo en parte; el siguiente, no', () => {
    expect(de(2024, {}, [{ nacimiento: 2022 }])!.comprobar.join()).not.toContain('hasta ese mes');
    expect(de(2025, {}, [{ nacimiento: 2022 }])!.comprobar.join()).toContain('hasta ese mes');
    expect(de(2025, {}, [{ nacimiento: 2021 }])?.estado).toBe('no');
  });
  test('un hijo que aún no ha nacido no cuenta', () => {
    expect(de(2022, {}, [{ nacimiento: 2023 }])?.estado).toBe('no');
  });
  test('familia numerosa', () => {
    expect(de(2022, { familiaNumerosa: true }, [{ nacimiento: 2021 }])?.maximo).toBe('30 % de las cotizaciones, con un máximo de 500 €');
    expect(de(2025, { familiaNumerosa: true }, [{ nacimiento: 2024 }])?.maximo).toBe('40 % de las cotizaciones, con un máximo de 618,60 €');
  });
});

describe('intereses de hipoteca', () => {
  const de = (anio: Anio, edad: number) => uno('intereses', anio, { hipoteca: true }, anio - edad);
  test('en 2022 no existía', () => expect(de(2022, 25)?.estado).toBe('no'));
  test('29 sí, el año de los 30 en parte, 31 no', () => {
    expect(de(2024, 29)?.estado).toBe('podria');
    expect(de(2024, 30)?.estado).toBe('comprobar');
    expect(de(2024, 31)?.estado).toBe('no');
  });
});

describe('plazos y residencia', () => {
  test('2022 está abierto hasta el 30 de junio de 2027 incluido', () => {
    expect(abierto(2022, '2027-06-30')).toBe(true);
    expect(abierto(2022, '2027-07-01')).toBe(false);
    expect(abierto(2023, '2027-07-01')).toBe(true);
  });
  test('pasado el plazo general se avisa, pero no se pierden los resultados', () => {
    const [r] = evaluar({ nacimiento: 1995, hijos: [], anios: { 2022: { madrid: true, alquiler: true } } }, '2027-07-01');
    expect(r!.abierto).toBe(false);
    expect(r!.resultados.find((x) => x.regla === 'alquiler')?.estado).toBe('podria');
  });
  test('sin residencia en Madrid ese año, no hay deducciones de Madrid', () => {
    expect(evaluar({ nacimiento: 1995, hijos: [], anios: { 2024: { alquiler: true } } }, HOY)[0]!.resultados).toEqual([]);
  });
});

describe('resto de deducciones', () => {
  const otra = (id: OtraId, hechos: Anio[], anio: Anio, nacimiento: number | null = 1980, ingresos = {}) => {
    const anios = Object.fromEntries(ANIOS.map((a) => [a, { madrid: true, sucesos: hechos.includes(a) ? [id] : [], ingresos }]));
    return evaluar({ nacimiento, hijos: [], anios }, HOY).find((x) => x.anio === anio)!.resultados.find((x) => x.regla === id);
  };
  test('un hecho cuenta los años que dura y no antes', () => {
    expect(otra('familiaNumerosaNueva', [2023], 2025)?.estado).toBe('podria');
    expect(otra('viviendaPorHijo', [2023], 2025)?.estado).toBe('podria');
    expect(otra('viviendaPorHijo', [2024], 2023)).toBeUndefined();
    expect(otra('donativos', [2023], 2024)).toBeUndefined();
  });
  test('un hecho anterior a la deducción no cuenta ni ese año ni después', () => {
    expect(otra('familiaNumerosaNueva', [2022], 2022)?.estado).toBe('no');
    expect(otra('familiaNumerosaNueva', [2022], 2023)).toBeUndefined();
    expect(otra('mudanzaPueblo', [2023], 2023)?.estado).toBe('no');
    expect(otra('mudanzaPueblo', [2023], 2024)).toBeUndefined();
  });
  test('la edad se mira el año del hecho', () => {
    // 34 al mudarse, 35 al año siguiente
    expect(otra('mudanzaPueblo', [2024], 2025, 1990)?.estado).toBe('podria');
    expect(otra('mudanzaPueblo', [2025], 2025, 1990)?.estado).toBe('no');
    expect(otra('primerAutonomo', [2022], 2022, 1988)?.estado).toBe('podria');
    expect(otra('primerAutonomo', [2022], 2022, 1987)?.estado).toBe('no');
    expect(otra('primerAutonomo', [2022], 2022, null)?.estado).toBe('comprobar');
  });
  test('hipoteca variable: no se aplicaba en 2022 ni en 2023', () => {
    expect(ANIOS.map((a) => otra('hipotecaVariable', [a], a)?.estado)).toEqual(['no', 'no', 'podria', 'podria']);
  });
  test('dos hijos: el límite cambia en 2023 y siempre se pide revisar la suma', () => {
    expect(otra('dosHijosPocosIngresos', [2022], 2022, 1980, { base: 24000.01 })?.estado).toBe('no');
    expect(otra('dosHijosPocosIngresos', [2023], 2023, 1980, { base: 24000.01 })?.estado).toBe('podria');
    expect(otra('dosHijosPocosIngresos', [2023], 2023, 1980, { base: 24744.01 })?.estado).toBe('no');
    expect(otra('dosHijosPocosIngresos', [2023], 2023, 1980, { base: 100 })?.comprobar.join()).toContain('24.744 €');
  });
  test('sin límite familiar no se inventa uno', () => {
    const t = otra('acogimientoMayores', [2024], 2024)!.comprobar.join();
    expect(t).toContain('26.414,22 €');
    expect(t).not.toMatch(/unidad familiar|null/);
  });
});

describe('estatales', () => {
  const de = (id: EstatalId, anio: Anio, d: DatosAnio = {}, hijos: Hijo[] = []) =>
    evaluar({ nacimiento: 1985, hijos, anios: { [anio]: d } }, HOY)[0]!.resultados.find((x) => x.regla === id);
  test('maternidad: desde que nace hasta el año en que cumple 3, y siempre pendiente de quién la pide', () => {
    expect(ANIOS.map((a) => de('maternidad', a, {}, [{ nacimiento: 2021 }])?.estado)).toEqual(['comprobar', 'comprobar', 'comprobar', undefined]);
    expect(de('maternidad', 2022, {}, [{ nacimiento: 2023 }])).toBeUndefined();
    expect(de('maternidad', 2024, {}, [{ nacimiento: 2021 }])!.comprobar.join()).toContain('El año en que cumple 3');
    expect(de('maternidad', 2023, {}, [{ nacimiento: 2021 }])!.comprobar.join()).not.toContain('El año en que cumple 3');
  });
  test('maternidad: en una adopción cuentan tres años desde la adopción, con cualquier edad', () => {
    expect(ANIOS.map((a) => Boolean(de('maternidad', a, {}, [{ nacimiento: 2012, adopcion: 2023 }])))).toEqual([false, true, true, true]);
  });
  test('maternidad: en 2022 había que trabajar; desde 2023, no', () => {
    const t = (a: Anio) => de('maternidad', a, {}, [{ nacimiento: a }])!.comprobar.join();
    expect(t(2022)).toContain('no bastaba con cobrar el paro');
    expect(t(2023)).toContain('30 días cotizados');
  });
  test('guardería: hace falta un hijo menor de 3 años', () => {
    const d: DatosAnio = { gastos: ['primerCiclo'] };
    expect(de('guarderia', 2024, d, [{ nacimiento: 2021 }])?.estado).toBe('comprobar');
    expect(de('guarderia', 2025, d, [{ nacimiento: 2021 }])?.estado).toBe('no');
    expect(de('guarderia', 2024, { gastos: ['idiomas'] }, [{ nacimiento: 2023 }])).toBeUndefined();
  });
  test('alquiler anterior a 2015: la base tiene que ser menor que el límite, no igual', () => {
    const con = (base: number | null) => de('alquilerAntes2015', 2024, { sucesos: ['alquilerAntes2015'], ingresos: { base } })!;
    expect(con(24107.19).estado).toBe('podria');
    expect(con(24107.2).estado).toBe('no');
    expect(con(null).comprobar.join()).toContain('menos de 24.107,20 €');
  });
  test('coche no existía en 2022; el sueldo bajo, solo en 2025', () => {
    expect(ANIOS.map((a) => de('cocheElectrico', a, { sucesos: ['cocheElectrico'] })?.estado)).toEqual(['no', 'podria', 'podria', 'podria']);
    expect(ANIOS.map((a) => de('sueldoBajo', a, { sucesos: ['sueldoBajo'] })?.estado)).toEqual(['no', 'no', 'no', 'podria']);
  });
  test('donativos e inversión cambian según el año', () => {
    expect(ANIOS.map((a) => de('donativosOng', a, { sucesos: ['donativosOng'] })!.maximo!.includes('250 €'))).toEqual([false, false, true, true]);
    expect(ANIOS.map((a) => de('empresaNuevaEstatal', a, { sucesos: ['empresaNuevaEstatal'] })!.maximo!.slice(0, 4))).toEqual(['30 %', '50 %', '50 %', '50 %']);
  });
  test('solo dicen que pueden salir a devolver las que Hacienda describe así', () => {
    const si = (Object.keys(ESTATALES) as EstatalId[]).filter((id) => ESTATALES[id].anios[2025]!.nota);
    expect(si.sort()).toEqual(['discapacidadACargo', 'dosHijosSinPension', 'familiaNumerosa', 'guarderia', 'maternidad']);
  });
});

describe('calidad de los datos', () => {
  const todas = Object.entries(REGLAS).flatMap(([id, r]) =>
    ANIOS.flatMap((anio) => { const g = r.anios[anio]; return g ? [{ id, anio, g }] : []; }));
  test('cada regla enlaza a la ficha oficial de SU año', () => {
    for (const { anio, g } of todas) expect(g.url).toContain(`agenciatributaria.gob.es/Sede/ayuda/manuales-videos-folletos/manuales-practicos/irpf-${anio}`);
  });
  test('cada cifra del dato aparece en alguna cita de esa misma ficha', () => {
    const numeros = (o: unknown): number[] =>
      typeof o === 'number' ? [o] : o && typeof o === 'object' ? Object.values(o).flatMap(numeros) : [];
    for (const { id, anio, g } of todas) {
      const { citas, url: _u, ...datos } = g;
      const texto = ` ${citas.join(' ')} `;
      for (const n of numeros(datos)) {
        const escrito = euros(n).replace(' €', '');
        expect(new RegExp(`[^\\d.,]${escrito.replace('.', '\\.')}(?![\\d]|[.,]\\d)`).test(texto), `${id} ${anio}: ${escrito}`).toBe(true);
      }
    }
  });
  test('lo mismo en el resto: cifras de la cuantía, del límite y de la edad', () => {
    const letra: Record<string, string> = { 35: 'treinta y cinco' };
    for (const [id, o] of Object.entries({ ...OTRAS, ...ESTATALES }) as [string, Otra][])
      for (const [anio, g] of Object.entries(o.anios)) {
        for (const u of [g!.url, ...(g!.tambien ?? [])]) expect(u).toContain(`/irpf-${anio}`);
        expect(g!.citas.length).toBeGreaterThan(0);
        if (g!.noAplicable) continue;
        const texto = ` ${g!.citas.join(' ')} `;
        const limite = Object.values(g!.limite ?? {}).filter((v) => typeof v === 'number').map((n) => euros(n).replace(' €', ''));
        const cifras = (g!.cuantia.match(/\d[\d.,]*/g) ?? []).map((m) => m.replace(/[.,]$/, ''));
        for (const n of [...cifras, ...limite, ...(o.menorDe ? [String(o.menorDe)] : [])]) {
          const hay = new RegExp(`(?<![\\d.,])${n.replace(/\./g, '\\.')}(?!\\d|[.,]\\d)`).test(texto) || Boolean(letra[n] && texto.includes(letra[n]!));
          expect(hay, `${id} ${anio}: ${n}`).toBe(true);
        }
      }
  });
  test('ningún texto promete dinero', () => {
    const textos = ANIOS.flatMap((anio) => evaluar({
      nacimiento: 1996, hijos: [{ nacimiento: anio }],
      anios: { [anio]: { madrid: true, alquiler: true, hipoteca: true, empleadaHogar: true, gastos: ['primerCiclo', 'idiomas'] } },
    }, HOY)).flatMap((a) => a.resultados).flatMap((r) => [r.motivo, r.maximo ?? '', ...r.comprobar]);
    expect(textos.length).toBeGreaterThan(20);
    for (const t of textos) expect(t).not.toMatch(/te deben|te devolver|recuperar[áa]s|tienes derecho a \d/i);
  });
});

test('formato de euros', () => {
  expect([1000, 1237.2, 600, 26414.22].map(euros)).toEqual(['1.000 €', '1.237,20 €', '600 €', '26.414,22 €']);
});
