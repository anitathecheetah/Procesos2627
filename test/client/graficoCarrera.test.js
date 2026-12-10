// Cálculos del gráfico «Carrera» (retraso respecto al líder tras cada segmento). No usa DOM.
import test from "node:test";
import assert from "node:assert/strict";
import { construirSplits } from "../../client/js/segmentos.js";
import { conTodosLosParciales, acumulados, retrasosPorSegmento, posicionesPorSegmento, marcasDePosicion, marcasDeRetraso, estaResaltada, clubesDe, tonoDeSerie, tipoDeSegmento, separarEtiquetas, etiquetaSerie, marcasEnRango, PASOS_TIEMPO, PASOS_PUESTO } from "../../client/js/graficoCarrera.js";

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

test("el puesto tras cada segmento sale de los tiempos acumulados y el 1 es el más rápido", () => {
  const p = Object.fromEntries(posicionesPorSegmento(splits).map((s) => [s.nombre, s.puestos]));
  // Acumulados — Ana: 600, 630, 2530, 2555, 3635; Beto: 540, 560, 2510, 2540, 3640; Carla: 600, 625, 2525, 2545, 3745
  assert.deepEqual(p.Beto, [1, 1, 1, 1, 2]);
  assert.deepEqual(p.Ana, [2, 3, 3, 3, 1]);
  assert.deepEqual(p.Carla, [2, 2, 2, 2, 3]);
});

test("con empate en el tiempo acumulado los dos tienen el mismo puesto y el siguiente se salta", () => {
  const e = construirSplits([
    f("1", "Ana", [600, 30, 1900, 25, 1080]),
    f("2", "Beto", [600, 30, 1900, 25, 1080]),
    f("3", "Carla", [700, 30, 1900, 25, 1080]),
  ]);
  assert.deepEqual(posicionesPorSegmento(e).map((s) => s.puestos[0]), [1, 1, 3]);
});

test("las posiciones dejan fuera a quien no tiene los cinco parciales y respetan el orden de entrada", () => {
  const r = posicionesPorSegmento(splits);
  assert.deepEqual(r.map((s) => s.nombre), ["Ana", "Beto", "Carla"]);
  assert.equal(r.every((s) => s.puestos.length === 5), true);
  assert.deepEqual(posicionesPorSegmento([]), []);
});

test("cada puesto está entre 1 y el número de atletas y siempre hay alguien en el 1 en cada segmento", () => {
  const r = posicionesPorSegmento(splits);
  for (let i = 0; i < 5; i++) {
    const puestos = r.map((s) => s.puestos[i]);
    assert.ok(puestos.every((p) => p >= 1 && p <= r.length));
    assert.ok(puestos.includes(1));
  }
});

