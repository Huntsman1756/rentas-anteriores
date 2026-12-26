# Casos comparados con Renta WEB Open

Comparados el 26-12-2026 con datos inventados. La columna «La web daba» es lo que calculábamos antes de comparar. Los resultados están en `tests/evaluacion-oficial.test.ts` y las decisiones, en `interpretaciones.md`.

**Dirección:** <https://www2.agenciatributaria.gob.es/wlpl/PARE-RW25/OPEN/index.zul?TACCESO=COLAB&EJER=2025>. La misma con `www6` lleva a Cl@ve: no es esa.

**Qué apuntar:** el importe de la deducción que da el simulador. En los casos con base liquidable, ajusta el sueldo hasta que la suma de 0500 y 0510 sea la indicada. Mejor con un sueldo que deje cuota de sobra, para que el límite no estropee la comparación.

Salvo que se diga otra cosa: Renta 2025, persona soltera, declaración individual, y nadie más con derecho a la deducción.

## Los que resolvían una duda

| # | Comunidad | Datos | La web daba | Renta WEB Open | Qué se hizo |
|---|---|---|---|---|---|
| 1 | Galicia | Nacida en 1995, discapacidad del 33 %, base de 21.000 €. Alquiler: 4.000 € | 400 € | 600 € | Corregida: también se duplica el porcentaje |
| 2 | C. Valenciana | Base liquidable de 28.500 €. Obras en general en la vivienda: 3.000 € | 300 € | 550 € | Corregida: se rebaja el máximo, no el importe |
| 3 | Cantabria, **Renta 2022** | Hijo de 1 año con discapacidad del 65 % | No lo calculaba | 300 € (150 € sin discapacidad) | Ya se calcula |

## Reglas corregidas en la auditoría

| # | Comunidad | Datos | La web daba | Renta WEB Open |
|---|---|---|---|---|
| 4 | C. Valenciana | Nacida en 1970, base liquidable de 28.500 €. Alquiler: 9.000 € | 400 € | 400 € |
| 5 | C. Valenciana | Lo mismo, con 30.000 € de base liquidable | 0 € | 0 € |
| 6 | C. Valenciana | Familia numerosa especial, base liquidable de 33.000 € | 330 € | 330 € |
| 7 | Andalucía | Mellizos nacidos en 2025 | 800 € | 800 € |
| 8 | Galicia | Un hijo en la ESO, material escolar de 800 € y ningún libro | 45 € | 105 €. No separa libros y material: se mantiene el límite de la ficha |
| 9 | Galicia | Obras de eficiencia de 10.000 € y certificado de 200 € | 1.500 € | 1.500 € |
| 10 | Cantabria | Hijo de 1 año con discapacidad del 65 % | 200 € | 200 € (100 € sin discapacidad) |
| 11 | Murcia | Base de 25.000 € exactos, un hijo, idiomas: 400 € | 0 € | 0 € |
| 12 | Canarias | Madre con discapacidad del 65 % a cargo y 3.000 € de cuotas de una empleada | 1.100 € | 1.100 € |
| 13 | Castilla-La Mancha | 10.000 € en participaciones de una empresa nueva | 2.000 € | 2.000 € |

## Comunidades sin ningún caso (17 a 23)

Los comparó el usuario el 26-12-2026. El simulador calcula todos los importes: ninguno se puede escribir a mano. Los hijos viven solo con quien declara.

| # | Comunidad | Datos | La web daba | Renta WEB Open | Qué se hizo |
|---|---|---|---|---|---|
| 17 | Castilla y León | Mellizos nacidos en 2025, sin más hijos, en un municipio de más de 5.000 habitantes. Base de 25.000 €, sin Bono Nacimiento | 1.010 € por uno; el parto múltiple, sin calcular | 2.485 € (0986) y 1.242,50 € (0987) | Ya se calculan dos hijos a la vez |
| 18 | Castilla y León | Primer hijo, nacido en 2025, con discapacidad del 33 %. Mismo municipio y misma base | No lo calculaba | 2.020 € | Ya se calcula el doble |
| 19 | Cataluña | Nacida en 1995, base de 25.000 €. Dos inquilinos con derecho; el alquiler es de 8.000 € y ella paga 6.000 € | 500 € | 500 € (con 3.000 €, 300 €) | Coincide. La ficha dice otra cosa: ver «Discrepancias» |
| 20 | Illes Balears | Primer hijo, nacido en 2025. Base de 60.000 €, residente también en 2024 | 800 €, con aviso | 400 € | Corregida: se aplica la mitad si se conoce la base |
| 21 | Illes Balears | Guardia civil en Menorca todo el año, base de 30.000 €. Alquiler: 6.000 € | No lo calculaba | 2.000 € | Ya se calcula, y la pregunta nombra a policías y guardias civiles |
| 22 | La Rioja | Mellizos nacidos en 2025, sin más hijos. Base de 25.000 € | 600 € por uno, con aviso | 1.470 € (735 € si viven con los dos) | Ya se calculan dos hijos a la vez |
| 23 | Extremadura | Tiene ELA y su madre, a su cargo, también | 2.000 €, con aviso | 4.000 € (2.000 € solo por la madre) | Ya se suman |

