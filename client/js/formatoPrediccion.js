// Texto de las probabilidades y rangos de la predicción. Sin DOM: se puede probar con node:test.

// 0.4321 → "43 %"; lo que no llega al 1 % se dice "<1 %" (no "0 %") y lo casi seguro ">99 %".
export function porcentaje(probabilidad) {
  if (!(probabilidad > 0)) return "0 %";
  if (probabilidad < 0.01) return "<1 %";
  if (probabilidad >= 1) return "100 %";
  if (probabilidad > 0.99) return ">99 %";
  return `${Math.round(probabilidad * 100)} %`;
}

// [3, 9] → "3–9"; [4, 4] → "4".
export const textoRango = ([desde, hasta]) => (desde === hasta ? String(desde) : `${desde}–${hasta}`);

// Diferencia entre la posición prevista y la real: "+2" (llegó 2 puestos mejor de lo previsto), "−1", "=".
export function textoDiferencia(prevista, real) {
  if (!Number.isInteger(real)) return "—";
  const d = prevista - real;
  return d === 0 ? "=" : d > 0 ? `+${d}` : `−${-d}`;
}

// Ancho (0–100) de una barra de probabilidad. Lo que sí es posible pero no llega al 2 % se dibuja con un mínimo
// visible para que no parezca vacío; lo imposible mide 0 y lo seguro 100.
export function anchoBarra(probabilidad) {
  if (!(probabilidad > 0)) return 0;
  if (probabilidad >= 1) return 100;
  return Math.max(2, Math.round(probabilidad * 100));
}

// Texto de cada clase de acierto del puesto real respecto al rango previsto (se usa en el gráfico y en la leyenda).
export const ETIQUETA_ACIERTO = {
  intermedio: "dentro del rango intermedio (25–75 %)",
  amplio: "dentro del rango amplio (10–90 %)",
  fuera: "fuera del rango",
};
export const textoAcierto = (acierto) => ETIQUETA_ACIERTO[acierto] ?? "no terminó";

// Posición horizontal (0–ancho) de un puesto 1..n en el gráfico de rangos. Con un solo puesto se centra.
export function posicionX(puesto, n, ancho) {
  if (n <= 1) return ancho / 2;
  const fraccion = (Math.min(Math.max(puesto, 1), n) - 1) / (n - 1);
  return Math.round(fraccion * ancho * 100) / 100;
}

// { ganador, podio: { aciertos, de }, top5, top10 } → líneas de texto del resumen de aciertos.
export function textosAciertos(resumen) {
  const lineas = [];
  if (resumen.ganador !== null) lineas.push(`Ganador: ${resumen.ganador ? "acertado" : "no acertado"}`);
  for (const [nombre, clave] of [["Podio", "podio"], ["Top 5", "top5"], ["Top 10", "top10"]]) {
    const { aciertos, de } = resumen[clave];
    lineas.push(`${nombre}: ${aciertos} de ${de}`);
  }
  return lineas;
}
