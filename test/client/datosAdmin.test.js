import test from "node:test";
import assert from "node:assert/strict";
import { problemaImportacion, consultaImportacion, resumenImportacion, resumenSanciones, resumenRecalculo } from "../../client/js/datosAdmin.js";

const valido = { idExterno: "123", nombre: "Duatlón de Águilas", deporte: "duatlon", fecha: "2026-03-08" };

test("problemaImportacion avisa del primer dato que falta", () => {
  assert.equal(problemaImportacion(valido, {}), "");
  assert.match(problemaImportacion(valido, null), /archivo/);
  assert.match(problemaImportacion({ ...valido, idExterno: " " }, {}), /identificador/);
  assert.match(problemaImportacion({ ...valido, nombre: "" }, {}), /nombre/);
  assert.match(problemaImportacion({ ...valido, deporte: "" }, {}), /deporte/);
  assert.match(problemaImportacion({ ...valido, fecha: "08/03/2026" }, {}), /AAAA-MM-DD/);
  assert.match(problemaImportacion({ ...valido, fecha: "2026-13-45" }, {}), /AAAA-MM-DD/);
});

test("consultaImportacion omite lo vacío y escapa el texto", () => {
  const q = new URLSearchParams(consultaImportacion({ ...valido, nombre: " Águilas & Más ", sexo: "", categoria: "Élite" }));
  assert.equal(q.get("nombre"), "Águilas & Más");
  assert.equal(q.get("categoria"), "Élite");
  assert.equal(q.has("sexo"), false);
  assert.equal(q.has("soloMayores"), false);
});

test("consultaImportacion solo envía soloMayores cuando se permiten posibles menores", () => {
  assert.equal(new URLSearchParams(consultaImportacion({ ...valido, soloMayores: false })).get("soloMayores"), "false");
  assert.equal(new URLSearchParams(consultaImportacion({ ...valido, soloMayores: true })).has("soloMayores"), false);
});

test("resumenImportacion cuenta resultados y avisos con su plural", () => {
  assert.equal(resumenImportacion({ prueba: { nombre: "P" }, importados: 1, menoresExcluidos: 0, descartadas: [], revisar: [] }), "Importada «P»: 1 resultado.");
  assert.equal(
    resumenImportacion({ prueba: { nombre: "P" }, importados: 80, menoresExcluidos: 2, descartadas: [{}], revisar: [{}, {}] }),
    "Importada «P»: 80 resultados (2 posibles menores excluidos, 1 fila descartada, 2 resultados para revisar).");
});

test("resumenSanciones y resumenRecalculo", () => {
  assert.equal(resumenSanciones({ cargadas: 1, descalificados: 0 }), "1 sanción cargada, 0 descalificados.");
  assert.equal(resumenSanciones({ cargadas: 5, descalificados: 1 }), "5 sanciones cargadas, 1 descalificado.");
  assert.equal(resumenRecalculo({ pruebas: 12, atletas: 1 }), "Ranking recalculado: 12 pruebas y 1 atleta.");
});
