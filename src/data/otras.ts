// Resto de deducciones de Madrid. Se expresan como datos: cuantía, límite y condiciones.
// Mismas normas que madrid.ts: una regla por año, leída en la ficha de ese año.
import { ficha, type Anio, type Fuente, type Limite } from './madrid.ts';

export interface ReglaSimple extends Fuente {
  cuantia: string;
  limite: Limite | null;
  condiciones: string[];
  /** Algo que conviene saber y no es un requisito. */
  nota?: string;
  /** La ficha existe, pero dice que ese año no se aplica. */
  noAplicable?: string;
}
export interface Otra {
  nombre: string;
  /** Años en que se aplica un mismo hecho, contando el del hecho. */
  duracion: number;
  /** Primer año en que el hecho da derecho. */
  desde: Anio;
  /** Edad que no se puede haber cumplido a 31 de diciembre del año del hecho. */
  menorDe: number | null;
  anios: Partial<Record<Anio, ReglaSimple>>;
}

const DOBLE_2022: Limite = { tipo: 'doble', individual: 25620, conjunta: 36200, familia: null };
const DOBLE: Limite = { tipo: 'doble', individual: 26414.22, conjunta: 37322.2, familia: null };
const MIEMBRO: Limite = { tipo: 'porMiembro', importe: 30930 };
const C_DOBLE_2022 = ['25.620 euros en tributación individual', '36.200 euros en tributación conjunta'];
const C_DOBLE = ['26.414,22 euros en tributación individual', '37.322,20 euros en tributación conjunta'];
const C_MIEMBRO = 'multiplicar por 30.930 el número de miembros de dicha unidad familiar';

type SinUrl = Omit<ReglaSimple, 'url'>;
/** Misma regla en varios años: cada uno enlaza a su ficha, y las citas se comprueban en todas. */
const en = (slug: string, anios: Anio[], r: SinUrl | ((a: Anio) => SinUrl)) =>
  Object.fromEntries(anios.map((a) => [a, { ...(typeof r === 'function' ? r(a) : r), url: ficha(a, slug) }])) as Partial<Record<Anio, ReglaSimple>>;

/** Aclaraciones que Hacienda solo escribe en una ficha posterior: se dan diciendo de dónde salen. */
export const aclara = (anio: Anio, desde: Anio, texto: string) =>
  anio >= desde ? texto[0]!.toUpperCase() + texto.slice(1) : `Según aclara la ficha de ${desde}, ${texto}`;

