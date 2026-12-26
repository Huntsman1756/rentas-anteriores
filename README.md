# Rentas anteriores

¿Te dejaste dinero en la Renta? Unas preguntas para saber qué deducciones estatales y autonómicas pudiste olvidar en 2022, 2023, 2024 y 2025, hasta cuándo puedes corregirlo y dónde está la ficha oficial.

## Qué hace y qué no

- Cubre 15 deducciones estatales, las más comunes, las 23 autonómicas de Madrid y 381 de las otras catorce comunidades de régimen común. País Vasco y Navarra tienen su propio IRPF y quedan fuera.
- En las estatales y las de Madrid comprueba parte de los requisitos. En las demás señala que la deducción existe, enumera lo que pide cada año y solo descarta por edad o por ingresos si el límite es claro.
- De las estatales faltan las de actividades económicas, patrimonio histórico, Ceuta, Melilla y La Palma, y la de familias con miembros en otros países europeos.
- Señala lo que **podría** encajar y enumera lo que falta por comprobar. En las que tienen reglas numéricas propias (`src/data/calculo.ts`: porcentajes, máximos, gastos por hijo, tramos, reparto e incompatibilidades por año) estima cuánto se podría recuperar como mucho (`src/lib/ahorro.ts`), en tres niveles: calculada, condicionada y sin calcular. Lo ya declarado en una deducción incompatible se descuenta. Si se copian las casillas 0570 y 0571 de la declaración, también lo que no cabe en la cuota. Lo que no se calcula lleva su motivo (`src/data/pendientes.ts`); el detalle por comunidad y año está en `docs/cobertura.md`. No calcula la declaración completa ni mira reducciones, como la de planes de pensiones.
- Antes de aplicar o descartar una deducción, revisa con tu asesor fiscal la normativa de ese ejercicio, los justificantes y el plazo. Esto no es asesoramiento fiscal ni una web de la Agencia Tributaria.
- Los resultados pueden contener errores u omisiones. No confirman el derecho a deducir ni garantizan una devolución. Consulta el [alcance y los límites de responsabilidad](https://rentas.h1756.es/aviso/).
- No pide documentos ni datos identificativos. Las respuestas no salen del navegador: la política de seguridad de la página (`connect-src 'none'`) impide enviarlas.

## Uso

Hace falta Node 22.18 o posterior.

```bash
npm install
npm run dev      # desarrollo, http://127.0.0.1:4377
npm test         # motor y datos
npm run tipos    # TypeScript
npm run fuentes  # compara las reglas con la web de la AEAT
npm run fuentes -- comunidades  # lo mismo con las otras comunidades
npm run vigilar  # leyes que cambian en el BOE, plazos y Rentas nuevas
node scripts/normas.mjs  # rehace la norma de cada deducción, para el informe del asesor
node scripts/normativa.mjs <legalize-es> [copia-anterior]  # residencia fiscal y gastos vitales de Asturias
npm run segunda-lectura  # dos modelos contrastan reglas y fichas (necesita NAN_API_KEY)
npm run build    # web estática en dist/
npm run recorrido  # recorre la web compilada en Chrome, a 360 px y en las 15 comunidades
node scripts/cobertura.mjs  # rehace docs/cobertura.md tras cambiar una regla
python scripts/manuales.py  # inventario y páginas de los manuales (necesita pymupdf y los PDF en manuales/)
node scripts/servir.mjs  # abre la web compilada en http://127.0.0.1:4377
```

## Publicación

`bash deploy/publicar.sh <alias ssh>` pasa los tipos y las pruebas, compila y levanta la web en el servidor como contenedor de Caddy detrás de Traefik. El dominio está en `astro.config.mjs` y en `deploy/compose.production.yml`: si cambia, hay que cambiarlo en los dos.

## Cómo se mantiene fiable

| Riesgo | Control |
|---|---|
| Aplicar a un año la regla de otro | Una regla por deducción y año, con la ficha de ese año. Lo que solo aclara una ficha posterior se dice |
| Una cifra mal copiada | Una prueba exige que cada cifra aparezca en una cita literal |
| Una cuenta mal hecha | Los ejemplos resueltos de los manuales de Hacienda son pruebas, de principio a fin |
| Una cita inventada o que ya no está | `npm run fuentes` la busca en la página oficial |
| La AEAT cambia una ficha | Se compara la huella de su texto cada semana. Avisa, pero no cambia nada |
| Fallos en los límites | Pruebas a ambos lados: 34/35, 39/40 años, un céntimo por encima |
| Un error ya corregido que afecte a quien usó la web antes | Lista pública de correcciones (`src/data/correcciones.ts`) |
| Cambia una ley, vence un plazo o sale otra Renta | `npm run vigilar`, cada semana. Qué hacer: `docs/mantenimiento.md` |
| Una regla mal entendida o incompleta | `npm run segunda-lectura`: dos modelos contrastan por separado cada texto con su ficha |

La segunda lectura mete en cada consulta una afirmación falsa para saber si el modelo la detecta, y descarta las citas que no están en la ficha. Los modelos también se equivocan: lo que señalan se comprueba en la ficha antes de cambiar nada. Ningún asesor fiscal ha revisado las reglas.

Las catorce comunidades siguen otro camino: un modelo resume la ficha, otro revisa el resumen con la ficha delante y un programa rechaza cualquier cifra que no esté en ella. Por eso la web no evalúa sus requisitos, solo los enumera.

## Dónde está cada cosa

- `src/data/`: reglas (`estatales.ts`, `madrid.ts`, `otras.ts`), las otras comunidades (`comunidades.ts` y `comunidades/*.json`), preguntas (`situaciones.ts`) y resultado de los controles (`huellas*.json`, `segunda-lectura.json`).
- `src/data/casillas.json`: casilla de cada deducción en cada año, según el modelo 100 del BOE (BOE-A-2023-8118, BOE-A-2024-5721, BOE-A-2025-5049 y BOE-A-2026-7041). Un mismo número puede significar otra cosa al año siguiente.
- `src/lib/`: lógica sin pantalla. `motor.ts` decide, `autonomicas.ts` añade las de otras comunidades, `respuestas.ts` traduce lo marcado, `informe.ts` redacta el resumen y el recordatorio.
- `src/scripts/`: el asistente y el resultado en pantalla.
- `docs/`: inventario de los manuales oficiales, página de cada deducción, cobertura del cálculo, dudas de interpretación y mantenimiento. Los PDF van en `manuales/`, fuera del repositorio.
- `tests/`: pruebas de `src/lib` y de los datos.

## Fuentes y licencia

Reglas elaboradas a partir de los manuales prácticos de Renta de la [Agencia Tributaria](https://sede.agenciatributaria.gob.es/), que [permite reutilizar su información](https://sede.agenciatributaria.gob.es/Sede/condiciones-uso-sede-electronica/aviso-legal/utilizacion-informacion-contenida-web-aeat.html) citando la fuente y sin desvirtuarla. La Agencia Tributaria no participa en este proyecto.

La idea parte de [larenta.es](https://www.larenta.es/) ([código](https://github.com/paumrch/larenta)). No se ha copiado su código ni sus datos.

Código con licencia [MIT](LICENSE).
