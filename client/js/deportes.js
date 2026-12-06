// Nombre y color de cada deporte. Sin DOM: se puede probar con node:test.
export const NOMBRE_DEPORTE = Object.freeze({ duatlon: "Duatlón", triatlon: "Triatlón" });

// Clase CSS que da el color del deporte; vacía si el deporte no se conoce.
export function claseDeporte(deporte) {
  return Object.hasOwn(NOMBRE_DEPORTE, deporte) ? `deporte-${deporte}` : "";
}

export function nombreDeporte(deporte) {
  return NOMBRE_DEPORTE[deporte] ?? deporte;
}
