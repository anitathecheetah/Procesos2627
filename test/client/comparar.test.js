import test from "node:test";
import assert from "node:assert/strict";
import { comparar, alternarComparado, segmentosGanados, MAX_COMPARADOS } from "../../client/js/comparar.js";

const splits = [
  { id: "a", nombre: "Ana", total: 3000, tiempos: [600, 30, 1500, 20, 850] },
  { id: "b", nombre: "Bea", total: 3010, tiempos: [590, 35, 1500, 25, 860] },
  { id: "c", nombre: "Cris", total: 3100, tiempos: [610, 30, null, 22, 900] },
  { id: "d", nombre: "Dani", total: 3200, tiempos: [700, 40, 1600, 30, 830] },
  { id: "e", nombre: "Eli", total: 3300, tiempos: [650, 45, 1700, 35, 870] },
];

test("alternarComparado añade, quita y no pasa de 4 ni repite", () => {
  assert.deepEqual(alternarComparado([], "a"), ["a"]);
  assert.deepEqual(alternarComparado(["a", "b"], "a"), ["b"]);
  const llena = ["a", "b", "c", "d"];
  assert.equal(llena.length, MAX_COMPARADOS);
  assert.deepEqual(alternarComparado(llena, "e"), llena);
  assert.deepEqual(alternarComparado(llena, "d"), ["a", "b", "c"]);
});

test("comparar: mejor tiempo, ganadores y diferencia de cada atleta en cada segmento", () => {
  const r = comparar(splits, ["a", "b"]);
  assert.deepEqual(r.atletas.map((x) => x.id), ["a", "b"]);
  assert.equal(r.segmentos[0].mejor, 590);
  assert.deepEqual(r.segmentos[0].ganadores, ["b"]);
  assert.deepEqual(r.segmentos[0].diferencias, { a: 10, b: 0 });
  assert.deepEqual(r.segmentos[1].ganadores, ["a"]);
  assert.deepEqual(r.segmentos[2].ganadores, ["a", "b"]); // empate: ganan los dos
  assert.deepEqual(r.segmentos[2].diferencias, { a: 0, b: 0 });
  assert.deepEqual(r.total.diferencias, { a: 0, b: 10 });
  assert.deepEqual(r.total.ganadores, ["a"]);
});

test("comparar: un segmento sin tiempo no cuenta ni gana, y no rompe la diferencia de los demás", () => {
  const r = comparar(splits, ["a", "c", "d"]);
  assert.equal(r.segmentos[2].diferencias.c, null);
  assert.deepEqual(r.segmentos[2].ganadores, ["a"]);
  assert.equal(r.segmentos[2].diferencias.d, 100);
});

test("comparar ignora ids que no están en la prueba y repetidos, y se queda con 4", () => {
  const r = comparar(splits, ["a", "zzz", "a", "b", "c", "d", "e"]);
  assert.deepEqual(r.atletas.map((x) => x.id), ["a", "b", "c", "d"]);
  assert.deepEqual(comparar(splits, []), { atletas: [], segmentos: [], total: { mejor: null, ganadores: [], diferencias: {} } });
});

test("segmentosGanados cuenta los segmentos de cada atleta", () => {
  assert.deepEqual(segmentosGanados(comparar(splits, ["a", "b"])), { a: 4, b: 2 });
  assert.deepEqual(segmentosGanados(comparar(splits, ["a", "d"])), { a: 4, d: 1 });
});
