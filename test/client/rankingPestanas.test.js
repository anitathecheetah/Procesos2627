import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { textoVariacion, claseCambioElo } from "../../client/js/elo.js";
import { podioDeFilas, claseMedalla, MEDALLAS } from "../../client/js/podio.js";
import { indiceTrasTecla } from "../../client/js/navegacionPestanas.js";

const html = readFileSync(new URL("../../client/index.html", import.meta.url), "utf8");
const rankings = html.slice(html.indexOf('data-seccion="rankings"'), html.indexOf('data-seccion="prediccion"'));

test("textoVariacion: flecha hacia arriba con +, hacia abajo con −, = si no cambia y vacío sin dato", () => {
  assert.equal(textoVariacion(12), "▲ +12");
  assert.equal(textoVariacion(-8), "▼ −8");
  assert.equal(textoVariacion(0), "= 0");
  assert.equal(textoVariacion(null), "");
  assert.equal(textoVariacion(undefined), "");
  assert.equal(textoVariacion("12"), "");
});

test("la variación usa el color que ya tiene el Elo: verde sube, rojo baja", () => {
  assert.equal(claseCambioElo(12), "elo-sube");
  assert.equal(claseCambioElo(-8), "elo-baja");
  assert.equal(claseCambioElo(0), "");
});

test("podioDeFilas: los 3 primeros en la primera página y nada en las siguientes", () => {
  const filas = [1, 2, 3, 4, 5].map((posicion) => ({ posicion }));
  assert.deepEqual(podioDeFilas(filas, 1).map((f) => f.posicion), [1, 2, 3]);
  assert.deepEqual(podioDeFilas(filas, 2), []);
  assert.deepEqual(podioDeFilas(filas.slice(0, 2), 1).length, 2);
  assert.deepEqual(podioDeFilas([], 1), []);
  assert.deepEqual(podioDeFilas(undefined, 1), []);
  assert.equal(filas.length, 5);
});

test("claseMedalla y MEDALLAS: oro, plata y bronce para los tres primeros", () => {
  assert.deepEqual([1, 2, 3, 4, 0].map(claseMedalla), ["medalla-1", "medalla-2", "medalla-3", "", ""]);
  assert.deepEqual(Object.keys(MEDALLAS), ["1", "2", "3"]);
});

test("las pestañas de Rankings son accesibles: tablist con Atletas y Clubes, una seleccionada y un tabpanel", () => {
  assert.match(rankings, /role="tablist"/);
  assert.equal((rankings.match(/role="tab"/g) ?? []).length, 2);
  assert.equal((rankings.match(/aria-selected="true"/g) ?? []).length, 1);
  assert.match(rankings, /data-vista="atletas"/);
  assert.match(rankings, /data-vista="clubes"/);
  assert.match(rankings, /role="tabpanel"/);
  assert.doesNotMatch(rankings, /id="ranking-vista"/);
});

test("las flechas, Inicio y Fin cambian entre Atletas y Clubes", () => {
  assert.equal(indiceTrasTecla(0, 2, "ArrowRight"), 1);
  assert.equal(indiceTrasTecla(1, 2, "ArrowRight"), 0);
  assert.equal(indiceTrasTecla(0, 2, "End"), 1);
  assert.equal(indiceTrasTecla(1, 2, "a"), null);
});

test("el panel tiene el podio y la columna de variación, y el recalculado vive solo en Admin", () => {
  assert.match(rankings, /id="ranking-podio"/);
  assert.match(rankings, /<th>Variación<\/th>/);
  assert.doesNotMatch(rankings, /ranking-recalcular/);
  assert.match(html, /id="form-recalcular"/);
});
