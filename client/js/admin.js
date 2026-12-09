// Panel Admin (PBI-51): subpestañas con las herramientas de gestión. Conecta los formularios con el cliente de API.
// Solo se ve con rol de administrador (rutas.js) y el servidor lo exige en cada operación.
import { listarPruebas, importarClasificacion, cargarSanciones, recalcularRanking, importarLiga } from "./api.js";
import { indiceTrasTecla } from "./navegacionPestanas.js";
import { problemaImportacion, consultaImportacion, resumenImportacion, resumenSanciones, resumenRecalculo, resumenLiga } from "./datosAdmin.js";
import { el, formatearFecha } from "./dom.js";

const pestanas = [...document.querySelectorAll("#admin-pestanas [role=tab]")];
const paneles = pestanas.map((p) => document.getElementById(p.getAttribute("aria-controls")));

function elegir(indice) {
  pestanas.forEach((p, i) => {
    p.setAttribute("aria-selected", String(i === indice));
    p.tabIndex = i === indice ? 0 : -1;
    paneles[i].hidden = i !== indice;
  });
}
pestanas.forEach((pestana, i) => {
  pestana.addEventListener("click", () => elegir(i));
  pestana.addEventListener("keydown", (evento) => {
    const destino = indiceTrasTecla(i, pestanas.length, evento.key);
    if (destino === null) return;
    evento.preventDefault();
    elegir(destino);
    pestanas[destino].focus();
  });
});
elegir(0);

function aviso(id, texto, correcto = false) {
  const zona = document.getElementById(id);
  zona.textContent = texto;
  zona.dataset.correcto = String(correcto);
}

// Ejecuta una operación con el botón de envío bloqueado y deja el resultado en el aviso.
async function enviar(evento, idAviso, operacion) {
  evento.preventDefault();
  const boton = evento.submitter;
  boton.disabled = true;
  aviso(idAviso, "");
  try {
    aviso(idAviso, await operacion(), true);
  } catch (error) {
    aviso(idAviso, error.message || "No se pudo completar la operación.");
  } finally {
    boton.disabled = false;
  }
}

document.getElementById("form-importar").addEventListener("submit", (evento) => {
  const formulario = evento.currentTarget;
  enviar(evento, "aviso-importar", async () => {
    const datos = Object.fromEntries(new FormData(formulario));
    const archivo = formulario.elements.archivo.files[0];
    const problema = problemaImportacion(datos, archivo);
    if (problema) throw new Error(problema);
    const resultado = await importarClasificacion(consultaImportacion({ ...datos, soloMayores: !formulario.elements.permitirMenores.checked }), await archivo.arrayBuffer());
    formulario.reset();
    await cargarPruebasParaSanciones();
    const revisar = document.getElementById("detalle-importar");
    revisar.replaceChildren(...(resultado.revisar.length ? [
      el("h4", "Resultados para revisar"),
      (() => {
        const ul = el("ul", undefined, { className: "lista" });
        resultado.revisar.forEach((r) => ul.append(el("li", `${r.atleta} (dorsal ${r.dorsal ?? "—"}): ${r.motivos.join("; ")}`)));
        return ul;
      })(),
    ] : []));
    return resumenImportacion(resultado);
  });
});

document.getElementById("form-sanciones").addEventListener("submit", (evento) => {
  const formulario = evento.currentTarget;
  enviar(evento, "aviso-sanciones", async () => {
    const archivo = formulario.elements.archivo.files[0];
    if (!formulario.elements.prueba.value) throw new Error("Elige primero la prueba.");
    if (!archivo) throw new Error("Elige primero el archivo CSV del acta.");
    const resultado = await cargarSanciones(formulario.elements.prueba.value, await archivo.text());
    formulario.elements.archivo.value = "";
    return resumenSanciones(resultado);
  });
});

document.getElementById("form-recalcular").addEventListener("submit", (evento) => {
  const formulario = evento.currentTarget;
  enviar(evento, "aviso-recalcular", async () => resumenRecalculo(await recalcularRanking(formulario.elements.deporte.value)));
});

document.getElementById("form-liga").addEventListener("submit", (evento) => {
  const f = evento.currentTarget.elements;
  enviar(evento, "aviso-liga", async () => resumenLiga(await importarLiga(f.deporte.value, { temporada: f.temporada.value.trim(), categoria: f.categoria.value, nombre: f.nombre.value, texto: f.texto.value })));
});

async function cargarPruebasParaSanciones() {
  const selector = document.getElementById("sanciones-prueba");
  const pruebas = [...await listarPruebas("")].sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
  selector.replaceChildren(
    el("option", pruebas.length ? "Elige una prueba" : "No hay pruebas importadas", { value: "" }),
    ...pruebas.map((p) => el("option", `${p.nombre} (${formatearFecha(p.fecha)})`, { value: p.id })),
  );
}

// main.js avisa cada vez que cambia la sesión.
export async function alCambiarSesionAdmin(usuario) {
  if (usuario?.rol !== "admin") return;
  try {
    await cargarPruebasParaSanciones();
  } catch (error) {
    aviso("aviso-sanciones", error.message || "No se pudieron cargar las pruebas.");
  }
}
