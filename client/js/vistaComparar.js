// Pestaña «Comparar»: elige de 2 a 4 atletas de la prueba y los compara segmento a segmento.
// Los nodos se crean una vez; `anadir(id)` permite elegir desde la clasificación aunque la pestaña no esté abierta.
import { NOMBRES_PARCIALES } from "./parciales.js";
import { construirSplits } from "./segmentos.js";
import { comparar, alternarComparado, segmentosGanados, MAX_COMPARADOS, MIN_COMPARADOS } from "./comparar.js";
import { tonoDeSerie } from "./graficoCarrera.js";
import { el, enlaceAtleta, formatearTiempoCorto } from "./dom.js";

const MARCA_GANADOR = "★";
const masTiempo = (s) => (s === 0 ? "—" : `+${formatearTiempoCorto(s)}`);

export function crearComparador({ prueba, clasificacion }) {
  const splits = construirSplits(clasificacion);
  const nombres = NOMBRES_PARCIALES[prueba.deporte] ?? Array.from({ length: 5 }, (_, i) => `Segmento ${i + 1}`);
  let ids = [];

  const titulo = el("h4", "Comparar atletas");
  const explicacion = el("p", `Elige de ${MIN_COMPARADOS} a ${MAX_COMPARADOS} atletas. ${MARCA_GANADOR} marca quién gana cada segmento y debajo se ve cuánto más tardan los demás. También puedes añadirlos con «Comparar» en la clasificación.`, { className: "suave" });
  const selector = el("select", undefined, { id: "comparar-atleta", "aria-label": "Añadir un atleta a la comparación" });
  selector.append(el("option", "Añadir atleta…", { value: "" }), ...[...splits].sort((a, b) => a.nombre.localeCompare(b.nombre, "es")).map((s) => el("option", `${s.posicion}. ${s.nombre}`, { value: s.id })));
  selector.addEventListener("change", () => { if (selector.value) anadir(selector.value); });
  const quitarTodos = el("button", "Quitar todos", { type: "button", className: "secundario" });
  quitarTodos.addEventListener("click", () => { ids = []; pintar(); });
  const barra = el("div", undefined, { className: "barra-herramientas" });
  const etiqueta = el("label", "Atleta ");
  etiqueta.append(selector);
  barra.append(etiqueta, quitarTodos);
  const elegidos = el("ul", undefined, { className: "grafico-elegidos", "aria-label": "Atletas comparados" });
  const resultado = el("div");
  const estado = el("p", undefined, { className: "suave", role: "status" });

  function anadir(id) {
    ids = alternarComparado(ids, id);
    pintar();
  }

  function pintar() {
    selector.value = "";
    selector.disabled = ids.length >= MAX_COMPARADOS;
    quitarTodos.disabled = ids.length === 0;
    const r = comparar(splits, ids);
    elegidos.replaceChildren(...r.atletas.map((a) => {
      const quitar = el("button", "×", { type: "button", "aria-label": `Quitar a ${a.nombre}` });
      quitar.addEventListener("click", () => { ids = ids.filter((i) => i !== a.id); pintar(); });
      const chip = el("li", `${a.nombre} `, { className: "grafico-chip" });
      chip.style.setProperty("--tono", tonoDeSerie(splits.findIndex((s) => s.id === a.id)));
      chip.append(quitar);
      return chip;
    }));
    if (r.atletas.length < MIN_COMPARADOS) {
      estado.textContent = r.atletas.length ? "Añade al menos otro atleta para comparar." : "Elige al menos dos atletas para compararlos.";
      resultado.replaceChildren();
      return;
    }
    const ganados = segmentosGanados(r);
    const lider = r.total.ganadores.map((id) => r.atletas.find((a) => a.id === id).nombre).join(" y ");
    estado.textContent = `${lider} ${r.total.ganadores.length > 1 ? "empatan" : "gana"} en el tiempo total. Segmentos ganados: ${r.atletas.map((a) => `${a.nombre} ${ganados[a.id]}`).join(" · ")}.`;
    resultado.replaceChildren(tablaComparacion(r, nombres));
  }

  pintar();
  return { nodos: () => [titulo, explicacion, barra, elegidos, estado, resultado], anadir: (id) => { if (!ids.includes(id)) anadir(id); } };
}

// Una fila por segmento y una al final con el total; una columna por atleta.
function tablaComparacion(r, nombres) {
  const t = el("table", undefined, { className: "splits comparar" });
  const cabecera = el("tr");
  cabecera.append(el("th", "Segmento"));
  for (const a of r.atletas) {
    const th = el("th");
    th.append(enlaceAtleta(a.nombre, a.id));
    if (a.club) th.append(el("div", a.club, { className: "suave" }));
    cabecera.append(th);
  }
  t.append(el("thead"), el("tbody"));
  t.tHead.append(cabecera);
  const fila = (nombre, resumen, valorDe, fuerte) => {
    const tr = el("tr");
    tr.append(el(fuerte ? "th" : "td", nombre));
    for (const a of r.atletas) {
      const td = el("td");
      const t0 = valorDe(a);
      if (t0 === null || t0 === undefined) td.textContent = "—";
      else if (resumen.ganadores.includes(a.id)) {
        td.className = "mejor";
        td.textContent = `${formatearTiempoCorto(t0)} ${MARCA_GANADOR}`;
      } else {
        td.textContent = formatearTiempoCorto(t0);
        td.append(el("div", masTiempo(resumen.diferencias[a.id]), { className: "suave" }));
      }
      tr.append(td);
    }
    t.tBodies[0].append(tr);
  };
  r.segmentos.forEach((s, i) => fila(nombres[i] ?? `Segmento ${i + 1}`, s, (a) => a.tiempos[i], false));
  fila("Total", r.total, (a) => a.total, true);
  const envoltorio = el("div", undefined, { className: "tabla-desplazable" });
  envoltorio.append(t);
  return envoltorio;
}
