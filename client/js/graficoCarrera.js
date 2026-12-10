// Cálculos de los gráficos de la carrera: «Carrera» (retraso respecto al líder tras cada segmento) y «Posiciones» (puesto tras cada segmento).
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
    return { id: f.id, nombre: f.nombre, club: f.club, comunidad: f.comunidad, posicion: f.posicion ?? null, acumulados: f.tiempos.map((t) => (suma += t)) };
  });
}

// Retraso respecto al líder (el menor tiempo acumulado) tras cada segmento. El líder va cambiando de un
// segmento a otro, así que cada atleta tiene 0 en los segmentos donde iba primero.
// Devuelve [{ id, nombre, club, retrasos[5] }] en el mismo orden que recibe.
export function retrasosPorSegmento(splits) {
  const series = acumulados(splits);
  const lideres = Array.from({ length: SEGMENTOS }, (_, i) => Math.min(...series.map((s) => s.acumulados[i])));
  return series.map((s) => ({ id: s.id, nombre: s.nombre, club: s.club, comunidad: s.comunidad, posicion: s.posicion, retrasos: s.acumulados.map((a, i) => a - lideres[i]) }));
}

// Puesto de cada atleta tras cada segmento, según el tiempo acumulado. El 1 es el más rápido; con empate en el tiempo,
// los dos tienen el mismo puesto y el siguiente se salta (1, 1, 3). Devuelve [{ id, nombre, club, puestos[5] }].
export function posicionesPorSegmento(splits) {
  const series = acumulados(splits);
  return series.map((s) => ({
    id: s.id, nombre: s.nombre, club: s.club, comunidad: s.comunidad, posicion: s.posicion,
    puestos: s.acumulados.map((a, i) => 1 + series.filter((o) => o.acumulados[i] < a).length),
  }));
}

// Marcas del eje vertical del gráfico de posiciones: el puesto 1 y después múltiplos de un paso «redondo», con como mucho
// 10 marcas más la del 1. tope es el último puesto, para que la línea del último atleta no se salga del gráfico.
export function marcasDePosicion(atletas) {
  const paso = [1, 2, 5, 10, 20, 25, 50, 100].find((p) => atletas / p <= 10) ?? Math.ceil(atletas / 10);
  const marcas = [1];
  for (let m = paso; m <= atletas; m += paso) if (m > 1) marcas.push(m);
  return { marcas, tope: Math.max(2, atletas) };
}

// Marcas del eje para un tramo ampliado [bajo, alto]: múltiplos de un paso «redondo» (el menor de `pasos` con como mucho `maximo`
// marcas) que cubren todo el rango. minimo y tope son la primera y la última marca, para que ninguna línea se salga del gráfico.
export function marcasEnRango(bajo, alto, pasos, maximo = 8) {
  const amplitud = Math.max(alto - bajo, 0);
  const paso = pasos.find((p) => amplitud / p <= maximo) ?? Math.ceil(amplitud / maximo / pasos.at(-1)) * pasos.at(-1);
  let minimo = Math.floor(bajo / paso) * paso, tope = Math.ceil(alto / paso) * paso;
  if (tope === minimo) tope = minimo + paso; // todos iguales: un tramo con altura para poder dibujarlo
  const marcas = [];
  for (let m = minimo; m <= tope + 1e-9; m += paso) marcas.push(m);
  return { marcas, minimo, tope };
}

export const PASOS_TIEMPO = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 1200, 1800, 3600];
export const PASOS_PUESTO = [1, 2, 5, 10, 20, 50, 100];

const PASOS = [10, 30, 60, 120, 300, 600, 1200, 1800, 3600];

// Marcas del eje vertical (segundos) con un paso «redondo» y como mucho 6 marcas por encima de cero.
// tope es la última marca, siempre ≥ máximo, para que ninguna línea se salga del gráfico.
export function marcasDeRetraso(maximo) {
  const paso = PASOS.find((p) => maximo / p <= 6) ?? Math.ceil(maximo / 6 / 3600) * 3600;
  const cuantas = Math.max(1, Math.ceil(maximo / paso));
  const marcas = Array.from({ length: cuantas + 1 }, (_, i) => i * paso);
  return { marcas, tope: marcas.at(-1) };
}

const normalizar = (t) => String(t ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

// ¿Casa la serie con lo escrito en el buscador? Todas las palabras (de 2 letras o más) deben aparecer en el nombre, el club o la
// comunidad, sin mayúsculas ni tildes. Un texto vacío o de una sola letra no resalta a nadie.
export function coincideBusqueda(serie, texto) {
  const palabras = normalizar(texto).split(/\s+/).filter((p) => p.length >= 2);
  if (!palabras.length) return false;
  const campo = normalizar(`${serie.nombre} ${serie.club ?? ""} ${serie.comunidad ?? ""}`);
  return palabras.every((p) => campo.includes(p));
}

// ¿Está resaltada esta serie? seleccion: { atletaIds?, club?, comunidades?, texto? }. Se resalta quien cumpla cualquiera de las
// condiciones: atleta elegido, club elegido, comunidad elegida (la de su licencia) o coincidencia con el buscador.
export function estaResaltada(serie, seleccion = {}) {
  const ids = seleccion.atletaIds ?? (seleccion.atletaId ? [seleccion.atletaId] : []);
  return ids.includes(serie.id)
    || Boolean(seleccion.club && serie.club === seleccion.club)
    || Boolean(serie.comunidad && (seleccion.comunidades ?? []).includes(serie.comunidad))
    || coincideBusqueda(serie, seleccion.texto);
}

// Comunidades distintas (sin vacíos) de las series, por orden alfabético.
export function comunidadesDe(series) {
  return [...new Set(series.map((s) => s.comunidad).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es"));
}

// Tono (0-359) del color de cada atleta según su posición en la lista: el ángulo áureo reparte los tonos para que los vecinos
// no se parezcan. Es el mismo en todos los gráficos de la prueba porque depende solo del orden de la clasificación.
export const tonoDeSerie = (indice) => Math.round((indice * 137.508) % 360);

// Tipo de un segmento por su nombre, para darle color a su franja: "nado" | "bici" | "carrera" | "transicion".
export function tipoDeSegmento(nombre) {
  if (/^T[12]$/.test(nombre)) return "transicion";
  if (/^bici/i.test(nombre)) return "bici";
  if (/^nata/i.test(nombre)) return "nado";
  return "carrera";
}

// Separa las etiquetas del extremo derecho para que no se pisen: recibe las alturas deseadas (en cualquier orden) y devuelve las
// alturas finales, en el mismo orden, con al menos `hueco` entre una y otra y dentro de [minimo, maximo].
export function separarEtiquetas(alturas, hueco, minimo, maximo) {
  const orden = alturas.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y);
  let previo = minimo - hueco;
  for (const o of orden) { o.y = Math.max(o.y, previo + hueco); previo = o.y; }
  let siguiente = maximo + hueco;
  for (const o of [...orden].reverse()) { o.y = Math.min(o.y, siguiente - hueco); siguiente = o.y; }
  const resultado = [];
  for (const o of orden) resultado[o.i] = o.y;
  return resultado;
}

// Clubes distintos (sin vacíos) de las series, por orden alfabético.
export function clubesDe(series) {
  return [...new Set(series.map((s) => s.club).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es"));
}

// Texto de un atleta en el gráfico: «2. David Pérez» (puesto final y nombre). Sin puesto, solo el nombre.
export const etiquetaSerie = (serie) => (Number.isInteger(serie.posicion) ? `${serie.posicion}. ${serie.nombre}` : serie.nombre);
