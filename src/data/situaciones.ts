// Preguntas en lenguaje de la calle. Cada situación se traduce a datos del motor en lib/respuestas.ts.
import type { Gasto } from '../lib/motor.ts';
import { ESTATALES, type EstatalId } from './estatales.ts';
import { claves, idOtra, tributa, type Residencia, type Territorios } from './comunidades.ts';
import { ANIOS, type Anio } from './madrid.ts';
import type { OtraId } from './otras.ts';

export type Efecto =
  | { campo: 'alquiler' | 'hipoteca' | 'empleadaHogar' }
  | { gasto: Gasto }
  | { sucesos: (OtraId | EstatalId)[] }
  | { hijos: true }
  /** Solo activa deducciones de comunidades distintas de Madrid. */
  | { soloAutonomica: true };
export interface Situacion {
  id: string;
  texto: string;
  detalle?: string;
  /** Pregunta del paso de años. Las de `hijos` piden años de nacimiento en su lugar. */
  cuando?: string;
  /** Si solo pudo pasar algunos años. */
  anios?: Anio[];
  efecto: Efecto;
  /** Con qué nombre la buscan las deducciones de data/comunidades. */
  autonomica?: string;
}
export interface Grupo { titulo: string; situaciones: Situacion[] }

export const GRUPOS: Grupo[] = [
  {
    titulo: 'Tu casa',
    situaciones: [
      { id: 'alquiler', texto: 'Vivía de alquiler', cuando: '¿Qué años pagabas alquiler?', efecto: { campo: 'alquiler' }, autonomica: 'alquiler' },
      { id: 'hipoteca', texto: 'Pagaba una hipoteca antes de cumplir 30', detalle: 'De la casa en la que vivías', cuando: '¿Qué años pagabas esa hipoteca?', efecto: { campo: 'hipoteca' } },
      { id: 'variable', texto: 'Mi hipoteca era a tipo variable', detalle: 'De la casa en la que vivías', cuando: '¿Qué años pagabas la hipoteca variable?', efecto: { sucesos: ['hipotecaVariable'] } },
      { id: 'casaAntigua', texto: 'Pagaba una casa comprada antes de 2013', detalle: 'En la que seguías viviendo', cuando: '¿Qué años la pagabas?', efecto: { sucesos: ['viviendaAntes2013'] }, autonomica: 'casaAntigua' },
      { id: 'compraCasa', texto: 'Compré mi vivienda habitual', detalle: 'O seguía pagándola', cuando: '¿Qué años pagaste algo de la compra?', efecto: { soloAutonomica: true }, autonomica: 'compraCasa' },
      { id: 'hipotecaCasa', texto: 'Pagaba la hipoteca de mi casa', cuando: '¿Qué años la pagabas?', efecto: { soloAutonomica: true }, autonomica: 'hipoteca' },
      { id: 'dacion', texto: 'Entregué mi casa al banco', detalle: 'Dación en pago', cuando: '¿Qué años vivías de alquiler después?', efecto: { soloAutonomica: true }, autonomica: 'dacion' },
      { id: 'reforma', texto: 'Hice obras en mi vivienda', detalle: 'Reforma, rehabilitación o accesibilidad', cuando: '¿Qué años pagaste las obras?', efecto: { soloAutonomica: true }, autonomica: 'reforma' },
      { id: 'vivirPueblo', texto: 'Vivía en un pueblo pequeño', detalle: 'O en riesgo de despoblación', cuando: '¿Qué años vivías allí?', efecto: { soloAutonomica: true }, autonomica: 'vivirPueblo' },
      { id: 'alquilerAntiguo', texto: 'Seguía en un alquiler de antes de 2015', detalle: 'La misma casa, aunque renovaras el contrato', cuando: '¿Qué años seguías allí?', efecto: { sucesos: ['alquilerAntes2015'] } },
      { id: 'compraHijo', texto: 'Compré casa después de tener o adoptar un hijo', detalle: 'En los tres años siguientes', cuando: '¿Qué año compraste?', efecto: { sucesos: ['viviendaPorHijo'] } },
      { id: 'casero', texto: 'Alquilaba una vivienda mía y tuve gastos', detalle: 'Reparaciones, seguro, contrato o certificado energético', cuando: '¿Qué años tuviste gastos?', efecto: { sucesos: ['gastosCasero'] }, autonomica: 'casero' },
      { id: 'vacia', texto: 'Alquilé una vivienda mía que estaba vacía', detalle: 'Llevaba tiempo sin usarse', cuando: '¿Qué año firmaste el contrato?', efecto: { sucesos: ['viviendaVacia'] }, autonomica: 'vacia' },
      { id: 'mudanza', texto: 'Me mudé a un pueblo pequeño', detalle: 'O en riesgo de despoblación', cuando: '¿Qué año te mudaste?', efecto: { sucesos: ['mudanzaPueblo'] }, autonomica: 'mudanza' },
      { id: 'mudanzaTrabajo', texto: 'Me mudé por trabajo', cuando: '¿Qué año te mudaste?', efecto: { soloAutonomica: true }, autonomica: 'mudanzaTrabajo' },
      { id: 'compraPueblo', texto: 'Compré casa en un pueblo pequeño', detalle: 'O en riesgo de despoblación', cuando: '¿Qué año compraste?', efecto: { sucesos: ['compraPueblo'] }, autonomica: 'compraPueblo' },
    ],
  },
  {
    titulo: 'Tus hijos',
    situaciones: [
      { id: 'nacimiento', texto: 'Tuve o adopté un hijo', detalle: 'Entre 2019 y 2025', efecto: { hijos: true }, autonomica: 'nacimiento' },
      { id: 'guarderia', texto: 'Pagaba guardería o escuela infantil', detalle: 'De 0 a 3 años', cuando: '¿Qué años la pagabas?', efecto: { gasto: 'primerCiclo' }, autonomica: 'guarderia' },
      { id: 'colegio', texto: 'Pagaba un colegio privado', detalle: 'No concertado', cuando: '¿Qué años pagabas el colegio?', efecto: { gasto: 'privado' }, autonomica: 'colegio' },
      { id: 'idiomas', texto: 'Pagaba clases de idiomas a mis hijos', detalle: 'Durante el curso', cuando: '¿Qué años pagabas las clases?', efecto: { gasto: 'idiomas' }, autonomica: 'idiomas' },
      { id: 'uniforme', texto: 'Compré uniformes del colegio', cuando: '¿Qué años compraste uniformes?', efecto: { gasto: 'uniforme' }, autonomica: 'uniforme' },
      { id: 'libros', texto: 'Compré libros o material escolar', cuando: '¿Qué años los compraste?', efecto: { soloAutonomica: true }, autonomica: 'libros' },
      { id: 'fuera', texto: 'Un hijo estudiaba fuera de casa', detalle: 'Lejos de donde vivíais', cuando: '¿Qué años?', efecto: { soloAutonomica: true }, autonomica: 'fuera' },
      { id: 'hijosACargo', texto: 'Tenía hijos a mi cargo', detalle: 'Vivían contigo', cuando: '¿Qué años?', efecto: { soloAutonomica: true }, autonomica: 'hijosACargo' },
      { id: 'monoparental', texto: 'Éramos familia monoparental', cuando: '¿Qué años?', efecto: { soloAutonomica: true }, autonomica: 'sola' },
      { id: 'titulo', texto: 'Éramos familia numerosa', detalle: 'Con el título en vigor', cuando: '¿Qué años?', efecto: { sucesos: ['familiaNumerosa'] }, autonomica: 'titulo' },
      { id: 'sola', texto: 'Criaba a dos hijos sin el otro progenitor', detalle: 'Vivían solo contigo y sin pensión de alimentos', cuando: '¿Qué años?', efecto: { sucesos: ['dosHijosSinPension'] } },
      { id: 'numerosa', texto: 'Conseguí el título de familia numerosa', detalle: 'Por primera vez, o al pasar a categoría especial', cuando: '¿Qué año empezó a tener efecto?', efecto: { sucesos: ['familiaNumerosaNueva'] } },
      { id: 'dosHijos', texto: 'Tenía dos o más hijos y pocos ingresos', detalle: 'Hasta unos 24.000 € entre todos', cuando: '¿Qué años?', efecto: { sucesos: ['dosHijosPocosIngresos'] } },
      { id: 'adopcionInternacional', texto: 'Hice una adopción internacional', cuando: '¿Qué año fue la adopción?', efecto: { sucesos: ['adopcionInternacional'] }, autonomica: 'adopcionInternacional' },
    ],
  },
  {
    titulo: 'Personas a tu cargo',
    situaciones: [
      { id: 'empleada', texto: 'Tenía contratada a una persona empleada de hogar', detalle: 'Dada de alta en la Seguridad Social', cuando: '¿Qué años la tenías contratada?', efecto: { campo: 'empleadaHogar' }, autonomica: 'empleada' },
      { id: 'discapacidad', texto: 'Un familiar a mi cargo tenía una discapacidad', detalle: 'Hijo, padre, abuelo o cónyuge', cuando: '¿Qué años?', efecto: { sucesos: ['discapacidadACargo'] }, autonomica: 'discapacidad' },
      { id: 'ascendientes', texto: 'Mis padres o abuelos vivían a mi cargo', detalle: 'Mayores de 65 años o con discapacidad', cuando: '¿Qué años?', efecto: { sucesos: ['cuidadoAscendientes'] }, autonomica: 'ascendientes' },
      { id: 'acogerMenores', texto: 'Acogí a un menor', detalle: 'Acogimiento familiar', cuando: '¿Qué años?', efecto: { sucesos: ['acogimientoMenores'] }, autonomica: 'acogerMenores' },
      { id: 'acogerMayores', texto: 'Acogí en casa a una persona mayor o con discapacidad', detalle: 'Sin cobrar por ello', cuando: '¿Qué años?', efecto: { sucesos: ['acogimientoMayores'] }, autonomica: 'acogerMayores' },
      { id: 'discapacidadPropia', texto: 'Yo tenía una discapacidad reconocida', cuando: '¿Qué años?', efecto: { soloAutonomica: true }, autonomica: 'discapacidadPropia' },
      { id: 'mayor', texto: 'Tenía 65 años o más', cuando: '¿Qué años?', efecto: { soloAutonomica: true }, autonomica: 'mayor' },
      { id: 'viudedad', texto: 'Enviudé', cuando: '¿Qué año fue?', efecto: { soloAutonomica: true }, autonomica: 'viudedad' },
      { id: 'salud', texto: 'Pagué gastos médicos', detalle: 'Dentista, gafas, consultas o tratamientos', cuando: '¿Qué años?', efecto: { soloAutonomica: true }, autonomica: 'salud' },
    ],
  },
  {
    titulo: 'Energía y coche',
    situaciones: [
      { id: 'obras', texto: 'Hice obras para gastar menos energía', detalle: 'Ventanas, aislamiento, climatización… con certificado energético', cuando: '¿De qué año es el certificado de después de las obras?', efecto: { sucesos: ['obrasVivienda'] }, autonomica: 'obras' },
      { id: 'edificio', texto: 'Rehabilitaron mi edificio para gastar menos energía', detalle: 'Lo pagaste tú o tu comunidad de propietarios', cuando: '¿Qué años se pagaron las obras?', efecto: { sucesos: ['obrasEdificio'] } },
      { id: 'coche', texto: 'Compré un coche o una moto eléctricos', detalle: 'Nuevos', cuando: '¿Qué año?', anios: [2023, 2024, 2025], efecto: { sucesos: ['cocheElectrico'] }, autonomica: 'coche' },
      { id: 'recarga', texto: 'Instalé un punto de recarga', detalle: 'En una plaza o casa tuya', cuando: '¿Qué año terminó la instalación?', anios: [2023, 2024, 2025], efecto: { sucesos: ['puntoRecarga'] }, autonomica: 'recarga' },
      { id: 'bici', texto: 'Compré una bici o un patinete', cuando: '¿Qué año?', efecto: { soloAutonomica: true }, autonomica: 'bici' },
      { id: 'transporte', texto: 'Pagaba el abono de transporte', cuando: '¿Qué años?', efecto: { soloAutonomica: true }, autonomica: 'transporte' },
      { id: 'suministros', texto: 'Me afectó la subida de los precios', detalle: 'Luz, gas o cesta de la compra', cuando: '¿Qué años?', efecto: { soloAutonomica: true }, autonomica: 'suministros' },
      { id: 'internet', texto: 'Contraté internet en casa', cuando: '¿Qué año?', efecto: { soloAutonomica: true }, autonomica: 'internet' },
    ],
  },
  {
    titulo: 'Trabajo y estudios',
    situaciones: [
      { id: 'sueldo', texto: 'En 2025 cobré menos de 18.276 € de sueldo', detalle: 'Brutos, en todo el año', cuando: 'Tu sueldo de 2025', anios: [2025], efecto: { sucesos: ['sueldoBajo'] } },
      { id: 'autonomo', texto: 'Me hice autónomo', cuando: '¿Qué año te diste de alta?', efecto: { sucesos: ['primerAutonomo'] }, autonomica: 'autonomo' },
      { id: 'estudios', texto: 'Pagaba un préstamo para estudiar', detalle: 'Universidad o máster, míos o de mi familia', cuando: '¿Qué años lo pagabas?', efecto: { sucesos: ['prestamoEstudios'] }, autonomica: 'estudios' },
      { id: 'paro', texto: 'Estuve en paro o en un ERTE', cuando: '¿Qué años?', efecto: { soloAutonomica: true }, autonomica: 'paro' },
      { id: 'pocosIngresos', texto: 'Tenía ingresos bajos', cuando: '¿Qué años?', efecto: { soloAutonomica: true }, autonomica: 'pocosIngresos' },
    ],
  },
  {
    titulo: 'Donativos e inversiones',
    situaciones: [
      { id: 'ong', texto: 'Doné a una ONG, una fundación o la Iglesia', cuando: '¿Qué años donaste?', efecto: { sucesos: ['donativosOng'] }, autonomica: 'ong' },
      { id: 'donativos', texto: 'Doné a una fundación o club deportivo de Madrid', cuando: '¿Qué años donaste?', efecto: { sucesos: ['donativos'] } },
      { id: 'partido', texto: 'Aporté dinero a un partido político', detalle: 'También las cuotas de afiliado', cuando: '¿Qué años?', efecto: { sucesos: ['partidos'] } },
      { id: 'cultura', texto: 'Doné a cultura o ciencia, o cuidé un bien histórico', detalle: 'Museos, investigación, lenguas propias, patrimonio', cuando: '¿Qué años?', efecto: { soloAutonomica: true }, autonomica: 'cultura' },
      { id: 'ucrania', texto: 'Ayudé a personas refugiadas de Ucrania', cuando: '¿Qué años?', efecto: { soloAutonomica: true }, autonomica: 'ucrania' },
      { id: 'donarHijo', texto: 'Di dinero a un hijo para su casa', cuando: '¿Qué año?', efecto: { soloAutonomica: true }, autonomica: 'donarHijo' },
      { id: 'empresa', texto: 'Invertí en una empresa nueva', detalle: 'Entraste como socio o en una ampliación de capital', cuando: '¿Qué años invertiste?', efecto: { sucesos: ['empresaNueva', 'empresaNuevaEstatal'] }, autonomica: 'empresa' },
      { id: 'expansion', texto: 'Compré acciones de empresas en expansión', detalle: 'En su salida a bolsa o en una ampliación (BME Growth, antiguo MAB)', cuando: '¿Qué años compraste?', efecto: { sucesos: ['empresaExpansion'] }, autonomica: 'expansion' },
      { id: 'extranjero', texto: 'Llegué del extranjero e invertí', detalle: 'Tras varios años sin residir en España', cuando: '¿Qué año invertiste?', efecto: { sucesos: ['llegadaExtranjero'] }, autonomica: 'extranjero' },
    ],
  },
  {
    titulo: 'Y además',
    situaciones: [
      { id: 'deporte', texto: 'Hacía deporte o iba al gimnasio', cuando: '¿Qué años lo pagabas?', efecto: { soloAutonomica: true }, autonomica: 'deporte' },
      { id: 'mascota', texto: 'Tenía un animal en casa', detalle: 'Veterinario o adopción', cuando: '¿Qué años tuviste gastos?', efecto: { soloAutonomica: true }, autonomica: 'mascota' },
      { id: 'ayuda', texto: 'Recibí una ayuda de mi comunidad', cuando: '¿Qué años la recibiste?', efecto: { soloAutonomica: true }, autonomica: 'ayuda' },
      { id: 'catastrofe', texto: 'Me afectó una catástrofe', detalle: 'Volcán, inundación, incendio…', cuando: '¿Qué años?', efecto: { soloAutonomica: true }, autonomica: 'catastrofe' },
    ],
  },
];
export const SITUACIONES = GRUPOS.flatMap((g) => g.situaciones);

