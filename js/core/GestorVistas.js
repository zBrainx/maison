/**
 * Contrato de vista: { titulo, opcionMenu?, render(): Node, mount?(), unmount?() }
 * `claveFiltros?` identifica los filtros que se reinician en una navegación nueva.
 * `confirmarSalida?()` puede retrasar o impedir la navegación.
 * `opcionMenu` indica qué opción del menú se resalta (p. ej. una ficha resalta su división).
 * El gestor sustituye los hijos del contenedor con replaceChildren() y
 * libera la vista anterior (unmount) antes de montar la nueva.
 */
export class GestorVistas {
  static #LIMITE_HISTORIAL = 30;

  #contenedor;
  #fabricas = new Map();
  #actual = null;          // { id, params, vista }
  #historial = [];         // [{ id, params }]
  #alCambiar;
  #alNavegarNuevo;

  constructor(contenedor, { alCambiar, alNavegarNuevo } = {}) {
    if (!(contenedor instanceof HTMLElement)) throw new TypeError('Se requiere un contenedor HTMLElement');
    this.#contenedor = contenedor;
    this.#alCambiar = alCambiar;
    this.#alNavegarNuevo = alNavegarNuevo;
  }

  get idActual() { return this.#actual?.id ?? null; }
  get paramsActuales() { return this.#actual?.params ?? {}; }
  get puedeVolver() { return this.#historial.length > 0; }

  tiene(id) { return this.#fabricas.has(id); }

  registrar(id, fabrica) {
    if (typeof fabrica !== 'function') throw new TypeError('La fábrica de vista debe ser una función');
    this.#fabricas.set(id, fabrica);
  }

  navegar(id, params = {}, { reemplazar = false, omitirSalida = false, restaurando = false } = {}) {
    const fabrica = this.#fabricas.get(id);
    if (!fabrica) {
      console.warn(`Vista no registrada: ${id}`);
      return false;
    }

    // Una vista puede impedir la salida (p. ej. Atelier con cambios sin guardar). confirmarSalida()
    // devuelve true, o una promesa<boolean>: en ese caso la navegación continúa al resolverse como true.
    const saliente = this.#actual?.vista;
    if (!omitirSalida && typeof saliente?.confirmarSalida === 'function') {
      const permiso = saliente.confirmarSalida();
      if (permiso !== true) {
        if (typeof permiso?.then === 'function') {
          permiso.then((ok) => { if (ok) this.navegar(id, params, { reemplazar, omitirSalida: true, restaurando }); });
        }
        return false;
      }
    }

    const anterior = this.#actual;
    if (anterior && !reemplazar) {
      this.#historial.push({ id: anterior.id, params: anterior.params });
      if (this.#historial.length > GestorVistas.#LIMITE_HISTORIAL) this.#historial.shift();
    }
    this.#liberarActual();

    const vista = fabrica(params, this);
    // Una navegación nueva (menú, accesos) empieza sin filtros; «Volver» (restaurando) conserva los de la vista.
    if (!restaurando) this.#alNavegarNuevo?.(vista);
    this.#contenedor.replaceChildren(vista.render());
    vista.mount?.();
    this.#actual = { id, params, vista };

    this.#contenedor.scrollTop = 0;
    this.#enfocarEncabezado();
    this.#alCambiar?.({ id, params, titulo: vista.titulo, opcionMenu: vista.opcionMenu ?? id });
    return true;
  }

  volver() {
    const anterior = this.#historial.pop();
    if (!anterior) return false;
    return this.navegar(anterior.id, anterior.params, { reemplazar: true, restaurando: true });
  }

  reiniciarHistorial() { this.#historial = []; }

  #liberarActual() {
    this.#actual?.vista.unmount?.();
    this.#actual = null;
  }

  /** Lleva el foco al encabezado de la vista (RNF-03) sin desplazar la página. */
  #enfocarEncabezado() {
    const destino = this.#contenedor.querySelector('h1') ?? this.#contenedor;
    if (!destino.hasAttribute('tabindex')) destino.setAttribute('tabindex', '-1');
    destino.focus({ preventScroll: true });
  }
}
