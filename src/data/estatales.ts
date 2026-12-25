// Deducciones estatales: valen en toda España, salvo País Vasco y Navarra, que tienen su propio IRPF.
// Mismas normas que madrid.ts: una regla por año, leída en el manual de ese año.
// Hacienda reparte cada una en varias páginas: `url` es la principal y `tambien`, el resto.
import { AEAT, ANIOS, type Anio, type Limite } from './madrid.ts';
import { aclara, type Otra, type ReglaSimple } from './otras.ts';

type SinUrl = Omit<ReglaSimple, 'url' | 'tambien'>;
const reglas = (anios: readonly Anio[], paginas: (a: Anio) => string[], r: (a: Anio) => SinUrl) =>
  Object.fromEntries(anios.map((a) => {
    const [url, ...tambien] = paginas(a).map((p) => `${AEAT}irpf-${a}/${p}.html`);
    return [a, { ...r(a), url, tambien }];
  })) as Partial<Record<Anio, ReglaSimple>>;

const C16 = 'c16-deducciones-generales-cuota/';
const FAMILIA = 'c18-cuota-liquida-resultante-autoliquidacion/resultado-declaracion/';
const MATERNIDAD = `${FAMILIA}deduccion-maternidad-incremento-adicional-gastos-custodia/`;
const CARGO = `${FAMILIA}deducciones-familia-numerosa-personas-discapacidad-cargo/`;

const DEVUELVE = 'Puede salir a devolver aunque tu cuota sea cero.';
const MINIMO = 'Que tengas derecho al mínimo por descendientes por ese hijo. No vale por nietos ni por acogimientos temporales.';
const NO_COBRADA = 'Que no la cobraras ya mes a mes por adelantado.';

// ---------------------------------------------------- Familia y discapacidad
const porCargo = (propias: { cuantia: string; citas: string[]; condiciones: string[] }) =>
  reglas(ANIOS, () => [
    `${CARGO}cuantia-maxima-deducciones`,
    `${CARGO}requisitos-otras-condiciones-aplicacion-deducciones/general`,
    `${CARGO}requisitos-otras-condiciones-aplicacion-deducciones/particular-segun-situacion-familiar-que-deduccion`,
    `${CARGO}deducciones-que-incluye`,
    `${CARGO}incompatibilidades-deducciones`,
    `${CARGO}cesion-derecho-deduccion`,
    `${CARGO}abono-anticipado-deducciones/supuestos-requisitos`,
    `${CARGO}prorrateo-calculo-importe-limite-deducciones`,
  ], () => ({
    cuantia: propias.cuantia, limite: null, nota: DEVUELVE,
    citas: [
      ...propias.citas,
      'con independencia de que dicha cuota diferencial resulte positiva o negativa',
      'estén dados de alta en el régimen correspondiente de la Seguridad Social o mutualidad',
      'Los que perciban prestaciones contributivas y asistenciales del sistema de protección del desempleo',
      'Los que perciban pensiones abonadas por el Régimen General',
    ],
    condiciones: [
      'Que ese año trabajaras de alta, cobraras paro o un subsidio de desempleo, o tuvieras una pensión pública. No valen las ayudas a la dependencia ni un plan de pensiones. Cuentan solo los meses en que se cumple.',
      // TEAC 00/05409/2025, de 24-09-2026 (unificación de criterio). La ficha no lo dice y la DGT decía lo contrario.
      'También vale si cuidabas a un familiar dependiente con el convenio especial de la Seguridad Social para cuidadores no profesionales. Hacienda lo negaba, pero el Tribunal Económico-Administrativo Central lo aceptó en septiembre de 2026 (resolución 00/05409/2025): cítala si la pides.',
      ...propias.condiciones,
      NO_COBRADA,
    ],
  }));

// ------------------------------------------------------------------- Vivienda
const VIVIENDA = `${C16}deduccion-inversion-vivienda-habitual-regimen-transitorio/`;
const COMPRA = `${VIVIENDA}modalidades-deduccion/adquisicion-construc-rehabilitacion-ampliacion-vivienda-habitual/`;
const ALQUILER: Limite = { tipo: 'base', importe: 24107.2 };

