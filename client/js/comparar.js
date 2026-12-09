// Comparación de atletas de una misma prueba, segmento a segmento. Sin DOM: se puede probar con node:test.
// Recibe las filas de construirSplits (segmentos.js): { id, nombre, club, total, tiempos[5] }.
export const MAX_COMPARADOS = 4;
export const MIN_COMPARADOS = 2;

// Añade o quita un atleta de la selección. No admite repetidos ni más de MAX_COMPARADOS: con la selección llena, no añade.
export function alternarComparado(ids, id) {
  if (ids.includes(id)) return ids.filter((i) => i !== id);
  return ids.length >= MAX_COMPARADOS ? ids : [...ids, id];
}

const valido = (t) => typeof t === "number" && Number.isFinite(t);

// Comparación de los atletas elegidos (en el orden elegido; los que no están en la prueba se ignoran).
// Devuelve { atletas, segmentos, total }:
//  - segmentos[i] = { mejor, ganadores[ids], diferencias[ id → segundos de más respecto al mejor, null si no hay tiempo ] }
//  - total = lo mismo con el tiempo total.
// Si dos atletas empatan en el mejor tiempo, ganan los dos.
export function comparar(splits, ids) {
  const porId = new Map(splits.map((s) => [s.id, s]));
  const atletas = [...new Set(ids)].map((id) => porId.get(id)).filter(Boolean).slice(0, MAX_COMPARADOS);
  const resumir = (valorDe) => {
    const tiempos = atletas.map((a) => [a.id, valorDe(a)]);
    const validos = tiempos.filter(([, t]) => valido(t)).map(([, t]) => t);
    const mejor = validos.length ? Math.min(...validos) : null;
    return {
      mejor,
      ganadores: mejor === null ? [] : tiempos.filter(([, t]) => t === mejor).map(([id]) => id),
      diferencias: Object.fromEntries(tiempos.map(([id, t]) => [id, mejor !== null && valido(t) ? t - mejor : null])),
    };
  };
  const segmentos = atletas.length ? atletas[0].tiempos.map((_, i) => resumir((a) => a.tiempos[i])) : [];
  return { atletas, segmentos, total: resumir((a) => a.total) };
}

// Segmentos que gana cada atleta (de 0 a 5; con empate cuenta para los dos), en el orden de `atletas`.
export function segmentosGanados({ atletas, segmentos }) {
  return Object.fromEntries(atletas.map((a) => [a.id, segmentos.filter((s) => s.ganadores.includes(a.id)).length]));
}
