// Presentación de la predicción: solo construye el DOM. No hace peticiones (eso es api.js).
import { el, estadoVacio, tabla, formatearFecha, enlaceAtleta } from "./dom.js";
import { porcentaje, textoRango, textoDiferencia, anchoBarra, posicionX, textoAcierto, textosAciertos } from "./formatoPrediccion.js";
import { VACIOS } from "./vacios.js";
import { pruebaEncajaConSexo } from "./categorias.js";

const normalizar = (t) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

// Rellena el selector de lista de salida: las carreras futuras con lista de salida oficial (valor "c:<id>"),
// los participantes de una prueba anterior o, como aproximación, los mejores del ranking.
// Si hay una carrera con lista oficial se deja elegida (es lo que de verdad va a pasar); si no, la prueba de Águilas
// más reciente (pruebas llega con las más recientes primero).
let pruebasCargadas = [];
let carrerasCargadas = [];

export function mostrarOpcionesBase(pruebas, carreras = []) {
  pruebasCargadas = pruebas;
  carrerasCargadas = carreras;
  pintarOpciones(true);
}

// Las pruebas anteriores se filtran por el sexo elegido; al cambiar el sexo se repinta la lista
// (conservando la elección si sigue disponible).
export function refrescarOpcionesPorSexo() {
  pintarOpciones(false);
}

function pintarOpciones(elegirPorDefecto) {
  const selector = document.getElementById("prediccion-base");
  const sexo = document.getElementById("prediccion-sexo").value;
  const anterior = selector.value;
  const pruebas = pruebasCargadas.filter((p) => pruebaEncajaConSexo(p, sexo));
  const opciones = [el("option", "Los 100 mejores del ranking (aproximación)", { value: "" })];
  const conLista = carrerasCargadas.filter((c) => c.participantes > 0);
  for (const c of conLista) opciones.push(el("option", `Lista de salida oficial: ${c.nombre} (${formatearFecha(c.fecha)}) · ${c.participantes} participantes`, { value: `c:${c.id}` }));
  for (const p of pruebas) opciones.push(el("option", `Prueba anterior: ${p.nombre} (${formatearFecha(p.fecha)})`, { value: p.id }));
  selector.replaceChildren(...opciones);
  const aguilas = pruebas.find((p) => normalizar(p.nombre).includes("aguilas"));
  if (!elegirPorDefecto && opciones.some((o) => o.value === anterior)) selector.value = anterior;
  else if (conLista.length) selector.value = `c:${conLista[0].id}`;
  else if (aguilas) selector.value = aguilas.id;
  actualizarControles();
}

// La comparación con el resultado real solo tiene sentido con una prueba anterior.
export function actualizarControles() {
  const valor = document.getElementById("prediccion-base").value;
  const casilla = document.getElementById("prediccion-retro");
  casilla.disabled = !valor || valor.startsWith("c:");
  if (casilla.disabled) casilla.checked = false;
}

// Celda con la probabilidad en texto y una barra proporcional (el texto sigue siendo la información accesible).
function celdaProbabilidad(probabilidad, clase) {
  const barra = el("span", undefined, { className: `barra-prob ${clase}` });
  barra.setAttribute("aria-hidden", "true");
  barra.style.setProperty("--ancho", `${anchoBarra(probabilidad)}%`);
  const celda = el("span", undefined, { className: "celda-prob" });
  celda.append(el("span", porcentaje(probabilidad), { className: "valor-prob" }), barra);
  return celda;
}

const SVG = "http://www.w3.org/2000/svg";
const FILAS_GRAFICO = 25; // el gráfico muestra los primeros de la predicción; la tabla trae a todos
const ALTO_FILA = 22;
const MARGEN_IZQ = 150;
const ANCHO_AREA = 460;

function svg(etiqueta, atributos = {}, texto) {
  const nodo = document.createElementNS(SVG, etiqueta);
  for (const [k, v] of Object.entries(atributos)) nodo.setAttribute(k, String(v));
  if (texto !== undefined) nodo.textContent = texto;
  return nodo;
}

