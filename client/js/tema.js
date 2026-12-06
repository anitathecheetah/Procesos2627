// Tema de la interfaz (claro u oscuro). Sin DOM: se puede probar con node:test.
export const TEMAS = Object.freeze(["oscuro", "claro"]);
export const CLAVE_TEMA = "tema";

// Tema guardado si es válido; si no, el que prefiere el sistema.
export function temaInicial(guardado, sistemaPrefiereClaro) {
  if (TEMAS.includes(guardado)) return guardado;
  return sistemaPrefiereClaro ? "claro" : "oscuro";
}

export function temaContrario(tema) {
  return tema === "claro" ? "oscuro" : "claro";
}

// Texto del interruptor: dice a qué tema se pasa al pulsarlo.
export function textoInterruptor(tema) {
  return temaContrario(tema) === "claro" ? "☀️ Tema claro" : "🌙 Tema oscuro";
}
