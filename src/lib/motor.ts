import {
  ANIOS, REGLAS, alquiler, cuidado, educacion, intereses, nacimiento,
  type Anio, type Limite, type ReglaId,
} from '../data/madrid.ts';
import { ESTATALES, type EstatalId } from '../data/estatales.ts';
import { OTRAS, aclara, type Otra, type OtraId } from '../data/otras.ts';

export type Gasto = 'primerCiclo' | 'privado' | 'idiomas' | 'uniforme';

export interface Hijo {
  nacimiento: number;
  /** Año de adopción, si la hubo. */
  adopcion?: number | null;
}
export interface Ingresos {
  modalidad?: 'individual' | 'conjunta' | null;
  /** Casillas 0435 + 0460 de tu declaración. */
  base?: number | null;
  /** La misma suma para toda la unidad familiar. */
  baseFamilia?: number | null;
  miembros?: number | null;
}
export interface DatosAnio {
  madrid?: boolean;
  alquiler?: boolean;
  hipoteca?: boolean;
  gastos?: Gasto[];
  empleadaHogar?: boolean;
  dependiente?: boolean;
  familiaNumerosa?: boolean;
  /** Hechos de ese año que activan las deducciones de otras.ts y estatales.ts. */
  sucesos?: (OtraId | EstatalId)[];
  ingresos?: Ingresos;
}
export interface Respuestas {
  nacimiento: number | null;
  hijos: Hijo[];
  anios: Partial<Record<Anio, DatosAnio>>;
}

/** no: algo lo descarta · mirar: tiene que ver, pero no evaluamos sus requisitos (otras comunidades) · comprobar: hay una duda concreta · podria: encaja con lo contado. */
export type Estado = 'no' | 'mirar' | 'comprobar' | 'podria';
export interface Resultado {
  /** En las comunidades distintas de Madrid, «comunidad/deducción». */
  regla: string;
  /** `estatal` o el identificador de la comunidad. */
  ambito: string;
  nombre: string;
  anio: Anio;
  estado: Estado;
  motivo: string;
  /** Por qué sale en este año, si la deducción dura varios. */
  porque: string | null;
  /** Se aclararía con el año de nacimiento, que no se ha dado. */
  faltaEdad: boolean;
  maximo: string | null;
  /** Cantidad exacta, sin repartir, si sale de los años de los hijos. */
  fijo?: number;
  comprobar: string[];
  nota: string | null;
  url: string | null;
}
export interface ResultadoAnio {
  anio: Anio;
  caduca: string;
  /** Si sigue dentro del plazo general. No vacía los resultados: la fecha es prudente y el plazo de cada persona puede ser otro. */
  abierto: boolean;
  /** Por qué ese año no se mira nada. */
  aviso?: string;
  resultados: Resultado[];
}

