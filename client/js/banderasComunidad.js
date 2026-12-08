// Banderas simplificadas de las comunidades autónomas (viewBox 30 × 20), para elegir la comunidad de la licencia en los gráficos.
// Son datos, sin DOM. Respetan los colores y la distribución de cada bandera; los escudos no se dibujan, así que cada botón lleva
// además el nombre de la comunidad. Las claves son los nombres del catálogo de comunidades del servidor.
export const ANCHO_BANDERA = 30;
export const ALTO_BANDERA = 20;

const R = (x, y, w, h, fill) => ({ t: "rect", x, y, w, h, fill });
const P = (points, fill) => ({ t: "poly", points, fill });
const C = (cx, cy, r, fill) => ({ t: "circ", cx, cy, r, fill });

const rayas = (colores, ancho = ANCHO_BANDERA, alto = ALTO_BANDERA, x = 0) =>
  colores.map((fill, i) => R(x, (i * alto) / colores.length, ancho, alto / colores.length + 0.01, fill));
const columnas = (colores) => colores.map((fill, i) => R((i * ANCHO_BANDERA) / colores.length, 0, ANCHO_BANDERA / colores.length + 0.01, ALTO_BANDERA, fill));

const ROJO = "#c8102e", AMARILLO = "#fcdd09", BLANCO = "#ffffff", AZUL = "#0057b8", VERDE = "#00843d", CARMESI = "#a6192e";
const senyera = (n = 9) => rayas(Array.from({ length: n }, (_, i) => (i % 2 === 0 ? AMARILLO : ROJO)));
// Estrella de cinco puntas centrada en (cx, cy) con radio r.
const estrella = (cx, cy, r, fill) => P(Array.from({ length: 10 }, (_, i) => {
  const radio = i % 2 === 0 ? r : r * 0.4, ang = (Math.PI * i) / 5 - Math.PI / 2;
  return `${(cx + radio * Math.cos(ang)).toFixed(2)},${(cy + radio * Math.sin(ang)).toFixed(2)}`;
}).join(" "), fill);

export const BANDERAS = Object.freeze({
  "Andalucía": rayas([VERDE, BLANCO, VERDE]),
  "Aragón": senyera(9),
  "Asturias": [R(0, 0, 30, 20, AZUL), R(13, 3, 4, 14, AMARILLO), R(9, 7, 12, 4, AMARILLO)],
  "Illes Balears": [...rayas([ROJO, AMARILLO, ROJO, AMARILLO, ROJO, AMARILLO, ROJO, AMARILLO, ROJO]), R(0, 0, 10, 8.9, "#6b2c91")],
  "Canarias": columnas([BLANCO, AZUL, AMARILLO]),
  "Cantabria": rayas([BLANCO, ROJO]),
  "Castilla-La Mancha": [R(0, 0, 30, 20, CARMESI)],
  "Castilla y León": [R(0, 0, 15, 10, ROJO), R(15, 0, 15, 10, BLANCO), R(0, 10, 15, 10, BLANCO), R(15, 10, 15, 10, ROJO)],
  "Cataluña": senyera(9),
  "Comunitat Valenciana": [...senyera(9), R(0, 0, 8, 20, AZUL)],
  "Extremadura": rayas([VERDE, BLANCO, "#111111"]),
  "Galicia": [R(0, 0, 30, 20, BLANCO), P("0,0 8,0 30,16 30,20 22,20 0,4", "#009fdf")],
  "Comunidad de Madrid": [R(0, 0, 30, 20, ROJO), ...[[5, 6], [11, 6], [17, 6], [23, 6], [8, 13], [15, 13], [22, 13]].map(([cx, cy]) => estrella(cx, cy, 2.4, BLANCO))],
  "Región de Murcia": [R(0, 0, 30, 20, CARMESI), ...[[8, 6], [22, 6], [8, 14], [22, 14]].map(([cx, cy]) => R(cx - 2.5, cy - 2.5, 5, 5, "#f5c542"))],
  "Navarra": [R(0, 0, 30, 20, ROJO), R(11, 6, 8, 8, "#f5c542")],
  "País Vasco": [R(0, 0, 30, 20, ROJO), P("0,0 3,0 30,17 30,20 27,20 0,3", VERDE), P("30,0 30,3 3,20 0,20 0,17 27,0", VERDE), R(0, 8.5, 30, 3, BLANCO), R(13.5, 0, 3, 20, BLANCO)],
  "La Rioja": rayas([ROJO, BLANCO, VERDE, AMARILLO]),
  "Ceuta": [R(0, 0, 30, 20, BLANCO), R(0, 0, 30, 3, "#111111"), R(0, 17, 30, 3, "#111111")],
  "Melilla": [R(0, 0, 30, 20, "#d9d9d9"), C(15, 10, 5, "#8c8c8c")],
});

// Bandera de una comunidad, o null si no se conoce (por ejemplo, un código de federación sin reconocer).
export const banderaDe = (comunidad) => BANDERAS[comunidad] ?? null;
