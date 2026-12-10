// Capa lógica: reglas de gestión de usuarios. No conoce Express ni la base de datos.
import { randomUUID, randomBytes } from "node:crypto";
import { ErrorLogica } from "./errores.js";
import { ROL_ADMIN, ROL_USUARIO } from "./roles.js";
import { loggerSilencioso } from "../logger.js";
import { validarPassword } from "./politicaPassword.js";

// El enlace de recuperación caduca a la hora: un correo antiguo no debe servir para entrar.
export const VIGENCIA_RECUPERACION_MS = 60 * 60 * 1000;

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Quita del usuario lo que nunca debe salir hacia fuera.
function publico({ id, nombre, email, rol, estado }) {
  return { id, nombre, email, rol, estado };
}

// Textos de la política (politicaPassword.js), la misma en el alta y en el cambio de contraseña.
const MENSAJE_POLITICA = {
  LONGITUD: "mínimo 10 caracteres",
  DIGITO: "al menos un número",
  MAYUSCULA: "al menos una mayúscula",
};

// Lanza DATOS_INVALIDOS si la contraseña no cumple la política; `prefijo` abre el mensaje.
function exigirPoliticaPassword(password, prefijo) {
  const { errores } = validarPassword(password);
  if (errores.length) {
    const faltas = errores.map((e) => MENSAJE_POLITICA[e]).join(", ");
    throw new ErrorLogica("DATOS_INVALIDOS", `${prefijo}: ${faltas}`);
  }
}

