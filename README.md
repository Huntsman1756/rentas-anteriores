# Rentas anteriores

[![Pruebas](https://github.com/Huntsman1756/rentas-anteriores/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Huntsman1756/rentas-anteriores/actions/workflows/ci.yml)
[![Licencia MIT](https://img.shields.io/badge/licencia-MIT-blue.svg)](LICENSE)

**Úsala en [rentas.h1756.es](https://rentas.h1756.es/)**: gratis, sin registro y sin enviar tus datos.

Unas preguntas para saber qué deducciones estatales y autonómicas pudiste olvidar en la Renta de 2022, 2023, 2024 y 2025, cuánto podrías recuperar, hasta cuándo puedes corregirlo y dónde está la ficha oficial.

[![¿Olvidaste deducciones en la Renta? Mira qué pudiste dejarte de 2022 a 2025 y si aún puedes pedirlo](public/compartir.png)](https://rentas.h1756.es/)

> [!IMPORTANT]
> Esto no es asesoramiento fiscal ni una web de la Agencia Tributaria. Los resultados pueden contener errores u omisiones: no confirman el derecho a deducir ni garantizan una devolución. Antes de aplicar o descartar una deducción, revisa con tu asesor fiscal la normativa de ese ejercicio, los justificantes y el plazo. Más en [alcance y límites de responsabilidad](https://rentas.h1756.es/aviso/).

## Qué hace

- **Cubre** 15 deducciones estatales, las más comunes, las 23 autonómicas de Madrid y 381 de las otras catorce comunidades de régimen común.
- **Señala lo que podría encajar** y enumera lo que falta por comprobar. En las estatales y las de Madrid comprueba parte de los requisitos. En las demás solo descarta por edad o por ingresos, y si el límite es claro.
- **Estima cuánto se podría recuperar como mucho**, en tres niveles: calculada, condicionada y sin calcular. Tiene en cuenta porcentajes, máximos, reparto e incompatibilidades de cada año. Lo que se calcula en cada comunidad está en [`docs/cobertura.md`](docs/cobertura.md).
- **Prepara un informe** para llevarlo a un asesor.
- **No envía nada.** No pide documentos ni datos identificativos, y la política de seguridad de la página (`connect-src 'none'`) impide enviar las respuestas.

## Qué no hace

- No calcula la declaración completa ni mira reducciones, como la de planes de pensiones.
- No cubre País Vasco ni Navarra, que tienen su propio IRPF.
- De las estatales faltan las de actividades económicas, patrimonio histórico, Ceuta, Melilla y La Palma, y la de familias con miembros en otros países europeos.

¿Has visto un error? Mira las [correcciones ya hechas](https://rentas.h1756.es/correcciones/) o [avisa aquí](https://github.com/Huntsman1756/rentas-anteriores/issues/new/choose), **sin datos de tu declaración**.

## Desarrollo

Es una web estática hecha con [Astro](https://astro.build/) y TypeScript. Hace falta Node 22.18 o posterior.

```bash
git clone https://github.com/Huntsman1756/rentas-anteriores.git
cd rentas-anteriores
npm ci
npm run dev  # http://127.0.0.1:4377
```

Antes de subir un cambio:

```bash
npm test           # motor y datos
npm run tipos      # TypeScript
npm run build      # web estática en dist/
npm run recorrido  # recorre la web compilada en Chrome, a 360 px y en las 15 comunidades
```

Cómo cambiar una regla, en [`CONTRIBUTING.md`](CONTRIBUTING.md).

<details>
<summary>Órdenes de mantenimiento</summary>

| Orden | Para qué |
|---|---|
| `npm run preview` | Abre la web compilada en http://127.0.0.1:4377 |
| `npm run fuentes` | Compara las reglas con la web de la AEAT. Con `-- comunidades`, las de las otras comunidades |
| `npm run vigilar` | Leyes que cambian en el BOE, plazos y Rentas nuevas |
| `npm run segunda-lectura` | Dos modelos contrastan reglas y fichas (necesita `NAN_API_KEY`) |
| `node scripts/cobertura.mjs` | Rehace `docs/cobertura.md` tras cambiar una regla |
| `node scripts/ejercicios.mjs` | Dice qué años toca un cambio y rehace `docs/ejercicios.json` |
| `node scripts/normas.mjs` | Rehace la norma de cada deducción, para el informe del asesor |
| `node scripts/normativa.mjs <legalize-es> [copia-anterior]` | Residencia fiscal y gastos vitales de Asturias |
| `python scripts/manuales.py` | Inventario y páginas de los manuales (necesita pymupdf y los PDF en `manuales/`) |

</details>

### Publicación

`bash deploy/publicar.sh <alias ssh>` pasa los tipos y las pruebas, compila y levanta la web en el servidor como contenedor de Caddy detrás de Traefik. El dominio está en `astro.config.mjs` y en `deploy/compose.production.yml`: si cambia, hay que cambiarlo en los dos.

## Cómo se mantiene fiable

**Última revisión de las reglas: 26 de diciembre de 2026**, con las fichas oficiales y casos de Renta WEB Open. Ningún asesor fiscal las ha revisado. Qué se ha contrastado, en [`docs/cobertura.md`](docs/cobertura.md); dónde no coinciden ley, manuales y simulador, en [`docs/interpretaciones.md`](docs/interpretaciones.md#discrepancias).

| Riesgo | Control |
|---|---|
| Aplicar a un año la regla de otro | Una regla por deducción y año, con la ficha de ese año. Lo que solo aclara una ficha posterior se dice |
| Un cambio que afecte sin querer a otro año | Una huella por deducción y año (`docs/ejercicios.json`): si cambia una y no se ha apuntado, fallan las pruebas |
| Una cifra mal copiada | Una prueba exige que cada cifra aparezca en una cita literal |
| Una cuenta mal hecha | Los ejemplos resueltos de los manuales de Hacienda son pruebas, de principio a fin |
| Que la cuenta no dé lo mismo que la oficial | Casos inventados comparados con el simulador de Hacienda, Renta WEB Open: `docs/casos-renta-web-open.md` |
| Una cita inventada o que ya no está | `npm run fuentes` la busca en la página oficial |
| La AEAT cambia una ficha | Se compara la huella de su texto cada semana. Avisa, pero no cambia nada |
| Fallos en los límites | Pruebas a ambos lados: 34/35, 39/40 años, un céntimo por encima |
| Un error ya corregido que afecte a quien usó la web antes | Lista pública de correcciones (`src/data/correcciones.ts`) |
| Que una respuesta salga del navegador | `npm run recorrido` rellena todo con datos inventados en las 15 comunidades y falla si alguna petición lleva datos o delata la comunidad. También intenta sacarlos y comprueba que el navegador lo impide |
| Cambia una ley, vence un plazo o sale otra Renta | `npm run vigilar`, cada semana. Qué hacer: `docs/mantenimiento.md` |
| Una regla mal entendida o incompleta | `npm run segunda-lectura`: dos modelos contrastan por separado cada texto con su ficha |

La segunda lectura mete en cada consulta una afirmación falsa para saber si el modelo la detecta, y descarta las citas que no están en la ficha. Los modelos también se equivocan: lo que señalan se comprueba en la ficha antes de cambiar nada. Ningún asesor fiscal ha revisado las reglas.

Las catorce comunidades siguen otro camino: un modelo resume la ficha, otro revisa el resumen con la ficha delante y un programa rechaza cualquier cifra que no esté en ella. Por eso la web enumera sus requisitos y, salvo la edad y los ingresos, no los evalúa.

## Dónde está cada cosa

- `src/data/`: reglas (`estatales.ts`, `madrid.ts`, `otras.ts`), las otras comunidades (`comunidades.ts` y `comunidades/*.json`), preguntas (`situaciones.ts`) y resultado de los controles (`huellas*.json`, `segunda-lectura.json`).
- `src/data/calculo.ts`: cómo se calcula cada deducción. Lo que no se calcula lleva su motivo en `pendientes.ts`.
- `src/data/casillas.json`: casilla de cada deducción en cada año, según el modelo 100 del BOE (BOE-A-2023-8118, BOE-A-2024-5721, BOE-A-2025-5049 y BOE-A-2026-7041). Un mismo número puede significar otra cosa al año siguiente.
- `src/lib/`: lógica sin pantalla. `motor.ts` decide, `autonomicas.ts` añade las de otras comunidades, `ahorro.ts` hace las cuentas, `respuestas.ts` traduce lo marcado, `informe.ts` redacta el resumen y el recordatorio, y `asesor.ts`, el informe para el asesor.
- `src/scripts/`: el asistente y el resultado en pantalla.
- `docs/`: inventario de los manuales oficiales, página de cada deducción, cobertura del cálculo, casos comparados con Renta WEB Open, dudas de interpretación y mantenimiento. Los PDF van en `manuales/`, fuera del repositorio.
- `tests/`: pruebas de `src/lib` y de los datos.

## Fuentes y licencia

Reglas elaboradas a partir de los manuales prácticos de Renta de la [Agencia Tributaria](https://sede.agenciatributaria.gob.es/), que [permite reutilizar su información](https://sede.agenciatributaria.gob.es/Sede/condiciones-uso-sede-electronica/aviso-legal/utilizacion-informacion-contenida-web-aeat.html) citando la fuente y sin desvirtuarla. La Agencia Tributaria no participa en este proyecto.

La idea parte de [larenta.es](https://www.larenta.es/) ([código](https://github.com/paumrch/larenta)). No se ha copiado su código ni sus datos.

Código con licencia [MIT](LICENSE).
