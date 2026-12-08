// Pestañas «Carrera» (retraso respecto al líder tras cada segmento) y «Posiciones» (puesto tras cada segmento): gráficos de líneas
// que comparten el dibujo, el resalte de un atleta o un club y la lectura. Solo construyen el DOM (SVG); los cálculos están en graficoCarrera.js.
import { NOMBRES_PARCIALES } from "./parciales.js";
import { SEGMENTOS, construirSplits } from "./segmentos.js";
import {
  retrasosPorSegmento, posicionesPorSegmento, marcasDeRetraso, marcasDePosicion, marcasEnRango, estaResaltada, clubesDe, comunidadesDe,
  tonoDeSerie, tipoDeSegmento, separarEtiquetas, PASOS_TIEMPO, PASOS_PUESTO,
} from "./graficoCarrera.js";
import { banderaDe, ANCHO_BANDERA, ALTO_BANDERA } from "./banderasComunidad.js";
import { el, formatearTiempoCorto } from "./dom.js";

const SVG = "http://www.w3.org/2000/svg";
const svg = (etiqueta, atributos = {}, texto) => {
  const nodo = document.createElementNS(SVG, etiqueta);
  for (const [k, v] of Object.entries(atributos)) nodo.setAttribute(k, v);
  if (texto !== undefined) nodo.textContent = texto;
  return nodo;
};

const ANCHO = 760, ALTO = 400, IZQ = 56, DER = 150, ARRIBA = 40, ABAJO = 14, FRANJA = 24;

const ordinal = (puesto) => `${puesto}º`;
const retraso = (segundos) => (segundos === 0 ? "líder" : `+${formatearTiempoCorto(segundos)}`);

// Cada gráfico dice cómo sacar sus series y su eje. valores(s) son los 5 números de la serie (uno por segmento); el menor va arriba.
const GRAFICOS = {
  carrera: {
    prefijo: "grafico",
    origen: 0, // al salir todos van a 0 de retraso
    pasos: PASOS_TIEMPO,
    titulo: "Carrera: retraso respecto al líder",
    explicacion: "Cada línea es un atleta y muestra cuánto tiempo llevaba de retraso respecto al primero al terminar cada segmento (tiempos acumulados). Pulsa una línea, una bandera de comunidad o busca por nombre para resaltar a quien quieras (sin límite), y pulsa un segmento para ampliarlo. Solo salen quienes tienen los cinco parciales.",
    series: (clasificacion) => retrasosPorSegmento(construirSplits(clasificacion)).map((s) => ({ ...s, valores: s.retrasos })),
    eje: (series) => ({ minimo: 0, ...marcasDeRetraso(Math.max(...series.flatMap((s) => s.valores))) }),
    etiquetaEje: (m) => retraso(m),
    etiquetaValor: retraso,
    aria: (n) => `Retraso respecto al líder de ${n} atletas tras cada segmento. El líder del segmento está en la línea superior.`,
    lectura: "Retraso tras cada segmento",
  },
  posiciones: {
    prefijo: "grafico-posiciones",
    origen: 1, // al salir todos van empatados en el puesto 1
    pasos: PASOS_PUESTO,
    titulo: "Posiciones: puesto tras cada segmento",
    explicacion: "Cada línea es un atleta y muestra en qué puesto iba al terminar cada segmento (tiempos acumulados), para ver quién remontó y quién se descolgó. Pulsa una línea, una bandera de comunidad o busca por nombre para resaltar a quien quieras (sin límite), y pulsa un segmento para ampliarlo. Solo salen quienes tienen los cinco parciales.",
    series: (clasificacion) => posicionesPorSegmento(construirSplits(clasificacion)).map((s) => ({ ...s, valores: s.puestos })),
    eje: (series) => ({ minimo: 1, ...marcasDePosicion(series.length) }),
    etiquetaEje: (m) => String(m),
    etiquetaValor: ordinal,
    aria: (n) => `Puesto de ${n} atletas tras cada segmento. El primer puesto está en la línea superior.`,
    lectura: "Puesto tras cada segmento",
  },
};

export const panelGraficoCarrera = (datos) => panelGrafico("carrera", datos);
export const panelGraficoPosiciones = (datos) => panelGrafico("posiciones", datos);

