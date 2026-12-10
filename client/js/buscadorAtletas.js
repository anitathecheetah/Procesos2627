// Buscador de atletas del panel Rankings. También se lanza desde Inicio con #/rankings?atleta=...
// Cada resultado enlaza a la ficha del atleta (resultados y evolución de Elo).
import { buscarAtletas } from "./api.js";
import { atletaDeHash } from "./resumenInicio.js";
import { hashDeFicha } from "./datosCuenta.js";
import { el, estadoVacio } from "./dom.js";
import { VACIOS } from "./vacios.js";

const formulario = document.getElementById("form-buscar-atleta");
const lista = document.getElementById("lista-atletas");
const aviso = (texto) => { document.getElementById("aviso-buscar-atleta").textContent = texto; };

async function buscar(q) {
  lista.replaceChildren();
  if (q.length < 2) return aviso("Escribe al menos 2 letras para buscar.");
  aviso("");
  try {
    const atletas = await buscarAtletas(q);
    lista.replaceChildren(...(atletas.length
      ? atletas.map((a) => {
        const li = el("li");
        li.append(el("a", a.nombre, { href: hashDeFicha(a.id) }), el("span", ` · ${a.anioNacimiento}`, { className: "suave" }));
        return li;
      })
      : [estadoVacio(VACIOS.atletas, "li")]));
  } catch (error) {
    aviso(error.message || "No se pudo buscar.");
  }
}

formulario.addEventListener("submit", (evento) => {
  evento.preventDefault();
  buscar(new FormData(formulario).get("q").trim());
});

function buscarDesdeLaDireccion() {
  const q = atletaDeHash(location.hash);
  if (!q || !/^#\/rankings(?:[?#]|$)/.test(location.hash)) return;
  formulario.elements.q.value = q;
  buscar(q);
}
window.addEventListener("hashchange", buscarDesdeLaDireccion);
buscarDesdeLaDireccion();
