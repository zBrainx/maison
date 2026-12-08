/** Búsqueda, filtros y orden del catálogo. Funciones puras: sin DOM, fáciles de probar. */

export const ORDENES_PRENDAS = Object.freeze([
  { valor: 'nombre-asc', etiqueta: 'Nombre (A–Z)' },
  { valor: 'nombre-desc', etiqueta: 'Nombre (Z–A)' },
  { valor: 'precio-asc', etiqueta: 'Precio (menor a mayor)' },
  { valor: 'precio-desc', etiqueta: 'Precio (mayor a menor)' },
]);
export const ORDENES_COLECCIONES = Object.freeze([
  { valor: 'nombre', etiqueta: 'Nombre (A–Z)' },
  { valor: 'anio-desc', etiqueta: 'Año (más reciente primero)' },
]);

const porNombre = (a, b) => a.nombre.localeCompare(b.nombre, 'es');
const COMPARADORES = {
  'nombre-asc': porNombre,
  'nombre-desc': (a, b) => porNombre(b, a),
  'precio-asc': (a, b) => a.precioBase - b.precioBase || porNombre(a, b),
  'precio-desc': (a, b) => b.precioBase - a.precioBase || porNombre(a, b),
};

/** Minúsculas y sin acentos: «Seda» y «seda», «Línea A» y «linea a» coinciden. */
export const normalizar = (texto) => String(texto ?? '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();

const IGUALDAD = ['categoria', 'color', 'material', 'silueta', 'tematica'];

function leerPrecio(valor, campo, errores) {
  if (valor === undefined || valor === null || String(valor).trim() === '') return null;
  const n = Number(valor);
  if (!Number.isFinite(n) || n < 0) { errores[campo] = 'Escribe un monto válido (0 o mayor).'; return null; }
  return n;
}

/**
 * Filtros combinados con lógica AND. Un rango de precio inválido NO se aplica y se reporta en `errores`.
 * @returns {{resultados: object[], errores: Record<string,string>}}
 */
export function filtrarPrendas(prendas, filtros = {}) {
  const errores = {};
  const q = normalizar(filtros.busqueda);
  let min = leerPrecio(filtros.precioMin, 'precioMin', errores);
  let max = leerPrecio(filtros.precioMax, 'precioMax', errores);
  if (min !== null && max !== null && min > max) {
    errores.precioMax = 'El máximo debe ser mayor o igual que el mínimo.';
    min = max = null;
  }
  const resultados = prendas.filter((p) =>
    (!q || normalizar(p.nombre).includes(q) || normalizar(p.id).includes(q))
    && IGUALDAD.every((clave) => !filtros[clave] || p[clave] === filtros[clave])
    && (min === null || p.precioBase >= min)
    && (max === null || p.precioBase <= max));
  return { resultados, errores };
}

export function ordenarPrendas(prendas, orden = 'nombre-asc') {
  return [...prendas].sort(COMPARADORES[orden] ?? COMPARADORES['nombre-asc']);
}

export function filtrarColecciones(colecciones, { busqueda = '', division = '', temporada = '', anio = '' } = {}) {
  const q = normalizar(busqueda);
  return colecciones.filter((c) =>
    (!q || normalizar(c.nombre).includes(q))
    && (!division || c.division === division)
    && (!temporada || c.temporada === temporada)
    && (!anio || c.anio === Number(anio)));
}

export function ordenarColecciones(colecciones, orden = 'nombre') {
  const copia = [...colecciones];
  return orden === 'anio-desc'
    ? copia.sort((a, b) => b.anio - a.anio || porNombre(a, b))
    : copia.sort(porNombre);
}

/** Valores distintos de un campo, para armar las opciones de un filtro. */
export function opcionesDistintas(items, clave, { descendente = false } = {}) {
  const valores = [...new Set(items.map((i) => i[clave]).filter((v) => v !== undefined && v !== null && v !== ''))];
  const orden = typeof valores[0] === 'number' ? (a, b) => a - b : (a, b) => String(a).localeCompare(String(b), 'es');
  valores.sort(orden);
  return descendente ? valores.reverse() : valores;
}

/** Diseño insignia por división: el de mayor precio base entre los activos. */
export function disenosDestacados(prendasActivas, divisiones = ['Gala', 'Novia', 'XV']) {
  return divisiones
    .map((d) => prendasActivas.filter((p) => p.division === d).sort((a, b) => b.precioBase - a.precioBase || porNombre(a, b))[0])
    .filter(Boolean);
}
