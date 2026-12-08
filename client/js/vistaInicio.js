// Presentación del panel Inicio: solo construye el DOM. Todo el texto entra con textContent.
import { el, estadoVacio, formatearFecha, enlaceAtleta } from "./dom.js";
import { claseDeporte, nombreDeporte } from "./deportes.js";
import { textoDias } from "./cuentaAtras.js";
import { VACIOS } from "./vacios.js";

const vaciar = (id, ...hijos) => document.getElementById(id).replaceChildren(...hijos);
const enlaceA = (texto, destino) => el("a", texto, { href: destino, className: "accion-vacio" });
const etiqueta = (deporte) => el("span", nombreDeporte(deporte), { className: `etiqueta-deporte ${claseDeporte(deporte)}`.trim() });

export function pintarProxima(resultado) {
  if (!resultado) return vaciar("inicio-proxima", estadoVacio(VACIOS.convocatorias));
  const { carrera: c, propia } = resultado;
  vaciar("inicio-proxima",
    ...(propia ? [el("span", "Tu próxima carrera", { className: "suave" })] : []),
    el("strong", c.nombre),
    el("span", `${textoDias(c.diasRestantes)} · ${formatearFecha(c.fecha)}`, { className: "cuenta-atras" }),
    etiqueta(c.deporte),
    enlaceA(propia ? "Preparar la carrera" : "Ver y apuntarme", "#/proximas"));
}

export function pintarTop(idCaja, deporte, filas) {
  const caja = document.getElementById(idCaja);
  const titulo = el("h3", undefined);
  titulo.append(etiqueta(deporte));
  if (!filas.length) return caja.replaceChildren(titulo, estadoVacio(VACIOS.rankingAtletas));
  const lista = el("ol", undefined, { className: "top-ranking" });
  for (const f of filas) {
    const li = el("li");
    li.append(enlaceAtleta(f.atleta.nombre, f.atleta.id), el("span", String(f.rating), { className: "suave" }));
    lista.append(li);
  }
  caja.replaceChildren(titulo, lista, enlaceA("Ver el ranking completo", "#/rankings"));
}

export function pintarUltimas(pruebas, alAbrir) {
  if (!pruebas.length) return vaciar("inicio-ultimas", estadoVacio(VACIOS.pruebas));
  const lista = el("ul", undefined, { className: "lista" });
  for (const p of pruebas) {
    const li = el("li", undefined, { className: "inicio-ultima" });
    const boton = el("button", p.nombre, { type: "button", className: "enlace" });
    boton.addEventListener("click", () => alAbrir(p));
    li.append(etiqueta(p.deporte), boton, el("span", formatearFecha(p.fecha), { className: "suave" }));
    lista.append(li);
  }
  vaciar("inicio-ultimas", lista, enlaceA("Ver todas las carreras", "#/carreras"));
}

export const pintarError = (id, texto) => vaciar(id, el("span", texto, { className: "vacio" }));
