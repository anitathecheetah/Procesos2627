// Datos de «Mi perfil» que dependen de las carreras y de los atletas (PBI-50). Sin DOM, para poder probarlos.
const palabras = (texto) => String(texto ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);

// Nombre y apellidos de la persona; sin perfil se usa el nombre de la cuenta.
export const nombreCompleto = (perfil, usuario) => {
  const delPerfil = `${perfil?.nombre ?? ""} ${perfil?.apellidos ?? ""}`.trim().replace(/\s+/g, " ");
  return delPerfil || String(usuario?.nombre ?? "").trim();
};

// Dos nombres coinciden si tienen las mismas palabras, sin importar el orden ni las tildes
// («GARCÍA LÓPEZ, ANA» y «Ana García López» son la misma persona).
export function nombresCoinciden(a, b) {
  const x = palabras(a).sort();
  const y = palabras(b).sort();
  return x.length >= 2 && x.length === y.length && x.every((p, i) => p === y[i]);
}

// El atleta que se llama como la persona, o null si no hay ninguno o hay varios (no se adivina).
export function atletaCoincidente(nombre, atletas) {
  const coinciden = atletas.filter((a) => nombresCoinciden(nombre, a.nombre));
  return coinciden.length === 1 ? coinciden[0] : null;
}

// Para la tarjeta de inscripciones: a qué carreras va y en cuáles puede apuntarse todavía.
export function inscripcionesDeCuenta(carreras) {
  return {
    apuntadas: carreras.filter((c) => c.apuntado && Number.isInteger(c.diasRestantes) && c.diasRestantes >= 0).sort((a, b) => a.diasRestantes - b.diasRestantes),
    disponibles: carreras.filter((c) => c.estado === "abierta" && !c.apuntado && Number.isInteger(c.diasRestantes) && c.diasRestantes >= 0),
  };
}

// Enlace a la ficha de un atleta: #/carreras?ficha=<id>.
export const hashDeFicha = (id) => `#/carreras?ficha=${encodeURIComponent(String(id))}`;
export function fichaDeHash(hash) {
  const consulta = String(hash ?? "").split("?")[1] ?? "";
  return (new URLSearchParams(consulta.split("#")[0]).get("ficha") ?? "").trim().slice(0, 80);
}
