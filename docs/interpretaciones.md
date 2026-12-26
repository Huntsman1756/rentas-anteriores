# Dudas de interpretación y discrepancias

Qué hemos decidido donde la ficha oficial no lo deja claro o donde la cuenta es una aproximación. Ante la duda se avisa, se deja condicionado o no se calcula. Ningún asesor fiscal ha revisado estas decisiones.

## Fuentes

- `manuales.json`: ocho PDF de Renta (2020 a 2025) con su URL oficial, SHA-256 y fechas. El 25-12-2026 se volvieron a descargar de la AEAT y los ocho coinciden. Los PDF no están en el repositorio.
- `paginas.json`: manual, capítulo y página de cada deducción y año. Lo saca `scripts/manuales.py` del índice de cada PDF.
- `cobertura.md`: qué se calcula y por qué no lo demás.
- 2020 y 2021 están en el inventario como antecedentes. Ninguna regla sale de ellos.

## Cómo se ha comprobado

1. Un programa buscó cada cifra de las reglas en la ficha oficial de su año.
2. Un segundo lector (modelos de IA, sin ver el razonamiento del primero) cotejó las 278 reglas con sus textos: primero 234 y después las 44 de vivienda, obras, sueldo y vehículos, estas también con la ley autonómica (salvo Canarias). Los porcentajes y las cantidades coincidían. Señaló repartos, límites por persona, arrastres y avisos que faltaban, que se han corregido tras mirar la ficha. Aparte, las fichas estatales y de Madrid las leyeron por separado `gemma4` y `qwen4-35b-a3b`; cada lectura, con su fecha, está en `src/data/segunda-lectura.json`.
3. Los ejemplos resueltos de los manuales se pasan de principio a fin en `tests/evaluacion-oficial.test.ts`, con su página. Lo que salió:
   - Corregido: el alquiler anterior a 2015 baja con la base imponible; en la Comunitat Valenciana, las ayudas para la bici se restan de la base ya con su máximo, y los máximos por hijos y por ascendientes de la empleada de hogar se suman.
   - Añadido: los 600 € por hijo de más en familia numerosa, los 150 € de maternidad por alta después del parto y los hijos en los pueblos valencianos en riesgo de despoblación.
   - En Extremadura se reproduce el reparto del cuidado de hijos según el gasto atribuido a cada progenitor (261,54 € y 138,46 € en el ejemplo). Si se comparte entre dos y falta el gasto de la otra persona, no se puede estimar la parte; se recomienda revisar el reparto con un asesor fiscal.
   - No se calcula: en los pueblos valencianos, los hijos que también cuentan en la declaración de otra persona (495 € y 396 €), y la estatal por inversión en empresas nuevas.
4. Cincuenta y cuatro casos se han comparado con Renta WEB Open, el simulador de Hacienda. Están en `tests/evaluacion-oficial.test.ts`, menos el del material escolar en Galicia:
   - Los seis primeros coincidieron al céntimo: tramos y límite de los donativos, tope de cada cuota, varias deducciones a la vez y una autonómica fuera de Madrid.
   - De los trece siguientes (1 a 13 en `casos-renta-web-open.md`) coincidieron nueve. Tres obligaron a cambiar la regla: alquiler con discapacidad en Galicia, obras en la Comunitat Valenciana y menores de 3 años con discapacidad en Cantabria en 2022.
   - En uno se mantiene la diferencia: material escolar en Galicia. Está explicado en «Discrepancias».
   - Los siete siguientes (17 a 23) son de comunidades que no tenían ninguno. Uno coincidió (Cataluña), uno daba de más (nacimiento en Illes Balears con renta alta) y en cinco la web no calculaba el caso o se quedaba corta. Con lo que dio el simulador se han añadido. Los otros importes de esas tablas (tercer hijo, municipios pequeños, Mallorca, Formentera) y los años anteriores salen de la ficha y no se han comparado.
   - De los doce últimos (14 a 16 y 24 a 32) coincidieron once. Uno obligó a cambiar la regla: los vehículos en la Comunitat Valenciana.
5. Las 1.341 casillas de `casillas.json` (2022 a 2025) se cruzaron el 25-12-2026 con el diccionario de datos que publica la AEAT para cada Renta (`diccionarioXSD_<año>.properties`): existen todas y están en la sección de su comunidad. Las que solo dicen «Importe de la deducción» se miraron por contexto.
6. Los límites de ingresos de las otras comunidades se cotejaron con la ficha de cada año y con la ley autonómica.

