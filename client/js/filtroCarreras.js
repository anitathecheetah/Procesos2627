// Filtros del panel Carreras (deporte y año) y su paso a la dirección (#/carreras?deporte=duatlon&anio=2026).
// Sin DOM: se puede probar con node:test.
const DEPORTES = ["duatlon", "triatlon"];

export const anioDe = (prueba) => String(prueba.fecha ?? "").slice(0, 4);

// Años con alguna carrera, del más reciente al más antiguo y sin repetir.
export function aniosDisponibles(pruebas) {
  return [...new Set(pruebas.map(anioDe).filter((a) => /^\d{4}$/.test(a)))].sort().reverse();
}

const palabras = (texto) => String(texto ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);

// deporte, anio y texto vacíos no filtran. El texto busca todas sus palabras en el nombre o la categoría de la carrera,
// sin importar mayúsculas ni tildes. No cambia el orden ni modifica la lista original.
export function filtrarCarreras(pruebas, { deporte = "", anio = "", texto = "" } = {}) {
  const buscadas = palabras(texto);
  return pruebas.filter((p) => {
    if ((deporte && p.deporte !== deporte) || (anio && anioDe(p) !== anio)) return false;
    if (!buscadas.length) return true;
    const propias = palabras(`${p.nombre} ${p.categoria ?? ""}`).join(" ");
    return buscadas.every((w) => propias.includes(w));
  });
}

// Filtros que lleva una dirección. Lo que no es un deporte conocido o un año de 4 cifras se ignora.
export function filtrosDeHash(hash) {
  const consulta = String(hash ?? "").split("?")[1] ?? "";
  const parametros = new URLSearchParams(consulta.split("#")[0]);
  const deporte = parametros.get("deporte") ?? "";
  const anio = parametros.get("anio") ?? "";
  const texto = (parametros.get("q") ?? "").trim().slice(0, 80);
  return { deporte: DEPORTES.includes(deporte) ? deporte : "", anio: /^\d{4}$/.test(anio) ? anio : "", texto };
}

// Dirección de la sección Carreras con los filtros activos; sin filtros, la dirección limpia.
export function hashDeCarreras({ deporte = "", anio = "", texto = "" } = {}) {
  const parametros = new URLSearchParams();
  if (deporte) parametros.set("deporte", deporte);
  if (anio) parametros.set("anio", anio);
  if (texto.trim()) parametros.set("q", texto.trim().slice(0, 80));
  const consulta = parametros.toString();
  return consulta ? `#/carreras?${consulta}` : "#/carreras";
}

export const textoParticipantes = (n) => `${n} participante${n === 1 ? "" : "s"}`;
