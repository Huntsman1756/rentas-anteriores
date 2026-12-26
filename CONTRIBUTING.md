# Cómo contribuir

**No publiques nunca datos de una declaración real**: ni capturas, ni importes, ni el NIF. Describe el caso con datos inventados.

## Avisar de un error

Si una regla está mal, abre una incidencia con la deducción, el año, lo que dice la web y la frase de la ficha oficial que lo contradice. Si algo no funciona o no se entiende, usa el otro formulario: no pide ninguna fuente.

## Cambiar una regla

1. Lee entera la ficha oficial **de ese año**. No la deduzcas de otro año ni de un resumen.
2. Cambia la regla y sus `citas` en `src/data/`. Las citas son literales.
3. Añade o corrige las pruebas a ambos lados de cada límite.
4. Ejecuta `node scripts/ejercicios.mjs`: dice qué años cambian. Si sale alguno que no querías tocar, revísalo.
5. Ejecuta `npm test`, `npm run tipos` y `npm run fuentes`. Si tienes clave, también `npm run segunda-lectura`: solo repite lo que ha cambiado.
6. En el PR, enlaza la ficha y di quién la ha leído. Si has usado IA para el borrador, dilo: no sustituye a la lectura.

## Cuando avisa el control de fuentes

Lee la ficha que ha cambiado. Si afecta a la regla, corrígela. Solo después ejecuta `npm run fuentes:aceptar`, que registra el texto nuevo como leído.

## Corregir una deducción de otra comunidad

Está en `src/data/comunidades/<comunidad>.json`. Cada año tiene su resumen, o `como` si pide lo mismo que otro. Edita solo el año que has leído, escribe cada requisito como «Que…» y no pongas ninguna cifra que no esté en la ficha. Comprueba también si las condiciones son «y» u «o»: es el error más común en los resúmenes automáticos.

`limite` (tope de 0435 + 0460 en individual y en conjunta) solo se pone si la ficha lo dice sin excepciones. Si se restan mínimos, se mira la base liquidable o hay casos sin tope, no se pone: ante la duda no se descarta. Si la ficha dice «inferior a», añade `limiteExcluido`. Con `limiteAlHecho`, el tope es el del año en que pasó.

En conjunta, `menorDe` no descarta: la web solo sabe la edad de quien responde.

## Las pruebas con casos

- `tests/evaluacion-oficial.test.ts`: los ejemplos resueltos de los manuales de Hacienda. El resultado esperado es el del manual. Si uno falla, se corrige la regla, no el ejemplo.
- `tests/perfiles.test.ts`: personas inventadas, de principio a fin. Cada error que se confirme en una incidencia se añade aquí, con datos inventados, antes de corregirlo.
- `tests/perfiles-fichas.json`: personas inventadas a partir de la ficha, con lo que debe salir, lo que no y cuánto. El resultado se escribe antes de mirar la web.

Al añadir un caso comparado con Renta WEB Open, actualiza la lista de contrastadas con `ESCRIBIR=1 npx vitest run tests/evaluacion-oficial.test.ts` y después `node scripts/cobertura.mjs`.

Después de corregir una regla, añade una línea en `src/data/correcciones.ts`.

## Usar la segunda lectura

Lo que señale un modelo es una pista, no una corrección. Compruébalo en la ficha. Si la regla ya era correcta, no la cambies para contentarlo.