## De la segunda tanda (14 a 16)

| # | Comunidad | Datos | La web daba | Renta WEB Open | Qué se hizo |
|---|---|---|---|---|---|
| 14 | C. Valenciana | Base liquidable de 28.500 €. Bicicleta eléctrica de 700 €, sin ayudas | 35 € | 70 € | Corregida: se rebaja el máximo, como en las obras |
| 15 | Galicia | Nacida en 1995, discapacidad del 33 %, dos hijos menores, base de 21.000 €. Alquiler: 2.500 € | 1.000 € | 1.000 € | Coincide |
| 16 | Cantabria, **Renta 2022** | Madre de 75 años con discapacidad del 65 % a cargo | 300 € | 300 € con las dos filas, 150 € con una | Se mantiene. La ventana suma las dos filas sin comprobar edad ni discapacidad: confirma la cuenta, no el derecho |

## Límites que ya calculábamos (24 a 32)

Renta 2025. «Base» es la imponible (0435 + 0460), salvo que se diga otra cosa. Coinciden todos.

| # | Comunidad | Datos | La web y Renta WEB Open | Lo que confirma |
|---|---|---|---|---|
| 24 | Aragón | Hijo nacido en 2024, guardería: 1.200 €. Base de 35.500 € y liquidable de 34.000 €, por 1.500 € a un plan de pensiones | 180 € | El límite de 35.000 € es de base liquidable, aunque la ficha cite las casillas de la imponible |
| 25 | Aragón | Hijo nacido en 2022, guardería: 1.200 €. Base de 25.000 € | 125 € | El máximo del año en que cumple 3 |
| 26 | Aragón | Tercer hijo, nacido en 2025; los otros, de 2018 y 2020. Base de 35.000 € | 600 € | Se restan los mínimos antes de mirar el límite de 21.000 € |
| 27 | Asturias | Nacida en octubre de 1989, base de 25.000 €. Alquiler: 6.000 € | 1.500 € | Cuenta el año en que se cumplen 36 |
| 28 | Asturias | La misma persona, con 1.200 € de gastos vitales antes de su cumpleaños | 1.000 € | El máximo del tramo de 31 a 35. La ventana no pide la fecha del gasto: no comprueba que fuera antes de cumplir 36 |
| 29 | Asturias | Nacida en 1994, base de 25.000 €. Gastos vitales: 2.000 € | 1.500 € | Con dos tramos, el máximo más alto, se pagara cuando se pagara |
| 30 | Cataluña | Nacida en 1995, base de 35.000 €. Alquiler: 8.000 €, ella sola | 500 € | Se resta el mínimo personal antes de mirar el límite de 30.000 € |
| 31 | Extremadura | Nacida en 1985, se mudó en enero de 2025 a un pueblo de menos de 3.000 habitantes. Base de 25.000 €; casilla 0546: 2.107 € | 316,05 € (1105) y 1.053,50 € (2009) | Las dos se calculan sobre la cuota íntegra, no sobre lo que queda |
| 32 | La Rioja | Nacida en 1995, contrato nuevo de luz: 800 €. Base liquidable general de 18.030 € exactos, sin ahorro | 120 € | Con la cifra exacta sí hay derecho |

## De 2022 a 2024 (33 a 48)

«Base» es la imponible (0435 + 0460) y quien declara no tiene pareja, salvo que se diga otra cosa. Todos se calculan en una ventana o salen solos; en ninguno se puede escribir la deducción a mano.

