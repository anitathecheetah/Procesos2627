// Análisis de los clubes de una prueba (como Split Lab con los países). Sin DOM: se prueba con node:test.
// Recibe las filas de construirSplits: { id, nombre, club, posicion, total, tiempos[5] }.
export const MEJORES_POR_CLUB = 3;

const valido = (t) => typeof t === "number" && Number.isFinite(t);
const media = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;

// Devuelve los clubes ordenados por la media de los tiempos de sus MEJORES_POR_CLUB mejores atletas (el menor primero).
// Cada club: { club, atletas (por puesto), media, puestos[], mejoresSegmentos[índices en los que tiene el mejor tiempo de la prueba] }.
// Los atletas sin club se ignoran; los clubes sin ningún tiempo total válido van al final, sin media.
export function analizarClubes(splits, { mejores = MEJORES_POR_CLUB } = {}) {
  const mejorDeSegmento = [0, 1, 2, 3, 4].map((i) => {
    const ts = splits.filter((s) => s.club).map((s) => s.tiempos[i]).filter(valido);
    return ts.length ? Math.min(...ts) : null;
  });
  const porClub = new Map();
  for (const s of splits) if (s.club) porClub.set(s.club, [...(porClub.get(s.club) ?? []), s]);
  const clubes = [...porClub].map(([club, atletas]) => {
    atletas = [...atletas].sort((a, b) => a.posicion - b.posicion);
    const totales = atletas.map((a) => a.total).filter(valido).sort((a, b) => a - b).slice(0, mejores);
    return {
      club,
      atletas,
      media: totales.length ? media(totales) : null,
      puestos: atletas.map((a) => a.posicion),
      mejoresSegmentos: mejorDeSegmento.flatMap((m, i) => (m !== null && atletas.some((a) => a.tiempos[i] === m) ? [i] : [])),
    };
  });
  return clubes.sort((a, b) => (a.media === null) - (b.media === null) || a.media - b.media || a.club.localeCompare(b.club, "es"));
}
