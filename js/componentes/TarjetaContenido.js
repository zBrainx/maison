import { h } from '../utilidades/dom.js';

/**
 * Tarjeta editorial (técnica, evento, artículo). No registra listeners: la vista delega el clic por data-accion.
 * boton: { etiqueta, datos, aria }
 */
export function crearTarjetaContenido({ imagen, alt, kicker, titulo, metas = [], texto, boton }) {
  return h('article', { class: 'tarjeta' },
    h('div', { class: 'tarjeta-img horizontal' }, h('img', { src: imagen, alt, width: 800, height: 520, loading: 'lazy', decoding: 'async' })),
    h('div', { class: 'tarjeta-cuerpo' },
      kicker && h('p', { class: 'tarjeta-codigo', texto: kicker }),
      h('h3', { class: 'tarjeta-titulo', texto: titulo }),
      metas.map((m) => h('p', { class: 'tarjeta-meta' }, m)),
      texto && h('p', { class: 'tarjeta-resumen', texto }),
      h('div', { class: 'tarjeta-acciones' }, h('button', { type: 'button', class: 'btn', datos: boton.datos, 'aria-label': boton.aria }, boton.etiqueta))));
}
