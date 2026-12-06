// Datos del panel Inicio: qué carrera mostrar, el top de cada ranking y las últimas pruebas. Sin DOM, para poder probarlo.
import { proximaCarreraApuntada } from "./cuentaAtras.js";

// Con sesión y apuntada a alguna carrera, la suya («Tu próxima carrera»); si no, la abierta más próxima.
// Devuelve { carrera, propia } o null si no hay ninguna carrera por venir.
export function proximaParaInicio(carreras, haySesion) {
  const propia = haySesion ? proximaCarreraApuntada(carreras) : null;
  if (propia) return { carrera: propia, propia: true };
  const futuras = carreras
    .filter((c) => c.estado === "abierta" && Number.isInteger(c.diasRestantes) && c.diasRestantes >= 0)
    .sort((a, b) => a.diasRestantes - b.diasRestantes);
  return futuras.length ? { carrera: futuras[0], propia: false } : null;
}

export const topDelRanking = (filas, n = 5) => (Array.isArray(filas) ? filas.slice(0, n) : []);

// Las pruebas más recientes primero (por fecha ISO; a igual fecha se conserva el orden recibido). No modifica la lista.
export function ultimasPruebas(pruebas, n = 3) {
  return pruebas
    .map((p, i) => ({ p, i }))
    .sort((a, b) => String(b.p.fecha ?? "").localeCompare(String(a.p.fecha ?? "")) || a.i - b.i)
    .slice(0, n)
    .map(({ p }) => p);
}

// Texto de búsqueda de atleta que llega por la dirección (#/carreras?atleta=...). Menos de 2 letras no es una búsqueda.
export function atletaDeHash(hash) {
  const consulta = String(hash ?? "").split("?")[1] ?? "";
  const q = (new URLSearchParams(consulta.split("#")[0]).get("atleta") ?? "").trim().slice(0, 80);
  return q.length >= 2 ? q : "";
}

export const hashDeBusqueda = (q) => `#/carreras?atleta=${encodeURIComponent(String(q).trim().slice(0, 80))}`;