Simulador de cada año: <https://www2.agenciatributaria.gob.es/wlpl/PARE-RW24/OPEN/index.zul?TACCESO=COLAB&EJER=2024>, cambiando el año en los dos sitios (`RW23` y `2023`, `RW22` y `2022`).

| # | Comunidad y año | Datos | La web daba | Renta WEB Open | Qué se hizo |
|---|---|---|---|---|---|
| 33 | Castilla y León 2022 | Base de 36.000 €. Cuatro hijos, familia numerosa | No lo calculaba | 1.320 € | Ya se calcula: 500 + 820 |
| 34 | Illes Balears 2023 | Base de 25.000 €. Hijo que vive con los dos. Libros: 600 €, la mitad cada uno | 110 € | 110 € | Coincide: el máximo se reparte |
| 35 | Illes Balears 2023 | Base de 30.000 €. Dos hijos. Idiomas: 1.000 € del primero | 110 € | 110 € con un hijo, 150 € con dos | Se mantiene 110 € y se avisa: la ventana de 2023 pide los hijos «que originan el gasto», pero el manual (pág. 1447) habla de un límite global para los hijos con derecho al mínimo |
| 36 | Canarias 2023 | Base de 25.000 €. Dos hijos. Libros: 400 € del primero | 120 € | 120 € | Coincide, dejando vacío el segundo hijo |
| 37 | Canarias 2023 | Base de 32.000 €. Vivienda de 2011. Hipoteca: 10.000 € | No lo calculaba | 316,40 € | Ya se calcula, con el máximo estatal de 9.040 € |
| 38 | Asturias 2023 | Base de 20.000 €. Hijo de 2022 que vive con los dos. Guardería: 4.000 €, la mitad cada uno | 250 € | 250 € | Coincide: el máximo se reparte |
| 39 | Aragón 2023 | Base de 20.000 €. Tres hijos, familia numerosa. Libros: 40 € de cada uno | 120 € | 120 € | Coincide: los 75 € son un máximo |
| 40 | Cataluña 2023 | Matrimonio en conjunta, de 1995, base de 30.000 €. Alquiler: 8.000 € | 300 € | 600 € | Corregida, también en 2022, que tiene la misma ficha |
| 41 | Galicia 2023 | Base de 20.000 €, municipio de menos de 5.000 habitantes. Hijo de 2022 | 360 € | 360 € | Coincide: el 20 % más es solo para el año del nacimiento |
| 42 | Galicia 2023 | Cinco hijos, familia numerosa especial | No lo calculaba | 1.150 € (1.000 € en general) | Ya se calcula, también en 2024 y 2025 |
| 43 | C. Valenciana 2023 | Base liquidable de 40.000 €, municipio en riesgo. Hijo de 2023 | 462 € | 462 € | Coincide: el hijo cuenta si no se cobra por él la de nacimiento. La ventana no lo comprueba, solo lo dice en una nota |
| 44 | Andalucía 2024 | Matrimonio en conjunta, base de 24.000 €. Hijo con discapacidad del 33 % | 100 € | 100 € (0858) + 150 € (0856) | Corregida, también en 2022 y 2023, con aviso del cambio de criterio de 2025 |
| 45 | Castilla y León 2024 | Nacida en 1996, base de 20.000 €. Alquiler: 3.600 €. Ayudas: 3.000 € | 459 € | 459 € | Coincide con la corrección hecha antes de comparar |
| 46 | Cantabria 2024 | Nacida en 1995, base de 35.000 €. Alquiler: 6.000 € | 300 € | 300 €, también con 50.000 € | Coincide: ya no hay límite de renta |
| 47 | Castilla-La Mancha 2024 | Base de 20.000 €. Hijo de 2021 que vive con los dos. Guardería: 600 € cada uno | 125 € | 125 € | Coincide: el máximo de 250 € se reparte |
| 48 | Madrid 2024 | Base de 30.000 €. Hijo de 2021 que cambia de ciclo en septiembre. Escolaridad: 7.000 € | 1.031 € | 1.031 € | Coincide: la casilla dice «total o parcialmente» |

Las ventanas de 34, 35, 36, 38, 39, 41 y 42 no comprueban los hijos de los datos personales: confirman la cuenta, no el derecho.

## Muestra al azar de 2022 (49 a 73)

Para estimar cuánto falla la web, no para resolver dudas. **Coinciden los 25.** Son 24 deducciones sorteadas entre las 149 corrientes que se calculan en 2022 (semilla 20221226, al menos una por comunidad), más una de Madrid añadida a mano. La comparación fue a ciegas: los importes de la web se guardaron antes de tener los del simulador.