// ----------------------------------------------------------- Energía y coche
const OBRAS = `${C16}deducciones-obras-mejora-eficiencia-energetica-viviendas/`;
const COCHE = `${C16}deducciones-adquisicion-vehiculos-electricos-puntos-recarga/`;
/** Último día para terminar las obras en la vivienda y tener el certificado, según el manual de cada año. */
const FIN_OBRAS: Record<Anio, number> = { 2022: 2023, 2023: 2024, 2024: 2024, 2025: 2025 };
/** Si la casa estaba aún por alquilar, último año para haberla alquilado. */
const FIN_ALQUILAR: Record<Anio, number> = { 2022: 2024, 2023: 2025, 2024: 2025, 2025: 2027 };

// ------------------------------------------------------------------ Donativos
const DONATIVOS = `${C16}deducciones-donativos-otras-aportaciones/`;
const MECENAZGO = `${DONATIVOS}donativos-realizados-entidades-incluidas/general-donativos-donaciones-entidades-beneficiarias-mecenazgo/`;
const INVERSION = `${C16}deduccion-inversion-empresas-nueva-reciente-creacion/`;

const una = (nombre: string, anios: Otra['anios'], desde: Anio = 2022): Otra => ({ nombre, duracion: 1, desde, menorDe: null, anios });

