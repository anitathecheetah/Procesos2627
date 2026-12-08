// Cálculos del gráfico «Carrera»: cuánto lleva de retraso cada atleta respecto al líder al terminar cada segmento.
// Sin DOM, para poder probarlo con node:test. Recibe las filas de construirSplits (segmentos.js).
import { SEGMENTOS } from "./segmentos.js";

// Quien no tiene los cinco parciales válidos no se puede seguir en el gráfico y se queda fuera.
export function conTodosLosParciales(splits) {
  return splits.filter((f) => f.tiempos.length === SEGMENTOS && f.tiempos.every((t) => t !== null));
}

// Tiempo acumulado al terminar cada segmento: [{ id, nombre, club, acumulados[5] }].
export function acumulados(splits) {
  return conTodosLosParciales(splits).map((f) => {
    let suma = 0;
    return { id: f.id, nombre: f.nombre, club: f.club, acumulados: f.tiempos.map((t) => (suma += t)) };
  });
}

// Retraso respecto al líder (el menor tiempo acumulado) tras cada segmento. El líder va cambiando de un
// segmento a otro, así que cada atleta tiene 0 en los segmentos donde iba primero.
// Devuelve [{ id, nombre, club, retrasos[5] }] en el mismo orden que recibe.
export function retrasosPorSegmento(splits) {
  const series = acumulados(splits);
  const lideres = Array.from({ length: SEGMENTOS }, (_, i) => Math.min(...series.map((s) => s.acumulados[i])));
  return series.map((s) => ({ id: s.id, nombre: s.nombre, club: s.club, retrasos: s.acumulados.map((a, i) => a - lideres[i]) }));
}

const PASOS = [10, 30, 60, 120, 300, 600, 1200, 1800, 3600];

// Marcas del eje vertical (segundos) con un paso «redondo» y como mucho 6 marcas por encima de cero.
// tope es la última marca, siempre ≥ máximo, para que ninguna línea se salga del gráfico.
export function marcasDeRetraso(maximo) {
  const paso = PASOS.find((p) => maximo / p <= 6) ?? Math.ceil(maximo / 6 / 3600) * 3600;
  const cuantas = Math.max(1, Math.ceil(maximo / paso));
  const marcas = Array.from({ length: cuantas + 1 }, (_, i) => i * paso);
  return { marcas, tope: marcas.at(-1) };
}

// ¿Está resaltada esta serie? seleccion: { atletaId?, club? }. Sin selección no hay nada resaltado.
export function estaResaltada(serie, seleccion = {}) {
  if (seleccion.atletaId) return serie.id === seleccion.atletaId;
  if (seleccion.club) return serie.club === seleccion.club;
  return false;
}

// Clubes distintos (sin vacíos) de las series, por orden alfabético.
export function clubesDe(series) {
  return [...new Set(series.map((s) => s.club).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es"));
}
