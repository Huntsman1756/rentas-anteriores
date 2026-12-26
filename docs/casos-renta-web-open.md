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

## Pendientes de comparar

Preparados el 26-12-2026 y sin comparar todavía. «La web da» está calculado con el motor de la web.

### De la tanda anterior

| # | Comunidad | Datos | La web da | Si sale otra cosa |
|---|---|---|---|---|
| 14 | C. Valenciana | Base liquidable de 28.500 €. Bicicleta eléctrica de 700 €, sin ayudas | 35 € | 70 €: se rebaja el máximo, como en las obras |
| 15 | Galicia | Discapacidad del 33 %, dos hijos menores, base de 21.000 €. Alquiler: 2.500 € | 1.000 € | 500 €: con hijos solo se duplica el máximo |
| 16 | Cantabria, **Renta 2022** | Madre de 75 años con discapacidad del 65 % a cargo | 300 € | 150 € o 200 €: no se duplica como en los menores de 3 años |

### De las siete comunidades nuevas

Todos son de Renta 2025. Aquí «base» es la imponible (0435 + 0460), salvo que se diga otra cosa. Los hijos viven solo con quien declara.

Comprueban límites que ya calculamos:

| # | Comunidad | Datos | La web da | Si sale otra cosa |
|---|---|---|---|---|
| 24 | Aragón | Hijo nacido en 2024, guardería: 1.200 €. Base de 35.500 € y 1.500 € a un plan de pensiones: la liquidable (0500 + 0510) queda en 34.000 € | 180 € | 0 €: el límite de 35.000 € es de base imponible. La ficha dice «liquidable», pero cita las casillas de la imponible |
| 25 | Aragón | Hijo nacido en 2022, guardería: 1.200 €. Base de 25.000 € | 125 € | 180 €: no aplica el máximo del año en que cumple 3 |
| 26 | Aragón | Tercer hijo, nacido en 2025; los otros, de 2018 y 2020. Base de 35.000 € | 600 € | 500 €: no resta los mínimos antes de mirar el límite de 21.000 € |
| 27 | Asturias | Nacida en octubre de 1989 (cumple 36), base de 25.000 €. Alquiler: 6.000 € | 1.500 € | 500 €: no cuenta el año en que se cumplen 36 |
| 28 | Asturias | La misma persona, con 1.200 € de transporte pagados antes de su cumpleaños (gastos vitales) | 1.000 € | 0 €: mira la edad a 31 de diciembre |
| 29 | Asturias | Nacida en 1994 (cumple 31), base de 25.000 €. Gastos vitales: 2.000 € | 1.500 € | 1.000 €: no aplica el máximo del tramo más favorable |
| 30 | Cataluña | Nacida en 1995, base de 35.000 €. Alquiler: 8.000 €, ella sola | 500 € | 0 €: no resta el mínimo personal antes de mirar el límite de 30.000 € |
| 31 | Extremadura | Nacida en 1985, se mudó en enero de 2025 a un pueblo de menos de 3.000 habitantes. Base de 25.000 € | El 15 % y el 50 % de la casilla 0546, cada una | La segunda sale menor: se calcula sobre lo que queda. **Apunta también la 0546** |
| 32 | La Rioja | Nacida en 1995, contrato nuevo de luz desde marzo: 800 €. Base liquidable general (0500) de 18.030 € exactos, sin ahorro | 120 € | 0 €: con la cifra exacta ya no hay derecho |

El 27 y el 28 se pueden meter en una sola declaración.

Al apuntar el resultado, di también si el simulador pidió el dato o dejó escribir el importe a mano. Si se escribe a mano, no comprueba nada y el caso no sirve.

Lo que coincida se añade a `tests/evaluacion-oficial.test.ts`, en «Renta WEB Open», con la fecha. Si algo no coincide, se corrige la regla y se añade a `src/data/correcciones.ts`.
