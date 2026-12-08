/** Filtros, orden y utilidades del contenido editorial (técnicas, eventos y artículos). Funciones puras. */
import { normalizar } from './ConsultaCatalogo.js';

const porTexto = (a, b) => a.localeCompare(b, 'es');

export const ORDENES_EVENTOS = Object.freeze([
  { valor: 'fecha-asc', etiqueta: 'Fecha (más antigua primero)' },
  { valor: 'fecha-desc', etiqueta: 'Fecha (más reciente primero)' },
]);
export const ORDENES_ARTICULOS = Object.freeze([
  { valor: 'fecha-desc', etiqueta: 'Más recientes primero' },
  { valor: 'fecha-asc', etiqueta: 'Más antiguos primero' },
]);

export function filtrarTecnicas(tecnicas, { busqueda = '', categoria = '' } = {}) {
  const q = normalizar(busqueda);
  return tecnicas
    .filter((t) => (!q || normalizar(t.titulo).includes(q)) && (!categoria || t.categoria === categoria))
    .sort((a, b) => porTexto(a.titulo, b.titulo));
}

/**
 * Estado «Próximo/Realizado» calculado con la fecha local `hoy` (AAAA-MM-DD). La división del evento
 * es la de su colección. Lógica AND entre año, división y estado.
 */
export function filtrarEventos(eventos, { anio = '', division = '', estado = '' } = {}, { hoy, colecciones }) {
  return eventos.filter((e) =>
    (!anio || e.fecha.startsWith(`${anio}-`))
    && (!division || colecciones.get(e.coleccionId)?.division === division)
    && (!estado || e.estadoEn(hoy) === estado));
}

export function ordenarEventos(eventos, orden = 'fecha-asc') {
  const signo = orden === 'fecha-desc' ? -1 : 1;
  return [...eventos].sort((a, b) => signo * a.fecha.localeCompare(b.fecha) || porTexto(a.titulo, b.titulo));
}

export function aniosDeEventos(eventos) {
  return [...new Set(eventos.map((e) => Number(e.fecha.slice(0, 4))))].sort((a, b) => b - a);
}

export function filtrarArticulos(articulos, { busqueda = '', categoria = '' } = {}) {
  const q = normalizar(busqueda);
  return articulos.filter((a) => (!q || normalizar(a.titulo).includes(q) || normalizar(a.resumen).includes(q)) && (!categoria || a.categoria === categoria));
}

export function ordenarArticulos(articulos, orden = 'fecha-desc') {
  const signo = orden === 'fecha-asc' ? 1 : -1;
  return [...articulos].sort((a, b) => signo * a.fecha.localeCompare(b.fecha) || porTexto(a.titulo, b.titulo));
}

/** Diseños ACTIVOS, en el orden dado. Los inactivos o inexistentes se omiten: nunca hay un enlace inválido. */
export function disenosActivos(casa, ids) {
  return ids.map((id) => casa.obtenerPrenda(id)).filter((p) => p?.activo);
}

/** Devuelve un URL solo si usa http(s); cualquier otro esquema (javascript:, data:) se descarta. */
export function fuenteSegura(texto) {
  try {
    const url = new URL(texto);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url : null;
  } catch { return null; }
}

/** Divide el cuerpo de un artículo en párrafos (líneas en blanco). Se insertan siempre con textContent. */
export function parrafos(texto) {
  return String(texto ?? '').split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
}
