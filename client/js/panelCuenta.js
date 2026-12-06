// «Mi perfil»: ficha de atleta propia y mis inscripciones a las próximas carreras (PBI-50).
import { listarConvocatorias, apuntarse, desapuntarse, perfilPropio, buscarAtletas } from "./api.js";
import { el, estadoVacio, formatearFecha } from "./dom.js";
import { textoDias } from "./cuentaAtras.js";
import { nombreCompleto, atletaCoincidente, inscripcionesDeCuenta, hashDeFicha } from "./datosCuenta.js";

let usuarioActual = null;

const aviso = (texto, correcto = false) => {
  const zona = document.getElementById("aviso-cuenta");
  zona.textContent = texto;
  zona.dataset.correcto = String(correcto);
};

function fila(carrera, boton) {
  const li = el("li", undefined, { className: "inscripcion-cuenta" });
  li.append(
    el("strong", carrera.nombre),
    el("span", `${textoDias(carrera.diasRestantes)} · ${formatearFecha(carrera.fecha)}${carrera.lugar ? ` · ${carrera.lugar}` : ""}`),
    boton,
  );
  return li;
}

function accion(texto, clase, funcion, carrera) {
  const b = el("button", texto, { type: "button", className: clase });
  b.addEventListener("click", async () => {
    b.disabled = true;
    try {
      aviso("");
      await funcion(carrera.id);
      document.dispatchEvent(new CustomEvent("inscripciones-cambiadas")); // el panel Próximas carreras se actualiza
      await cargarInscripciones();
    } catch (error) {
      b.disabled = false;
      aviso(error.message || "No se pudo completar la operación.");
    }
  });
  return b;
}

async function cargarInscripciones() {
  const { apuntadas, disponibles } = inscripcionesDeCuenta(await listarConvocatorias());
  document.getElementById("cuenta-apuntadas").replaceChildren(...(apuntadas.length
    ? apuntadas.map((c) => fila(c, accion("Ya no voy", "secundario", desapuntarse, c)))
    : [estadoVacio({ mensaje: "No estás apuntado a ninguna carrera todavía.", accion: { texto: "Ver próximas carreras", seccion: "proximas" } }, "li")]));
  document.getElementById("cuenta-disponibles").replaceChildren(...disponibles.map((c) => fila(c, accion("Me apunto", "", apuntarse, c))));
  document.getElementById("cuenta-disponibles-titulo").hidden = !disponibles.length;
}

// Si hay un único atleta que se llama como la persona, enlaza a su ficha (resultados y evolución de Elo).
async function cargarFicha() {
  const zona = document.getElementById("cuenta-ficha");
  zona.replaceChildren();
  const nombre = nombreCompleto(await perfilPropio(), usuarioActual);
  if (nombre.split(/\s+/).length < 2) return;
  const atleta = atletaCoincidente(nombre, await buscarAtletas(nombre));
  if (atleta) zona.append("Tu ficha de atleta: ", el("a", `${atleta.nombre} · resultados y evolución de Elo`, { href: hashDeFicha(atleta.id) }));
}

export async function cargarPanelCuenta(usuario) {
  usuarioActual = usuario;
  if (!usuario) {
    document.getElementById("cuenta-ficha").replaceChildren();
    document.getElementById("cuenta-apuntadas").replaceChildren();
    document.getElementById("cuenta-disponibles").replaceChildren();
    return;
  }
  const resultados = await Promise.allSettled([cargarInscripciones(), cargarFicha()]);
  const fallo = resultados.find((r) => r.status === "rejected");
  if (fallo) aviso(fallo.reason?.message || "No se pudo cargar toda la información de tu cuenta.");
}

document.addEventListener("convocatorias-cambiadas", () => {
  if (usuarioActual) cargarInscripciones().catch(() => {});
});