const acogeMenores = (cuantia: string, limite: Limite, citas: string[], extra: string[] = []): SinUrl => ({
  cuantia, limite, citas: [...citas, 'durante más de 183 días del período impositivo', 'correspondiente certificado acreditativo del acogimiento'],
  condiciones: [
    ...extra,
    'Que tengas el certificado del acogimiento de la Comunidad de Madrid.',
    'Para el orden (primero, segundo…) solo cuentan los menores acogidos más de 183 días del año. No cuentan los adoptados ese mismo año.',
    'Si acogéis en pareja y declaráis por separado, a cada uno le toca la mitad.',
  ],
});
const acogeMayores = (anio: Anio, cuantia: string, limite: Limite, citas: string[]): SinUrl => ({
  cuantia, limite,
  citas: [...citas, 'conviva durante más de 183 días al año con el contribuyente en régimen de acogimiento sin contraprestación', 'parentesco de grado igual o inferior al cuarto', 'igual o superior al 33 por 100'],
  condiciones: [
    'Que esa persona viviera contigo más de 183 días al año, sin pagarte por ello.',
    'Que tenga más de 65 años o una discapacidad del 33 % o más.',
    'Que el acogimiento no diera lugar a ayudas de la Comunidad de Madrid. Si te lo piden, tendrás que acreditarlo con un certificado.',
    'Si es por edad: que no sea familiar tuyo hasta el cuarto grado.',
    aclara(anio, 2025, 'no sirve por tu cónyuge ni por hijos con discapacidad bajo tu patria potestad. En los demás casos de discapacidad, el parentesco no importa.'),
  ],
});
const compraVivienda = (citas: string[], condiciones: string[]): SinUrl => ({
  cuantia: '10 % del precio de compra repartido en diez años, con un máximo de 1.546,50 € al año',
  limite: MIEMBRO,
  citas: ['10 por 100 del precio de adquisición de viviendas adquiridas por contribuyentes', 'se prorrateará por décimas partes', '1.546,50 euros', C_MIEMBRO, ...citas],
  condiciones,
});
const inversionNuevas = (pct: number, max: string, max50: string): SinUrl => ({
  cuantia: `${pct} % de lo invertido, con un máximo de ${max} € al año. En sociedades laborales, cooperativas o participadas por universidades, 50 % con un máximo de ${max50} €`,
  limite: null,
  citas: [`${pct} por 100 de las cantidades invertidas durante el ejercicio en la adquisición de acciones o participaciones sociales`, `El límite de deducción aplicable es de ${max} euros anuales`, `El límite de la deducción es de ${max50} euros`, 'El 50 por 100 de las cantidades invertidas durante el ejercicio', 'Que dicha participación se mantenga un mínimo de tres años', 'al 40 por 100 del total del capital social', 'Que tenga su domicilio social o fiscal en la Comunidad de Madrid'],
  condiciones: [
    'Que la inversión fuera en la constitución o en una ampliación de capital de la sociedad, no una compra a otro socio.',
    'Que mantengas la participación al menos tres años y no pases, con tu familia, del 40 % del capital.',
    'Que la sociedad tenga su domicilio en la Comunidad de Madrid, actividad económica real y el empleo que pide la ficha.',
    'Si fue una ampliación de capital: que la sociedad tuviera menos de tres años y aumentara después su plantilla, como detalla la ficha.',
    'Las condiciones sobre el plazo, el porcentaje y la sociedad no se exigen si la crearon universidades o centros de investigación, o participan en ella.',
    'No se puede sumar por la misma inversión a la deducción de empresas en expansión.',
  ],
});
const cotizadas = (max: string): SinUrl => ({
  cuantia: `20 % de lo invertido, con un máximo de ${max} €`,
  limite: null,
  citas: ['El 20 por 100 de las cantidades invertidas en el ejercicio', `El límite máximo de la deducción es de ${max} euros`, 'se mantengan al menos durante dos años', 'no sea superior al 10 por 100 del capital social'],
  condiciones: [
    'Que compraras en una ampliación de capital o en una salida a bolsa del segmento de empresas en expansión, no en el mercado normal.',
    'Que mantengas las acciones al menos dos años y no pases del 10 % del capital.',
    'Que la empresa tenga su domicilio en la Comunidad de Madrid los dos años siguientes y no se dedique sobre todo a gestionar inmuebles o inversiones.',
    'No se puede sumar por la misma inversión a la deducción de empresas nuevas.',
  ],
});
const autoempleo = (importe: string): SinUrl => ({
  cuantia: `${importe} €`, limite: null,
  citas: [`${importe} euros para los contribuyentes`, 'Que sean menores de 35 años', 'Que causen alta por primera vez', 'durante al menos un año desde el alta', 'principalmente en el territorio de la Comunidad de Madrid'],
  condiciones: [
    'Que fuera tu primera alta como autónomo o empresario en el censo de Hacienda.',
    'Que siguieras de alta al menos un año.',
    'Que tu actividad se desarrollara sobre todo en la Comunidad de Madrid.',
  ],
});
const adopcion = (cuantia: string, citas: string[], reparto: string): SinUrl => ({
  cuantia, limite: null, citas: [...citas, 'por cada hijo adoptado en el período impositivo'],
  condiciones: ['Que la adopción sea internacional según las normas y convenios aplicables.', reparto, 'Se puede sumar a la deducción por nacimiento o adopción.'],
});
const numerosaReducida = (importe: number, texto: string): SinUrl => ({
  cuantia: '10 % de la cuota autonómica que quede tras restar las demás deducciones',
  limite: { tipo: 'total', importe },
  citas: ['El 10 por 100 del importe resultante de minorar la cuota íntegra autonómica', `no sea superior a ${texto} euros`, 'dos o más descendientes'],
  condiciones: ['Que tengas derecho al mínimo por descendientes por dos o más hijos o nietos.'],
});

