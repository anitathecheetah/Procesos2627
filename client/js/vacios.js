// Estados vacíos: mensaje y, cuando hay algo útil que hacer, una acción que lleva a otra sección.
// Sin DOM: se puede probar con node:test. "seccion" es el id de una sección de rutas.js.
export const VACIOS = Object.freeze({
  pruebas: { mensaje: "Todavía no hay pruebas importadas.", accion: { texto: "Ver las próximas carreras", seccion: "proximas" } },
  convocatorias: { mensaje: "Todavía no hay carreras convocadas.", accion: { texto: "Ver las carreras ya disputadas", seccion: "carreras" } },
  prediccion: { mensaje: "No hay atletas con los que calcular la predicción.", accion: { texto: "Ver el ranking de atletas", seccion: "rankings" } },
  rankingAtletas: { mensaje: "Todavía no hay ranking para este deporte.", accion: { texto: "Ver las carreras", seccion: "carreras" } },
  atletas: { mensaje: "No se ha encontrado ningún atleta con ese nombre.", accion: { texto: "Ver el ranking de atletas", seccion: "rankings" } },
  finalistas: { mensaje: "Todavía no hay finalistas en esta prueba.", accion: { texto: "Ver otras carreras", seccion: "carreras" } },
  parciales: { mensaje: "Hacen falta al menos dos atletas con todos los parciales para mostrarlo.", accion: { texto: "Ver otras carreras", seccion: "carreras" } },
  rankingClubes: {
    mensaje: "Todavía no hay clubes con ranking (hacen falta al menos 3 atletas por club).",
    accion: { texto: "Ver el ranking de atletas", seccion: "rankings" },
  },
});

export const enlaceDeSeccion = (seccion) => `#/${seccion}`;