// Bandera de una comunidad como SVG; sin bandera conocida, una casilla gris con sus iniciales.
function banderaSvg(comunidad) {
  const formas = banderaDe(comunidad);
  const nodo = svg("svg", { viewBox: `0 0 ${ANCHO_BANDERA} ${ALTO_BANDERA}`, class: "bandera", "aria-hidden": "true", focusable: "false" });
  if (!formas) {
    nodo.append(svg("rect", { x: 0, y: 0, width: ANCHO_BANDERA, height: ALTO_BANDERA, fill: "#8c8c8c" }));
    nodo.append(svg("text", { x: 15, y: 14, "text-anchor": "middle", fill: "#ffffff", "font-size": 9, "font-weight": 700 }, comunidad.slice(0, 3).toUpperCase()));
    return nodo;
  }
  for (const f of formas) {
    if (f.t === "rect") nodo.append(svg("rect", { x: f.x, y: f.y, width: f.w, height: f.h, fill: f.fill }));
    else if (f.t === "poly") nodo.append(svg("polygon", { points: f.points, fill: f.fill }));
    else nodo.append(svg("circle", { cx: f.cx, cy: f.cy, r: f.r, fill: f.fill }));
  }
  return nodo;
}

function panelGrafico(tipo, { prueba, clasificacion }) {
  const g = GRAFICOS[tipo];
  const series = g.series(clasificacion);
  const titulo = el("h4", g.titulo);
  const explicacion = el("p", g.explicacion, { className: "suave" });
  if (series.length < 2) {
    return [titulo, explicacion, el("p", "Hacen falta al menos dos finalistas con todos los parciales para dibujar el gráfico.", { className: "vacio" })];
  }

  const nombres = NOMBRES_PARCIALES[prueba.deporte] ?? Array.from({ length: SEGMENTOS }, (_, i) => `Segmento ${i + 1}`);
  const valoresDe = (s) => [g.origen, ...s.valores]; // un punto más: la salida
  const anchoUtil = ANCHO - IZQ - DER, fondoY = ALTO - ABAJO;
  let vista = null; // null = todo el recorrido; 0..4 = segmento ampliado
  let escala = { minimo: 0, tope: 1, marcas: [] };
  const x = (p) => (vista === null ? IZQ + (p * anchoUtil) / SEGMENTOS : IZQ + (p - vista) * anchoUtil);
  const y = (valor) => ARRIBA + ((valor - escala.minimo) / (escala.tope - escala.minimo)) * (fondoY - ARRIBA);
  const puntosVisibles = () => (vista === null ? Array.from({ length: SEGMENTOS + 1 }, (_, p) => p) : [vista, vista + 1]);

  const grafico = svg("svg", { viewBox: `0 0 ${ANCHO} ${ALTO}`, class: "grafico-carrera", role: "img", "aria-label": g.aria(series.length) });
  let grupos = [];
  let capaResaltada = null;

  // ---- Controles: segmento, comunidades, buscador, atletas y club ----
  const botonesVista = [{ texto: "Todo", valor: null }, ...nombres.map((n, i) => ({ texto: n, valor: i }))].map((v) => {
    const b = el("button", v.texto, { type: "button", className: "secundario" });
    b.addEventListener("click", () => ir(v.valor));
    return { ...v, b };
  });
  const barraVista = el("div", undefined, { className: "barra-herramientas", role: "group", "aria-label": "Tramo del gráfico" });
  barraVista.append(...botonesVista.map((v) => v.b));

  const seleccion = { atletaIds: [], texto: "" };
  const comunidades = comunidadesDe(series);
  const botonesComunidad = comunidades.map((c) => {
    const b = el("button", undefined, { type: "button", className: "grafico-bandera", title: c });
    b.setAttribute("aria-label", `${c}: resaltar a los atletas con licencia de esta comunidad`);
    b.append(banderaSvg(c), el("span", c, { className: "grafico-bandera-nombre" }));
    b.addEventListener("click", () => {
      // Pulsar una bandera añade a los elegidos a todos los atletas de esa comunidad; volver a pulsarla los quita.
      const ids = series.filter((o) => o.comunidad === c).map((o) => o.id);
      const todos = ids.every((id) => seleccion.atletaIds.includes(id));
      seleccion.atletaIds = todos ? seleccion.atletaIds.filter((id) => !ids.includes(id)) : [...seleccion.atletaIds, ...ids.filter((id) => !seleccion.atletaIds.includes(id))];
      pintar();
    });
    return { c, b };
  });
  const bloqueComunidades = el("div", undefined, { className: "grafico-banderas" });
  if (comunidades.length) bloqueComunidades.append(el("span", "Comunidad de la licencia", { className: "grafico-etiqueta" }), ...botonesComunidad.map((x) => x.b));

  const buscador = el("input", undefined, { type: "search", id: `${g.prefijo}-buscar`, placeholder: "Nombre, club o comunidad…", "aria-label": "Buscar atletas para resaltarlos" });
  buscador.addEventListener("input", () => { seleccion.texto = buscador.value; pintar(); });
  const selectorAtleta = el("select", undefined, { id: `${g.prefijo}-atleta`, "aria-label": "Añadir un atleta" });
  selectorAtleta.append(el("option", "Añadir atleta…", { value: "" }), ...[...series].sort((a, b) => a.nombre.localeCompare(b.nombre, "es")).map((s) => el("option", s.nombre, { value: s.id })));
  const selectorClub = el("select", undefined, { id: `${g.prefijo}-club`, "aria-label": "Añadir los atletas de un club" });
  selectorClub.append(el("option", "Añadir club…", { value: "" }), ...clubesDe(series).map((c) => el("option", c, { value: c })));
  const quitar = el("button", "Quitar resaltado", { type: "button", className: "secundario" });
  const etiqueta = (texto, control) => { const l = el("label", `${texto} `); l.append(control); return l; };
  const barra = el("div", undefined, { className: "barra-herramientas" });
  barra.append(etiqueta("Buscar", buscador), etiqueta("Atleta", selectorAtleta), etiqueta("Club", selectorClub), quitar);
  const elegidos = el("ul", undefined, { className: "grafico-elegidos", "aria-label": "Atletas resaltados" });
  const lectura = el("p", "Nada resaltado.", { className: "suave", role: "status" });

  function alternarAtleta(id) {
    seleccion.atletaIds = seleccion.atletaIds.includes(id) ? seleccion.atletaIds.filter((a) => a !== id) : [...seleccion.atletaIds, id];
    pintar();
  }

  // Cambia entre todo el recorrido y un segmento ampliado, con la escala del eje ajustada a lo que se ve.
  function ir(segmento) {
    vista = segmento;
    botonesVista.forEach((v) => v.b.setAttribute("aria-pressed", String(v.valor === vista)));
    dibujar();
  }

  function dibujar() {
    grafico.replaceChildren();
    if (vista === null) escala = g.eje(series);
    else {
      const valores = series.flatMap((s) => [valoresDe(s)[vista], valoresDe(s)[vista + 1]]);
      escala = marcasEnRango(Math.min(...valores), Math.max(...valores), g.pasos);
    }
    const segmentos = vista === null ? Array.from({ length: SEGMENTOS }, (_, j) => j) : [vista];
    // Franja de color por segmento (se pulsa para ampliarlo) y línea discontinua al final de cada uno.
    for (const j of segmentos) {
      const tipoSeg = tipoDeSegmento(nombres[j]);
      const franja = svg("rect", { x: x(j), y: 4, width: x(j + 1) - x(j), height: FRANJA, class: `grafico-franja ${tipoSeg}${vista === null ? " pulsable" : ""}` });
      if (vista === null) {
        franja.setAttribute("role", "button");
        franja.setAttribute("tabindex", "0");
        franja.setAttribute("aria-label", `Ampliar el segmento ${nombres[j]}`);
        franja.addEventListener("click", () => ir(j));
        franja.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); ir(j); } });
      }
      grafico.append(franja);
      grafico.append(svg("text", { x: (x(j) + x(j + 1)) / 2, y: 4 + FRANJA / 2 + 4, class: "grafico-franja-texto", "text-anchor": "middle" }, nombres[j]));
      grafico.append(svg("line", { x1: x(j + 1), x2: x(j + 1), y1: 4 + FRANJA, y2: fondoY, class: `grafico-vertical ${tipoSeg}` }));
    }
    for (const m of escala.marcas) {
      grafico.append(svg("line", { x1: IZQ, x2: ANCHO - DER, y1: y(m), y2: y(m), class: "grafico-rejilla" }));
      grafico.append(svg("text", { x: IZQ - 8, y: y(m) + 4, class: "grafico-texto", "text-anchor": "end" }, g.etiquetaEje(m)));
    }

    // Cada atleta tiene su propio color; sin selección todas las líneas se ven finas y con su color.
    grupos = series.map((s, k) => {
      const v = valoresDe(s);
      const puntos = puntosVisibles().map((p) => `${x(p)},${y(v[p])}`).join(" ");
      const grupo = svg("g", { class: "grafico-serie", style: `--tono: ${tonoDeSerie(k)}` });
      const detalle = nombres.map((n, i) => `${n}: ${g.etiquetaValor(s.valores[i])}`).join("\n");
      grupo.append(svg("title", {}, `${s.nombre}${s.club ? ` · ${s.club}` : ""}${s.comunidad ? ` · ${s.comunidad}` : ""}\n${detalle}`));
      grupo.append(svg("polyline", { points: puntos, class: "grafico-linea" }));
      grupo.append(svg("polyline", { points: puntos, class: "grafico-zona" })); // más ancha, para poder pulsarla
      grupo.addEventListener("click", () => alternarAtleta(s.id));
      return grupo;
    });
    capaResaltada = svg("g"); // las resaltadas se dibujan encima del resto, con sus puntos y su nombre
    grafico.append(...grupos, capaResaltada);
    pintar();
  }

  const nombreCorto = (texto) => (texto.length > 18 ? `${texto.slice(0, 17)}…` : texto);

  function pintar() {
    selectorAtleta.value = "";
    selectorClub.value = "";
    botonesComunidad.forEach(({ c, b }) => b.setAttribute("aria-pressed", String(series.filter((o) => o.comunidad === c).every((o) => seleccion.atletaIds.includes(o.id)))));
    capaResaltada.replaceChildren();
    const activas = [];
    grupos.forEach((grupo, k) => {
      const activa = estaResaltada(series[k], seleccion);
      grupo.classList.toggle("resaltada", activa);
      grupo.querySelectorAll(".grafico-punto, .grafico-nombre, .grafico-bandera-final").forEach((nodo) => nodo.remove());
      if (activa) activas.push(k);
      else grafico.insertBefore(grupo, capaResaltada);
    });
    // Nombres al final de cada línea resaltada, separados para que no se pisen.
    const ultimo = puntosVisibles().at(-1);
    const alturas = separarEtiquetas(activas.map((k) => y(valoresDe(series[k])[ultimo])), 14, ARRIBA + FRANJA, fondoY);
    activas.forEach((k, n) => {
      const s = series[k], grupo = grupos[k], v = valoresDe(s);
      capaResaltada.append(grupo);
      for (const p of puntosVisibles()) grupo.append(svg("circle", { cx: x(p), cy: y(v[p]), r: 3.5, class: "grafico-punto" }));
      grupo.append(svg("text", { x: ANCHO - DER + 8, y: alturas[n] + 4, class: "grafico-nombre" }, nombreCorto(s.nombre)));
    });
    grafico.classList.toggle("con-resaltado", activas.length > 0);

    elegidos.replaceChildren(...seleccion.atletaIds.map((id) => {
      const k = series.findIndex((s) => s.id === id);
      const quitarAtleta = el("button", "×", { type: "button", "aria-label": `Quitar a ${series[k].nombre}` });
      quitarAtleta.addEventListener("click", () => alternarAtleta(id));
      const chip = el("li", `${nombreCorto(series[k].nombre)} `, { className: "grafico-chip" });
      chip.style.setProperty("--tono", tonoDeSerie(k));
      chip.append(quitarAtleta);
      return chip;
    }));

    if (!activas.length) lectura.textContent = "Nada resaltado. Pulsa una línea, una bandera o busca por nombre.";
    else if (activas.length === 1) {
      const s = series[activas[0]];
      lectura.textContent = `${s.nombre}${s.club ? ` (${s.club})` : ""}. ${g.lectura}: ${s.valores.map((v, i) => `${nombres[i]} ${g.etiquetaValor(v)}`).join(" · ")}.`;
    } else lectura.textContent = `${activas.length} atletas resaltados: ${activas.map((k) => series[k].nombre).join(", ")}.`;
  }
  selectorAtleta.addEventListener("change", () => { if (selectorAtleta.value && !seleccion.atletaIds.includes(selectorAtleta.value)) alternarAtleta(selectorAtleta.value); else pintar(); });
  selectorClub.addEventListener("change", () => {
    const ids = series.filter((o) => o.club === selectorClub.value).map((o) => o.id);
    if (selectorClub.value) seleccion.atletaIds = [...seleccion.atletaIds, ...ids.filter((id) => !seleccion.atletaIds.includes(id))];
    pintar();
  });
  quitar.addEventListener("click", () => { seleccion.atletaIds = [];  seleccion.texto = ""; buscador.value = ""; pintar(); });

  ir(null);
  return [titulo, explicacion, barraVista, ...(comunidades.length ? [bloqueComunidades] : []), barra, elegidos, grafico, lectura];
}
