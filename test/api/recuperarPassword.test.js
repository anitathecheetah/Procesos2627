// POST /api/usuarios/recuperar y /api/usuarios/restablecer: recuperación de contraseña (PBI-43).
import test from "node:test";
import assert from "node:assert/strict";
import nodemailer from "nodemailer";
import { crearApp } from "../../server/app.js";
import { crearRepositorioMemoria } from "../../server/data/repositorioMemoria.js";
import { crearCifradorBcrypt } from "../../server/logic/cifrador.js";
import { crearNotificadorRecuperacion, enlaceDeRecuperacion } from "../../server/logic/correo.js";
import { crearServicioUsuarios, VIGENCIA_RECUPERACION_MS } from "../../server/logic/usuarios.js";

async function arrancar() {
  const repositorio = crearRepositorioMemoria();
  const hash = await crearCifradorBcrypt().cifrar("ClaveActual1");
  await repositorio.crear({ id: "u1", nombre: "Ana <b>", email: "ana@correo.es", rol: "user", estado: "activo", hash });
  await repositorio.crear({ id: "u2", nombre: "Beto", email: "beto@correo.es", rol: "user", estado: "pendiente", hash });
  const transporte = nodemailer.createTransport({ jsonTransport: true });
  const enviados = [];
  const original = transporte.sendMail.bind(transporte);
  transporte.sendMail = async (m) => { enviados.push(m); return original(m); };
  const notificarRecuperacion = crearNotificadorRecuperacion({ transporte, desde: "app@ejemplo.es", urlBase: "https://app.ejemplo.es" });
  const servidor = await new Promise((r) => {
    const s = crearApp({ repositorio, notificarRecuperacion, secreto: "secreto-de-prueba" }).listen(0, () => r(s));
  });
  const url = `http://127.0.0.1:${servidor.address().port}`;
  const json = (ruta, cuerpo) => fetch(url + ruta, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo) });
  const entrar = (password) => json("/api/sesion", { email: "ana@correo.es", password });
  const tokenDelCorreo = () => enviados.at(-1).text.match(/restablecer\/([0-9a-f]+)/)[1];
  return { json, entrar, url, enviados, repositorio, tokenDelCorreo, cerrar: () => { servidor.close(); servidor.closeAllConnections(); } };
}

test("recuperación completa: correo con enlace, contraseña nueva y el token no sirve dos veces", async () => {
  const { json, entrar, enviados, tokenDelCorreo, cerrar } = await arrancar();
  try {
    assert.equal((await json("/api/usuarios/recuperar", { email: "Ana@Correo.es" })).status, 204);
    assert.equal(enviados.length, 1);
    assert.equal(enviados[0].to, "ana@correo.es");
    assert.ok(enviados[0].html.includes("Ana &lt;b&gt;"), "el nombre se escapa en el HTML");
    const token = tokenDelCorreo();
    assert.equal(token.length, 64);
    assert.equal((await json("/api/usuarios/restablecer", { token, nueva: "ClaveNuevaLarga9" })).status, 204);
    assert.equal((await entrar("ClaveActual1")).status, 401);
    assert.equal((await entrar("ClaveNuevaLarga9")).status, 200);
    const repetido = await json("/api/usuarios/restablecer", { token, nueva: "OtraClaveLarga7" });
    assert.equal(repetido.status, 400);
    assert.equal((await entrar("ClaveNuevaLarga9")).status, 200);
  } finally { cerrar(); }
});

test("un email desconocido o de cuenta pendiente responde igual y no envía correo", async () => {
  const { json, enviados, cerrar } = await arrancar();
  try {
    for (const email of ["nadie@correo.es", "beto@correo.es"]) {
      assert.equal((await json("/api/usuarios/recuperar", { email })).status, 204);
    }
    assert.equal(enviados.length, 0);
  } finally { cerrar(); }
});

test("ERROR: email con formato no válido responde 400", async () => {
  const { json, cerrar } = await arrancar();
  try {
    const r = await json("/api/usuarios/recuperar", { email: "no-es-un-email" });
    assert.equal(r.status, 400);
    assert.equal((await r.json()).codigo, "DATOS_INVALIDOS");
  } finally { cerrar(); }
});

test("ERROR: token inventado, vacío o contraseña débil no cambian nada", async () => {
  const { json, entrar, tokenDelCorreo, cerrar } = await arrancar();
  try {
    await json("/api/usuarios/recuperar", { email: "ana@correo.es" });
    const token = tokenDelCorreo();
    for (const cuerpo of [
      { token: "inventado", nueva: "ClaveNuevaLarga9" },
      { nueva: "ClaveNuevaLarga9" },
      { token, nueva: "corta" },
      { token },
    ]) assert.equal((await json("/api/usuarios/restablecer", cuerpo)).status, 400);
    assert.equal((await entrar("ClaveActual1")).status, 200);
    // el token sigue siendo válido tras los intentos fallidos con contraseña débil
    assert.equal((await json("/api/usuarios/restablecer", { token, nueva: "ClaveNuevaLarga9" })).status, 204);
  } finally { cerrar(); }
});

test("el enlace caduca a la hora", async () => {
  const repositorio = crearRepositorioMemoria();
  await repositorio.crear({ id: "u1", nombre: "Ana", email: "ana@correo.es", rol: "user", estado: "activo", hash: "x" });
  let reloj = 1_000_000;
  let token;
  const servicio = crearServicioUsuarios(repositorio, {
    cifrador: crearCifradorBcrypt(), ahora: () => reloj, notificarRecuperacion: (_u, t) => { token = t; },
  });
  await servicio.solicitarRecuperacion({ email: "ana@correo.es" });
  reloj += VIGENCIA_RECUPERACION_MS; // justo en el límite ya no vale
  await assert.rejects(servicio.restablecerPassword({ token, nueva: "ClaveNuevaLarga9" }), { codigo: "DATOS_INVALIDOS" });
  reloj = 1_000_000 + VIGENCIA_RECUPERACION_MS - 1;
  await servicio.restablecerPassword({ token, nueva: "ClaveNuevaLarga9" });
});

test("el enlace del correo lleva el token en la parte # de la dirección", () => {
  assert.equal(enlaceDeRecuperacion("https://app.ejemplo.es", "abc"), "https://app.ejemplo.es/#/acceso/restablecer/abc");
});

test("restablecer la contraseña cierra todas las sesiones abiertas de la cuenta", async () => {
  const { json, entrar, url, tokenDelCorreo, cerrar } = await arrancar();
  try {
    const cookie = (await entrar("ClaveActual1")).headers.getSetCookie()[0].split(";")[0];
    assert.equal((await fetch(`${url}/api/sesion`, { headers: { Cookie: cookie } })).status, 200);
    await json("/api/usuarios/recuperar", { email: "ana@correo.es" });
    assert.equal((await json("/api/usuarios/restablecer", { token: tokenDelCorreo(), nueva: "ClaveNuevaLarga9" })).status, 204);
    assert.equal((await fetch(`${url}/api/sesion`, { headers: { Cookie: cookie } })).status, 401);
    assert.equal((await entrar("ClaveNuevaLarga9")).status, 200, "con la contraseña nueva se entra con normalidad");
  } finally { cerrar(); }
});
