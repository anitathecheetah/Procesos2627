import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { temaInicial, temaContrario, textoInterruptor, TEMAS } from "../../client/js/tema.js";
import { contraste, variablesRaiz } from "../helpers/contraste.js";

const css = readFileSync(new URL("../../client/css/estilos.css", import.meta.url), "utf8");
const html = readFileSync(new URL("../../client/index.html", import.meta.url), "utf8");

test("temaInicial: la elección guardada manda; si no, la preferencia del sistema", () => {
  assert.equal(temaInicial("claro", false), "claro");
  assert.equal(temaInicial("oscuro", true), "oscuro");
  assert.equal(temaInicial(null, true), "claro");
  assert.equal(temaInicial(null, false), "oscuro");
  assert.equal(temaInicial(undefined, false), "oscuro");
});

test("temaInicial ignora un valor guardado que no es un tema", () => {
  for (const raro of ["", "azul", "CLARO", "__proto__", 1]) assert.equal(temaInicial(raro, true), "claro");
  for (const raro of ["", "azul", "constructor"]) assert.equal(temaInicial(raro, false), "oscuro");
});

test("temaContrario y textoInterruptor", () => {
  assert.equal(temaContrario("claro"), "oscuro");
  assert.equal(temaContrario("oscuro"), "claro");
  assert.match(textoInterruptor("oscuro"), /claro/);
  assert.match(textoInterruptor("claro"), /oscuro/);
  assert.deepEqual([...TEMAS], ["oscuro", "claro"]);
});

test("hay un interruptor en la barra lateral", () => {
  const lateral = html.slice(html.indexOf('<aside'), html.indexOf("</aside>"));
  assert.match(lateral, /id="boton-tema"/);
});

const claro = variablesRaiz(css, ':root[data-tema="claro"]');
const oscuro = variablesRaiz(css);
const COLORES_TEXTO = ["texto", "suave", "acento", "exito", "aviso", "error", "deporte-triatlon", "deporte-duatlon", "oro", "plata", "bronce"];

for (const [nombre, v] of [["claro", claro], ["oscuro", oscuro]]) {
  test(`tema ${nombre}: texto, deportes y podio con contraste AA sobre fondo, tarjeta y superficie elevada`, () => {
    for (const fondo of ["fondo", "superficie", "elevada"]) {
      for (const texto of COLORES_TEXTO) {
        const c = contraste(v[texto], v[fondo]);
        assert.ok(c >= 4.5, `--${texto} sobre --${fondo}: ${c.toFixed(2)}`);
      }
    }
    assert.ok(contraste(v["sobre-boton"], v.boton) >= 4.5, "texto del botón sobre el botón");
    assert.ok(contraste(v.borde, v.superficie) >= 1.5, "borde de la tarjeta visible");
  });
}

test("el tema claro define las mismas variables que el oscuro y distingue los dos deportes", () => {
  for (const nombre of Object.keys(oscuro)) {
    if (nombre.startsWith("elo-")) continue; // heredan de éxito y error
    assert.ok(claro[nombre], `falta --${nombre} en el tema claro`);
  }
  assert.notEqual(claro["deporte-triatlon"], claro["deporte-duatlon"]);
});

test("sin elección guardada, el tema claro también sale de la preferencia del sistema", () => {
  const medios = variablesRaiz(css.slice(css.indexOf("@media (prefers-color-scheme: light)")), ":root:not([data-tema])");
  assert.deepEqual(medios, claro);
});

for (const [nombre, v] of [["claro", claro], ["oscuro", oscuro]]) {
  test(`tema ${nombre}: las barras de probabilidad y los colores de deporte se distinguen (3:1) del fondo de la barra y de la tarjeta`, () => {
    for (const relleno of ["exito", "acento"]) {
      const c = contraste(v[relleno], v.borde);
      assert.ok(c >= 3, `relleno --${relleno} sobre el fondo de la barra (--borde): ${c.toFixed(2)}`);
    }
    for (const color of ["deporte-triatlon", "deporte-duatlon", "oro", "plata", "bronce"]) {
      for (const fondo of ["superficie", "elevada"]) {
        const c = contraste(v[color], v[fondo]);
        assert.ok(c >= 3, `--${color} sobre --${fondo}: ${c.toFixed(2)}`);
      }
    }
  });
}
