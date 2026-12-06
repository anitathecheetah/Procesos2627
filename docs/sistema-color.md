# Sistema de color y temas

Los colores de la web están en variables CSS al principio de `client/css/estilos.css`. Los colores de texto, fondos, bordes y estados salen de ellas; solo quedan fuera el blanco del texto de los botones y las sombras.

## Variables

| Variable | Para qué sirve |
|---|---|
| `--fondo`, `--superficie`, `--elevada`, `--borde` | Fondo de la página, tarjetas, elementos elevados (cabeceras de tabla, menús) y bordes |
| `--texto`, `--suave` | Texto principal y texto secundario |
| `--acento`, `--boton` | Enlaces y pestañas activas; fondo de los botones con texto blanco |
| `--exito`, `--aviso`, `--error` | Estados correcto, aviso y error |
| `--deporte-triatlon`, `--deporte-duatlon` | Un color por deporte (etiquetas, títulos del panel de club y pestañas de la página de carrera) |
| `--elo-sube`, `--elo-baja` | Cambio de Elo: verde si sube, rojo si baja. Siempre va también el signo en el texto |
| `--oro`, `--plata`, `--bronce` | Podio |

## Color por deporte

`client/js/deportes.js` convierte el deporte de una prueba en una clase (`deporte-triatlon` o `deporte-duatlon`). Esa clase define `--deporte`, que usan `.etiqueta-deporte`, `.titulo-deporte` y la pestaña activa de la página de carrera. Un deporte desconocido no recibe clase y se pinta con los colores neutros.

## Temas claro y oscuro

- El tema oscuro es el de `:root`. El claro redefine las mismas variables en `:root[data-tema="claro"]`.
- El interruptor de la barra lateral (`client/js/aplicarTema.js`) guarda la elección en `localStorage` (clave `tema`). Si no hay elección guardada, se sigue la preferencia del sistema (`prefers-color-scheme`). Si el navegador bloquea el almacenamiento, la elección vale solo para esa visita.
- La lógica de elegir el tema está en `client/js/tema.js`, sin DOM.

## Contraste

Las pruebas (`test/client/sistemaColor.test.js` y `test/client/tema.test.js`) calculan el contraste WCAG de cada color de texto, de deporte y de podio sobre `--fondo`, `--superficie` y `--elevada`, en los dos temas, y exigen al menos 4,5:1 (nivel AA). También exigen que el texto blanco de los botones cumpla 4,5:1 sobre `--boton` y que el borde de las tarjetas se distinga de su fondo. Si se cambia un color y deja de cumplirse, la prueba falla.

Límite: se mide el contraste entre variables, no cada combinación que pueda aparecer en pantalla.

## Cómo añadir un color

1. Definirlo en `:root` y en el bloque claro (y en el bloque `@media (prefers-color-scheme: light)`).
2. Añadirlo a la lista de colores de texto de las pruebas si se usa sobre fondos.
