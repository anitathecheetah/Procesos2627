// Envío del correo de confirmación de cuenta. Si el envío falla, el alta NO falla: se avisa en el log
// con el enlace de confirmación para poder recuperarlo (la cuenta ya está creada y pendiente).
import nodemailer from "nodemailer";

const escapar = (texto) =>
  String(texto).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export function enlaceDeConfirmacion(urlBase, token) {
  const enlace = new URL("/api/confirmar", urlBase);
  enlace.searchParams.set("token", token);
  return enlace.toString();
}

// El token va en la parte # de la dirección: no llega a los registros del servidor ni a otras webs.
export function enlaceDeRecuperacion(urlBase, token) {
  return new URL(`/#/acceso/restablecer/${token}`, urlBase).toString();
}

// Correo con el enlace para elegir una contraseña nueva (caduca a la hora, ver usuarios.js).
export function crearNotificadorRecuperacion({ transporte, desde, urlBase, log = { info() {}, error() {} } }) {
  return async (usuario, token) => {
    const enlace = enlaceDeRecuperacion(urlBase, token);
    try {
      await transporte.sendMail({
        from: desde,
        to: usuario.email,
        subject: "Recupera tu contraseña",
        text: `Hola ${usuario.nombre}:\n\nPara elegir una contraseña nueva abre este enlace (caduca en una hora):\n${enlace}\n\nSi no lo has pedido tú, ignora este correo: tu contraseña no cambia.`,
        html: `<p>Hola ${escapar(usuario.nombre)}:</p><p>Para elegir una contraseña nueva pulsa <a href="${escapar(enlace)}">este enlace</a> (caduca en una hora).</p><p>Si no lo has pedido tú, ignora este correo: tu contraseña no cambia.</p>`,
      });
      log.info("Correo de recuperación enviado", { id: usuario.id });
    } catch (error) {
      log.error(`No se pudo enviar el correo de recuperación a ${usuario.email}: ${error.message}`);
    }
  };
}

// transporte: objeto de nodemailer (createTransport). desde: remitente. urlBase: dirección pública de la app.
export function crearNotificadorCorreo({ transporte, desde, urlBase, log = { info() {}, error() {} } }) {
  return async (usuario, token) => {
    const enlace = enlaceDeConfirmacion(urlBase, token);
    try {
      await transporte.sendMail({
        from: desde,
        to: usuario.email,
        subject: "Confirma tu cuenta",
        text: `Hola ${usuario.nombre}:\n\nPara activar tu cuenta abre este enlace:\n${enlace}\n\nSi no has sido tú, ignora este correo.`,
        html: `<p>Hola ${escapar(usuario.nombre)}:</p><p>Para activar tu cuenta pulsa <a href="${escapar(enlace)}">este enlace</a>.</p><p>Si no has sido tú, ignora este correo.</p>`,
      });
      log.info("Correo de confirmación enviado", { id: usuario.id });
    } catch (error) {
      // Sin correo la cuenta queda pendiente; el enlace sigue disponible en el log para el administrador.
      log.error(`No se pudo enviar el correo de confirmación a ${usuario.email}: ${error.message}. Enlace: ${enlace}`);
    }
  };
}

// Construye los notificadores con las variables SMTP_*. Devuelve null si falta alguna: entonces la app
// sigue escribiendo el enlace en el log, como antes.
//   SMTP_HOST, SMTP_PORT (por defecto 465), SMTP_USER, SMTP_PASS, SMTP_FROM (por defecto SMTP_USER), URL_PUBLICA
export function crearNotificadoresDesdeEntorno(env, log) {
  const { SMTP_HOST, SMTP_USER, SMTP_PASS, URL_PUBLICA } = env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || !URL_PUBLICA) return null;
  const puerto = Number(env.SMTP_PORT) || 465;
  const transporte = nodemailer.createTransport({
    host: SMTP_HOST, port: puerto, secure: puerto === 465, auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
  const datos = { transporte, desde: env.SMTP_FROM || SMTP_USER, urlBase: URL_PUBLICA, log };
  return { notificar: crearNotificadorCorreo(datos), notificarRecuperacion: crearNotificadorRecuperacion(datos) };
}

// Solo el correo de confirmación (se mantiene por compatibilidad).
export function crearNotificadorDesdeEntorno(env, log) {
  return crearNotificadoresDesdeEntorno(env, log)?.notificar ?? null;
}
