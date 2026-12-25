# Cómo contribuir

**No publiques nunca datos de una declaración real**: ni capturas, ni importes, ni el NIF. Describe el caso con datos inventados.

## Avisar de un error

Abre una incidencia con la deducción, el año, lo que dice la web y la frase de la ficha oficial que lo contradice.

## Cambiar una regla

1. Lee entera la ficha oficial **de ese año**. No la deduzcas de otro año ni de un resumen.
2. Cambia la regla y sus `citas` en `src/data/`. Las citas son literales.
3. Añade o corrige las pruebas a ambos lados de cada límite.
4. Ejecuta `npm test`, `npm run tipos` y `npm run fuentes`. Si tienes clave, también `npm run segunda-lectura`: solo repite lo que ha cambiado.
5. En el PR, enlaza la ficha y di quién la ha leído. Si has usado IA para el borrador, dilo: no sustituye a la lectura.

## Cuando avisa el control de fuentes

Lee la ficha que ha cambiado. Si afecta a la regla, corrígela. Solo después ejecuta `npm run fuentes:aceptar`, que registra el texto nuevo como leído.

## Corregir una deducción de otra comunidad

Está en `src/data/comunidades/<comunidad>.json`. Cada año tiene su resumen, o `como` si pide lo mismo que otro. Edita solo el año que has leído, escribe cada requisito como «Que…» y no pongas ninguna cifra que no esté en la ficha. Comprueba también si las condiciones son «y» u «o»: es el error más común en los resúmenes automáticos.

## Usar la segunda lectura

Lo que señale un modelo es una pista, no una corrección. Compruébalo en la ficha. Si la regla ya era correcta, no la cambies para contentarlo.
