import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { VACIOS, enlaceDeSeccion } from "../../client/js/vacios.js";
import { SECCIONES } from "../../client/js/rutas.js";

const css = readFileSync(new URL("../../client/css/estilos.css", import.meta.url), "utf8");

test("cada estado vacío tiene un mensaje y una acción que lleva a una sección existente", () => {
  const ids = SECCIONES.map((s) => s.id);
  for (const [clave, v] of Object.entries(VACIOS)) {
    assert.ok(v.mensaje.length > 10 && v.mensaje.endsWith("."), `mensaje de ${clave}`);
    assert.ok(v.accion?.texto, `acción de ${clave}`);
    assert.ok(ids.includes(v.accion.seccion), `${clave} lleva a «${v.accion.seccion}», que no existe`);
  }
});

test("la acción de un estado vacío no lleva a una sección que oculte el contenido a un visitante", () => {
  for (const v of Object.values(VACIOS)) {
    const seccion = SECCIONES.find((s) => s.id === v.accion.seccion);
    assert.ok(!seccion.soloAdmin && !seccion.soloConSesion, `${v.accion.seccion} no es pública`);
  }
});

test("enlaceDeSeccion usa la dirección con #", () => {
  assert.equal(enlaceDeSeccion("carreras"), "#/carreras");
});

test("hoja de estilos: foco visible, cabecera fija de tablas y estado vacío", () => {
  assert.match(css, /button:focus-visible[^{]*\{[^}]*outline/);
  assert.match(css, /thead th\s*\{[^}]*position:\s*sticky/);
  assert.match(css, /\.estado-vacio\s*\{/);
  assert.match(css, /\.accion-vacio\s*\{/);
});

test("hay estado vacío para la predicción sin atletas", () => {
  assert.ok(VACIOS.prediccion.mensaje.includes("predicción"));
  assert.equal(VACIOS.prediccion.accion.seccion, "rankings");
});
