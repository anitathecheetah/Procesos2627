import test from "node:test";
import assert from "node:assert/strict";
import { textoDiferencia, nombreCategoria } from "../../client/js/liga.js";
import { resumenLiga } from "../../client/js/datosAdmin.js";

test("textoDiferencia: sube, baja, igual y sin dato", () => {
  assert.equal(textoDiferencia(2), "▲ 2 puestos más en la liga");
  assert.equal(textoDiferencia(1), "▲ 1 puesto más en la liga");
  assert.equal(textoDiferencia(-3), "▼ 3 puestos menos en la liga");
  assert.equal(textoDiferencia(-1), "▼ 1 puesto menos en la liga");
  assert.equal(textoDiferencia(0), "= igual");
  assert.equal(textoDiferencia(null), "—");
});

test("resumenLiga cuenta los equipos y avisa de los clubes que no están en el sistema", () => {
  assert.equal(resumenLiga({ temporada: "2026", equipos: 1, sinCoincidencia: [] }), "Liga 2026 importada: 1 equipo.");
  assert.match(resumenLiga({ temporada: "2026", equipos: 3, sinCoincidencia: ["Club A"] }), /3 equipos\..*Club A/);
});

test("nombreCategoria da el texto de cada categoría y vacío si no se conoce", () => {
  assert.equal(nombreCategoria("1M"), "1ª División masculina");
  assert.equal(nombreCategoria("2F"), "2ª División femenina");
  assert.equal(nombreCategoria("9X"), "");
  assert.equal(nombreCategoria(""), "");
});
