// Punto de entrada del frontend: conecta la interfaz (ui.js) con el cliente de API (api.js).
import { salud, registrar, iniciarSesion, pedirRecuperacion, restablecerPassword, sesionActual, cerrarSesion, listarUsuarios, eliminarUsuario, cambiarPassword } from "./api.js";
import {
  mostrarEstado, mostrarMensaje, alEnviar, mostrarSesion, alPulsarSalir,
  alPulsarEliminarCuenta, confirmar, mostrarAdministracion, mostrarAvisoAdmin,
} from "./ui.js";
import "./saltarAlContenido.js";
import "./resultados.js";
import "./buscadorAtletas.js";
import "./prediccion.js";
import { cargarPerfil } from "./perfil.js";
import { cargarDirectores } from "./directores.js";
import { cargarPestanaClubes } from "./pestanaClubes.js";
import { cargarClubesPropuestos } from "./clubesPropuestos.js";
import "./ranking.js";
import { alCambiarSesion } from "./convocatorias.js";
import { alCambiarSesionInicio } from "./inicio.js";
import { alCambiarSesionAdmin } from "./admin.js";
import { cargarPanelCuenta } from "./panelCuenta.js";
import { hashDeSeccion, tokenDeRecuperacion } from "./rutas.js";
import { iniciarTema } from "./aplicarTema.js";
import { iniciarNavegacion, alCambiarSesionNavegacion, irAInicio } from "./navegacion.js";

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Traduce un error del servidor a un texto claro para la persona.
function textoDeError(error) {
  if (error.codigo === "EMAIL_DUPLICADO") return "Ya existe una cuenta con ese email.";
  if (error.codigo === "CREDENCIALES_INVALIDAS") return "Email o contraseña incorrectos.";
  if (error.codigo === "CUENTA_PENDIENTE") return "Tu cuenta está pendiente: confirma tu email antes de entrar.";
  return error.message || "No se pudo completar la operación.";
}

let usuarioActual = null;

// La navegación arranca antes de consultar la sesión, para que la página no quede en blanco mientras responde el servidor.
iniciarTema();
iniciarNavegacion();

// Muestra la sesión y, si la persona es administradora, el panel de usuarios.
async function mostrarSesionCompleta(usuario) {
  usuarioActual = usuario;
  mostrarSesion(usuario);
  alCambiarSesionNavegacion(usuario);
  await alCambiarSesion(usuario);
  await alCambiarSesionInicio(usuario);
  await alCambiarSesionAdmin(usuario);
  await cargarPerfil(usuario);
  await cargarPanelCuenta(usuario);
  await cargarDirectores(usuario);
  await cargarPestanaClubes(usuario);
  await cargarClubesPropuestos(usuario);
  if (usuario?.rol === "admin") await cargarAdministracion();
  else mostrarAdministracion(null);
}

async function cargarAdministracion() {
  try {
    mostrarAdministracion(await listarUsuarios(), borrarDesdeAdmin);
    mostrarAvisoAdmin("", true);
  } catch (error) {
    mostrarAdministracion([], borrarDesdeAdmin);
    mostrarAvisoAdmin(textoDeError(error), false);
  }
}

async function borrarDesdeAdmin(usuario) {
  if (!confirmar(`¿Eliminar a ${usuario.email}?`)) return;
  try {
    await eliminarUsuario(usuario.id);
    await cargarAdministracion();
  } catch (error) {
    mostrarAvisoAdmin(textoDeError(error), false);
  }
}

alPulsarEliminarCuenta(async () => {
  if (!confirmar("¿Seguro que quieres eliminar tu cuenta? No podrás volver a entrar.")) return;
  try {
    await eliminarUsuario(usuarioActual.id);
    await mostrarSesionCompleta(null);
    irAInicio();
    mostrarMensaje("Tu cuenta ha sido eliminada.", true);
  } catch (error) {
    mostrarMensaje(textoDeError(error), false);
  }
});

