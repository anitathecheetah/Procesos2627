# Página de cada carrera (estilo Split Lab)

Al abrir una prueba en **Resultados** se muestra con pestañas (se navega con el ratón o con las flechas, Inicio y Fin del teclado). Toda la web usa un tema oscuro.

| Pestaña | Qué muestra |
|---|---|
| **Resumen** | Finalizados sobre salidos, tiempo medio de cada segmento, podio con sus parciales y los 3 mejores de cada segmento. |
| **Splits** | Tiempo de cada finalista en cada segmento y su puesto en él (número pequeño); el mejor tiempo de cada segmento en verde. Alterna «Tiempo» / «Puestos», se ordena pulsando una cabecera y se descarga en CSV (separado por `;`, para Excel). |
| **Carrera** | Gráfico de líneas con el retraso de cada atleta respecto al líder al terminar cada segmento (PBI-30). Se resalta un atleta o un club pulsando su línea o con los selectores. |
| **Clasificación** | Mejor tiempo de cada segmento, y la clasificación con filtros por atleta y club y orden por segmento (PBI-25). |
| **Predicción** | La predicción hecha con el Elo de antes de la prueba comparada con el resultado real (PBI-26, ver [prediccion.md](prediccion.md)). |

## Ritmos y distancias

Sobre las pestañas hay un selector de **distancias de la prueba**, y de ellas salen los ritmos (PBI-35):

- **Natación:** min por 100 m. **Bici:** km/h. **Carrera:** min por km (en duatlón, las dos carreras, cada una con su distancia). T1 y T2 solo tienen tiempo.
- Los ritmos aparecen bajo cada media del **Resumen**, junto al tiempo de los 3 mejores de cada segmento y en **Splits** con el botón **Ritmo**. Los ritmos en min:seg se truncan al segundo, como en Split Lab.
- Distancias predefinidas: triatlón súper sprint (300 m · 8 km · 2,5 km), sprint (750 m · 20 km · 5 km) y estándar/olímpica (1,5 km · 40 km · 10 km); duatlón sprint (5 km · 20 km · 2,5 km) y estándar (10 km · 40 km · 5 km). También se pueden escribir **personalizadas**. Si nadie las ha elegido para esa prueba, **se deducen de sus tiempos medios**: se elige el formato cuyos ritmos medios se parecen más a los típicos (así un campeonato con natación de 9:53 y bici de 28:39 sale como sprint, no como estándar). Si con las distancias elegidas los ritmos medios no son realistas (natación fuera de 0:50–3:20/100 m, bici fuera de 18–55 km/h o carrera fuera de 2:30–9:00/km), se muestra un aviso.
- La elección se recuerda por prueba en el navegador de cada persona; todavía no se guarda en la prueba. Si una prueba tiene otras distancias, hay que elegirlas.
- Los cálculos están en `client/js/ritmos.js` (sin DOM, con pruebas).

## Cómo se calcula

- Los segmentos son los 5 parciales: natación (carrera 1 en duatlón), T1, bici, T2 y carrera.
- El **puesto en un segmento** se calcula entre los finalistas con ese tiempo válido (mayor que 0); si dos atletas empatan, comparten el mejor puesto.
- Los abandonos y los finalistas con parciales incompletos no entran en puestos, medias ni mejores de segmento, pero siguen en la Clasificación.
- Los cálculos están en `client/js/segmentos.js` (sin DOM, con pruebas) y las pestañas en `client/js/pestanas.js`.

## Gráfico «Carrera»

- El retraso de cada atleta en un segmento es su tiempo acumulado menos el menor tiempo acumulado de ese segmento. El líder cambia de un segmento a otro, así que quien iba primero tiene 0 en ese punto.
- Solo salen los finalistas con los cinco parciales válidos; hacen falta al menos dos para dibujarlo.
- Los colores salen de las variables del tema (`--suave`, `--acento`, `--borde`), así que se ve igual de bien en claro y en oscuro.
- Los cálculos están en `client/js/graficoCarrera.js` (sin DOM, con pruebas) y el SVG en `client/js/vistaGraficoCarrera.js`.

## Repetición animada

- La pestaña **Repetición** reproduce la carrera segmento a segmento: el orden de los atletas en la salida y tras cada uno de los cinco segmentos, con su puesto y su retraso respecto al líder. Las filas se desplazan a su nuevo puesto con una transición (sin movimiento si el sistema pide reducirlo).
- Controles: reproducir/pausa, volver a la salida, velocidad (0,5×, 1×, 2×, 4×) y un deslizador para ir a cualquier momento con el teclado. Una línea de texto (`role="status"`) cuenta quién lidera y quién abandona en cada momento.
- Entran los finalistas con los cinco parciales y los que abandonaron con algún parcial válido. Un abandono **desaparece en el segmento en el que deja de tener parciales**: con dos parciales sale tras el segundo. Los finalistas con parciales incompletos no se pueden seguir y quedan fuera, igual que en los gráficos.
- Con empate en el tiempo acumulado comparten puesto (1, 1, 3). Se enseñan los 20 primeros del orden.
- Los cálculos están en `client/js/repeticion.js` (sin DOM, con pruebas) y el DOM en `client/js/vistaRepeticion.js`.

## Pendiente (hito S2 Hito 4)

Nada de este hito: el gráfico «Posiciones», comparar atletas, el análisis por clubes, la predicción visual con rangos, la configuración de distancias y ritmos y la repetición animada ya están hechos.