// Gráfico de rangos: por atleta, línea fina del rango 10–90 %, barra gruesa del 25–75 %, punto en la mediana
// y, con resultado real, un rombo cuyo color y forma dicen si cayó en el rango intermedio, el amplio o fuera.
export function construirGraficoRangos(datos) {
  const filas = datos.filas.filter((f) => f.percentiles).slice(0, FILAS_GRAFICO);
  const n = datos.filas.length;
  const retro = datos.retrospectiva;
  const alto = filas.length * ALTO_FILA + 28;
  const dibujo = svg("svg", { viewBox: `0 0 ${MARGEN_IZQ + ANCHO_AREA + 20} ${alto}`, class: "grafico-rangos", role: "img",
    "aria-label": `Rango previsto de cada uno de los ${filas.length} primeros atletas${retro ? " y su puesto real" : ""}. Los mismos datos están en la tabla.` });
  const x = (puesto) => MARGEN_IZQ + posicionX(puesto, n, ANCHO_AREA);
  [1, Math.round(n / 4), Math.round(n / 2), Math.round((3 * n) / 4), n].filter((v, i, a) => v >= 1 && a.indexOf(v) === i).forEach((puesto) => {
    dibujo.append(svg("line", { x1: x(puesto), x2: x(puesto), y1: 14, y2: alto - 4, class: "rejilla" }));
    dibujo.append(svg("text", { x: x(puesto), y: 10, class: "eje", "text-anchor": "middle" }, String(puesto)));
  });
  filas.forEach((f, i) => {
    const y = 20 + i * ALTO_FILA + ALTO_FILA / 2;
    const nombre = f.atleta.nombre.length > 22 ? `${f.atleta.nombre.slice(0, 21)}…` : f.atleta.nombre;
    dibujo.append(svg("text", { x: MARGEN_IZQ - 8, y: y + 4, class: "nombre", "text-anchor": "end" }, nombre));
    dibujo.append(svg("line", { x1: x(f.rango[0]), x2: x(f.rango[1]), y1: y, y2: y, class: "rango-amplio" }));
    dibujo.append(svg("line", { x1: x(f.percentiles.p25), x2: x(f.percentiles.p75), y1: y, y2: y, class: "rango-medio" }));
    dibujo.append(svg("circle", { cx: x(f.percentiles.p50), cy: y, r: 3.5, class: "mediana" }));
    if (retro && Number.isInteger(f.posicionReal)) {
      const cx = x(f.posicionReal);
      const marca = svg("path", { d: `M${cx} ${y - 6} L${cx + 6} ${y} L${cx} ${y + 6} L${cx - 6} ${y} Z`, class: `real real-${f.acierto}` });
      marca.append(svg("title", {}, `${f.atleta.nombre}: puesto real ${f.posicionReal}, ${textoAcierto(f.acierto)}`));
      dibujo.append(marca);
    }
  });
  return dibujo;
}

function leyendaGrafico(retro) {
  const items = [["rango-amplio", "Rango 10–90 %"], ["rango-medio", "Rango 25–75 %"], ["mediana", "Mediana"]];
  if (retro) items.push(["real-intermedio", "Real: rango intermedio"], ["real-amplio", "Real: rango amplio"], ["real-fuera", "Real: fuera"]);
  const lista = el("ul", undefined, { className: "leyenda-rangos" });
  for (const [clase, texto] of items) {
    const marca = el("span", undefined, { className: `muestra-leyenda ${clase}` });
    marca.setAttribute("aria-hidden", "true");
    const li = el("li");
    li.append(marca, document.createTextNode(` ${texto}`));
    lista.append(li);
  }
  return lista;
}

