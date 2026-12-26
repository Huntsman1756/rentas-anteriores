// Deducciones que no calculamos, y por qué. Las pruebas exigen que cada una tenga su regla en calculo.ts o su motivo aquí.
export const MOTIVO = {
  inversion: 'se reparte entre varios años o comparte límites con otras inversiones y deducciones',
  vivienda: 'remite a otras normas, o a lo que deducías antes de 2013',
  obras: 'tiene límites que comparte con otros años o con otras deducciones',
  ayuda: 'compensa el impuesto que pagaste por una ayuda, y para saberlo hay que rehacer la declaración sin ella',
  cuota: 'sale de rehacer una parte de la cuota, con datos que no pedimos',
  datos: 'depende de más datos de los que pedimos, como la renta exacta, el precio o lo aplicado otros años',
} as const;

const de = (motivo: keyof typeof MOTIVO, ambito: string, ...ids: string[]) => ids.map((x) => [ambito ? `${ambito}/${x}` : x, motivo] as const);
export const PENDIENTES: Record<string, keyof typeof MOTIVO> = Object.fromEntries([
  ...de('inversion', '', 'empresaNuevaEstatal', 'llegadaExtranjero'),
  ...de('inversion', 'aragon', 'inversion-acciones-participaciones-entidades-nuevas-creacion'),
  ...de('vivienda', 'aragon', 'adquisicion-vivienda-habitual-victimas-terrorismo', 'adquisicion-rehabilitacion-vivienda-habitual-nucleos-analogos'),
  ...de('cuota', 'aragon', 'arrendamiento-vivienda-social'),
  ...de('ayuda', 'asturias', 'obtencion-ayudas-subvenciones-otorgadas-enfermos'),
  ...de('datos', 'asturias', 'donaciones-fincas-rusticas-favor-principado-asturias'),
  ...de('cuota', 'canarias', 'minimo-personal-familiar-discapacidad-residentes-palma'),
  ...de('datos', 'canarias', 'desarraigo'),
  ...de('inversion', 'cantabria', 'inversiones-nuevos-contribuyentes-procedentes-extranjero'),
  ...de('inversion', 'castilla-y-leon', 'fomento-emprendimiento'),
  ...de('inversion', 'cataluna', 'inversion-angel-inversor'),
  ...de('vivienda', 'cataluna', 'tramo-autonomico-deduccion-inversion-vivienda-habitual'),
  ...de('cuota', 'cataluna', 'presentar-declaracion-irpf-tener-pagador', 'presentar-declaracion-irpf-razon-tener-pagador'),
  ...de('inversion', 'comunitat-valenciana', 'inversion-adquisicion-acciones-participaciones-entidades', 'aportaciones-fondos-propios-entidades-que-economicas'),
  ...de('obras', 'comunitat-valenciana', 'obras-conservacion-mejora-calidad-2014-2015'),
  ...de('ayuda', 'comunitat-valenciana', 'ayudas-publicas-erte-reduccion-jornada-covid'),
  ...de('ayuda', 'extremadura', 'obtencion-ayudas-subvenciones-personas-enfermedad-amiotrofica'),
  ...de('inversion', 'galicia', 'inversion-acciones-entidades-que-cotizan-segmento', 'inversion-adquisicion-acciones-participaciones-sociales-interes', 'inversion-empresas-que-desarrollen-actividades-agrarias', 'inversion-adquisicion-acciones-participaciones'),
  ...de('ayuda', 'galicia', 'ayudas-subvenciones-recibidas-personas-diagnostico-ela', 'ayudas-recibidas-personas-afectadas-talidomida-1985', 'determinadas-subvenciones-y_o-ayudas-obtenidas-consecuencia', 'subvenciones-ayudas-obtenidas-x-danos-forestales', 'ayudas-subvenciones-recibidas-deportistas-alto-nivel', 'paliar-danos-causados-explosion-material-pirotecnico'),
  ...de('inversion', 'illes-balears', 'inversion-adquisicion-acciones-nuevas-entidades-creacion'),
  ...de('ayuda', 'illes-balears', 'subvenciones-ayudas-paliar-inflacion-ano-2023', 'subvenciones-ayudas-declaracion-zona-afectada-emergencia'),
  ...de('vivienda', 'murcia', 'regimen-transitorio-deduccion-inversion-vivienda-habitual'),
]);