7. El 26-12-2026 se auditaron todas las combinaciones de deducción y año. Varios modelos de IA, uno por comunidad o pareja de comunidades, compararon ficha, regla y ley autonómica. Una revisión central comprobó cada propuesta en la ficha antes de aceptarla. Lo corregido está en `src/data/correcciones.ts` y lo rechazado, en «Propuestas rechazadas». En la Comunitat Valenciana la renta se comparó en todas las fichas y el resto de condiciones no se leyó línea a línea en todas.
8. `tests/perfiles-fichas.json` guarda más de cien perfiles inventados sacados de las fichas. **No están comparados con Renta WEB Open.** Los comparados son los del punto 4.

## Asturias. Gastos vitales de jóvenes

El [artículo 14 sexdecies](https://www.boe.es/buscar/act.php?id=BOE-A-2015-945) incluye los 30 años en dos tramos. Las fichas de la AEAT de [2024](https://sede.agenciatributaria.gob.es/Sede/ayuda/manuales-videos-folletos/manuales-practicos/irpf-2024-deducciones-autonomicas/comunidad-autonoma-principado-asturias/gastos-vitales-que-incurran-contribuyentes-anos.html) y [2025](https://sede.agenciatributaria.gob.es/Sede/ayuda/manuales-videos-folletos/manuales-practicos/irpf-2025-deducciones-autonomicas/comunidad-autonoma-principado-asturias/gastos-vitales-que-incurran-contribuyentes-anos.html) sitúan los 30 años en el tramo de 1.500 € y eligen el límite mayor si se pasa por dos tramos. Seguimos las fichas y dejamos la estimación condicionada. Si se cumplen 36 años en el ejercicio, pueden existir gastos anteriores al cumpleaños. El año de nacimiento por sí solo no permite descartarlos.

## Cuota

- El tope es lo que queda de cuota: casilla 0570 (estatal) y 0571 (autonómica). Son las cuotas líquidas, que ya llevan restado lo declarado. Los números son los mismos los cuatro años.
- Las autonómicas solo bajan la autonómica. Donativos, partidos, alquiler anterior a 2015 y vivienda anterior a 2013 van a medias. Obras de eficiencia, coche eléctrico y punto de recarga, solo a la estatal.
- Vivienda anterior a 2013: se usa el 15 % general, mitad y mitad. Hay comunidades con otro porcentaje, y se avisa.
- Maternidad, guardería estatal, familia numerosa y discapacidad a cargo pueden salir a devolver: no tienen tope de cuota.
- Si no cabe todo, primero entra lo calculado y después lo condicionado. El orden legal puede ser otro, pero no cambia el total.
- Lo que no cabe se puede aprovechar otros años solo donde lo dice la ficha de ese año. En Castilla y León, solo lo generado en 2022.

## Límites de ingresos en las otras comunidades

- Solo se descarta con un tope claro de 0435 + 0460. No se hace si se restan mínimos o se mira la base liquidable (Cantabria, Castilla y León, Cataluña, Comunitat Valenciana, La Rioja).
- Extremadura: ninguna. En los pueblos pequeños no hay tope para familias numerosas, y el artículo 12 bis de su ley alcanza también, al menos desde 2026, a las de residencia e intereses, aunque las fichas no lo digan.
- Si hay varios topes, como el de familia numerosa, se usa el más alto. Puede salir alguna de más; no se quita ninguna que toque.
- Si la ficha da una sola cifra y no aclara cómo se mira en conjunta, solo se descarta en individual.
- «Inferior a» y «no superior a» se distinguen: con la cifra exacta solo hay derecho en el segundo caso.
- En conjunta, la edad de quien responde no descarta. Algunas fichas dicen que basta con un cónyuge (La Rioja, Galicia, Cantabria, Aragón). Las de Madrid no lo aclaran: se deja «por aclarar».
- Comunitat Valenciana: el límite es sobre la base liquidable (casillas 0500 y 0510), así que la imponible no descarta. En la cuenta, si se copian esas casillas, se aplica la fórmula de la ficha: 1 − (base − inicio) / tramo. Se rebaja el máximo o el importe según lo que diga cada ficha. Donde dice «importe o límite», en obras y en vehículos se rebaja el máximo, como hace Renta WEB Open. En vehículos se comparó sin ayudas: si las hay, se restan de la base ya rebajada, que es lo más prudente.
- Canarias, traslado a otra isla: el límite de renta es el del año del traslado, también en la deducción del año siguiente.
- Extremadura 2023: a las personas fallecidas antes del 15 de septiembre se les aplican las cuantías de 2022. No se contemplan.
- Illes Balears, 2022 y 2025: las personas fallecidas antes de cierta fecha tienen otros topes. No se contemplan.

## Donativos

- Los primeros 150 € (250 € desde 2024) se consumen una sola vez, primero en los donativos corrientes. Así lo hace el ejemplo del manual.
- El límite es el 10 % de la base liquidable (0500 + 0510). Para actividades prioritarias puede llegar al 15 %. Si hay varios tipos y se pasa del 10 %, no se calcula.
- Si se compensaron bases negativas, el manual parte de la casilla 0505 y no de la 0500. No se pregunta.
- Donar a la misma entidad varios años: 2022 y 2023 exigen tres años anteriores; desde 2024, dos.

## Vivienda y obras

- Se calcula lo pagado ese año con el porcentaje y el máximo anual de la ficha. Los límites que suman varios años (180.000 € en Castilla-La Mancha y Extremadura, 5.500 € por vivienda en la Comunitat Valenciana) se avisan, no se descuentan.
- Canarias, vivienda y obras por discapacidad de 2022 y 2023: la ficha no da el máximo y remite a la norma estatal. No se calculan esos años.
- El 15 % de la cuota íntegra que comparten en Canarias las deducciones de vivienda, obras y restauración se aplica a cada una por separado y se avisa.
- Castilla-La Mancha, compra en zonas rurales e intereses de la hipoteca: incompatibles solo en 2025. No lo dice la ficha; sí el artículo 13.3.g de la Ley 8/2013, añadido por la Ley 1/2026 con efectos desde 2025.
- Murcia, vivienda de jóvenes y de familias numerosas: la ficha de 2023 no dice que choquen y las de 2024 y 2025 sí. Se tratan como incompatibles también en 2023, para no prometer de más.
- Canarias (obras energéticas y restauración, 2022 y 2023), La Rioja (obras) y Galicia (centros históricos): la ficha no habla de las ayudas recibidas. Se pide restarlas, para no prometer de más.
- Cuando el máximo se reparte según la parte de cada dueño, se divide a partes iguales y se avisa.
- Comunitat Valenciana, 2022: las personas fallecidas antes del 28 de octubre tienen límites más bajos. No se contemplan.
- Extremadura, obras para alquilar: en 2024 solo vale para personas fallecidas unas semanas concretas. Ese año no se calcula.
- Galicia, eficiencia energética: los 150 € del certificado son para todos los dueños juntos. Se pide solo tu parte.
- Hace falta que el patrimonio haya crecido al menos en lo invertido en muchas de vivienda. Sale en los requisitos, no se comprueba.

## Sueldos de menos de 18.276 € (2025)

- 340 € hasta 16.576 €; desde ahí, 340 menos el 20 % de lo que se pase. Baja la cuota líquida total, así que usa lo que quede de la estatal y la autonómica después de las demás.
- No puede pasar de la parte de las cuotas íntegras que toca a ese sueldo. Se avisa, no se calcula.
- En Renta WEB Open no apareció al rellenar solo la 0003. El diccionario de datos muestra que la 0414 tiene su propio apartado (importe íntegro, cotizaciones…). No se ha probado a rellenarlo.

## Hijos

- Galicia, nacimiento: el 20 % más de los municipios pequeños es solo para el año del nacimiento o la adopción. La ficha no lo deja claro; sí el artículo 5.Dos del Decreto Legislativo 1/2011 (BOE-A-2011-18161), que lo pone en el apartado de ese año y no en el de los dos siguientes.
- Castilla y León, partos múltiples: se calculan los 901 € de los dos años siguientes. El año del parto se calcula si son dos hijos nacidos ese mismo año: la mitad de lo que toca por los dos nacimientos. Con tres o más, con alguna discapacidad o si uno nació el año anterior, no se calcula.

- Illes Balears, nacimiento (2024 y 2025): por encima del límite toca la mitad. Con el primer hijo el límite es el general. Con más hijos puede valer el de familia numerosa o monoparental: entre los dos límites se avisa y no se rebaja.
- Madrid, año en que se pasa del primer al segundo ciclo de infantil: el máximo es el del primer ciclo, porque la ficha lo fija para quien lo curse «durante el ejercicio».
- Castilla-La Mancha, libros: el máximo es el de cada hijo por el número de hijos con derecho, aplicado al total. Lo dice expresamente la ficha. Un hijo sin gastos no suma máximo.
- Asturias, libros: se reparte lo pagado y cada progenitor conserva su máximo entero.
- Castilla y León, cuidado de hijos: se reparte la deducción con el máximo ya aplicado, que es lo más prudente. Con ayudas para la empleada de hogar puede corresponder algo más.
- Donde la ficha prorratea por días (Comunitat Valenciana, Región de Murcia) se cuenta por meses.
- Si la misma factura entra en dos deducciones compatibles, no se comprueba que la suma no supere lo pagado, salvo en Castilla y León.

## Inversiones

- Se calculan las que tienen un porcentaje y un máximo claros. Salen siempre condicionadas: hay que mantener la inversión varios años y la sociedad tiene que cumplir lo suyo.
- Siguen sin calcular las que se reparten entre varios años, comparten límite con otras o dependen de la cuota.
- Varias por el mismo dinero son incompatibles. Se tratan como incompatibles siempre, para no prometer de más.

## Propuestas rechazadas

La auditoría propuso también esto y no se ha aplicado:

| Propuesta | Por qué no |
|---|---|
| Asturias, emancipación de 2022: descartar a los 35 años | La ficha se contradice: el título dice «hasta 35 años» y el requisito, «menos de 35». Se deja y se avisa |
| Asturias, fincas de 2022: limitar el gasto al 10 % | La ficha limita la deducción, no el gasto. Sigue sin calcular |
| Castilla-La Mancha: importe entero para cada progenitor si los dos cumplen la renta | La ficha remite a las normas del mínimo por descendientes, que ya reparten a medias |
| Comunitat Valenciana: descartar con la base imponible por encima de 30.000 € | El límite es de base liquidable, que es menor. Quitaría derechos |
| Murcia, guardería y renovables: no dividir entre dos | La web ya pide el gasto de todos antes de dividir |
| Murcia, vivienda: dejar sumar jóvenes y familia numerosa | La excepción es para el régimen transitorio, no para la de jóvenes |

## Discrepancias

- Galicia, material escolar (2025): con 800 € de material y ningún libro, Renta WEB Open da 105 € y la web, 45 €. El simulador pide un solo importe, sin separar libros y material. La ficha limita el gasto en material a 300 €, y el 15 % son 45 €. Se sigue la ficha: quien declara tiene que aplicar ese límite antes de escribir el importe.
- Cantabria 2022, menor de 3 años con discapacidad: la ficha da 150 € por familiar y, para este caso, 100 + 100. Renta WEB Open da 300 € y es lo que se sigue. Con los mayores de 70 años se hace igual, porque la ficha los trata «de forma análoga». Renta WEB Open también suma 300 €, pero acepta las dos filas sin comprobar la edad ni la discapacidad.
- Galicia, alquiler con discapacidad: la ficha dice que se duplican «las cuantías», sin aclarar cuáles. Renta WEB Open duplica el porcentaje y el máximo en 2025, también con dos hijos. En los otros años se hace igual, porque la frase es la misma, pero no se ha comparado.
- Cataluña, alquiler entre varios: la ficha dice que cada uno aplica el 10 % del gasto total, o el máximo, dividido entre quienes tienen derecho. Renta WEB Open solo pregunta lo que pagó el titular y cuántos son, y divide solo el máximo. Con 6.000 € de un alquiler de 8.000 € entre dos da 500 €; según la ficha serían 400 €. Se sigue el simulador. Si todos pagan lo mismo, da igual.
- Cataluña, alquiler en conjunta (2022 y 2023): esas fichas no dicen que el máximo se doble; la de 2024, sí. Renta WEB Open da 600 € en 2023 y es lo que se sigue. En 2022 se hace igual, porque la ficha es la misma, pero no se ha comparado.
- Andalucía, hijo con discapacidad en conjunta: hasta 2024 se sumaban la de contribuyentes con discapacidad y la de asistencia. Lo dice la ficha de 2025 al anunciar el cambio de criterio, y Renta WEB Open las suma en 2024. En 2022 y 2023 se hace igual, sin comparar. Se avisa de que Hacienda podría discutirlo.
- Illes Balears, idiomas: la ficha dice que el máximo de 110 € por hijo se puede aplicar «de forma global» a los hijos con derecho al mínimo. La ventana de Renta WEB Open (2023) pide el «número de hijos que originan el gasto». Se cuenta solo a los que lo tuvieron y se avisa de que conviene confirmarlo.
- Comunitat Valenciana, hijos con discapacidad psíquica (2022 a 2024): una viñeta de la ficha dice «superior al 33 %»; la ley y el resto de la ficha, «igual o superior». Se sigue la ley.
- Galicia, talidomida: las fichas de 2023 y 2024 no la recogen. La de 2025 dice que vale desde 2023 y da la casilla 1038 para rectificar esos años. Se sigue la de 2025.
- Castilla y León, nacimiento, partos múltiples y familia numerosa: hasta 2024 la ficha reparte por mitades entre cónyuges aunque solo uno tenga derecho. La de 2025 solo lo mantiene si el otro no residió allí. Se sigue la de cada año.

## Otras

- Lo que es «por cada contribuyente» permite contar dos personas en una declaración conjunta. En las de porcentaje, el máximo que se enseña es el de una sola.
- Algunas incompatibilidades son solo por el mismo hijo, vivienda o donativo. Se tratan como totales para no prometer de más.
- Dos deducciones de 2024 (Extremadura, viviendas vacías; Illes Balears, ascendientes mayores de 65 años) solo eran para personas fallecidas antes de cierta fecha. No se calculan.
- Topes que varias deducciones comparten, como el 30 % de la cuota en el mecenazgo de La Rioja, se avisan pero no se suman entre ellas.
- Cambiar en una rectificación una deducción ya aplicada por otra incompatible: sigue sin confirmar. Sale siempre condicionada y con aviso (ver «Doctrina»).

## Doctrina

Consultas de la Dirección General de Tributos (DGT) y criterios del Tribunal Económico-Administrativo Central (TEAC), buscados en [doctrina.h1756.es](https://doctrina.h1756.es/) el 25-12-2026. Los criterios del TEAC en unificación obligan a Hacienda. La DGT no resuelve dudas sobre deducciones autonómicas: le tocan a cada comunidad (artículo 55.2.a de la Ley 22/2009; lo recuerda la V1349-26). Por eso las dudas autonómicas de este documento siguen abiertas.

| Duda | Qué dice | En la web |
|---|---|---|
| ¿Se puede pedir después una deducción olvidada? | Sí, rectificando la Renta del año que tocaba, no en otra posterior (V5302-26, sobre obras del edificio) | Es lo que se propone |
| ¿Se puede cambiar una deducción aplicada por otra incompatible? | Sin respuesta directa. Es una opción que no se puede cambiar fuera de plazo (artículo 119.3 de la Ley General Tributaria) cuando la norma da a elegir entre «regímenes jurídicos tributarios diferentes y excluyentes»; si no, es un derecho y se puede rectificar (TEAC 00/06769/2024 y 00/06913/2025). Ninguna de las dos trata de deducciones incompatibles entre sí | Condicionado y con aviso |
| ¿Tiene derecho a las ayudas por familia numerosa o discapacidad quien solo cuida a un familiar dependiente, con convenio especial? | Sí (TEAC 00/05409/2025, de 24-09-2026, sobre una Renta de 2022). La DGT decía que no | Añadido a los requisitos |
| ¿Hace falta el título de familia numerosa? | No: vale cualquier prueba de que se cumplía (TEAC 00/00816/2021) | Ya estaba, en la estatal |
| Vivienda anterior a 2013 que nunca se dedujo | Vale si no había obligación de declarar o no había cuota. No vale si hubo cuota y no se aplicó (TEAC 00/00765/2023) | Ya estaba |
| Alquiler anterior a 2015 con contrato nuevo | Sigue valiendo en la misma casa (V1140-20), también si cambia el dueño por herencia (V1191-22). Con varios inquilinos, solo la parte de cada uno (V2782-20). No vale para el hijo que se subroga y no pagaba antes de 2015 (V1476-22) | Añadida la parte de cada uno |
| Obras de eficiencia en una casa de varios | Cada dueño cuenta lo que pagó, en proporción a su parte, aunque la factura esté a nombre de uno (V5570-26). En individual, el máximo es para cada declaración (V5395-26). Las dos tratan de la del 60 % | Añadida la parte de cada uno |
| Los primeros 250 € de los donativos | Son para el conjunto, no para cada entidad (V1565-26) | Ya se calculaba así, con prueba |
