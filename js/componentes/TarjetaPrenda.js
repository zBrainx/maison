import { h } from '../utilidades/dom.js';
import { formatearMXN } from '../utilidades/formato.js';

export const descripcionImagen = (prenda, n = 1) =>
  `${prenda.nombre}: ${prenda.categoria.toLowerCase()} en ${prenda.material.toLowerCase()} de color ${prenda.color}${n > 1 ? ` (vista ${n})` : ''}`;

/** Botón «Guardar favorito». Es idempotente: pulsarlo otra vez no duplica (se quita desde Mi Maison). */
export function crearBotonFavorito(prenda, esFavorita = false) {
  const boton = h('button', { type: 'button', class: 'btn btn-secundario', datos: { accion: 'favorito', id: prenda.id, nombre: prenda.nombre } });
  aplicarEstadoFavorito(boton, esFavorita);
  return boton;
}

function aplicarEstadoFavorito(boton, activo) {
  boton.textContent = activo ? 'En favoritos ✓' : 'Guardar favorito';
  boton.setAttribute('aria-pressed', String(activo));
  boton.setAttribute('aria-label', `${activo ? 'En favoritos' : 'Guardar favorito'}: ${boton.dataset.nombre}`);
}

/** Sincroniza todos los botones de favorito de `raiz` con el conjunto de ids guardados. */
export function actualizarBotonesFavorito(raiz, favoritos) {
  raiz.querySelectorAll('button[data-accion="favorito"]').forEach((b) => aplicarEstadoFavorito(b, favoritos.has(b.dataset.id)));
}

/**
 * Tarjeta de catálogo. No registra listeners: la vista delega los clics por `data-accion`
 * («ver» y «favorito») para no acumular manejadores.
 */
export function crearTarjetaPrenda(prenda, { coleccion = null, esFavorita = false, prioridad = false, quitar = false } = {}) {
  return h('article', { class: 'tarjeta' },
    h('div', { class: 'tarjeta-img' },
      h('img', { src: prenda.imagenes[0], alt: descripcionImagen(prenda), width: 600, height: 800, loading: prioridad ? 'eager' : 'lazy', decoding: 'async' })),
    h('div', { class: 'tarjeta-cuerpo' },
      h('p', { class: 'tarjeta-codigo', texto: prenda.id }),
      h('h3', { class: 'tarjeta-titulo', texto: prenda.nombre }),
      h('p', { class: 'tarjeta-meta', texto: [prenda.etiquetaCategoria(), coleccion?.nombre].filter(Boolean).join(' · ') }),
      h('p', { class: 'tarjeta-precio' }, 'Desde ', h('strong', { texto: formatearMXN(prenda.precioBase) }), ' MXN'),
      h('p', { class: 'tarjeta-meta', texto: prenda.disponibilidad }),
      h('div', { class: 'tarjeta-acciones' },
        h('button', { type: 'button', class: 'btn', datos: { accion: 'ver', id: prenda.id }, 'aria-label': `Ver diseño: ${prenda.nombre}` }, 'Ver diseño'),
        quitar
          ? h('button', { type: 'button', class: 'btn btn-secundario', datos: { accion: 'quitar', id: prenda.id }, 'aria-label': `Quitar de favoritos: ${prenda.nombre}` }, 'Quitar')
          : crearBotonFavorito(prenda, esFavorita))));
}