// Resumen de aciertos y lista de quienes superaron la predicción (solo con resultado real).
function construirComparacion(datos) {
  const caja = el("div", undefined, { className: "comparacion-prediccion" });
  caja.append(el("h3", "Aciertos de la predicción"));
  const lista = el("ul", undefined, { className: "aciertos" });
  for (const linea of textosAciertos(datos.aciertos)) lista.append(el("li", linea));
  caja.append(lista, el("h3", "Superaron la predicción"));
  if (!datos.superaron.length) {
    caja.append(el("p", "Nadie quedó por encima de lo previsto.", { className: "suave" }));
  } else {
    caja.append(tabla(["Atleta", "Club", "Previsto", "Real", "Mejora"],
      datos.superaron.map((s) => [enlaceAtleta(s.atleta.nombre, s.atleta.id), s.club?.nombre ?? "", s.posicionPrevista, s.posicionReal, `+${s.mejora}`])));
  }
  return caja;
}

// Nodos con el resumen y la tabla de una predicción (se usa en la tarjeta de predicción y en la página de cada prueba).
export function construirPrediccion(datos) {
  if (!datos.filas.length) return [estadoVacio(VACIOS.prediccion)];
  const retro = datos.retrospectiva;
  const cabeceras = ["#", "Atleta", "Club", "Elo", "Posición media", "Victoria", "Podio", "Top 10", "Rango (80 %)", ...(retro ? ["Real", "Dif."] : [])];
  const filas = datos.filas.map((f) => [
    f.posicionPrevista,
    enlaceAtleta(f.atleta.nombre, f.atleta.id),
    f.club?.nombre ?? "",
    f.sinHistorial ? `${f.rating} *` : f.rating,
    f.posicionMedia.toFixed(1).replace(".", ","),
    celdaProbabilidad(f.probVictoria, "barra-victoria"),
    celdaProbabilidad(f.probPodio, "barra-podio"),
    porcentaje(f.probTop10),
    textoRango(f.rango),
    ...(retro ? [f.posicionReal ?? "—", textoDiferencia(f.posicionPrevista, f.posicionReal)] : []),
  ]);
  const origen = datos.carrera ? `lista de salida oficial: ${datos.carrera.nombre} (${formatearFecha(datos.carrera.fecha)})`
    : datos.base ? `lista de salida: ${datos.base.nombre} (${formatearFecha(datos.base.fecha)})` : "lista de salida: los mejores del ranking (aproximación)";
  const resumen = [`${datos.filas.length} atletas`, origen, `${datos.simulaciones.toLocaleString("es-ES")} simulaciones`];
  if (retro && datos.errorMedio !== null) resumen.push(`error medio de ${String(datos.errorMedio).replace(".", ",")} puestos respecto al resultado real`);
  const nodos = [el("p", resumen.join(" · "), { className: "suave" })];
  if (filas.length && datos.filas[0].percentiles) {
    const aviso = datos.filas.length > FILAS_GRAFICO ? ` (los ${FILAS_GRAFICO} primeros de ${datos.filas.length}; la tabla trae a todos)` : "";
    nodos.push(el("h3", `Rango previsto${retro ? " y puesto real" : ""}${aviso}`), leyendaGrafico(retro), construirGraficoRangos(datos));
  }
  if (retro && datos.aciertos) nodos.push(construirComparacion(datos));
  nodos.push(tabla(cabeceras, filas));
  if (datos.filas.some((f) => f.sinHistorial)) nodos.push(el("p", "* Sin Elo en este deporte: parte del Elo inicial (1500) y su predicción es menos fiable.", { className: "suave pequeno" }));
  return nodos;
}

export function mostrarPrediccion(datos) {
  document.getElementById("prediccion-resultado").replaceChildren(...construirPrediccion(datos));
}

export function limpiarPrediccion() { document.getElementById("prediccion-resultado").replaceChildren(); }

export function mostrarAvisoPrediccion(texto, correcto = false) {
  const zona = document.getElementById("aviso-prediccion");
  zona.textContent = texto;
  zona.dataset.correcto = String(correcto);
}
