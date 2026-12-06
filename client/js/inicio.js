// Conecta el panel Inicio (vistaInicio.js) con el cliente de API (api.js). Cada tarjeta carga por separado:
// si una consulta falla, solo esa tarjeta avisa.
import { listarConvocatorias, listarPruebas, ranking } from "./api.js";
import { proximaParaInicio, topDelRanking, ultimasPruebas, hashDeBusqueda } from "./resumenInicio.js";
import { pintarProxima, pintarTop, pintarUltimas, pintarError } from "./vistaInicio.js";

let haySesion = false;

async function cargar() {
  const [convocatorias, pruebas, triatlon, duatlon] = await Promise.allSettled([
    listarConvocatorias(), listarPruebas(), ranking("triatlon", "", 1), ranking("duatlon", "", 1),
  ]);
  if (convocatorias.status === "fulfilled") pintarProxima(proximaParaInicio(convocatorias.value, haySesion));
  else pintarError("inicio-proxima", "No se pudo cargar la próxima carrera.");
  if (pruebas.status === "fulfilled") pintarUltimas(ultimasPruebas(pruebas.value), () => { location.hash = "#/carreras"; });
  else pintarError("inicio-ultimas", "No se pudieron cargar las últimas carreras.");
  for (const [id, deporte, r] of [["inicio-top-triatlon", "triatlon", triatlon], ["inicio-top-duatlon", "duatlon", duatlon]]) {
    if (r.status === "fulfilled") pintarTop(id, deporte, topDelRanking(r.value.filas));
    else pintarError(id, "No se pudo cargar el ranking.");
  }
}

document.getElementById("form-inicio-buscar").addEventListener("submit", (evento) => {
  evento.preventDefault();
  const q = new FormData(evento.currentTarget).get("q").trim();
  if (q.length < 2) return void (document.getElementById("inicio-aviso").textContent = "Escribe al menos 2 letras para buscar.");
  document.getElementById("inicio-aviso").textContent = "";
  location.hash = hashDeBusqueda(q);
});

// main.js avisa cada vez que cambia la sesión (entrar, salir, recargar la página).
export async function alCambiarSesionInicio(usuario) {
  haySesion = Boolean(usuario);
  await cargar();
}
