# Accesibilidad y pantallas pequeñas

Qué se ha comprobado y qué hace la web para usarse con teclado, con lector de pantalla y en móvil, tableta y escritorio.

## Teclado

- **Orden de tabulación.** No hay ningún `tabindex` positivo: el orden es el del documento (barra, contenido, formularios). Solo se usan `tabindex="0"` en paneles de pestañas y en los segmentos del gráfico que se pueden pulsar, y `-1` en `<main>` y en las pestañas inactivas.
- **Saltar al contenido.** El primer elemento que alcanza el teclado es el enlace «Saltar al contenido», que lleva el foco a `<main>` sin cambiar la dirección (la web usa la parte `#` para las secciones). Está en `client/js/saltarAlContenido.js`.
- **Foco visible.** Todo lo que se pulsa o escribe muestra un contorno con `:focus-visible`.
- **Pestañas.** Siguen el patrón `tablist` / `tab` / `tabpanel`, con flechas, Inicio y Fin (`client/js/navegacionPestanas.js`).
- **Gráficos.** Los segmentos del gráfico se abren con Intro o espacio. La repetición de la carrera se controla con botones, un selector de velocidad y un deslizador que funciona con las flechas.

## Etiquetas y lectores de pantalla

- Cada campo va dentro de un `label` o tiene `aria-label`; los botones solo con icono llevan `aria-label` (menú, tema, usuario).
- Los avisos usan `role="status"` para que se lean sin mover el foco; la predicción y la repetición tienen su propia frase resumen.
- Los gráficos SVG llevan `role="img"` con una descripción y sus datos están también en una tabla o en una lista.
- El idioma de la página es `es`.

## Movimiento y color

- Con `prefers-reduced-motion` desaparecen las transiciones de la barra lateral y de la repetición de la carrera.
- El estado no depende solo del color: los aciertos de la predicción usan además la forma (rombo) y el texto, y las probabilidades llevan el número.
- Los colores salen de variables con tema claro y oscuro: ver [sistema-color.md](sistema-color.md).

## Pantallas pequeñas

| Ancho | Qué cambia |
|---|---|
| Menos de 48 rem | La barra lateral se oculta y se abre con ☰ (se cierra con Escape). |
| Menos de 40 rem | En la repetición se oculta la columna del club; las barras de herramientas pasan a varias líneas. Los nombres largos se recortan con «…» para que cada atleta ocupe una sola fila. |
| Menos de 30 rem | Los formularios pasan a una columna y los buscadores se apilan. |
| Pantalla táctil | Botones, selectores y campos miden al menos 2,75 rem de alto. |

Las tablas se desplazan dentro de su caja (`.tabla-desplazable`) en lugar de ensanchar la página, y los gráficos SVG escalan con su `viewBox`.

## Qué se ha comprobado en pantalla

Con el navegador emulando 375 px (móvil) y 768 px (tableta) se han recorrido Inicio, Carreras, Rankings, Predicción, Próximas carreras, Iniciar sesión y las nueve pestañas de una prueba. En móvil no hay desbordamiento horizontal en ninguna. En tableta, los controles de la repetición de la carrera ensanchaban la página unos píxeles y en móvil los nombres largos de la repetición se partían en dos líneas y se pisaban: ambas cosas están corregidas.

## Qué falta

No se ha pasado una herramienta automática (Lighthouse, axe) ni se ha probado con un lector de pantalla real, ni en un dispositivo físico (solo emulación del tamaño). Es lo siguiente que conviene hacer.
