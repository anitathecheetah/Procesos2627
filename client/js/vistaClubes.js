// Pestaña «Clubes»: análisis de los clubes de una prueba (media de sus mejores, puestos y mejores segmentos).
import { NOMBRES_PARCIALES } from "./parciales.js";
import { construirSplits } from "./segmentos.js";
import { analizarClubes, MEJORES_POR_CLUB } from "./analisisClubes.js";
import { clubConColor } from "./insignias.js";
import { el, enlaceAtleta, formatearTiempo, formatearTiempoCorto } from "./dom.js";

export function panelClubes({ prueba, clasificacion }) {
  const splits = construirSplits(clasificacion);
  const nombres = NOMBRES_PARCIALES[prueba.deporte] ?? Array.from({ length: 5 }, (_, i) => `Segmento ${i + 1}`);
  const clubes = analizarClubes(splits);
  const datosClub = new Map(clasificacion.filter((f) => f.club?.nombre).map((f) => [f.club.nombre, f.club]));
  if (!clubes.length) return [el("p", "Esta prueba no tiene atletas con club.", { className: "suave" })];

  const lista = el("div", undefined, { className: "clubes-analisis" });
  clubes.forEach((c, i) => {
    const detalle = el("details");
    const resumen = el("summary");
    resumen.append(`${i + 1}. `, clubConColor(datosClub.get(c.club) ?? { nombre: c.club }));
    resumen.append(` · ${c.media === null ? "sin tiempos" : `media ${formatearTiempo(Math.round(c.media))}`} · puestos ${c.puestos.join(", ")}`);
    if (c.mejoresSegmentos.length) {
      const medalla = el("span", ` ★ mejor ${c.mejoresSegmentos.map((s) => nombres[s]).join(", ")}`, { className: "mejor-club" });
      resumen.append(medalla);
    }
    detalle.append(resumen);
    const t = el("table", undefined, { className: "splits" });
    const cab = el("tr");
    ["Pos.", "Atleta", "Tiempo", ...nombres].forEach((h) => cab.append(el("th", h)));
    t.append(el("thead"), el("tbody"));
    t.tHead.append(cab);
    for (const a of c.atletas) {
      const tr = el("tr");
      const celdaNombre = el("td");
      celdaNombre.append(enlaceAtleta(a.nombre, a.id));
      tr.append(el("td", String(a.posicion)), celdaNombre, el("td", a.total == null ? "—" : formatearTiempo(a.total)));
      a.tiempos.forEach((t0, k) => {
        const td = el("td", t0 == null ? "—" : formatearTiempoCorto(t0));
        if (c.mejoresSegmentos.includes(k) && t0 === Math.min(...c.atletas.map((x) => x.tiempos[k]).filter((v) => v != null))) td.className = "mejor";
        tr.append(td);
      });
      t.tBodies[0].append(tr);
    }
    const envoltorio = el("div", undefined, { className: "tabla-desplazable" });
    envoltorio.append(t);
    detalle.append(envoltorio);
    lista.append(detalle);
  });
  return [
    el("h4", "Análisis por clubes"),
    el("p", `Los clubes se ordenan por el tiempo medio de sus ${MEJORES_POR_CLUB} mejores atletas. ★ marca el club con el mejor tiempo de cada segmento de la prueba. Pulsa un club para ver a sus atletas.`, { className: "suave" }),
    lista,
  ];
}
