import test from "node:test";
import assert from "node:assert/strict";
import { parsearClasificacionEquipos, puntuarEquipos, crearServicioLiga, puntosSuperSprint, clasificarClubesSuperSprint } from "../../server/logic/liga.js";
import { crearServicioRanking } from "../../server/logic/ranking.js";
import { crearServicioImportacion } from "../../server/logic/importacion.js";
import { crearServicioDominio } from "../../server/logic/dominio.js";
import { crearColeccionMemoria } from "../../server/data/coleccionMemoria.js";
import { UNICOS_DOMINIO } from "../../server/data/indicesDominio.js";
import { ErrorLogica } from "../../server/logic/errores.js";
import { crearExcel, finalista } from "../helpers/excelSintetico.js";

const codigo = (c) => (e) => e.codigo === c;

test("parsearClasificacionEquipos lee puesto;club;puntos, ignora cabecera, comentarios y vacías, y ordena", () => {
  const r = parsearClasificacionEquipos("Puesto;Club;Puntos\n# comentario\n2;Club Dos;80,5\n\n1;Club Uno;100\n");
  assert.deepEqual(r, [{ puesto: 1, club: "Club Uno", puntos: 100 }, { puesto: 2, club: "Club Dos", puntos: 80.5 }]);
  assert.deepEqual(parsearClasificacionEquipos("1\tA\n2;B"), [{ puesto: 1, club: "A", puntos: null }, { puesto: 2, club: "B", puntos: null }]);
});

test("parsearClasificacionEquipos rechaza texto vacío, puestos o puntos inválidos, sin club y repetidos", () => {
  for (const malo of ["", "   ", 5, "0;A", "1.5;A", "1;", "1;A;-3", "1;A;x", "1;Club Uno\n2;club  uno", "# solo comentario"]) {
    assert.throws(() => parsearClasificacionEquipos(malo), codigo("DATOS_INVALIDOS"), String(malo));
  }
});

test("puntuarEquipos respeta los puntos dados y si no, da tantos como equipos superados + 1", () => {
  assert.deepEqual(puntuarEquipos([{ puesto: 1, club: "A", puntos: null }, { puesto: 2, club: "B", puntos: null }, { puesto: 3, club: "C", puntos: 7 }]).map((f) => f.puntos), [3, 2, 7]);
});

function preparar(esAdmin = true) {
  const repos = Object.fromEntries(Object.entries(UNICOS_DOMINIO).map(([n, u]) => [n, crearColeccionMemoria({ unicos: u })]));
  const usuarios = { async exigirAdministrador(id) {
    if (!id) throw new ErrorLogica("NO_AUTENTICADO", "Debes identificarte");
    if (!esAdmin) throw new ErrorLogica("PROHIBIDO", "Solo un administrador puede hacer esto");
  } };
  const importacion = crearServicioImportacion({ repos, dominio: crearServicioDominio(repos), usuarios });
  const ranking = crearServicioRanking({ repos, usuarios });
  return { repos, importacion, ranking, liga: crearServicioLiga({ repos, usuarios, ranking }) };
}
async function carrera({ repos, importacion, ranking }) {
  const filas = [
    finalista("Ana López", 1995, "Club Uno", 1, 1, "00:50:00"), finalista("Beto Ruiz", 1990, "Club Dos", 2, 2, "00:51:00"),
    finalista("Carla Sanz", 1992, "Club Tres", 3, 3, "00:52:00"),
  ];
  await importacion.importar("a", { idExterno: "1", nombre: "P1", deporte: "duatlon", fecha: "2026-02-01" }, await crearExcel(filas));
  await ranking.recalcular("a", "duatlon");
  return repos;
}

test("importar guarda la clasificación, avisa de los clubes desconocidos y sustituye la de la misma temporada", async () => {
  const p = preparar(); await carrera(p);
  const r = await p.liga.importar("a", "duatlon", { temporada: 2026, nombre: "Liga 2026", texto: "1;Club Tres\n2;club  uno\n3;Club Fantasma" });
  assert.deepEqual(r, { deporte: "duatlon", temporada: "2026", categoria: "", equipos: 3, sinCoincidencia: ["Club Fantasma"] });
  await p.liga.importar("a", "duatlon", { temporada: 2026, texto: "1;Club Uno" });
  assert.equal((await p.repos.ligas.listar()).length, 1);
  assert.equal((await p.liga.comparativa("duatlon")).filas.length, 1);
});

test("comparativa junta liga y calidad: puestos, puntos, Elo y diferencia", async () => {
  const p = preparar(); await carrera(p);
  await p.liga.importar("a", "duatlon", { temporada: 2026, texto: "1;Club Tres;50\n2;Club Uno;40\n3;Club Fantasma;30" });
  const c = await p.liga.comparativa("duatlon", { temporada: 2026 });
  assert.deepEqual(c.filas.map((f) => [f.club.nombre, f.puestoLiga, f.puntos, f.puestoCalidad, f.diferencia]), [
    ["Club Tres", 1, 50, 3, 2], ["Club Uno", 2, 40, 1, -1], ["Club Fantasma", 3, 30, null, null],
  ]);
  assert.equal(c.filas[2].rating, null);
  assert.ok(c.filas[0].rating > 0);
});