const deMadrid = ({ efecto: e }: Situacion) =>
  !('soloAutonomica' in e) && !('sucesos' in e && e.sucesos.every((s) => s in ESTATALES));
const estatal = ({ efecto: e }: Situacion) =>
  'hijos' in e || ('gasto' in e && e.gasto === 'primerCiclo') || ('sucesos' in e && e.sucesos.some((s) => s in ESTATALES));

/** Años en los que esta situación puede dar algo, según dónde se vivía cada uno. Sin años, no se pregunta. */
export const aniosUtiles = (s: Situacion, donde: Residencia, datos: Territorios): Anio[] =>
  ANIOS.filter((a) => {
    const c = donde[a];
    if (!c || !tributa(c)) return false;
    return (estatal(s) && (s.anios ?? ANIOS).includes(a)) || (c === 'madrid' && deMadrid(s)) || (!!s.autonomica && claves(datos[c], a).has(s.autonomica));
  });

/** Situaciones en las que hace falta saber cuándo nacieron los hijos. */
export const usaHijos = (s: Situacion, madrid: boolean) =>
  'hijos' in s.efecto || ('gasto' in s.efecto && (madrid || s.efecto.gasto === 'primerCiclo')) || (madrid && 'campo' in s.efecto && s.efecto.campo === 'empleadaHogar');

/** Preguntas propias de las comunidades elegidas, que no encajan en ninguna de las comunes. */
export function propias(donde: Residencia, datos: Territorios): Situacion[] {
  const textos = Object.values(datos).filter((t) => Object.values(donde).includes(t.id)).flatMap((t) => t.deducciones).flatMap((d) => d.otra ?? []);
  return [...new Set(textos)]
    .map((texto): Situacion => ({ id: idOtra(texto), texto, cuando: '¿Qué años?', efecto: { soloAutonomica: true }, autonomica: idOtra(texto) }))
    .filter((s) => aniosUtiles(s, donde, datos).length);
}
