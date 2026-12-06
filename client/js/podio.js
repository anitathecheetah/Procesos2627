// Podio destacado del ranking: los tres primeros, solo en la primera página. Sin DOM, para poder probarlo.
export const podioDeFilas = (filas, pagina) => (pagina === 1 && Array.isArray(filas) ? filas.slice(0, 3) : []);

// Clase CSS de la medalla de una posición (oro, plata, bronce); vacío para el resto.
export const claseMedalla = (posicion) => ([1, 2, 3].includes(posicion) ? `medalla-${posicion}` : "");
export const MEDALLAS = Object.freeze({ 1: "🥇", 2: "🥈", 3: "🥉" });
