import test from "node:test";
import assert from "node:assert/strict";
import { nombreCompleto, nombresCoinciden, atletaCoincidente, inscripcionesDeCuenta, hashDeFicha, fichaDeHash } from "../../client/js/datosCuenta.js";

test("nombreCompleto usa el perfil y, sin él, el nombre de la cuenta", () => {
  assert.equal(nombreCompleto({ nombre: "Ana", apellidos: "García  López" }, { nombre: "x" }), "Ana García López");
  assert.equal(nombreCompleto({ nombre: "", apellidos: "" }, { nombre: " Ana Ruiz " }), "Ana Ruiz");
  assert.equal(nombreCompleto(null, null), "");
});

test("nombresCoinciden ignora el orden, las mayúsculas, las tildes y las comas", () => {
  assert.equal(nombresCoinciden("Ana García López", "GARCÍA LÓPEZ, ANA"), true);
  assert.equal(nombresCoinciden("Ana García López", "Ana García"), false);
  assert.equal(nombresCoinciden("Ana García López", "Ana García Pérez"), false);
  assert.equal(nombresCoinciden("Ana", "Ana"), false); // una sola palabra no identifica a nadie
});

test("atletaCoincidente solo devuelve un atleta si es el único con ese nombre", () => {
  const a = { id: "1", nombre: "GARCÍA LÓPEZ, ANA" };
  const b = { id: "2", nombre: "García López, Ana María" };
  assert.equal(atletaCoincidente("Ana García López", [a, b]).id, "1");
  assert.equal(atletaCoincidente("Ana García López", [a, { id: "3", nombre: "LOPEZ GARCIA ANA" }]), null);
  assert.equal(atletaCoincidente("Ana García López", []), null);
});

test("inscripcionesDeCuenta separa las carreras a las que va de las que están abiertas", () => {
  const c = [
    { id: "a", estado: "abierta", apuntado: true, diasRestantes: 9 },
    { id: "b", estado: "abierta", apuntado: false, diasRestantes: 3 },
    { id: "c", estado: "cerrada", apuntado: false, diasRestantes: 5 },
    { id: "d", estado: "abierta", apuntado: false, diasRestantes: -1 },
  ];
  const r = inscripcionesDeCuenta(c);
  assert.deepEqual(r.apuntadas.map((x) => x.id), ["a"]);
  assert.deepEqual(r.disponibles.map((x) => x.id), ["b"]);
});

test("hashDeFicha y fichaDeHash son inversas", () => {
  assert.equal(fichaDeHash(hashDeFicha("abc 1")), "abc 1");
  assert.equal(fichaDeHash("#/carreras?atleta=ana"), "");
  assert.equal(fichaDeHash(undefined), "");
});
