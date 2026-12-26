# Por dónde seguir

Escrito el 26-12-2026. Bórralo o actualízalo cuando deje de ser verdad.

## Cómo está

- Las fases 3, 4, 6, 7 y 8 del plan están hechas: auditoría de todas las combinaciones, contraste con la ley, casos sin calcular, mejoras de utilidad y mantenimiento.
- La fase 5 está a medias: 19 casos comparados con Renta WEB Open, de los 100 que se querían.
- Se calculan 1.213 de 1.322 fichas (92 %). Las demás, con su motivo, en `cobertura.md`.

## Qué toca

1. **Comparar los tres casos pendientes** de `casos-renta-web-open.md`: bici eléctrica en la Comunitat Valenciana, alquiler en Galicia con discapacidad y dos hijos, y mayor de 70 con discapacidad en Cantabria en 2022.
2. **Preparar otra tanda** con las comunidades que no tienen ningún caso: Aragón, Asturias, Illes Balears, Castilla y León, Cataluña, Extremadura y La Rioja. Después, más casos de 2022 a 2024: casi todos los comparados son de 2025. Los perfiles de `tests/perfiles-fichas.json` sirven para elegirlos.
3. **Imprimir el informe para el asesor** y mirar cómo queda en papel. Solo se ha visto en pantalla.
4. **Comunitat Valenciana:** releer línea a línea las condiciones de las fichas. Solo la renta se comparó en todas.

## Cómo se compara un caso

1. Se apunta el caso en `casos-renta-web-open.md` con lo que da la web. Antes, comprobar esa cifra con una prueba y asegurarse de que el caso distingue entre las dos lecturas posibles.
2. Se mete en el simulador, con datos inventados: <https://www2.agenciatributaria.gob.es/wlpl/PARE-RW25/OPEN/index.zul?TACCESO=COLAB&EJER=2025>. Con `www6` lleva a Cl@ve: no es esa. Pide un NIF, y Claude no puede escribir ninguno, así que este paso lo hace una persona.
3. Si coincide, se añade a `tests/evaluacion-oficial.test.ts`. Si no, se lee la ficha antes de tocar nada: el simulador no comprueba todos los límites (ver «Discrepancias» en `interpretaciones.md`).
4. Si el fallo es nuestro, se corrige la regla y se añade a `src/data/correcciones.ts`.

## Comprobar y publicar

- Antes de cada commit: `npm test`, `npm run tipos`, `npm run build` y `npm run recorrido`. Si cambian reglas, también `node scripts/cobertura.mjs`.
- Después del push, esperar a la ejecución llamada «Pruebas»: `gh run list --workflow Pruebas`. Las de Dependabot no cuentan.
- Publicar con `bash deploy/publicar.sh <alias>`. Al acabar dice cómo volver a otra versión. Durante unos segundos la web puede dar 503: espera un poco antes de comprobarla.
- Última versión publicada: `20261226103045`. La anterior: `20261226071446`.

## Material de trabajo

En `trabajo/`, solo en este ordenador (git la ignora):

- `fichas/<comunidad>/<deducción>-<año>.txt`: el texto de las fichas oficiales. `estatal` y `madrid` van aparte.
- `herramientas/busca.mjs`: busca en ellas, por ejemplo `node trabajo/herramientas/busca.mjs "galicia/alquiler-vivienda-habitual-2025|duplicar"`.
- `hallazgos/`: lo que encontró la auditoría, comunidad por comunidad, también lo que se rechazó.
