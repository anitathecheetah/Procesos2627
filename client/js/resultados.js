// Conecta la vista de resultados (vistaResultados.js) con el cliente de API (api.js).
import { aniosDisponibles, comunidadesDisponibles, filtrarCarreras, filtrosDeHash, hashDeCarreras } from "./filtroCarreras.js";
import { fichaDeHash } from "./datosCuenta.js";
import { listarPruebas, detallePrueba, fichaAtleta, prediccion } from "./api.js";
import {
  mostrarPruebas, mostrarDetallePrueba, mostrarFichaAtleta, volverALaLista, mostrarAvisoResultados,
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
const selectorComunidad = document.getElementById("filtro-comunidad");
const selectorTexto = document.getElementById("filtro-texto");

function pintarAnios(elegido) {
  const anios = aniosDisponibles(todas);
  if (elegido && !anios.includes(elegido)) anios.push(elegido);
  selectorAnio.replaceChildren(new Option("Todos", ""), ...anios.map((a) => new Option(a, a)));
  selectorAnio.value = elegido;
}

function pintarComunidades(elegida) {
  const comunidades = comunidadesDisponibles(todas);
  if (elegida && !comunidades.includes(elegida)) comunidades.push(elegida); // la dirección puede traer una que ya no está
  selectorComunidad.replaceChildren(new Option("Todas", ""), ...comunidades.map((c) => new Option(c, c)));
  selectorComunidad.value = elegida;
}

function aplicarFiltros(filtros) {
  selectorDeporte.value = filtros.deporte;
  if (selectorComunidad.value !== filtros.comunidad) pintarComunidades(filtros.comunidad);
  selectorTexto.value = filtros.texto;
  if (selectorAnio.value !== filtros.anio) pintarAnios(filtros.anio);
  mostrarPruebas(filtrarCarreras(todas, filtros), abrirPrueba, { filtradas: Boolean(filtros.deporte || filtros.anio || filtros.comunidad || filtros.texto), alQuitarFiltros: quitarFiltros });
}

const filtrosElegidos = () => ({ deporte: selectorDeporte.value, anio: selectorAnio.value, comunidad: selectorComunidad.value, texto: selectorTexto.value });

function quitarFiltros() {
  history.replaceState(null, "", hashDeCarreras({ deporte: "", anio: "", comunidad: "", texto: "" }));
  aplicarFiltros({ deporte: "", anio: "", comunidad: "", texto: "" });
}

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
  pintarComunidades(filtrosDeHash(location.hash).comunidad);
  aplicarFiltros(/^#\/carreras/.test(location.hash) ? filtrosDeHash(location.hash) : { deporte: "", anio: "", comunidad: "", texto: "" });
});

selectorDeporte.addEventListener("change", alCambiarFiltro);
selectorAnio.addEventListener("change", alCambiarFiltro);
selectorComunidad.addEventListener("change", alCambiarFiltro);
selectorTexto.addEventListener("input", alCambiarFiltro);

// «Mi perfil» enlaza a la ficha propia con #/carreras?ficha=<id>.
function abrirFichaDesdeLaDireccion() {
  const ficha = fichaDeHash(location.hash);
  if (ficha) return abrirAtleta({ id: ficha });
}
window.addEventListener("hashchange", abrirFichaDesdeLaDireccion);

await cargarPruebas();
abrirFichaDesdeLaDireccion();
