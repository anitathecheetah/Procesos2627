// Repetición animada de una carrera (PBI-36): orden de los atletas tras cada segmento. Sin DOM, para poder probarlo con node:test.
// Recibe la clasificación de la prueba (la misma que usan los demás gráficos) y devuelve un fotograma por momento:
// el 0 es la salida y el i (1..5) es el orden al terminar el segmento i.
import { SEGMENTOS } from "./segmentos.js";

const esTiempo = (t) => typeof t === "number" && Number.isFinite(t) && t > 0;

// Cuántos segmentos seguidos, desde la salida, tiene un atleta con tiempo válido. Un finalista con los cinco parciales
// llega a 5; quien abandonó, a los que tuviera antes de dejarlo. Un finalista con parciales incompletos (no se sabe cuál falta)
// no se puede seguir y no entra.
export function segmentosCompletados(fila) {
  if (!Array.isArray(fila.parciales)) return 0;
  if (fila.estado === "finalizado" && fila.parciales.length !== SEGMENTOS) return 0;
  if (fila.estado !== "finalizado" && fila.estado !== "dnf") return 0;
  let n = 0;
  while (n < SEGMENTOS && n < fila.parciales.length && esTiempo(fila.parciales[n])) n++;
  if (fila.estado === "finalizado" && n < SEGMENTOS) return 0;
  return n;
}

// Participantes que se pueden seguir: { id, nombre, club, dorsal, posicion, completados, acumulados[completados] }.
export function participantesRepeticion(clasificacion) {
  return clasificacion
    .map((f) => {
      const completados = segmentosCompletados(f);
      let suma = 0;
      return {
        id: f.atleta.id, nombre: f.atleta.nombre, club: f.club?.nombre ?? "", dorsal: f.dorsal ?? null, posicion: f.posicion ?? null,
        completados, acumulados: (f.parciales ?? []).slice(0, completados).map((t) => (suma += t)),
      };
    })
    .filter((p) => p.completados > 0);
}

const porNombre = (a, b) => a.nombre.localeCompare(b.nombre, "es");

// Fotogramas 0..5. Cada uno: { segmento, orden: [{ id, nombre, club, puesto, retraso }], abandonaron: [{ id, nombre }] }.
//  - En la salida (0) nadie tiene puesto ni retraso: se ordenan por dorsal y, sin dorsal, por nombre.
//  - Tras el segmento i, el orden es por tiempo acumulado; con empate comparten puesto (1, 1, 3) y se ordenan por nombre.
//  - Quien no tiene parcial en el segmento i (abandonó antes) desaparece en ese fotograma y se lista en `abandonaron`.
export function fotogramas(clasificacion) {
  const todos = participantesRepeticion(clasificacion);
  const marcas = [{
    segmento: 0,
    orden: [...todos].sort((a, b) => (Number(a.dorsal) || Infinity) - (Number(b.dorsal) || Infinity) || porNombre(a, b))
      .map((p) => ({ id: p.id, nombre: p.nombre, club: p.club, puesto: null, retraso: null })),
    abandonaron: [],
  }];
  for (let i = 1; i <= SEGMENTOS; i++) {
    const siguen = todos.filter((p) => p.completados >= i);
    const lider = Math.min(...siguen.map((p) => p.acumulados[i - 1]));
    const orden = siguen
      .map((p) => ({ p, t: p.acumulados[i - 1] }))
      .sort((a, b) => a.t - b.t || porNombre(a.p, b.p))
      .map(({ p, t }) => ({ id: p.id, nombre: p.nombre, club: p.club, puesto: 1 + siguen.filter((o) => o.acumulados[i - 1] < t).length, retraso: t - lider }));
    marcas.push({ segmento: i, orden, abandonaron: todos.filter((p) => p.completados === i - 1).sort(porNombre).map((p) => ({ id: p.id, nombre: p.nombre })) });
  }
  return marcas;
}

export const VELOCIDADES = [0.5, 1, 2, 4];
export const MS_POR_SEGMENTO = 2400;
export const msEntreFotogramas = (velocidad) => Math.round(MS_POR_SEGMENTO / (VELOCIDADES.includes(velocidad) ? velocidad : 1));

// Frase para el lector de pantalla y la leyenda al llegar a un fotograma. `nombres` son los 5 nombres de segmento.
export function describirFotograma(marca, nombres) {
  if (marca.segmento === 0) return `Salida: ${marca.orden.length} atletas.`;
  const frases = [];
  const primeros = marca.orden.filter((o) => o.puesto === 1);
  if (primeros.length) frases.push(`Tras ${nombres[marca.segmento - 1]} lidera ${primeros[0].nombre}${primeros.length > 1 ? ` y ${primeros.length - 1} más` : ""}.`);
  else frases.push(`Tras ${nombres[marca.segmento - 1]} no queda nadie en carrera.`);
  const n = marca.abandonaron.length;
  if (n) frases.push(`Abandona${n > 1 ? "n" : ""} ${marca.abandonaron.slice(0, 3).map((a) => a.nombre).join(", ")}${n > 3 ? ` y ${n - 3} más` : ""}.`);
  return frases.join(" ");
}

// Siguiente fotograma al reproducir: avanza de uno en uno y se para en el último (devuelve null al terminar).
export const siguienteFotograma = (actual, total = SEGMENTOS + 1) => (actual + 1 < total ? actual + 1 : null);
