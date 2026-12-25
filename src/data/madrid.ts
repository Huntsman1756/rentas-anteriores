// Reglas de la Comunidad de Madrid, una por deducción Y año.
// Nunca se copia la regla de un año a otro sin leer la ficha oficial de ese año.
// `citas` son frases literales de la ficha: `npm run fuentes` comprueba que siguen ahí.

export const ANIOS = [2022, 2023, 2024, 2025] as const;
export type Anio = (typeof ANIOS)[number];

export type Limite =
  | { tipo: 'doble'; individual: number; conjunta: number; familia: number | null }
  /** Suma de todos los que tienen derecho por los mismos hijos, más la de los propios hijos. */
  | { tipo: 'total'; importe: number }
  | { tipo: 'porMiembro'; importe: number }
  /** La base de la propia declaración, individual o conjunta, tiene que ser menor que este importe. */
  | { tipo: 'base'; importe: number };

export interface Fuente {
  url: string;
  /** Otras páginas oficiales de la misma regla. Las citas pueden estar en cualquiera. */
  tambien?: string[];
  citas: string[];
}

export interface ReglaAlquiler extends Fuente {
  maximo: number;
  /** Edad que NO se puede haber cumplido a 31 de diciembre. */
  menorDe: number;
  /** Tramo extra (hasta esta edad) solo con desempleo y cargas familiares. */
  menorDeConCondiciones: number | null;
  exigeItp: boolean;
  limite: Limite;
}
export interface ReglaNacimiento extends Fuente {
  /** Cuantía por hijo nacido o adoptado desde 2023. null si ese año no existía. */
  desde2023: number | null;
  antes2023: number;
  limite: Limite;
}
export interface ReglaEducacion extends Fuente {
  pctEscolaridad: number;
  pctIdiomas: number;
  pctVestuario: number;
  maxIdiomasVestuario: number;
  maxEscolaridad: number;
  maxPrimerCiclo: number;
  limite: Limite;
}
export interface ReglaCuidado extends Fuente {
  pct: number;
  maximo: number;
  pctNumerosa: number;
  maximoNumerosa: number;
  /** Desde 2023 también por mayores dependientes y personas con discapacidad. */
  admiteDependientes: boolean;
  limite: Limite;
}
export interface ReglaIntereses extends Fuente {
  pct: number;
  maximo: number;
  menorDe: number;
}

export const AEAT =
  'https://sede.agenciatributaria.gob.es/Sede/ayuda/manuales-videos-folletos/manuales-practicos/';
const CARPETA: Record<Anio, string> = {
  2022: 'irpf-2022/c17-deducciones-autonomicas-cuota/comunidad-madrid/',
  2023: 'irpf-2023/c17-deducciones-autonomicas-cuota/comunidad-madrid/',
  2024: 'irpf-2024-deducciones-autonomicas/comunidad-madrid/',
  2025: 'irpf-2025-deducciones-autonomicas/comunidad-madrid/',
};
export const ficha = (anio: Anio, slug: string) => `${AEAT}${CARPETA[anio]}${slug}.html`;

const MIEMBRO_2022: Limite = { tipo: 'porMiembro', importe: 30000 };
const MIEMBRO: Limite = { tipo: 'porMiembro', importe: 30930 };

// ---------------------------------------------------------------- Alquiler
const alquilerDesde2024 = (anio: Anio): ReglaAlquiler => ({
  url: ficha(anio, 'arrendamiento-vivienda-habitual'),
  citas: [
    'El 30 por 100 de las cantidades satisfechas por el arrendamiento de la vivienda habitual',
    'El límite máximo de deducción será de 1.237,20 euros',
    'El contribuyente debe tener menos de 40 años de edad a la fecha de devengo',
    '26.414,22 euros en tributación individual',
    '37.322,20 euros en tributación conjunta',
    'no podrá ser superior a 61.860 euros',
    'deben superar el 20 por 100 de la mencionada suma de bases imponibles',
    'resguardo del depósito de la fianza en la Agencia de Vivienda Social',
  ],
  maximo: 1237.2,
  menorDe: 40,
  menorDeConCondiciones: null,
  exigeItp: false,
  limite: { tipo: 'doble', individual: 26414.22, conjunta: 37322.2, familia: 61860 },
});

