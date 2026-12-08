// Punto de entrada del backend: elige el almacenamiento según el entorno y arranca el servidor HTTP.
import { crearApp } from "./app.js";
import { crearNotificadoresDesdeEntorno } from "./logic/correo.js";
import { crearLogger } from "./logger.js";

const PORT = process.env.PORT || 3000;
const { MONGODB_URI, MONGODB_DB = "procesos", NODE_ENV } = process.env;

let baseDatos = null;
let opciones = {};

if (MONGODB_URI) {
  // Con MONGODB_URI los datos van a MongoDB (persisten entre reinicios).
  const { conectarBaseDatos } = await import("./data/conexion.js");
  baseDatos = await conectarBaseDatos(MONGODB_URI, MONGODB_DB);
  opciones = { repositorio: baseDatos.repositorio, repositorioSesiones: baseDatos.repositorioSesiones, dominioRepos: baseDatos.dominio };
  console.log("Almacenamiento: MongoDB");
} else if (NODE_ENV === "production") {
  throw new Error("Falta la variable de entorno MONGODB_URI");
} else {
  console.warn("MONGODB_URI no definido: los datos se guardan en memoria y se pierden al reiniciar");
}

// Con las variables SMTP_* y URL_PUBLICA los enlaces de confirmación se envían por correo;
// sin ellas se escriben en el log del servidor.
const notificadores = crearNotificadoresDesdeEntorno(process.env, crearLogger());
if (notificadores) opciones = { ...opciones, ...notificadores };
else console.warn("Correo sin configurar (SMTP_*, URL_PUBLICA): los enlaces de confirmación se escriben en el log y no se envía la recuperación de contraseña");

const app = crearApp(opciones);
if (await app.locals.usuarios.asegurarAdministrador()) console.log("Administrador inicial confirmado (ADMIN_EMAIL)");

const servidor = app.listen(PORT, () => {
  console.log(`Servidor escuchando en el puerto ${PORT}`);
});

// Cloud Run envía SIGTERM al parar una revisión: se cierra con orden.
process.on("SIGTERM", () => {
  servidor.close(async () => {
    await baseDatos?.cerrar();
    process.exit(0);
  });
});