**Qué permite decir.** Con 24 aciertos de 24, la proporción de fallos en casos como estos estaría por debajo del 12 %, con un 95 % de confianza. Es una aproximación, porque el sorteo reserva una plaza por comunidad. **Qué no permite decir:** nada de las estatales, de las deducciones raras o que no se calculan, ni de 2023 a 2025. Tampoco mide si una persona real contesta bien: aquí los datos ya venían elegidos. Los metió en el simulador un agente automático.

Renta 2022, persona sin pareja, declaración individual. «Base» es la imponible (0435 + 0460), y los hijos viven solo con ella y sin discapacidad, salvo que se diga otra cosa.

| # | Comunidad | Datos | Deducción (casilla) | Web y Renta WEB Open |
|---|---|---|---|---|
| 49 | Andalucía | Nacida en 1980, base de 30.000 €. Dona 1.000 € a una entidad dedicada solo a defender el medio ambiente | Donativos con finalidad ecológica (0851) | 100 € |
| 50 | Aragón | Nacida en 1980, base de 35.000 €. Dona 1.000 € a una entidad de investigación científica | Donaciones con finalidad ecológica y en investigación (0870) | 200 € |
| 51 | Asturias | Nacida en 1980, base de 45.000 €. Cinco hijos, de 2008, 2010, 2012, 2015 y 2018. Familia numerosa especial | Familias numerosas (0891) | 2.000 € |
| 52 | Canarias | Nacida en 1975, base de 30.000 €. Su madre, de 1945, vive con ella todo el año, sin rentas y con discapacidad del 65 % | Familiares dependientes con discapacidad (0941) | 600 € |
| 53 | Cantabria | Nacida en 1990, base imponible y liquidable de 25.000 €. Vive en un municipio en riesgo de despoblamiento. Hijo de 2021. Guardería: 2.500 € | Gastos de guardería en zonas rurales en riesgo (0820) | 750 € |
| 54 | Castilla-La Mancha | Nacida en 1985, base de 8.500 €. Hijo de 2014. Libros de texto: 150 €, sin becas | Gastos en libros de texto e idiomas (0965) | 100 € |
| 55 | Castilla y León | Nacida en 1985, base de 30.000 €. Vive en un municipio de menos de 5.000 habitantes. Hijos de 2016, 2019 y 2022 | Nacimiento o adopción de hijos (0986) | 3.300 € |
| 56 | Cataluña | Nacida en 1980, base de 35.000 €. Dona 500 € a un centro de investigación de una universidad catalana | Donativos para investigación científica (1002) | 125 € |
| 57 | C. Valenciana | Nacida en 1970, base **liquidable** de 28.500 €. Su madre, de 1942, vive con ella todo el año, sin rentas ni discapacidad | Ascendientes mayores de 75 años (1090) | 98,50 € |
| 58 | Extremadura | Nacida en 1985, con sueldo, base de 22.000 €. Hijo de 2017. Ludoteca y campamento urbano autorizados: 3.000 € | Cuidado de hijos menores de hasta 14 años (1017) | 300 € |
| 59 | Galicia | Nacida en 1975, base de 35.000 €. Obras de eficiencia energética en su casa, terminadas en 2022: 6.000 €. Certificado y registro: 100 € | Obras de mejora de eficiencia energética (0825) | 1.000 € |
| 60 | Illes Balears | Nacida en 1988, con sueldo, base de 30.000 €. Hijo de 2020. Escuela infantil: 1.500 €, sin ayudas | Gastos por descendientes menores de seis años (conciliación) (0914) | 600 € |
| 61 | La Rioja | Nacida en 1990, con sueldo, base liquidable general de 17.000 €, sin ahorro. Vive en un pequeño municipio de la lista. Hijo de 2021. Escuela infantil: 1.500 €, sin ayudas | Escuelas infantiles en pequeños municipios (1069) | 450 € |
| 62 | Murcia | Nacida en 1982, base de 18.000 €. Hijos de 2012 y 2015, en primaria. Compra los libros y el material, sin becas | Material escolar y libros de texto (1059) | 240 € |
| 63 | C. Valenciana | Nacida en 1988, base **liquidable** de 25.000 €. Hijos de 2018 y 2022, los dos con discapacidad física del 65 % | Nacimiento o adopción de hijos con discapacidad (1085) | 303 € |
| 64 | Castilla-La Mancha | Nacida en 1982, base de 20.000 €. Hijos de 2010, 2013 y 2016. Familia numerosa. Alquiler de todo el año: 2.400 € | Arrendamiento de vivienda por familias numerosas (0213) | 360 € |
| 65 | Illes Balears | Nacida en 1975, base de 25.000 €. Tiene una discapacidad física del 40 % | Declarantes con discapacidad (0906) | 88 € |
| 66 | Castilla y León | Nacida en 1980, base imponible y liquidable de 30.000 €. Dona 800 € a una universidad pública de la comunidad | Donaciones para investigación, desarrollo e innovación (0973) | 120 € |
| 67 | Castilla y León | Nacida en 1995, base de 20.000 €, municipio de más de 10.000 habitantes. Alquiler: 2.000 €, sin ayudas | Alquiler de vivienda habitual para jóvenes (0975) | 400 € |
| 68 | Cantabria | Nacida en 1970, con discapacidad del 65 %, base de 35.000 €. Obras de accesibilidad en su casa: 12.000 €. Nada pendiente de años anteriores | Obras de mejora (0950) | 1.500 € |
| 69 | C. Valenciana | Nacida en 1980, con discapacidad física del 65 %, base **liquidable** de 25.000 €. Paga 5.000 € por comprar su vivienda habitual, sin contar intereses | Adquisición de vivienda habitual por personas con discapacidad (1093) | 250 € |
| 70 | Illes Balears | Nacida en 1980, base de 30.000 €. Dona 300 € a una entidad inscrita del tercer sector | Donaciones a entidades del tercer sector (0913) | 41,25 € |
| 71 | C. Valenciana | Nacida en 1975, base de 40.000 €. Placas solares en su vivienda habitual: 6.000 €, sin ayudas y con certificado del IVACE | Instalaciones de autoconsumo de energía eléctrica (1114) | 2.400 € |
| 72 | Canarias | Nacida en 1980, base de 35.000 €. Hijos de 2010, 2013 y 2016. Familia numerosa general, sin discapacidad | Familia numerosa (0925) | 540 € |
| 73 | Madrid | Nacida en 1985, base de 30.000 €. Hijo de 2012, en un colegio privado sin concierto. Escolaridad: 3.000 €. Uniforme: 200 € | Gastos educativos (1044) | 460 € |

