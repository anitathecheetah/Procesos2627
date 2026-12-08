// Barra lateral y paneles: muestra solo el panel de la sección elegida (DOM).
// La lógica de qué sección toca vive en rutas.js.
import { seccionDeHash, seccionesVisibles, hashDeSeccion, tituloDeSeccion, tokenDeRecuperacion } from "./rutas.js";
import { zonaUsuario } from "./zonaUsuario.js";

let esAdmin = false;
let sesion; // undefined hasta que el servidor responde; luego true o false

function pintarEnlaces() {
  const lista = document.getElementById("menu-secciones");
  lista.replaceChildren(
    ...seccionesVisibles({ esAdmin, sesion }).map((s) => {
      const elemento = document.createElement("li");
      const enlace = document.createElement("a");
      enlace.href = hashDeSeccion(s.id);
      enlace.dataset.seccion = s.id;
      const icono = document.createElement("span");
      icono.className = "menu-icono";
      icono.setAttribute("aria-hidden", "true");
      icono.textContent = s.icono;
      enlace.append(icono, document.createTextNode(s.titulo));
      elemento.append(enlace);
      return elemento;
    })
  );
}

function mostrarSeccion() {
  // Con la sesión iniciada, «Iniciar sesión» sobra: la dirección también pasa a Inicio.
  if (sesion && seccionDeHash(location.hash, { esAdmin }) === "acceso") history.replaceState(null, "", hashDeSeccion("inicio"));
  const activa = seccionDeHash(location.hash, { esAdmin, sesion });
  for (const panel of document.querySelectorAll(".panel[data-seccion]")) {
    panel.hidden = panel.dataset.seccion !== activa;
  }
  for (const enlace of document.querySelectorAll("#menu-secciones a")) {
    if (enlace.dataset.seccion === activa) enlace.setAttribute("aria-current", "page");
    else enlace.removeAttribute("aria-current");
  }
  if (activa === "cuenta" && /^#\/cuenta\/password/.test(location.hash)) {
    const formulario = document.getElementById("form-password");
    formulario.scrollIntoView({ block: "start" });
    formulario.querySelector("input")?.focus({ preventScroll: true });
  }
  document.getElementById("tarjeta-restablecer").hidden = !tokenDeRecuperacion(location.hash);
  document.title = activa === "inicio" ? "Procesos 26-27" : `${tituloDeSeccion(activa)} · Procesos 26-27`;
  cerrarMenu();
  cerrarMenuUsuario();
}

function cerrarMenuUsuario() {
  document.getElementById("lista-usuario").hidden = true;
  document.getElementById("boton-usuario").setAttribute("aria-expanded", "false");
}

// Pinta la zona de usuario del pie de la barra lateral según la sesión (ver zonaUsuario.js).
function pintarZonaUsuario(usuario) {
  const zona = zonaUsuario(usuario);
  document.getElementById("usuario-comprobando").hidden = zona.tipo !== "comprobando";
  const acceso = document.getElementById("enlace-acceso");
  acceso.hidden = zona.tipo !== "invitado";
  if (zona.tipo === "invitado") {
    acceso.textContent = zona.texto;
    acceso.href = zona.enlace;
  }
  document.getElementById("usuario-menu").hidden = zona.tipo !== "sesion";
  if (zona.tipo === "sesion") {
    document.getElementById("nombre-usuario").textContent = zona.texto;
    document.getElementById("avatar-usuario").textContent = zona.inicial;
  } else {
    cerrarMenuUsuario();
  }
}

function cerrarMenu() {
  document.getElementById("barra-lateral").classList.remove("abierta");
  document.getElementById("boton-menu").setAttribute("aria-expanded", "false");
}

export function iniciarNavegacion() {
  pintarEnlaces();
  pintarZonaUsuario(undefined);
  mostrarSeccion();
  window.addEventListener("hashchange", () => {
    window.scrollTo(0, 0);
    mostrarSeccion();
  });
  document.getElementById("boton-usuario").addEventListener("click", () => {
    const lista = document.getElementById("lista-usuario");
    lista.hidden = !lista.hidden;
    document.getElementById("boton-usuario").setAttribute("aria-expanded", String(!lista.hidden));
  });
  // Cualquier opción del menú de usuario (enlace o «Cerrar sesión») lo cierra; también un clic fuera.
  document.getElementById("lista-usuario").addEventListener("click", cerrarMenuUsuario);
  document.addEventListener("click", (evento) => {
    if (!document.getElementById("usuario-menu").contains(evento.target)) cerrarMenuUsuario();
  });
  document.getElementById("boton-menu").addEventListener("click", () => {
    const abierta = document.getElementById("barra-lateral").classList.toggle("abierta");
    document.getElementById("boton-menu").setAttribute("aria-expanded", String(abierta));
  });
  document.addEventListener("keydown", (evento) => {
    if (evento.key === "Escape") {
      cerrarMenu();
      cerrarMenuUsuario();
    }
  });
}

// Al iniciar o cerrar sesión cambia qué secciones se ven (Admin solo para administradores).
export function alCambiarSesionNavegacion(usuario) {
  esAdmin = usuario?.rol === "admin";
  sesion = Boolean(usuario);
  pintarZonaUsuario(usuario ?? null);
  pintarEnlaces();
  mostrarSeccion();
}

// Vuelve a Inicio (al cerrar sesión o eliminar la cuenta).
export function irAInicio() {
  location.hash = hashDeSeccion("inicio");
}
