// Reglas numéricas de las deducciones que sabemos calcular, separadas de los textos.
// La fuente de cada una es la ficha oficial de su año (la misma `url` de la deducción); las pruebas exigen que cada cifra esté también en el texto de ese año.
import { alquiler, ANIOS, cuidado, intereses, type Anio } from './madrid.ts';

export interface Caso {
  id: string;
  /** Vacío si solo hay uno: no hace falta preguntar. */
  nombre: string;
  /** Porcentaje de lo pagado y máximo que se deduce. */
  pct?: number;
  max?: number;
  /** Tope de gasto sobre el que se aplica el porcentaje, si la ley fija la base y no la deducción. */
  base?: number;
  /** Al repartir se divide este máximo y nadie pasa de `max`. Si falta, se divide `max`. */
  maxTotal?: number;
  /** Cantidad fija, o por cada unidad. */
  importe?: number;
  /** Ese caso existe, pero su cuenta no se ha podido confirmar o necesita más datos. */
  sinCalcular?: true;
}
export interface ReglaCalculo {
  tipo: 'porcentaje' | 'fija';
  /** Qué hay que sumar, en las de porcentaje. */
  gasto?: string;
  /** Qué hay que contar, en las fijas que son por cada hijo. */
  unidad?: string;
  /** Qué se divide si hay más de una persona con derecho: el máximo (alquileres) o la cantidad (hijos). */
  reparto?: 'limite' | 'importe';
  /** Lo que puede bajar el resultado y no se pregunta: la estimación queda condicionada. */
  condiciones?: string[];
  nota?: string;
  /** Falta un año si no existía o no se puede calcular. */
  anios: Partial<Record<Anio, Caso[]>>;
}

type Anios = readonly Anio[];
const TODOS: Anios = ANIOS;
const DESDE23: Anios = [2023, 2024, 2025];
const en = (...xs: [Anios, Caso[]][]) => Object.fromEntries(xs.flatMap(([as, c]) => as.map((a) => [a, c]))) as Partial<Record<Anio, Caso[]>>;
const uno = (pct: number, max: number): Caso[] => [{ id: 'unico', nombre: '', pct, max }];
const pc = (id: string, nombre: string, pct: number, max: number, maxTotal?: number): Caso => ({ id, nombre, pct, max, ...(maxTotal ? { maxTotal } : {}) });
const fijo = (importe: number): Caso[] => [{ id: 'unico', nombre: '', importe }];
const fx = (id: string, nombre: string, importe: number): Caso => ({ id, nombre, importe });
const no = (id: string, nombre: string): Caso => ({ id, nombre, sinCalcular: true });

const ALQUILER = 'Alquiler que pagaste ese año, menos las ayudas';
const CUOTAS = 'Cuotas a la Seguridad Social que pagaste por la empleada, menos las ayudas';
const VETERINARIO = 'Gastos veterinarios que pagaste ese año';
const SEGURO = 'Primas del seguro que pagaste ese año';
const DONADO = 'Lo que donaste ese año';
const NACIDOS = 'Hijos nacidos o adoptados ese año';
const UN_HIJO = 'La cuenta es por un solo hijo. Si ese año llegaron varios, será más.';
const DIAS = 'El máximo baja si el alquiler no duró todo el año.';
const RENTA_CV = 'Baja si tu base liquidable supera 27.000 € en individual o 44.000 € en conjunta.';
const DESPOBLACION_CV = 'En 2025 no se suma, por el mismo hijo, a la cantidad adicional por hijos de la deducción por vivir en un municipio en riesgo de despoblación.';
const RENTA_CV_FAMILIA = 'Baja si tu base liquidable supera 27.000 € en individual o 44.000 € en conjunta (31.000 € y 54.000 € en la categoría especial).';