test("las marcas del eje de posiciones empiezan en el 1, siguen con pasos redondos y son como mucho 11", () => {
  assert.deepEqual(marcasDePosicion(2), { marcas: [1, 2], tope: 2 });
  assert.deepEqual(marcasDePosicion(6).marcas, [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(marcasDePosicion(11).marcas, [1, 2, 4, 6, 8, 10]);
  assert.deepEqual(marcasDePosicion(20).marcas, [1, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20]);
  assert.deepEqual(marcasDePosicion(37).marcas, [1, 5, 10, 15, 20, 25, 30, 35]);
  assert.deepEqual(marcasDePosicion(120).marcas, [1, 20, 40, 60, 80, 100, 120]);
  for (const n of [2, 3, 10, 11, 25, 51, 120, 300, 1000]) {
    const { marcas, tope } = marcasDePosicion(n);
    assert.equal(marcas[0], 1);
    assert.equal(tope, n);
    assert.ok(marcas.length <= 11, `${n}: ${marcas.length} marcas`);
    assert.ok(marcas.every((m) => m >= 1 && m <= n));
    assert.deepEqual([...marcas].sort((a, b) => a - b), marcas);
  }
});

test("se pueden resaltar varios atletas a la vez y un club se suma a los elegidos", () => {
  const ana = { id: "1", club: "Norte" }, beto = { id: "2", club: "Sur" }, carla = { id: "3", club: "Este" };
  assert.deepEqual([ana, beto, carla].map((s) => estaResaltada(s, { atletaIds: ["1", "3"] })), [true, false, true]);
  assert.deepEqual([ana, beto, carla].map((s) => estaResaltada(s, { atletaIds: ["3"], club: "Sur" })), [false, true, true]);
  assert.equal(estaResaltada(ana, { atletaIds: [] }), false);
});

test("cada atleta tiene un tono distinto y estable según su posición", () => {
  const tonos = Array.from({ length: 40 }, (_, i) => tonoDeSerie(i));
  assert.equal(new Set(tonos).size, 40);
  assert.ok(tonos.every((t) => t >= 0 && t < 360));
  assert.equal(tonoDeSerie(7), tonoDeSerie(7));
  for (let i = 1; i < 12; i++) assert.ok(Math.abs(tonoDeSerie(i) - tonoDeSerie(i - 1)) > 20, `vecinos ${i - 1} y ${i}`);
});

test("el tipo de segmento sale de su nombre en triatlón y en duatlón", () => {
  assert.deepEqual(["Natación", "T1", "Bici", "T2", "Carrera"].map(tipoDeSegmento), ["nado", "transicion", "bici", "transicion", "carrera"]);
  assert.deepEqual(["Carrera 1", "T1", "Bici", "T2", "Carrera 2"].map(tipoDeSegmento), ["carrera", "transicion", "bici", "transicion", "carrera"]);
});

test("las etiquetas del extremo no se pisan, conservan su orden y no salen del gráfico", () => {
  const r = separarEtiquetas([100, 102, 101, 300, 5], 14, 10, 320);
  const ordenadas = [...r].sort((a, b) => a - b);
  for (let i = 1; i < ordenadas.length; i++) assert.ok(ordenadas[i] - ordenadas[i - 1] >= 14 - 1e-9);
  assert.ok(r.every((y) => y >= 10 && y <= 320));
  assert.ok(r[4] < r[0] && r[0] < r[2] && r[2] < r[1] && r[1] < r[3]);
  assert.deepEqual(separarEtiquetas([50, 200], 14, 10, 320), [50, 200]);
  assert.deepEqual(separarEtiquetas([], 14, 10, 320), []);
});

test("las marcas de un tramo ampliado cubren el rango con pasos redondos y como mucho 9 marcas", () => {
  assert.deepEqual(marcasEnRango(12, 27, PASOS_TIEMPO), { marcas: [12, 14, 16, 18, 20, 22, 24, 26, 28], minimo: 12, tope: 28 });
  assert.deepEqual(marcasEnRango(0, 100, PASOS_TIEMPO), { marcas: [0, 15, 30, 45, 60, 75, 90, 105], minimo: 0, tope: 105 });
  assert.deepEqual(marcasEnRango(7, 7, PASOS_TIEMPO), { marcas: [7, 8], minimo: 7, tope: 8 });
  assert.deepEqual(marcasEnRango(3, 7, PASOS_PUESTO), { marcas: [3, 4, 5, 6, 7], minimo: 3, tope: 7 });
  for (const [bajo, alto] of [[0, 5], [12, 27], [0, 1500], [40, 41], [7, 7], [1, 300]]) {
    const { marcas, minimo, tope } = marcasEnRango(bajo, alto, PASOS_TIEMPO);
    assert.ok(minimo <= bajo && tope >= alto && tope > minimo, `${bajo}-${alto}`);
    assert.ok(marcas.length <= 10, `${bajo}-${alto}: ${marcas.length}`);
    assert.equal(marcas[0], minimo);
    assert.equal(marcas.at(-1), tope);
  }
});

test("las series llevan el puesto final y la etiqueta es «2. Nombre»", () => {
  const clas = [{ ...f("1", "Ana", [600, 30, 1900, 25, 1080]), posicion: 2 }, { ...f("2", "Beto", [540, 20, 1950, 30, 1100]), posicion: 1 }];
  const s = construirSplits(clas);
  assert.deepEqual(retrasosPorSegmento(s).map((x) => etiquetaSerie(x)), ["2. Ana", "1. Beto"]);
  assert.deepEqual(posicionesPorSegmento(s).map((x) => x.posicion), [2, 1]);
  assert.equal(etiquetaSerie({ nombre: "Sin puesto", posicion: null }), "Sin puesto");
  assert.equal(etiquetaSerie({ nombre: "Sin puesto" }), "Sin puesto");
});
