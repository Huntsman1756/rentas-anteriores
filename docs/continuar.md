# Por dónde seguir

Escrito el 26-12-2026. Bórralo o actualízalo cuando deje de ser verdad.

## Cómo está

- Las fases 3, 4, 6, 7 y 8 del plan están hechas: auditoría de todas las combinaciones, contraste con la ley, casos sin calcular, mejoras de utilidad y mantenimiento.
- La fase 5 está a medias: 79 casos comparados con Renta WEB Open, de los 100 que se querían. La muestra al azar de 2022 (49 a 73) coincide entera.
- Se calculan 1.215 de 1.322 fichas (92 %). Las demás, con su motivo, en `cobertura.md`.

## Qué toca

1. **Que la prueben 3 a 5 personas con su propia renta de 2022**, sin ayudarlas. El cálculo está contrastado; no se sabe si se entienden las preguntas. El guion, en `prueba-con-personas.md`.
2. **Corregir lo que salga de esas pruebas.** Hasta entonces, ninguna función nueva.
3. **Más comparaciones con Renta WEB Open**, empezando por las deducciones más frecuentes y de más importe que no estén en la lista de contrastadas de `cobertura.md` (72 de 1.322 fichas). Guarda lo que da la web antes de pedir los resultados; el sorteo y el cálculo de 2022 están en `trabajo/muestra-2022/`.
4. **Que un asesor fiscal revise** las 10 o 15 más comunes.

La Comunitat Valenciana ya está releída línea a línea. Extremadura, La Rioja y las estatales no dieron ningún caso dudoso; en Asturias e Illes Balears quedaron diferencias entre años sin revisar.

## Cómo se compara un caso

1. Se apunta el caso en `casos-renta-web-open.md` con lo que da la web. Antes, comprobar esa cifra con una prueba y asegurarse de que el caso distingue entre las dos lecturas posibles.
2. Se mete en el simulador, con datos inventados: <https://www2.agenciatributaria.gob.es/wlpl/PARE-RW25/OPEN/index.zul?TACCESO=COLAB&EJER=2025>. Con `www6` lleva a Cl@ve: no es esa. Pide un NIF, y Claude no puede escribir ninguno, así que este paso lo hace una persona.
3. Si coincide, se añade a `tests/evaluacion-oficial.test.ts`. Si no, se lee la ficha antes de tocar nada: el simulador no comprueba todos los límites (ver «Discrepancias» en `interpretaciones.md`).
4. Si el fallo es nuestro, se corrige la regla y se añade a `src/data/correcciones.ts`.

## Comprobar y publicar

- Antes de cada commit: `npm test`, `npm run tipos`, `npm run build` y `npm run recorrido`. Si cambian reglas, también `node scripts/cobertura.mjs` y `node scripts/ejercicios.mjs`.
- Después del push, esperar a la ejecución llamada «Pruebas»: `gh run list --workflow Pruebas`. Las de Dependabot no cuentan.
- Publicar con `bash deploy/publicar.sh <alias>`. Al acabar dice cómo volver a otra versión. Durante unos segundos la web puede dar 503: espera un poco antes de comprobarla.
- Última versión publicada: `20261226161023`, etiquetada como `v1.0.0`. La anterior: `20261226154413`, con la fuga de la comunidad: no volver a ella.
- Al publicar, sube la versión de `package.json` y etiqueta ese mismo commit (`git tag -a vX.Y.Z`) después de comprobar que la web coincide con `dist`.

## Material de trabajo

En `trabajo/`, solo en este ordenador (git la ignora):

- `fichas/<comunidad>/<deducción>-<año>.txt`: el texto de las fichas oficiales. `estatal` y `madrid` van aparte.
- `herramientas/busca.mjs`: busca en ellas, por ejemplo `node trabajo/herramientas/busca.mjs "galicia/alquiler-vivienda-habitual-2025|duplicar"`.
- `hallazgos/`: lo que encontró la auditoría, comunidad por comunidad, también lo que se rechazó.
