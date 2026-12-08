// Pestaña «Carrera»: gráfico de líneas con el retraso de cada atleta respecto al líder tras cada segmento.
// Solo construye el DOM (SVG); los cálculos están en graficoCarrera.js.
import { NOMBRES_PARCIALES } from "./parciales.js";
import { SEGMENTOS, construirSplits } from "./segmentos.js";
import { retrasosPorSegmento, marcasDeRetraso, estaResaltada, clubesDe } from "./graficoCarrera.js";
import { el, formatearTiempoCorto } from "./dom.js";

const SVG = "http://www.w3.org/2000/svg";
const svg = (etiqueta, atributos = {}, texto) => {
  const nodo = document.createElementNS(SVG, etiqueta);
  for (const [k, v] of Object.entries(atributos)) nodo.setAttribute(k, v);
  if (texto !== undefined) nodo.textContent = texto;
  return nodo;
};

const ANCHO = 640, ALTO = 340, IZQ = 56, DER = 30, ARRIBA = 14, ABAJO = 30;

export function panelGraficoCarrera({ prueba, clasificacion }) {
  const series = retrasosPorSegmento(construirSplits(clasificacion));
  const titulo = el("h4", "Carrera: retraso respecto al líder");
  const explicacion = el("p", "Cada línea es un atleta y muestra cuánto tiempo llevaba de retraso respecto al primero al terminar cada segmento (tiempos acumulados). Pulsa una línea, o elige un atleta o un club, para resaltarlo. Solo salen quienes tienen los cinco parciales.", { className: "suave" });
  if (series.length < 2) {
    return [titulo, explicacion, el("p", "Hacen falta al menos dos finalistas con todos los parciales para dibujar el gráfico.", { className: "vacio" })];
  }

  const nombres = NOMBRES_PARCIALES[prueba.deporte] ?? Array.from({ length: SEGMENTOS }, (_, i) => `Segmento ${i + 1}`);
  const { marcas, tope } = marcasDeRetraso(Math.max(...series.flatMap((s) => s.retrasos)));
  const x = (i) => IZQ + (i * (ANCHO - IZQ - DER)) / (SEGMENTOS - 1);
  const y = (segundos) => ARRIBA + (segundos / tope) * (ALTO - ARRIBA - ABAJO);

  const grafico = svg("svg", { viewBox: `0 0 ${ANCHO} ${ALTO}`, class: "grafico-carrera", role: "img",
    "aria-label": `Retraso respecto al líder de ${series.length} atletas tras cada segmento. El líder del segmento está en la línea superior.` });
  for (const m of marcas) {
    grafico.append(svg("line", { x1: IZQ, x2: ANCHO - DER, y1: y(m), y2: y(m), class: "grafico-rejilla" }));
    grafico.append(svg("text", { x: IZQ - 8, y: y(m) + 4, class: "grafico-texto", "text-anchor": "end" }, m === 0 ? "líder" : `+${formatearTiempoCorto(m)}`));
  }
  nombres.forEach((n, i) => grafico.append(svg("text", { x: x(i), y: ALTO - 8, class: "grafico-texto", "text-anchor": "middle" }, n)));

  const grupos = series.map((s) => {
    const puntos = s.retrasos.map((r, i) => `${x(i)},${y(r)}`).join(" ");
    const grupo = svg("g", { class: "grafico-serie" });
    grupo.append(svg("title", {}, `${s.nombre}${s.club ? ` · ${s.club}` : ""}`));
    grupo.append(svg("polyline", { points: puntos, class: "grafico-linea" }));
    grupo.append(svg("polyline", { points: puntos, class: "grafico-zona" })); // más ancha, para poder pulsarla
    grupo.addEventListener("click", () => elegir({ atletaId: s.id }));
    return grupo;
  });
  const capaResaltada = svg("g"); // las resaltadas se dibujan encima del resto
  grafico.append(...grupos, capaResaltada);

  const selectorAtleta = el("select", undefined, { id: "grafico-atleta" });
  selectorAtleta.append(el("option", "Ninguno", { value: "" }), ...[...series].sort((a, b) => a.nombre.localeCompare(b.nombre, "es")).map((s) => el("option", s.nombre, { value: s.id })));
  const selectorClub = el("select", undefined, { id: "grafico-club" });
  selectorClub.append(el("option", "Ninguno", { value: "" }), ...clubesDe(series).map((c) => el("option", c, { value: c })));
  const quitar = el("button", "Quitar resaltado", { type: "button", className: "secundario" });
  const etiqueta = (texto, control) => { const l = el("label", `${texto} `); l.append(control); return l; };
  const barra = el("div", undefined, { className: "barra-herramientas" });
  barra.append(etiqueta("Atleta", selectorAtleta), etiqueta("Club", selectorClub), quitar);
  const lectura = el("p", "Nada resaltado.", { className: "suave", role: "status" });

  function elegir(seleccion) {
    selectorAtleta.value = seleccion.atletaId ?? "";
    selectorClub.value = seleccion.club ?? "";
    capaResaltada.replaceChildren();
    grupos.forEach((g, k) => {
      const activa = estaResaltada(series[k], seleccion);
      g.classList.toggle("resaltada", activa);
      if (activa) capaResaltada.append(g);
      else grafico.insertBefore(g, capaResaltada);
    });
    grafico.classList.toggle("con-resaltado", Boolean(seleccion.atletaId || seleccion.club));
    const elegidas = series.filter((s) => estaResaltada(s, seleccion));
    if (!elegidas.length) lectura.textContent = "Nada resaltado.";
    else if (seleccion.atletaId) {
      const s = elegidas[0];
      lectura.textContent = `${s.nombre}${s.club ? ` (${s.club})` : ""}. Retraso tras cada segmento: ${s.retrasos.map((r, i) => `${nombres[i]} ${r === 0 ? "líder" : `+${formatearTiempoCorto(r)}`}`).join(" · ")}.`;
    } else lectura.textContent = `${elegidas.length} ${elegidas.length === 1 ? "atleta" : "atletas"} de ${seleccion.club}: ${elegidas.map((s) => s.nombre).join(", ")}.`;
  }
  selectorAtleta.addEventListener("change", () => elegir(selectorAtleta.value ? { atletaId: selectorAtleta.value } : {}));
  selectorClub.addEventListener("change", () => elegir(selectorClub.value ? { club: selectorClub.value } : {}));
  quitar.addEventListener("click", () => elegir({}));

  return [titulo, explicacion, barra, grafico, lectura];
}
