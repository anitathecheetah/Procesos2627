import test from "node:test";
import assert from "node:assert/strict";
import { BANDERAS, banderaDe, ANCHO_BANDERA, ALTO_BANDERA } from "../../client/js/banderasComunidad.js";
import { COMUNIDADES } from "../../server/logic/catalogos.js";

test("hay una bandera para cada comunidad del catálogo y ninguna de más", () => {
  assert.deepEqual(Object.keys(BANDERAS).sort(), COMUNIDADES.map((c) => c.nombre).sort());
});

test("todas las formas son válidas y caben en la bandera", () => {
  const color = /^#[0-9a-f]{6}$/i;
  for (const [nombre, formas] of Object.entries(BANDERAS)) {
    assert.ok(formas.length >= 1, nombre);
    for (const f of formas) {
      assert.match(f.fill, color, nombre);
      if (f.t === "rect") {
        assert.ok(f.x >= 0 && f.y >= 0 && f.x + f.w <= ANCHO_BANDERA + 0.1 && f.y + f.h <= ALTO_BANDERA + 0.1, `${nombre} rect`);
      } else if (f.t === "poly") {
        const pares = f.points.trim().split(/\s+/).map((p) => p.split(",").map(Number));
        assert.ok(pares.length >= 3 && pares.every(([x, y]) => x >= -0.01 && y >= -0.01 && x <= ANCHO_BANDERA + 0.01 && y <= ALTO_BANDERA + 0.01), `${nombre} poly`);
      } else if (f.t === "circ") {
        assert.ok(f.cx - f.r >= 0 && f.cy - f.r >= 0 && f.cx + f.r <= ANCHO_BANDERA && f.cy + f.r <= ALTO_BANDERA, `${nombre} circ`);
      } else assert.fail(`${nombre}: forma desconocida ${f.t}`);
    }
  }
});

test("la bandera de Madrid tiene fondo carmesí y 7 estrellas; la del País Vasco, la cruz blanca sobre el aspa verde", () => {
  assert.equal(BANDERAS["Comunidad de Madrid"].filter((f) => f.t === "poly").length, 7);
  assert.equal(BANDERAS["País Vasco"][0].fill.toLowerCase(), "#c8102e");
  assert.equal(BANDERAS["País Vasco"].at(-1).fill, "#ffffff");
});

test("banderaDe devuelve null para una comunidad desconocida", () => {
  assert.equal(banderaDe("Atlántida"), null);
  assert.ok(banderaDe("Galicia"));
});
