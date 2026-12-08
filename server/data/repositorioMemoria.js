// Repositorio de usuarios EN MEMORIA (hito 1).
// En el hito 3 se sustituye por uno con base de datos real que cumple el mismo contrato:
//   crear(usuario) -> usuario | actualizar(usuario) -> usuario|null | buscarPorId(id) -> usuario|null
//   buscarPorEmail(email) -> usuario|null | buscarPorToken(token) -> usuario|null | buscarPorTokenRecuperacion(token) -> usuario|null | listar() -> usuario[]
// No contiene reglas de negocio ni conoce HTTP.
export function crearRepositorioMemoria() {
  const usuarios = new Map();

  return {
    async crear(usuario) {
      usuarios.set(usuario.id, { ...usuario });
      return { ...usuario };
    },
    async actualizar(usuario) {
      if (!usuarios.has(usuario.id)) return null;
      usuarios.set(usuario.id, { ...usuario });
      return { ...usuario };
    },
    async buscarPorId(id) {
      const u = usuarios.get(id);
      return u ? { ...u } : null;
    },
    async buscarPorEmail(email) {
      for (const u of usuarios.values()) if (u.email === email) return { ...u };
      return null;
    },
    async buscarPorToken(token) {
      for (const u of usuarios.values()) if (u.tokenConfirmacion && u.tokenConfirmacion === token) return { ...u };
      return null;
    },
    async buscarPorTokenRecuperacion(token) {
      for (const u of usuarios.values()) if (u.tokenRecuperacion && u.tokenRecuperacion === token) return { ...u };
      return null;
    },
    async listar() {
      return [...usuarios.values()].map((u) => ({ ...u }));
    },
  };
}
