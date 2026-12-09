// Clasificación por equipos de una liga (PBI-20.3): se importa desde texto, se puntúa a los clubes y se compara
// con el ranking por calidad (media del Elo). La lectura del texto y los puntos son funciones puras.
import { ErrorLogica } from "./errores.js";
import { DEPORTES } from "./catalogos.js";
import { claveClub } from "./normalizacion.js";
import { conColores } from "./coloresClubes.js";

const MAX_EQUIPOS = 200;

// Lee una clasificación por equipos: una línea por club, "puesto;club;puntos" (separador ; o tabulador;
// el importador exige los puntos). Las líneas vacías o que empiezan por # se ignoran, y una primera línea de cabecera
// (puesto no numérico) también. Devuelve [{ puesto, club, puntos|null }] ordenadas por puesto.
export function parsearClasificacionEquipos(texto) {
  if (typeof texto !== "string" || !texto.trim()) throw new ErrorLogica("DATOS_INVALIDOS", "La clasificación por equipos está vacía");
  const filas = [];
  const vistos = new Set();
  texto.split(/\r?\n/).forEach((linea, i) => {
    if (!linea.trim() || linea.trim().startsWith("#")) return;
    const [puestoTxt, club = "", puntosTxt = ""] = linea.split(/[;\t]/).map((c) => c.trim());
    if (i === 0 && !/^\d+$/.test(puestoTxt) && filas.length === 0 && !/^\d/.test(puestoTxt)) return; // cabecera
    const puesto = Number(puestoTxt);
    if (!Number.isInteger(puesto) || puesto < 1) throw new ErrorLogica("DATOS_INVALIDOS", `Línea ${i + 1}: el puesto debe ser un entero mayor que 0`);
    if (!club) throw new ErrorLogica("DATOS_INVALIDOS", `Línea ${i + 1}: falta el nombre del club`);
    let puntos = null;
    if (puntosTxt !== "") {
      puntos = Number(puntosTxt.replace(",", "."));
      if (!Number.isFinite(puntos) || puntos < 0) throw new ErrorLogica("DATOS_INVALIDOS", `Línea ${i + 1}: los puntos deben ser un número no negativo`);
    }
    const clave = claveClub(club);
    if (vistos.has(clave)) throw new ErrorLogica("DATOS_INVALIDOS", `Línea ${i + 1}: el club «${club}» está repetido`);
    vistos.add(clave);
    filas.push({ puesto, club, puntos });
  });
  if (!filas.length) throw new ErrorLogica("DATOS_INVALIDOS", "La clasificación por equipos está vacía");
  if (filas.length > MAX_EQUIPOS) throw new ErrorLogica("DATOS_INVALIDOS", `Como máximo ${MAX_EQUIPOS} equipos`);
  return filas.sort((a, b) => a.puesto - b.puesto);
}

// Categorías de la liga: 1ª y 2ª División, masculina y femenina. Sin categoría ("") es una clasificación única.
export const CATEGORIAS_LIGA = Object.freeze({ "1M": "1ª División masculina", "1F": "1ª División femenina", "2M": "2ª División masculina", "2F": "2ª División femenina" });
const categoriaValida = (c) => {
  if (c === undefined || c === null || c === "") return "";
  if (!CATEGORIAS_LIGA[c]) throw new ErrorLogica("DATOS_INVALIDOS", `La categoría debe ser una de: ${Object.keys(CATEGORIAS_LIGA).join(", ")}`);
  return c;
};

