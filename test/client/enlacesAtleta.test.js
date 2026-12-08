import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { hashDeFicha, fichaDeHash } from "../../client/js/datosCuenta.js";

const leer = (f) => readFileSync(new URL(`../../client/js/${f}`, import.meta.url), "utf8");

test("la dirección del perfil de un atleta se puede leer de vuelta", () => {
  const id = "a b/c";
  assert.equal(fichaDeHash(hashDeFicha(id)), id);
});

test("las vistas que muestran atletas los enlazan a su perfil, y el perfil muestra el color del club y la bandera", () => {
  // Estas vistas no deben volver a pintar el nombre de un atleta como texto suelto.
  assert.match(leer("vistaRanking.js"), /enlaceAtleta\(f\.atleta\.nombre, f\.atleta\.id\)/);
  assert.match(leer("vistaRanking.js"), /enlaceAtleta\(m\.nombre, m\.id\)/);
  assert.match(leer("vistaInicio.js"), /enlaceAtleta\(f\.atleta\.nombre, f\.atleta\.id\)/);
  assert.match(leer("vistaPrediccion.js"), /enlaceAtleta\(f\.atleta\.nombre, f\.atleta\.id\)/);
  assert.match(leer("vistaGraficoCarrera.js"), /hashDeFicha\(s\.id\)/);
  const ficha = leer("vistaResultados.js");
  assert.match(ficha, /clubConColor\(r\.club\)/);
  assert.match(ficha, /comunidadConBandera\(r\.comunidad\)/);
});
