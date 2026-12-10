import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { contraste, variablesRaiz } from "../helpers/contraste.js";
import { claseDeporte, nombreDeporte } from "../../client/js/deportes.js";
import { claseCambioElo } from "../../client/js/elo.js";

const css = readFileSync(new URL("../../client/css/estilos.css", import.meta.url), "utf8");
const v = variablesRaiz(css);

test("contraste: valores conocidos de WCAG", () => {
  assert.equal(Math.round(contraste("#000000", "#ffffff")), 21);
  assert.equal(contraste("#777777", "#777777"), 1);
});

test("hay variables para fondo, superficies, texto, acento, éxito, aviso y error", () => {
  for (const nombre of ["fondo", "superficie", "elevada", "borde", "texto", "suave", "acento", "exito", "aviso", "error"]) {
    assert.match(v[nombre] ?? "", /^#[0-9a-f]{6}$/i, `falta --${nombre}`);
  }
});

test("hay un color distinto por deporte y colores fijos de Elo y podio", () => {
  assert.match(v["deporte-triatlon"], /^#[0-9a-f]{6}$/i);
  assert.match(v["deporte-duatlon"], /^#[0-9a-f]{6}$/i);
  assert.notEqual(v["deporte-triatlon"], v["deporte-duatlon"]);
  assert.equal(v["elo-sube"], v.exito);
  assert.equal(v["elo-baja"], v.error);
  assert.notEqual(v["elo-sube"], v["elo-baja"]);
  assert.equal(new Set([v.oro, v.plata, v.bronce]).size, 3);
});

test("el texto y los botones cumplen WCAG AA (4.5:1) sobre fondo, tarjetas y superficies elevadas", () => {
  for (const fondo of ["fondo", "superficie", "elevada"]) {
    for (const texto of ["texto", "suave", "acento", "exito", "aviso", "error", "deporte-triatlon", "deporte-duatlon", "oro", "plata", "bronce"]) {
      const c = contraste(v[texto], v[fondo]);
      assert.ok(c >= 4.5, `--${texto} sobre --${fondo}: ${c.toFixed(2)}`);
    }
  }
  assert.ok(contraste(v["sobre-boton"], v.boton) >= 4.5, "texto del botón sobre el botón");
});

test("las tarjetas se distinguen del fondo por tono y por borde", () => {
  assert.ok(contraste(v.superficie, v.fondo) >= 1.1);
  assert.ok(contraste(v.borde, v.superficie) >= 1.5);
});

test("claseDeporte y nombreDeporte", () => {
  assert.equal(claseDeporte("triatlon"), "deporte-triatlon");
  assert.equal(claseDeporte("duatlon"), "deporte-duatlon");
  assert.equal(claseDeporte("ciclismo"), "");
  assert.equal(claseDeporte("constructor"), ""); // sin heredar del prototipo
  assert.equal(nombreDeporte("duatlon"), "Duatlón");
  assert.equal(nombreDeporte("ciclismo"), "ciclismo");
});

test("claseCambioElo: verde sube, rojo baja", () => {
  assert.equal(claseCambioElo(12), "elo-sube");
  assert.equal(claseCambioElo(-3), "elo-baja");
  assert.equal(claseCambioElo(0), "");
  assert.equal(claseCambioElo(undefined), "");
});

test("la hoja de estilos usa las clases que generan las vistas", () => {
  for (const clase of [".etiqueta-deporte", ".titulo-deporte", ".elo-sube", ".elo-baja", ".deporte-triatlon", ".deporte-duatlon"]) {
    assert.ok(css.includes(clase), `falta ${clase}`);
  }
});
