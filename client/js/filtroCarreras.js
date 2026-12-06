// Filtros del panel Carreras (deporte y año) y su paso a la dirección (#/carreras?deporte=duatlon&anio=2026).
// Sin DOM: se puede probar con node:test.
const DEPORTES = ["duatlon", "triatlon"];

export const anioDe = (prueba) => String(prueba.fecha ?? "").slice(0, 4);

// Años con alguna carrera, del más reciente al más antiguo y sin repetir.
export function aniosDisponibles(pruebas) {
  return [...new Set(pruebas.map(anioDe).filter((a) => /^\d{4}$/.test(a)))].sort().reverse();
}

// deporte y anio vacíos no filtran. No cambia el orden ni modifica la lista original.
export function filtrarCarreras(pruebas, { deporte = "", anio = "" } = {}) {
  return pruebas.filter((p) => (!deporte || p.deporte === deporte) && (!anio || anioDe(p) === anio));
}

// Filtros que lleva una dirección. Lo que no es un deporte conocido o un año de 4 cifras se ignora.
export function filtrosDeHash(hash) {
  const consulta = String(hash ?? "").split("?")[1] ?? "";
  const parametros = new URLSearchParams(consulta.split("#")[0]);
  const deporte = parametros.get("deporte") ?? "";
  const anio = parametros.get("anio") ?? "";
  return { deporte: DEPORTES.includes(deporte) ? deporte : "", anio: /^\d{4}$/.test(anio) ? anio : "" };
}

// Dirección de la sección Carreras con los filtros activos; sin filtros, la dirección limpia.
export function hashDeCarreras({ deporte = "", anio = "" } = {}) {
  const parametros = new URLSearchParams();
  if (deporte) parametros.set("deporte", deporte);
  if (anio) parametros.set("anio", anio);
  const texto = parametros.toString();
  return texto ? `#/carreras?${texto}` : "#/carreras";
}

export const textoParticipantes = (n) => `${n} participante${n === 1 ? "" : "s"}`;
