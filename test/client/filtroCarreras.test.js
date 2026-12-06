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

test("filtrosDeHash lee deporte, año y texto de la dirección", () => {
  assert.deepEqual(filtrosDeHash("#/carreras?deporte=duatlon&anio=2026"), { deporte: "duatlon", anio: "2026", texto: "" });
  assert.deepEqual(filtrosDeHash("#/carreras?anio=2025&q=%C3%81guilas"), { deporte: "", anio: "2025", texto: "Águilas" });
  assert.deepEqual(filtrosDeHash("#/carreras"), { deporte: "", anio: "", texto: "" });
  assert.deepEqual(filtrosDeHash(undefined), { deporte: "", anio: "", texto: "" });
});

test("ERROR: filtrosDeHash ignora un deporte desconocido o un año que no tiene 4 cifras", () => {
  assert.deepEqual(filtrosDeHash("#/carreras?deporte=natacion&anio=26"), { deporte: "", anio: "", texto: "" });
  assert.deepEqual(filtrosDeHash("#/carreras?deporte=<script>&anio=2026abc"), { deporte: "", anio: "", texto: "" });
});

test("hashDeCarreras y filtrosDeHash son inversas; sin filtros la dirección queda limpia", () => {
  for (const f of [{ deporte: "triatlon", anio: "2026", texto: "" }, { deporte: "duatlon", anio: "", texto: "águilas 2" }, { deporte: "", anio: "2025", texto: "" }, { deporte: "", anio: "", texto: "" }]) {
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

test("filtrarCarreras por texto: todas las palabras, sin mayúsculas ni tildes, en nombre o categoría", () => {
  const p = [
    { id: "a", nombre: "Clasificatorio Duatlón Águilas", categoria: "Élite masculino", deporte: "duatlon", fecha: "2026-02-01" },
    { id: "b", nombre: "Cáceres Duatlón", categoria: "Élite femenino", deporte: "duatlon", fecha: "2026-02-28" },
  ];
  assert.deepEqual(filtrarCarreras(p, { texto: "aguilas" }).map((x) => x.id), ["a"]);
  assert.deepEqual(filtrarCarreras(p, { texto: "DUATLON elite" }).map((x) => x.id), ["a", "b"]);
  assert.deepEqual(filtrarCarreras(p, { texto: "femenino caceres" }).map((x) => x.id), ["b"]);
  assert.deepEqual(filtrarCarreras(p, { texto: "soria" }), []);
  assert.equal(filtrarCarreras(p, { texto: "   " }).length, 2);
});

test("el panel Carreras busca carreras y no atletas; el de Rankings busca atletas", () => {
  const carreras = html.slice(html.indexOf('data-seccion="carreras"'), html.indexOf('data-seccion="cuenta"'));
  const rankings = html.slice(html.indexOf('data-seccion="rankings"'), html.indexOf('data-seccion="prediccion"'));
  assert.match(carreras, /id="filtro-texto"/);
  assert.doesNotMatch(carreras, /form-buscar|lista-atletas/);
  assert.match(rankings, /id="form-buscar-atleta"/);
  assert.match(rankings, /id="lista-atletas"/);
});
