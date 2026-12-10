// Pestaña «Repetición»: reproduce la carrera segmento a segmento con el orden de los atletas tras cada uno. Solo construye el DOM;
// los fotogramas salen de repeticion.js. Los atletas son filas que se desplazan con una transición CSS (sin transición si el
// usuario pide menos movimiento). Se enseñan los primeros FILAS_VISIBLES del orden y el resto queda recortado.
import { NOMBRES_PARCIALES } from "./parciales.js";
import { SEGMENTOS } from "./segmentos.js";
import { fotogramas, describirFotograma, siguienteFotograma, msEntreFotogramas, VELOCIDADES } from "./repeticion.js";
import { hashDeFicha } from "./datosCuenta.js";
import { el, formatearTiempoCorto } from "./dom.js";

const FILAS_VISIBLES = 20;

export function panelRepeticion({ prueba, clasificacion }) {
  const titulo = el("h4", "Repetición de la carrera");
  const explicacion = el("p", "Revive la carrera segmento a segmento: el orden de los atletas tras cada uno. Quien abandona desaparece en el segmento en el que deja de tener parciales. Solo salen los finalistas con los cinco parciales y quienes abandonaron con algún parcial.", { className: "suave" });
  const marcas = fotogramas(clasificacion);
  if (marcas[0].orden.length < 2) return [titulo, explicacion, el("p", "Hacen falta al menos dos atletas con parciales para reproducir la carrera.", { className: "vacio" })];

  const nombres = NOMBRES_PARCIALES[prueba.deporte] ?? Array.from({ length: SEGMENTOS }, (_, i) => `Segmento ${i + 1}`);
  const etiquetaMarca = (i) => (i === 0 ? "Salida" : `Tras ${nombres[i - 1]}`);
  let actual = 0, velocidad = 1, temporizador = null;

  // Una fila por atleta, siempre en el DOM: al cambiar de fotograma solo se mueve (transform), se oculta o se enseña.
  const maximoGap = (m) => Math.max(1, ...m.orden.map((o) => o.retraso ?? 0));
  const filas = new Map();
  const lista = el("ol", undefined, { className: "repeticion-lista" });
  lista.style.setProperty("--filas", String(Math.min(FILAS_VISIBLES, marcas[0].orden.length)));
  for (const o of marcas[0].orden) {
    const fila = el("li", undefined, { className: "repeticion-fila" });
    const puesto = el("span", "", { className: "repeticion-puesto" });
    const enlace = el("a", o.nombre, { href: hashDeFicha(o.id), className: "enlace-atleta" });
    const club = el("span", o.club, { className: "repeticion-club suave" });
    const retraso = el("span", "", { className: "repeticion-retraso" });
    const barra = el("span", undefined, { className: "repeticion-barra" });
    barra.setAttribute("aria-hidden", "true");
    fila.append(puesto, enlace, club, retraso, barra);
    lista.append(fila);
    filas.set(o.id, { fila, puesto, retraso, barra, enlace });
  }
  const resto = el("p", "", { className: "suave pequeno" });
  const lectura = el("p", "", { className: "suave", role: "status", "aria-live": "polite" });

  function pintar() {
    const marca = marcas[actual];
    const maximo = maximoGap(marca);
    const enCarrera = new Set(marca.orden.map((o) => o.id));
    marca.orden.forEach((o, k) => {
      const f = filas.get(o.id);
      f.fila.style.setProperty("--pos", String(k));
      f.fila.hidden = false;
      f.fila.dataset.visible = String(k < FILAS_VISIBLES);
      f.fila.dataset.fuera = "false";
      f.puesto.textContent = o.puesto === null ? "·" : `${o.puesto}º`;
      f.retraso.textContent = o.retraso === null ? "" : o.retraso === 0 ? "líder" : `+${formatearTiempoCorto(o.retraso)}`;
      f.barra.style.setProperty("--ancho", `${o.retraso === null ? 0 : Math.round((o.retraso / maximo) * 100)}%`);
      f.fila.tabIndex = -1;
    });
    // Quien ya no tiene parciales sale de la lista: se atenúa y se retira al terminar la transición.
    for (const [id, f] of filas) {
      if (enCarrera.has(id)) continue;
      f.fila.dataset.fuera = "true";
      f.fila.dataset.visible = "false";
      f.retraso.textContent = "abandona";
    }
    const mas = marca.orden.length - FILAS_VISIBLES;
    resto.textContent = mas > 0 ? `Se enseñan los ${FILAS_VISIBLES} primeros; ${mas} más siguen en carrera.` : "";
    lectura.textContent = describirFotograma(marca, nombres);
    deslizador.value = String(actual);
    etiquetaDeslizador.textContent = etiquetaMarca(actual);
    reproducir.textContent = temporizador ? "⏸ Pausa" : actual >= SEGMENTOS ? "↺ Repetir" : "▶ Reproducir";
    reproducir.setAttribute("aria-label", temporizador ? "Pausar la repetición" : actual >= SEGMENTOS ? "Volver a reproducir la repetición" : "Reproducir la repetición");
  }

  function parar() { if (temporizador) { clearTimeout(temporizador); temporizador = null; } }
  function avanzar() {
    const siguiente = siguienteFotograma(actual);
    if (siguiente === null) { parar(); pintar(); return; }
    actual = siguiente;
    pintar();
    temporizador = setTimeout(avanzar, msEntreFotogramas(velocidad));
  }
  function alternar() {
    if (temporizador) { parar(); pintar(); return; }
    if (actual >= SEGMENTOS) actual = 0;
    temporizador = setTimeout(avanzar, msEntreFotogramas(velocidad));
    pintar();
  }

  const reproducir = el("button", "▶ Reproducir", { type: "button" });
  reproducir.addEventListener("click", alternar);
  const reiniciar = el("button", "⏮ Salida", { type: "button", className: "secundario" });
  reiniciar.addEventListener("click", () => { parar(); actual = 0; pintar(); });
  const selectorVelocidad = el("select", undefined, { id: "repeticion-velocidad", "aria-label": "Velocidad de la repetición" });
  selectorVelocidad.append(...VELOCIDADES.map((v) => el("option", `${String(v).replace(".", ",")}×`, { value: String(v), selected: v === 1 })));
  selectorVelocidad.addEventListener("change", () => {
    velocidad = Number(selectorVelocidad.value);
    if (temporizador) { parar(); temporizador = setTimeout(avanzar, msEntreFotogramas(velocidad)); }
  });
  const deslizador = el("input", undefined, { type: "range", id: "repeticion-momento", min: "0", max: String(SEGMENTOS), step: "1", value: "0" });
  deslizador.setAttribute("aria-label", "Momento de la carrera");
  deslizador.addEventListener("input", () => { parar(); actual = Number(deslizador.value); pintar(); });
  const etiquetaDeslizador = el("span", "Salida", { className: "repeticion-momento-texto" });
  const etiquetaVelocidad = el("label", "Velocidad ");
  etiquetaVelocidad.append(selectorVelocidad);
  const controles = el("div", undefined, { className: "barra-herramientas repeticion-controles", role: "group", "aria-label": "Controles de la repetición" });
  controles.append(reproducir, reiniciar, etiquetaVelocidad, deslizador, etiquetaDeslizador);

  pintar();
  return [titulo, explicacion, controles, lista, resto, lectura];
}
