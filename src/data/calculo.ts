// Reglas numéricas de las deducciones que sabemos calcular, separadas de los textos.
// La fuente de cada una es la ficha oficial de su año (la misma `url` de la deducción); las pruebas exigen que cada cifra esté también en el texto de ese año.
// Lo que no se calcula está en pendientes.ts, con su motivo. Las dudas de interpretación, en docs/interpretaciones.md.
import { alquiler, ANIOS, cuidado, educacion, intereses, type Anio } from './madrid.ts';

/** Un gasto con su porcentaje. */
export interface Concepto { id: string; nombre: string; pct: number }
/** Situación de un hijo ese año, con sus gastos y su máximo. */
export interface Etapa {
  id: string;
  /** Vacío si solo hay una. */
  nombre: string;
  conceptos: Concepto[];
  /** Falta si el tope solo es conjunto. */
  max?: number;
  /** Tope menor para algunos gastos, dentro del máximo. */
  sub?: { de: string[]; max: number };
  /** El máximo es por los meses con derecho. */
  meses?: true;
}
export interface Caso {
  id: string;
  /** Vacío si solo hay uno: no hace falta preguntar. */
  nombre: string;
  /** Porcentaje de lo pagado y máximo que se deduce. Sin máximo ni base, no hay tope. */
  pct?: number;
  max?: number;
  /** Tope de gasto sobre el que se aplica el porcentaje, si la ley fija la base y no la deducción. */
  base?: number;
  /** Al repartir se divide este máximo y nadie pasa de `max`. Si falta, se divide `max`. */
  maxTotal?: number;
  /** Cantidad fija, o por cada unidad. */
  importe?: number;
  /** Tipo «hijos»: lo que se puede contar por cada uno, y el tope de todos juntos (por el primero y por cada uno de los demás). */
  etapas?: Etapa[];
  global?: { primero: number; resto: number };
  /** Tipo «escala»: porcentajes según lo pagado; los primeros euros, con otro porcentaje, se cuentan en el orden de `conceptos`. */
  conceptos?: Concepto[];
  tramo?: { hasta: number; pct: Record<string, number> };
  /** Tipo «sueldo»: desde ahí la cantidad baja ese % de lo que se pase; al llegar a `hasta` no hay nada. */
  baja?: { desde: number; pct: number; hasta: number };
  /** Este caso no se reparte aunque la regla sí. */
  sinReparto?: true;
  /** Ese caso existe, pero su cuenta no se ha podido confirmar o necesita más datos. */
  sinCalcular?: true;
}
/** Algo que hay que comprobar. Con `baja`, la rebaja por renta de la Comunitat Valenciana: se aplica sola si se conoce la base liquidable. */
export interface Condicion {
  anios: Anios;
  texto: string;
  /** Solo en este caso de la regla. */
  caso?: string;
  /** [individual, conjunta]. Entre `desde` y `hasta` baja en proporción; desde `hasta`, nada. */
  baja?: { sobre: 'limite' | 'importe'; desde: [number, number]; hasta: [number, number] };
  /** [individual, conjunta] de base imponible. Por encima queda `queda`. Con familia numerosa o monoparental el tope es `ampliado`; en los casos `nunca` no puede serlo. */
  tope?: { hasta: [number, number]; ampliado: [number, number]; nunca: string[]; queda: number };
}
export interface ReglaCalculo {
  /** porcentaje de un gasto · cantidad fija · gastos de cada hijo · varios porcentajes a la vez · porcentaje de la cuota · cantidad que baja según el sueldo */
  tipo: 'porcentaje' | 'fija' | 'hijos' | 'escala' | 'cuota' | 'sueldo';
  /** Qué hay que sumar, en las de porcentaje. */
  gasto?: string;
  /** Qué hay que contar, en las fijas que son por cada hijo, y hasta cuántos. */
  unidad?: string;
  maxUnidades?: number;
  /** Las fijas que son por año y se cuentan por meses. */
  meses?: string;
  maxMeses?: number;
  /** Qué se divide si hay más de una persona con derecho: el máximo, la cantidad, lo pagado o proporcionalmente al gasto de cada una. */
  reparto?: 'limite' | 'importe' | 'gasto' | 'proporcional';
  /** Las ayudas se restan de la deducción, no de lo pagado: en cada hijo o del total. */
  ayudas?: 'hijo' | 'total';
  /** Otra cantidad que se resta de la deducción. Con `caso`, solo en ese. Con `deBase`, se resta del gasto que cuenta, ya con su máximo. */
  resta?: { texto: string; caso?: string; deBase?: true; /** No se resta: la deducción no puede pasar de lo pagado menos esto. */ techo?: true };
  /** Cantidad que se suma por cada uno que se cuente. Si no se contesta, no se suma y se dice. */
  extra?: { texto: string; importe: number | Partial<Record<Anio, number>>; /** Otro importe en esos casos. */ segunCaso?: Record<string, number>; nota: string; anios: Anios; /** Cómo se llama lo que se cuenta. Si falta, hijos. */ unidad?: [string, string] };
  /** Otro gasto con su porcentaje y su máximo, que se suma aparte y no se reparte. Si no se contesta, no se suma y se dice. */
  suma?: { texto: string; pct: number; max: number; nota: string; anios: Anios };
  /** El gasto que cuenta baja `por` € por cada euro de base imponible que pase de `desde`; al llegar a `hasta` no hay nada. */
  baseSegun?: { desde: number; por: number; hasta: number; texto: string };
  /** Topes que dependen de la declaración: % de la cuota íntegra autonómica, o % de la base liquidable sobre el que se puede contar lo donado. */
  topeCuota?: number;
  topeBase?: number;
  /** De qué cuota se calcula, en las de tipo «cuota». */
  de?: 'integra' | 'liquida';
  /** De qué cuota se descuenta. Sin decirlo, de la autonómica. «ninguna»: puede salir a devolver. «total»: de las dos juntas, al final. */
  imputa?: 'mitad' | 'estatal' | 'ninguna' | 'total';
  /** Qué pasa con lo que no cabe en la cuota, si la ficha de ese año lo dice. */
  arrastre?: Partial<Record<Anio, string>>;
  /** Lo que puede bajar el resultado y no se pregunta: la estimación queda condicionada. Puede ser solo de algunos años. */
  condiciones?: (string | Condicion)[];
  nota?: string | { anios: Anios; texto: string }[];
  /** Falta un año si no existía o no se puede calcular. */
  anios: Partial<Record<Anio, Caso[]>>;
}

type Anios = readonly Anio[];
const TODOS: Anios = ANIOS;
const DESDE23: Anios = [2023, 2024, 2025];
const HASTA23: Anios = [2022, 2023];
const HASTA24: Anios = [2022, 2023, 2024];
const DESDE24: Anios = [2024, 2025];
const en = (...xs: [Anios, Caso[]][]) => Object.fromEntries(xs.flatMap(([as, c]) => as.map((a) => [a, c]))) as Partial<Record<Anio, Caso[]>>;
const uno = (pct: number, max?: number): Caso[] => [{ id: 'unico', nombre: '', pct, ...(max === undefined ? {} : { max }) }];
const pc = (id: string, nombre: string, pct: number, max?: number, maxTotal?: number): Caso => ({ id, nombre, pct, ...(max === undefined ? {} : { max }), ...(maxTotal ? { maxTotal } : {}) });
const sobre = (pct: number, base: number): Caso[] => [{ id: 'unico', nombre: '', pct, base }];
const pb = (id: string, nombre: string, pct: number, base: number): Caso => ({ id, nombre, pct, base });
const fijo = (importe: number): Caso[] => [{ id: 'unico', nombre: '', importe }];
const fx = (id: string, nombre: string, importe: number): Caso => ({ id, nombre, importe });
const no = (id: string, nombre: string): Caso => ({ id, nombre, sinCalcular: true });
const c = (id: string, nombre: string, pct: number): Concepto => ({ id, nombre, pct });

const ALQUILER = 'Alquiler que pagaste ese año, menos las ayudas';
const CUOTAS = 'Cuotas a la Seguridad Social que pagaste por la empleada, menos las ayudas';
const VETERINARIO = 'Gastos veterinarios que pagaste ese año';
const REPARTO_CLM = 'Si la otra persona también tendría derecho pero se pasa del límite de renta, cuéntala igualmente al repartir: a ti te toca solo tu parte.';
const INVERTIDO = 'Lo que invertiste ese año';
const INVERSION = 'Si no se cumplen los plazos y requisitos de la ficha, hay que devolverla.';
const VARIAS_INVERSIONES = 'Cada tipo de inversión tiene su propio máximo. La cuenta es por uno solo.';
const CASADOS_CYL = 'Si estáis casados, os toca la mitad a cada uno aunque solo uno tenga derecho.';
const CASADOS_CYL_2025 = 'Si tu cónyuge no residió en Castilla y León, te toca la mitad.';
const MITAD_CANTABRIA = 'En individual os toca la mitad a cada progenitor, aunque el otro no tenga derecho: cuéntalo igualmente al repartir.';
const SEGURO = 'Primas del seguro que pagaste ese año';
const DONADO = 'Lo que donaste ese año';
const DEPORTE = 'Lo que pagaste ese año por deporte y actividades que cuentan';
const INTERESES = 'Intereses de la hipoteca que pagaste ese año';
const NACIDOS = 'Hijos nacidos o adoptados ese año';
const ACOGIDOS = 'Personas acogidas';
const UN_HIJO = 'La cuenta es por un solo hijo. Si ese año llegaron varios, será más.';
const DIAS = 'El máximo baja si el alquiler no duró todo el año.';
const miles = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
const baja = (anios: Anios, sobre: 'limite' | 'importe', d: [number, number], h: [number, number]): Condicion => ({
  anios, texto: `Baja si tu base liquidable supera ${miles(d[0])} € en individual o ${miles(d[1])} € en conjunta, y desde ${miles(h[0])} € o ${miles(h[1])} € no corresponde.`, baja: { sobre, desde: d, hasta: h },
});
const RENTA_CV = baja(TODOS, 'limite', [27000, 44000], [30000, 47000]);
const RENTA_CV_IMPORTE = baja(TODOS, 'importe', [27000, 44000], [30000, 47000]);
const RENTA_CV_SALUD = [baja([2023, 2024], 'limite', [29000, 45000], [32000, 48000]), baja([2025], 'limite', [54000, 72000], [60000, 78000])];
const saludCV = (gafas: string): Caso[] => [pc('boca', 'Dentista, no estético', 30, 150), pc('mental', 'Salud mental', 30, 150), pc('gafas', gafas, 30, 100), pc('cronica', 'Enfermedad crónica compleja, rara, daño cerebral o alzhéimer', 100, 100), pc('cronicaf', 'Lo mismo, en familia numerosa o monoparental', 100, 150)];
const RENTA_CV_DANA = baja(DESDE24, 'limite', [40000, 55000], [45000, 60000]);
const RENTA_CV_ABONOS: Condicion = { anios: TODOS, texto: 'No corresponde si tu base liquidable es de 50.000 € o más.', baja: { sobre: 'limite', desde: [50000, 50000], hasta: [50000, 50000] } };
/** Las que son por cada contribuyente: en una declaración conjunta pueden ser dos. */
const POR_PERSONA = { unidad: 'Personas de tu declaración que cumplen los requisitos', maxUnidades: 2 };
const CADA_UNO = 'En declaración conjunta, el máximo es por persona. La cuenta es por una sola.';
const UNA_VEZ = 'Solo se puede aplicar un año. No la cuentes en más.';
const CESION = 'Si fue una cesión de uso, no cuenta el valor del bien, sino una parte al año y por los días que duró.';
const COMPARTE_30 = 'El 30 % de la cuota es para todas las deducciones por donaciones de la ley de mecenazgo de La Rioja juntas.';
const CREDITO_MURCIA = { anios: [2025] as Anios, texto: 'No se suma al crédito fiscal de la ley de mecenazgo de la Región de Murcia por la misma donación.' };
const CUATRO = 'Lo que no quepa en tu cuota se puede aplicar en los cuatro años siguientes.';
const DESPOBLACION_CV = 'No se suma, por el mismo hijo, a la cantidad adicional por hijos de la deducción por vivir en un municipio en riesgo de despoblación.';
const ACOGIDO_CV = 'Si es un acogimiento, solo cuentan los días que duró ese año.';
const RENTA_CV_FAMILIA: Condicion[] = [{ ...RENTA_CV, caso: 'general' }, { ...baja(TODOS, 'limite', [31000, 54000], [35000, 58000]), caso: 'especial' }];
const INMUEBLE = 'Si la vivienda es de varias personas, a ti te toca según tu parte.';
const MISMA_PERSONA = 'No se suma a otra deducción por la misma persona si la ficha dice que son incompatibles.';
const QUIEN_PAGA = 'Si cada progenitor pagó una parte distinta, se reparte según lo que pagó cada uno.';
const ANTICIPO = 'Si cobraste el pago anticipado de Hacienda, esa parte ya la tienes: cuéntala como declarada.';
const COTIZADO = 'Si trabajabas, no puede pasar de lo que se cotizó por ti a la Seguridad Social en esos meses.';
const TRABAJO_CUOTA = 'No puede pasar de la parte autonómica de la cuota que corresponde a tu trabajo y a tus actividades económicas.';

const CYL_2022 = 'Lo que no cupiera en la cuota de 2022 se podía aplicar en los tres años siguientes y, si aún sobra, pedir a la Junta de Castilla y León que lo abone.';
const ARRASTRE_CYL = { 2022: CYL_2022 };

const COMPRA = 'Lo que pagaste ese año por la vivienda, con los gastos y la hipoteca';
const CON_HIPOTECA = 'Lo que pagaste ese año por la vivienda, con la hipoteca y sus intereses';
const SIN_AYUDAS = `${COMPRA}, menos las ayudas`;
const SIN_INTERESES = 'Lo que pagaste ese año por la vivienda, sin los intereses de la hipoteca';
const OBRAS = 'Lo que pagaste ese año por las obras, menos las ayudas';
const INSTALACION = 'Lo que pagaste ese año por la instalación, sin intereses ni ayudas';
/** La ficha remite el máximo a la norma estatal sin dar la cifra, o ese año solo vale para fallecidos. */
const SOLO_REMITE: Caso[] = [no('unico', '')];
const CONCEJOS: Caso[] = [pb('general', 'Caso general', 5, 10000), pb('mas', 'Hasta 35 años, o familia numerosa o monoparental', 10, 10000)];
const AUTOCONSUMO: Caso[] = [pb('habitual', 'En tu vivienda habitual o su edificio', 40, 8800), pb('segunda', 'En una segunda residencia', 20, 8800)];
const bicis = (familiar: number): Caso[] => [pb('urbana', 'Bicicleta urbana', 10, 550), pb('familiar', 'Bicicleta familiar para llevar niños', 10, familiar), pb('electrica', 'Bicicleta eléctrica', 10, 1540), pb('kit', 'Kit para hacerla eléctrica', 10, 660), pb('vmp', 'Patinete u otro vehículo de movilidad personal', 10, 495)];
const CANARIAS_15 = 'No puede pasar del 15 % de tu cuota íntegra autonómica junto con las demás deducciones canarias por vivienda, obras y restauración.';
const TOTAL_180 = 'Entre todos los años solo cuentan 180.000 € por vivienda, o lo que costó si fue menos. Si es de varios, se reparten.';
const VARIOS_DUENOS = 'El máximo es por vivienda: si es de varios, se reparte según la parte de cada uno, no siempre a medias.';
const RESTA_ESTATAL = 'Si aplicas la deducción estatal por vivienda anterior a 2013, el máximo es menor.';
const RIOJA_VIVIENDAS = 'El máximo de 9.040 € es para la vivienda habitual y la segunda vivienda rural juntas.';
const RIOJA_JUNTAS = 'El máximo de 9.040 € es para las obras de rehabilitación y las de adaptación por discapacidad juntas.';

const pago = (gasto: string, anios: ReglaCalculo['anios'], mas: Partial<ReglaCalculo> = {}): ReglaCalculo => ({ tipo: 'porcentaje', gasto, anios, ...mas });
const fija = (anios: ReglaCalculo['anios'], mas: Partial<ReglaCalculo> = {}): ReglaCalculo => ({ tipo: 'fija', anios, ...mas });
const porHijo = (anios: ReglaCalculo['anios'], mas: Partial<ReglaCalculo> = {}): ReglaCalculo => ({ tipo: 'hijos', anios, ...mas });
const escala = (anios: ReglaCalculo['anios'], mas: Partial<ReglaCalculo> = {}): ReglaCalculo => ({ tipo: 'escala', anios, ...mas });
const deCuota = (de: 'integra' | 'liquida', anios: ReglaCalculo['anios'], mas: Partial<ReglaCalculo> = {}): ReglaCalculo => ({ tipo: 'cuota', de, anios, ...mas });
/** Dos hijos a la vez, según los que ya había. `total` recibe la suma de lo que toca por cada uno. */
const dosALaVez = (pre: string, donde: string, [a, b, c]: [number, number, number], total: (suma: number) => number): Caso[] => [
  fx(`${pre}12`, `Dos hijos a la vez: el primero y el segundo${donde}`, total(a + b)),
  fx(`${pre}23`, `Dos hijos a la vez: el segundo y el tercero${donde}`, total(b + c)),
  fx(`${pre}33`, `Dos hijos a la vez: del tercero en adelante${donde}`, total(c + c)),
];
const orden = (...xs: number[]): Caso[] => xs.map((n, i) => fx(`h${i + 1}`, `${['Primer', 'Segundo', 'Tercer', 'Cuarto', 'Quinto'][i]} hijo${i === xs.length - 1 ? ' o posterior' : ''}`, n));

/** Guardería: un solo gasto por hijo, con el máximo entero o el del año en que cumple 3. */
const guarderia = (pct: number, max: number, cumple?: number | 'meses'): Etapa[] => {
  const gasto = [c('guarderia', 'Guardería o escuela infantil', pct)];
  return cumple === undefined ? [{ id: 'unica', nombre: '', conceptos: gasto, max }] : [
    { id: 'menor', nombre: 'Aún no había cumplido 3 años a 31 de diciembre', conceptos: gasto, max },
    { id: 'cumple', nombre: 'Cumplió 3 años ese año', conceptos: gasto, ...(cumple === 'meses' ? { max, meses: true as const } : { max: cumple }) },
  ];
};
const etapas = (id: string, nombre: string, xs: Etapa[], global?: Caso['global']): Caso => ({ id, nombre, etapas: xs, ...(global ? { global } : {}) });
const solo = (id: string, nombre: string, pct: number, max?: number): Etapa[] => [{ id: 'unica', nombre: '', conceptos: [c(id, nombre, pct)], ...(max === undefined ? {} : { max }) }];

const LIBROS = 'Libros de texto y material escolar';
/** Mismo gasto y porcentaje; el máximo por hijo depende de la renta o de la familia. */
const porRenta = (gasto: string, nombre: string, pct: number, xs: [string, string, number][]) => xs.map(([id, n, max]) => etapas(id, n, solo(gasto, nombre, pct, max)));

