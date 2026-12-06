import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { migasDeCarreras } from "../../client/js/migas.js";

const css = readFileSync(new URL("../../client/css/estilos.css", import.meta.url), "utf8");
const vista = readFileSync(new URL("../../client/js/vistaResultados.js", import.meta.url), "utf8");

test("migasDeCarreras: Carreras vuelve a la lista y la página actual no es un enlace", () => {
  assert.deepEqual(migasDeCarreras("Duatlón de Águilas"), [
    { texto: "Carreras", vuelve: true },
    { texto: "Duatlón de Águilas", vuelve: false },
  ]);
});

test("migasDeCarreras: sin página actual (o solo espacios) queda solo Carreras", () => {
  for (const vacio of [undefined, null, "", "   "]) assert.deepEqual(migasDeCarreras(vacio), [{ texto: "Carreras", vuelve: true }]);
});

test("migasDeCarreras: recorta los espacios del nombre", () => {
  assert.equal(migasDeCarreras("  Soria  ")[1].texto, "Soria");
});

test("la página de carrera y la ficha de atleta usan las migas y el estilo existe", () => {
  assert.match(vista, /migas\(prueba\.nombre, alVolver\)/);
  assert.match(vista, /migas\(atleta\.nombre, alVolver\)/);
  assert.match(vista, /aria-current/);
  assert.match(vista, /"aria-label", "Migas de pan"/);
  assert.ok(css.includes(".migas ol") && css.includes('.migas li[aria-current="page"]'));
});
