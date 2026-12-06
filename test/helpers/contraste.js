// Contraste WCAG 2.x entre dos colores #rrggbb y lectura de las variables de :root de una hoja de estilos.
function luminancia(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contraste(a, b) {
  const [clara, oscura] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (clara + 0.05) / (oscura + 0.05);
}

// Variables de un bloque `selector { ... }` (por defecto :root); resuelve var(--otra) a su valor.
export function variablesRaiz(css, selector = ":root") {
  const escapado = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const bloque = css.match(new RegExp(`${escapado}\\s*\\{([^}]*)\\}`))?.[1] ?? "";
  const vars = {};
  for (const [, nombre, valor] of bloque.matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)) vars[nombre] = valor.trim();
  for (const k of Object.keys(vars)) {
    const m = vars[k].match(/^var\(--([\w-]+)\)$/);
    if (m) vars[k] = vars[m[1]];
  }
  return vars;
}
