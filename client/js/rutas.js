// Secciones de la web y enrutado por la parte # de la dirección (#/rankings).
// Módulo puro: no toca el DOM, así se puede probar sin navegador.

export const SECCIONES = [
  { id: "inicio", titulo: "Inicio", icono: "🏠" },
  { id: "carreras", titulo: "Carreras", icono: "🏁" },
  { id: "rankings", titulo: "Rankings", icono: "🏆" },
  { id: "prediccion", titulo: "Predicción", icono: "🔮" },
  { id: "proximas", titulo: "Próximas carreras", icono: "📅" },
  { id: "cuenta", titulo: "Mi perfil", icono: "👤", soloConSesion: true },
  { id: "acceso", titulo: "Iniciar sesión", icono: "🔑", soloSinSesion: true, enMenu: false },
  { id: "clubes", titulo: "Clubes", icono: "🏢", soloAdmin: true },
  { id: "admin", titulo: "Admin", icono: "🛠️", soloAdmin: true },
];

export const SECCION_POR_DEFECTO = "inicio";

export function hashDeSeccion(id) {
  return `#/${id}`;
}

// Sección que corresponde a una dirección. Si no existe, o la persona no puede verla, se muestra
// la de por defecto (sin cambiar la dirección: al iniciar sesión se reevalúa).
// `sesion` es true/false una vez consultada y undefined mientras no se sabe: así «Mi perfil»
// y «Iniciar sesión» no cambian de sitio antes de que responda el servidor.
// Sin sesión, «Mi perfil» lleva a «Iniciar sesión»; con sesión, «Iniciar sesión» lleva a Inicio.
export function seccionDeHash(hash, { esAdmin = false, sesion } = {}) {
  const id = String(hash ?? "").replace(/^#\/?/, "").split(/[/?#]/)[0];
  const seccion = SECCIONES.find((s) => s.id === id);
  if (!seccion || (seccion.soloAdmin && !esAdmin)) return SECCION_POR_DEFECTO;
  if (seccion.soloConSesion && sesion === false) return "acceso";
  if (seccion.soloSinSesion && sesion === true) return SECCION_POR_DEFECTO;
  return seccion.id;
}

// Token del enlace de recuperación (#/acceso/restablecer/<token>), o null si la dirección no lo trae.
export function tokenDeRecuperacion(hash) {
  const m = /^#\/acceso\/restablecer\/([0-9a-f]{64})\/?$/.exec(String(hash ?? ""));
  return m ? m[1] : null;
}

// Secciones del menú lateral. «Iniciar sesión» no está: se llega desde la zona de usuario.
export function seccionesVisibles({ esAdmin = false, sesion } = {}) {
  return SECCIONES.filter((s) => s.enMenu !== false && (!s.soloAdmin || esAdmin) && (!s.soloConSesion || sesion === true));
}

export function tituloDeSeccion(id) {
  return SECCIONES.find((s) => s.id === id)?.titulo ?? "";
}
