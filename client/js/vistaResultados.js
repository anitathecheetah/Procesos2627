// Presentación de resultados: solo construye el DOM. No hace peticiones (eso es api.js).
// Todo el texto entra con textContent, nunca como HTML.
import { nombreConCategoria, etiquetaCategoria } from "./categorias.js";
import { textoParticipantes } from "./filtroCarreras.js";
import { NOMBRES_PARCIALES } from "./parciales.js";
import { filtrarClasificacion, esMejorSegmento } from "./filtrosResultados.js";
import { textoElo, claseCambioElo } from "./elo.js";
import { nombreDeporte, claseDeporte } from "./deportes.js";
import { crearPestanas } from "./pestanas.js";
import { migasDeCarreras } from "./migas.js";
import { panelGraficoCarrera, panelGraficoPosiciones } from "./vistaGraficoCarrera.js";
import { panelRepeticion } from "./vistaRepeticion.js";
import { panelResumen, panelSplits, panelPrediccion, crearAjusteDistancias } from "./vistaCarrera.js";
import { resumenCarrera } from "./segmentos.js";
import { crearComparador } from "./vistaComparar.js";
import { panelClubes } from "./vistaClubes.js";
import { VACIOS } from "./vacios.js";
import { el, enlace, estadoVacio, tabla, formatearTiempo, formatearFecha } from "./dom.js";
import { clubConColor, comunidadConBandera } from "./insignias.js";

// Texto del cambio de Elo con su color: verde si sube, rojo si baja (el signo también va en el texto).
function celdaElo(elo) {
  const texto = textoElo(elo);
  return texto ? el("span", texto, { className: claseCambioElo(elo.cambio) }) : "";
}

// Etiqueta con el color del deporte.
function etiquetaDeporte(deporte) {
  return el("span", nombreDeporte(deporte), { className: `etiqueta-deporte ${claseDeporte(deporte)}`.trim() });
}
const ESTADOS = { finalizado: "", dnf: "DNF", dns: "DNS", dq: "Descalificado" };
const SANCIONES = {
  DSQ: "Descalificación", ST: "Sanción por tiempo",
  LM: "montar antes de la línea", OTH: "otras infracciones",
};

const textoSancion = (s) =>
  s.pares.map((p) => `${SANCIONES[p.accion] ?? p.accion} (${SANCIONES[p.infraccion] ?? p.infraccion})`).join("; ") +
  (s.observaciones ? ` — ${s.observaciones}` : "");

// Estado vacío de los filtros: el mensaje y, si se puede, un botón que los quita todos.
function sinCoincidencias(alQuitarFiltros) {
  const caja = el("li", undefined, { className: "estado-vacio" });
  caja.append(el("span", "Ninguna carrera coincide con los filtros.", { className: "vacio" }));
  if (alQuitarFiltros) caja.append(enlace("Quitar los filtros", alQuitarFiltros));
  return caja;
}

// Tarjetas de las carreras. «filtradas» indica que hay filtros puestos: si no sale ninguna, el motivo es otro.
export function mostrarPruebas(pruebas, alElegir, { filtradas = false, alQuitarFiltros = null } = {}) {
  const lista = document.getElementById("lista-pruebas");
  if (!pruebas.length) {
    lista.replaceChildren(filtradas ? sinCoincidencias(alQuitarFiltros) : estadoVacio(VACIOS.pruebas, "li"));
    return;
  }
  lista.replaceChildren(...pruebas.map((p) => {
    const li = el("li", undefined, { className: `tarjeta-carrera ${claseDeporte(p.deporte)}`.trim() });
    const categoria = etiquetaCategoria(p.categoria);
    li.append(
      etiquetaDeporte(p.deporte),
      enlace(p.nombre, () => alElegir(p)),
      el("span", formatearFecha(p.fecha), { className: "suave" }),
      ...(categoria ? [el("span", categoria, { className: "suave" })] : []),
      el("span", textoParticipantes(p.participantes), { className: "suave pequeno" }),
    );
    return li;
  }));
}

// Muestra el detalle (o la lista si es null).
function alternarVista(detalle) {
  document.getElementById("vista-pruebas").hidden = Boolean(detalle);
  const zona = document.getElementById("vista-detalle");
  zona.hidden = !detalle;
  zona.replaceChildren(...(detalle ?? []));
}
export const volverALaLista = () => alternarVista(null);

// Migas de pan: «Carreras › página actual». Carreras vuelve a la lista; la página actual se marca con aria-current.
function migas(actual, alVolver) {
  const nav = el("nav", undefined, { className: "migas" });
  nav.setAttribute("aria-label", "Migas de pan");
  const lista = el("ol");
  lista.append(...migasDeCarreras(actual).map((t) => {
    const li = el("li");
    if (t.vuelve) li.append(enlace(t.texto, alVolver));
    else { li.append(t.texto); li.setAttribute("aria-current", "page"); }
    return li;
  }));
  nav.append(lista);
  return nav;
}

