# Por dónde seguir

Escrito el 26-12-2026. Bórralo o actualízalo cuando deje de ser verdad.

## Cómo está

- Las fases 3, 4, 6, 7 y 8 del plan están hechas: auditoría de todas las combinaciones, contraste con la ley, casos sin calcular, mejoras de utilidad y mantenimiento.
- La fase 5 está a medias: 38 casos comparados con Renta WEB Open, de los 100 que se querían.
- Se calculan 1.213 de 1.322 fichas (92 %). Las demás, con su motivo, en `cobertura.md`.

## Qué toca

1. **Comparar los casos 33 a 48**, de 2022 a 2024. Están en `casos-renta-web-open.md`, por año. Los mete una persona en el simulador.
2. **Con lo que den:** calcular los que hoy no se calculan (33, 37 y 42) y corregir los que no coincidan, mirando si la misma duda está en otros años.

La Comunitat Valenciana ya está releída línea a línea. Extremadura, La Rioja y las estatales no dieron ningún caso dudoso; en Asturias e Illes Balears quedaron diferencias entre años sin revisar.

## Cómo se compara un caso

1. Se apunta el caso en `casos-renta-web-open.md` con lo que da la web. Antes, comprobar esa cifra con una prueba y asegurarse de que el caso distingue entre las dos lecturas posibles.
2. Se mete en el simulador, con datos inventados: <https://www2.agenciatributaria.gob.es/wlpl/PARE-RW25/OPEN/index.zul?TACCESO=COLAB&EJER=2025>. Con `www6` lleva a Cl@ve: no es esa. Pide un NIF, y Claude no puede escribir ninguno, así que este paso lo hace una persona.
3. Si coincide, se añade a `tests/evaluacion-oficial.test.ts`. Si no, se lee la ficha antes de tocar nada: el simulador no comprueba todos los límites (ver «Discrepancias» en `interpretaciones.md`).
4. Si el fallo es nuestro, se corrige la regla y se añade a `src/data/correcciones.ts`.

## Comprobar y publicar

- Antes de cada commit: `npm test`, `npm run tipos`, `npm run build` y `npm run recorrido`. Si cambian reglas, también `node scripts/cobertura.mjs`.
- Después del push, esperar a la ejecución llamada «Pruebas»: `gh run list --workflow Pruebas`. Las de Dependabot no cuentan.
- Publicar con `bash deploy/publicar.sh <alias>`. Al acabar dice cómo volver a otra versión. Durante unos segundos la web puede dar 503: espera un poco antes de comprobarla.
- Última versión publicada: `20261226112600`. La anterior: `20261226111543`.

## Material de trabajo

En `trabajo/`, solo en este ordenador (git la ignora):

- `fichas/<comunidad>/<deducción>-<año>.txt`: el texto de las fichas oficiales. `estatal` y `madrid` van aparte.
- `herramientas/busca.mjs`: busca en ellas, por ejemplo `node trabajo/herramientas/busca.mjs "galicia/alquiler-vivienda-habitual-2025|duplicar"`.
- `hallazgos/`: lo que encontró la auditoría, comunidad por comunidad, también lo que se rechazó.