const pago = (gasto: string, anios: ReglaCalculo['anios'], mas: Partial<ReglaCalculo> = {}): ReglaCalculo => ({ tipo: 'porcentaje', gasto, anios, ...mas });
const fija = (anios: ReglaCalculo['anios'], mas: Partial<ReglaCalculo> = {}): ReglaCalculo => ({ tipo: 'fija', anios, ...mas });
const orden = (...xs: number[]): Caso[] => xs.map((n, i) => fx(`h${i + 1}`, `${['Primer', 'Segundo', 'Tercer', 'Cuarto', 'Quinto'][i]} hijo${i === xs.length - 1 ? ' o posterior' : ''}`, n));

const CLM_ALQUILER = pago(ALQUILER, en([[2022, 2023, 2024], uno(15, 450)], [[2025], uno(15, 500)]), { reparto: 'limite', condiciones: [DIAS] });
const CANTABRIA_RURAL = [pc('individual', 'Declaración individual', 20, 600), pc('conjunta', 'Declaración conjunta', 20, 1200)];
const CV_ALQUILER = [pc('c0', 'Ninguna condición especial', 20, 800), pc('c1', 'Una: 35 años o menos, discapacidad o violencia de género', 25, 950), pc('c2', 'Dos o más de esas condiciones', 30, 1100)];
const CATALUNA_NACIMIENTO = fija(en([TODOS, [fx('individual', 'Declaración individual', 150), fx('conjunta', 'Conjunta de ambos, o familia monoparental', 300)]]), { nota: UN_HIJO });
const BALEARES_HIJO = orden(800, 1000, 1200, 1400);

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
  'castilla-y-leon/alquiler-vivienda-habitual-jovenes': pago(ALQUILER, en([TODOS, [pc('general', 'Caso general', 20, 459), pc('rural', 'Municipio pequeño', 25, 612)]])),
  // En la general cada persona tiene su máximo, pero entre todas no pasan del doble.
  'cataluna/alquiler-vivienda-habitual': pago(ALQUILER, en(
    [[2022, 2023], [pc('general', 'Caso general', 10, 300, 600), pc('especial', 'Familia numerosa o monoparental', 10, 600)]],
    [[2024], [pc('general', 'Caso general, declaración individual', 10, 300, 600), pc('especial', 'Declaración conjunta, o familia numerosa o monoparental', 10, 600)]],
    [[2025], [pc('general', 'Caso general, declaración individual', 10, 500, 1000), pc('especial', 'Declaración conjunta, o familia numerosa o monoparental', 10, 1000)]]), { reparto: 'limite' }),
  'cataluna/alquiler-vivienda-habitual-victimas-violencia-machista': pago(ALQUILER, en([[2025], [pc('general', 'Caso general', 20, 1000), pc('especial', 'Discapacidad del 65 % o más, o un hijo menor a cargo', 25, 1200)]])),
  'comunitat-valenciana/arrendamiento-vivienda-habitual': pago(ALQUILER, en([[2022], CV_ALQUILER]), { reparto: 'limite', condiciones: [RENTA_CV, DIAS] }),
  'comunitat-valenciana/arrendamiento-pago-cesion-uso-vivienda-habitual': pago(ALQUILER, en([DESDE23, CV_ALQUILER]), { reparto: 'limite', condiciones: [RENTA_CV, DIAS] }),
  'comunitat-valenciana/arrendamiento-vivienda-distinto-municipio': pago(ALQUILER, en([TODOS, uno(10, 224)]), { reparto: 'limite', condiciones: [RENTA_CV, DIAS] }),
  'extremadura/arrendamiento-vivienda-habitual': pago(ALQUILER, en(
    [[2022], [pc('general', 'Caso general', 5, 300), pc('rural', 'Municipio de menos de 3.000 habitantes', 10, 400)]],
    [DESDE23, [pc('general', 'Caso general', 30, 1000), pc('rural', 'Municipio de menos de 3.000 habitantes', 30, 1500)]]), { reparto: 'limite' }),
  'galicia/alquiler-vivienda-habitual': pago(ALQUILER, en([TODOS, [pc('general', 'Caso general', 10, 300), pc('hijos', 'Dos o más hijos menores', 20, 600), no('discapacidad', 'Tienes una discapacidad del 33 % o más')]]), { reparto: 'limite' }),
  'illes-balears/arrendamiento-vivienda-habitual-favor-determinados-colectivos': pago(ALQUILER, en([[2022], uno(15, 440)])),
  'illes-balears/arrendamiento-vivienda-habitual': pago(ALQUILER, en([DESDE23, [pc('general', 'Menos de 36 años, o más de 65 sin trabajar', 15, 530), pc('especial', 'Menos de 30 años, discapacidad, familia numerosa u otro caso especial', 20, 650)]])),
  'illes-balears/arrendamiento-illes-balears-derivado-traslado-laboral': pago(ALQUILER, en([TODOS, uno(15, 440)])),
  'la-rioja/arrendamiento-vivienda-habitual-menores-36-anos': pago(ALQUILER, en([TODOS, [pc('general', 'Caso general', 10, 300), pc('rural', 'Pequeño municipio de La Rioja', 20, 400)]]), { reparto: 'limite' }),
  'murcia/arrendamiento-vivienda-habitual-nueva': pago(ALQUILER, en([[2022], uno(10, 300)]), { reparto: 'limite' }),
  'murcia/arrendamiento-vivienda-habitual': pago(ALQUILER, en([DESDE23, uno(10, 300)]), { reparto: 'limite' }),

  // ---------------------------------------------------------- Otros gastos
  'andalucia/ayuda-domestica': pago(CUOTAS, en([TODOS, uno(20, 500)])),
  'andalucia/donativos-finalidad-ecologica-nueva': pago(DONADO, en([[2022], uno(10, 150)])),
  'andalucia/donativos-finalidad-ecologica': pago(DONADO, en([DESDE23, uno(10, 150)])),
  'andalucia/gastos-veterinarios-derivados-adquisicion-animales-compania': pago(VETERINARIO, en([[2025], uno(30, 100)])),
  'canarias/cuotas-satisfechas-seguridad-social-contratacion-hogar': pago(CUOTAS, en([[2024, 2025], uno(20, 500)])),
  'canarias/gastos-primas-seguros-credito-cubrir-impagos': pago(SEGURO, en([TODOS, uno(75, 150)])),
  'cantabria/ayuda-domestica': pago(CUOTAS, en([[2024, 2025], uno(20, 300)])),
  'castilla-y-leon/cuotas-seguridad-social-empleados-hogar': pago(CUOTAS, en([TODOS, uno(15, 300)])),
  'extremadura/cuidado-hijos-menores-hasta-14-inclusive': pago('Lo que pagaste ese año por el cuidado de tus hijos', en([TODOS, uno(10, 400)]), { reparto: 'limite' }),
  'galicia/contribuyentes-discapacidad-edad-igual-superior-anos': pago('Lo que pagaste ese año a quien te ayuda', en([TODOS, uno(10, 600)])),
  'galicia/inversion-instalaciones-climatizacion-y_o-agua-sanitaria': pago('Lo que pagaste ese año por la instalación', en([TODOS, uno(5, 280)])),
  'galicia/gastos-dirigidos-uso-nuevas-tecnologias-gallegos': pago('Lo que pagaste ese año por internet', en([TODOS, uno(30, 100)])),
  'illes-balears/arrendamiento-bienes-inmuebles-illes-balears-vivienda': pago(SEGURO, en([[2022, 2023], uno(75, 440)])),
  'illes-balears/arrendamiento-bienes-inmuebles-primas-seguros': pago(SEGURO, en([[2024, 2025], uno(75, 440)])),
  'la-rioja/destinada-enfermos-ela': pago('Gastos por la ELA que pagaste ese año', en([[2024, 2025], uno(50, 2000)])),
  'murcia/conciliacion': pago(CUOTAS, en([[2022, 2023], uno(20, 400)], [[2024, 2025], [pc('hijos', 'Para cuidar hijos', 20, 400), pc('mayores', 'Para cuidar mayores', 20, 400), no('ambos', 'Para las dos cosas')]])),
  'murcia/cristales-graduados-lentes-contacto-soluciones-limpieza': pago('Lo que pagaste ese año en gafas y lentillas', en([[2025], uno(30, 100)])),
  'murcia/gastos-acceso-internet': pago('Lo que pagaste ese año por internet', en([[2024, 2025], uno(30, 300)])),
  'murcia/gastos-asociados-enfermedades-raras': pago('Gastos por la enfermedad que pagaste ese año', en([[2025], uno(100, 300)])),
  'murcia/gastos-veterinarios': pago(VETERINARIO, en([[2025], uno(30, 100)])),

  // --------------------------------------------------- Nacimiento o adopción
  'andalucia/nacimiento-adopcion-acogimiento': fija(en([TODOS, [fx('general', 'Caso general', 200), fx('rural', 'Municipio con problemas de despoblación', 400)]]), { unidad: 'Hijos nacidos o adoptados y menores acogidos ese año', reparto: 'importe', nota: 'En partos o adopciones múltiples hay una cantidad más por hijo, que aquí no se suma.' }),
  'aragon/nacimiento-adopcion-tercer-hijo-sucesivos': fija(en(
    [[2022], [fx('general', 'Caso general', 500), fx('baja', 'Ingresos bajos', 600)]],
    [DESDE23, [fx('general', 'Caso general', 500), fx('baja', 'Ingresos bajos', 600), fx('rural', 'Fiscalidad diferenciada', 600), fx('ruralbaja', 'Fiscalidad diferenciada e ingresos bajos', 720)]]), { unidad: 'Hijos nacidos o adoptados ese año, del tercero en adelante', reparto: 'importe' }),
  'asturias/partos-multiples-dos-adopciones-constituidas-fecha': fija(en([TODOS, fijo(1000)]), { unidad: NACIDOS, reparto: 'importe' }),
  'asturias/nacimiento-adopcion-segundo-ss-hijos-riesgo': fija(en([[2022, 2023, 2024], fijo(300)]), { unidad: 'Hijos nacidos o adoptados ese año, del segundo en adelante', reparto: 'importe' }),
  'asturias/nacimiento-adopcion-segundo-sucesivos-hijos-demografica': fija(en([[2025], fijo(300)]), { unidad: 'Hijos nacidos o adoptados ese año, del segundo en adelante', reparto: 'importe' }),
  'canarias/nacimiento-adopcion-hijos': fija(en(
    [[2022, 2023], [fx('h1', 'Primer o segundo hijo', 240), fx('h3', 'Tercer hijo', 480), fx('h4', 'Cuarto hijo', 720), fx('h5', 'Quinto hijo o posterior', 840), no('discapacidad', 'El hijo tiene una discapacidad del 65 % o más')]],
    [[2024, 2025], [fx('h1', 'Primer o segundo hijo', 265), fx('h3', 'Tercer hijo', 530), fx('h4', 'Cuarto hijo', 796), fx('h5', 'Quinto hijo o posterior', 928), no('discapacidad', 'El hijo tiene una discapacidad del 65 % o más')]]), { reparto: 'importe', nota: UN_HIJO }),
  'cantabria/nacimiento-adopcion-hijos': fija(en([[2022], fijo(150)], [[2023], fijo(100)], [[2024, 2025], fijo(1400)]), { unidad: 'Hijos por los que te toca ese año', reparto: 'importe' }),
  'castilla-la-mancha/nacimiento-adopcion-hijos': fija(en([TODOS, [fx('uno', 'Parto o adopción de un hijo', 100), fx('dos', 'De dos hijos a la vez', 500), fx('tres', 'De tres o más a la vez', 900)]]), { reparto: 'importe', nota: 'La cuenta es por un solo parto o adopción.' }),
  'castilla-y-leon/nacimiento-adopcion-hijos': fija(en([TODOS, [...orden(1010, 1475, 2351),
    fx('r1', 'Primer hijo, en un municipio pequeño', 1420), fx('r2', 'Segundo hijo, en un municipio pequeño', 2070), fx('r3', 'Tercer hijo o posterior, en un municipio pequeño', 3300), no('discapacidad', 'El hijo tiene una discapacidad del 33 % o más')]]), { reparto: 'importe', nota: `${UN_HIJO} Si estáis casados, os toca la mitad a cada uno aunque solo uno tenga derecho.` }),
  'castilla-y-leon/gastos-adopcion': fija(en([TODOS, [fx('nacional', 'Adopción nacional', 784), fx('internacional', 'Adopción internacional', 3625)]]), { unidad: 'Adopciones de ese año', reparto: 'importe' }),
  'cataluna/nacimiento-adopcion-hijo': { ...CATALUNA_NACIMIENTO, anios: en([[2022, 2023], CATALUNA_NACIMIENTO.anios[2022]!]) },
  'cataluna/nacimiento-adopcion-hijo-hija': { ...CATALUNA_NACIMIENTO, anios: en([[2024], CATALUNA_NACIMIENTO.anios[2024]!]) },
  'cataluna/nacimiento-adopcion-hijo-hija-acogimiento-familiar': { ...CATALUNA_NACIMIENTO, anios: en([[2025], CATALUNA_NACIMIENTO.anios[2025]!]) },
  'comunitat-valenciana/nacimiento-adopcion-acogimiento-familiar': fija(en([[2022, 2023, 2024], fijo(300)]), { unidad: 'Hijos por los que te toca ese año', reparto: 'importe', condiciones: [RENTA_CV] }),
  'comunitat-valenciana/nacimiento-adopcion-delegacion-guarda-acogimiento-familiar': fija(en([[2025], [...orden(600, 750, 900).map((c) => ({ ...c, nombre: `${c.nombre}, de 2025` })), fx('antes', 'Hijo de 2023 o 2024', 300)]]), { reparto: 'importe', condiciones: [RENTA_CV, DESPOBLACION_CV], nota: 'La cuenta es por un solo hijo.' }),
  'comunitat-valenciana/nacimiento-adopcion-multiples': fija(en([TODOS, fijo(246)]), { reparto: 'importe', condiciones: [RENTA_CV, DESPOBLACION_CV] }),
  'extremadura/partos-multiples': fija(en([TODOS, fijo(300)]), { unidad: 'Hijos nacidos en ese parto múltiple', reparto: 'importe' }),
  'illes-balears/nacimiento': fija(en([DESDE23, BALEARES_HIJO]), { reparto: 'importe', condiciones: ['Hay límites de renta: si los pasas puede quedarse en la mitad, o en nada en 2023.'], nota: UN_HIJO }),
  'illes-balears/adopcion': fija(en([DESDE23, BALEARES_HIJO]), { reparto: 'importe', nota: UN_HIJO }),
  'la-rioja/nacimiento-adopcion-hijos': fija(en([TODOS, orden(600, 750, 900)]), { reparto: 'importe', nota: UN_HIJO }),
  'murcia/nacimiento-adopcion': fija(en([TODOS, orden(100, 200, 300)]), { reparto: 'importe', nota: UN_HIJO }),

  // ------------------------------------------ Familia numerosa y monoparental
  'andalucia/familia-numerosa': fija(en([TODOS, [fx('general', 'Categoría general', 200), fx('especial', 'Categoría especial', 400)]]), { reparto: 'importe' }),
  'asturias/familias-numerosas': fija(en(
    [[2022], [fx('general', 'Categoría general', 1000), fx('especial', 'Categoría especial', 2000)]],
    [DESDE23, [fx('general', 'Categoría general, o dos hijos', 1000), fx('especial', 'Categoría especial', 2000)]]), { reparto: 'importe' }),
  'canarias/familia-numerosa': fija(en(
    [[2022, 2023], [fx('general', 'Categoría general', 540), fx('especial', 'Categoría especial', 720), fx('generald', 'General, con discapacidad del 65 % en la familia', 1200), fx('especiald', 'Especial, con discapacidad del 65 % en la familia', 1320)]],
    [[2024, 2025], [fx('general', 'Categoría general', 597), fx('especial', 'Categoría especial', 796), fx('generald', 'General, con discapacidad del 65 % en la familia', 1326), fx('especiald', 'Especial, con discapacidad del 65 % en la familia', 1459)]]), { reparto: 'importe' }),
  'castilla-la-mancha/familia-numerosa': fija(en([TODOS, [fx('general', 'Categoría general', 200), fx('especial', 'Categoría especial', 400), fx('generald', 'General, con discapacidad del 65 % en la familia', 300), fx('especiald', 'Especial, con discapacidad del 65 % en la familia', 900)]]), { reparto: 'importe' }),
  'castilla-y-leon/familia-numerosa': fija(en(
    [[2022], [fx('general', 'Hasta tres descendientes', 500), fx('discapacidad', 'Hasta tres, con discapacidad del 65 % en la familia', 1000), no('mas', 'Cuatro o más descendientes')]],
    [DESDE23, [fx('general', 'Hasta tres descendientes', 600), fx('d4', 'Cuatro descendientes', 1500), fx('d5', 'Cinco descendientes', 2500), no('mas', 'Seis o más, o discapacidad del 65 % en la familia')]]), { reparto: 'importe', nota: 'Si estáis casados, puede tocaros la mitad a cada uno aunque solo uno tenga derecho.' }),
  'comunitat-valenciana/familia-numerosa-monoparental': fija(en([TODOS, [fx('general', 'Categoría general', 330), fx('especial', 'Categoría especial', 660)]]), { reparto: 'importe', condiciones: [RENTA_CV_FAMILIA] }),
  'galicia/familia-numerosa': fija(en(
    [[2022], [fx('general', 'Categoría general', 250), fx('especial', 'Categoría especial', 400), no('discapacidad', 'Discapacidad del 65 % o más en la familia')]],
    [DESDE23, [fx('general', 'Hasta dos hijos, categoría general', 250), fx('especial', 'Hasta dos hijos, categoría especial', 400), no('mas', 'Más de dos hijos, o discapacidad del 65 % en la familia')]]), { reparto: 'importe' }),
  'asturias/familias-monoparentales': fija(en([TODOS, fijo(500)])),
  'canarias/familias-monoparentales': fija(en([[2022, 2023], fijo(120)], [[2024, 2025], fijo(133)])),
  'cantabria/familias-monoparentales': fija(en([[2022], fijo(300)], [DESDE23, fijo(200)])),
  'castilla-la-mancha/familia-monoparental': fija(en([TODOS, fijo(200)])),
  'murcia/familia-monoparental': fija(en([[2024, 2025], fijo(303)])),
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
];
/** Chocan en unos años y en otros no. */
export const SOLO_EN: Record<string, readonly Anio[]> = {
  'cantabria/cuidado-familiares': [2024, 2025],
  'canarias/gastos-derivados-adecuacion-inmueble-destino-arrendamiento': [2024, 2025],
  'galicia/familias-dos-hijos-hijas': [2023, 2024, 2025],
  'galicia/obras-mejora-eficiencia-energetica-edificios-viviendas': [2025],
  'galicia/adquisicion-rehabilitacion-viviendas-proyectos-aldeas-modelo': [2025],
};
export const chocan = (a: string, b: string, anio: Anio) => a !== b && INCOMPATIBLES.some((g) => g.includes(a) && g.includes(b)) && [a, b].every((x) => SOLO_EN[x]?.includes(anio) ?? true);
