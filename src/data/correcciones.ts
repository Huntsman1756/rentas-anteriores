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
  c('comunitat-valenciana/nacimiento-adopcion-acogimiento-familiar', [2022, 2023, 2024], 'sobraba', 'Los dos años siguientes son para el nacimiento y la adopción. También se ofrecían por un acogimiento que ya había terminado. Además, la cuenta no avisaba de que un acogimiento se cobra solo por los días que duró.'),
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
  // Al releer las fichas de la Comunitat Valenciana y de 2022 a 2024
  c('comunitat-valenciana/aportaciones-fondos-propios-entidades-que-economicas', [2024, 2025], 'faltaba', 'Solo salía si marcabas que te afectó una catástrofe. Quien debe estar en la zona es la empresa, no quien invierte.'),
  c('comunitat-valenciana/nacimiento-adopcion-acogimiento-delegacion-guarda-discapacidad', [2025], 'faltaba', 'No salía por acoger a un menor con discapacidad, solo por nacimiento o adopción.'),
  c('murcia/gastos-ensenanza-idiomas', [2024], 'faltaba', 'En 2024 el límite es «no supere»: con 20.000 € exactos sí hay derecho, o con 40.000 € en conjunta.'),
  c('comunitat-valenciana/arrendamiento-vivienda-habitual', [2022], 'faltaba', 'El requisito parecía excluir a quien tiene solo una parte de otra vivienda a menos de 50 km. Solo excluye tenerla entera.'),
  c('comunitat-valenciana/arrendamiento-pago-cesion-uso-vivienda-habitual', [2024, 2025], 'faltaba', 'El requisito parecía excluir a quien tiene solo una parte de otra vivienda a menos de 50 km. Solo excluye tenerla entera.'),
  c('comunitat-valenciana/nacimiento-adopcion-delegacion-guarda-acogimiento-familiar', [2025], 'faltaba', 'El requisito pedía más de 183 días en cualquier acogimiento. Solo se piden para cobrar el importe de segundo o de tercero.'),
  c('comunitat-valenciana/residir-habitualmente-municipio-riesgo-despoblamiento', [2022, 2023, 2024], 'sobraba', 'El aviso de que un mismo hijo no cuenta a la vez aquí y en la de nacimiento decía que era solo en 2025. Vale en los cuatro años.'),
  c('comunitat-valenciana/ascendientes-mayores-75-anos-mayores-discapacidad', TODOS, 'sobraba', 'Faltaba decir que un hijo con derecho va antes que un nieto.'),
  c('comunitat-valenciana/cantidades-satisfechas-determinados-gastos-salud', [2023, 2024], 'sobraba', 'La cuenta pedía el precio de las gafas. Esos años cuentan los cristales, no la montura.'),
  c('comunitat-valenciana/cantidades-invertidas-instalaciones-autoconsumo-generacion-termica', [2023, 2024, 2025], 'menos', 'El máximo se reparte según lo que pagó cada persona. Si lo pagó todo una, es entero para ella.'),
  c('castilla-y-leon/alquiler-vivienda-habitual-jovenes', TODOS, 'menos', 'Las ayudas al alquiler se restaban de lo pagado antes de aplicar el porcentaje. Solo limitan el resultado. Si la habías anotado, escribe ahora el alquiler entero y las ayudas aparte.'),
  c('cantabria/nacimiento-adopcion-hijos', [2024, 2025], 'sobraba', 'En individual toca la mitad aunque el otro progenitor no tenga derecho. La cuenta no lo decía.'),
  c('cantabria/gastos-educacion', [2024, 2025], 'sobraba', 'En individual toca la mitad aunque el otro progenitor no tenga derecho. La cuenta no lo decía.'),
  c('murcia/gastos-adquisicion-material-escolar-libros-texto', TODOS, 'menos', 'La beca se resta hijo por hijo: lo que le sobra a uno no quita nada a otro.'),
  c('canarias/donaciones-finalidad-ecologica', [2022, 2023, 2024], 'sobraba', 'La nota decía que en conjunta el máximo es por persona. Eso es solo desde 2025.'),
  c('canarias/donaciones-rehabilitacion-conservacion-patrimonio-historico-canarias', [2022, 2023, 2024], 'sobraba', 'La nota decía que en conjunta el máximo es por persona. Eso es solo desde 2025.'),
  c('canarias/gasto-enfermedad', TODOS, 'sobraba', 'La nota decía que en conjunta el máximo es por persona. Solo lo es el de 150 € para rentas altas, desde 2024.'),
  // Al comparar con Renta WEB Open los casos de 2022 a 2024
  c('cataluna/alquiler-vivienda-habitual', [2022, 2023], 'menos', 'En conjunta el máximo es de 600 €, igual que en 2024. La cuenta daba 300 €. Si la habías anotado, elige otra vez tu caso.'),
  c('andalucia/contribuyentes-discapacidad', [2022, 2023, 2024], 'faltaba', 'No salía por el cónyuge ni por un hijo con discapacidad en declaración conjunta. Por el hijo se sumaba a la de asistencia.'),
  c('andalucia/contribuyentes-discapacidad', [2025], 'menos', 'Tampoco salía por el cónyuge con discapacidad en declaración conjunta.'),
  c('canarias/inversion-vivienda-habitual', [2022, 2023], 'menos', 'No se calculaba. El máximo es el de la deducción estatal: 9.040 € al año.'),
  c('castilla-y-leon/familia-numerosa', [2022], 'menos', 'No se calculaba con cuatro o más descendientes: son 820 € más por cada uno a partir del cuarto.'),
  c('galicia/familia-numerosa', [2023, 2024, 2025], 'menos', 'No se calculaba con más de dos hijos: hay 250 € más por cada uno a partir del tercero.'),
];
