// Fórmula Elo para carreras con muchos participantes. Funciones puras: sin base de datos ni reloj.
// Documentada en docs/ranking-elo.md.
export const RATING_INICIAL = 1500;
export const K = 32;
// Atletas «provisionales»: en sus primeras pruebas de un deporte su rating aún no es fiable (todos parten de 1500).
// Se mueven más rápido (K mayor) y, a cambio, sus rivales pagan menos por haberles ganado o perdido contra ellos.
export const PRUEBAS_PROVISIONAL = 5;
export const K_PROVISIONAL = 64;
export const PESO_RIVAL_PROVISIONAL = 0.5;
const ESCALA = 400;

// Probabilidad de que A gane a B.
export const esperado = (ratingA, ratingB) => 1 / (1 + 10 ** ((ratingB - ratingA) / ESCALA));

// Una carrera = un duelo de cada participante contra cada otro, ganado por quien llegó antes
// (misma posición = empate). Para que una carrera pese lo mismo con 20 que con 100 participantes,
// cada duelo vale K / (n - 1). Todos los cambios se calculan con los ratings de ANTES de la carrera.
//
//   ratings: Map atletaId -> rating actual (quien no esté, parte de RATING_INICIAL)
//   participantes: [{ atletaId, posicion }] solo los que puntúan (finalizados)
//   kDe(atletaId): K propio de cada atleta (por defecto el mismo `k` para todos)
//   pesoRival(atletaId): cuánto cuenta ese atleta como rival de los demás, de 0 a 1 (por defecto 1)
// Con los valores por defecto la suma de los cambios es 0. Con K o pesos distintos ya no lo es.
// Devuelve Map atletaId -> { antes, despues } o un Map vacío si hay menos de 2 participantes.
export function actualizarCarrera(ratings, participantes, { k = K, kDe = () => k, pesoRival = () => 1 } = {}) {
  const n = participantes.length;
  if (n < 2) return new Map();
  const antes = new Map(participantes.map((p) => [p.atletaId, ratings.get(p.atletaId) ?? RATING_INICIAL]));
  const cambio = new Map(participantes.map((p) => [p.atletaId, 0]));

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const a = participantes[i];
      const b = participantes[j];
      const real = a.posicion < b.posicion ? 1 : a.posicion > b.posicion ? 0 : 0.5;
      const e = esperado(antes.get(a.atletaId), antes.get(b.atletaId));
      cambio.set(a.atletaId, cambio.get(a.atletaId) + (kDe(a.atletaId) / (n - 1)) * pesoRival(b.atletaId) * (real - e));
      cambio.set(b.atletaId, cambio.get(b.atletaId) + (kDe(b.atletaId) / (n - 1)) * pesoRival(a.atletaId) * ((1 - real) - (1 - e)));
    }
  }
  return new Map(participantes.map((p) => [p.atletaId, { antes: antes.get(p.atletaId), despues: antes.get(p.atletaId) + cambio.get(p.atletaId) }]));
}
