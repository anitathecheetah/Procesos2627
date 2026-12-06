import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  anioDe, aniosDisponibles, filtrarCarreras, filtrosDeHash, hashDeCarreras, textoParticipantes,
} from "../../client/js/filtroCarreras.js";

const html = readFileSync(new URL("../../client/index.html", import.meta.url), "utf8");
const css = readFileSync(new URL("../../client/css/estilos.css", import.meta.url), "utf8");

const pruebas = [
  { id: "a", nombre: "Cáceres", deporte: "duatlon", fecha: "2026-03-14", participantes: 40 },
  { id: "b", nombre: "Banyoles", deporte: "triatlon", fecha: "2026-06-20", participantes: 1 },
  { id: "c", nombre: "Soria", deporte: "duatlon", fecha: "2025-11-02", participantes: 25 },
  { id: "d", nombre: "Sin fecha", deporte: "triatlon", participantes: 0 },
];

test("anioDe y aniosDisponibles: años distintos, del más reciente al más antiguo, ignorando fechas inválidas", () => {
  assert.equal(anioDe(pruebas[0]), "2026");
  assert.equal(anioDe(pruebas[3]), "");
  assert.deepEqual(aniosDisponibles(pruebas), ["2026", "2025"]);
  assert.deepEqual(aniosDisponibles([]), []);
});

test("filtrarCarreras: sin filtros devuelve todo; por deporte, por año y combinados", () => {
  assert.equal(filtrarCarreras(pruebas).length, 4);
  assert.deepEqual(filtrarCarreras(pruebas, { deporte: "duatlon" }).map((p) => p.id), ["a", "c"]);
  assert.deepEqual(filtrarCarreras(pruebas, { anio: "2026" }).map((p) => p.id), ["a", "b"]);
  assert.deepEqual(filtrarCarreras(pruebas, { deporte: "triatlon", anio: "2026" }).map((p) => p.id), ["b"]);
  assert.deepEqual(filtrarCarreras(pruebas, { deporte: "duatlon", anio: "2024" }), []);
});

test("filtrarCarreras no modifica la lista original ni su orden", () => {
  const copia = structuredClone(pruebas);
  filtrarCarreras(pruebas, { deporte: "duatlon" });
  assert.deepEqual(pruebas, copia);
});

test("filtrosDeHash lee deporte y año de la dirección", () => {
  assert.deepEqual(filtrosDeHash("#/carreras?deporte=duatlon&anio=2026"), { deporte: "duatlon", anio: "2026" });
  assert.deepEqual(filtrosDeHash("#/carreras?anio=2025"), { deporte: "", anio: "2025" });
  assert.deepEqual(filtrosDeHash("#/carreras"), { deporte: "", anio: "" });
  assert.deepEqual(filtrosDeHash(undefined), { deporte: "", anio: "" });
});

test("ERROR: filtrosDeHash ignora un deporte desconocido o un año que no tiene 4 cifras", () => {
  assert.deepEqual(filtrosDeHash("#/carreras?deporte=natacion&anio=26"), { deporte: "", anio: "" });
  assert.deepEqual(filtrosDeHash("#/carreras?deporte=<script>&anio=2026abc"), { deporte: "", anio: "" });
});

test("hashDeCarreras y filtrosDeHash son inversas; sin filtros la dirección queda limpia", () => {
  for (const f of [{ deporte: "triatlon", anio: "2026" }, { deporte: "duatlon", anio: "" }, { deporte: "", anio: "2025" }, { deporte: "", anio: "" }]) {
    assert.deepEqual(filtrosDeHash(hashDeCarreras(f)), f);
  }
  assert.equal(hashDeCarreras({}), "#/carreras");
  assert.equal(hashDeCarreras({ deporte: "duatlon", anio: "2026" }), "#/carreras?deporte=duatlon&anio=2026");
});

test("textoParticipantes concuerda en singular y plural", () => {
  assert.equal(textoParticipantes(1), "1 participante");
  assert.equal(textoParticipantes(0), "0 participantes");
  assert.equal(textoParticipantes(40), "40 participantes");
});

test("la página tiene los filtros de deporte y año y la lista en tarjetas", () => {
  assert.match(html, /id="filtro-deporte"/);
  assert.match(html, /id="filtro-anio"/);
  assert.match(html, /id="lista-pruebas" class="tarjetas-carreras"/);
  assert.match(css, /\.tarjetas-carreras\s*\{[^}]*display:\s*grid/);
  assert.match(css, /\.tarjeta-carrera\s*\{[^}]*border-left:[^;]*var\(--deporte/);
});
