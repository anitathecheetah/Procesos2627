# Navegación: barra lateral y paneles

La web se organiza en **secciones**, cada una en su propio panel. Se cambia de sección con la barra lateral de la izquierda; solo se ve el panel de la sección activa.

| Sección | Dirección | Contenido actual |
|---|---|---|
| Inicio | `#/inicio` | Presentación (se ampliará en el PBI-45) |
| Carreras | `#/carreras` | Resultados, pruebas y búsqueda de atletas |
| Rankings | `#/rankings` | Ranking Elo de atletas y clubes |
| Predicción | `#/prediccion` | Predicción de una carrera |
| Próximas carreras | `#/proximas` | Convocatorias, inscripciones y material |
| Cuenta | `#/cuenta` | Registro, inicio de sesión, cambio de contraseña (se separará en el PBI-43) |
| Admin | `#/admin` | Administración de usuarios. Solo la ve el administrador |

## Cómo funciona

- **Enrutado por la dirección.** La sección está en la parte `#` de la URL, así que funcionan el botón atrás, recargar y compartir el enlace. Una dirección desconocida lleva a Inicio.
- **Admin.** El enlace solo se pinta si la persona es administradora. Si alguien entra en `#/admin` sin serlo, ve Inicio. Es solo presentación: el servidor sigue comprobando el rol en cada petición.
- **Móvil.** Por debajo de 48 rem la barra se oculta y se abre con el botón ☰. Se cierra al elegir una sección o con Escape.
- **Accesibilidad.** La barra es un `nav` con etiqueta, la sección activa lleva `aria-current="page"` y el botón de menú indica `aria-expanded`. Hay un enlace «Saltar al contenido» y, en general, la revisión está en [accesibilidad.md](accesibilidad.md). Todo lo que se puede pulsar o escribir muestra un contorno al recibir el foco con el teclado (`:focus-visible`).
- **Tema.** Un botón de la barra lateral cambia entre tema claro y oscuro: ver [Sistema de color y temas](sistema-color.md).
- **Tablas.** La cabecera se queda fija al desplazarse dentro de la tabla y las filas tienen más separación.
- **Estados vacíos.** Cuando una lista no tiene datos (pruebas, convocatorias, ranking) se muestra el mensaje y un enlace a otra sección con algo que ver. Si los filtros de Carreras no dejan ninguna prueba, el aviso incluye el botón «Quitar los filtros». La predicción sin atletas enlaza al ranking. También tienen mensaje y acción la búsqueda de atletas sin resultados (lleva al ranking), una prueba sin finalistas y los gráficos o la repetición sin parciales suficientes (llevan a Carreras). Los textos y destinos están en `client/js/vacios.js`, con pruebas en `test/client/vacios.test.js`.

## Código

- `client/js/rutas.js`: lista de secciones y funciones puras (`seccionDeHash`, `seccionesVisibles`). Tiene pruebas en `test/client/rutas.test.js`.
- `client/js/navegacion.js`: pinta la barra y muestra/oculta los paneles (DOM).
- `client/index.html`: cada panel es un `div.panel` con `data-seccion`.

Para añadir una sección: una entrada en `SECCIONES`, un `div.panel` con su `data-seccion` y nada más.
