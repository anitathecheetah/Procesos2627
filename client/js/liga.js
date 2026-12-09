// Texto de la comparación entre la clasificación de liga y el ranking por calidad. Sin DOM: se prueba con node:test.
// diferencia = puesto por calidad − puesto en la liga (positivo: en la liga rinde por encima de su calidad).
export function textoDiferencia(diferencia) {
  if (diferencia === null || diferencia === undefined) return "—";
  if (diferencia === 0) return "= igual";
  const lugares = Math.abs(diferencia) === 1 ? "puesto" : "puestos";
  return diferencia > 0 ? `▲ ${diferencia} ${lugares} más en la liga` : `▼ ${-diferencia} ${lugares} menos en la liga`;
}

// Categorías de la liga (1ª y 2ª División, masculina y femenina), con el texto que se muestra.
export const CATEGORIAS_LIGA = Object.freeze({ "1M": "1ª División masculina", "1F": "1ª División femenina", "2M": "2ª División masculina", "2F": "2ª División femenina" });
export const nombreCategoria = (c) => CATEGORIAS_LIGA[c] ?? "";