export function crearServicioLiga({ repos, usuarios, ranking, log = { info() {} } }) {
  const exigirDeporte = (d) => {
    if (!DEPORTES.includes(d)) throw new ErrorLogica("DATOS_INVALIDOS", `El deporte debe ser uno de: ${DEPORTES.join(", ")}`);
  };
  const exigirTemporada = (t) => {
    if (!/^\d{4}$/.test(String(t ?? ""))) throw new ErrorLogica("DATOS_INVALIDOS", "La temporada debe ser un año de cuatro cifras");
    return String(t);
  };
  const clubDe = async (nombre) => repos.clubes.buscarUno({ clave: claveClub(nombre) });

  return {
    // Importa (o sustituye) la clasificación por equipos de un deporte y temporada. Solo administradores.
    // Los clubes que no están en el sistema se guardan igualmente por nombre y se avisan en `sinCoincidencia`.
    async importar(solicitanteId, deporte, { temporada, categoria, nombre = "", texto } = {}) {
      await usuarios.exigirAdministrador(solicitanteId);
      exigirDeporte(deporte);
      const anio = exigirTemporada(temporada);
      const cat = categoriaValida(categoria);
      const filas = parsearClasificacionEquipos(texto);
      const sinPuntos = filas.find((f) => f.puntos === null);
      if (sinPuntos) throw new ErrorLogica("DATOS_INVALIDOS", `Falta la puntuación del club «${sinPuntos.club}»: cada línea es puesto;club;puntos`);
      const guardadas = [];
      for (const f of filas) {
        const club = await clubDe(f.club);
        guardadas.push({ puesto: f.puesto, puntos: f.puntos, nombre: club?.nombre ?? f.club, clubId: club?.id ?? null });
      }
      const previa = await repos.ligas.buscarUno({ deporte, temporada: anio, categoria: cat });
      const liga = { id: previa?.id ?? `liga:${deporte}:${anio}:${cat}`, deporte, temporada: anio, categoria: cat, nombre: String(nombre).trim().slice(0, 100), filas: guardadas };
      if (previa) await repos.ligas.actualizar(liga); else await repos.ligas.crear(liga);
      log.info?.({ deporte, temporada: anio, equipos: guardadas.length }, "Clasificación por equipos importada");
      return { deporte, temporada: anio, categoria: cat, equipos: guardadas.length, sinCoincidencia: guardadas.filter((g) => !g.clubId).map((g) => g.nombre) };
    },

    // Ranking de liga junto al de calidad: una fila por club de la liga, con su puesto y puntos en la liga, y su
    // puesto y Elo medio en el ranking por calidad (null si el club no tiene ranking). `diferencia` = puesto de
    // calidad − puesto de liga (positivo: rinde en la liga por encima de lo que dice su calidad).
    async comparativa(deporte, { temporada, categoria } = {}) {
      exigirDeporte(deporte);
      const cat = categoriaValida(categoria);
      const ligas = await repos.ligas.listar({ deporte });
      const anio = temporada ? String(temporada) : [...ligas].sort((a, b) => b.temporada.localeCompare(a.temporada))[0]?.temporada ?? null;
      const delAnio = ligas.filter((l) => l.temporada === anio);
      const categorias = delAnio.map((l) => l.categoria).filter(Boolean).sort();
      // Sin categoría pedida: la clasificación única si existe y si no, la primera categoría.
      const liga = delAnio.find((l) => l.categoria === (cat || (delAnio.some((x) => !x.categoria) ? "" : categorias[0])));
      if (!liga) return { deporte, temporada: anio, categoria: cat, categorias, nombre: "", filas: [] };
      // Una categoría masculina/femenina se compara con el ranking por calidad de ese sexo.
      const sexo = liga.categoria ? liga.categoria.slice(-1) : undefined;
      const calidad = new Map((await ranking.rankingClubes(deporte, { tamano: 100, minAtletas: 1, sexo })).filas.map((f) => [f.club.id, f]));
      const filas = [];
      for (const g of liga.filas) {
        const c = g.clubId ? calidad.get(g.clubId) : null;
        filas.push({
          puestoLiga: g.puesto, puntos: g.puntos,
          club: g.clubId ? conColores({ id: g.clubId, nombre: g.nombre }) : { nombre: g.nombre },
          puestoCalidad: c?.posicion ?? null, rating: c?.rating ?? null,
          diferencia: c ? c.posicion - g.puesto : null,
        });
      }
      return { deporte, temporada: liga.temporada, categoria: liga.categoria, categorias, nombre: liga.nombre, filas };
    },
  };
}