const DATOS = {
  maternidad: una('Maternidad', reglas(ANIOS, (a) => [
    `${MATERNIDAD}deduccion-maternidad/beneficiarios-hijos-que-derecho-aplicacion-deduccion`,
    `${MATERNIDAD}deduccion-maternidad/cuantia-limite-deduccion`,
    `${MATERNIDAD}deduccion-maternidad/abono-anticipado-deduccion-maternidad`,
    `${CARGO}deducciones-que-incluye`,
    ...(a === 2022 ? [`${MATERNIDAD}ampliacion-aplicacion-deduccion-maternidad`] : []),
  ], (a) => a === 2022 ? {
    cuantia: 'Hasta 1.200 € al año por hijo: 100 € por cada mes que cumplas', limite: null, nota: DEVUELVE,
    citas: ['Las mujeres con hijos menores de tres años', 'Que realicen una actividad por cuenta propia o ajena', 'es de 100 euros por cada mes del período impositivo', 'Hasta 1.200 euros anuales', 'desde el mes de su nacimiento hasta el mes anterior a aquel en que cumplan los tres años de edad'],
    condiciones: [
      MINIMO,
      'Que ese año trabajaras, por cuenta propia o ajena, y estuvieras de alta en la Seguridad Social o en una mutualidad. En 2022 no bastaba con cobrar el paro, salvo en casos como un ERTE, ni valía la excedencia voluntaria.',
      'No puede superar lo que se cotizó por ti ese año después de nacer el hijo.',
      NO_COBRADA,
    ],
  } : {
    cuantia: 'Hasta 1.200 € al año por hijo: 100 € por cada mes que cumplas', limite: null, nota: DEVUELVE,
    citas: ['Las mujeres con hijos menores de tres años', 'que en el momento del nacimiento del menor perciban prestaciones contributivas o asistenciales del sistema de protección de desempleo', 'con un período mínimo de 30 días cotizados', 'puede ser hasta 1.200 euros', 'hasta 1.350 euros anuales', '100 euros por cada mes', 'desde el mes de su nacimiento hasta el mes anterior a aquel en que cumplan los tres años de edad'],
    condiciones: [
      MINIMO,
      'Que al nacer el hijo estuvieras de alta en la Seguridad Social o en una mutualidad, o cobrando paro o un subsidio de desempleo. También vale si te diste de alta después y sumas 30 días cotizados: ese año el máximo sube a 1.350 €.',
      'Que ese año no cobrarais por ese hijo el complemento de ayuda para la infancia. Hay una excepción si ya lo teníais en 2022.',
      NO_COBRADA,
    ],
  })),
  guarderia: una('Guardería o escuela infantil', reglas(ANIOS, () => [
    `${MATERNIDAD}incremento-adicional-gastos-custodia-guarderias/requisitos-condiciones-aplicar-incremento-adicional`,
    `${MATERNIDAD}incremento-adicional-gastos-custodia-guarderias/cuantia-incremento-adicional`,
    `${MATERNIDAD}incremento-adicional-gastos-custodia-guarderias/limites-deduccion`,
    `${MATERNIDAD}incremento-adicional-gastos-custodia-guarderias/aplicacion-deduccion-declaracion-irpf`,
    `${MATERNIDAD}deduccion-maternidad/beneficiarios-hijos-que-derecho-aplicacion-deduccion`,
    `${CARGO}deducciones-que-incluye`,
  ], (a) => ({
    cuantia: 'Hasta 1.000 € al año por hijo, sin pasar de lo que pagaste', limite: null, nota: DEVUELVE,
    citas: ['hasta en 1.000 euros adicionales', 'guarderías o centros de educación infantil autorizados', 'Que su abono corresponda a gastos que se hayan producido por meses completos', 'El importe anual total del gasto efectivo no subvencionado', 'hasta el mes anterior a aquel en el que pueda comenzar el segundo ciclo de educación infantil'],
    condiciones: [
      'Que cumplas los requisitos de la deducción por maternidad ese año.',
      ...(a === 2022
        ? ['Que el centro estuviera autorizado. La ficha de 2022 pedía permiso de educación; según la de 2024, el Tribunal Supremo aclaró que a una guardería le basta con el permiso para abrir.', 'No puede superar lo que se cotizó por ti ese año después de nacer el hijo.']
        : ['Que el centro estuviera autorizado. A una guardería le basta con el permiso para abrir: lo aclaró el Tribunal Supremo.']),
      'Cuentan matrícula, asistencia y comida, por meses completos y sin las ayudas recibidas.',
      'Que no lo pagara tu empresa como parte exenta del sueldo.',
    ],
  }))),
  familiaNumerosa: una('Familia numerosa', porCargo({
    cuantia: 'Hasta 1.200 € al año, o 2.400 € si es de categoría especial. Más hasta 600 € por cada hijo que pase del mínimo',
    citas: ['Hasta 1.200 euros anuales por ser un ascendiente, o un hermano huérfano de padre y madre, que forme parte de una familia numerosa', 'hasta 2.400 euros anuales en el caso de familia numerosa de categoría especial', 'hasta en 600 euros anuales adicionales', 'el contribuyente deberá contar con el título de familia numerosa'],
    condiciones: [
      'Que seas el padre o la madre, o un hermano huérfano de ambos.',
      'Que tuvierais el título en vigor, o puedas demostrar de otra forma que lo cumplíais.',
      'Es una sola por familia: si os corresponde a varios, se reparte o se cede a uno.',
      'No se puede sumar a la de dos hijos a cargo sin pensión de alimentos.',
    ],
  })),
  discapacidadACargo: una('Familiar con discapacidad a cargo', porCargo({
    cuantia: 'Hasta 1.200 € al año por cada persona',
    citas: ['Hasta 1.200 euros anuales por cada descendiente con discapacidad', 'Hasta 1.200 euros anuales por cada ascendiente con discapacidad', 'Hasta 1.200 euros anuales por el cónyuge no separado legalmente con discapacidad', 'superiores a 8.000 euros'],
    condiciones: [
      'Que tenga reconocida la discapacidad.',
      'Si es un hijo o nieto, o un padre o abuelo: que tengas derecho al mínimo familiar por esa persona en tu declaración.',
      'Si es tu cónyuge: que no estéis separados legalmente, que sus rentas del año no pasaran de 8.000 € y que no dé derecho a esta deducción a otro familiar.',
      'Si os corresponde a varios por la misma persona, se reparte o se cede a uno.',
    ],
  })),
  dosHijosSinPension: una('Dos hijos a cargo sin pensión de alimentos', porCargo({
    cuantia: 'Hasta 1.200 € al año',
    citas: ['Hasta 1.200 euros anuales por ser un ascendiente separado legalmente, o sin vínculo matrimonial, con dos hijos', 'sin derecho a percibir anualidades por alimentos', 'cuando la guarda y custodia sea compartida el mínimo por descendiente se prorrateará entre ambos padres y no se tendrá derecho a aplicar esta deducción', 'son incompatibles entre sí'],
    condiciones: [
      'Que estés separado legalmente o sin casar, y los dos hijos vivieran solo contigo. Con custodia compartida no vale.',
      'Que no tuvieras derecho a pensión de alimentos por ellos, o puedas probar que no te la pagaban.',
      'No se puede sumar a la de familia numerosa.',
    ],
  })),
  viviendaAntes2013: una('Vivienda habitual comprada antes de 2013', reglas(ANIOS, () => [
    `${VIVIENDA}regimen-transitorio`,
    `${COMPRA}porcentajes-deduccion`,
    `${COMPRA}cantidades-satisfechas-derecho-deduccion-base-deducible`,
    `${COMPRA}otras-condiciones-aplicacion-deduccion`,
    `${VIVIENDA}condiciones-requisitos-caracter-general/concepto-vivienda-habitual`,
  ], (a) => ({
    cuantia: '7,5 % estatal y 7,5 % autonómico de lo pagado, contando como mucho 9.040 € al año', limite: null,
    citas: ['hubieran adquirido su vivienda habitual con anterioridad a 1 de enero de 2013', 'Inversión realizada en el ejercicio hasta 9.040 euros 7,5% 7,5%', 'a medida que se vaya devolviendo el principal del préstamo y se abonen, en su caso, los correspondientes intereses'],
    condiciones: [
      'Que siga siendo tu vivienda habitual. Cuentan el capital y los intereses del préstamo de la compra, y los gastos.',
      'Que ya aplicaras esta deducción por esa casa antes de 2013, o no pudieras porque aún no superabas lo deducido por una vivienda anterior.',
      aclara(a, 2024, 'si no la aplicaste antes de 2013, también vale si no tenías obligación de declarar o tu cuota íntegra era cero.'),
      'Que cuentes solo lo que pagaste tú, si la casa o el préstamo son de varias personas.',
      'En Cataluña el porcentaje autonómico puede ser mayor.',
    ],
  }))),
  alquilerAntes2015: una('Alquiler con contrato anterior a 2015', reglas(ANIOS, () => [
    `${C16}deduccion-alquiler-vivienda-habitual-regimen-transitorio`,
  ], () => ({
    cuantia: '10,05 % de lo pagado, contando como mucho 9.040 € al año. Con una base de más de 17.707,20 € cuenta menos', limite: ALQUILER,
    citas: ['10,05 por 100 de las cantidades satisfechas en el período impositivo por el alquiler de su vivienda habitual', 'siempre que su base imponible sea inferior a 24.107,20 euros anuales', '9.040 euros anuales, cuando la base imponible sea igual o inferior a 17.707,20 euros anuales', 'aunque no hubiera ejercitado tal derecho'],
    condiciones: [
      'Que siguieras en la misma vivienda. Un contrato nuevo sobre esa misma casa cuenta como continuación.',
      'Que pagaras ese alquiler antes de 2015 y ya entonces cumplieras los requisitos, aunque no la pidieras.',
      'Si el contrato está a nombre de varios, cuenta solo tu parte.',
    ],
  }))),
  obrasVivienda: una('Obras de eficiencia energética en tu vivienda', reglas(ANIOS, () => [
    `${OBRAS}cuadro-resumen-deducciones-obras-eficiencia-viviendas`,
    `${OBRAS}obras-que-reduzcan-consumo-energia-renovable/ambitos-temporal-subjetivo-objetivo-deduccion`,
    `${OBRAS}obras-que-reduzcan-consumo-energia-renovable/importe-deduccion-incompatibilidades`,
  ], (a) => ({
    cuantia: '20 % de lo pagado, contando como mucho 5.000 €, o 40 % contando como mucho 7.500 €, según la mejora', limite: null,
    citas: ['Porcentaje de deducción 20% 40% 60%', 'Base anual máxima por declaración 5.000 € 7.500 € 5.000 €', 'Reducción de al menos un 7%', 'Reducción de al menos un 30%', 'En el periodo impositivo en el que se expida el certificado de eficiencia energética', `expedido antes de 01.01.${FIN_OBRAS[a] + 1}`],
    condiciones: [
      'Que tengas dos certificados de eficiencia energética registrados, de antes y de después de las obras. El anterior no puede tener más de dos años al empezarlas.',
      'Para el 20 %: que la demanda de calefacción y refrigeración bajara al menos un 7 %.',
      'Para el 40 %: que el consumo de energía primaria no renovable bajara al menos un 30 %, o la vivienda pasara a letra A o B.',
      `Que la casa sea tuya y sea tu vivienda habitual, o la tuvieras alquilada como vivienda. Si aún la querías alquilar, tenía que estar alquilada antes del 31 de diciembre de ${FIN_ALQUILAR[a]}. No valen las segundas residencias.`,
      'Si la casa es de varios, cada uno cuenta lo que pagó, sin pasar de su parte de la casa.',
      'Que no fuera la construcción de una casa nueva, ni obras en garajes, trasteros, jardines o piscinas, ni en una parte que uses para tu negocio.',
      'Que no apliques por esas mismas obras la deducción por rehabilitar el edificio entero.',
      `Que las obras se pagaran desde el 6 de octubre de 2021 y el certificado final sea, como tarde, del 31 de diciembre de ${FIN_OBRAS[a]}.`,
      'Que no pagaras en efectivo. Hay que descontar las ayudas públicas. No cuentan las calderas de gas o gasóleo.',
    ],
  }))),
  obrasEdificio: una('Rehabilitación energética del edificio', reglas(ANIOS, () => [
    `${OBRAS}cuadro-resumen-deducciones-obras-eficiencia-viviendas`,
    `${OBRAS}obras-rehabilitacion-energetica-edificios/ambitos-temporal-subjetivo-objetivo-deduccion`,
    `${OBRAS}obras-rehabilitacion-energetica-edificios/importe-deduccion-incompatibilidades`,
  ], (a) => ({
    cuantia: '60 % de tu parte, contando como mucho 5.000 € al año y 15.000 € en total', limite: null,
    citas: ['Porcentaje de deducción 20% 40% 60%', 'Base anual máxima por declaración 5.000 € 7.500 € 5.000 €', 'exceder de 15.000 euros', 'el coeficiente de participación que el contribuyente tuviese en la misma', 'en los cuatro ejercicios siguientes'],
    condiciones: [
      'Que tu vivienda sea tuya en propiedad y las obras fueran en todo el edificio o en un bloque completo, sobre todo de viviendas.',
      'Que haya dos certificados de eficiencia energética del edificio, registrados. El de antes, de no más de dos años al empezar las obras. El de después, emitido antes de acabar ese año. Si salió más tarde, mira la renta del año en que se emitió.',
      'Que el consumo de energía primaria no renovable del edificio bajara al menos un 30 %, o pasara a letra A o B.',
      'Si lo pagó la comunidad de propietarios: cuenta lo que te toca por tu coeficiente. Pide el dato al administrador.',
      'Que las obras se pagaran desde el 6 de octubre de 2021 y no en efectivo. Hay que descontar las ayudas públicas.',
      `Si pagaste más de 5.000 €, lo que sobra se puede deducir en los cuatro años siguientes${a === 2025 ? '' : ': mira también las rentas posteriores'}.`,
    ],
  }))),
  cocheElectrico: una('Compra de coche o moto eléctricos', reglas([2023, 2024, 2025], (a) => a === 2023 ? [
    `${COCHE}deduccion-adquisicion-vehiculos-electricos/requisitos-condiciones-aplicacion-deduccion`,
    `${COCHE}ejemplo-deduccion-adquisicion-vehiculos-electricos-recarga`,
  ] : [
    `${COCHE}deduccion-adquisicion-vehiculos-electricos/requisitos-condiciones-aplicacion-deduccion`,
    `${COCHE}deduccion-adquisicion-vehiculos-electricos/ambito-temporal-objeto-periodo-que-deduccion`,
    `${COCHE}cuadro-resumen-deducciones-adquisicion-vehiculos-recarga`,
  ], (a) => ({
    cuantia: '15 % del precio, contando como mucho 20.000 €', limite: null,
    citas: ['Ha de ser vehículo nuevo y no podrá estar afecto a una actividad económica', 'El precio de venta del vehículo adquirido', ...(a === 2023 ? ['20.000', '15%'] : ['es el 15 por 100', 'será de 20.000 euros', 'desde el 30 de junio de 2023 hasta el 31 de diciembre de'])],
    condiciones: [
      'Que lo compraras desde el 30 de junio de 2023, nuevo y para uso particular. También valen algunos híbridos enchufables.',
      aclara(a, 2024, 'tiene que estar matriculado a tu nombre. Si diste una señal de al menos el 25 %, se aplica el año en que la pagaste.'),
      'Que el modelo esté en la lista del IDAE y no pase del precio máximo de la ficha.',
      'Hay que descontar las ayudas públicas, como el MOVES. Solo vale para un vehículo.',
    ],
  })), 2023),
  puntoRecarga: una('Instalación de un punto de recarga', reglas([2023, 2024, 2025], () => [
    `${COCHE}deduccion-instalacion-infraestructura-recarga`,
  ], (a) => ({
    cuantia: '15 % de lo pagado, contando como mucho 4.000 €', limite: null,
    citas: ['La instalación debe realizarse en un inmueble de propiedad del contribuyente', 'es el 15 por 100 de las cantidades satisfechas', '4.000 euros', 'La deducción se practicará en el periodo impositivo en el que finalice la instalación', 'cantidades satisfechas mediante entregas de dinero de curso legal'],
    condiciones: [
      'Que la plaza o la casa sea tuya, aunque esté en un garaje comunitario.',
      `Que pagaras desde el 30 de junio de 2023 y la instalación terminara en ${a}. No vale el pago en efectivo.`,
      'Que tengas los permisos de la instalación y no sea para una actividad económica.',
      'Hay que descontar las ayudas públicas.',
    ],
  })), 2023),
  donativosOng: una('Donativos a ONG, fundaciones y otras entidades', reglas(ANIOS, () => [
    `${MECENAZGO}porcentajes-deduccion`,
    `${MECENAZGO}entidades-beneficiarias-mecenazgo`,
    `${DONATIVOS}donativos-realizados-entidades-no-incluidas`,
    `${DONATIVOS}limite-aplicable`,
    `${DONATIVOS}requisitos-comunes-deducciones-donativos`,
  ], (a) => {
    const [tramo, resto, fiel] = a <= 2023 ? [150, 35, 40] : [250, 40, 45];
    return {
      cuantia: `80 % de los primeros ${tramo} € y ${resto} % del resto, o ${fiel} % si llevas años donando a la misma entidad`, limite: null,
      citas: [`${tramo} euros 80 Resto base de deducción ${resto} Tipo incrementado por reiteración de donaciones a una misma entidad ${fiel}`, 'Dan derecho a deducción del 10 por 100', 'el 10 por 100 de la base liquidable del ejercicio'],
      condiciones: [
        'Que la entidad esté acogida a la Ley 49/2002, como la mayoría de ONG grandes, Cruz Roja o la Iglesia católica. En otras fundaciones y asociaciones de utilidad pública es el 10 %.',
        'Que tengas el certificado de la entidad. Pídeselo si no lo encuentras.',
        'En general, solo cuenta lo donado hasta el 10 % de tu base liquidable.',
        'Que esa donación no apareciera ya en tu borrador: muchas entidades informan a Hacienda.',
      ],
    };
  })),
  partidos: una('Cuotas y aportaciones a partidos políticos', reglas(ANIOS, () => [
    `${DONATIVOS}aportaciones-partidos-politicos`,
    `${DONATIVOS}requisitos-comunes-deducciones-donativos`,
  ], () => ({
    cuantia: '20 % de lo aportado, contando como mucho 600 € al año', limite: null,
    citas: ['deducción del 20 por 100 las cuotas de afiliación y las aportaciones a Partidos Políticos', 'La base máxima de esta deducción será de 600 euros anuales'],
    condiciones: ['Que tengas el justificante de las cuotas o aportaciones.'],
  }))),
  empresaNuevaEstatal: una('Inversión en empresas de nueva o reciente creación', reglas(ANIOS, () => [
    `${INVERSION}requisitos-condiciones-aplicacion`,
    `${INVERSION}objeto-base-maxima-porcentaje-deduccion`,
    `${INVERSION}limite-deduccion-comprobacion-situacion-patrimonial`,
  ], (a) => ({
    cuantia: a === 2022 ? '30 % de lo invertido, contando como mucho 60.000 € al año' : '50 % de lo invertido, contando como mucho 100.000 € al año', limite: null,
    citas: [a === 2022 ? 'es el 30 por 100' : 'es el 50 por 100', a === 2022 ? 'es de 60.000 euros anuales' : 'de 100.000 euros anuales', 'superior al 40 por 100 del capital social', 'por un plazo superior a tres años e inferior a doce años', 'no podrá ser superior a 400.000 euros', 'No formará parte de la base de deducción las cantidades satisfechas por la suscripción de acciones o participaciones cuando respecto de tales cantidades el contribuyente practique una deducción establecida por la Comunidad Autónoma'],
    condiciones: [
      `Que entraras al crearse la sociedad o en una ampliación de capital de los ${a === 2022 ? 'tres' : 'cinco'} años siguientes${a === 2022 ? '' : ' (siete si es una empresa emergente)'}.`,
      'Que mantengas las participaciones más de tres años y menos de doce, y no pases, con tu familia, del 40 % del capital.',
      'Que la sociedad no cotice, tenga actividad real y sus fondos propios no pasaran de 400.000 € al empezar el año.',
      'Que tengas el certificado de la sociedad.',
      'Por el mismo dinero no se puede sumar a la deducción de tu comunidad.',
    ],
  }))),
  sueldoBajo: una('Sueldos de menos de 18.276 €', reglas([2025], () => [
    'c18-cuota-liquida-resultante-autoliquidacion/deducciones-cuota-liquida-total/deduccion-obtencion-rendimientos-trabajo',
  ], () => ({
    cuantia: 'Hasta 340 €. Baja poco a poco si cobraste más de 16.576 €', limite: null,
    citas: ['inferiores a 18.276 euros', '340 euros anuales', 'Entre 16.576 euros y 18.276 euros anuales', 'superiores a 6.500 euros', 'no podrá exceder de la parte de la suma de las cuotas íntegras'],
    condiciones: [
      'Que tu sueldo bruto del año fuera de menos de 18.276 €. No cuentan aquí las pensiones ni el paro: tiene que venir de un trabajo.',
      'Que el resto de tus rentas no pasara de 6.500 €.',
      // Diccionario de datos de Renta 2025 (AEAT): bloque RDTOTRABAJO, aparte de la casilla 0003.
      'Puede no salir sola en Renta WEB: la casilla 0414 tiene su propio apartado, donde se indica qué parte del sueldo viene de un trabajo. Mira si está rellenado.',
      'No puede superar la parte de la cuota que corresponde a tu sueldo: si no pagabas IRPF, no hay nada que recuperar.',
    ],
  })), 2025),
} satisfies Record<string, Otra>;

export type EstatalId = keyof typeof DATOS;
export const ESTATALES: Record<EstatalId, Otra> = DATOS;
