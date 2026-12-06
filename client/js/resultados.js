// Conecta la vista de resultados (vistaResultados.js) con el cliente de API (api.js).
import { aniosDisponibles, filtrarCarreras, filtrosDeHash, hashDeCarreras } from "./filtroCarreras.js";
import { atletaDeHash } from "./resumenInicio.js";
import { fichaDeHash } from "./datosCuenta.js";
import { listarPruebas, detallePrueba, buscarAtletas, fichaAtleta, prediccion } from "./api.js";
import {
  mostrarPruebas, mostrarAtletas, mostrarDetallePrueba, mostrarFichaAtleta, volverALaLista, mostrarAvisoResultados,
} from "./vistaResultados.js";

// Ejecuta una consulta y, si falla, lo dice en pantalla.
async function intentar(accion) {
  try {
    mostrarAvisoResultados("");
    await accion();
  } catch (error) {
    mostrarAvisoResultados(error.message || "No se pudo cargar la información.");
  }
}

const abrirPrueba = (p) => intentar(async () => {
  mostrarDetallePrueba(await detallePrueba(p.id), {
    alElegirAtleta: abrirAtleta,
    alVolver: volverALaLista,
    alPredecir: (prueba) => prediccion(prueba.deporte, { base: prueba.id, retrospectiva: true }),
  });
});
const abrirAtleta = (a) => intentar(async () => {
  mostrarFichaAtleta(await fichaAtleta(a.id), { alElegirPrueba: abrirPrueba, alVolver: volverALaLista });
});

// Todas las carreras se piden una vez; los filtros (deporte y año) se aplican aquí y quedan en la dirección.
let todas = [];
const selectorDeporte = document.getElementById("filtro-deporte");
const selectorAnio = document.getElementById("filtro-anio");

function pintarAnios(elegido) {
  const anios = aniosDisponibles(todas);
  if (elegido && !anios.includes(elegido)) anios.push(elegido);
  selectorAnio.replaceChildren(new Option("Todos", ""), ...anios.map((a) => new Option(a, a)));
  selectorAnio.value = elegido;
}

function aplicarFiltros(filtros) {
  selectorDeporte.value = filtros.deporte;
  if (selectorAnio.value !== filtros.anio) pintarAnios(filtros.anio);
  mostrarPruebas(filtrarCarreras(todas, filtros), abrirPrueba, { filtradas: Boolean(filtros.deporte || filtros.anio) });
}

const filtrosElegidos = () => ({ deporte: selectorDeporte.value, anio: selectorAnio.value });

function alCambiarFiltro() {
  const filtros = filtrosElegidos();
  history.replaceState(null, "", hashDeCarreras(filtros)); // sin añadir pasos al historial
  aplicarFiltros(filtros);
}

// Solo si se está en Carreras: otras secciones no deben tocar sus filtros.
window.addEventListener("hashchange", () => {
  if (/^#\/carreras(?:[?#]|$)/.test(location.hash)) aplicarFiltros(filtrosDeHash(location.hash));
});

const cargarPruebas = () => intentar(async () => {
  todas = await listarPruebas();
  pintarAnios(filtrosDeHash(location.hash).anio);
  aplicarFiltros(/^#\/carreras/.test(location.hash) ? filtrosDeHash(location.hash) : { deporte: "", anio: "" });
});

selectorDeporte.addEventListener("change", alCambiarFiltro);
selectorAnio.addEventListener("change", alCambiarFiltro);

document.getElementById("form-buscar").addEventListener("submit", (evento) => {
  evento.preventDefault();
  const q = new FormData(evento.target).get("q").trim();
  intentar(async () => {
    if (q.length < 2) {
      mostrarAtletas(null);
      return mostrarAvisoResultados("Escribe al menos 2 letras para buscar.");
    }
    mostrarAtletas(await buscarAtletas(q), abrirAtleta);
  });
});

// «Busca un atleta» de Inicio llega con #/carreras?atleta=...: rellena el buscador y lo lanza.
// «Mi perfil» enlaza a la ficha propia con #/carreras?ficha=<id>.
function buscarDesdeLaDireccion() {
  const ficha = fichaDeHash(location.hash);
  if (ficha) return abrirAtleta({ id: ficha });
  const q = atletaDeHash(location.hash);
  if (!q) return;
  const formulario = document.getElementById("form-buscar");
  formulario.elements.q.value = q;
  formulario.requestSubmit();
}
window.addEventListener("hashchange", buscarDesdeLaDireccion);

await cargarPruebas();
buscarDesdeLaDireccion();
