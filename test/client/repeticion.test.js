// Repetición animada de la carrera (PBI-36): fotogramas por segmento y abandonos. Sin DOM.
import test from "node:test";
import assert from "node:assert/strict";
import { segmentosCompletados, fotogramas, describirFotograma, msEntreFotogramas, siguienteFotograma } from "../../client/js/repeticion.js";

const fila = (id, estado, parciales, extra = {}) => ({ atleta: { id, nombre: id }, club: null, dorsal: null, posicion: null, estado, parciales, ...extra });
const NOMBRES = ["Carrera 1", "T1", "Bici", "T2", "Carrera 2"];

test("segmentosCompletados: finalista con 5 parciales = 5; abandono = los que tuviera; incompleto o sin salir = 0", () => {
  assert.equal(segmentosCompletados(fila("a", "finalizado", [1, 2, 3, 4, 5])), 5);
  assert.equal(segmentosCompletados(fila("b", "dnf", [10, 5])), 2);
  assert.equal(segmentosCompletados(fila("c", "dnf", [])), 0);
  assert.equal(segmentosCompletados(fila("d", "dnf", null)), 0);
  assert.equal(segmentosCompletados(fila("e", "finalizado", null)), 0);
  assert.equal(segmentosCompletados(fila("f", "finalizado", [1, 2, 0, 4, 5])), 0, "un parcial inválido en un finalista: no se puede seguir");
  assert.equal(segmentosCompletados(fila("g", "dnf", [10, 0, 7])), 1, "el abandono cuenta solo los parciales seguidos y válidos");
  assert.equal(segmentosCompletados(fila("h", "dns", [10])), 0);
});

test("fotogramas: seis momentos (salida + 5 segmentos) y orden por tiempo acumulado", () => {
  const f = fotogramas([fila("A", "finalizado", [10, 5, 20, 5, 10]), fila("B", "finalizado", [11, 5, 19, 5, 10]), fila("C", "finalizado", [9, 5, 25, 5, 10])]);
  assert.equal(f.length, 6);
  assert.deepEqual(f[0].orden.map((o) => [o.puesto, o.retraso]), [[null, null], [null, null], [null, null]]);
  assert.deepEqual(f[1].orden.map((o) => o.id), ["C", "A", "B"]);
  assert.deepEqual(f[3].orden.map((o) => [o.id, o.puesto, o.retraso]), [["A", 1, 0], ["B", 1, 0], ["C", 3, 4]]);
  assert.deepEqual(f[5].orden.map((o) => [o.id, o.puesto, o.retraso]), [["A", 1, 0], ["B", 1, 0], ["C", 3, 4]]);
});

test("fotogramas: empate en el tiempo acumulado = mismo puesto y el siguiente se salta", () => {
  const f = fotogramas([fila("A", "finalizado", [10, 5, 20, 5, 10]), fila("B", "finalizado", [10, 5, 20, 5, 10]), fila("C", "finalizado", [10, 6, 20, 5, 10])]);
  assert.deepEqual(f[2].orden.map((o) => o.puesto), [1, 1, 3]);
});

test("fotogramas: los abandonos desaparecen en el segmento en el que dejan de tener parciales", () => {
  const f = fotogramas([fila("A", "finalizado", [10, 5, 20, 5, 10]), fila("B", "dnf", [12, 6]), fila("C", "dnf", [11]), fila("D", "dnf", [])]);
  assert.deepEqual(f[1].orden.map((o) => o.id), ["A", "C", "B"]);
  assert.deepEqual(f[2].orden.map((o) => o.id), ["A", "B"], "C no tiene el segundo parcial: sale");
  assert.deepEqual(f[2].abandonaron.map((a) => a.id), ["C"]);
  assert.deepEqual(f[3].orden.map((o) => o.id), ["A"]);
  assert.deepEqual(f[3].abandonaron.map((a) => a.id), ["B"]);
  assert.deepEqual(f[4].abandonaron, []);
  assert.ok(f.every((m) => m.orden.every((o) => o.id !== "D")), "quien no tiene ningún parcial no sale nunca");
});

test("fotogramas sin nadie a quien seguir no revienta", () => {
  assert.doesNotThrow(() => fotogramas([]));
  assert.doesNotThrow(() => fotogramas([fila("A", "dnf", [])]));
});

test("describirFotograma dice quién lidera y quién abandona", () => {
  const f = fotogramas([fila("A", "finalizado", [10, 5, 20, 5, 10]), fila("B", "dnf", [12, 6])]);
  assert.equal(describirFotograma(f[0], NOMBRES), "Salida: 2 atletas.");
  assert.equal(describirFotograma(f[1], NOMBRES), "Tras Carrera 1 lidera A.");
  assert.equal(describirFotograma(f[3], NOMBRES), "Tras Bici lidera A. Abandona B.");
});

test("velocidad y avance: más velocidad = menos espera; se detiene en el último fotograma", () => {
  assert.ok(msEntreFotogramas(4) < msEntreFotogramas(1) && msEntreFotogramas(1) < msEntreFotogramas(0.5));
  assert.equal(msEntreFotogramas(99), msEntreFotogramas(1));
  assert.equal(siguienteFotograma(0), 1);
  assert.equal(siguienteFotograma(4), 5);
  assert.equal(siguienteFotograma(5), null);
});
