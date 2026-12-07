// Cálculos del gráfico «Carrera» (retraso respecto al líder tras cada segmento). No usa DOM.
import test from "node:test";
import assert from "node:assert/strict";
import { construirSplits } from "../../client/js/segmentos.js";
import { conTodosLosParciales, acumulados, retrasosPorSegmento, marcasDeRetraso, estaResaltada, clubesDe } from "../../client/js/graficoCarrera.js";

const f = (id, nombre, parciales, estado = "finalizado", club = "Norte") =>
  ({ estado, posicion: 1, parciales, tiempoTotal: parciales?.reduce((a, b) => a + b, 0) ?? 3000, dorsal: id, atleta: { id, nombre }, club: club ? { nombre: club } : null });
const clasificacion = [
  f("1", "Ana", [600, 30, 1900, 25, 1080]),
  f("2", "Beto", [540, 20, 1950, 30, 1100], "finalizado", "Sur"),
  f("3", "Carla", [600, 25, 1900, 20, 1200], "finalizado", null),
  f("4", "Dani", [560, 25], "dnf"),
  f("5", "Fran", null), // finalista sin parciales
];
const splits = construirSplits(clasificacion);

test("solo salen quienes tienen los cinco parciales", () => {
  assert.deepEqual(conTodosLosParciales(splits).map((s) => s.nombre), ["Ana", "Beto", "Carla"]);
});

test("el tiempo acumulado suma los segmentos hasta cada punto", () => {
  const ana = acumulados(splits).find((s) => s.nombre === "Ana");
  assert.deepEqual(ana.acumulados, [600, 630, 2530, 2555, 3635]);
});

test("el retraso se mide contra el mejor acumulado de cada segmento y el líder tiene 0", () => {
  const r = Object.fromEntries(retrasosPorSegmento(splits).map((s) => [s.nombre, s.retrasos]));
  // Acumulados — Ana: 600, 630, 2530, 2555, 3635; Beto: 540, 560, 2510, 2540, 3640; Carla: 600, 625, 2525, 2545, 3745
  assert.deepEqual(r.Beto, [0, 0, 0, 0, 5]);
  assert.deepEqual(r.Ana, [60, 70, 20, 15, 0]);
  assert.deepEqual(r.Carla, [60, 65, 15, 5, 110]);
  for (let i = 0; i < 5; i++) assert.equal(Math.min(...Object.values(r).map((x) => x[i])), 0);
});

test("los empates en cabeza tienen retraso 0 los dos", () => {
  const empate = construirSplits([f("1", "Ana", [100, 10, 200, 10, 100]), f("2", "Beto", [100, 10, 200, 10, 100])]);
  assert.deepEqual(retrasosPorSegmento(empate).map((s) => s.retrasos), [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0]]);
});

test("sin finalistas con todos los parciales no hay series", () => {
  assert.deepEqual(retrasosPorSegmento(construirSplits([f("4", "Dani", [560, 25], "dnf")])), []);
  assert.deepEqual(retrasosPorSegmento([]), []);
});

test("las marcas del eje llegan al máximo con pasos redondos y como mucho 6", () => {
  assert.deepEqual(marcasDeRetraso(110), { marcas: [0, 30, 60, 90, 120], tope: 120 });
  assert.deepEqual(marcasDeRetraso(0), { marcas: [0, 10], tope: 10 });
  for (const maximo of [1, 59, 61, 400, 2500, 20000]) {
    const { marcas, tope } = marcasDeRetraso(maximo);
    assert.ok(tope >= maximo, `el tope ${tope} cubre ${maximo}`);
    assert.ok(marcas.length - 1 <= 6, `marcas de ${maximo}: ${marcas.length - 1}`);
  }
});

test("se resalta un atleta, o todos los de un club, y sin selección ninguno", () => {
  const series = retrasosPorSegmento(splits);
  assert.deepEqual(series.filter((s) => estaResaltada(s, { atletaId: "2" })).map((s) => s.nombre), ["Beto"]);
  assert.deepEqual(series.filter((s) => estaResaltada(s, { club: "Norte" })).map((s) => s.nombre), ["Ana"]);
  assert.deepEqual(series.filter((s) => estaResaltada(s, {})), []);
  assert.deepEqual(series.filter((s) => estaResaltada(s)), []);
});

test("los clubes del selector no repiten ni incluyen atletas sin club", () => {
  assert.deepEqual(clubesDe(retrasosPorSegmento(splits)), ["Norte", "Sur"]);
});
