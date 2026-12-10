// Presentación del ranking Elo: solo construye el DOM. Todo el texto entra con textContent.
import { fondoDeColores } from "./coloresClub.js";
import { VACIOS } from "./vacios.js";
import { estadoVacio, el, enlaceAtleta } from "./dom.js";
import { claseCambioElo, textoVariacion } from "./elo.js";
import { textoDiferencia, nombreCategoria } from "./liga.js";
import { podioDeFilas, claseMedalla, MEDALLAS } from "./podio.js";

function celda(texto) {
  const td = document.createElement("td");
  if (texto instanceof Node) {
    td.append(texto);
    return td;
  }
  if (texto && typeof texto === "object") {
    // Club con colores: punto de color + nombre.
    const fondo = fondoDeColores(texto.colores);
    if (fondo) {
      const punto = document.createElement("span");
      punto.className = "punto-club";
      punto.style.background = fondo;
      punto.title = texto.descripcionColor ?? "";
      td.append(punto);
    }
    td.append(document.createTextNode(texto.nombre ?? ""));
    return td;
  }
  td.textContent = texto ?? "";
  return td;
}

const CABECERAS = {
  atletas: ["#", "Atleta", "Club", "Licencia", "Elo", "Variación", "Pruebas"],
  clubes: ["#", "Club", "Elo medio", "Atletas", "Mejores"],
};
const VACIO = { atletas: VACIOS.rankingAtletas, clubes: VACIOS.rankingClubes };

function filaDeAtleta(f) {
  const variacion = el("span", textoVariacion(f.ultimoCambio), { className: claseCambioElo(f.ultimoCambio) });
  variacion.title = typeof f.ultimoCambio === "number" ? "Cambio de Elo en su última prueba" : "";
  const elo = el("span", f.provisional ? `${f.rating} *` : String(f.rating));
  if (f.provisional) elo.title = "Provisional: pocas pruebas en este deporte, su Elo todavía se mueve más rápido";
  return [f.posicion, enlaceAtleta(f.atleta.nombre, f.atleta.id), f.club, f.comunidad, elo, variacion, f.pruebas];
}
function filaDeClub(f) {
  const mejores = el("span");
  f.mejores.forEach((m, i) => {
    if (i) mejores.append(", ");
    mejores.append(enlaceAtleta(m.nombre, m.id), ` (${m.rating})`);
  });
  return [f.posicion, f.club, f.rating, f.atletas, mejores];
}

// vista: "atletas" (por defecto) o "clubes". Cambia la cabecera de la tabla según la vista.
export function mostrarRanking({ filas, total, pagina, tamano }, vista = "atletas") {
  const cabecera = document.querySelector("#tabla-ranking thead tr");
  cabecera.replaceChildren(...CABECERAS[vista].map((texto) => {
    const th = document.createElement("th");
    th.textContent = texto;
    return th;
  }));
  const cuerpo = document.querySelector("#tabla-ranking tbody");
  if (!filas.length) {
    const fila = document.createElement("tr");
    const td = document.createElement("td");
    td.append(estadoVacio(VACIO[vista]));
    td.colSpan = CABECERAS[vista].length;
    fila.append(td);
    cuerpo.replaceChildren(fila);
  } else {
    cuerpo.replaceChildren(...filas.map((f) => {
      const tr = document.createElement("tr");
      tr.append(...(vista === "clubes" ? filaDeClub(f) : filaDeAtleta(f)).map(celda));
      return tr;
    }));
  }
  mostrarPodio(podioDeFilas(filas, pagina), vista);
  const paginas = Math.max(1, Math.ceil(total / tamano));
  document.getElementById("ranking-pagina").textContent = `Página ${pagina} de ${paginas} · ${total} ${vista === "clubes" ? "clubes" : "atletas"}`;
  document.getElementById("ranking-anterior").disabled = pagina <= 1;
  document.getElementById("ranking-siguiente").disabled = pagina >= paginas;
}

export function mostrarAvisoRanking(texto, correcto = false) {
  const zona = document.getElementById("aviso-ranking");
  zona.textContent = texto;
  zona.dataset.correcto = String(correcto);
}

// Los tres primeros destacados con su medalla; sin podio (otra página o sin datos) la zona queda vacía.
function mostrarPodio(filas, vista) {
  const zona = document.getElementById("ranking-podio");
  zona.replaceChildren(...filas.map((f) => {
    const caja = el("div", undefined, { className: "mini-tarjeta" });
    const nombre = vista === "clubes" ? f.club.nombre : enlaceAtleta(f.atleta.nombre, f.atleta.id);
    const fuerte = el("strong");
    fuerte.append(nombre);
    caja.append(
      el("span", `${MEDALLAS[f.posicion]} ${f.posicion}.º`, { className: `medalla ${claseMedalla(f.posicion)}`.trim() }),
      fuerte,
      el("span", `${f.rating} Elo`, { className: "suave" }),
    );
    return caja;
  }));
}

// Clasificación de la liga junto al ranking por calidad. Sin liga importada la zona queda oculta.
export function mostrarLiga({ temporada, nombre, categoria, categorias = [], filas }, alElegirCategoria = () => {}) {
  const zona = document.getElementById("ranking-liga");
  zona.hidden = !filas.length;
  if (!filas.length) return;
  const cat = nombreCategoria(categoria);
  document.getElementById("ranking-liga-titulo").textContent = `${nombre || `Liga ${temporada}`}${cat ? ` · ${cat}` : ""}: resultado frente a calidad`;
  const selector = document.getElementById("ranking-liga-categoria");
  selector.hidden = categorias.length < 2;
  selector.replaceChildren(...categorias.map((c) => {
    const o = document.createElement("option");
    o.value = c;
    o.textContent = nombreCategoria(c) || c;
    o.selected = c === categoria;
    return o;
  }));
  selector.onchange = () => alElegirCategoria(selector.value);
  const cuerpo = document.querySelector("#tabla-liga tbody");
  cuerpo.replaceChildren(...filas.map((f) => {
    const tr = document.createElement("tr");
    tr.append(...[f.puestoLiga, f.club, f.puntos, f.puestoCalidad ?? "—", f.rating ?? "—", textoDiferencia(f.diferencia)].map(celda));
    return tr;
  }));
}