export const alquiler: Record<Anio, ReglaAlquiler> = {
  2022: {
    url: ficha(2022, 'arrendamiento-vivienda-habitual'),
    citas: [
      'El 30 por 100 de las cantidades satisfechas por el arrendamiento de la vivienda habitual',
      'El límite máximo de deducción será de 1.000 euros',
      'El contribuyente debe tener menos de 35 años de edad a la fecha de devengo',
      'más de 35 años y menos de 40 años siempre que, durante el periodo impositivo, se haya encontrado en situación de desempleo y haya soportado cargas familiares',
      '25.620 euros en tributación individual',
      '36.200 euros en tributación conjunta',
      'no podrá ser superior a 60.000 euros',
      'deben superar el 20 por 100 de la mencionada suma de bases imponibles',
      'resguardo del depósito de la fianza en la Agencia de Vivienda Social',
      'haber liquidado el Impuesto sobre Transmisiones Patrimoniales',
      'El momento en que se inste por el contribuyente la rectificación de una declaración previamente presentada',
    ],
    maximo: 1000,
    menorDe: 35,
    menorDeConCondiciones: 40,
    exigeItp: true,
    limite: { tipo: 'doble', individual: 25620, conjunta: 36200, familia: 60000 },
  },
  2023: {
    url: ficha(2023, 'arrendamiento-vivienda-habitual'),
    citas: [
      'El 30 por 100 de las cantidades satisfechas por el arrendamiento de la vivienda habitual',
      'El límite máximo de deducción será de 1.237,20 euros',
      'El contribuyente debe tener menos de 35 años de edad a la fecha de devengo',
      'más de 35 años y menos de 40 años siempre que, durante el periodo impositivo, se haya encontrado en situación de desempleo y haya soportado cargas familiares',
      '26.414,22 euros en tributación individual',
      '37.322,20 euros en tributación conjunta',
      'no podrá ser superior a 61.860 euros',
      'deben superar el 20 por 100 de la mencionada suma de bases imponibles',
      'resguardo del depósito de la fianza en la Agencia de Vivienda Social',
      'haber liquidado el Impuesto sobre Transmisiones Patrimoniales',
      'El momento en que se inste por el contribuyente la rectificación de una declaración previamente presentada',
    ],
    maximo: 1237.2,
    menorDe: 35,
    menorDeConCondiciones: 40,
    exigeItp: true,
    limite: { tipo: 'doble', individual: 26414.22, conjunta: 37322.2, familia: 61860 },
  },
  2024: alquilerDesde2024(2024),
  2025: alquilerDesde2024(2025),
};

// ---------------------------------------------------- Nacimiento o adopción
const nacimientoDesde2023 = (anio: Anio): ReglaNacimiento => ({
  url: ficha(anio, 'nacimiento-adopcion-hijos'),
  citas: [
    '721,70 euros por cada hijo nacido o adoptado',
    'Para nacimientos o adopciones anteriores al 1 de enero de 2023 la cuantía aplicable será de 600 euros por cada hijo',
    'como en cada uno de los dos períodos impositivos siguientes',
    '30.930 euros en tributación individual',
    '37.322,20 euros en tributación conjunta',
    'no podrá ser superior a 61.860 euros',
    'se prorrateará por partes iguales',
  ],
  desde2023: 721.7,
  antes2023: 600,
  limite: { tipo: 'doble', individual: 30930, conjunta: 37322.2, familia: 61860 },
});

export const nacimiento: Record<Anio, ReglaNacimiento> = {
  2022: {
    url: ficha(2022, 'nacimiento-adopcion-hijos'),
    citas: [
      '600 euros por cada hijo nacido o adoptado',
      'como en cada uno de los dos períodos impositivos siguientes',
      '30.000 euros en tributación individual',
      '36.200 euros en tributación conjunta',
      'no podrá ser superior a 60.000 euros',
      'se prorrateará por partes iguales',
    ],
    desde2023: null,
    antes2023: 600,
    limite: { tipo: 'doble', individual: 30000, conjunta: 36200, familia: 60000 },
  },
  2023: nacimientoDesde2023(2023),
  2024: nacimientoDesde2023(2024),
  2025: nacimientoDesde2023(2025),
};

// -------------------------------------------------------- Gastos educativos
const EDUCACION_COMUN = [
  'El 15 por 100 de los gastos de escolaridad',
  'El 5 por 100 de los gastos de adquisición de vestuario de uso exclusivo escolar',
  'Tampoco serán deducibles los gastos por adquisición de libros de texto',
  'que no se abonen mediante precios públicos ni mediante precios privados autorizados por la Administración',
];
const educacionDesde2023 = (anio: Anio): ReglaEducacion => ({
  url: ficha(anio, 'gastos-educativos'),
  citas: [
    ...EDUCACION_COMUN,
    'El 15 por 100 de los gastos de enseñanza de idiomas',
    '412,40 euros por cada uno de los hijos o descendientes',
    '927,90 euros por cada uno de los hijos o descendientes',
    'Este límite será de 1.031 euros por cada uno',
    'multiplicar por 30.930 el número de miembros de dicha unidad familiar',
  ],
  pctEscolaridad: 15,
  pctIdiomas: 15,
  pctVestuario: 5,
  maxIdiomasVestuario: 412.4,
  maxEscolaridad: 927.9,
  maxPrimerCiclo: 1031,
  limite: MIEMBRO,
});