/** Donativos: los primeros euros a un porcentaje y el resto a otro. */
const tramos = (hasta: number, pct: number, resto: number): Caso[] => [{ id: 'unico', nombre: '', conceptos: [c('donado', 'Lo que donaste o destinaste ese año', resto)], tramo: { hasta, pct: { donado: pct } } }];
const TRAMO_CV = escala(en([HASTA24, tramos(150, 20, 25)], [[2025], tramos(250, 20, 25)]));
/** Los que menos ganan con el primer tramo van al final: así lo reparte el ejemplo del manual. */
const LEY49 = (hasta: number, resto: number): Caso[] => [{
  id: 'unico', nombre: '',
  conceptos: [
    c('general', 'A ONG, fundaciones y otras entidades de la Ley 49/2002', resto),
    c('prioritario', 'Lo mismo, para actividades prioritarias de mecenazgo', resto + 5),
    c('reiterado', 'A entidades de esa ley a las que ya donabas igual o menos', resto + 5),
    c('reiteradoPrioritario', 'A esas mismas entidades, para actividades prioritarias', resto + 10),
    c('otras', 'A otras fundaciones y asociaciones de utilidad pública', 10),
  ],
  tramo: { hasta, pct: { general: 80, prioritario: 85, reiterado: 80, reiteradoPrioritario: 85 } },
}];
const YA_DONABAS_ANTES = 'En «ya donabas» cuenta solo lo dado a una misma entidad en la que donaste los tres años anteriores, sin bajar de un año a otro.';
const YA_DONABAS = 'En «ya donabas» cuenta solo lo dado a una misma entidad en la que donaste los dos años anteriores, sin bajar de un año a otro ni este.';

const CLM_ALQUILER = pago(ALQUILER, en([[2022, 2023, 2024], uno(15, 450)], [[2025], uno(15, 500)]), { reparto: 'limite', condiciones: [DIAS] });
const CANTABRIA_RURAL = [pc('individual', 'Declaración individual', 20, 600), pc('conjunta', 'Declaración conjunta', 20, 1200)];
const CV_ALQUILER = [pc('c0', 'Ninguna condición especial', 20, 800), pc('c1', 'Una: 35 años o menos, discapacidad o violencia de género', 25, 950), pc('c2', 'Dos o más de esas condiciones', 30, 1100)];
const CATALUNA_NACIMIENTO = fija(en([TODOS, [fx('individual', 'Declaración individual', 150), fx('conjunta', 'Conjunta de ambos, o familia monoparental', 300)]]), { nota: UN_HIJO });
const BALEARES_HIJO = orden(800, 1000, 1200, 1400);
const BALEARES_ABONO = { 2023: 'Si no cabe en tu cuota, desde el 26 de noviembre de 2023 se podía pedir al Govern el abono de la diferencia.', 2024: 'Lo que no quepa en tu cuota se puede pedir a la Conselleria de Hacienda del Govern.' };
const APOYO = [['i1', 'Individual, renta de hasta 6.500 €', 100], ['i2', 'Individual, de hasta 10.000 €', 80], ['i3', 'Individual, de hasta 12.500 €', 50], ['c1', 'Conjunta, renta de hasta 12.000 €', 200], ['c2', 'Conjunta, de hasta 20.000 €', 100], ['c3', 'Conjunta, de hasta 25.000 €', 80], ['numerosa', 'Familia numerosa', 300]] as [string, string, number][];
const LIBROS_ARAGON = [['i1', 'Individual, renta de hasta 6.500 €', 50], ['i2', 'Individual, de hasta 10.000 €', 37.5], ['i3', 'Individual, de hasta 12.500 €', 25], ['c1', 'Conjunta, renta de hasta 12.000 €', 100], ['c2', 'Conjunta, de hasta 20.000 €', 50], ['c3', 'Conjunta, de hasta 25.000 €', 37.5], ['ni', 'Familia numerosa, individual', 75], ['nc', 'Familia numerosa, conjunta', 150]] as [string, string, number][];
const LIBROS_ARAGON_RURAL = [60, 45, 30, 120, 60, 45, 90, 180].map((max, i): [string, string, number] => [`r${LIBROS_ARAGON[i]![0]}`, `Fiscalidad diferenciada: ${LIBROS_ARAGON[i]![1].charAt(0).toLowerCase()}${LIBROS_ARAGON[i]![1].slice(1)}`, max]);
const LIBROS_CLM = ([['i1', 'Individual, renta de hasta 6.500 €', 100], ['i2', 'Individual, de hasta 10.000 €', 75], ['i3', 'Individual, de hasta 12.500 €', 50], ['c1', 'Conjunta, renta de hasta 12.000 €', 200], ['c2', 'Conjunta, de hasta 20.000 €', 100], ['c3', 'Conjunta, de hasta 25.000 €', 75], ['ni', 'Familia numerosa, individual', 150], ['nc', 'Familia numerosa, conjunta', 300]] as [string, string, number][])
  .map(([id, n, max]) => etapas(id, n, [{ id: 'unica', nombre: '', conceptos: [c('libros', 'Libros de texto', 100), c('otros', 'Idiomas extraescolares, refuerzo, alta de internet y residencia para estudiar fuera', 15)] }], { primero: max, resto: max }));
const CV_DEPORTE = [pc('general', 'Caso general', 30, 150), pc('mayor', 'Más de 65 años, o discapacidad del 33 % o más', 50, 150), pc('mayor75', 'Más de 75 años, o discapacidad del 65 % o más', 100, 150)];
const CLM_RURAL = [pc('p25', 'Extrema despoblación, menos de 2.000 habitantes', 25), pc('p20', 'Intensa despoblación, menos de 2.000 habitantes; o extrema, de 2.000 a 4.999', 20), pc('p15', 'Intensa, de 2.000 a 4.999; o en riesgo o intermedia agrícola, menos de 2.000', 15), pc('p10', 'En riesgo de despoblación, de 2.000 a 4.999 habitantes', 10)];

