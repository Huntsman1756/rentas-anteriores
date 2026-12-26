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

## Pendientes de comparar

| Comunidad | Datos | La web da | Si sale otra cosa |
|---|---|---|---|
| C. Valenciana | Base liquidable de 28.500 €. Bicicleta eléctrica de 700 €, sin ayudas | 35 € | 70 €: se rebaja el máximo, como en las obras |
| Galicia | Discapacidad del 33 %, dos hijos menores, base de 21.000 €. Alquiler: 2.500 € | 1.000 € | 500 €: con hijos solo se duplica el máximo |
| Cantabria, **Renta 2022** | Madre de 75 años con discapacidad del 65 % a cargo | 300 € | 150 € o 200 €: no se duplica como en los menores de 3 años |

Lo que coincida se añade a `tests/evaluacion-oficial.test.ts`, en «Renta WEB Open», con la fecha. Si algo no coincide, se corrige la regla y se añade a `src/data/correcciones.ts`.
