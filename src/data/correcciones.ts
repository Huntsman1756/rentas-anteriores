import type { Anio } from './madrid.ts';

/** Errores de reglas ya corregidos, con el efecto que tenían. Se añade uno por cada error confirmado: no se borran. */
export interface Correccion {
  /** Día en que se corrigió. */
  fecha: string;
  /** Deducción: la clave de las reglas. */
  regla: string;
  anios: Anio[];
  /** faltaba: no salía a quien podía tener derecho · sobraba: salía o daba dinero de más · menos: la cuenta se quedaba corta. */
  efecto: 'faltaba' | 'sobraba' | 'menos';
  texto: string;
}
export const EFECTO: Record<Correccion['efecto'], string> = {
  faltaba: 'Podía no salirte',
  sobraba: 'Podía salirte de más',
  menos: 'La cuenta se quedaba corta',
};

const TODOS: Anio[] = [2022, 2023, 2024, 2025];
const HOY = '2026-12-26';
const c = (regla: string, anios: Anio[], efecto: Correccion['efecto'], texto: string): Correccion => ({ fecha: HOY, regla, anios, efecto, texto });

export const CORRECCIONES: Correccion[] = [
  // No salían
  c('cantabria/cuidado-familiares', TODOS, 'faltaba', 'No salía por tener un hijo menor de 3 años, solo por ascendientes o por discapacidad. Desde 2023, un menor de 3 o un mayor de 70 con discapacidad del 65 % cuenta dos veces.'),
  c('cantabria/residencia-habitual-municipio-afectado-riesgo-despoblamiento', [2025], 'faltaba', 'En conjunta se descartaba por tu edad, aunque la cumpliera tu cónyuge. Ahora pasa a «por aclarar». Se ha cambiado igual en todas las que tienen límite de edad.'),
  c('cataluna/donativos-entidades-que-fomentan-investigacion', TODOS, 'faltaba', 'No salía si solo marcabas donaciones a cultura o investigación.'),
  c('galicia/ayudas-recibidas-personas-afectadas-talidomida-1985', [2023, 2024], 'faltaba', 'La ficha de 2025 dice que vale desde 2023 y da la casilla en la que se pide. Solo salía en 2025.'),
  c('la-rioja/enfermedad-celiaca-diagnosticada', [2025], 'faltaba', 'Solo salía si marcabas gastos médicos. Ahora se pregunta aparte, también en Andalucía y Asturias.'),
  // Salían de más
  c('canarias/alza-precios', [2022, 2023], 'sobraba', 'El límite es «inferior a»: con la cifra exacta ya no hay derecho.'),
  c('canarias/inversion-vivienda-habitual', TODOS, 'sobraba', 'El límite es «inferior a»: con la cifra exacta ya no hay derecho.'),
  c('canarias/trasladar-residencia-habitual-otra-isla-ae', TODOS, 'sobraba', 'No se aplicaba el límite de renta. Es el del año del traslado, también para el año siguiente.'),
  c('canarias/familiares-dependientes-discapacidad', [2022, 2023], 'sobraba', 'No se aplicaba el límite de renta.'),
  c('castilla-la-mancha/compensar-efectos-inflacion', [2022], 'sobraba', 'El límite es «inferior a 30.000 €»: con la cifra exacta ya no hay derecho.'),
  c('comunitat-valenciana/contribuyentes-dos-descendientes', TODOS, 'sobraba', 'No se descartaba con más de 30.000 € de base imponible.'),
  c('comunitat-valenciana/cantidades-satisfechas-tratamientos-fertilidad', TODOS, 'sobraba', 'Salía a menores de 40 años.'),
  c('comunitat-valenciana/nacimiento-adopcion-acogimiento-familiar', [2023, 2024], 'sobraba', 'Los dos años siguientes son para el nacimiento y la adopción. También se ofrecían por un acogimiento que ya había terminado.'),
  c('comunitat-valenciana/arrendamiento-pago-cesion-uso-vivienda-habitual', [2023, 2024, 2025], 'sobraba', 'La cuenta avisaba de que baja con la renta, pero no lo restaba. Si copias tu base liquidable, ahora se aplica la rebaja exacta y el tope, aquí y en todas las valencianas que los tienen.'),
  c('extremadura/intereses-financiacion-ajena', TODOS, 'sobraba', 'No se descartaba por tener 36 años o más.'),
  c('galicia/alquiler-vivienda-habitual', TODOS, 'sobraba', 'No se descartaba, en individual, por tener 36 años o más.'),
  c('la-rioja/arrendamiento-vivienda-habitual-menores-36-anos', TODOS, 'sobraba', 'No se descartaba, en individual, por tener 36 años o más.'),
  c('castilla-y-leon/adquisicion-rehabilitacion-vivienda-jovenes-nucleos-rurales', TODOS, 'sobraba', 'No se descartaba por tener 36 años o más.'),
  c('galicia/adquisicion-libros-texto-material-escolar', [2025], 'sobraba', 'El material escolar solo cuenta hasta 300 €. Se sumaba entero, como los libros.'),
  c('galicia/gastos-dirigidos-uso-nuevas-tecnologias-gallegos', TODOS, 'sobraba', 'En gananciales, el máximo de cada cónyuge es de 50 €. La cuenta daba 100 €.'),
  c('murcia/gastos-acceso-internet', [2024, 2025], 'sobraba', 'El máximo de 300 € se reparte entre quienes tienen derecho en la misma casa.'),
  c('murcia/gastos-adquisicion-vehiculos-electricos', [2025], 'sobraba', 'Desde 60.000 € exactos (95.000 € en conjunta) ya no hay derecho.'),
  c('murcia/inversion-instalaciones-recursos-energeticos-renovables', [2025], 'sobraba', 'Desde 60.000 € exactos (95.000 € en conjunta) ya no hay derecho.'),
  c('murcia/gastos-ensenanza-idiomas', [2025], 'sobraba', 'El límite es «inferior a»: con la cifra exacta ya no hay derecho.'),
  c('murcia/inversion-vivienda-habitual-jovenes-edad-anos', TODOS, 'sobraba', 'El límite es «inferior a»: con la cifra exacta ya no hay derecho.'),
  // Se quedaban cortas
  c('andalucia/asistencia-personas-discapacidad', TODOS, 'menos', 'Ya se puede sumar el 20 % de las cuotas de la empleada, hasta 500 €.'),
  c('andalucia/nacimiento-adopcion-acogimiento', TODOS, 'menos', 'Ya se suman 200 € por hijo en partos, adopciones y acogimientos múltiples.'),
  c('canarias/familiares-dependientes-discapacidad', [2024, 2025], 'menos', 'Ya se puede sumar el 20 % de las cuotas de la empleada, hasta 500 €.'),
  c('galicia/obras-mejora-eficiencia-energetica-edificios-viviendas', TODOS, 'menos', 'Ya se puede sumar el coste del certificado y su registro, hasta 150 €.'),
  // Al comparar con Renta WEB Open
  c('galicia/alquiler-vivienda-habitual', TODOS, 'menos', 'Con una discapacidad del 33 % o más se duplica también el porcentaje, no solo el máximo.'),
  c('comunitat-valenciana/obras-conservacion-mejora-calidad-sostenibilidad___', TODOS, 'menos', 'Con una renta intermedia baja el máximo, no la deducción entera. La cuenta restaba de más si habías gastado menos del máximo.'),
  c('comunitat-valenciana/adquisicion-vehiculos-nuevos-pertenecientes-categorias-2020', TODOS, 'menos', 'Con una renta intermedia baja el máximo, no la deducción entera, igual que en las obras.'),
  c('illes-balears/nacimiento', [2024, 2025], 'sobraba', 'Si tu base imponible pasa del límite, toca la mitad. La cuenta lo avisaba, pero daba el importe entero.'),
  c('illes-balears/ocupacion-plazas-declaradas-dificil-cobertura-balears', [2024, 2025], 'faltaba', 'La pregunta no nombraba a policías y guardias civiles, que tienen derecho sin cobrar el complemento. Ya se calcula también para ellos.'),
  c('castilla-y-leon/nacimiento-adopcion-hijos', TODOS, 'menos', 'Ya se calculan dos hijos a la vez, y el doble si el hijo tiene una discapacidad del 33 % o más.'),
  c('castilla-y-leon/partos-adopciones-multiples', TODOS, 'menos', 'Ya se calcula el año del parto o la adopción de dos hijos: la mitad de lo que toca por nacimiento.'),
  c('extremadura/destinada-enfermos-esclerosis-lateral-amiotrofica-familiares', [2025], 'menos', 'Ya se suman los 2.000 € por tener ELA y los 2.000 € por un familiar.'),
  c('la-rioja/nacimiento-adopcion-hijos', TODOS, 'menos', 'Ya se calculan dos hijos a la vez, con los 60 € más por cada uno.'),
];
