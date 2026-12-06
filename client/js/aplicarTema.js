// Interruptor de tema: aplica el tema al documento y recuerda la elección en este navegador.
import { CLAVE_TEMA, temaInicial, temaContrario, textoInterruptor } from "./tema.js";

function leerGuardado() {
  try { return localStorage.getItem(CLAVE_TEMA); } catch { return null; } // el almacenamiento puede estar bloqueado
}

function guardar(tema) {
  try { localStorage.setItem(CLAVE_TEMA, tema); } catch { /* sin almacenamiento: la elección vale solo para esta visita */ }
}

export function iniciarTema() {
  const boton = document.getElementById("boton-tema");
  let tema = temaInicial(leerGuardado(), window.matchMedia("(prefers-color-scheme: light)").matches);
  const aplicar = () => {
    document.documentElement.dataset.tema = tema;
    boton.textContent = textoInterruptor(tema);
    boton.setAttribute("aria-label", `Cambiar a tema ${temaContrario(tema)}`);
  };
  boton.addEventListener("click", () => {
    tema = temaContrario(tema);
    guardar(tema);
    aplicar();
  });
  aplicar();
}
