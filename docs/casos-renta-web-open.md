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

## Pendientes de comparar

De 2022 a 2024, elegidos con cinco agentes y comprobados después con la ficha de su año y el motor. Cada uno distingue entre dos lecturas. «Base» es la imponible (0435 + 0460) y quien declara no tiene pareja, salvo que se diga otra cosa. Hijos sin discapacidad que viven solo con esa persona, salvo que se diga otra cosa.

Simulador de cada año: <https://www2.agenciatributaria.gob.es/wlpl/PARE-RW24/OPEN/index.zul?TACCESO=COLAB&EJER=2024>, cambiando el año en los dos sitios (`RW23` y `2023`, `RW22` y `2022`).

### Renta 2022

| # | Comunidad | Datos | La web da | La otra lectura | Qué aclara |
|---|---|---|---|---|---|
| 33 | Castilla y León | Nacida en 1980, base de 36.000 €. Cuatro hijos, de 2010, 2012, 2015 y 2018. Título de familia numerosa | No lo calcula | 1.320 € (500 + 820) | Cómo se suma el cuarto hijo |

### Renta 2023

| # | Comunidad | Datos | La web da | La otra lectura | Qué aclara |
|---|---|---|---|---|---|
| 34 | Illes Balears | Nacida en 1985, casada, individual, base de 25.000 €. Hijo de 2014 que vive con los dos. Libros de texto: 600 €, la mitad cada uno | 110 € | 220 € | La ficha dice en un párrafo que el máximo se reparte y en otro que no |
| 35 | Illes Balears | Nacida en 1985, base de 30.000 €. Hijos de 2012 y 2014. Idiomas extraescolares: 1.000 € del primero y nada del segundo | 110 € | 150 € | Si el máximo conjunto cuenta también al hijo sin gasto |
| 36 | Canarias | Nacida en 1985, base de 25.000 €. Hijos de 2014 y 2016, en primaria. Libros y material: 400 € del primero y nada del segundo | 120 € | 180 € | Lo mismo, con los 60 € del segundo hijo |
| 37 | Canarias | Nacida en 1980, base de 32.000 €. Vivienda comprada en 2011, con deducción antes de 2013. Hipoteca pagada: 10.000 €. Apunta solo la autonómica | No lo calcula | 316,40 € con máximo de 9.040 €; 350 € sin él | Qué máximo tiene |
| 38 | Asturias | Nacida en 1990, sin casar, base de 20.000 €. Hijo de marzo de 2022 que vive con los dos progenitores. Guardería: 4.000 €, la mitad cada uno. Concejo sin riesgo de despoblación | 250 € | 300 € | Si se reparte el máximo de 500 € o solo el gasto |
| 39 | Aragón | Nacida en 1980, base de 20.000 €. Hijos de 2011, 2013 y 2015, familia numerosa general. Libros: 40 € de cada uno | 120 € | 225 € | Si los 75 € por hijo son una cantidad fija o un máximo |
| 40 | Cataluña | Matrimonio en conjunta, los dos de 1995 y en el contrato, base de 30.000 €. Alquiler: 8.000 € | 300 € | 600 € | La ficha de 2024 dobla el máximo en conjunta; la de 2023 no lo dice |
| 41 | Galicia | Nacida en 1990, base de 20.000 €, municipio de menos de 5.000 habitantes. Hijo de 2022 | 360 € | 432 € | Si el 20 % más vale también los dos años siguientes al nacimiento |
| 42 | Galicia | Nacida en 1980, base de 60.000 €. Cinco hijos, de 2009, 2011, 2013, 2015 y 2018. Familia numerosa especial | No lo calcula | 1.150 €, 1.000 € o 1.650 € | Desde qué cantidad y por qué hijos se suman 250 € |
| 43 | C. Valenciana | Nacida en 1990, base liquidable de 40.000 €, municipio en riesgo de despoblamiento. Hijo de 2023 | 462 € | 330 € | Si cuenta el hijo cuando la renta impide cobrar la de nacimiento |

### Renta 2024

| # | Comunidad | Datos | La web da | La otra lectura | Qué aclara |
|---|---|---|---|---|---|
| 44 | Andalucía | Matrimonio en conjunta, los dos de 1980, base de 24.000 €. Hijo de 2014 con discapacidad del 33 %. Apunta por separado «contribuyentes con discapacidad» y «asistencia» | Solo 100 € de asistencia | 100 € + 150 € | Si en 2024 se sumaban las dos por un hijo |
| 45 | Castilla y León | Nacida en 1996, base de 20.000 €, municipio de más de 10.000 habitantes. Alquiler: 3.600 €. Ayudas de 2024: 3.000 € | 459 € (hasta hoy daba 120 €) | 120 € | Si las ayudas se restan antes o solo limitan el resultado |
| 46 | Cantabria | Nacida en 1995, base imponible y liquidable de 35.000 €, municipio sin riesgo. Alquiler: 6.000 € | 300 € | 0 € | Si desapareció el límite de renta de 2023, que la ficha de 2024 no cita |
| 47 | Castilla-La Mancha | Nacida en 1990, sin casar, base de 20.000 €. Hijo de 2021 que vive con los dos progenitores. Guardería: 600 € cada uno | 125 € | 180 € | Si se reparte el máximo de 250 € del año en que cumple 3 |
| 48 | Madrid | Nacida en 1988, base de 30.000 €. Hijo de 2021: hasta junio, primer ciclo de infantil; desde septiembre, segundo. Escolaridad en centro privado sin precio público: 7.000 € | 1.031 € | 927,90 € | Qué máximo toca el año en que cambia de ciclo |

Si hay poco tiempo, los que afectan a más gente: 34, 38, 40, 44, 46 y 37.

Al apuntar un resultado, di si el simulador pidió el dato o dejó escribir el importe a mano. Si se escribe a mano, no comprueba nada y el caso no sirve.

Lo que coincida se añade a `tests/evaluacion-oficial.test.ts`, en «Renta WEB Open», con la fecha. Si algo no coincide, se corrige la regla y se añade a `src/data/correcciones.ts`.
