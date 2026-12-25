# Dudas de interpretación y discrepancias

Qué hemos decidido donde la ficha oficial no lo deja claro o donde la cuenta es una aproximación. Ante la duda se avisa, se deja condicionado o no se calcula. Ningún asesor fiscal ha revisado estas decisiones.

## Fuentes

- `manuales.json`: ocho PDF de Renta (2020 a 2025) con su URL oficial, SHA-256 y fechas. El 25-12-2026 se volvieron a descargar de la AEAT y los ocho coinciden. Los PDF no están en el repositorio.
- `paginas.json`: manual, capítulo y página de cada deducción y año. Lo saca `scripts/manuales.py` del índice de cada PDF.
- `cobertura.md`: qué se calcula y por qué no lo demás.
- 2020 y 2021 están en el inventario como antecedentes. Ninguna regla sale de ellos.

## Cómo se ha comprobado

1. Un programa buscó cada cifra de las reglas en la ficha oficial de su año.
2. Un segundo lector (modelos de IA, sin ver el razonamiento del primero) cotejó las 234 reglas nuevas con sus textos. Los porcentajes y las cantidades coincidían. Señaló repartos, límites por persona, arrastres y avisos que faltaban, que se han corregido tras mirar la ficha.
3. El ejemplo de donativos del manual sale igual: 867,50 € en 2022 y 1.000 € en 2024.

## Cuota

- El tope es lo que queda de cuota: casilla 0570 (estatal) y 0571 (autonómica). Son las cuotas líquidas, que ya llevan restado lo declarado. Los números son los mismos los cuatro años.
- Las autonómicas solo bajan la autonómica. Donativos, partidos, alquiler anterior a 2015 y vivienda anterior a 2013 van a medias. Obras de eficiencia, coche eléctrico y punto de recarga, solo a la estatal.
- Vivienda anterior a 2013: se usa el 15 % general, mitad y mitad. Hay comunidades con otro porcentaje, y se avisa.
- Maternidad, guardería estatal, familia numerosa y discapacidad a cargo pueden salir a devolver: no tienen tope de cuota.
- Si no cabe todo, primero entra lo calculado y después lo condicionado. El orden legal puede ser otro, pero no cambia el total.
- Lo que no cabe se puede aprovechar otros años solo donde lo dice la ficha de ese año. En Castilla y León, solo lo generado en 2022.

## Donativos

- Los primeros 150 € (250 € desde 2024) se consumen una sola vez, primero en los donativos corrientes. Así lo hace el ejemplo del manual.
- El límite es el 10 % de la base liquidable (0500 + 0510). Para actividades prioritarias puede llegar al 15 %. Si hay varios tipos y se pasa del 10 %, no se calcula.
- Si se compensaron bases negativas, el manual parte de la casilla 0505 y no de la 0500. No se pregunta.
- Donar a la misma entidad varios años: 2022 y 2023 exigen tres años anteriores; desde 2024, dos.

## Hijos

- Madrid, año en que se pasa del primer al segundo ciclo de infantil: el máximo es el del primer ciclo, porque la ficha lo fija para quien lo curse «durante el ejercicio».
- Castilla-La Mancha, libros: el máximo es el de cada hijo por el número de hijos con derecho, aplicado al total. Lo dice expresamente la ficha. Un hijo sin gastos no suma máximo.
- Asturias, libros: se reparte lo pagado y cada progenitor conserva su máximo entero.
- Castilla y León, cuidado de hijos: se reparte la deducción con el máximo ya aplicado, que es lo más prudente. Con ayudas para la empleada de hogar puede corresponder algo más.
- Donde la ficha prorratea por días (Comunitat Valenciana, Región de Murcia) se cuenta por meses.
- Si la misma factura entra en dos deducciones compatibles, no se comprueba que la suma no supere lo pagado, salvo en Castilla y León.

## Otras

- Lo que es «por cada contribuyente» permite contar dos personas en una declaración conjunta. En las de porcentaje, el máximo que se enseña es el de una sola.
- Algunas incompatibilidades son solo por el mismo hijo, vivienda o donativo. Se tratan como totales para no prometer de más.
- Dos deducciones de 2024 (Extremadura, viviendas vacías; Illes Balears, ascendientes mayores de 65 años) solo eran para personas fallecidas antes de cierta fecha. No se calculan.
- Topes que varias deducciones comparten, como el 30 % de la cuota en el mecenazgo de La Rioja, se avisan pero no se suman entre ellas.
- No está confirmado que en una rectificación se pueda cambiar una deducción ya aplicada por otra incompatible. Esa mejora sale siempre condicionada y con aviso.