test("comparativa sin liga devuelve filas vacías; sin temporada usa la más reciente", async () => {
  const p = preparar(); await carrera(p);
  assert.deepEqual(await p.liga.comparativa("duatlon"), { deporte: "duatlon", temporada: null, categoria: "", categorias: [], nombre: "", filas: [] });
  await p.liga.importar("a", "duatlon", { temporada: 2025, texto: "1;Club Uno" });
  await p.liga.importar("a", "duatlon", { temporada: 2026, texto: "1;Club Dos" });
  assert.equal((await p.liga.comparativa("duatlon")).temporada, "2026");
});

test("importar exige ser administrador, deporte y temporada válidos", async () => {
  const sin = preparar(false);
  await assert.rejects(sin.liga.importar("u", "duatlon", { temporada: 2026, texto: "1;A" }), codigo("PROHIBIDO"));
  const p = preparar();
  await assert.rejects(p.liga.importar("a", "natacion", { temporada: 2026, texto: "1;A" }), codigo("DATOS_INVALIDOS"));
  await assert.rejects(p.liga.importar("a", "duatlon", { temporada: "26", texto: "1;A" }), codigo("DATOS_INVALIDOS"));
  await assert.rejects(p.liga.importar("a", "duatlon", { temporada: 2026, texto: "" }), codigo("DATOS_INVALIDOS"));
});

test("puntosSuperSprint: series de 30 a 1, final de 90 a 3 de 3 en 3, y 0 fuera de 1..30", () => {
  assert.deepEqual([1, 2, 30].map((p) => puntosSuperSprint("serie", p)), [30, 29, 1]);
  assert.deepEqual([1, 2, 3, 30].map((p) => puntosSuperSprint("final", p)), [90, 87, 84, 3]);
  assert.deepEqual([0, 31, 1.5, null].map((p) => puntosSuperSprint("serie", p)), [0, 0, 0, 0]);
  assert.throws(() => puntosSuperSprint("repesca", 1), codigo("DATOS_INVALIDOS"));
});

test("clasificarClubesSuperSprint suma los puntos de los deportistas y desempata por el mejor deportista", () => {
  const r = clasificarClubesSuperSprint([
    { fase: "serie", posicion: 1, atleta: "ana", club: "A" }, // 30
    { fase: "final", posicion: 3, atleta: "ana", club: "A" }, // 84 -> ana 114
    { fase: "serie", posicion: 2, atleta: "bea", club: "B" }, // 29
    { fase: "final", posicion: 1, atleta: "bea", club: "B" }, // 90 -> bea 119
    { fase: "serie", posicion: 5, atleta: "cris", club: "C" }, // 26
    { fase: "serie", posicion: 4, atleta: "dani", club: "C" }, // 27 -> C: 53
    { fase: "serie", posicion: 31, atleta: "eli", club: "D" }, // no puntúa
    { fase: "serie", posicion: 3, atleta: "fran", club: "" }, // sin club
  ]);
  assert.deepEqual(r.map((c) => [c.puesto, c.club, c.puntos]), [[1, "B", 119], [2, "A", 114], [3, "C", 53]]);
  const empate = clasificarClubesSuperSprint([
    { fase: "serie", posicion: 1, atleta: "a1", club: "A" }, { fase: "serie", posicion: 30, atleta: "a2", club: "A" }, // 31, mejor 30
    { fase: "serie", posicion: 15, atleta: "b1", club: "B" }, { fase: "serie", posicion: 16, atleta: "b2", club: "B" }, // 31, mejor 16
  ]);
  assert.deepEqual(empate.map((c) => c.club), ["A", "B"]);
});

test("las ligas se guardan por categoría y la comparativa usa el ranking de calidad del sexo de la categoría", async () => {
  const p = preparar(); await carrera(p);
  await p.liga.importar("a", "duatlon", { temporada: 2026, categoria: "1M", texto: "1;Club Uno;100" });
  await p.liga.importar("a", "duatlon", { temporada: 2026, categoria: "1F", texto: "1;Club Dos;100" });
  assert.equal((await p.repos.ligas.listar()).length, 2);
  const m = await p.liga.comparativa("duatlon", { categoria: "1M" });
  assert.deepEqual([m.categoria, m.categorias, m.filas.map((f) => f.club.nombre)], ["1M", ["1F", "1M"], ["Club Uno"]]);
  assert.equal((await p.liga.comparativa("duatlon")).categoria, "1F"); // sin pedir categoría, la primera
  await assert.rejects(p.liga.importar("a", "duatlon", { temporada: 2026, categoria: "9X", texto: "1;A" }), codigo("DATOS_INVALIDOS"));
  await assert.rejects(p.liga.comparativa("duatlon", { categoria: "9X" }), codigo("DATOS_INVALIDOS"));
});
