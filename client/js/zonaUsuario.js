// Zona de usuario al pie de la barra lateral. Módulo puro: decide qué mostrar según la sesión
// y el DOM (navegacion.js) solo lo pinta, así se puede probar sin navegador.
import { hashDeSeccion } from "./rutas.js";

// sesion: undefined mientras se consulta, null sin sesión, o el usuario { nombre, email, rol }.
export function zonaUsuario(sesion) {
  if (sesion === undefined) return { tipo: "comprobando", texto: "Comprobando sesión…" };
  if (!sesion) return { tipo: "invitado", texto: "Iniciar sesión / Registrarse", enlace: hashDeSeccion("acceso") };
  const nombre = String(sesion.nombre ?? "").trim() || sesion.email;
  return {
    tipo: "sesion",
    texto: nombre,
    inicial: [...nombre][0].toLocaleUpperCase("es"),
    opciones: [
      { id: "perfil", texto: "Mi perfil", enlace: hashDeSeccion("cuenta") },
      { id: "password", texto: "Cambiar contraseña", enlace: `${hashDeSeccion("cuenta")}/password` },
      { id: "salir", texto: "Cerrar sesión" },
    ],
  };
}