Lo que se vio de paso:

- **La ventana comprueba menos de lo que pide la ley.** No mira si la entidad da derecho en los donativos (49, 50, 56, 66 y 70), ni el certificado del IVACE (71), ni si el colegio es privado (73). Que acepte un importe no prueba que haya derecho.
- **53:** con 33.000 € de base sigue dando 750 €. Es lo correcto: al límite de 22.946 € se llega después de restar el mínimo personal y familiar.
- **61:** además salen 1.200 € en la 1163, la de residir en un pequeño municipio con un hijo de 0 a 3 años. Es otra deducción, compatible, y la web también da 1.200 € por doce meses.
- **68:** lo que no cabe este año (300 €) pasa a la 0956, para los dos siguientes.

## Pendientes de comparar

Nada por ahora. Las tres dudas que quedaban se comprobaron el 26-12-2026:

- **Canarias 2023, vivienda (37):** con 32.999 € da 316,40 €; con 33.000 € y con 40.000 €, nada. El límite es el de la ficha, menos de 33.000 €, y no los 45.500 € anotados antes.
- **Castilla y León 2024, alquiler (45):** nacida en 1988, nada; en 1989, 459 €. Hay que tener menos de 36 años, como dice la ficha.
- **Illes Balears 2023, idiomas (35):** la ventana pide el «número de hijos que originan el gasto», pero el manual de 2023 (pág. 1447) dice que el límite puede aplicarse de forma global al conjunto de hijos con derecho al mínimo. Se mantiene el cálculo prudente (solo hijos con gasto) y se deja aviso para confirmarlo.

Al apuntar un resultado, di si el simulador pidió el dato o dejó escribir el importe a mano. Si se escribe a mano, no comprueba nada y el caso no sirve.

Lo que coincida se añade a `tests/evaluacion-oficial.test.ts`, en «Renta WEB Open», con la fecha. Si algo no coincide, se corrige la regla y se añade a `src/data/correcciones.ts`.