// cifrador: { cifrar(texto) -> hash, comparar(texto, hash) -> boolean } (bcrypt en producción).
// notificar(usuario, token): avisa al usuario para que confirme su email.
// emailAdmin: el email que debe tener rol de administrador (variable ADMIN_EMAIL).
export function crearServicioUsuarios(repositorio, { cifrador, notificar = () => {}, notificarRecuperacion = () => {}, emailAdmin, ahora = Date.now, log = loggerSilencioso } = {}) {
  const emailAdminNormalizado = emailAdmin?.trim().toLowerCase() || null;

  return {
    // Arranque: si ya existe el usuario con ADMIN_EMAIL lo hace administrador. Es idempotente:
    // ejecutarlo varias veces deja el mismo resultado. Si aún no existe, será administrador
    // cuando se registre y confirme su email (así no hay cuentas con contraseña por defecto).
    async asegurarAdministrador() {
      if (!emailAdminNormalizado) return false;
      const usuario = await repositorio.buscarPorEmail(emailAdminNormalizado);
      if (!usuario || usuario.estado === "eliminado") return false;
      if (usuario.rol !== ROL_ADMIN) {
        await repositorio.actualizar({ ...usuario, rol: ROL_ADMIN });
        log.info("Usuario promocionado a administrador", { id: usuario.id });
      }
      return true;
    },

    // Alta local: el usuario queda pendiente de confirmar el email.
    async alta({ nombre, email, password } = {}) {
      if (typeof nombre !== "string" || nombre.trim() === "") {
        throw new ErrorLogica("DATOS_INVALIDOS", "El nombre es obligatorio");
      }
      if (typeof email !== "string" || !EMAIL_VALIDO.test(email.trim())) {
        throw new ErrorLogica("DATOS_INVALIDOS", "El email no es válido");
      }
      if (typeof password !== "string") {
        throw new ErrorLogica("DATOS_INVALIDOS", "La contraseña es obligatoria");
      }
      exigirPoliticaPassword(password, "La contraseña no cumple la política");
      const emailNormalizado = email.trim().toLowerCase();
      if (await repositorio.buscarPorEmail(emailNormalizado)) {
        throw new ErrorLogica("EMAIL_DUPLICADO", "Ya existe un usuario con ese email");
      }
      const tokenConfirmacion = randomUUID();
      const usuario = await repositorio.crear({
        id: randomUUID(),
        nombre: nombre.trim(),
        email: emailNormalizado,
        rol: emailNormalizado === emailAdminNormalizado ? ROL_ADMIN : ROL_USUARIO,
        estado: "pendiente",
        hash: await cifrador.cifrar(password), // nunca se guarda la contraseña en claro
        tokenConfirmacion,
      });
      await notificar(publico(usuario), tokenConfirmacion);
      log.info("Usuario registrado", { id: usuario.id, email: usuario.email, rol: usuario.rol });
      return publico(usuario);
    },

    // Confirma el email con el token recibido: la cuenta pasa de pendiente a activa.
    async confirmar(token) {
      const usuario = token ? await repositorio.buscarPorToken(token) : null;
      if (!usuario || usuario.estado === "eliminado") {
        throw new ErrorLogica("NO_ENCONTRADO", "El enlace de confirmación no es válido");
      }
      const { tokenConfirmacion: _usado, ...resto } = usuario;
      await repositorio.actualizar({ ...resto, estado: "activo" });
      log.info("Email confirmado", { id: usuario.id });
    },

    // Inicio de sesión local. Devuelve el usuario si las credenciales son correctas y la cuenta está activa.
    async iniciarSesion({ email, password } = {}) {
      const usuario =
        typeof email === "string" && typeof password === "string"
          ? await repositorio.buscarPorEmail(email.trim().toLowerCase())
          : null;
      const correcta = usuario?.hash ? await cifrador.comparar(password, usuario.hash) : false;
      if (!usuario || usuario.estado === "eliminado" || !correcta) {
        log.warn("Inicio de sesión fallido", { email: typeof email === "string" ? email : null });
        throw new ErrorLogica("CREDENCIALES_INVALIDAS", "Email o contraseña incorrectos");
      }
      if (usuario.estado === "pendiente") {
        throw new ErrorLogica("CUENTA_PENDIENTE", "Confirma tu email antes de iniciar sesión");
      }
      log.info("Inicio de sesión", { id: usuario.id });
      return publico(usuario);
    },

    // Recuperación de contraseña, paso 1: si el email es de una cuenta activa se guarda un token con
    // caducidad y se avisa al usuario. Nunca revela si el email existe (siempre termina igual).
    async solicitarRecuperacion({ email } = {}) {
      if (typeof email !== "string" || !EMAIL_VALIDO.test(email.trim())) {
        throw new ErrorLogica("DATOS_INVALIDOS", "El email no es válido");
      }
      const usuario = await repositorio.buscarPorEmail(email.trim().toLowerCase());
      if (!usuario || usuario.estado !== "activo") {
        log.info("Recuperación de contraseña pedida para un email sin cuenta activa");
        return;
      }
      const tokenRecuperacion = randomBytes(32).toString("hex");
      await repositorio.actualizar({ ...usuario, tokenRecuperacion, caducaRecuperacion: ahora() + VIGENCIA_RECUPERACION_MS });
      await notificarRecuperacion(publico(usuario), tokenRecuperacion);
      log.info("Recuperación de contraseña solicitada", { id: usuario.id });
    },

    // Recuperación de contraseña, paso 2: con el token vigente se fija la contraseña nueva.
    // El token se gasta (no sirve dos veces).
    async restablecerPassword({ token, nueva } = {}) {
      const usuario = typeof token === "string" && token ? await repositorio.buscarPorTokenRecuperacion(token) : null;
      if (!usuario || usuario.estado !== "activo" || !(usuario.caducaRecuperacion > ahora())) {
        throw new ErrorLogica("DATOS_INVALIDOS", "El enlace de recuperación no es válido o ha caducado");
      }
      if (typeof nueva !== "string" || nueva === "") {
        throw new ErrorLogica("DATOS_INVALIDOS", "Escribe la contraseña nueva");
      }
      exigirPoliticaPassword(nueva, "La contraseña nueva no cumple la política");
      const { tokenRecuperacion: _usado, caducaRecuperacion: _caduca, ...resto } = usuario;
      await repositorio.actualizar({ ...resto, hash: await cifrador.cifrar(nueva) });
      log.info("Contraseña restablecida", { id: usuario.id });
      return { id: usuario.id };
    },

    // Datos del usuario identificado (para "quién soy" en la sesión).
    async obtener(solicitanteId) {
      return publico(await identificar(repositorio, solicitanteId));
    },

    // Listado: solo administradores.
    async listar(solicitanteId) {
      await exigirAdmin(repositorio, solicitanteId);
      return (await repositorio.listar()).map(publico);
    },

    // Consultar si un usuario está activo (confirmado y no eliminado): solo administradores.
    async usuarioActivo(solicitanteId, id) {
      await exigirAdmin(repositorio, solicitanteId);
      const usuario = await repositorio.buscarPorId(id);
      if (!usuario) throw new ErrorLogica("NO_ENCONTRADO", "El usuario no existe");
      return { id: usuario.id, activo: usuario.estado === "activo" };
    },

    // Para otros servicios (el solicitante ya está verificado como administrador): nombre y email de un usuario.
    async datosPublicos(id) {
      const u = await repositorio.buscarPorId(id);
      return u ? { nombre: u.nombre, email: u.email } : null;
    },

    // Para otros servicios: corta con 401/403 si el solicitante no es un administrador identificado.
    async exigirAdministrador(solicitanteId) {
      await exigirAdmin(repositorio, solicitanteId);
    },

    // Cambio de contraseña del propio usuario: exige la actual y que la nueva cumpla la política.
    async cambiarPassword(solicitanteId, { actual, nueva } = {}) {
      const usuario = await identificar(repositorio, solicitanteId);
      if (typeof actual !== "string" || typeof nueva !== "string" || actual === "" || nueva === "") {
        throw new ErrorLogica("DATOS_INVALIDOS", "Escribe la contraseña actual y la nueva");
      }
      if (!usuario.hash || !(await cifrador.comparar(actual, usuario.hash))) {
        log.warn("Cambio de contraseña rechazado: la actual no coincide", { id: usuario.id });
        throw new ErrorLogica("DATOS_INVALIDOS", "La contraseña actual no es correcta");
      }
      exigirPoliticaPassword(nueva, "La contraseña nueva no cumple la política");
      if (nueva === actual) {
        throw new ErrorLogica("DATOS_INVALIDOS", "La contraseña nueva debe ser distinta de la actual");
      }
      await repositorio.actualizar({ ...usuario, hash: await cifrador.cifrar(nueva) });
      log.info("Contraseña cambiada", { id: usuario.id });
    },

    // Eliminación lógica: la puede hacer un administrador o el propio usuario.
    async eliminar(solicitanteId, id) {
      const solicitante = await identificar(repositorio, solicitanteId);
      if (solicitante.rol !== ROL_ADMIN && solicitante.id !== id) {
        throw new ErrorLogica("PROHIBIDO", "Solo puedes eliminar tu propio usuario");
      }
      const usuario = await repositorio.buscarPorId(id);
      if (!usuario) throw new ErrorLogica("NO_ENCONTRADO", "El usuario no existe");
      await repositorio.actualizar({ ...usuario, estado: "eliminado" });
      log.info("Usuario eliminado", { id, por: solicitante.id });
    },
  };
}

// Un solicitante eliminado deja de estar identificado.
async function identificar(repositorio, solicitanteId) {
  const solicitante = solicitanteId ? await repositorio.buscarPorId(solicitanteId) : null;
  if (!solicitante || solicitante.estado === "eliminado") {
    throw new ErrorLogica("NO_AUTENTICADO", "Debes identificarte");
  }
  return solicitante;
}

async function exigirAdmin(repositorio, solicitanteId) {
  const solicitante = await identificar(repositorio, solicitanteId);
  if (solicitante.rol !== ROL_ADMIN) throw new ErrorLogica("PROHIBIDO", "Solo un administrador puede hacer esto");
}
