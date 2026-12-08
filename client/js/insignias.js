// Bandera de una comunidad autónoma y punto de color de un club, como nodos del DOM. Todo el texto entra con textContent.
import { banderaDe, ANCHO_BANDERA, ALTO_BANDERA } from "./banderasComunidad.js";
import { fondoDeColores } from "./coloresClub.js";

const SVG = "http://www.w3.org/2000/svg";
const nodoSvg = (etiqueta, atributos = {}, texto) => {
  const nodo = document.createElementNS(SVG, etiqueta);
  for (const [k, v] of Object.entries(atributos)) nodo.setAttribute(k, v);
  if (texto !== undefined) nodo.textContent = texto;
  return nodo;
};

// Bandera como SVG; sin bandera conocida, una casilla gris con las tres primeras letras de la comunidad.
export function banderaSvg(comunidad) {
  const formas = banderaDe(comunidad);
  const nodo = nodoSvg("svg", { viewBox: `0 0 ${ANCHO_BANDERA} ${ALTO_BANDERA}`, class: "bandera", "aria-hidden": "true", focusable: "false" });
  if (!formas) {
    nodo.append(nodoSvg("rect", { x: 0, y: 0, width: ANCHO_BANDERA, height: ALTO_BANDERA, fill: "#8c8c8c" }));
    nodo.append(nodoSvg("text", { x: 15, y: 14, "text-anchor": "middle", fill: "#ffffff", "font-size": 9, "font-weight": 700 }, String(comunidad).slice(0, 3).toUpperCase()));
    return nodo;
  }
  for (const f of formas) {
    if (f.t === "rect") nodo.append(nodoSvg("rect", { x: f.x, y: f.y, width: f.w, height: f.h, fill: f.fill }));
    else if (f.t === "poly") nodo.append(nodoSvg("polygon", { points: f.points, fill: f.fill }));
    else nodo.append(nodoSvg("circle", { cx: f.cx, cy: f.cy, r: f.r, fill: f.fill }));
  }
  return nodo;
}

// Bandera + nombre de la comunidad de la licencia (vacío si no se conoce).
export function comunidadConBandera(comunidad) {
  const span = document.createElement("span");
  if (!comunidad) return span;
  span.className = "comunidad-bandera";
  span.title = `Licencia de ${comunidad}`;
  span.append(banderaSvg(comunidad), document.createTextNode(comunidad));
  return span;
}

// Punto con el color (o colores) del club seguido de su nombre. Sin colores conocidos, solo el nombre.
export function clubConColor(club) {
  const span = document.createElement("span");
  if (!club) return span;
  const fondo = fondoDeColores(club.colores);
  if (fondo) {
    const punto = document.createElement("span");
    punto.className = "punto-club";
    punto.style.background = fondo;
    punto.title = club.descripcion ?? club.descripcionColor ?? "";
    span.append(punto);
  }
  span.append(document.createTextNode(club.nombre ?? ""));
  return span;
}