alEnviar(document.getElementById("form-registro"), async (datos, formulario) => {
  if (!datos.nombre.trim()) return mostrarMensaje("Escribe tu nombre.", false, formulario);
  if (!EMAIL_VALIDO.test(datos.email)) return mostrarMensaje("El email no es válido.", false, formulario);
  if ([...datos.password].length < 10 || !/[0-9]/.test(datos.password) || !/\p{Lu}/u.test(datos.password)) {
    return mostrarMensaje("La contraseña debe tener al menos 10 caracteres, un número y una mayúscula.", false, formulario);
  }
  try {
    await registrar(datos);
    formulario.reset();
    mostrarMensaje("Cuenta creada. Confirma tu email con el enlace que te hemos enviado.", true, formulario);
  } catch (error) {
    mostrarMensaje(textoDeError(error), false, formulario);
  }
});

alEnviar(document.getElementById("form-login"), async (datos, formulario) => {
  if (!datos.email || !datos.password) return mostrarMensaje("Escribe tu email y tu contraseña.", false, formulario);
  try {
    const usuario = await iniciarSesion(datos);
    formulario.reset();
    mostrarMensaje("", true, formulario);
    mostrarMensaje("", true); // limpia avisos antiguos (p. ej. "Email confirmado")
    await mostrarSesionCompleta(usuario);
  } catch (error) {
    mostrarMensaje(textoDeError(error), false, formulario);
  }
});

alEnviar(document.getElementById("form-recuperar"), async (datos, formulario) => {
  if (!EMAIL_VALIDO.test(datos.email)) return mostrarMensaje("El email no es válido.", false, formulario);
  try {
    await pedirRecuperacion(datos);
    formulario.reset();
    mostrarMensaje("Si hay una cuenta activa con ese email, te hemos enviado un enlace.", true, formulario);
  } catch (error) {
    mostrarMensaje(textoDeError(error), false, formulario);
  }
});

alEnviar(document.getElementById("form-restablecer"), async (datos, formulario) => {
  const token = tokenDeRecuperacion(location.hash);
  if (!token) return mostrarMensaje("El enlace no es válido. Pide otro.", false, formulario);
  if (!datos.nueva) return mostrarMensaje("Escribe la contraseña nueva.", false, formulario);
  if (datos.nueva !== datos.repetida) return mostrarMensaje("Las contraseñas nuevas no coinciden.", false, formulario);
  try {
    await restablecerPassword({ token, nueva: datos.nueva });
    formulario.reset();
    location.hash = hashDeSeccion("acceso");
    mostrarMensaje("Contraseña cambiada. Ya puedes iniciar sesión.", true);
  } catch (error) {
    mostrarMensaje(textoDeError(error), false, formulario);
  }
});

alEnviar(document.getElementById("form-password"), async (datos, formulario) => {
  if (!datos.actual || !datos.nueva) return mostrarMensaje("Escribe la contraseña actual y la nueva.", false, formulario);
  if (datos.nueva !== datos.repetida) return mostrarMensaje("Las contraseñas nuevas no coinciden.", false, formulario);
  try {
    await cambiarPassword({ actual: datos.actual, nueva: datos.nueva });
    formulario.reset();
    mostrarMensaje("Contraseña cambiada.", true, formulario);
  } catch (error) {
    mostrarMensaje(textoDeError(error), false, formulario);
  }
});

alPulsarSalir(async () => {
  try {
    await cerrarSesion();
    await mostrarSesionCompleta(null);
    irAInicio();
    mostrarMensaje("Has cerrado la sesión.", true);
  } catch (error) {
    mostrarMensaje(textoDeError(error), false);
  }
});

// Al cargar la página se comprueba si ya hay una sesión (la cookie persiste al recargar).
try {
  await mostrarSesionCompleta(await sesionActual());
} catch {
  await mostrarSesionCompleta(null);
}

if (new URLSearchParams(location.search).has("confirmado")) {
  mostrarMensaje("Email confirmado. Ya puedes iniciar sesión.", true);
}

try {
  const respuesta = await salud();
  mostrarEstado(`Servidor: ${respuesta.estado}`);
} catch (error) {
  mostrarEstado(`No se pudo contactar con el servidor: ${error.message}`, false);
}