const MARCA_MEJOR = "★";

// Tabla de los mejores tiempos de cada segmento de la prueba.
function tablaMejores(nombres, mejores, alElegirAtleta) {
  const filas = nombres.map((nombre, i) => {
    const m = mejores?.[i];
    if (!m) return [nombre, "—", ""];
    const quienes = el("span");
    m.atletas.forEach((a, k) => {
      if (k) quienes.append(", ");
      quienes.append(enlace(a.nombre, () => alElegirAtleta({ id: a.id })));
      if (a.club) quienes.append(el("span", ` (${a.club})`, { className: "suave" }));
    });
    return [nombre, formatearTiempo(m.tiempo), quienes];
  });
  return tabla(["Segmento", "Mejor tiempo", "Atleta"], filas);
}

export function mostrarDetallePrueba({ prueba, clasificacion, mejoresSegmentos }, { alElegirAtleta, alVolver, alPredecir }) {
  const nombres = NOMBRES_PARCIALES[prueba.deporte] ?? [];
  const contenedor = el("div");
  const filtros = el("form", undefined, { className: "filtros", noValidate: true });
  const campo = (etiqueta, nombre, placeholder) => {
    const l = el("label", etiqueta);
    l.append(el("input", undefined, { name: nombre, placeholder, autocomplete: "off" }));
    return l;
  };
  const ordenar = el("label", "Ordenar por");
  const selector = el("select", undefined, { name: "orden" });
  selector.append(el("option", "Posición", { value: "posicion" }));
  nombres.forEach((n, i) => selector.append(el("option", `Mejor tiempo de ${n}`, { value: String(i) })));
  ordenar.append(selector);
  // Comunidades que aparecen en esta prueba (la de la licencia federativa de cada atleta).
  const comunidades = [...new Set(clasificacion.map((f) => f.comunidad).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es"));
  const filtroComunidad = el("label", "Comunidad de la licencia");
  const selectorComunidad = el("select", undefined, { name: "comunidad" });
  selectorComunidad.append(el("option", "Todas", { value: "" }), ...comunidades.map((c) => el("option", c, { value: c })));
  filtroComunidad.append(selectorComunidad);
  filtros.append(campo("Atleta", "atleta", "Nombre o apellidos"), campo("Club", "club", "Nombre del club"), ...(comunidades.length ? [filtroComunidad] : []), ordenar);
  filtros.addEventListener("submit", (e) => e.preventDefault());

  // Añade al atleta a la comparación y abre esa pestaña.
  const botonComparar = (atleta) => {
    const b = enlace("Comparar", () => { comparador.anadir(atleta.id); pestanas.abrir("comparar"); });
    b.setAttribute("aria-label", `Comparar a ${atleta.nombre} con otros atletas`);
    return b;
  };
  const pintar = () => {
    const f = Object.fromEntries(new FormData(filtros));
    const visibles = filtrarClasificacion(clasificacion, f);
    const filas = visibles.map((fila) => {
      const estado = ESTADOS[fila.estado];
      const extras = [...(fila.invitado ? ["invitado"] : []), ...fila.sanciones.map(textoSancion)];
      const tiempos = nombres.map((_, i) => {
        const t = fila.estado === "finalizado" && Array.isArray(fila.parciales) && fila.parciales.length === nombres.length ? fila.parciales[i] : null;
        if (t === null) return "";
        return esMejorSegmento(mejoresSegmentos, i, fila) ? `${formatearTiempo(t)} ${MARCA_MEJOR}` : formatearTiempo(t);
      });
      return [
        fila.estado === "finalizado" ? fila.posicion : "—",
        enlace(fila.atleta.nombre, () => alElegirAtleta(fila.atleta)),
        fila.club?.nombre ?? "",
        fila.comunidad ?? "",
        fila.dorsal,
        fila.estado === "finalizado" ? formatearTiempo(fila.tiempoTotal) : estado,
        ...tiempos,
        celdaElo(fila.elo),
        extras.join(" · "),
        fila.estado === "finalizado" ? botonComparar(fila.atleta) : "",
      ];
    });
    contenedor.replaceChildren(
      el("p", `${visibles.length} de ${clasificacion.length} resultados`, { className: "suave" }),
      tabla(["Pos.", "Atleta", "Club", "Licencia", "Dorsal", "Tiempo", ...nombres, "Elo", "Notas", "Comparar"], filas),
    );
  };
  filtros.addEventListener("input", pintar);

  const datos = { prueba, clasificacion };
  let pestanas;
  const comparador = crearComparador(datos);
  const ajuste = crearAjusteDistancias(prueba, resumenCarrera(clasificacion).medias, () => pestanas?.refrescar());
  const opciones = { alElegirAtleta, metros: ajuste.metros };
  const clasificacionNodos = () => [
    el("h4", "Mejor tiempo de cada segmento"),
    tablaMejores(nombres, mejoresSegmentos, alElegirAtleta),
    el("h4", "Clasificación"),
    el("p", `${MARCA_MEJOR} marca el mejor tiempo del segmento. Elo: puntos del atleta antes de la prueba → después, y lo que ganó o perdió. Sale al recalcular el ranking del deporte; quien no termina no puntúa.`, { className: "suave" }),
    filtros,
    contenedor,
  ];
  alternarVista([
    migas(prueba.nombre, alVolver),
    el("h3", prueba.nombre),
    (() => {
      const linea = el("p", `${formatearFecha(prueba.fecha)} · `, { className: "suave" });
      linea.append(etiquetaDeporte(prueba.deporte), prueba.categoria ? ` · ${prueba.categoria}` : "");
      return linea;
    })(),
    ...(ajuste.nodo ? [ajuste.nodo] : []),
    (pestanas = crearPestanas([
      { id: "resumen", titulo: "Resumen", contenido: () => panelResumen(datos, opciones) },
      { id: "splits", titulo: "Splits", contenido: () => panelSplits(datos, opciones) },
      { id: "carrera", titulo: "Carrera", contenido: () => panelGraficoCarrera(datos) },
      { id: "posiciones", titulo: "Posiciones", contenido: () => panelGraficoPosiciones(datos) },
      { id: "repeticion", titulo: "Repetición", contenido: () => panelRepeticion(datos) },
      { id: "comparar", titulo: "Comparar", contenido: comparador.nodos },
      { id: "clasificacion", titulo: "Clasificación", contenido: clasificacionNodos },
      { id: "clubes", titulo: "Clubes", contenido: () => panelClubes(datos) },
      { id: "prediccion", titulo: "Predicción", contenido: () => panelPrediccion(prueba, alPredecir) },
    ])),
  ]);
  const clase = claseDeporte(prueba.deporte);
  if (clase) pestanas.classList.add(clase); // las pestañas toman el color del deporte
  pintar();
}

// «Licencia: [bandera] Comunidad»; sin comunidad conocida no se muestra la línea.
function lineaComunidad(comunidad) {
  if (!comunidad) return el("p", "", { hidden: true });
  const p = el("p");
  p.append("Licencia: ", comunidadConBandera(comunidad));
  return p;
}

// Clubes por temporada, cada uno con el color de su maillot.
function lineaClubes(clubes) {
  if (!clubes.length) return el("p", "Sin club registrado.");
  const p = el("p");
  p.append("Clubes: ");
  clubes.forEach((c, i) => {
    if (i) p.append(" · ");
    p.append(`${c.temporada}: `, c.club ? clubConColor(c.club) : "—");
  });
  return p;
}

export function mostrarFichaAtleta({ atleta, clubes, resultados, elo = [] }, { alElegirPrueba, alVolver }) {
  alternarVista([
    migas(atleta.nombre, alVolver),
    el("h3", atleta.nombre),
    el("p", `Año de nacimiento: ${atleta.anioNacimiento}`, { className: "suave" }),
    lineaComunidad(atleta.comunidad),
    lineaClubes(clubes),
    tabla(["Fecha", "Prueba", "Club", "Licencia", "Pos.", "Tiempo", "Notas"], resultados.map((r) => [
      formatearFecha(r.prueba.fecha),
      enlace(r.prueba.nombre, () => alElegirPrueba({ id: r.pruebaId })),
      clubConColor(r.club),
      comunidadConBandera(r.comunidad),
      r.estado === "finalizado" ? r.posicion : ESTADOS[r.estado],
      r.estado === "finalizado" ? formatearTiempo(r.tiempoTotal) : "—",
      r.sanciones.map(textoSancion).join(" · "),
    ])),
    ...elo.flatMap((e) => [
      el("h4", `Elo en ${nombreDeporte(e.deporte)}: ${e.rating} (${e.pruebas} ${e.pruebas === 1 ? "prueba" : "pruebas"})`),
      tabla(["Fecha", "Prueba", "Puesto", "Elo"], e.historial.map((h) => [
        formatearFecha(h.fecha),
        enlace(h.prueba, () => alElegirPrueba({ id: h.pruebaId })),
        `${h.posicion} de ${h.participantes}`,
        celdaElo({ antes: h.antes, despues: h.despues, cambio: h.despues - h.antes }),
      ])),
    ]),
  ]);
}

export function mostrarAvisoResultados(texto, correcto = false) {
  const zona = document.getElementById("aviso-resultados");
  zona.textContent = texto;
  zona.dataset.correcto = String(correcto);
}