export const CALCULO: Record<string, ReglaCalculo> = {
  // ------------------------------------------------------------------ Madrid
  alquiler: pago(ALQUILER, Object.fromEntries(ANIOS.map((a) => [a, uno(30, alquiler[a].maximo)]))),
  intereses: pago('Intereses de la hipoteca que pagaste ese año', Object.fromEntries(ANIOS.flatMap((a) => (intereses[a] ? [[a, uno(intereses[a].pct, intereses[a].maximo)]] : [])))),
  cuidado: pago(CUOTAS, Object.fromEntries(ANIOS.map((a) => [a, [pc('general', 'Sin título de familia numerosa', cuidado[a].pct, cuidado[a].maximo), pc('numerosa', 'Familia numerosa', cuidado[a].pctNumerosa, cuidado[a].maximoNumerosa)]]))),
  /** El importe sale de los años de los hijos: `fijo` en el resultado. */
  nacimiento: fija({}, { reparto: 'importe' }),

  // -------------------------------------------------------------- Alquileres
  'andalucia/cantidades-invertidas-alquiler-vivienda-habitual': pago(ALQUILER, en(
    [[2022, 2023, 2024], [pc('general', 'Sin discapacidad', 15, 600), pc('discapacidad', 'Con discapacidad', 15, 900)]],
    [[2025], [pc('general', 'Sin discapacidad', 15, 1200), pc('discapacidad', 'Con discapacidad', 15, 1500)]])),
  'aragon/arrendamiento-vivienda-habitual-vinculado-operaciones-pago': pago(ALQUILER, en([TODOS, [{ id: 'unico', nombre: '', pct: 10, base: 4800 }]])),
  'asturias/arrendamiento-vivienda-habitual': pago(ALQUILER, en(
    [[2022], [pc('general', 'Caso general', 10, 500), pc('especial', 'Concejo en riesgo de despoblación', 20, 1000)]],
    [[2023], [pc('general', 'Caso general', 10, 500), pc('especial', 'Hasta 35 años, o concejo en riesgo de despoblación', 20, 1000)]],
    [[2024, 2025], [pc('general', 'Caso general', 10, 500), pc('especial', 'Hasta 35 años, familia numerosa o monoparental, violencia de género o concejo despoblado', 30, 1500)]]), { reparto: 'limite' }),
  'canarias/alquiler-vivienda-habitual': pago(ALQUILER, en(
    [[2022, 2023], uno(24, 720)],
    [[2024, 2025], [pc('general', 'De 40 a 74 años', 24, 740), pc('edad', 'Menos de 40 años, o 75 o más', 24, 760)]])),
  'canarias/arrendamiento-vivienda-habitual-vinculado-operaciones-pago': pago(ALQUILER, en([TODOS, uno(25, 1200)])),
  'cantabria/arrendamiento-vivienda-habitual-jovenes-mayores-discapacidad': pago(ALQUILER, en([TODOS, [pc('individual', 'Declaración individual', 10, 300), pc('conjunta', 'Declaración conjunta', 10, 600)]])),
  'cantabria/arrendamiento-viviendas-situadas-zonas-cantabria-riesgo': pago(ALQUILER, en([[2022, 2023], CANTABRIA_RURAL])),
  'cantabria/arrendamiento-viviendas-situadas-zonas-cantabria-demografico': pago(ALQUILER, en([[2024], CANTABRIA_RURAL])),
  'cantabria/arrendamiento-viviendas-situadas-municipios-afectados-despoblamiento': pago(ALQUILER, en([[2025], CANTABRIA_RURAL])),
  'castilla-la-mancha/arrendamiento-vivienda-habitual-familias-monoparentales': CLM_ALQUILER,
  'castilla-la-mancha/arrendamiento-vivienda-habitual-familias-numerosas': CLM_ALQUILER,
  'castilla-la-mancha/arrendamiento-vivienda-habitual-vinculado-dacion-pago': CLM_ALQUILER,
  'castilla-la-mancha/arrendamiento-vivienda-habitual-personas-discapacidad': CLM_ALQUILER,
  'castilla-la-mancha/arrendamiento-vivienda-habitual-menores-36-anos': pago(ALQUILER, en(
    [[2022, 2023, 2024], [pc('general', 'Caso general', 15, 450), pc('rural', 'Municipio pequeño', 20, 612)]],
    [[2025], [pc('general', 'Caso general', 15, 500), pc('rural', 'Municipio pequeño', 20, 612)]])),
  'castilla-y-leon/alquiler-vivienda-habitual-jovenes': pago('Alquiler que pagaste ese año, sin restar las ayudas', en([TODOS, [pc('general', 'Caso general', 20, 459), pc('rural', 'Municipio pequeño', 25, 612)]]), { resta: { texto: 'Ayudas públicas para el alquiler de ese año', techo: true } }),
  // En la general cada persona tiene su máximo, pero entre todas no pasan del doble.
  'cataluna/alquiler-vivienda-habitual': pago(ALQUILER, en(
    [HASTA24, [pc('general', 'Caso general, declaración individual', 10, 300, 600), pc('especial', 'Declaración conjunta, o familia numerosa o monoparental', 10, 600)]],
    [[2025], [pc('general', 'Caso general, declaración individual', 10, 500, 1000), pc('especial', 'Declaración conjunta, o familia numerosa o monoparental', 10, 1000)]]), { reparto: 'limite' }),
  'cataluna/alquiler-vivienda-habitual-victimas-violencia-machista': pago(ALQUILER, en([[2025], [pc('general', 'Caso general', 20, 1000), pc('especial', 'Discapacidad del 65 % o más, o un hijo menor a cargo', 25, 1200)]])),
  'comunitat-valenciana/arrendamiento-vivienda-habitual': pago(ALQUILER, en([[2022], CV_ALQUILER]), { reparto: 'limite', condiciones: [RENTA_CV, DIAS] }),
  'comunitat-valenciana/arrendamiento-pago-cesion-uso-vivienda-habitual': pago(ALQUILER, en([DESDE23, CV_ALQUILER]), { reparto: 'limite', condiciones: [RENTA_CV, DIAS] }),
  'comunitat-valenciana/arrendamiento-vivienda-distinto-municipio': pago(ALQUILER, en([TODOS, uno(10, 224)]), { reparto: 'limite', condiciones: [RENTA_CV, DIAS] }),
  'extremadura/arrendamiento-vivienda-habitual': pago(ALQUILER, en(
    [[2022], [pc('general', 'Caso general', 5, 300), pc('rural', 'Municipio de menos de 3.000 habitantes', 10, 400)]],
    [DESDE23, [pc('general', 'Caso general', 30, 1000), pc('rural', 'Municipio de menos de 3.000 habitantes', 30, 1500)]]), { reparto: 'limite' }),
  'galicia/alquiler-vivienda-habitual': pago(ALQUILER, en([TODOS, [pc('general', 'Caso general', 10, 300), pc('hijos', 'Dos o más hijos menores', 20, 600), pc('generald', 'Caso general, y tienes una discapacidad del 33 % o más', 20, 600), pc('hijosd', 'Dos o más hijos menores, y tienes una discapacidad del 33 % o más', 40, 1200)]]), { reparto: 'limite', nota: 'Con discapacidad se duplican el porcentaje y el máximo.' }),
  'illes-balears/arrendamiento-vivienda-habitual-favor-determinados-colectivos': pago(ALQUILER, en([[2022], uno(15, 440)])),
  'illes-balears/arrendamiento-vivienda-habitual': pago(ALQUILER, en([DESDE23, [pc('general', 'Menos de 36 años, o más de 65 sin trabajar', 15, 530), pc('especial', 'Menos de 30 años, discapacidad, familia numerosa u otro caso especial', 20, 650)]])),
  'illes-balears/arrendamiento-illes-balears-derivado-traslado-laboral': pago(ALQUILER, en([TODOS, uno(15, 440)]), { condiciones: ['Casados en gananciales y solo te trasladaste tú: cuenta la mitad de lo pagado.'] }),
  'la-rioja/arrendamiento-vivienda-habitual-menores-36-anos': pago(ALQUILER, en([TODOS, [pc('general', 'Caso general', 10, 300), pc('rural', 'Pequeño municipio de La Rioja', 20, 400)]]), { reparto: 'limite' }),
  'murcia/arrendamiento-vivienda-habitual-nueva': pago(ALQUILER, en([[2022], uno(10, 300)]), { reparto: 'limite' }),
  'murcia/arrendamiento-vivienda-habitual': pago(ALQUILER, en([DESDE23, uno(10, 300)]), { reparto: 'limite' }),

  // ---------------------------------------------------------- Otros gastos
  'andalucia/ayuda-domestica': pago(CUOTAS, en([TODOS, uno(20, 500)])),
  'andalucia/donativos-finalidad-ecologica-nueva': pago(DONADO, en([[2022], uno(10, 150)])),
  'andalucia/donativos-finalidad-ecologica': pago(DONADO, en([DESDE23, uno(10, 150)])),
  'andalucia/gastos-veterinarios-derivados-adquisicion-animales-compania': pago('Vacunas, desparasitación y tratamientos obligatorios que pagaste ese año, y la esterilización si era obligatoria', en([[2025], uno(30, 100)]), { nota: CADA_UNO }),
  'canarias/cuotas-satisfechas-seguridad-social-contratacion-hogar': pago(CUOTAS, en([[2024, 2025], uno(20, 500)])),
  'canarias/gastos-primas-seguros-credito-cubrir-impagos': pago(SEGURO, en([TODOS, uno(75, 150)])),
  'cantabria/ayuda-domestica': pago(CUOTAS, en([[2024, 2025], uno(20, 300)])),
  'castilla-y-leon/cuotas-seguridad-social-empleados-hogar': pago(CUOTAS, en([TODOS, uno(15, 300)]), { arrastre: ARRASTRE_CYL }),
  'extremadura/cuidado-hijos-menores-hasta-14-inclusive': pago('Lo que pagaste ese año por el cuidado de tus hijos', en([TODOS, uno(10, 400)]), { reparto: 'proporcional' }),
  'galicia/contribuyentes-discapacidad-edad-igual-superior-anos': pago('Lo que pagaste ese año a quien te ayuda', en([TODOS, uno(10, 600)])),
  'galicia/inversion-instalaciones-climatizacion-y_o-agua-sanitaria': pago('Lo que pagaste ese año por la instalación', en([TODOS, uno(5, 280)]), { nota: CADA_UNO }),
  'galicia/gastos-dirigidos-uso-nuevas-tecnologias-gallegos': pago('Lo que pagaste ese año por internet', en([TODOS, uno(30, 100)]), { reparto: 'importe', nota: 'Casados en gananciales con un solo contrato: a cada uno le toca la mitad. Si cada uno tenía su línea, cada uno aplica la suya.' }),
  'illes-balears/arrendamiento-bienes-inmuebles-illes-balears-vivienda': pago(SEGURO, en([[2022, 2023], uno(75, 440)])),
  'illes-balears/arrendamiento-bienes-inmuebles-primas-seguros': pago(SEGURO, en([[2024, 2025], uno(75, 440)])),
  'la-rioja/destinada-enfermos-ela': pago('Gastos por la ELA que pagaste ese año', en([[2024, 2025], uno(50, 2000)])),
  'murcia/conciliacion': pago(CUOTAS, en([[2022, 2023], uno(20, 400)], [[2024, 2025], [pc('hijos', 'Para cuidar hijos', 20, 400), pc('mayores', 'Para cuidar mayores', 20, 400), no('ambos', 'Para las dos cosas')]])),
  'murcia/cristales-graduados-lentes-contacto-soluciones-limpieza': pago('Lo que pagaste ese año en gafas y lentillas', en([[2025], uno(30, 100)])),
  'murcia/gastos-acceso-internet': pago('Lo que pagaste ese año por internet', en([[2024, 2025], uno(30, 300)]), { reparto: 'limite' }),
  'murcia/gastos-asociados-enfermedades-raras': pago('Gastos por la enfermedad que pagaste ese año', en([[2025], uno(100, 300)])),
  'murcia/gastos-veterinarios': pago(VETERINARIO, en([[2025], uno(30, 100)])),

  // --------------------------------------------------- Nacimiento o adopción
  'andalucia/nacimiento-adopcion-acogimiento': fija(en([TODOS, [fx('general', 'Caso general', 200), fx('rural', 'Municipio con problemas de despoblación', 400)]]), { unidad: 'Hijos nacidos o adoptados y menores acogidos ese año', reparto: 'importe', extra: { texto: 'De ellos, los de un parto, adopción o acogimiento múltiple', importe: 200, nota: 'En partos, adopciones o acogimientos múltiples son 200 € más por cada hijo o menor.', anios: TODOS } }),
  'aragon/nacimiento-adopcion-tercer-hijo-sucesivos': fija(en(
    [[2022], [fx('general', 'Caso general', 500), fx('baja', 'Ingresos bajos', 600)]],
    [DESDE23, [fx('general', 'Caso general', 500), fx('baja', 'Ingresos bajos', 600), fx('rural', 'Fiscalidad diferenciada', 600), fx('ruralbaja', 'Fiscalidad diferenciada e ingresos bajos', 720)]]), { unidad: 'Hijos nacidos o adoptados ese año, del tercero en adelante', reparto: 'importe' }),
  'asturias/partos-multiples-dos-adopciones-constituidas-fecha': fija(en([TODOS, fijo(1000)]), { unidad: NACIDOS, reparto: 'importe' }),
  'asturias/nacimiento-adopcion-segundo-ss-hijos-riesgo': fija(en([[2022, 2023, 2024], fijo(300)]), { unidad: 'Hijos nacidos o adoptados ese año, del segundo en adelante', reparto: 'importe' }),
  'asturias/nacimiento-adopcion-segundo-sucesivos-hijos-demografica': fija(en([[2025], fijo(300)]), { unidad: 'Hijos nacidos o adoptados ese año, del segundo en adelante', reparto: 'importe' }),
  'canarias/nacimiento-adopcion-hijos': fija(en(
    [[2022, 2023], [fx('h1', 'Primer o segundo hijo', 240), fx('h3', 'Tercer hijo', 480), fx('h4', 'Cuarto hijo', 720), fx('h5', 'Quinto hijo o posterior', 840), no('discapacidad', 'El hijo tiene una discapacidad del 65 % o más')]],
    [[2024, 2025], [fx('h1', 'Primer o segundo hijo', 265), fx('h3', 'Tercer hijo', 530), fx('h4', 'Cuarto hijo', 796), fx('h5', 'Quinto hijo o posterior', 928), no('discapacidad', 'El hijo tiene una discapacidad del 65 % o más')]]), { reparto: 'importe', nota: UN_HIJO }),
  'cantabria/nacimiento-adopcion-hijos': fija(en([[2022], fijo(150)], [[2023], fijo(100)], [[2024, 2025], fijo(1400)]), { unidad: 'Hijos por los que te toca ese año', reparto: 'importe', condiciones: [{ anios: DESDE24, texto: MITAD_CANTABRIA }] }),
  'castilla-la-mancha/nacimiento-adopcion-hijos': fija(en([TODOS, [fx('uno', 'Parto o adopción de un hijo', 100), fx('dos', 'De dos hijos a la vez', 500), fx('tres', 'De tres o más a la vez', 900)]]), { reparto: 'importe', nota: `La cuenta es por un solo parto o adopción. ${REPARTO_CLM}` }),
  'castilla-y-leon/nacimiento-adopcion-hijos': fija(en([TODOS, [...orden(1010, 1475, 2351),
    fx('r1', 'Primer hijo, en un municipio pequeño', 1420), fx('r2', 'Segundo hijo, en un municipio pequeño', 2070), fx('r3', 'Tercer hijo o posterior, en un municipio pequeño', 3300), ...orden(1010, 1475, 2351).map((x) => ({ ...x, id: `d${x.id}`, nombre: `${x.nombre}, con discapacidad del 33 % o más`, importe: x.importe! * 2 })),
    fx('dr1', 'Primer hijo, con discapacidad y en un municipio pequeño', 2840), fx('dr2', 'Segundo hijo, con discapacidad y en un municipio pequeño', 4140), fx('dr3', 'Tercer hijo o posterior, con discapacidad y en un municipio pequeño', 6600),
    ...dosALaVez('g', '', [1010, 1475, 2351], (n) => n), ...dosALaVez('rg', ', en un municipio pequeño', [1420, 2070, 3300], (n) => n),
    no('discapacidad', 'Tres o más a la vez, o dos y alguno con discapacidad')]]), { reparto: 'importe', arrastre: ARRASTRE_CYL, nota: [{ anios: HASTA24, texto: CASADOS_CYL }, { anios: [2025], texto: CASADOS_CYL_2025 }] }),
  'castilla-y-leon/gastos-adopcion': fija(en([TODOS, [fx('nacional', 'Adopción nacional', 784), fx('internacional', 'Adopción internacional', 3625)]]), { unidad: 'Adopciones de ese año', reparto: 'importe', arrastre: ARRASTRE_CYL }),
  'cataluna/nacimiento-adopcion-hijo': { ...CATALUNA_NACIMIENTO, anios: en([[2022, 2023], CATALUNA_NACIMIENTO.anios[2022]!]) },
  'cataluna/nacimiento-adopcion-hijo-hija': { ...CATALUNA_NACIMIENTO, anios: en([[2024], CATALUNA_NACIMIENTO.anios[2024]!]) },
  'cataluna/nacimiento-adopcion-hijo-hija-acogimiento-familiar': { ...CATALUNA_NACIMIENTO, anios: en([[2025], CATALUNA_NACIMIENTO.anios[2025]!]) },
  'comunitat-valenciana/nacimiento-adopcion-acogimiento-familiar': fija(en([[2022, 2023, 2024], fijo(300)]), { unidad: 'Hijos por los que te toca ese año', reparto: 'importe', condiciones: [RENTA_CV, DESPOBLACION_CV, ACOGIDO_CV] }),
  'comunitat-valenciana/nacimiento-adopcion-delegacion-guarda-acogimiento-familiar': fija(en([[2025], [...orden(600, 750, 900).map((c) => ({ ...c, nombre: `${c.nombre}, de 2025` })), fx('antes', 'Hijo de 2023 o 2024', 300)]]), { reparto: 'importe', condiciones: [RENTA_CV, DESPOBLACION_CV, ACOGIDO_CV], nota: 'La cuenta es por un solo hijo.' }),
  'comunitat-valenciana/nacimiento-adopcion-multiples': fija(en([TODOS, fijo(246)]), { reparto: 'importe', condiciones: [RENTA_CV, DESPOBLACION_CV] }),
  'extremadura/partos-multiples': fija(en([TODOS, fijo(300)]), { unidad: 'Hijos nacidos en ese parto múltiple', reparto: 'importe' }),
  'illes-balears/nacimiento': fija(en([DESDE23, BALEARES_HIJO]), { reparto: 'importe', condiciones: [
    { anios: [2023], texto: 'Hay límites de renta: si los pasas, no corresponde.' },
    { anios: DESDE24, texto: 'Si tu renta pasa del límite, te toca la mitad.', tope: { hasta: [52800, 84480], ampliado: [63360, 101376], nunca: ['h1'], queda: 0.5 } }], arrastre: BALEARES_ABONO, nota: UN_HIJO }),
  'illes-balears/adopcion': fija(en([DESDE23, BALEARES_HIJO]), { reparto: 'importe', arrastre: BALEARES_ABONO, nota: UN_HIJO }),
  'la-rioja/nacimiento-adopcion-hijos': fija(en([TODOS, [...orden(600, 750, 900), ...dosALaVez('g', '', [600, 750, 900], (n) => n + 60 * 2)]]), { reparto: 'importe', nota: 'La cuenta es por un hijo o por dos a la vez. Si llegaron más, será más.' }),
  'murcia/nacimiento-adopcion': fija(en([TODOS, orden(100, 200, 300)]), { reparto: 'importe', nota: UN_HIJO }),

  // ------------------------------------------ Familia numerosa y monoparental
  'andalucia/familia-numerosa': fija(en([TODOS, [fx('general', 'Categoría general', 200), fx('especial', 'Categoría especial', 400)]]), { reparto: 'importe' }),
  'asturias/familias-numerosas': fija(en(
    [[2022], [fx('general', 'Categoría general', 1000), fx('especial', 'Categoría especial', 2000)]],
    [DESDE23, [fx('general', 'Categoría general, o dos hijos', 1000), fx('especial', 'Categoría especial', 2000)]]), { reparto: 'importe' }),
  'canarias/familia-numerosa': fija(en(
    [[2022, 2023], [fx('general', 'Categoría general', 540), fx('especial', 'Categoría especial', 720), fx('generald', 'General, con discapacidad del 65 % en la familia', 1200), fx('especiald', 'Especial, con discapacidad del 65 % en la familia', 1320)]],
    [[2024, 2025], [fx('general', 'Categoría general', 597), fx('especial', 'Categoría especial', 796), fx('generald', 'General, con discapacidad del 65 % en la familia', 1326), fx('especiald', 'Especial, con discapacidad del 65 % en la familia', 1459)]]), { reparto: 'importe', nota: [{ anios: DESDE24, texto: 'La discapacidad de tu pareja de hecho solo cuenta si está incluida en el título.' }] }),
  'castilla-la-mancha/familia-numerosa': fija(en([TODOS, [fx('general', 'Categoría general', 200), fx('especial', 'Categoría especial', 400), fx('generald', 'General, con discapacidad del 65 % en la familia', 300), fx('especiald', 'Especial, con discapacidad del 65 % en la familia', 900)]]), { reparto: 'importe', nota: REPARTO_CLM }),
  'castilla-y-leon/familia-numerosa': fija(en(
    [[2022], [fx('general', 'Caso general', 500), fx('discapacidad', 'Con una discapacidad del 65 % o más en la familia', 1000)]],
    [DESDE23, [fx('general', 'Hasta tres descendientes', 600), fx('d4', 'Cuatro descendientes', 1500), fx('d5', 'Cinco descendientes', 2500), no('mas', 'Seis o más, o discapacidad del 65 % en la familia')]]), { reparto: 'importe', extra: { texto: 'Descendientes a partir del cuarto', importe: 820, nota: 'Si tenéis más de tres descendientes, son 820 € más por cada uno a partir del cuarto.', anios: [2022], unidad: ['descendiente más', 'descendientes más'] }, arrastre: ARRASTRE_CYL, nota: [{ anios: HASTA24, texto: 'Si estáis casados, puede tocaros la mitad a cada uno aunque solo uno tenga derecho.' }, { anios: [2025], texto: CASADOS_CYL_2025 }] }),
  'comunitat-valenciana/familia-numerosa-monoparental': fija(en([TODOS, [fx('general', 'Categoría general', 330), fx('especial', 'Categoría especial', 660)]]), { reparto: 'importe', condiciones: RENTA_CV_FAMILIA }),
  'galicia/familia-numerosa': fija(en(
    [[2022], [fx('general', 'Categoría general', 250), fx('especial', 'Categoría especial', 400), no('discapacidad', 'Discapacidad del 65 % o más en la familia')]],
    [DESDE23, [fx('general', 'Categoría general', 250), fx('especial', 'Categoría especial', 400), fx('generald', 'General, y tú con discapacidad del 65 % o más', 500), fx('especiald', 'Especial, y tú con discapacidad del 65 % o más', 800), no('hijod', 'Un hijo con discapacidad del 65 % o más')]]), { reparto: 'importe', extra: { texto: 'Hijos a partir del tercero', importe: 250, segunCaso: { generald: 500, especiald: 500 }, nota: 'Con más de dos hijos hay más por cada uno a partir del tercero.', anios: DESDE23, unidad: ['hijo más', 'hijos más'] } }),
  'asturias/familias-monoparentales': fija(en([TODOS, fijo(500)])),
  'canarias/familias-monoparentales': fija(en([[2022, 2023], fijo(120)], [[2024, 2025], fijo(133)])),
  'cantabria/familias-monoparentales': fija(en([[2022], fijo(300)], [DESDE23, fijo(200)])),
  'castilla-la-mancha/familia-monoparental': fija(en([TODOS, fijo(200)])),
  'murcia/familia-monoparental': fija(en([[2024, 2025], fijo(303)])),

  // --------------------------------------------------- Madrid, resto
  educacion: porHijo(Object.fromEntries(ANIOS.map((a) => { const g = educacion[a]; return [a, [etapas('unico', '', [
    { id: 'ciclo', nombre: 'Primer ciclo de infantil (0 a 3 años)', conceptos: [c('escolaridad', 'Escolaridad', g.pctEscolaridad)], max: g.maxPrimerCiclo },
    { id: 'colegio', nombre: 'Del segundo ciclo de infantil en adelante', conceptos: [c('escolaridad', 'Escolaridad', g.pctEscolaridad), c('idiomas', 'Clases de idiomas', g.pctIdiomas), c('uniforme', 'Uniforme', g.pctVestuario)], max: g.maxEscolaridad, sub: { de: ['idiomas', 'uniforme'], max: g.maxIdiomasVestuario } },
    // El máximo del primer ciclo vale para quien lo cursó «durante el ejercicio», aunque ese año cambiara de ciclo.
    { id: 'cambio', nombre: 'Pasó ese año del primer al segundo ciclo de infantil', conceptos: [c('escolaridad', 'Escolaridad', g.pctEscolaridad), c('idiomas', 'Clases de idiomas', g.pctIdiomas), c('uniforme', 'Uniforme', g.pctVestuario)], max: g.maxPrimerCiclo, sub: { de: ['idiomas', 'uniforme'], max: g.maxIdiomasVestuario } },
  ])]]; })), { reparto: 'importe' }),
  acogimientoMenores: fija(en([[2022], [fx('m1', 'Primer menor', 600), fx('m2', 'Segundo menor', 750), fx('m3', 'Tercer menor o posterior', 900)]], [DESDE23, [fx('m1', 'Primer menor', 618.6), fx('m2', 'Segundo menor', 773.25), fx('m3', 'Tercer menor o posterior', 927.9)]]), { reparto: 'importe', nota: 'La cuenta es por un solo menor.' }),
  acogimientoMayores: fija(en([[2022], fijo(1500)], [DESDE23, fijo(1546.5)]), { unidad: ACOGIDOS, reparto: 'importe' }),
  cuidadoAscendientes: fija(en([DESDE23, fijo(515.5)]), { unidad: 'Padres o abuelos que cuidabas', maxUnidades: 4, reparto: 'importe' }),
  // Desde 2023, si vive con los dos padres adoptivos sube un 50 % y se reparte: 721,70 × 1,5.
  adopcionInternacional: fija(en([[2022], fijo(600)], [DESDE23, [fx('uno', 'Vive con un solo progenitor adoptivo', 721.7), fx('dos', 'Vive con los dos', 1082.55)]]), { unidad: 'Hijos adoptados ese año', reparto: 'importe' }),
  primerAutonomo: fija(en([[2022], fijo(1000)], [DESDE23, fijo(1031)])),
  viviendaVacia: fija(en([DESDE24, fijo(1000)]), { unidad: 'Viviendas que alquilaste y estaban vacías', maxUnidades: 5, condiciones: [INMUEBLE] }),
  mudanzaPueblo: fija(en([DESDE24, fijo(1000)]), { nota: 'Se aplica el año del cambio de residencia y el siguiente.' }),
  prestamoEstudios: pago('Intereses del préstamo que pagaste ese año', en([DESDE23, uno(100)])),
  gastosCasero: pago('Gastos del alquiler que cuentan, pagados ese año', en([DESDE23, uno(10, 154.65)])),
  hipotecaVariable: pago('Intereses que pagaste de más respecto al euríbor de diciembre de 2022', en([DESDE24, uno(25, 300)])),
  // El 10 % del precio, a décimas partes: un 1 % cada año.
  viviendaPorHijo: pago('Precio de compra, con los impuestos, la notaría y el registro', en([DESDE23, uno(1, 1546.5)]), { condiciones: ['Cuenta solo tu parte del precio, si la compraste con otra persona.'] }),
  compraPueblo: pago('Precio de compra, con los impuestos, la notaría y el registro', en([DESDE24, uno(1, 1546.5)]), { condiciones: ['Cuenta solo tu parte del precio, si la compraste con otra persona.'] }),
  donativos: pago(DONADO, en([TODOS, uno(15)]), { topeBase: 10 }),
  familiaNumerosaNueva: deCuota('integra', en([DESDE23, [pc('gi', 'General, declaración individual', 50, 6186), pc('gc', 'General, conjunta', 50, 12372), pc('ei', 'Especial, individual', 100, 12372), pc('ec', 'Especial, conjunta', 100, 24744)]])),
  dosHijosPocosIngresos: deCuota('liquida', en([TODOS, uno(10)]), { condiciones: ['Si además recuperas otras deducciones, esta baja: se calcula sobre lo que queda de cuota.'] }),

  // ---------------------------------------------------------------- Estatales
  donativosOng: escala(en([HASTA23, LEY49(150, 35)], [DESDE24, LEY49(250, 40)]), { imputa: 'mitad', topeBase: 10, condiciones: [{ anios: HASTA23, texto: YA_DONABAS_ANTES }, { anios: DESDE24, texto: YA_DONABAS }] }),
  partidos: pago('Lo que aportaste ese año', en([TODOS, sobre(20, 600)]), { imputa: 'mitad' }),
  alquilerAntes2015: pago('Alquiler que pagaste ese año', en([TODOS, sobre(10.05, 9040)]), { imputa: 'mitad', baseSegun: { desde: 17707.2, por: 1.4125, hasta: 24107.2, texto: 'Con una base imponible de más de 17.707,20 € es menos, y desde 24.107,20 € no hay deducción. Escribe la tuya en «Descartar las que no encajen por tus ingresos» y la tendremos en cuenta.' } }),
  viviendaAntes2013: pago('Lo que pagaste ese año por la vivienda o su hipoteca', en([TODOS, sobre(15, 9040)]), { imputa: 'mitad', condiciones: ['Es el porcentaje general. En algunas comunidades o en obras por discapacidad es otro.'] }),
  obrasVivienda: pago('Todo lo que pagaste por las obras hasta tener el certificado, menos las ayudas', en([TODOS, [pb('demanda', 'Baja al menos un 7 % la calefacción y la refrigeración', 20, 5000), pb('consumo', 'Baja al menos un 30 % el consumo, o el certificado sube a A o B', 40, 7500)]]), { imputa: 'estatal', condiciones: ['Va entera en el año del certificado final.', 'Una misma obra no puede contar también en la deducción de obras en el edificio.'] }),
  obrasEdificio: pago('Tu parte de lo pagado ese año por las obras, menos las ayudas', en([TODOS, sobre(60, 5000)]), { imputa: 'estatal', nota: 'Lo que pagaste por encima de 5.000 € se puede deducir en los cuatro años siguientes.', condiciones: ['Una misma obra no puede contar también en la deducción de obras en tu vivienda.', 'Entre todos los años no puedes contar más de 15.000 €.'] }),
  cocheElectrico: pago('Valor de compra del vehículo, menos las ayudas', en([DESDE23, sobre(15, 20000)]), { imputa: 'estatal', condiciones: ['El vehículo no puede pasar del precio máximo de la ficha.'] }),
  puntoRecarga: pago('Lo que pagaste por instalarlo, menos las ayudas', en([DESDE23, sobre(15, 4000)]), { imputa: 'estatal' }),
  maternidad: fija(en([TODOS, fijo(100)]), { imputa: 'ninguna', unidad: 'Meses con derecho, sumando los de cada hijo', maxUnidades: 48, condiciones: [ANTICIPO, { anios: [2022], texto: 'En 2022 no puede pasar, por cada hijo, de lo que cotizaste ese año.' }], extra: { texto: 'Hijos con los 150 € más por darte de alta después del parto', importe: 150, anios: DESDE23, nota: 'Puede haber 150 € más por hijo si te diste de alta después del parto: no los has sumado.' } }),
  guarderia: porHijo(en([TODOS, [etapas('unico', '', [{ id: 'unica', nombre: '', conceptos: [c('guarderia', 'Guardería o escuela infantil', 100)], max: 1000, meses: true }])]]), { imputa: 'ninguna', nota: 'Cuenta todo lo pagado por el hijo, también por el otro progenitor.', condiciones: [{ anios: [2022], texto: 'En 2022 no puede pasar, por cada hijo, de lo que cotizaste ese año.' }, 'Solo cuentan los meses completos y los requisitos de la deducción por maternidad.'] }),
  familiaNumerosa: fija(en([TODOS, [fx('general', 'Categoría general', 1200), fx('especial', 'Categoría especial', 2400)]]), { imputa: 'ninguna', reparto: 'importe', meses: 'Meses con derecho ese año', condiciones: [ANTICIPO, COTIZADO], extra: { texto: 'Hijos que pasan del mínimo para tener esa categoría', importe: 600, anios: TODOS, nota: 'Si tenéis más hijos que el mínimo de vuestra categoría, hay hasta 600 € más por cada uno: no los has sumado.' } }),
  discapacidadACargo: fija(en([TODOS, fijo(1200)]), { imputa: 'ninguna', reparto: 'importe', meses: 'Meses con derecho ese año, sumando los de cada persona', maxMeses: 48, condiciones: [ANTICIPO, COTIZADO] }),
  dosHijosSinPension: fija(en([TODOS, fijo(1200)]), { imputa: 'ninguna', meses: 'Meses con derecho ese año', condiciones: [ANTICIPO, COTIZADO] }),

  // ------------------------------------------------- Guarderías y educación
  'andalucia/gastos-educativos-nueva': porHijo(en([[2022], [etapas('unico', '', solo('idiomas', 'Enseñanza de idiomas o informática', 15, 150))]]), { nota: 'Escribe solo lo que pagaste tú. En gananciales, la mitad.' }),
  'andalucia/gastos-educativos': porHijo(en([DESDE23, [etapas('unico', '', solo('idiomas', 'Enseñanza de idiomas o informática', 15, 150))]]), { nota: 'Escribe solo lo que pagaste tú. En gananciales, la mitad.' }),
  'aragon/gastos-guarderia-hijos-menores-3-anos': porHijo(en(
    [[2022], [etapas('general', '', guarderia(15, 250, 125))]],
    [DESDE23, [etapas('general', 'Régimen general', guarderia(15, 250, 125)), etapas('rural', 'Fiscalidad diferenciada', guarderia(15, 300, 150))]]), { reparto: 'importe' }),
  'aragon/adquisicion-libros-texto-material-escolar': porHijo(en(
    [[2022], porRenta('libros', LIBROS, 100, LIBROS_ARAGON)],
    [DESDE23, [...porRenta('libros', LIBROS, 100, LIBROS_ARAGON), ...porRenta('libros', LIBROS, 100, LIBROS_ARAGON_RURAL)]]), { ayudas: 'hijo', nota: 'Escribe solo lo que pagaste tú. En gananciales o consorcio, la mitad.' }),
  'aragon/gastos-clases-apoyo-refuerzo': porHijo(en([DESDE24, porRenta('apoyo', 'Clases de apoyo o refuerzo', 25, APOYO)]), { ayudas: 'hijo', nota: 'Escribe solo lo que pagaste tú. En gananciales o consorcio, la mitad.' }),
  'aragon/gastos-formacion-autonomia-vida-independiente': porHijo(en([DESDE24, porRenta('formacion', 'Formación para la autonomía', 25, APOYO)]), { ayudas: 'hijo', nota: 'Escribe solo lo que pagaste tú. En gananciales o consorcio, la mitad.' }),
  'asturias/gastos-descendientes-centros-cero-tres-anos': porHijo(en([TODOS, [etapas('general', 'Caso general', guarderia(15, 500, 'meses')), etapas('rural', 'Concejo en riesgo de despoblación (o en crisis demográfica, en 2025)', guarderia(30, 1000, 'meses'))]]), { reparto: 'importe', ayudas: 'hijo', condiciones: ['Si el otro progenitor también vive con el niño, te toca la mitad aunque no tenga derecho por su renta.'] }),
  'asturias/adquisicion-libros-texto-material-escolar': porHijo(en([TODOS, porRenta('libros', LIBROS, 100, [['i1', 'Individual, renta de hasta 6.500 €', 50], ['i2', 'Individual, de hasta 10.000 €', 37.5], ['i3', 'Individual, de hasta 26.000 €', 25], ['c1', 'Conjunta, renta de hasta 12.000 €', 100], ['c2', 'Conjunta, de hasta 20.000 €', 75], ['c3', 'Conjunta, de hasta 37.000 €', 50], ['ni', 'Familia numerosa, individual', 75], ['nc', 'Familia numerosa, conjunta', 150]])]), { reparto: 'gasto', ayudas: 'hijo' }),
  'canarias/gastos-guarderia': porHijo(en([HASTA23, [etapas('unico', '', guarderia(18, 480, 'meses'))]]), { reparto: 'importe' }),
  'canarias/gastos-custodia-guarderias': porHijo(en([DESDE24, [etapas('unico', '', guarderia(18, 530, 'meses'))]]), { reparto: 'importe' }),
  'canarias/gastos-estudios-educacion-infantil-primaria-gm': porHijo(en([HASTA23, [etapas('unico', '', solo('estudios', 'Material, libros, transporte, uniforme, comedor y refuerzo', 100), { primero: 120, resto: 60 })]]), { reparto: 'importe' }),
  'canarias/gastos-estudios-no-superiores': porHijo(en([DESDE24, [etapas('unico', '', solo('estudios', 'Material, libros, transporte, uniforme y comedor', 100), { primero: 133, resto: 66 })]]), { reparto: 'importe' }),
  'canarias/gastos-estudios': fija(en([HASTA23, [fx('general', 'Base liquidable de 36.300 € o más', 1800), fx('baja', 'Base liquidable de menos de 36.300 €', 1920)]]), { unidad: 'Hijos que estudiaban', reparto: 'importe', topeCuota: 40 }),
  'canarias/gastos-estudios-educacion-superior': fija(en(
    [[2024], [fx('general', 'Fuera de la isla, base liquidable de 36.300 € o más', 1800), fx('baja', 'Fuera de la isla, base de menos de 36.300 €', 1920), fx('dentro', 'En la misma isla, con traslado', 900)]],
    [[2025], [fx('general', 'Fuera de la isla, base liquidable de 37.062 € o más', 1800), fx('baja', 'Fuera de la isla, base de menos de 37.062 €', 1920), fx('dentro', 'En la misma isla, con traslado', 900)]]), { unidad: 'Hijos en ese caso', reparto: 'importe', topeCuota: 40 }),
  'cantabria/gastos-guarderia': porHijo(en([[2022], [etapas('unico', '', guarderia(15, 450))]], [DESDE23, [etapas('unico', '', guarderia(15, 300))]]), { reparto: 'importe', condiciones: [QUIEN_PAGA] }),
  'cantabria/gastos-guarderia-contribytes-residencia-zonas-riesgo': porHijo(en([[2022], [etapas('unico', '', guarderia(30, 900))]], [[2023, 2024], [etapas('unico', '', guarderia(30, 600))]]), { reparto: 'importe', condiciones: [QUIEN_PAGA] }),
  'cantabria/gastos-guarderia-contribytes-residencia-municipios-despoblamiento': porHijo(en([[2025], [etapas('unico', '', guarderia(30, 600))]]), { reparto: 'importe', condiciones: [QUIEN_PAGA] }),
  'cantabria/gastos-educacion': escala(en([DESDE24, [{ id: 'unico', nombre: '', conceptos: [c('libros', 'Libros de texto', 100), c('idiomas', 'Idiomas extraescolares', 15)], max: 200 }]]), { reparto: 'importe', condiciones: [MITAD_CANTABRIA] }),
  'cantabria/gastos-traslado-razon-estudios-zonas-demografico': fija(en([[2024], fijo(200)]), { unidad: 'Hijos que cumplen los requisitos', reparto: 'importe' }),
  'cantabria/gastos-traslado-razon-estudios-municipios-despoblamiento': fija(en([[2025], fijo(200)]), { unidad: 'Hijos que cumplen los requisitos', reparto: 'importe' }),
  'castilla-la-mancha/gastos-guarderia': porHijo(en([TODOS, [etapas('unico', '', guarderia(30, 500, 250))]]), { reparto: 'limite' }),
  'castilla-la-mancha/gastos-adquisicion-libros-texto-ensenanza-idiomas': porHijo(en([TODOS, LIBROS_CLM]), { ayudas: 'total', nota: 'La renta que decide el máximo es la suma de las casillas 0435 y 0460 menos la 0514.' }),
  'castilla-y-leon/cuidado-hijos-menores': pago('Lo que pagaste ese año, menos las ayudas', en([TODOS, [pc('hogar', 'A una empleada de hogar', 30, 322), pc('guarderia', 'A una guardería o escuela infantil', 100, 1320)]]), { reparto: 'importe', resta: { texto: 'Incremento estatal por guardería que te corresponde', caso: 'guarderia' }, arrastre: ARRASTRE_CYL, nota: 'Solo se puede aplicar una de las dos opciones. Con ayudas para una empleada de hogar puede ser algo más.' }),
  'comunitat-valenciana/cantidades-destinadas-custodia-no-ocasional-guarderias': porHijo(en([TODOS, [etapas('unico', '', [{ id: 'menor', nombre: 'Tuvo menos de 3 años todo el año', conceptos: [c('guarderia', 'Guardería o escuela infantil', 15)], max: 297 }, { id: 'parte', nombre: 'Nació, llegó o cumplió 3 años ese año', conceptos: [c('guarderia', 'Guardería o escuela infantil', 15)], max: 297, meses: true }])]]), { reparto: 'limite', condiciones: [RENTA_CV], nota: 'Si no es el año entero, la ficha cuenta por días y aquí va por meses.' }),
  'comunitat-valenciana/cantidades-destinadas-adquisicion-material-escolar': fija(en([TODOS, fijo(110)]), { unidad: 'Hijos escolarizados', reparto: 'importe', meses: 'Meses en paro ese año', condiciones: [RENTA_CV], nota: 'La ficha cuenta por días en paro y aquí va por meses.' }),
  'comunitat-valenciana/conciliacion-trabajo-vida-familiar': fija(en([TODOS, fijo(460)]), { reparto: 'importe', meses: 'Meses con derecho ese año, sumando los de cada hijo', maxMeses: 48, condiciones: [RENTA_CV, 'No puede pasar de lo que cotizaste desde que el hijo cumplió 3 años.'] }),
  'extremadura/compra-material-escolar': fija(en([TODOS, fijo(15)]), { unidad: 'Hijos en edad escolar', reparto: 'importe' }),
  'galicia/cuidado-hijos-menores': pago('Lo que pagasteis ese año por la guardería o la empleada', en([TODOS, [pc('uno', 'Un hijo de 3 años o menos', 30, 400), pc('dos', 'Dos o más de 3 años o menos', 30, 600)]]), { reparto: 'importe' }),
  'galicia/adquisicion-libros-texto-material-escolar': porHijo(en([[2025], [etapas('unico', '', [{ id: 'unica', nombre: '', conceptos: [c('libros', 'Libros de texto', 15), c('material', 'Material escolar', 15)], max: 105, sub: { de: ['material'], max: 45 } }])]]), { reparto: 'limite', condiciones: ['El material escolar solo cuenta hasta 300 € al año entre todos los hijos, y el deportivo hasta 150 €. Con becas o ayudas para lo mismo no hay deducción.'] }),
  'illes-balears/gastos-descendientes-acogidos-menores-seis-conciliacion': pago('Lo que pagaste ese año, menos las ayudas', en([[2022], uno(40, 660)], [DESDE23, [pc('general', 'Caso general', 40, 660), pc('especial', 'Caso especial (mira los requisitos)', 50, 900)]]), { reparto: 'limite', condiciones: ['El máximo baja si los niños nacieron o cumplieron 6 años ese año.'] }),
  'illes-balears/gastos-adquisicion-libros-texto': porHijo(en([[2022], [etapas('general', '', solo('libros', 'Libros de texto', 100, 220))]], [DESDE23, [etapas('general', 'Caso general', solo('libros', 'Libros de texto', 100, 220)), etapas('especial', 'Caso especial (mira los requisitos)', solo('libros', 'Libros de texto', 100, 350))]]), { reparto: 'importe' }),
  'illes-balears/gastos-aprendizaje-extraescolar-idiomas-extranjeros': porHijo(en([TODOS, [etapas('unico', '', solo('idiomas', 'Idiomas extraescolares', 15), { primero: 110, resto: 110 })]]), { reparto: 'importe', nota: 'Aquí se cuentan solo los hijos con gasto de idiomas (110 € de máximo por cada uno), como pide la ventana de Renta WEB en 2023. El manual de Hacienda habla de un límite global para los hijos con derecho al mínimo, así que con otros hijos sin este gasto conviene confirmarlo.' }),
  'illes-balears/cursar-estudios-educacion-superior-fuera-habitual': fija(en([[2022], fijo(1760)], [DESDE23, fijo(1800)]), { unidad: 'Hijos que estudiaban fuera', reparto: 'importe', topeCuota: 50 }),
  'la-rioja/gastos-escuelas-infantiles-centros-infantiles-contratado': porHijo(en([TODOS, [etapas('unico', '', solo('guarderia', 'Escuela infantil o persona contratada', 30, 600))]]), { reparto: 'importe' }),
  'la-rioja/hijo-0-3-anos-escuelas-inf': porHijo(en([TODOS, [etapas('unico', '', solo('guarderia', 'Escuela infantil', 20, 600))]]), { reparto: 'importe', nota: 'El año en que cumple 3, cuenta solo lo pagado hasta el mes anterior.' }),
  'la-rioja/hijo-0-3-anos-residentes-municipios': fija(en([TODOS, fijo(100)]), { unidad: 'Meses con derecho, sumando los de cada hijo', maxUnidades: 48, reparto: 'importe' }),
  'murcia/gastos-guarderia': porHijo(en([TODOS, [etapas('unico', '', guarderia(20, 1000))]]), { reparto: 'importe', condiciones: [QUIEN_PAGA] }),
  'murcia/gastos-ensenanza-idiomas': porHijo(en([DESDE24, [etapas('unico', '', solo('idiomas', 'Idiomas extraescolares', 15, 300))]]), { reparto: 'importe', condiciones: [QUIEN_PAGA] }),
  'murcia/gastos-adquisicion-material-escolar-libros-texto': fija(en([TODOS, fijo(120)]), { unidad: 'Hijos escolarizados', reparto: 'importe', resta: { texto: 'Becas y ayudas para libros o material, contando como mucho 120 € por cada hijo' } }),

  // ------------------------------------------------- Donativos autonómicos
  'aragon/donaciones-finalidad-ecologica-investi-desarrollo-tecnico': pago(DONADO, en([TODOS, uno(20)]), { topeCuota: 10 }),
  'aragon/ayudas-caracter-humanitario-pueblo-ucraniano': pago(DONADO, en([HASTA24, uno(20)]), { topeCuota: 10 }),
  'canarias/donaciones-entidades-sin-animo-lucro': escala(en([TODOS, [{ id: 'unico', nombre: '', conceptos: [c('general', 'A entidades en general', 15), c('reiterado', 'A las que ya donabas igual o menos', 17.5)], tramo: { hasta: 150, pct: { general: 20, reiterado: 20 } } }]]), { topeBase: 10, condiciones: ['En «ya donabas» cuenta solo lo dado a una misma entidad en la que donaste los dos años anteriores, sin bajar de un año a otro.'] }),
  'canarias/donaciones-finalidad-ecologica': pago(DONADO, en([TODOS, uno(10, 150)]), { topeCuota: 10, nota: [{ anios: [2025], texto: CADA_UNO }] }),
  'canarias/donaciones-rehabilitacion-conservacion-patrimonio-historico-canarias': pago(DONADO, en([TODOS, uno(20, 150)]), { topeCuota: 10, nota: [{ anios: [2025], texto: CADA_UNO }] }),
  'canarias/donaciones-fines-culturales-deportivos-investigacion-docencia': pago(DONADO, en([TODOS, [pb('general', 'A administraciones, universidades y otras entidades', 15, 50000), pb('empresas', 'A empresas culturales o científicas', 15, 3000)]]), { topeCuota: 5 }),
  'canarias/donaciones-metalico-descend-35-anos-habi': pago('Dinero que donaste a ese hijo o descendiente', en([HASTA23, [pc('general', 'Sin discapacidad del 33 % o más', 1, 240), pc('d33', 'Con discapacidad del 33 % o más', 2, 480), pc('d65', 'Con discapacidad del 65 % o más', 3, 720)]]), { nota: 'La cuenta es por una sola persona.' }),
  'canarias/donaciones-metalico-descendientes-adoptados-adquisicion-habitual': pago('Dinero que donaste a ese hijo o descendiente', en([[2024], [pc('general', 'Sin discapacidad del 33 % o más', 1, 240), pc('d33', 'Con discapacidad del 33 % o más', 2, 480), pc('d65', 'Con discapacidad del 65 % o más', 3, 720)]]), { nota: 'La cuenta es por una sola persona.' }),
  'cantabria/donativos-fundaciones-fondo-cantabria-coopera-disc': escala(en([TODOS, [{ id: 'unico', nombre: '', conceptos: [c('fundaciones', 'A fundaciones y asociaciones de discapacidad', 15), c('coopera', 'Al fondo Cantabria Coopera', 12)] }]]), { topeBase: 10, condiciones: ['El límite del 10 % de la base liquidable se comparte con los donativos de la deducción estatal.'] }),
  'cantabria/inversiones-donaciones-entidades-economia-social': escala(en([TODOS, [{ id: 'unico', nombre: '', conceptos: [c('socio', 'Aportado para ser socio', 20), c('actividades', 'Donado para actividades económicas', 50), c('difusion', 'Donado para difundir la economía social', 25)], max: 3000 }]])),
  'castilla-la-mancha/donaciones-finalidad-investigacion-desarrollo-cientifico': pago(DONADO, en([TODOS, uno(15)]), { topeCuota: 10 }),
  'castilla-la-mancha/cantidades-donadas-cooperacion-internacional-desarrollo': pago(DONADO, en([TODOS, uno(15)]), { topeBase: 10 }),
  'castilla-la-mancha/donaciones-conservacion-restauracion-patrimonio-cultural': pago(DONADO, en([TODOS, uno(15)]), { topeBase: 10, condiciones: ['No vale si por esa donación tienes el crédito fiscal de la ley de mecenazgo cultural de Castilla-La Mancha.'] }),
  'castilla-y-leon/cantidades-donadas-fundaciones-cyl-recuperacion-patrimonio': pago(DONADO, en([TODOS, uno(15)]), { topeBase: 10, condiciones: ['El límite del 10 % de la base liquidable es conjunto con las deducciones por patrimonio y por investigación.'] }),
  'castilla-y-leon/cantidades-donadas-fomento-investigacion-desarrollo-innov_': pago(DONADO, en([TODOS, uno(15)]), { topeBase: 10, condiciones: ['El límite del 10 % de la base liquidable es conjunto con las deducciones por patrimonio y por fundaciones.'] }),
  'cataluna/donaciones-determinadas-entidades-beneficio': pago(DONADO, en([TODOS, uno(15)]), { topeCuota: 5 }),
  'cataluna/donativos-entidades-que-fomentan-investigacion': pago(DONADO, en([[2022], uno(25)], [DESDE23, uno(30)]), { topeCuota: 10 }),
  'cataluna/donativos-entidades-que-fomentan-lengua-occitana': pago(DONADO, en([TODOS, uno(15)]), { topeCuota: 10 }),
  'comunitat-valenciana/donaciones-finalidad-ecologica': TRAMO_CV,
  'comunitat-valenciana/donaciones-bienes-integrantes-patrimonio-cultural-valenciano': TRAMO_CV,
  'comunitat-valenciana/donaciones-destinadas-fomento-lengua-valenciana': TRAMO_CV,
  'comunitat-valenciana/donativos-conservacion-reparacion-restauracion-bienes': TRAMO_CV,
  'comunitat-valenciana/cantidades-destinadas-titulares-conservacion___': TRAMO_CV,
  'comunitat-valenciana/donaciones-contribuir-financiacion-gastos-covid-19': escala(en([TODOS, tramos(150, 20, 25)])),
  'comunitat-valenciana/donaciones-programas-id-cientifico-tecnologico-19': escala(en([TODOS, tramos(150, 20, 25)])),
  'comunitat-valenciana/donaciones-cesiones-uso-comodatos-otros-fines': escala(en(
    [HASTA24, [{ id: 'sin', nombre: 'No aplicas la deducción estatal por ese donativo', conceptos: [c('donado', 'Valor de lo donado o cedido', 25)] }, { ...tramos(150, 20, 25)[0]!, id: 'con', nombre: 'Sí la aplicas' }]],
    [[2025], [{ id: 'sin', nombre: 'No aplicas la deducción estatal por ese donativo', conceptos: [c('donado', 'Valor de lo donado o cedido', 25)] }, { ...tramos(250, 20, 25)[0]!, id: 'con', nombre: 'Sí la aplicas' }]])),
  'extremadura/donaciones-dinero-entidades-culturales-artisticas-deportistas': pago(DONADO, en([[2025], uno(20, 500)])),
  'galicia/donaciones-finalidad-investigacion-desarrollo-cientifico': pago(DONADO, en([TODOS, uno(25)]), { topeCuota: 10 }),
  'illes-balears/donaciones-determinadas-entidades-destinadas-investigacion': pago(DONADO, en([TODOS, uno(25)]), { topeCuota: 15 }),
  'illes-balears/donaciones-entidades-tercer-sector': pago(DONADO, en([TODOS, sobre(25, 165)])),
  'illes-balears/donaciones-paliar-efectos-conflicto-ucrania': pago(DONADO, en([[2022], uno(50, 150)])),
  'illes-balears/donaciones-entidades-objeto-fomento-lengua-catalana': pago(DONADO, en([TODOS, uno(15)]), { topeCuota: 10 }),
  'illes-balears/donaciones-cesiones-comodato-cv-colaboracion-deportivo': pago('Valor de lo donado o cedido ese año', en([TODOS, uno(15, 660)]), { condiciones: [CESION, 'El máximo baja si la cesión duró menos de un año.'] }),
  'illes-balears/donaciones-cesiones-comodato-cv-colaboracion-cultural': pago('Valor de lo donado o cedido ese año', en([TODOS, [pc('general', 'Caso general', 15, 660), pc('propio', 'Proyecto propio de la Administración balear', 25, 1200)]]), { condiciones: [CESION, 'El máximo baja si la cesión duró menos de un año.'] }),
  'la-rioja/donacion-bienes-culturales-x-autores-herederos': pago('Valor de los bienes que donaste', en([TODOS, uno(20, 500)]), { topeCuota: 30, condiciones: [COMPARTE_30] }),
  'la-rioja/donaciones-empresas-culturales': pago(DONADO, en([TODOS, uno(20, 500)]), { topeCuota: 30, condiciones: [COMPARTE_30] }),
  'la-rioja/donaciones-invest-conserv-restaur-adq-rioja': pago(DONADO, en([TODOS, uno(15, 500)]), { topeCuota: 30, condiciones: [COMPARTE_30, 'Los 500 € son para esta y para la de fomento del mecenazgo juntas.'] }),
  'la-rioja/donaciones-promocion-estimulo-activs-fomento-mecenazgo': pago(DONADO, en([TODOS, uno(15, 500)]), { topeCuota: 30, condiciones: [COMPARTE_30, 'Los 500 € son para esta y para la de donaciones al patrimonio histórico juntas.'] }),
  'murcia/donaciones-bienes-inscritos-inventario-patrimonio-cultural': pago('Valor del bien que donaste', en([DESDE23, uno(15)]), { condiciones: [CREDITO_MURCIA] }),
  'murcia/donativos-proteccion-patrimonio-cultural-activ-deportivas': pago('Lo que donaste, sin contar lo que ya va en la deducción estatal', en([[2022], uno(50)])),
  'murcia/donativos-proteccion-patrimonio-cultural-activ-sociales': pago('Lo que donaste, sin contar lo que ya va en la deducción estatal', en([DESDE23, uno(50)]), { condiciones: [CREDITO_MURCIA] }),
  'murcia/donativos-investigacion-biosanitaria': pago('Lo que donaste, sin contar lo que ya va en la deducción estatal', en([TODOS, uno(50)]), { condiciones: [CREDITO_MURCIA] }),

  // ------------------------------- Mayores, discapacidad, acogida y adopción
  'andalucia/adopcion-hijos-ambito-internacional': fija(en([TODOS, fijo(600)]), { unidad: 'Hijos adoptados ese año', reparto: 'importe' }),
  'andalucia/asistencia-personas-discapacidad': fija(en([TODOS, fijo(100)]), { unidad: 'Personas con discapacidad', reparto: 'importe', suma: { texto: 'Cuotas a la Seguridad Social por la empleada que ayuda a esas personas', pct: 20, max: 500, nota: 'Si pagabas las cuotas de una empleada para cuidarlas, puede haber hasta 500 € más.', anios: TODOS } }),
  'andalucia/contribuyentes-discapacidad': fija(en([TODOS, fijo(150)]), { condiciones: [{ anios: [2025], texto: 'En conjunta, por un hijo con discapacidad solo vale la de asistencia a personas con discapacidad.' }, { anios: HASTA24, texto: 'Por un hijo solo cuenta en conjunta. Andalucía cambió después de criterio y Hacienda podría discutirla.' }], unidad: 'Personas con discapacidad en tu declaración (en individual, solo tú)', maxUnidades: 5 }),
  'andalucia/contribuyentes-conyuges-parejas-hecho-discapacidad': fija(en([TODOS, fijo(100)]), { condiciones: ['No vale si tu pareja aplicó la suya para contribuyentes con discapacidad.'] }),
  'andalucia/familias-enfermedad-celiaca-diagnosticada': fija(en([[2025], fijo(100)]), { unidad: 'Personas con celiaquía', reparto: 'importe' }),
  'andalucia/padre-madre-familia-monoparental-ascendientes-anos': fija(en([TODOS, fijo(100)]), { unidad: 'Tú, más cada ascendiente mayor de 75 años', condiciones: ['Si otra persona también tiene derecho por el mismo ascendiente, esa parte se reparte.'] }),
  'aragon/acogimiento-personas-familias-ucranianas-desplazadas-conflicto': fija(en([HASTA24, [{ id: 'unico', nombre: '', importe: 300, max: 1000 }]]), { unidad: ACOGIDOS, reparto: 'importe' }),
  'aragon/adopcion-internacional-ninos': fija(en([[2022], [fx('general', '', 600)]], [DESDE23, [fx('general', 'Régimen general', 600), fx('rural', 'Fiscalidad diferenciada', 720)]]), { unidad: 'Hijos adoptados ese año', reparto: 'importe' }),
  'aragon/cuidado-personas-dependientes': fija(en([[2022], [fx('general', '', 150)]], [DESDE23, [fx('general', 'Régimen general', 150), fx('rural', 'Fiscalidad diferenciada', 300)]]), { reparto: 'importe' }),
  'aragon/mayores-70-anos': fija(en([TODOS, fijo(75)]), { ...POR_PERSONA }),
  'aragon/nacimiento-adopcion-atencion-grado-discapacidad-alguno': fija(en([[2022], [fx('general', '', 200)]], [DESDE23, [fx('general', 'Régimen general', 200), fx('rural', 'Fiscalidad diferenciada', 240)]]), { unidad: NACIDOS, reparto: 'importe' }),
  'aragon/nacimiento-adopcion-primer-segundo-hijo-10_000': fija(en([TODOS, [fx('h1', 'Primer hijo', 100), fx('h2', 'Segundo hijo', 150), fx('b1', 'Primer hijo, ingresos bajos', 200), fx('b2', 'Segundo hijo, ingresos bajos', 300)]]), { reparto: 'importe', nota: UN_HIJO }),
  'aragon/residencia-determinados-municipios': fija(en([DESDE23, fijo(600)]), { ...POR_PERSONA }),
  'asturias/acogimiento-no-remunerado-mayores-65-anos': fija(en([TODOS, fijo(500)]), { unidad: ACOGIDOS, reparto: 'importe' }),
  'asturias/acogimiento-familiar-menores': fija(en([TODOS, [fx('entero', '183 días o más ese año', 500), fx('medio', 'Más de 90 días y menos de 183', 250)]]), { unidad: 'Menores en ese caso', reparto: 'importe' }),
  'asturias/adopcion-internacional-menores': fija(en([TODOS, fijo(1500)]), { unidad: 'Hijos adoptados ese año', reparto: 'importe' }),
  'asturias/contribuyentes-que-se-establezcan-autonomos-riesgo': fija(en([HASTA24, fijo(1000)]), { ...POR_PERSONA }),
  'asturias/contribuyentes-que-se-establezcan-autonomos-despoblamiento': fija(en([[2025], fijo(1000)]), { ...POR_PERSONA }),
  'asturias/cuidado-descendientes-adoptados-hasta-25-edad': fija(en([[2022], fijo(300)], [[2023], [fx('h1', 'Primer descendiente', 300), fx('h2', 'Segundo o siguientes', 600)]], [[2024], [fx('h1', 'Primer descendiente', 500), fx('h2', 'Segundo o siguientes', 600)]], [[2025], fijo(600)]), { unidad: 'Descendientes en ese caso', reparto: 'importe', condiciones: ['El año en que cumple 26 solo cuentan los meses anteriores.', { anios: [2023, 2024], texto: 'El primero y los siguientes tienen cantidades distintas: aquí solo se cuenta un caso.' }] }),
  'asturias/descendientes-caso-fallecimiento-progenitor-consecuencia-laborales': fija(en([DESDE24, fijo(1000)]), { unidad: 'Descendientes con derecho' }),
  'asturias/gastos-derivados-enfermedad-celiaca-diagnosticada': fija(en([[2025], fijo(100)]), { unidad: 'Personas con celiaquía', reparto: 'importe' }),
  'canarias/acogimiento-menores': fija(en([HASTA23, fijo(300)], [DESDE24, fijo(330)]), { unidad: 'Menores acogidos', reparto: 'importe', condiciones: ['Si no viviste con el menor todo el año, cuenta por días.'] }),
  'canarias/contribuyentes-discapacidad-mayores-65-anos': fija(en([HASTA23, [fx('d', 'Discapacidad del 33 % o más', 360), fx('m', 'Mayor de 65 años', 144), fx('dm', 'Las dos cosas', 504)]], [DESDE24, [fx('d', 'Discapacidad del 33 % o más', 400), fx('m', 'Mayor de 65 años', 160), fx('dm', 'Las dos cosas', 560)]]), { ...POR_PERSONA }),
  'canarias/contribuyentes-desempleados': fija(en([TODOS, fijo(120)]), { ...POR_PERSONA }),
  'canarias/familiares-dependientes-discapacidad': fija(en([TODOS, fijo(600)]), { unidad: 'Familiares con discapacidad del 65 % o más', reparto: 'importe', suma: { texto: 'Cuotas a la Seguridad Social por la empleada que las cuida, menos las ayudas (la mitad si estáis casados en gananciales)', pct: 20, max: 500, nota: 'Si pagabas las cuotas de una empleada para cuidarlas, puede haber hasta 500 € más.', anios: DESDE24 } }),
  'cantabria/acogimiento-familiar-menores': fija(en([[2022], [{ id: 'unico', nombre: '', importe: 360, max: 1800 }]], [DESDE23, [{ id: 'unico', nombre: '', importe: 240, max: 1200 }]]), { unidad: 'Menores acogidos a la vez', reparto: 'importe' }),
  'cantabria/cuidado-familiares': fija(en([[2022], fijo(150)], [DESDE23, fijo(100)]), { unidad: 'Familiares que cuentan', extra: { texto: 'De ellos, menores de 3 años o mayores de 70 con discapacidad del 65 % o más', importe: { 2022: 150, 2023: 100, 2024: 100, 2025: 100 }, nota: 'Un menor de 3 años o un mayor de 70 con discapacidad del 65 % o más cuenta dos veces.', anios: TODOS, unidad: ['familiar con discapacidad', 'familiares con discapacidad'] }, condiciones: [MISMA_PERSONA, 'Si otra persona también tiene derecho por el mismo familiar, se reparte.'] }),
  'castilla-la-mancha/acogimiento-familiar-no-remunerado-menores': fija(en([TODOS, [fx('m1', 'Primer menor', 500), fx('m2', 'Segundo menor o posterior', 600)]]), { reparto: 'importe', nota: 'La cuenta es por un solo menor.' }),
  'castilla-la-mancha/acogimiento-no-remunerado-mayores-65-discapacidad': fija(en([TODOS, fijo(600)]), { unidad: ACOGIDOS, reparto: 'importe' }),
  'castilla-la-mancha/contribuyentes-mayores-75-anos': fija(en([TODOS, fijo(150)]), { ...POR_PERSONA }),
  'castilla-la-mancha/cuidado-ascendientes-mayores-75-anos': fija(en([TODOS, fijo(150)]), { unidad: 'Ascendientes mayores de 75 años', reparto: 'importe', nota: REPARTO_CLM }),
  'castilla-la-mancha/discapacidad-ascendientes-descendientes': fija(en([TODOS, fijo(300)]), { unidad: 'Familiares con discapacidad del 65 % o más', reparto: 'importe', nota: REPARTO_CLM }),
  'castilla-la-mancha/discapacidad-contribuyente': fija(en([TODOS, fijo(300)]), { condiciones: [MISMA_PERSONA], ...POR_PERSONA }),
  'castilla-y-leon/contribuyentes-afectados-discapacidad': fija(en([TODOS, [fx('m33', '65 años o más, discapacidad del 33 % o más', 300), fx('m65', '65 años o más, discapacidad del 65 % o más', 656), fx('j65', 'Menos de 65 años, discapacidad del 65 % o más', 300)]]), { ...POR_PERSONA }),
  'cataluna/contribuyentes-que-hayan-quedado-viudos': fija(en([TODOS, [fx('general', 'Sin descendientes a cargo', 150), fx('hijos', 'Con descendientes a cargo', 300)]])),
  'comunitat-valenciana/ascendientes-mayores-75-anos-mayores-discapacidad': fija(en([TODOS, fijo(197)]), { unidad: 'Ascendientes que cumplen las condiciones', reparto: 'importe', condiciones: [RENTA_CV] }),
  'comunitat-valenciana/contribuyentes-discapacidad-grado-igual-superior': fija(en([TODOS, fijo(197)]), { condiciones: [RENTA_CV], ...POR_PERSONA }),
  'comunitat-valenciana/nacimiento-adopcion-hijos-discapacidad': fija(en([HASTA24, [fx('uno', 'Es el único hijo con discapacidad', 246), fx('mas', 'Tiene un hermano con discapacidad', 303)]]), { reparto: 'importe', condiciones: [RENTA_CV], nota: 'La cuenta es por un solo hijo. No se suma, por el mismo hijo, a la cantidad por hijos de vivir en un municipio en riesgo de despoblación.' }),
  'comunitat-valenciana/nacimiento-adopcion-acogimiento-delegacion-guarda-discapacidad': fija(en([[2025], [fx('uno', 'Es el único con discapacidad', 246), fx('mas', 'Convive con otra persona que también da derecho', 303)]]), { reparto: 'importe', condiciones: [RENTA_CV, DESPOBLACION_CV], nota: 'La cuenta es por un solo hijo.' }),
  'comunitat-valenciana/cantidades-satisfechas-tratamientos-fertilidad': fija(en([TODOS, fijo(100)]), { condiciones: [RENTA_CV] }),
  'comunitat-valenciana/residir-habitualmente-municipio-riesgo-despoblamiento': fija(en([TODOS, [fx('sin', 'Sin hijos que cuenten', 330), fx('h1', 'Un hijo, solo a tu cargo o en declaración conjunta', 462), fx('h2', 'Dos hijos, solo a tu cargo o en conjunta', 528), fx('h3', 'Tres o más, solo a tu cargo o en conjunta', 594), no('con', 'Con hijos que también cuentan en la declaración de otra persona')]]), { condiciones: ['No cuentes los hijos por los que tengas derecho a las deducciones por nacimiento, adopción, acogimiento, parto múltiple o discapacidad.'] }),
  'extremadura/acogimiento-menores': fija(en([TODOS, [fx('entero', '183 días o más ese año', 250), fx('medio', 'Más de 90 días y menos de 183', 125)]]), { unidad: 'Menores en ese caso', reparto: 'importe' }),
  'extremadura/cuidado-familiares-discapacidad': fija(en([TODOS, [fx('general', 'Caso general', 150), fx('espera', 'Con ayuda a la dependencia reconocida y sin cobrar', 220)]]), { unidad: 'Familiares en ese caso', reparto: 'importe' }),
  'extremadura/destinada-enfermos-esclerosis-lateral-amiotrofica-familiares': fija(en([[2025], [{ ...fx('enfermo', 'Eres la persona enferma', 2000), sinReparto: true }, fx('familiar', 'Eres su familiar', 2000), { ...fx('ambos', 'Tienes ELA y además un familiar tuyo también, y nadie más tiene derecho por esa persona', 4000), sinReparto: true }]]), { reparto: 'importe', nota: 'Si tienes ELA y compartes con otra persona el derecho por un familiar, se suman 2.000 € y tu parte de los otros 2.000 €.' }),
  'extremadura/trabajo-dependiente': fija(en([TODOS, fijo(75)]), { ...POR_PERSONA }),
  'extremadura/contribuyentes-viudos': fija(en([TODOS, [fx('general', 'Sin descendientes a cargo', 100), fx('hijos', 'Con descendientes a cargo', 200)]])),
  'galicia/acogimiento-menores': fija(en([HASTA23, [fx('entero', '183 días o más ese año', 300), fx('medio', 'Más de 90 días y menos de 183', 150)]], [DESDE24, [fx('entero', '', 300)]]), { unidad: 'Menores en ese caso', reparto: 'importe' }),
  'galicia/familias-dos-hijos-hijas': fija(en([DESDE23, [fx('general', 'Caso general', 250), fx('discapacidad', 'Tú o un hijo, con discapacidad del 65 % o más', 500)]]), { reparto: 'importe' }),
  'illes-balears/acogida-personas-desplazadas-conflicto-ucrania': fija(en([[2022], [{ id: 'unico', nombre: '', importe: 150, max: 600 }]]), { unidad: ACOGIDOS, reparto: 'importe' }),
  'illes-balears/declarantes-discapacidad-descendientes-condicion': fija(en([TODOS, [fx('f33', 'Física o sensorial, del 33 % al 64 %', 88), fx('f65', 'Física o sensorial, del 65 % o más', 165), fx('p33', 'Psíquica, del 33 % o más', 165)]]), { unidad: 'Personas en ese caso' }),
  'la-rioja/menor-regimen-acogimiento-familiar-urgencia': fija(en([TODOS, [fx('entero', '183 días o más ese año', 300), fx('medio', 'Más de 90 días y menos de 183', 150)]]), { unidad: 'Menores en ese caso', reparto: 'importe', nota: 'Varios acogimientos cortos se suman y dan una sola deducción.' }),
  'la-rioja/enfermedad-celiaca-diagnosticada': fija(en([[2025], fijo(250)]), { unidad: 'Personas con celiaquía', reparto: 'importe' }),
  'murcia/acogimiento-no-remunerado-mayores-65-discapac': fija(en([TODOS, fijo(600)]), { unidad: ACOGIDOS, reparto: 'importe' }),
  'murcia/contribuyentes-discapacidad': fija(en([[2022], fijo(100)], [[2023, 2024], fijo(120)], [[2025], fijo(150)]), { ...POR_PERSONA }),
  'murcia/mujeres-trabajadoras-nueva': fija(en([[2022], [...orden(300, 350, 400), fx('dependiente', 'Persona dependiente a tu cargo', 400)]]), { meses: 'Meses que trabajaste ese año', nota: 'La cuenta es por una sola persona. La ficha cuenta por días y aquí va por meses.' }),
  'murcia/mujeres-trabajadoras': fija(en([DESDE23, [...orden(300, 350, 400), fx('dependiente', 'Persona dependiente a tu cargo', 400)]]), { meses: 'Meses que trabajaste ese año', nota: 'La cuenta es por una sola persona. La ficha cuenta por días y aquí va por meses.' }),

  // ------------------------------------------------------- Salud y deporte
  'andalucia/fomentar-ejercicio-fisico-practica-deportiva': pago(DEPORTE, en([[2025], uno(15, 100)]), { nota: CADA_UNO }),
  'canarias/gasto-enfermedad': pago('Gastos de salud que cuentan, menos las ayudas', en(
    [HASTA23, [pc('i', 'Declaración individual', 12, 600), pc('id', 'Individual, con discapacidad del 65 % o más', 12, 700), pc('c', 'Declaración conjunta', 12, 840)]],
    [[2024], [pc('i', 'Individual, renta de hasta 45.500 €', 12, 500), pc('id', 'Lo mismo, mayor de 65 años o discapacidad del 65 %', 12, 600), pc('c', 'Conjunta, renta de hasta 60.500 €', 12, 700), pc('alta', 'Renta más alta', 12, 150)]],
    [[2025], [pc('i', 'Individual, renta de hasta 46.455 €', 12, 500), pc('id', 'Lo mismo, mayor de 65 años o discapacidad del 65 %', 12, 600), pc('c', 'Conjunta, renta de hasta 61.770 €', 12, 700), pc('alta', 'Renta más alta', 12, 150)]]), { condiciones: [{ anios: DESDE24, caso: 'alta', texto: CADA_UNO }] }),
  'canarias/gastos-enfermedad-residentes-isla-palma': pago('Gastos de salud que cuentan', en([[2022], [pc('i', 'Declaración individual', 35, 500), pc('id', 'Individual, con discapacidad del 65 % o más', 35, 600), pc('c', 'Declaración conjunta', 35, 700)]])),
  'cantabria/gastos-enfermedad': pago('Gastos de salud que cuentan', en([TODOS, [pc('i', 'Declaración individual', 10, 500), pc('c', 'Declaración conjunta', 10, 700), no('d', 'Con discapacidad del 65 % o más')]])),
  'castilla-la-mancha/gastos-derivados-controles-veterinarios-vacunacion': pago(VETERINARIO, en([[2025], uno(30, 100)])),
  'comunitat-valenciana/cantidades-satisfechas-gastos-asociados-practica-saludables': pago(DEPORTE, en([DESDE23, CV_DEPORTE]), { condiciones: RENTA_CV_SALUD, reparto: 'importe' }),
  'comunitat-valenciana/cantidades-satisfechas-gastos-vinculados-fomento-musicales': pago('Gastos de formación musical que pagaste ese año, menos las ayudas', en([[2025], uno(100, 150)]), { reparto: 'gasto', condiciones: RENTA_CV_SALUD }),
  'comunitat-valenciana/cantidades-satisfechas-determinados-gastos-salud': pago('Lo que pagaste ese año por ese gasto', en([[2023, 2024], saludCV('Cristales graduados, sin la montura, o lentillas')], [[2025], saludCV('Gafas graduadas o lentillas')]), { reparto: 'importe', condiciones: RENTA_CV_SALUD, nota: 'Se puede sumar un gasto de cada tipo. Aquí solo se cuenta uno.' }),
  'illes-balears/gastos-derivados-esclerosis-lateral-amiotrofica': pago('Gastos por la ELA que pagaste ese año', en([DESDE24, uno(100, 3500)]), { reparto: 'limite' }),
  'illes-balears/gastos-relativos-ascendentes-mayores-65-anos': pago('Lo que pagaste ese año por esos cuidados', en([[2024], [no('unico', '')]])),
  'illes-balears/determinados-gastos-relativos-personas-mayores-discapacidad': pago('Lo que pagaste ese año por esos cuidados', en([DESDE24, uno(40, 660)]), { nota: 'La cuenta es por una sola persona atendida.', condiciones: ['Si es un descendiente y declaráis por separado, el máximo se reparte.'] }),
  'la-rioja/fomentar-ejercicio-fisico-practica-deportiva': pago(DEPORTE, en([DESDE23, [pc('general', 'Caso general', 30, 300), pc('mayor', 'Más de 65 años, o discapacidad del 33 % o más', 100, 300)]]), { reparto: 'importe' }),
  'la-rioja/contratacion-cuidado-familiares-afectados-covid-19': pago('Lo que pagaste ese año por el cuidado', en([[2022], uno(15, 300)])),
  'murcia/gastos-asociados-practica-deporte-actividades-saludables': pago(DEPORTE, en([[2025], [pc('general', 'Caso general', 30, 150), pc('mayor', 'Más de 65 años', 100, 150)]])),

  // ------------------------------------------- Trabajo, vida diaria y vivienda
  'andalucia/gastos-defensa-juridica-relacion-laboral': pago('Lo que pagaste por el abogado', en([TODOS, uno(100, 200)])),
  'asturias/gastos-transporte-publico-residentes-zonas-riesgo': pago('Abonos de transporte que pagaste para ti', en([HASTA24, uno(100, 100)]), { nota: 'Por los abonos de tus hijos hay otra cantidad, que aquí no se suma.' }),
  'asturias/gastos-transporte-publico-residentes-concejos-despoblamiento': pago('Abonos de transporte que pagaste para ti', en([[2025], uno(100, 100)]), { nota: 'Por los abonos de tus hijos hay otra cantidad, que aquí no se suma.' }),
  'asturias/certificacion-gestion-forestal-sostenible': pago('Lo que invertiste en la certificación', en([TODOS, uno(30, 1000)]), { reparto: 'importe', nota: CADA_UNO }),
  'asturias/adquisicion-vehiculos-electricos': pago('Lo que pagaste por el vehículo, menos las ayudas', en([TODOS, sobre(15, 50000)]), { reparto: 'limite' }),
  'asturias/emancipacion-jovenes-hasta-35-anos-edad': pago('Gastos de la emancipación que cuentan', en([TODOS, uno(100, 1000)]), { nota: CADA_UNO }),
  'asturias/gastos-formacion-trabajos-id-cientificas-tecnicas': pago('Gastos de formación que pagaste ese año', en([TODOS, uno(100, 2000)])),
  'asturias/gastos-derivados-arrendamiento-viviendas': pago('Gastos del alquiler que cuentan, pagados ese año', en([DESDE24, uno(100, 500)]), { nota: CADA_UNO }),
  'asturias/gastos-vitales-que-incurran-contribuyentes-anos': pago('Gastos admisibles anteriores a tu 36.º cumpleaños', en([DESDE24, [pc('a25', 'Hasta 25 años', 100, 2000), pc('a30', 'De 26 a 30 años', 100, 1500), pc('a35', 'De 31 a 35 años', 100, 1000)]]), { condiciones: ['Comprueba la edad al hacer cada gasto. Si cambiaste de tramo, la AEAT indica que se aplica el límite más alto. Si tenías 30 años, confirma el tramo con tu asesor.'] }),
  'asturias/contbuytes-trasladen-domlio-fiscal-motivos-cientifico': pago('Gastos del traslado que cuentan', en([[2022], [pc('especial', '', 15, 2000)]], [[2023], [pc('general', 'Caso general', 15, 1000), pc('especial', 'Trabajo especialmente cualificado de investigación', 15, 2000)]]), { nota: CADA_UNO }),
  'asturias/contbuytes-trasladen-domlio-fiscal-motivos-laborales': pago('Gastos del traslado que cuentan', en([DESDE24, [pc('general', 'Caso general', 15, 1000), pc('especial', 'Trabajo especialmente cualificado de investigación', 15, 2000)]]), { nota: CADA_UNO }),
  'canarias/alza-precios': fija(en([HASTA23, [fx('r1', 'Renta de menos de 20.000 € (30.000 € en conjunta)', 225), fx('r2', 'De menos de 25.000 € (35.000 € en conjunta)', 175), fx('r3', 'De menos de 30.000 € (40.000 € en conjunta)', 125)]]), { condiciones: [{ anios: [2023], texto: 'En 2023 no puede pasar de lo que gastaste en la compra.' }] }),
  'canarias/gastos-derivados-adecuacion-inmueble-destino-arrendamiento': pago('Gastos que cuentan de ese inmueble, menos las ayudas', en([DESDE24, uno(10, 150)]), { condiciones: [INMUEBLE], nota: 'La cuenta es por un solo inmueble.' }),
  'canarias/puesta-viviendas-mercado-arrendamiento-viviendas-habituales': fija(en([DESDE24, fijo(1000)]), { unidad: 'Viviendas que pusiste en alquiler', maxUnidades: 5, condiciones: [INMUEBLE] }),
  'canarias/trasladar-residencia-habitual-otra-isla-ae': fija(en([TODOS, fijo(300)]), { condiciones: [TRABAJO_CUOTA], ...POR_PERSONA }),
  'cantabria/arrendamiento-viviendas-vacias': fija(en([[2025], fijo(500)]), { unidad: 'Viviendas que pusiste en alquiler', condiciones: [INMUEBLE] }),
  'cantabria/mitigar-impacto-inflacion': fija(en([[2022], [fx('i', 'Declaración individual', 100), fx('c', 'Declaración conjunta', 200)]])),
  'cantabria/compensar-gastos-desplazamiento-permanencia-nuevos-residentes': pago('Gastos del traslado que cuentan', en([[2025], [pc('general', 'Caso general', 10, 1000), pc('trabajo', 'Por trabajo', 25, 1500)]]), { arrastre: { 2025: 'Lo que no quepa en tu cuota solo se puede aplicar en los cuatro años siguientes.' }, nota: CADA_UNO }),
  'cantabria/trasladar-residencia-zona-riesgo-motivos-laborales': fija(en([HASTA24, fijo(500)]), { condiciones: [TRABAJO_CUOTA], ...POR_PERSONA }),
  'cantabria/gastos-traslado-residencia-municipio-afectado-despoblamiento': fija(en([[2025], fijo(500)]), { condiciones: [TRABAJO_CUOTA], ...POR_PERSONA }),
  'cantabria/residencia-habitual-municipio-afectado-riesgo-despoblamiento': deCuota('integra', en([[2025], uno(20, 500)]), { nota: CADA_UNO }),
  'castilla-la-mancha/ahorro-inversion-adquisicion-vivienda-habitual': pago('Lo que ingresaste ese año en la cuenta', en([[2025], uno(15, 750)])),
  'castilla-la-mancha/compensar-efectos-inflacion': pago('Lo que gastaste ese año en la cesta de la compra', en([[2022], [pc('r1', 'Base imponible de menos de 12.500 €', 100, 200), pc('r2', 'De menos de 21.000 €', 100, 150), pc('r3', 'De menos de 30.000 €', 100, 100)]]), { nota: 'Con hijos a cargo el máximo es mayor. Aquí no se suma.' }),
  'castilla-la-mancha/gastos-intereses-financiacion-ajena': pago(INTERESES, en([TODOS, [pc('baja', 'Base imponible de hasta 12.500 € (25.000 € en conjunta)', 100, 150), pc('media', 'De hasta 27.000 € (36.000 € en conjunta)', 100, 100)]]), { nota: CADA_UNO }),
  'castilla-la-mancha/traslado-vivienda-habitual': fija(en([TODOS, fijo(500)]), { condiciones: [TRABAJO_CUOTA], ...POR_PERSONA }),
  'castilla-la-mancha/residencia-habitual-zonas-rurales': deCuota('integra', en([TODOS, CLM_RURAL]), { condiciones: ['En conjunta, si solo uno vivía allí, cuenta solo su parte.'] }),
  'castilla-y-leon/fomento-movilidad-sostenible': pago('Lo que pagaste por el vehículo, menos las ayudas', en([TODOS, uno(15, 4000)]), { condiciones: [{ anios: [2024], texto: 'Si tienes derecho a la deducción estatal por vehículos eléctricos, su importe se resta de los 4.000 € de máximo. No se resta si se matriculó antes del 15 de mayo de 2024.' }, { anios: [2025], texto: 'Si tienes derecho a la deducción estatal por vehículos eléctricos, su importe se resta de los 4.000 € de máximo.' }], nota: 'La cuenta es por un solo vehículo.' }),
  'cataluna/pago-intereses-prestamos': pago('Intereses del préstamo que pagaste ese año', en([TODOS, uno(100)])),
  'cataluna/rehabilitacion-vivienda-habitual': pago('Lo que pagaste ese año por la rehabilitación', en([TODOS, sobre(1.5, 9040)])),
  'comunitat-valenciana/cantidades-destinadas-abonos-culturales': pago('Lo que pagaste por el abono cultural', en([TODOS, sobre(21, 165)]), { condiciones: [RENTA_CV_ABONOS] }),
  'comunitat-valenciana/obtencion-rentas-derivadas-arrendamientos-vivienda': pago('Lo que cobraste de alquiler ese año', en([TODOS, sobre(5, 3300)])),
  'comunitat-valenciana/contratar-manera-indefinida-personas-afiliadas': pago(CUOTAS, en([TODOS, [pc('m1', 'Para cuidar a un menor de 5 años', 50, 660), pc('m2', 'A dos o más, o en familia monoparental', 50, 1100), pc('a1', 'A un ascendiente', 50, 330), pc('a2', 'A dos o más ascendientes', 50, 550),
    // Los máximos se suman: ejemplo del manual, 1.100 + 330.
    pc('m1a1', 'A un menor de 5 años y a un ascendiente', 50, 990), pc('m1a2', 'A un menor de 5 años y a dos o más ascendientes', 50, 1210),
    pc('m2a1', 'A dos o más menores, o en familia monoparental, y a un ascendiente', 50, 1430), pc('m2a2', 'A dos o más menores, o en familia monoparental, y a dos o más ascendientes', 50, 1650)]]), { reparto: 'limite', condiciones: [RENTA_CV] }),
  'comunitat-valenciana/incremento-costes-financiacion-ajena': pago('Intereses de la hipoteca que pagaste de más respecto al año anterior', en([TODOS, uno(50, 100)]), { condiciones: [RENTA_CV, 'Si firmaste la hipoteca el año anterior, los intereses se comparan en proporción a los días y saldrá menos.'] }),
  'comunitat-valenciana/destinar-cantidades-paliar-danos-materiales-habitual': pago('Lo que pagaste por la reparación, menos ayudas y seguro', en([DESDE24, uno(100, 2000)]), { reparto: 'limite', arrastre: { 2024: CUATRO, 2025: CUATRO }, condiciones: [RENTA_CV_DANA] }),
  'comunitat-valenciana/contribuyentes-dos-descendientes': deCuota('liquida', en([TODOS, uno(10)]), { condiciones: ['Si además recuperas otras deducciones, esta baja: se calcula sobre lo que queda de cuota.'] }),
  'extremadura/arrendadores-viviendas-vacias': pago('Rendimiento neto reducido de ese alquiler', en([[2024], [no('unico', '')]], [[2025], uno(100, 1200)])),
  'extremadura/intereses-financiacion-ajena': pago(INTERESES, en([TODOS, sobre(25, 1000)])),
  'extremadura/residir-habitualmente-municipios-menos-3000-habitantes': deCuota('integra', en([TODOS, uno(15)]), { condiciones: ['En conjunta, si solo uno vivía allí, cuenta solo su parte.'] }),
  'extremadura/contribuyentes-que-trasladen-residencia-habitual-extremadura': deCuota('integra', en([[2025], [pc('general', '36 años o más', 50), pc('joven', 'Menos de 36 años', 75)]])),
  'galicia/arrendamiento-viviendas-vacias': fija(en([[2025], fijo(500)]), { unidad: 'Viviendas que pusiste en alquiler', maxUnidades: 3, condiciones: [INMUEBLE], arrastre: { 2025: 'Lo que no quepa en tu cuota se puede aplicar en los cuatro años siguientes, si la vivienda sigue alquilada.' } }),
  'illes-balears/fomento-autoocupacion': fija(en([DESDE24, fijo(1000)]), { ...POR_PERSONA }),
  'illes-balears/arrendamiento-bienes-inmuebles-otros-gastos': pago('Gastos del alquiler que cuentan, pagados ese año', en([DESDE24, [pc('general', 'Caso general', 50, 1500), pc('publico', 'Alquilas a la Administración balear', 50, 1800)]]), { condiciones: [UNA_VEZ] }),
  'illes-balears/determinadas-inversiones-mejora-sostenibilidad-vivienda-habitual': pago('Lo que pagaste ese año, según tu parte de la vivienda', en([TODOS, sobre(50, 10000)])),
  'illes-balears/ocupacion-plazas-declaradas-dificil-cobertura-balears': pago('Gastos que cuentan, pagados ese año', en([DESDE24, [pc('baja', 'Renta de hasta 33.000 € (52.800 € en conjunta)', 40, 2000), pc('alta', 'Renta más alta', 40, 1000), pc('mallorcabaja', 'Policía o Guardia Civil en Mallorca, renta de hasta 33.000 € (52.800 € en conjunta)', 40, 1400), pc('mallorcaalta', 'Policía o Guardia Civil en Mallorca, renta más alta', 40, 700),
    pc('formenterabaja', 'Policía o Guardia Civil en Formentera, renta de hasta 33.000 € (52.800 € en conjunta)', 40, 2600), pc('formenteraalta', 'Policía o Guardia Civil en Formentera, renta más alta', 40, 1300)]]), { nota: 'Si eres policía o guardia civil en Menorca o Ibiza, usa las dos primeras opciones. Si estuviste destinado en varias islas, el máximo se reparte por días.' }),
  'illes-balears/compensar-incremento-coste-prestamos-tipo-variable': pago('Intereses que pagaste de más que en 2021', en([[2022], uno(100, 250)], [[2023, 2024], uno(100, 400)]), { nota: CADA_UNO, condiciones: ['No vale si aplicaste la deducción estatal por la compra de tu vivienda antes de 2013.'] }),
  'illes-balears/compensar-gastos-derivados-vivienda-ocupada-ilegalmente': pago('Gastos de la vivienda por el tiempo que estuvo ocupada', en([[2025], uno(40, 500)])),
  'la-rioja/acceso-internet-jovenes-emancipados': pago('Lo que pagaste ese año por internet', en([TODOS, [pc('general', 'Caso general', 30), pc('especial', 'Familia monoparental o pequeño municipio', 40)]]), { reparto: 'importe', condiciones: [UNA_VEZ] }),
  'la-rioja/suministro-luz-gas-uso-domestico-emancipados': pago('Lo que pagaste ese año de luz y gas', en([TODOS, [pc('general', 'Caso general', 15), pc('rural', 'Pequeño municipio de La Rioja', 20), pc('mono', 'Familia monoparental', 25)]]), { reparto: 'importe', condiciones: [UNA_VEZ] }),
  'la-rioja/adquisicion-bicicletas-pedaleo-no-asistido': pago('Lo que pagaste por la bicicleta', en([TODOS, uno(15, 50)]), { reparto: 'importe', nota: 'La cuenta es por una sola bicicleta. Se admiten dos por familia.' }),
  'la-rioja/adquisicion-vehiculos-electricos-nuevos': pago('Lo que pagaste por el vehículo', en([TODOS, [pc('vehiculo', 'Vehículo', 15, 300), pc('bici', 'Bicicleta eléctrica', 15, 225)]])),
  'la-rioja/cuotas-satisfechas-organizaciones-profesionales-agrarias': pago('Cuotas que pagaste ese año', en([[2025], uno(100, 100)]), { nota: CADA_UNO }),
  'la-rioja/fomentar-fijacion-poblacion-ocupada-medio-rural': fija(en([[2025], fijo(1000)]), { arrastre: { 2025: 'Lo que no quepa en tu cuota se puede aplicar en los tres años siguientes.' }, ...POR_PERSONA }),
  'la-rioja/paliar-subida-intereses-prestamos-destinados-habitual': pago(INTERESES, en([DESDE23, sobre(15, 5000)]), { reparto: 'limite', condiciones: ['No vale si aplicaste la deducción por vivienda habitual, la estatal o la de jóvenes de La Rioja.'] }),
  'la-rioja/cantidades-invest-conserv-restaur-rehab-historico': pago('Lo que destinaste ese año', en([TODOS, uno(15, 500)])),
  'murcia/inversiones-dispositivos-domesticos-ahorro-agua': pago('Lo que pagaste ese año por los dispositivos', en([TODOS, uno(20, 60)])),
  'murcia/gastos-instalacion-infraestructuras-recarga-vehiculos-electricos': pago('Lo que pagaste por instalarlo', en([[2025], uno(100, 4000)]), { condiciones: ['Se restan las ayudas, salvo las del programa de incentivos 2 del Real Decreto 266/2021.', 'Si lo pagasteis entre varios, a ti te toca según lo que pagaste, o la mitad en gananciales.'], arrastre: { 2025: 'Lo que no quepa en tu cuota se puede aplicar en los tres años siguientes.' } }),
  'murcia/inversion-instalaciones-recursos-energeticos-renovables': pago('Lo que pagaste por la instalación, menos las ayudas', en(
    [HASTA23, uno(10, 1000)],
    [[2024], [pc('r1', 'Base imponible de hasta 35.000 € en individual', 50, 7000), pc('r2', 'De hasta 45.000 € en individual', 37.5, 7000), pc('r3', 'De hasta 60.000 € en individual', 25, 7000)]],
    [[2025], [pc('r1', 'Base imponible de menos de 35.000 € en individual', 50, 7000), pc('r2', 'De menos de 45.000 € en individual', 37.5, 7000), pc('r3', 'De menos de 60.000 € en individual', 25, 7000)]]), { reparto: 'importe', arrastre: { 2024: 'Lo que no quepa en tu cuota se puede aplicar en los dos años siguientes.', 2025: 'Lo que no quepa en tu cuota se puede aplicar en los dos años siguientes.' }, condiciones: ['Si la pagasteis entre varios, os la repartís según lo que puso cada uno.', { anios: DESDE24, texto: 'En conjunta los tramos de renta son otros: míralos en la ficha.' }] }),
  // ---------------------------------------------------------------- Vivienda, obras y otras de un solo dato
  sueldoBajo: { tipo: 'sueldo', gasto: 'Tu sueldo bruto de 2025, sin lo exento', anios: { 2025: [{ id: 'unico', nombre: '', importe: 340, baja: { desde: 16576, pct: 20, hasta: 18276 } }] }, imputa: 'total', condiciones: ['No puede pasar de la parte de tus cuotas íntegras que corresponde a tu sueldo.'] },
  'andalucia/inversion-vivienda-habitual-protegida-personas-jovenes': pago(COMPRA, en([HASTA24, sobre(5, 9040)], [[2025], sobre(6, 9040)])),
  'asturias/adq-adecuacion-vivienda-habitual-ctbytes-discapacidad': pago(SIN_INTERESES, en([[2022], sobre(3, 13664)]), { reparto: 'importe' }),
  'asturias/adquisicion-adecuacion-vivienda-habitual-contribuyentes-discapacidad': pago('Lo que pagaste ese año por comprar o adaptar la vivienda (en 2022, sin los intereses)', en([[2022], [{ ...pb('unico', '', 3, 13664), sinReparto: true }]], [DESDE23, [{ ...pb('propia', 'La discapacidad es tuya o de tu cónyuge', 3, 15000), sinReparto: true }, pb('familiar', 'La discapacidad es de tu padre, madre, abuelo, hijo o nieto', 3, 15000)]]), { reparto: 'importe' }),
  'asturias/adqu-rehabilit-vivienda-habitual-determinados-colectivos': pago(COMPRA, en([DESDE24, [pb('rural', 'Concejo en riesgo de despoblación (en 2025, también en crisis demográfica), caso general', 5, 10000), pb('mas', 'Uno de esos concejos, con hasta 35 años o familia numerosa o monoparental', 10, 10000), pb('resto', 'Otro concejo, con hasta 35 años', 5, 10000)]]), { reparto: 'limite' }),
  'asturias/adqu-rehabilit-vivienda-habitual-concejos-despoblamiento': pago(CON_HIPOTECA, en([[2023], CONCEJOS]), { reparto: 'limite' }),
  'asturias/adqu-rehabilit-vivienda-habitual-zonas-despoblamiento': pago(SIN_INTERESES, en([[2022], CONCEJOS]), { reparto: 'limite' }),
  'asturias/inversion-vivienda-habitual-que-tenga-protegida': pago('Lo que pagaste ese año por la vivienda, con la hipoteca (en 2022, sin los intereses)', en([HASTA24, uno(100, 5000)], [[2025], [pc('compra', 'La compraste o rehabilitaste ese año', 100, 5000), pc('despues', 'Fue antes de ese año y sigues pagando', 100, 1000)]]), { reparto: 'limite', nota: 'En 2022, si estabais en gananciales, podía aplicarla entera solo uno de los dos.', arrastre: Object.fromEntries(TODOS.map((a) => [a, `Lo que no quepa en tu cuota se puede aplicar en los tres años siguientes${a === 2025 ? ', sin pasar de 1.000 €' : ''}.`])) }),
  'canarias/inversion-vivienda-habitual': pago(SIN_AYUDAS, en([HASTA23, [pb('baja', 'Renta de menos de 16.500 €', 5, 9040), pb('alta', 'Renta de 16.500 € a menos de 33.000 €', 3.5, 9040)]],
    [[2024], [pb('baja', 'Renta de menos de 25.500 €', 5, 6000), pb('alta', 'Renta de 25.500 € a menos de 45.500 €', 3.5, 6000), pb('jbaja', 'Menos de 40 años y renta de menos de 25.500 €', 5.5, 6000), pb('jalta', 'Menos de 40 años y renta de 25.500 € a menos de 45.500 €', 4, 6000)]],
    [[2025], [pb('baja', 'Renta de menos de 26.035 €', 5, 6000), pb('alta', 'Renta de 26.035 € a menos de 46.455 €', 3.5, 6000), pb('jbaja', 'Menos de 40 años y renta de menos de 26.035 €', 5.5, 6000), pb('jalta', 'Menos de 40 años y renta de 26.035 € a menos de 46.455 €', 4, 6000)]]), { topeCuota: 15, condiciones: [CANARIAS_15], nota: [{ anios: DESDE24, texto: CADA_UNO }] }),
  'canarias/obras-adecuacion-vivienda-habitual-personas-discapacidad': pago(OBRAS, en([HASTA23, SOLO_REMITE], [DESDE24, [pb('general', 'Caso general', 14, 15000), pb('mayor', 'La persona con discapacidad tiene más de 65 años', 18, 15000)]]), { reparto: 'limite', topeCuota: 15, condiciones: [CANARIAS_15] }),
  'canarias/obras-rehabilitacion-energetica-reforma-vivienda-habitual': pago(OBRAS, en([HASTA23, sobre(12, 7000)]), { topeCuota: 10, condiciones: [CANARIAS_15], nota: CADA_UNO }),
  'canarias/obras-rehabilitacion-energetica-vivienda-habitual': pago(OBRAS, en([DESDE24, sobre(12, 7000)]), { topeCuota: 10, condiciones: [CANARIAS_15], nota: CADA_UNO }),
  'canarias/cantidades-restaur-rehabilitacion-rep-inmuebles-cultural': pago(OBRAS, en([TODOS, uno(10)]), { topeCuota: 10, condiciones: [CANARIAS_15] }),
  'canarias/cesion-uso-temporal-gratuita-inmuebles-palma': fija(en([[2022], [{ id: 'unico', nombre: '', importe: 200, max: 1500 }]]), { unidad: 'Meses completos que lo cediste', maxUnidades: 12, topeCuota: 35, reparto: 'importe', condiciones: ['Si el inmueble es de varios, se reparte según la parte de cada uno, no siempre a medias.'], nota: 'La cuenta es por un solo inmueble.' }),
  'cantabria/obras-mejora': pago('Lo que pagaste ese año por las obras (desde 2024, menos las ayudas)', en([TODOS, [pc('individual', 'Declaración individual', 15, 1000), pc('conjunta', 'Declaración conjunta', 15, 1500), pc('d1', 'Individual, con discapacidad del 65 % o más', 15, 1500), pc('d2', 'Conjunta, y uno tiene discapacidad del 65 % o más', 15, 2000), pc('d3', 'Conjunta, y dos tienen discapacidad del 65 % o más', 15, 2500)]]), { condiciones: [
    'Si te quedaba deducción de los dos años anteriores, va primero y ocupa el mismo máximo.',
    { anios: HASTA23, texto: 'No cuentan los pagos por los que apliques la deducción estatal por vivienda anterior a 2013.' },
    { anios: DESDE24, texto: 'No cuentan los pagos por los que tengas derecho a la deducción estatal por vivienda anterior a 2013 o por obras de eficiencia energética.' }], nota: 'Lo que pase del máximo se puede deducir en los dos años siguientes.' }),
  'castilla-la-mancha/adquisicion-rehabilitacion-vivienda-habitual-zonas-rurales': pago(COMPRA, en([TODOS, sobre(15, 12000)]), { nota: TOTAL_180 }),
  'castilla-y-leon/adquisicion-vivienda-nueva-construccion-residencia-habitual': pago(COMPRA, en([TODOS, sobre(7.5, 9040)])),
  'castilla-y-leon/adquisicion-rehabilitacion-vivienda-jovenes-nucleos-rurales': pago(COMPRA, en([[2022], sobre(15, 9040)], [DESDE23, sobre(15, 10000)])),
  'castilla-y-leon/inversion-instalaciones-medioambientales-adaptacion': pago('Lo que pagaste por las obras, menos las ayudas (desde 2024, también lo de años anteriores)', en([TODOS, sobre(15, 20000)])),
  'castilla-y-leon/inversion-rehabilitacion-viviendas-destinadas-alquiler-rurales': pago(OBRAS, en([TODOS, sobre(15, 20000)])),
  'castilla-y-leon/partos-adopciones-multiples': fija(en(...([[HASTA24, 'no tiene derecho o no residió'], [[2025], 'no residió']] as [Anios, string][]).map(([as, por]): [Anios, Caso[]] => [as, [fx('despues', 'Fue en uno de los dos años anteriores', 901), { ...fx('mitad', `Fue en uno de esos dos años, y tu cónyuge ${por} en Castilla y León`, 450.5), sinReparto: true }, ...dosALaVez('g', ', ese mismo año', [1010, 1475, 2351], (n) => n / 2), ...dosALaVez('rg', ', ese mismo año y en un municipio pequeño', [1420, 2070, 3300], (n) => n / 2),
    no('mismo', 'Fue ese mismo año, en otro caso')]])), { reparto: 'importe', arrastre: ARRASTRE_CYL, nota: [{ anios: HASTA24, texto: CASADOS_CYL }, { anios: [2025], texto: CASADOS_CYL_2025 }] }),
  'comunitat-valenciana/primera-adquisicion-vivienda-habitual-igual-anos': pago(SIN_INTERESES, en([TODOS, uno(5)]), { condiciones: [RENTA_CV_IMPORTE] }),
  'comunitat-valenciana/adquisicion-vivienda-habitual-personas-discapacidad': pago(SIN_INTERESES, en([TODOS, uno(5)]), { condiciones: [RENTA_CV_IMPORTE] }),
  'comunitat-valenciana/cantidades-invertidas-instalaciones-autoconsumo-generacion-termica': pago(INSTALACION, en([DESDE23, AUTOCONSUMO]), { reparto: 'limite', nota: 'Si en 2022 o antes pasaste del máximo, puede quedarte algo por aplicar.', condiciones: ['El máximo es por vivienda: si pagasteis varios, se reparte según lo que puso cada uno, no siempre a medias. Si lo pagaste todo tú, es entero para ti.'], arrastre: { 2023: CUATRO, 2024: CUATRO, 2025: CUATRO } }),
  'comunitat-valenciana/inversiones-instalaciones-autoconsumo-energia-electrica': pago(INSTALACION, en([[2022], AUTOCONSUMO]), { reparto: 'limite', nota: 'Lo que pagaste por encima de 8.800 € se puede aplicar en los cuatro años siguientes.', condiciones: [VARIOS_DUENOS] }),
  'comunitat-valenciana/obras-conservacion-mejora-calidad-sostenibilidad___': pago(OBRAS, en([TODOS, [pb('general', 'Obras en general', 20, 5500), pb('accesibilidad', 'Accesibilidad de una persona con discapacidad', 50, 5500)]]), { reparto: 'limite', condiciones: [RENTA_CV, VARIOS_DUENOS], nota: 'Si hiciste obras de los dos tipos, el máximo es uno solo para todas.' }),
  'comunitat-valenciana/adquisicion-vehiculos-nuevos-pertenecientes-categorias-2020': pago('Precio que pagaste por el vehículo, sin restar las ayudas', en([HASTA24, bicis(750)], [[2025], bicis(770)]), { reparto: 'limite', resta: { texto: 'Ayudas públicas para comprarlo', deBase: true }, condiciones: [RENTA_CV] }),
  'extremadura/adquisicion-rehabilitacion-vivienda-zonas-rurales': pago(`${COMPRA}, menos las ayudas de la Junta`, en([TODOS, sobre(10, 9040)]), { nota: TOTAL_180 }),
  'extremadura/adquisicion-rehabilitacion-vivienda-habitual-jovenes': pago(SIN_INTERESES, en([TODOS, [pb('general', 'Caso general', 3, 9040), pb('rural', 'Municipio de menos de 3.000 habitantes', 5, 9040)]])),
  'extremadura/inversiones-rehabilitacion-viviendas-zonas-rurales-alquiler': pago('Lo que pagaste ese año por las obras, con el préstamo y sus intereses, menos las ayudas', en([[2024], SOLO_REMITE], [[2025], sobre(15, 9040)]), { condiciones: ['Si la vivienda es de varios, a ti te toca según tu parte.'], nota: 'Entre todos los años solo cuentan 180.000 € por persona y vivienda, o lo que costaron las obras si fue menos.' }),
  // Inversiones: el porcentaje y el máximo son claros. Que se mantengan los años que pide la ficha no lo sabe nadie al declarar.
  empresaNueva: pago(INVERTIDO, en([[2022], [pc('general', 'Sociedad anónima o limitada', 30, 6000), pc('social', 'Sociedad laboral, cooperativa, o de una universidad o centro de investigación', 50, 12000)]], [DESDE23, [pc('general', 'Sociedad anónima o limitada', 40, 9279), pc('social', 'Sociedad laboral, cooperativa, o de una universidad o centro de investigación', 50, 12372)]]), { condiciones: [INVERSION], nota: VARIAS_INVERSIONES }),
  empresaExpansion: pago(INVERTIDO, en([[2022], uno(20, 10000)], [DESDE23, uno(20, 10310)]), { condiciones: [INVERSION] }),
  'andalucia/inversion-adquisicion-acciones-participaciones-sociales': pago(INVERTIDO, en([TODOS, [pc('general', 'Caso general', 20, 4000), pc('universidad', 'Sociedad de una universidad o centro de investigación', 50, 12000)]]), { condiciones: [INVERSION], nota: VARIAS_INVERSIONES }),
  'aragon/inversion-acciones-entidades-cotizan-mercado-bursatil': pago(INVERTIDO, en([TODOS, uno(20, 10000)]), { condiciones: [INVERSION] }),
  'aragon/inversion-entidades-economia-social': pago(INVERTIDO, en([TODOS, uno(20, 4000)]), { condiciones: [INVERSION] }),
  'asturias/inversion-adquisicion-acciones-participaciones-sociales-creacion': pago(INVERTIDO, en([DESDE24, uno(30, 6000)]), { condiciones: [INVERSION], nota: CADA_UNO }),
  'canarias/inversion-adquisicion-acciones-participaciones-sociales': pago(INVERTIDO, en([[2025], [pc('general', 'Sociedad anónima o limitada', 20, 4000), pc('social', 'Sociedad laboral, cooperativa, o de una universidad o centro de investigación', 30, 6000)]]), { condiciones: [INVERSION], nota: VARIAS_INVERSIONES }),
  'cantabria/inversion-adquisicion-acciones-particip-nuevas-reciente': pago(INVERTIDO, en([TODOS, uno(15, 1000)]), { condiciones: [INVERSION] }),
  'castilla-la-mancha/inversion-adquisicion-acciones-participaciones': pago(INVERTIDO, en([TODOS, uno(20, 4000)]), { condiciones: [INVERSION], nota: CADA_UNO }),
  'castilla-la-mancha/inversion-entidades-economia-social': pago(INVERTIDO, en([TODOS, uno(20, 4000)]), { condiciones: [INVERSION], nota: CADA_UNO }),
  'cataluna/inversion-sociedades-cooperativas': pago(INVERTIDO, en([[2025], uno(20, 3000)]), { condiciones: [INVERSION], nota: CADA_UNO, arrastre: { 2025: 'Lo que no quepa en tu cuota se puede aplicar en años siguientes.' } }),
  'extremadura/inversion-adquisicion-acciones-participaciones-sociales': pago(INVERTIDO, en([TODOS, uno(20, 4000)]), { condiciones: [INVERSION] }),
  'galicia/inversion-adquisicion-acciones-participaciones-sociales': pago(INVERTIDO, en([TODOS, [pc('general', 'Caso general', 30, 6000), pc('innovadora', 'Pyme innovadora, de base tecnológica, o participada por una universidad u organismo de investigación', 45, 9000)]]), { condiciones: [INVERSION], nota: VARIAS_INVERSIONES }),
  'murcia/inversion-acciones-entidades-que-cotizan-segmento___': pago(INVERTIDO, en([TODOS, uno(20, 10000)]), { condiciones: [INVERSION] }),
  'murcia/inversion-adquisicion-acciones-participaciones-sociales': pago(INVERTIDO, en([TODOS, uno(20, 4000)]), { condiciones: [INVERSION] }),
  'murcia/inversion-entidades-economia-social': pago(INVERTIDO, en([[2025], uno(20, 4000)]), { condiciones: [INVERSION] }),
  'castilla-y-leon/cantidades-invertidas-recuperacion-patrimonio-historico-natural': pago('Lo que pagaste ese año por las obras o la actuación', en([TODOS, uno(15)]), { topeBase: 10, condiciones: ['El límite del 10 % de la base liquidable es conjunto con las deducciones por donaciones a fundaciones y por investigación.'] }),
  'comunitat-valenciana/cantidades-destinadas-adquisicion-rehabilitacion-vivienda': fija(en([TODOS, fijo(112)]), { ...POR_PERSONA, condiciones: ['Si la ayuda se cobra en varios años, los 112 € se reparten entre ellos.'], nota: 'Si pagaste más impuesto autonómico por la ayuda, puedes elegir esa cantidad en lugar de los 112 €.' }),
  'galicia/nacimiento-adopcion-hijos': fija(en([TODOS, [
    fx('h1', 'Primer hijo, renta de hasta 22.000 €', 360), fx('h2', 'Segundo hijo, renta de hasta 22.000 €', 1200), fx('h3', 'Tercer hijo o posterior, renta de hasta 22.000 €', 2400),
    fx('alta', 'Renta de más de 22.000 € (hasta 31.000 € si nació en los dos años anteriores)', 300), fx('multiple', 'Parto múltiple ese año, renta de más de 22.000 €', 360),
    fx('r1', 'Municipio pequeño y nacido ese año: primer hijo, renta de hasta 22.000 €', 432), fx('r2', 'Municipio pequeño y nacido ese año: segundo hijo, renta de hasta 22.000 €', 1440), fx('r3', 'Municipio pequeño y nacido ese año: tercero o posterior, renta de hasta 22.000 €', 2880),
    fx('ralta', 'Municipio pequeño y nacido ese año: renta de más de 22.000 €', 360), fx('rmultiple', 'Municipio pequeño y parto múltiple ese año: renta de más de 22.000 €', 432), no('discapacidad', 'El hijo tiene una discapacidad del 33 % o más')]]), { reparto: 'importe', nota: 'La renta es la suma de las casillas 0435 y 0460, menos la 0520. La cuenta es por un solo hijo: si hay varios de ese año o de los dos anteriores, será más.' }),
  'galicia/adquisicion-rehabilitacion-viviendas-proyectos-aldeas-modelo': pago(COMPRA, en([TODOS, [pb('habitual', 'Es tu vivienda habitual', 15, 9000), pb('otra', 'Es otra vivienda', 15, 4500)]])),
  'galicia/gastos-derivados-adecuacion-inmueble-vacio-vivienda': pago('Todo lo que pagaste para poder alquilarla, si el contrato es de 2025', en([[2025], [pb('una', 'Una vivienda', 15, 3000), pb('varias', 'Dos o tres viviendas', 15, 6000)]]), { condiciones: [VARIOS_DUENOS, 'Cada vivienda tiene un máximo de 3.000 € al año.'], arrastre: { 2025: 'Lo que no quepa en tu cuota se puede aplicar en los cuatro años siguientes, si la vivienda sigue alquilada.' } }),
  'galicia/obras-mejora-eficiencia-energetica-edificios-viviendas': pago('Lo que pagaste por las obras, contadas el año en que terminaron', en([TODOS, sobre(15, 9000)]), { condiciones: ['Si la vivienda es de varios, solo cuenta tu parte.'], suma: { texto: 'Tu parte de lo que costaron el certificado energético y su registro', pct: 100, max: 150, nota: 'Falta sumar el coste del certificado y su registro, hasta 150 €.', anios: TODOS } }),
  'galicia/rehabilitacion-bienes-inmuebles-situados-centros-historicos': pago(OBRAS, en([TODOS, uno(15, 9000)]), { condiciones: ['Si es de varios, solo cuenta hasta tu parte de la propiedad, aunque pagaras más.'] }),
  'la-rioja/cantidades-invertidas-adquisicion-construccion___': pago(COMPRA, en([TODOS, [pb('general', 'Caso general', 3, 9040), pb('baja', 'Ingresos bajos', 5, 9040)]]), { condiciones: [RESTA_ESTATAL, RIOJA_VIVIENDAS, 'En conjunta, solo cuenta lo que pagó quien no ha cumplido 36 años.'] }),
  'la-rioja/inversion-vivienda-habitual-jovenes-menores-anos': pago(COMPRA, en([TODOS, sobre(15, 9000)])),
  'la-rioja/adquisicion-rehabilitacion-segunda-vivienda-medio-rural': pago(COMPRA, en([TODOS, uno(8, 450.76)]), { condiciones: [RESTA_ESTATAL, RIOJA_VIVIENDAS] }),
  'la-rioja/adquisicion-construccion-rehabilitacion-vivienda-habitual': pago(COMPRA, en([TODOS, sobre(5, 9040)])),
  'la-rioja/obras-adecuacion-vivienda-habitual-discapacidad': pago(OBRAS, en([TODOS, sobre(15, 9040)]), { condiciones: [RIOJA_JUNTAS] }),
  'la-rioja/cantidades-invertidas-obras-rehabilitacion': pago(OBRAS, en([TODOS, [pb('joven', 'Menos de 36 años', 5, 9040), pb('jovenbaja', 'Menos de 36 años e ingresos bajos', 7, 9040), pb('resto', '36 años o más', 2, 9040)]]), { condiciones: [RIOJA_JUNTAS, 'En conjunta, con el 5 % o el 7 % solo cuenta lo que pagó quien no ha cumplido 36 años.'] }),
  'murcia/adquisicion-ampliacion-vivienda-habitual-familias-numerosas': pago(COMPRA, en([[2023], sobre(10, 5000)], [DESDE24, [pb('general', 'Categoría general', 10, 5000), pb('especial', 'Categoría especial', 15, 5000)]])),
  'murcia/inversion-vivienda-habitual-jovenes-edad-anos': pago(COMPRA, en([TODOS, uno(5, 300)]), { condiciones: [RESTA_ESTATAL] }),
  'murcia/gastos-adquisicion-vehiculos-electricos': pago('Precio con impuestos y gastos, menos las ayudas (en renting o leasing, todo lo que pagarás por el contrato)', en([[2025], [
    pc('t30', 'Turismo, menos de 35.000 € de renta (50.000 € en conjunta)', 30, 7000), pc('t22', 'Turismo, menos de 45.000 € (75.000 € en conjunta)', 22.5, 7000), pc('t15', 'Turismo, menos de 60.000 € (95.000 € en conjunta)', 15, 6750), pc('g15', '100 % eléctrico de 8 o 9 plazas, menos de 60.000 € (95.000 € en conjunta)', 15, 7000),
    pb('m30', 'Moto, menos de 35.000 € de renta (50.000 € en conjunta)', 30, 10000), pb('m22', 'Moto, menos de 45.000 € (75.000 € en conjunta)', 22.5, 10000), pb('m15', 'Moto, menos de 60.000 € (95.000 € en conjunta)', 15, 10000),
    pb('c30', 'Ciclomotor, menos de 35.000 € de renta (50.000 € en conjunta)', 30, 3000), pb('c22', 'Ciclomotor, menos de 45.000 € (75.000 € en conjunta)', 22.5, 3000), pb('c15', 'Ciclomotor, menos de 60.000 € (95.000 € en conjunta)', 15, 3000)]]), { reparto: 'importe', arrastre: { 2025: 'Lo que no quepa en tu cuota se puede aplicar en los tres años siguientes.' }, nota: 'La renta es la suma de las casillas 0435 y 0460. Solo cuenta un vehículo al año.' }),
};

