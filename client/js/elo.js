// Texto del cambio de Elo de un resultado. Sin DOM: se puede probar con node:test.
// elo: { antes, despues, cambio } o null si esa prueba no tiene Elo calculado (abandono, ranking sin recalcular...).
export function textoElo(elo) {
  if (!elo) return "";
  const signo = elo.cambio > 0 ? "+" : elo.cambio < 0 ? "−" : "±";
  return `${elo.antes} → ${elo.despues} (${signo}${Math.abs(elo.cambio)})`;
}

// Clase CSS del cambio de Elo: verde si sube, roja si baja, ninguna si no cambia o no hay dato.
export function claseCambioElo(cambio) {
  if (typeof cambio !== "number" || cambio === 0) return "";
  return cambio > 0 ? "elo-sube" : "elo-baja";
}

// Variación de Elo con flecha: «▲ +12», «▼ −8», «= 0». Sin dato (null o ausente) no hay texto.
export function textoVariacion(cambio) {
  if (typeof cambio !== "number") return "";
  if (cambio === 0) return "= 0";
  return cambio > 0 ? `▲ +${cambio}` : `▼ −${Math.abs(cambio)}`;
}
