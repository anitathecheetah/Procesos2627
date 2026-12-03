import test from "node:test";
import assert from "node:assert/strict";
import { zonaUsuario } from "../../client/js/zonaUsuario.js";
import { seccionDeHash, seccionesVisibles } from "../../client/js/rutas.js";

const ana = { nombre: "Ana López", email: "ana@correo.es", rol: "user" };

test("mientras se consulta la sesión no se ofrece iniciar sesión", () => {
  const zona = zonaUsuario(undefined);
  assert.equal(zona.tipo, "comprobando");
  assert.equal(zona.enlace, undefined);
});
test("sin sesión se ofrece iniciar sesión o registrarse", () => {
  const zona = zonaUsuario(null);
  assert.equal(zona.tipo, "invitado");
  assert.equal(zona.texto, "Iniciar sesión / Registrarse");
  assert.equal(zona.enlace, "#/acceso");
});
test("con sesión se muestra el nombre y el menú con Mi perfil, Cambiar contraseña y Cerrar sesión", () => {
  const zona = zonaUsuario(ana);
  assert.equal(zona.tipo, "sesion");
  assert.equal(zona.texto, "Ana López");
  assert.equal(zona.inicial, "A");
  assert.deepEqual(zona.opciones.map((o) => o.texto), ["Mi perfil", "Cambiar contraseña", "Cerrar sesión"]);
  assert.equal(zona.opciones[0].enlace, "#/cuenta");
  assert.equal(zona.opciones[1].enlace, "#/cuenta/password");
  assert.equal(zona.opciones[2].enlace, undefined);
});
test("si el nombre está vacío se muestra el email", () => {
  assert.equal(zonaUsuario({ nombre: "  ", email: "ana@correo.es" }).texto, "ana@correo.es");
});
test("«Iniciar sesión» no sale en el menú lateral", () => {
  for (const sesion of [undefined, false, true]) assert.ok(!seccionesVisibles({ sesion }).some((s) => s.id === "acceso"));
});
test("«Mi perfil» solo sale en el menú con la sesión iniciada", () => {
  assert.ok(!seccionesVisibles({ sesion: undefined }).some((s) => s.id === "cuenta"));
  assert.ok(!seccionesVisibles({ sesion: false }).some((s) => s.id === "cuenta"));
  assert.ok(seccionesVisibles({ sesion: true }).some((s) => s.id === "cuenta"));
});
test("sin sesión, #/cuenta lleva a Iniciar sesión; con sesión, #/acceso lleva a Inicio", () => {
  assert.equal(seccionDeHash("#/cuenta", { sesion: false }), "acceso");
  assert.equal(seccionDeHash("#/cuenta/password", { sesion: true }), "cuenta");
  assert.equal(seccionDeHash("#/acceso", { sesion: false }), "acceso");
  assert.equal(seccionDeHash("#/acceso", { sesion: true }), "inicio");
});
test("mientras no se sabe si hay sesión no se redirige", () => {
  assert.equal(seccionDeHash("#/cuenta", { sesion: undefined }), "cuenta");
  assert.equal(seccionDeHash("#/acceso", { sesion: undefined }), "acceso");
});
test("al cerrar sesión desaparecen las secciones de administrador", () => {
  const ids = (opciones) => seccionesVisibles(opciones).map((s) => s.id);
  assert.ok(ids({ esAdmin: true, sesion: true }).includes("admin"));
  assert.ok(!ids({ esAdmin: false, sesion: false }).includes("admin"));
  assert.ok(!ids({ esAdmin: false, sesion: false }).includes("clubes"));
  assert.equal(seccionDeHash("#/admin", { esAdmin: false, sesion: false }), "inicio");
});
