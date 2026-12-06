import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { proximaParaInicio, topDelRanking, ultimasPruebas, atletaDeHash, hashDeBusqueda } from "../../client/js/resumenInicio.js";
import { VACIOS } from "../../client/js/vacios.js";

const html = readFileSync(new URL("../../client/index.html", import.meta.url), "utf8");

const carreras = [
  { id: "a", nombre: "Lejana", estado: "abierta", diasRestantes: 30, apuntado: false },
  { id: "b", nombre: "Cercana", estado: "abierta", diasRestantes: 5, apuntado: false },
  { id: "c", nombre: "Mía", estado: "abierta", diasRestantes: 12, apuntado: true },
  { id: "d", nombre: "Pasada", estado: "cerrada", diasRestantes: -3, apuntado: true },
];

test("sin sesión se muestra la carrera abierta más próxima, que no es «propia»", () => {
  const r = proximaParaInicio(carreras, false);
  assert.equal(r.carrera.id, "b");
  assert.equal(r.propia, false);
});

test("con sesión y apuntada, se muestra la suya aunque haya otra más cercana", () => {
  const r = proximaParaInicio(carreras, true);
  assert.equal(r.carrera.id, "c");
  assert.equal(r.propia, true);
});

test("con sesión pero sin estar apuntada se muestra la más próxima", () => {
  const r = proximaParaInicio(carreras.map((c) => ({ ...c, apuntado: false })), true);
  assert.deepEqual([r.carrera.id, r.propia], ["b", false]);
});

test("no cuentan las carreras ya pasadas o cerradas; sin ninguna por venir devuelve null", () => {
  assert.equal(proximaParaInicio([carreras[3]], true), null);
  assert.equal(proximaParaInicio([], false), null);
  assert.equal(proximaParaInicio([{ id: "x", estado: "cerrada", diasRestantes: 2, apuntado: false }], false), null);
});

test("topDelRanking devuelve los 5 primeros sin modificar la lista, y vacío si no hay lista", () => {
  const filas = Array.from({ length: 8 }, (_, i) => ({ posicion: i + 1 }));
  assert.deepEqual(topDelRanking(filas).map((f) => f.posicion), [1, 2, 3, 4, 5]);
  assert.equal(filas.length, 8);
  assert.deepEqual(topDelRanking(filas, 2).length, 2);
  assert.deepEqual(topDelRanking(undefined), []);
});

test("ultimasPruebas: las más recientes primero, con fechas iguales conserva el orden y no toca la lista", () => {
  const pruebas = [
    { id: "1", fecha: "2026-03-01" }, { id: "2", fecha: "2026-06-10" }, { id: "3", fecha: "2026-06-10" },
    { id: "4", fecha: "2025-12-01" }, { id: "5" },
  ];
  assert.deepEqual(ultimasPruebas(pruebas).map((p) => p.id), ["2", "3", "1"]);
  assert.deepEqual(ultimasPruebas(pruebas, 10).map((p) => p.id), ["2", "3", "1", "4", "5"]);
  assert.equal(pruebas[0].id, "1");
  assert.deepEqual(ultimasPruebas([]), []);
});

test("atletaDeHash y hashDeBusqueda: ida y vuelta, y se ignora lo que no es una búsqueda", () => {
  assert.equal(atletaDeHash(hashDeBusqueda("García Pérez")), "García Pérez");
  assert.equal(atletaDeHash(hashDeBusqueda("  Ana & Co ")), "Ana & Co");
  assert.equal(atletaDeHash("#/rankings"), "");
  assert.equal(atletaDeHash("#/rankings?atleta=a"), "");
  assert.match(hashDeBusqueda("Ana"), /^#\/rankings\?atleta=/);
  assert.equal(atletaDeHash(undefined), "");
  assert.equal(atletaDeHash(hashDeBusqueda("x".repeat(200))).length, 80);
});

test("el panel Inicio tiene la próxima carrera, el buscador, los dos rankings y las últimas carreras", () => {
  const inicio = html.slice(html.indexOf('data-seccion="inicio"'), html.indexOf('data-seccion="admin"'));
  for (const id of ["inicio-proxima", "form-inicio-buscar", "inicio-top-triatlon", "inicio-top-duatlon", "inicio-ultimas"]) {
    assert.match(inicio, new RegExp(`id="${id}"`), id);
  }
});

test("los estados vacíos que usa Inicio existen y llevan a una sección", () => {
  for (const v of [VACIOS.convocatorias, VACIOS.pruebas, VACIOS.rankingAtletas]) {
    assert.ok(v.mensaje && v.accion.seccion);
  }
});