const gastosCasero = (citas: string[], condiciones: string[]): SinUrl => ({
  cuantia: '10 % de los gastos, con un máximo de 154,65 €', limite: null,
  citas: ['El 10 por 100 de las cantidades satisfechas en el ejercicio', 'El límite máximo de deducción es de 154,65 euros', 'Gastos de reparación y conservación', 'Primas de seguros por daños e impagos', ...citas],
  condiciones: [
    'Que los gastos sean de reparación y conservación, del contrato, del seguro de daños e impagos o del certificado energético.',
    'Que sea para alquilarla como vivienda, no como local ni para otro uso. Si ese año estaba sin alquilar, tendrás que acreditar que buscabas inquilino.',
    ...condiciones,
  ],
});

export const OTRAS = {
  acogimientoMenores: {
    nombre: 'Acogimiento familiar de menores', duracion: 1, desde: 2022, menorDe: null,
    anios: {
      ...en('acogimiento-familiar-menores', [2022], acogeMenores('600 € por el primer menor, 750 € por el segundo y 900 € desde el tercero', DOBLE_2022, ['600 euros si se trata del primer menor', '750 euros si se trata del segundo menor', '900 euros si se trata del tercer', 'El contribuyente deberá convivir con el menor más de 183 días', ...C_DOBLE_2022], ['Que el menor viviera contigo más de 183 días del año.'])),
      ...en('acogimiento-familiar-menores', [2023, 2024, 2025], acogeMenores('618,60 € por el primer menor, 773,25 € por el segundo y 927,90 € desde el tercero', DOBLE, ['618,60 euros si se trata del primer menor', '773,25 euros si se trata del segundo menor', '927,90 euros si se trata del tercer', ...C_DOBLE])),
    },
  },
  acogimientoMayores: {
    nombre: 'Acogimiento de mayores de 65 o personas con discapacidad', duracion: 1, desde: 2022, menorDe: null,
    anios: {
      ...en('acogimiento-no-remunerado-mayores-65-anos', [2022], (a) => acogeMayores(a, '1.500 € por persona', DOBLE_2022, ['1.500 euros por cada persona mayor de 65 años', ...C_DOBLE_2022])),
      ...en('acogimiento-no-remunerado-mayores-65-anos', [2023, 2024, 2025], (a) => acogeMayores(a, '1.546,50 € por persona', DOBLE, ['1.546,50 euros por cada persona mayor de 65 años', ...C_DOBLE])),
    },
  },
  cuidadoAscendientes: {
    nombre: 'Cuidado de padres o abuelos', duracion: 1, desde: 2023, menorDe: null,
    anios: en('cuidado-ascendientes', [2023, 2024, 2025], {
      cuantia: '515,50 € por cada padre, madre o abuelo', limite: null,
      citas: ['515,50 euros por cada ascendiente mayor de 65 años o con discapacidad igual o superior al 33 por 100', 'mínimo por ascendientes', 'se prorrateará por partes iguales'],
      condiciones: [
        'Que tenga más de 65 años o una discapacidad del 33 % o más.',
        'Que tengas derecho al mínimo por ascendientes por esa persona. Mira si aparece en tu declaración.',
        'Si varios hermanos tenéis derecho, se reparte a partes iguales.',
      ],
    }),
  },
  adopcionInternacional: {
    nombre: 'Adopción internacional', duracion: 1, desde: 2022, menorDe: null,
    anios: {
      ...en('adopcion-internacional-ninos', [2022], adopcion('600 € por hijo', ['600 euros por cada hijo adoptado'], 'Si convive con ambos padres y declaráis por separado, a cada uno le toca la mitad.')),
      ...en('adopcion-internacional-ninos', [2023, 2024, 2025], adopcion('721,70 € por hijo', ['721,70 euros por cada hijo adoptado', 'se incrementará en un 50 por 100'], 'Si convive con ambos padres adoptivos, la cantidad sube un 50 % y se reparte entre los dos si declaráis por separado.')),
    },
  },
  viviendaPorHijo: {
    nombre: 'Compra de vivienda por nacimiento o adopción', duracion: 10, desde: 2023, menorDe: null,
    anios: en('adquisicion-vivienda-habitual-nacimiento-adopcion-hijos', [2023, 2024, 2025], (a) => compraVivienda(
      ['Que la adquisición de la vivienda se produzca a partir de 1 de enero de 2023', 'adquirida en los tres años siguientes', 'en el plazo de doce meses desde tal adquisición'],
      [
        'Que compraras en los tres años siguientes al nacimiento o la adopción de un hijo por el que tengas derecho al mínimo por descendientes.',
        'Si ese hijo deja de formar parte de tu unidad familiar, pierdes lo que quede por aplicar.',
        aclara(a, 2025, 'no se puede sumar por la misma compra a la deducción por comprar en un pueblo pequeño.'),
        'Que sea vuestra vivienda habitual y entrarais a vivir en los doce meses siguientes a la compra.',
        'Que viváis en ella al menos tres años seguidos y no la hayáis vendido.',
        aclara(a, 2025, 'hay que cumplir el límite de ingresos el año de la compra. Si no, tampoco vale en los siguientes.'),
        'El precio incluye impuestos, notaría y registro, pero no los gastos de la hipoteca.',
      ],
    )),
  },
  familiaNumerosaNueva: {
    nombre: 'Obtención de la condición de familia numerosa', duracion: 3, desde: 2023, menorDe: null,
    anios: en('obtencion-condicion-familia-numerosa', [2023, 2024, 2025], {
      cuantia: 'General: 50 % de la cuota autonómica, con un máximo de 6.186 € (individual) o 12.372 € (conjunta). Especial: 100 %, con un máximo de 12.372 € o 24.744 €',
      limite: MIEMBRO,
      citas: ['El 50 por 100 de la cuota íntegra autonómica', 'El 100 por 100 de la cuota íntegra autonómica', '6.186 euros en tributación individual', '12.372 euros en tributación conjunta', '12.372 euros en tributación individual', '24.744 euros en tributación conjunta', 'cuyos efectos de reconocimiento se produzcan a partir del 1 de enero de 2023', 'y en los dos siguientes', C_MIEMBRO],
      condiciones: [
        'Que el reconocimiento tenga efectos desde el 1 de enero de 2023 o después.',
        'Que a 31 de diciembre tuvierais el título en vigor.',
      ],
    }),
  },
  dosHijosPocosIngresos: {
    nombre: 'Dos o más hijos e ingresos reducidos', duracion: 1, desde: 2022, menorDe: null,
    anios: {
      ...en('familias-dos-descendientes-ingresos-reducidos', [2022], numerosaReducida(24000, '24.000')),
      ...en('familias-dos-descendientes-ingresos-reducidos', [2023, 2024, 2025], numerosaReducida(24744, '24.744')),
    },
  },
  hipotecaVariable: {
    nombre: 'Subida de los intereses de la hipoteca', duracion: 1, desde: 2022, menorDe: null,
    anios: {
      ...en('incremento-costes-financiacion-ajena___', [2022], { cuantia: '', limite: null, condiciones: [], citas: ['en el ejercicio 2022 esta deducción no resulta de aplicación'], noAplicable: 'Hacienda indica que en 2022 esta deducción no se aplicaba.' }),
      ...en('incremento-costes-financiacion-ajena___', [2023], { cuantia: '', limite: null, condiciones: [], citas: ['en el ejercicio 2023 esta deducción no resulta de aplicación'], noAplicable: 'Hacienda indica que en 2023 esta deducción no se aplicaba.' }),
      ...en('incremento-costes-financiacion-ajena___', [2024, 2025], (a) => ({
        cuantia: '25 % de lo que pagaste de más en intereses respecto al euríbor de diciembre de 2022, con un máximo de 300 €',
        limite: MIEMBRO,
        citas: ['25 por 100 sobre el exceso correspondiente a los intereses satisfechos', 'euríbor correspondiente al mes de diciembre de 2022', 'El límite máximo de la deducción es de 300 euros anuales', 'sea igual o inferior a 390.000,00 euros', 'efectuado antes del inicio del período impositivo', 'Esta deducción resulta incompatible', C_MIEMBRO],
        condiciones: [
          'Que la casa costara 390.000 € o menos, sin contar gastos ni impuestos, y siga siendo tu vivienda habitual.',
          'Que la hipoteca sea a tipo variable, con una entidad financiera y firmada antes de ese año.',
          aclara(a, 2025, 'la comparación se hace mes a mes: solo cuentan los meses en que pagaste más que con el euríbor de diciembre de 2022.'),
          'No se puede sumar a la deducción de intereses para menores de 30.',
        ],
      })),
    },
  },
  gastosCasero: {
    nombre: 'Gastos por alquilar una vivienda (propietarios)', duracion: 1, desde: 2023, menorDe: null,
    anios: {
      // El resguardo de la fianza se exige desde 2024: la ficha de 2023 no lo pide.
      ...en('gastos-derivados-arrendamiento-viviendas', [2023], gastosCasero([], [])),
      ...en('gastos-derivados-arrendamiento-viviendas', [2024, 2025], gastosCasero(
        ['depósito de la fianza en la Agencia de Vivienda Social'],
        ['Que tengas el resguardo del depósito de la fianza en la Agencia de Vivienda Social.'],
      )),
    },
  },
  viviendaVacia: {
    nombre: 'Alquilar una vivienda que estaba vacía', duracion: 1, desde: 2024, menorDe: null,
    anios: en('arrendamiento-viviendas-vacias', [2024, 2025], {
      cuantia: '1.000 € por vivienda', limite: null,
      citas: ['1.000 euros por cada uno de los bienes inmuebles', 'durante al menos un año anterior a la celebración de un contrato', 'duración efectiva de al menos tres años', 'hasta el tercer grado inclusive', 'un máximo de cinco inmuebles', 'depósito de la fianza en la Agencia de Vivienda Social'],
      condiciones: [
        'Que la vivienda llevara vacía al menos un año antes de firmar el contrato.',
        'Que el alquiler dure al menos tres años.',
        'Que el inquilino no sea tu cónyuge ni un familiar hasta el tercer grado.',
        'Que no tengas más de cinco viviendas, contando la tuya y aquellas en las que solo tengas una parte.',
        'Que tengas el resguardo del depósito de la fianza. Si la casa es de varios, a cada uno le toca su parte.',
      ],
    }),
  },
  mudanzaPueblo: {
    nombre: 'Cambio de residencia a un municipio en riesgo de despoblación', duracion: 2, desde: 2024, menorDe: 35,
    anios: en('cambio-residencia-municipio-riesgo-despoblacion', [2024, 2025], {
      cuantia: '1.000 € en esta renta', limite: MIEMBRO,
      citas: ['1.000 euros, aplicables en el período impositivo en el que se produzca el cambio de residencia y en el período siguiente', 'menores de treinta y cinco años', 'población inferior a 2.500 habitantes', 'y en los 3 periodos impositivos siguientes', C_MIEMBRO],
      condiciones: [
        'Que el pueblo sea de la Comunidad de Madrid y tuviera menos de 2.500 habitantes a 1 de enero del año anterior.',
        'Que compraras o alquilaras tu vivienda habitual allí. Si alquilas, el casero no puede ser tu cónyuge ni un familiar hasta el tercer grado.',
        'Que sigas viviendo en ese municipio ese año y los tres siguientes.',
      ],
    }),
  },
  compraPueblo: {
    nombre: 'Compra de vivienda en un municipio en riesgo de despoblación', duracion: 10, desde: 2024, menorDe: 35,
    anios: en('adquisicion-vivienda-habitual-municipios-riesgo-despoblacion', [2024, 2025], (a) => compraVivienda(
      ['menores de treinta y cinco años', 'población inferior a 2.500 habitantes', 'Que adquieran a partir del 1 de enero de 2024', 'en los 3 periodos impositivos siguientes'],
      [
        'Que el pueblo sea de la Comunidad de Madrid y tuviera menos de 2.500 habitantes a 1 de enero del año anterior.',
        'Que compraras tu vivienda habitual desde el 1 de enero de 2024.',
        'Que mantengas allí tu residencia el año de la compra y los tres siguientes.',
        aclara(a, 2025, 'no se puede sumar a la deducción por comprar casa tras tener un hijo.'),
        'El precio incluye impuestos, notaría y registro, pero no los gastos de la hipoteca.',
      ],
    )),
  },
  primerAutonomo: {
    nombre: 'Primera alta como autónomo antes de los 35', duracion: 1, desde: 2022, menorDe: 35,
    anios: {
      ...en('fomento-autoempleo-jovenes-menores-35-anos', [2022], autoempleo('1.000')),
      ...en('fomento-autoempleo-jovenes-menores-35-anos', [2023, 2024, 2025], autoempleo('1.031')),
    },
  },
  prestamoEstudios: {
    nombre: 'Intereses de préstamos para estudios', duracion: 1, desde: 2023, menorDe: null,
    anios: en('pago-intereses-prestamos-estudios', [2023, 2024, 2025], {
      cuantia: 'Los intereses que pagaste ese año', limite: null,
      citas: ['El importe de los intereses satisfechos durante el período correspondientes a préstamos obtenidos para cursar estudios universitarios', 'el propio contribuyente', 'deberán haber hecho constar en el contrato de préstamo o crédito suscrito el destino de los fondos'],
      condiciones: [
        'Que fuera para un grado, máster o doctorado tuyo, de tu cónyuge o de un hijo por el que tengas derecho al mínimo por descendientes.',
        'Que lo concediera un banco u otra entidad de crédito y seas tú quien está obligado a pagarlo.',
        'Que el contrato diga que el dinero era para estudios y puedas justificarlo. Solo cuentan los intereses, no la devolución del préstamo.',
      ],
    }),
  },
  donativos: {
    nombre: 'Donativos a fundaciones y clubes deportivos', duracion: 1, desde: 2022, menorDe: null,
    anios: en('donativos-fundaciones-clubes-deportivos', [2022, 2023, 2024, 2025], {
      cuantia: '15 % de lo donado', limite: null,
      citas: ['El 15 por 100 de las cantidades donadas a fundaciones', 'El 15 por 100 de las cantidades donadas a clubes deportivos elementales y básicos', 'inscritas en el Registro de Fundaciones de la Comunidad de Madrid', 'no podrá exceder del 10 por 100 de la base liquidable'],
      condiciones: [
        'Si es una fundación: que esté inscrita en el Registro de Fundaciones de la Comunidad de Madrid y tenga allí depositadas sus cuentas. No basta con que sea una ONG conocida.',
        'Si es un club: que sea un club deportivo elemental o básico inscrito en el Registro de Asociaciones Deportivas de la Comunidad de Madrid.',
        'Solo cuenta lo donado hasta el 10 % de tu base liquidable.',
      ],
    }),
  },
  empresaNueva: {
    nombre: 'Inversión en empresas nuevas', duracion: 1, desde: 2022, menorDe: null,
    anios: {
      ...en('inversion-adquisicion-acciones-participaciones-sociales', [2022], inversionNuevas(30, '6.000', '12.000')),
      ...en('inversion-adquisicion-acciones-participaciones-sociales', [2023, 2024, 2025], inversionNuevas(40, '9.279', '12.372')),
    },
  },
  empresaExpansion: {
    nombre: 'Inversión en empresas en expansión cotizadas', duracion: 1, desde: 2022, menorDe: null,
    anios: {
      ...en('inversiones-realizadas-entidades-cotizadas', [2022], cotizadas('10.000')),
      ...en('inversiones-realizadas-entidades-cotizadas', [2023, 2024, 2025], cotizadas('10.310')),
    },
  },
  llegadaExtranjero: {
    nombre: 'Inversiones de nuevos residentes llegados del extranjero', duracion: 1, desde: 2024, menorDe: null,
    anios: en('inversiones-nuevos-contribuyentes-procedentes-extranjero', [2024, 2025], {
      cuantia: '20 % de lo invertido', limite: null,
      citas: ['El 20 por 100 del valor de adquisición', 'a partir del 1 de enero de 2024', 'durante los cinco años anteriores al cambio de residencia', 'durante un plazo de 6 años'],
      condiciones: [
        'Que pasaras a tributar en Madrid desde el 1 de enero de 2024 y no hubieras residido en España los cinco años anteriores.',
        'Que invirtieras en acciones, participaciones, bonos u otros valores el año de llegada o el siguiente. El año anterior solo vale si eran valores de entidades españolas.',
        'Que mantengas la inversión seis años, o la reinviertas en el plazo de un mes, y sigas tributando en Madrid.',
        'Si no cotiza en bolsa, hay más condiciones: están en la ficha.',
      ],
    }),
  },
} satisfies Record<string, Otra>;
export type OtraId = keyof typeof OTRAS;
