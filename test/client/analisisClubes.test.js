import test from "node:test";
import assert from "node:assert/strict";
import { analizarClubes } from "../../client/js/analisisClubes.js";

const s = (id, club, posicion, total, tiempos) => ({ id, nombre: id, club, posicion, total, tiempos });
const splits = [
  s("a1", "Norte", 1, 3000, [600, 30, 1500, 20, 850]),
  s("a2", "Norte", 4, 3200, [650, 30, 1600, 25, 895]),
  s("a3", "Norte", 6, 3300, [700, 40, 1650, 30, 880]),
  s("a4", "Norte", 9, 9000, [900, 60, 3000, 50, 1000]),
  s("b1", "Sur", 2, 3100, [590, 35, 1550, 22, 903]),
  s("b2", "Sur", 3, 3150, [610, 33, 1560, 21, 900]),
  s("c1", "Este", 5, 3250, [620, 32, 1570, 28, 900]),
  s("d1", "", 7, 3260, [1, 1, 1, 1, 1]),
  s("e1", "Oeste", 8, null, [null, null, null, null, null]),
];

test("ordena los clubes por la media de sus 3 mejores y cuenta los puestos de todos", () => {
  const r = analizarClubes(splits);
  assert.deepEqual(r.map((c) => c.club), ["Sur", "Norte", "Este", "Oeste"]);
  assert.equal(r.find((c) => c.club === "Norte").media, (3000 + 3200 + 3300) / 3); // el cuarto no cuenta
  assert.deepEqual(r.find((c) => c.club === "Norte").puestos, [1, 4, 6, 9]);
  assert.equal(r.at(-1).media, null); // sin tiempos, al final
});

test("ignora a los atletas sin club (aunque tengan el mejor tiempo)", () => {
  const r = analizarClubes(splits);
  assert.ok(!r.some((c) => c.club === ""));
  assert.deepEqual(r.find((c) => c.club === "Sur").mejoresSegmentos, [0]);
});

test("marca el club con el mejor tiempo de cada segmento (con empate, ambos)", () => {
  const r = Object.fromEntries(analizarClubes(splits).map((c) => [c.club, c.mejoresSegmentos]));
  assert.deepEqual(r.Norte, [1, 2, 3, 4]);
  assert.deepEqual(r.Sur, [0]);
  assert.deepEqual(r.Este, []);
});

test("el número de mejores atletas es configurable", () => {
  assert.equal(analizarClubes(splits, { mejores: 1 }).find((c) => c.club === "Norte").media, 3000);
});