const CLM = ['menores-36-anos', 'vinculado-dacion-pago', 'familias-numerosas', 'familias-monoparentales', 'personas-discapacidad'].map((x) => `castilla-la-mancha/arrendamiento-vivienda-habitual-${x}`);
const JOVENES = 'cantabria/arrendamiento-vivienda-habitual-jovenes-mayores-discapacidad';
/**
 * Deducciones que no se pueden aplicar a la vez. En cada grupo, como mucho una.
 * Algunas solo chocan por el mismo hijo o la misma vivienda; se tratan igual para no prometer de más.
 */
export const INCOMPATIBLES: readonly (readonly string[])[] = [
  CLM,
  ['castilla-la-mancha/arrendamiento-vivienda-habitual-familias-numerosas', 'castilla-la-mancha/familia-numerosa'],
  ['castilla-la-mancha/arrendamiento-vivienda-habitual-familias-monoparentales', 'castilla-la-mancha/familia-monoparental'],
  ['castilla-la-mancha/arrendamiento-vivienda-habitual-personas-discapacidad', 'castilla-la-mancha/discapacidad-contribuyente'],
  [JOVENES, 'cantabria/arrendamiento-viviendas-situadas-zonas-cantabria-riesgo'],
  [JOVENES, 'cantabria/arrendamiento-viviendas-situadas-zonas-cantabria-demografico'],
  [JOVENES, 'cantabria/arrendamiento-viviendas-situadas-municipios-afectados-despoblamiento'],
  ['cantabria/nacimiento-adopcion-hijos', 'cantabria/cuidado-familiares'],
  ['andalucia/familia-numerosa', 'andalucia/nacimiento-adopcion-acogimiento'],
  ['andalucia/nacimiento-adopcion-acogimiento', 'andalucia/adopcion-hijos-ambito-internacional'],
  ['andalucia/ayuda-domestica', 'andalucia/asistencia-personas-discapacidad'],
  ['canarias/gastos-primas-seguros-credito-cubrir-impagos', 'canarias/gastos-derivados-adecuacion-inmueble-destino-arrendamiento'],
  ['galicia/familia-numerosa', 'galicia/familias-dos-hijos-hijas'],
  ['galicia/inversion-instalaciones-climatizacion-y_o-agua-sanitaria', 'galicia/obras-mejora-eficiencia-energetica-edificios-viviendas'],
  ['galicia/inversion-instalaciones-climatizacion-y_o-agua-sanitaria', 'galicia/adquisicion-rehabilitacion-viviendas-proyectos-aldeas-modelo'],
  ['intereses', 'hipotecaVariable'],
  ['aragon/nacimiento-adopcion-atencion-grado-discapacidad-alguno', 'aragon/nacimiento-adopcion-primer-segundo-hijo-10_000'],
  ['asturias/cuidado-descendientes-adoptados-hasta-25-edad', 'asturias/gastos-descendientes-centros-cero-tres-anos'],
  ['asturias/gastos-formacion-trabajos-id-cientificas-tecnicas', 'asturias/contbuytes-trasladen-domlio-fiscal-motivos-cientifico'],
  ['asturias/gastos-formacion-trabajos-id-cientificas-tecnicas', 'asturias/contbuytes-trasladen-domlio-fiscal-motivos-laborales'],
  ['canarias/donaciones-entidades-sin-animo-lucro', 'canarias/donaciones-finalidad-ecologica'],
  ['canarias/donaciones-entidades-sin-animo-lucro', 'canarias/donaciones-fines-culturales-deportivos-investigacion-docencia'],
  ['cantabria/gastos-guarderia', 'cantabria/gastos-guarderia-contribytes-residencia-zonas-riesgo'],
  ['cantabria/gastos-guarderia', 'cantabria/gastos-guarderia-contribytes-residencia-municipios-despoblamiento'],
  ['cantabria/donativos-fundaciones-fondo-cantabria-coopera-disc', 'cantabria/inversiones-donaciones-entidades-economia-social'],
  ['castilla-la-mancha/contribuyentes-mayores-75-anos', 'castilla-la-mancha/discapacidad-contribuyente'],
  ['castilla-la-mancha/cuidado-ascendientes-mayores-75-anos', 'castilla-la-mancha/discapacidad-ascendientes-descendientes'],
  ['comunitat-valenciana/contratar-manera-indefinida-personas-afiliadas', 'comunitat-valenciana/cantidades-destinadas-custodia-no-ocasional-guarderias'],
  ['comunitat-valenciana/contratar-manera-indefinida-personas-afiliadas', 'comunitat-valenciana/conciliacion-trabajo-vida-familiar'],
  ['comunitat-valenciana/contratar-manera-indefinida-personas-afiliadas', 'comunitat-valenciana/ascendientes-mayores-75-anos-mayores-discapacidad'],
  ['extremadura/contribuyentes-viudos', 'extremadura/trabajo-dependiente'],
  ['extremadura/intereses-financiacion-ajena', 'extremadura/adquisicion-rehabilitacion-vivienda-zonas-rurales'],
  ['illes-balears/donaciones-entidades-objeto-fomento-lengua-catalana', 'illes-balears/donaciones-cesiones-comodato-cv-colaboracion-cultural'],
  ['illes-balears/determinados-gastos-relativos-personas-mayores-discapacidad', 'illes-balears/gastos-descendientes-acogidos-menores-seis-conciliacion'],
  ['la-rioja/donaciones-empresas-culturales', 'la-rioja/donaciones-invest-conserv-restaur-adq-rioja'],
  ['la-rioja/donaciones-empresas-culturales', 'la-rioja/donaciones-promocion-estimulo-activs-fomento-mecenazgo'],
  ['la-rioja/donacion-bienes-culturales-x-autores-herederos', 'la-rioja/donaciones-invest-conserv-restaur-adq-rioja'],
  ['la-rioja/donacion-bienes-culturales-x-autores-herederos', 'la-rioja/donaciones-promocion-estimulo-activs-fomento-mecenazgo'],
  ['la-rioja/paliar-subida-intereses-prestamos-destinados-habitual', 'la-rioja/adquisicion-construccion-rehabilitacion-vivienda-habitual'],
  ['compraPueblo', 'viviendaPorHijo'],
  ['familiaNumerosa', 'dosHijosSinPension'],
  ['canarias/gasto-enfermedad', 'canarias/gastos-enfermedad-residentes-isla-palma'],
  // Vivienda y obras
  ['castilla-la-mancha/adquisicion-rehabilitacion-vivienda-habitual-zonas-rurales', 'castilla-la-mancha/gastos-intereses-financiacion-ajena'],
  ['la-rioja/paliar-subida-intereses-prestamos-destinados-habitual', 'la-rioja/inversion-vivienda-habitual-jovenes-menores-anos'],
  ['canarias/obras-rehabilitacion-energetica-reforma-vivienda-habitual', 'canarias/cantidades-restaur-rehabilitacion-rep-inmuebles-cultural'],
  ['canarias/obras-rehabilitacion-energetica-reforma-vivienda-habitual', 'canarias/inversion-vivienda-habitual'],
  ['comunitat-valenciana/obras-conservacion-mejora-calidad-sostenibilidad___', 'comunitat-valenciana/cantidades-invertidas-instalaciones-autoconsumo-generacion-termica'],
  ['comunitat-valenciana/obras-conservacion-mejora-calidad-sostenibilidad___', 'comunitat-valenciana/inversiones-instalaciones-autoconsumo-energia-electrica'],
  ['asturias/adq-adecuacion-vivienda-habitual-ctbytes-discapacidad', 'asturias/adquisicion-adecuacion-vivienda-habitual-contribuyentes-discapacidad'],
  ['asturias/inversion-vivienda-habitual-que-tenga-protegida', 'asturias/adqu-rehabilit-vivienda-habitual-concejos-despoblamiento'],
  ['asturias/inversion-vivienda-habitual-que-tenga-protegida', 'asturias/adqu-rehabilit-vivienda-habitual-zonas-despoblamiento'],
  ['canarias/obras-rehabilitacion-energetica-vivienda-habitual', 'canarias/cantidades-restaur-rehabilitacion-rep-inmuebles-cultural'],
  ['canarias/obras-rehabilitacion-energetica-vivienda-habitual', 'canarias/inversion-vivienda-habitual'],
  ['comunitat-valenciana/primera-adquisicion-vivienda-habitual-igual-anos', 'comunitat-valenciana/cantidades-destinadas-adquisicion-rehabilitacion-vivienda'],
  ['comunitat-valenciana/adquisicion-vivienda-habitual-personas-discapacidad', 'comunitat-valenciana/cantidades-destinadas-adquisicion-rehabilitacion-vivienda'],
  ['extremadura/adquisicion-rehabilitacion-vivienda-zonas-rurales', 'extremadura/adquisicion-rehabilitacion-vivienda-habitual-jovenes'],
  ['galicia/adquisicion-rehabilitacion-viviendas-proyectos-aldeas-modelo', 'galicia/obras-mejora-eficiencia-energetica-edificios-viviendas'],
  ['la-rioja/inversion-vivienda-habitual-jovenes-menores-anos', 'la-rioja/cantidades-invertidas-adquisicion-construccion___'],
  ['la-rioja/inversion-vivienda-habitual-jovenes-menores-anos', 'la-rioja/cantidades-invertidas-obras-rehabilitacion'],
  ['murcia/adquisicion-ampliacion-vivienda-habitual-familias-numerosas', 'murcia/inversion-vivienda-habitual-jovenes-edad-anos'],
  // Inversiones, por el mismo dinero
  ['empresaNueva', 'empresaExpansion', 'llegadaExtranjero'],
  ['aragon/inversion-acciones-entidades-cotizan-mercado-bursatil', 'aragon/inversion-entidades-economia-social', 'aragon/inversion-acciones-participaciones-entidades-nuevas-creacion'],
  ['cantabria/inversion-adquisicion-acciones-particip-nuevas-reciente', 'cantabria/inversiones-donaciones-entidades-economia-social'],
  ['castilla-la-mancha/inversion-adquisicion-acciones-participaciones', 'castilla-la-mancha/inversion-entidades-economia-social'],
  ['galicia/inversion-adquisicion-acciones-participaciones-sociales', 'galicia/inversion-adquisicion-acciones-participaciones', 'galicia/inversion-acciones-entidades-que-cotizan-segmento', 'galicia/inversion-empresas-que-desarrollen-actividades-agrarias', 'galicia/inversion-adquisicion-acciones-participaciones-sociales-interes'],
  ['murcia/inversion-acciones-entidades-que-cotizan-segmento___', 'murcia/inversion-adquisicion-acciones-participaciones-sociales', 'murcia/inversion-entidades-economia-social'],
];
/** Chocan en unos años y en otros no. */
export const SOLO_EN: Record<string, readonly Anio[]> = {
  'cantabria/cuidado-familiares': [2024, 2025],
  'canarias/gastos-derivados-adecuacion-inmueble-destino-arrendamiento': [2024, 2025],
  'galicia/familias-dos-hijos-hijas': [2023, 2024, 2025],
  'castilla-la-mancha/adquisicion-rehabilitacion-vivienda-habitual-zonas-rurales': [2025],
};
export const chocan = (a: string, b: string, anio: Anio) => a !== b && INCOMPATIBLES.some((g) => g.includes(a) && g.includes(b)) && [a, b].every((x) => SOLO_EN[x]?.includes(anio) ?? true);