export const educacion: Record<Anio, ReglaEducacion> = {
  2022: {
    url: ficha(2022, 'gastos-educativos'),
    citas: [
      ...EDUCACION_COMUN,
      'El 10 por 100 de los gastos de enseñanza de idiomas',
      '400 euros por cada uno de los hijos o descendientes',
      '900 euros por cada uno de los hijos o descendientes',
      'Este límite será de 1.000 euros por cada uno',
      'multiplicar por 30.000 el número de miembros de dicha unidad familiar',
    ],
    pctEscolaridad: 15,
    pctIdiomas: 10,
    pctVestuario: 5,
    maxIdiomasVestuario: 400,
    maxEscolaridad: 900,
    maxPrimerCiclo: 1000,
    limite: MIEMBRO_2022,
  },
  2023: educacionDesde2023(2023),
  2024: educacionDesde2023(2024),
  2025: educacionDesde2023(2025),
};

// ------------------------------------------- Cuidado con empleada de hogar
const cuidadoDesde2023 = (anio: Anio): ReglaCuidado => ({
  url: ficha(anio, 'cuidado-hijos-menores-mayores-discapacitados'),
  citas: [
    'El 25 por 100 de las cuotas ingresadas por el contribuyente por cotizaciones al Sistema Especial de Empleados de Hogar',
    'con el límite de deducción de 463,95 euros anuales',
    'El 40 por 100 de las cuotas ingresadas',
    'con el límite de deducción de 618,60 euros anuales',
    'al menos, un hijo menor de 3 años por el que se aplique el mínimo por descendientes',
    'en todos los casos mayores de 65 años',
    'igual o superior al 33 por 100',
    'al menos, 40 horas mensuales',
    'multiplicar por 30.930 el número de miembros de dicha unidad familiar',
  ],
  pct: 25,
  maximo: 463.95,
  pctNumerosa: 40,
  maximoNumerosa: 618.6,
  admiteDependientes: true,
  limite: MIEMBRO,
});

export const cuidado: Record<Anio, ReglaCuidado> = {
  2022: {
    url: ficha(2022, 'cuidado-hijos-menores-3-anos'),
    citas: [
      'El 20 por 100 de las cuotas ingresadas por el contribuyente por cotizaciones al Sistema Especial de Empleados de Hogar',
      'con el límite de deducción de 400 euros anuales',
      'El 30 por 100 de las cuotas ingresadas',
      'con el límite de deducción de 500 euros anuales',
      'al menos, un hijo menor de 3 años por el que se aplique el mínimo por descendientes',
      'al menos, 40 horas mensuales',
      'multiplicar por 30.000 el número de miembros de dicha unidad familiar',
    ],
    pct: 20,
    maximo: 400,
    pctNumerosa: 30,
    maximoNumerosa: 500,
    admiteDependientes: false,
    limite: MIEMBRO_2022,
  },
  2023: cuidadoDesde2023(2023),
  2024: cuidadoDesde2023(2024),
  2025: cuidadoDesde2023(2025),
};

// ------------------------------------------------ Intereses hipoteca joven
const interesesDesde2023 = (anio: Anio): ReglaIntereses => ({
  url: ficha(anio, 'pago-intereses-prestamos-adquisicion-vivienda-jovenes'),
  citas: [
    'El 25 por 100 de los intereses satisfechos durante el período impositivo por préstamos hipotecarios',
    'El límite máximo de la deducción es de 1.031 euros',
    'Que los contribuyentes tengan una edad inferior a 30 años',
    'hasta el mes anterior a aquel en el que el contribuyente cumpla los 30 años de edad',
  ],
  pct: 25,
  maximo: 1031,
  menorDe: 30,
});

/** En 2022 esta deducción no figura en el manual: null, no una regla inventada. */
export const intereses: Record<Anio, ReglaIntereses | null> = {
  2022: null,
  2023: interesesDesde2023(2023),
  2024: interesesDesde2023(2024),
  2025: interesesDesde2023(2025),
};

export const REGLAS = {
  alquiler: { nombre: 'Alquiler de la vivienda habitual', anios: alquiler },
  nacimiento: { nombre: 'Nacimiento o adopción de hijos', anios: nacimiento },
  educacion: { nombre: 'Gastos educativos', anios: educacion },
  cuidado: { nombre: 'Cuidado de familiares con empleada de hogar', anios: cuidado },
  intereses: { nombre: 'Intereses de hipoteca para menores de 30', anios: intereses },
} as const;
export type ReglaId = keyof typeof REGLAS;
