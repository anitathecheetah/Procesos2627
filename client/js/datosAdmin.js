// Textos y datos de las herramientas del panel Admin (PBI-51). Sin DOM, para poder probarlos con node:test.

const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

// Mensaje del primer problema que se puede detectar antes de enviar (el servidor valida todo de nuevo); "" si está bien.
export function problemaImportacion(datos, archivo) {
  if (!archivo) return "Elige primero el archivo Excel (.xlsx).";
  if (!String(datos.idExterno ?? "").trim()) return "Indica el identificador de la prueba en la federación.";
  if (!String(datos.nombre ?? "").trim()) return "Indica el nombre de la prueba.";
  if (!["duatlon", "triatlon"].includes(datos.deporte)) return "Elige el deporte.";
  if (!FECHA.test(String(datos.fecha ?? "")) || Number.isNaN(Date.parse(datos.fecha))) return "La fecha debe tener el formato AAAA-MM-DD.";
  return "";
}

// Datos de la prueba como query string. Lo vacío no se envía; los posibles menores solo se importan si se pide expresamente.
export function consultaImportacion(datos) {
  const consulta = new URLSearchParams();
  for (const campo of ["idExterno", "nombre", "deporte", "tipo", "fecha", "categoria", "sexo"]) {
    const valor = String(datos[campo] ?? "").trim();
    if (valor) consulta.set(campo, valor);
  }
  if (datos.soloMayores === false) consulta.set("soloMayores", "false");
  return consulta.toString();
}

// Frase con lo que ha pasado al importar: { prueba, importados, menoresExcluidos, descartadas, revisar }.
export function resumenImportacion(r) {
  const extra = [];
  if (r.menoresExcluidos) extra.push(plural(r.menoresExcluidos, "posible menor excluido", "posibles menores excluidos"));
  if (r.descartadas?.length) extra.push(plural(r.descartadas.length, "fila descartada", "filas descartadas"));
  if (r.revisar?.length) extra.push(`${plural(r.revisar.length, "resultado", "resultados")} para revisar`);
  return `Importada «${r.prueba.nombre}»: ${plural(r.importados, "resultado", "resultados")}${extra.length ? ` (${extra.join(", ")})` : ""}.`;
}

// { cargadas, descalificados }
export const resumenSanciones = (r) => `${plural(r.cargadas, "sanción cargada", "sanciones cargadas")}, ${plural(r.descalificados, "descalificado", "descalificados")}.`;

// { temporada, equipos, sinCoincidencia[] } al importar la clasificación por equipos de una liga.
export function resumenLiga(r) {
  const aviso = r.sinCoincidencia?.length ? ` Clubes que no están en el sistema (se muestran sin ranking de calidad): ${r.sinCoincidencia.join(", ")}.` : "";
  return `Liga ${r.temporada}${r.categoria ? ` (${r.categoria})` : ""} importada: ${plural(r.equipos, "equipo", "equipos")}.${aviso}`;
}

// { pruebas, atletas }
export const resumenRecalculo = (r) => `Ranking recalculado: ${plural(r.pruebas, "prueba", "pruebas")} y ${plural(r.atletas, "atleta", "atletas")}.`;
