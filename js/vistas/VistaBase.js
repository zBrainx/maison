/**
 * Base de las vistas reales. Registra los listeners con `escuchar()` y los libera en unmount(),
 * de modo que al cambiar de vista no queden manejadores ni recursos activos.
 * `ctx`: { gestor, estado, obtenerCasa(), anunciar(texto), volver(destino), guardarFavorito(id) }
 */
export class VistaBase {
  #liberadores = [];

  constructor(ctx) { this.ctx = ctx; }

  /** La casa se lee en cada uso: restablecer datos la reemplaza por una instancia nueva. */
  get casa() { return this.ctx.obtenerCasa(); }
  get titulo() { return ''; }

  escuchar(destino, tipo, manejador) {
    destino.addEventListener(tipo, manejador);
    this.#liberadores.push(() => destino.removeEventListener(tipo, manejador));
  }

  alLiberar(funcion) { this.#liberadores.push(funcion); }

  mount() {}

  unmount() { this.#liberadores.splice(0).forEach((liberar) => liberar()); }
}
