# Mantenimiento

`npm run vigilar` avisa de tres cosas: leyes que cambian en el BOE, plazos que se acercan o ya han pasado, y Rentas nuevas. Se ejecuta cada semana junto al control de fichas. No cambia ninguna regla.

## Si cambia una ley

1. Lee en el BOE los artículos que cita el aviso y mira **desde qué fecha** tienen efecto. Muchos cambios son solo para la Renta siguiente.
2. Si afecta a un año de la web, compáralo con la ficha de la AEAT de ese año. Si no coinciden, anótalo en `interpretaciones.md`.
3. Si es para una Renta futura, apúntalo abajo.
4. Solo después, `npm run vigilar -- --aceptar`.

## Si se corrige un error

1. Añade antes la prueba que falla (`tests/perfiles.test.ts` o `tests/perfiles-fichas.json`).
2. Corrige la regla.
3. Añade una línea en `src/data/correcciones.ts`: sale en la página pública de correcciones.

## Retirar un ejercicio

El plazo general es de cuatro años desde que acaba el de presentación. La Renta 2022 acaba, como fecha orientativa, el 30-6-2027. Hay casos con más plazo (interrupciones, declaraciones presentadas tarde): no borres los datos ese mismo día.

1. Mientras se decida, la web ya marca el año como cerrado y no suma su dinero.
2. Para retirarlo, quita el año de `ANIOS` en `src/data/madrid.ts`. TypeScript y las pruebas señalan el resto: reglas, casillas, huellas y normas.
3. Quita o redirige su guía `rectificar-renta-<año>`, y revisa los textos que dicen «de 2022 a 2025» (portada, `Base.astro`, `public/compartir.png` con `npm run compartir`).
4. Las anotaciones guardadas de ese año dejan de leerse. Compruébalo en `tests/seguimiento.test.ts`.

## Incorporar la Renta 2026

La campaña empieza en abril de 2027. El aviso salta cuando la AEAT publica las fichas.

1. Descarga los manuales y regenera el inventario con `python scripts/manuales.py`.
2. Añade 2026 a `ANIOS` (`src/data/madrid.ts`) y a `GUIA` (`src/lib/informe.ts`). No copies las reglas de 2025: lee cada ficha.
3. En las comunidades, usa `como: 2025` solo si la ficha dice lo mismo, cifras incluidas.
4. Saca las casillas de la orden del modelo 100 de ese año. Los números cambian de deducción.
5. Regenera: `node scripts/normas.mjs`, `node scripts/cobertura.mjs`, `npm run fuentes:aceptar`.
6. Añade perfiles a los dos lados de cada límite nuevo.

### Cambios ya conocidos para 2026

Son del texto consolidado del BOE a 26-12-2026. Hay que confirmarlos con la ficha. **No se aplican a los años de la web.**

| Norma | Qué cambia |
|---|---|
| Ley del IRPF, art. 68.6 (Real Decreto-ley 29/2026) | Deducción estatal por alquiler: 10 %, con base imponible de menos de 33.007,20 € y hasta 11.630 € de base. En vigor desde el 8-10-2026 |
| Ley del IRPF, disposición transitoria 32.ª | Cambia su redacción: revisar los límites que fija |
| Extremadura, ley publicada el 4-8-2026 | Efectos desde el 1-1-2026. Material escolar: 30 €. Límites de 30.000 € y 55.000 € |
| Comunitat Valenciana, Ley 5/2026 | Revisar todas sus deducciones |
| Cantabria, Ley 5/2026 | Deducciones nuevas (apartados 18 a 20) |

Castilla-La Mancha, Ley 1/2026: tiene efectos desde 2025 y ya está recogida.

## Fechas

| Cuándo | Qué |
|---|---|
| Marzo de 2027 | Quitar de `aviso.astro` la frase sobre las copias de seguridad anteriores |
| Abril de 2027 | Renta 2026 |
| 30-6-2027 | Fecha orientativa de la Renta 2022 |