/** 2022, 2023 y 2024 */
export const enumerar = (xs: readonly (string | number)[]) =>
  xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}`;
export const euros = (n: number) =>
  `${n.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.').replace(/,00$/, '')} €`;

/** 30 de junio del cuarto año tras la campaña. Si una campaña cerró el 1 de julio, se usa la fecha prudente. */
export const caducidad = (anio: Anio) => `${anio + 5}-06-30`;
export const abierto = (anio: Anio, hoy: string) => hoy <= caducidad(anio);

interface Filtro {
  descarta: string | null;
  duda: string | null;
  comprobar: string[];
}

export function comprobarIngresos(limite: Limite, i: Ingresos = {}): Filtro {
  const { modalidad = null, base = null, baseFamilia = null, miembros = null } = i;
  const f: Filtro = { descarta: null, duda: null, comprobar: [] };

  if (limite.tipo === 'doble') {
    const familia = modalidad === 'conjunta' ? base : baseFamilia;
    const propio = modalidad === null ? null : limite[modalidad];
    const techo = propio ?? limite.conjunta;
    if (base !== null && base > techo) {
      f.descarta = `Tu base (${euros(base)}) supera el límite de ${euros(techo)}.`;
      return f;
    }
    if (limite.familia !== null && familia !== null && familia > limite.familia) {
      f.descarta = `La base de tu unidad familiar supera el límite de ${euros(limite.familia)}.`;
      return f;
    }
    if (base !== null && propio === null && base > limite.individual)
      f.duda = `Con esa base solo encajaría si presentaste declaración conjunta (límite individual: ${euros(limite.individual)}).`;
    if (base === null || propio === null)
      f.comprobar.push(
        `Que la suma de las casillas 0435 y 0460 no pase de ${euros(limite.individual)} (individual) o ${euros(limite.conjunta)} (conjunta).`,
      );
    if (limite.familia !== null && familia === null)
      f.comprobar.push(`Que esa misma suma, para toda tu unidad familiar, no pase de ${euros(limite.familia)}.`);
    return f;
  }

  if (limite.tipo === 'total') {
    // La base propia siempre forma parte de la suma: si ella sola se pasa, no hay duda.
    if (base !== null && base > limite.importe) f.descarta = `Tu base (${euros(base)}) ya supera el límite de ${euros(limite.importe)}.`;
    else f.comprobar.push(`Que la suma de las casillas 0435 y 0460 no pase de ${euros(limite.importe)}, contando la tuya, la de quien tenga derecho por los mismos hijos y la de los propios hijos.`);
    return f;
  }

  if (limite.tipo === 'base') {
    if (base === null) f.comprobar.push(`Que la suma de las casillas 0435 y 0460 de tu declaración, individual o conjunta, fuera de menos de ${euros(limite.importe)}.`);
    else if (base >= limite.importe) f.descarta = `Tu base (${euros(base)}) tenía que ser de menos de ${euros(limite.importe)}.`;
    return f;
  }

  const familia = modalidad === 'conjunta' || miembros === 1 ? (base ?? baseFamilia) : baseFamilia;
  if (familia !== null && miembros !== null) {
    const tope = limite.importe * miembros;
    if (familia > tope) f.descarta = `La base de tu unidad familiar supera el límite de ${euros(tope)}.`;
  } else {
    f.comprobar.push(
      `Que la suma de las casillas 0435 y 0460 de toda tu unidad familiar no pase de ${euros(limite.importe)} por cada miembro.`,
    );
  }
  return f;
}

/** Edad a 31 de diciembre: a esa fecha ya se ha cumplido la edad del año. */
export const edadFinDeAnio = (anio: number, nacido: number) => anio - nacido;
/** En conjunta solo conocemos la edad de quien responde: no basta para descartar. */
export const porConyuge = (edad: number, menorDe: number) =>
  `Tenías ${edad} años y hay que tener menos de ${menorDe}. Como declaraste en conjunta, mira en la ficha si vale que los tenga tu cónyuge.`;

type Parcial = Pick<Resultado, 'estado' | 'motivo' | 'maximo' | 'comprobar'> & Partial<Pick<Resultado, 'porque' | 'faltaEdad' | 'fijo'>>;
const no = (motivo: string): Parcial => ({ estado: 'no', motivo, maximo: null, comprobar: [] });

function cerrar(
  limite: Limite | null, d: DatosAnio, duda: string | null, ok: string, maximo: string, comprobar: string[],
): Parcial {
  const f = limite ? comprobarIngresos(limite, d.ingresos) : { descarta: null, duda: null, comprobar: [] };
  if (f.descarta) return no(f.descarta);
  const dudas = [duda, f.duda].filter((x): x is string => x !== null);
  return {
    estado: dudas.length ? 'comprobar' : 'podria',
    motivo: dudas.length ? dudas.join(' ') : ok,
    maximo,
    comprobar: [...comprobar, ...f.comprobar],
  };
}

function evaluarAlquiler(anio: Anio, d: DatosAnio, r: Respuestas): Parcial | null {
  if (!d.alquiler) return null;
  const g = alquiler[anio];
  let duda: string | null = null;
  if (r.nacimiento === null) {
    duda = 'Falta tu año de nacimiento: esta deducción tiene límite de edad.';
  } else {
    const edad = edadFinDeAnio(anio, r.nacimiento);
    if (edad >= g.menorDe) {
      const tope = g.menorDeConCondiciones ?? g.menorDe;
      if (edad >= tope && d.ingresos?.modalidad !== 'conjunta')
        return no(`Tenías ${edad} años a 31 de diciembre de ${anio}, y había que tener menos de ${tope}.`);
      duda = edad >= tope ? porConyuge(edad, tope) : `Con ${edad} años solo encaja si estuviste inscrito como demandante de empleo al menos 183 días y tenías al menos dos familiares a cargo.`;
    }
  }
  const comprobar = [
    'Que fuera tu vivienda habitual, no un alquiler de temporada corta.',
    'Que el contrato esté a tu nombre: si solo firmó tu pareja, no cuenta para ti.',
    'Que lo pagado en el año supere el 20 % de la suma de tus casillas 0435 y 0460.',
    'Que tengas copia del resguardo del depósito de la fianza en la Agencia de Vivienda Social, o de la denuncia por no habértelo dado.',
  ];
  if (g.exigeItp)
    comprobar.push(
      'Que hayas liquidado el impuesto de transmisiones (ITP) del alquiler antes de pedir la rectificación, salvo que estés exento de presentarlo.',
    );
  return { faltaEdad: r.nacimiento === null, ...cerrar(
    g.limite, d, duda, 'Pagabas alquiler y tu edad encaja.',
    `30 % de lo pagado, con un máximo de ${euros(g.maximo)}`, comprobar,
  ) };
}

function evaluarNacimiento(anio: Anio, d: DatosAnio, r: Respuestas): Parcial | null {
  const g = nacimiento[anio];
  const llegadas = r.hijos.map((h) => h.adopcion ?? h.nacimiento).filter((a) => a <= anio && anio <= a + 2);
  if (!llegadas.length) return null;
  const cuantia = (a: number) => (a >= 2023 && g.desde2023 !== null ? g.desde2023 : g.antes2023);
  const maximo = llegadas.map((a) => `${euros(cuantia(a))} (hijo de ${a})`).join(' + ');
  const porque = 'Se aplica el año del nacimiento o la adopción y los dos siguientes.';
  const fijo = Math.round(llegadas.reduce((t, a) => t + cuantia(a), 0) * 100) / 100;
  return { porque, fijo, ...cerrar(g.limite, d, null, porque, maximo, [
    'Que vivieras con ese hijo.',
    'Si convivía con ambos progenitores y declarasteis por separado, a cada uno le toca la mitad.',
    'Si fue un parto o adopción múltiple, el primer año hay una cantidad adicional por hijo: mírala en la ficha.',
  ]) };
}

function evaluarEducacion(anio: Anio, d: DatosAnio, r: Respuestas): Parcial | null {
  const gastos = d.gastos ?? [];
  if (!gastos.length) return null;
  const g = educacion[anio];
  const con = (x: Gasto) => gastos.includes(x);
  const partes: string[] = [];
  const comprobar: string[] = [];
  if (con('primerCiclo')) partes.push(`${g.pctEscolaridad} % de la escuela infantil de primer ciclo (0 a 3 años), con un máximo de ${euros(g.maxPrimerCiclo)} por hijo`);
  if (con('privado')) partes.push(`${g.pctEscolaridad} % de la escolaridad, con un máximo de ${euros(g.maxEscolaridad)} por hijo`);
  const menores = [con('idiomas') && `${g.pctIdiomas} % de los idiomas`, con('uniforme') && `${g.pctVestuario} % del uniforme`].filter(Boolean);
  if (menores.length) partes.push(`${menores.join(' y ')}, con un máximo de ${euros(g.maxIdiomasVestuario)} por hijo`);
  if (con('primerCiclo'))
    comprobar.push('De 0 a 3 años: que no pagaras un precio público ni un precio privado autorizado por la Administración.');
  if (con('privado'))
    comprobar.push('Que el colegio no fuera público ni concertado: en esos la escolaridad no se deduce.');
  if (con('idiomas'))
    comprobar.push(`Idiomas: solo centros oficiales o clases extraescolares. Si las contrataste tú, tu hijo tenía que cursar algún estudio oficial.`, aclara(anio, 2024, 'los campamentos de verano no cuentan.'));
  if (con('uniforme')) comprobar.push('Uniforme: solo la ropa y el calzado que exige o autoriza el centro.');
  if (con('primerCiclo') || con('privado')) comprobar.push(aclara(anio, 2024, 'los estudios en el extranjero no cuentan.'));
  comprobar.push(
    'Que tengas justificantes del pago. No cuentan comedor, transporte ni libros de texto.',
    'Que descuentes las becas y ayudas públicas recibidas para esos gastos.',
    'Que tengas derecho al mínimo por descendientes por ese hijo y viviera contigo.',
    'Si convivía con ambos progenitores y declarasteis por separado, a cada uno le toca la mitad.',
  );
  const duda = r.hijos.length ? null : 'No has indicado ningún hijo, y solo cuentan los gastos de hijos o descendientes.';
  return cerrar(
    g.limite, d, duda, 'Tuviste gastos de un tipo que se puede deducir.',
    partes.join('; '), comprobar,
  );
}

function evaluarCuidado(anio: Anio, d: DatosAnio, r: Respuestas): Parcial | null {
  if (!d.empleadaHogar) return null;
  const g = cuidado[anio];
  // El año en que cumple 3 también cuenta, pero solo hasta ese mes.
  const menores = r.hijos.filter((h) => (h.adopcion ?? h.nacimiento) <= anio && anio <= h.nacimiento + 3);
  const soloParte = menores.length > 0 && menores.every((h) => anio === h.nacimiento + 3);
  const dependiente = Boolean(d.dependiente) && g.admiteDependientes;
  if (!menores.length && !dependiente)
    return no(
      d.dependiente
        ? `En ${anio} solo se aplicaba por hijos menores de 3 años. Por dependencia o discapacidad, desde 2023.`
        : `No consta que ese año tuvieras un hijo menor de 3 años${g.admiteDependientes ? ' ni convivieras con una persona dependiente o con discapacidad' : ''}.`,
    );
  const comprobar = ['Que figuraras como empleador en la Seguridad Social y trabajara al menos 40 horas al mes.'];
  if (menores.length)
    comprobar.push('Por hijo menor de 3 años: que tengas derecho al mínimo por descendientes por él, y que tú y, en su caso, el otro progenitor estuvierais de alta trabajando al menos 183 días.');
  if (soloParte) comprobar.push('Por el hijo que cumplió 3 años: solo cuentan las cotizaciones hasta ese mes, incluido.');
  if (dependiente)
    comprobar.push(
      'Por dependencia (mayores de 65) o discapacidad del 33 % o más: que tengan el grado reconocido.',
      'Si es tu cónyuge o un hermano: que viviera contigo más de 183 días y no tuviera rentas de más de 8.000 €. Si es un padre, abuelo, hijo o nieto: que tengas derecho al mínimo por esa persona.',
      'Por dependencia o discapacidad, además: que trabajaras de alta al menos 183 días, o cobraras paro, pensión u otra prestación de las que lista la ficha.',
    );
  if (!d.familiaNumerosa) comprobar.push(`Si teníais título de familia numerosa, sube al ${g.pctNumerosa} %, con un máximo de ${euros(g.maximoNumerosa)}.`);
  const [pct, max] = d.familiaNumerosa ? [g.pctNumerosa, g.maximoNumerosa] : [g.pct, g.maximo];
  return cerrar(
    g.limite, d, null, 'Cotizabas por una empleada de hogar y había una persona a la que cuidar.',
    `${pct} % de las cotizaciones, con un máximo de ${euros(max)}`, comprobar,
  );
}

function evaluarIntereses(anio: Anio, d: DatosAnio, r: Respuestas): Parcial | null {
  if (!d.hipoteca) return null;
  const g = intereses[anio];
  if (!g) return no(`Esta deducción no aparece en el manual de ${anio}.`);
  let duda: string | null = null;
  if (r.nacimiento === null) {
    duda = `Falta tu año de nacimiento: hay que tener menos de ${g.menorDe} años.`;
  } else {
    const edad = edadFinDeAnio(anio, r.nacimiento);
    if (edad > g.menorDe) {
      if (d.ingresos?.modalidad !== 'conjunta') return no(`Ya habías cumplido ${g.menorDe} años antes de ${anio}.`);
      duda = porConyuge(edad, g.menorDe);
    }
    if (edad === g.menorDe)
      duda = `Ese año cumpliste ${g.menorDe}: solo cuentan los intereses hasta el mes anterior a tu cumpleaños.`;
  }
  return { faltaEdad: r.nacimiento === null, ...cerrar(
    null, d, duda, `Pagabas hipoteca y tenías menos de ${g.menorDe} años.`,
    `${g.pct} % de los intereses, con un máximo de ${euros(g.maximo)}`, [
      'Que fuera tu vivienda habitual. Cuentan los intereses, no toda la cuota.',
      'Que cuentes solo los intereses que pagaste tú, si la hipoteca es de varias personas.',
      ...(anio >= 2024 ? ['Que no apliques también la deducción por la subida de los intereses: son incompatibles.'] : []),
    ],
  ) };
}

const EVALUADORES: Record<ReglaId, (a: Anio, d: DatosAnio, r: Respuestas) => Parcial | null> = {
  alquiler: evaluarAlquiler,
  nacimiento: evaluarNacimiento,
  educacion: evaluarEducacion,
  cuidado: evaluarCuidado,
  intereses: evaluarIntereses,
};

const DE_LA_MADRE = 'Comprueba en la ficha oficial de ese año quién puede aplicar la deducción en tu situación familiar, especialmente en casos de adopción, tutela o custodia exclusiva.';

/** Hasta el mes anterior a cumplir 3 años o, si hubo adopción, durante los tres años siguientes. */
function evaluarMaternidad(anio: Anio, d: DatosAnio, r: Respuestas): Parcial | null {
  const g = ESTATALES.maternidad.anios[anio]!;
  const inicio = (h: Hijo) => h.adopcion ?? h.nacimiento;
  const hijos = r.hijos.filter((h) => inicio(h) <= anio && anio <= inicio(h) + 3);
  if (!hijos.length) return null;
  const comprobar = [...g.condiciones];
  if (hijos.some((h) => anio === inicio(h) + 3))
    comprobar.unshift('El año en que cumple 3 solo cuentan los meses anteriores. Si es adoptado, cuentan tres años desde que se inscribió en el Registro Civil.');
  return cerrar(g.limite, d, DE_LA_MADRE, '', g.cuantia, comprobar);
}
function evaluarGuarderia(anio: Anio, d: DatosAnio, r: Respuestas): Parcial | null {
  if (!d.gastos?.includes('primerCiclo')) return null;
  const g = ESTATALES.guarderia.anios[anio]!;
  const hijos = r.hijos.filter((h) => h.nacimiento <= anio && anio <= h.nacimiento + 3);
  if (r.hijos.length && !hijos.length) return no(`Ninguno de los hijos que has puesto tenía menos de 3 años en ${anio}.`);
  const comprobar = [...g.condiciones];
  if (!hijos.length || hijos.some((h) => anio === h.nacimiento + 3))
    comprobar.push('El año en que cumple 3 cuenta hasta el mes anterior a poder empezar el colegio.');
  return cerrar(g.limite, d, DE_LA_MADRE, '', g.cuantia, comprobar);
}

const ORDEN = ['primero', 'segundo', 'tercero', 'cuarto'];
const CUANTOS: Record<number, string> = { 2: 'dos', 3: 'tres', 10: 'diez' };
function porqueEsteAnio(duracion: number, hechos: Anio[], anio: Anio) {
  const dura = `Se aplica durante ${CUANTOS[duracion] ?? duracion} años`;
  if (hechos.length > 1) return `${dura}. Cuenta por lo que marcaste en ${enumerar(hechos)}.`;
  const n = anio - hechos[0]!;
  return n ? `${dura} y este es el ${ORDEN[n]}, por lo que marcaste en ${hechos[0]}.` : `${dura} y este es el primero.`;
}

function evaluarOtra(otra: Otra, id: OtraId | EstatalId, anio: Anio, d: DatosAnio, r: Respuestas): Parcial | null {
  const hechos = ANIOS.filter((e) => r.anios[e]?.sucesos?.includes(id) && e <= anio && anio < e + otra.duracion);
  if (!hechos.length) return null;
  const validos = hechos.filter((e) => e >= otra.desde);
  const g = otra.anios[anio];
  if (!validos.length || !g) return hechos.includes(anio) ? no(`Esta deducción no se aplicaba en ${anio}.`) : null;
  if (g.noAplicable) return no(g.noAplicable);

  let duda: string | null = null;
  if (otra.menorDe !== null) {
    if (r.nacimiento === null) duda = `Falta tu año de nacimiento: hay que tener menos de ${otra.menorDe} años.`;
    else {
      // La edad se mira el año del hecho, aunque la deducción siga en años posteriores.
      const edad = Math.min(...validos.map((e) => edadFinDeAnio(e, r.nacimiento!)));
      if (edad >= otra.menorDe) {
        if (d.ingresos?.modalidad !== 'conjunta') return no(`Tenías ${edad} años a 31 de diciembre de ese año, y había que tener menos de ${otra.menorDe}.`);
        duda = porConyuge(edad, otra.menorDe);
      }
    }
  }
  return {
    porque: otra.duracion > 1 ? porqueEsteAnio(otra.duracion, validos, anio) : null,
    faltaEdad: otra.menorDe !== null && r.nacimiento === null,
    ...cerrar(g.limite, d, duda, 'Encaja con lo que has marcado.', g.cuantia, g.condiciones),
  };
}

/** `hoy` en formato AAAA-MM-DD. Las de Madrid solo se miran los años vividos allí. */
export function evaluar(r: Respuestas, hoy: string): ResultadoAnio[] {
  return ANIOS.filter((anio) => r.anios[anio]).map((anio) => {
    const d = r.anios[anio]!;
    const resultados: Resultado[] = [];
    for (const id of Object.keys(ESTATALES) as EstatalId[]) {
      const regla = ESTATALES[id];
      const p = id === 'maternidad' ? evaluarMaternidad(anio, d, r) : id === 'guarderia' ? evaluarGuarderia(anio, d, r) : evaluarOtra(regla, id, anio, d, r);
      if (p) resultados.push({ regla: id, ambito: 'estatal', nombre: regla.nombre, anio, url: regla.anios[anio]?.url ?? null, nota: regla.anios[anio]?.nota ?? null, porque: null, faltaEdad: false, ...p });
    }
    if (d.madrid) {
      for (const regla of Object.keys(EVALUADORES) as ReglaId[]) {
        const p = EVALUADORES[regla](anio, d, r);
        if (p) resultados.push({ regla, ambito: 'madrid', nombre: REGLAS[regla].nombre, anio, url: REGLAS[regla].anios[anio]?.url ?? null, nota: null, porque: null, faltaEdad: false, ...p });
      }
      for (const id of Object.keys(OTRAS) as OtraId[]) {
        const otra: Otra = OTRAS[id];
        const p = evaluarOtra(otra, id, anio, d, r);
        if (p) resultados.push({ regla: id, ambito: 'madrid', nombre: otra.nombre, anio, url: otra.anios[anio]?.url ?? null, nota: null, porque: null, faltaEdad: false, ...p });
      }
    }
    return { anio, caduca: caducidad(anio), abierto: abierto(anio, hoy), resultados };
  });
}
