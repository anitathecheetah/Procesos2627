// Migas de pan de la sección Carreras: el camino hasta la página que se está viendo. Sin DOM: se puede probar con node:test.
export const RAIZ_CARRERAS = "Carreras";

// Tramos de la ruta: el primero (Carreras) lleva de vuelta a la lista; el último es la página actual y no es un enlace.
export function migasDeCarreras(actual) {
  const texto = String(actual ?? "").trim();
  const tramos = [{ texto: RAIZ_CARRERAS, vuelve: true }];
  if (texto) tramos.push({ texto, vuelve: false });
  return tramos;
}
