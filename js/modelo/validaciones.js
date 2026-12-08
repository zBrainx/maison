/** Errores y validadores de dominio. Las clases validan siempre; el formulario es solo una primera capa. */
export class ErrorValidacion extends Error {
  constructor(campo, mensaje) { super(mensaje); this.name = 'ErrorValidacion'; this.campo = campo; }
}
export class ErrorIntegridad extends Error {
  /** `campo` (opcional) permite a los formularios mostrar el error junto al campo correspondiente. */
  constructor(mensaje, campo = null) { super(mensaje); this.name = 'ErrorIntegridad'; this.campo = campo; }
}
export class ErrorDatos extends Error {
  constructor(mensaje) { super(mensaje); this.name = 'ErrorDatos'; }
}

const ER_ID = /^[A-Za-z0-9][A-Za-z0-9_-]{1,59}$/;
const ER_FECHA = /^\d{4}-\d{2}-\d{2}$/;
const ER_HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
const ER_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function identificador(valor, campo = 'id') {
  if (typeof valor !== 'string' || !ER_ID.test(valor.trim())) {
    throw new ErrorValidacion(campo, `El campo «${campo}» es obligatorio o no tiene un formato válido.`);
  }
  return valor.trim();
}

export function identificadorOpcional(valor, campo) {
  return valor === undefined || valor === null || valor === '' ? null : identificador(valor, campo);
}

export function texto(valor, campo, { max = 100 } = {}) {
  if (valor !== undefined && valor !== null && typeof valor !== 'string') {
    throw new ErrorValidacion(campo, `El campo «${campo}» debe ser texto.`);
  }
  const limpio = (valor ?? '').trim();
  if (!limpio) throw new ErrorValidacion(campo, `El campo «${campo}» es obligatorio.`);
  if (limpio.length > max) throw new ErrorValidacion(campo, `El campo «${campo}» admite máximo ${max} caracteres.`);
  return limpio;
}

export function textoOpcional(valor, campo, { max = 100 } = {}) {
  if (valor === undefined || valor === null || (typeof valor === 'string' && !valor.trim())) return '';
  return texto(valor, campo, { max });
}

export function precioPositivo(valor, campo) {
  const n = typeof valor === 'string' && valor.trim() !== '' ? Number(valor) : valor;
  if (typeof n !== 'number' || !Number.isFinite(n) || n <= 0) {
    throw new ErrorValidacion(campo, `El campo «${campo}» debe ser un número mayor que cero.`);
  }
  return n;
}

export function importe(valor, campo) {
  if (typeof valor !== 'number' || !Number.isFinite(valor) || valor < 0) {
    throw new ErrorValidacion(campo, `El campo «${campo}» debe ser un número finito no negativo.`);
  }
  return valor;
}

export function numeroEnRango(valor, campo, min, max) {
  const n = typeof valor === 'string' && valor.trim() !== '' ? Number(valor) : valor;
  if (typeof n !== 'number' || !Number.isFinite(n) || n < min || n > max) {
    throw new ErrorValidacion(campo, `El campo «${campo}» debe estar entre ${min} y ${max}.`);
  }
  return n;
}

export function anio(valor, campo = 'anio') {
  const n = typeof valor === 'string' && valor.trim() !== '' ? Number(valor) : valor;
  if (!Number.isInteger(n) || n < 1900 || n > 2100) {
    throw new ErrorValidacion(campo, `El campo «${campo}» debe ser un año entero entre 1900 y 2100.`);
  }
  return n;
}

export function fechaISO(valor, campo = 'fecha') {
  if (typeof valor !== 'string' || !ER_FECHA.test(valor)) {
    throw new ErrorValidacion(campo, `El campo «${campo}» debe tener formato AAAA-MM-DD.`);
  }
  const [a, m, d] = valor.split('-').map(Number);
  const f = new Date(Date.UTC(a, m - 1, d));
  if (f.getUTCFullYear() !== a || f.getUTCMonth() !== m - 1 || f.getUTCDate() !== d) {
    throw new ErrorValidacion(campo, `El campo «${campo}» no es una fecha real.`);
  }
  return valor;
}

/** Fecha local AAAA-MM-DD. No usar toISOString(): convierte a UTC y puede desfasar el día. */
export function hoyLocalISO(ahora = new Date()) {
  const dos = (n) => String(n).padStart(2, '0');
  return `${ahora.getFullYear()}-${dos(ahora.getMonth() + 1)}-${dos(ahora.getDate())}`;
}

export function marcaTiempo(valor, campo) {
  if (typeof valor !== 'string' || Number.isNaN(Date.parse(valor))) {
    throw new ErrorValidacion(campo, `El campo «${campo}» debe ser una fecha y hora ISO válida.`);
  }
  return valor;
}

export function hora(valor, campo = 'hora') {
  if (typeof valor !== 'string' || !ER_HORA.test(valor)) {
    throw new ErrorValidacion(campo, `El campo «${campo}» debe tener formato HH:MM.`);
  }
  return valor;
}

export function correo(valor, campo = 'correo') {
  const limpio = texto(valor, campo, { max: 120 });
  if (!ER_CORREO.test(limpio)) throw new ErrorValidacion(campo, 'El correo no tiene un formato válido.');
  return limpio;
}

export function enLista(valor, lista, campo) {
  if (!lista.includes(valor)) {
    throw new ErrorValidacion(campo, `El campo «${campo}» debe ser uno de: ${lista.join(', ')}.`);
  }
  return valor;
}

export function booleano(valor, campo) {
  if (typeof valor !== 'boolean') throw new ErrorValidacion(campo, `El campo «${campo}» debe ser verdadero o falso.`);
  return valor;
}

/** Solo rutas locales: se rechazan esquemas (http:, data:, javascript:) y rutas //host. */
export function rutaLocal(valor, campo) {
  const v = texto(valor, campo, { max: 200 });
  if (/^([a-z][a-z0-9+.-]*:|\/\/)/i.test(v)) {
    throw new ErrorValidacion(campo, `El campo «${campo}» debe ser una ruta local, no una URL externa.`);
  }
  return v;
}

export function listaImagenes(valor, campo, { min = 1 } = {}) {
  if (!Array.isArray(valor)) throw new ErrorValidacion(campo, `El campo «${campo}» debe ser una lista.`);
  const rutas = valor.map((r) => rutaLocal(r, campo));
  if (new Set(rutas).size !== rutas.length) throw new ErrorValidacion(campo, `El campo «${campo}» tiene rutas repetidas.`);
  if (rutas.length < min) throw new ErrorValidacion(campo, `El campo «${campo}» requiere al menos ${min} imagen(es).`);
  return rutas;
}

export function listaTextos(valor, campo, { min = 0, max = 30, largo = 200 } = {}) {
  if (!Array.isArray(valor)) throw new ErrorValidacion(campo, `El campo «${campo}» debe ser una lista.`);
  const items = valor.map((t) => texto(t, campo, { max: largo }));
  if (items.length < min) throw new ErrorValidacion(campo, `El campo «${campo}» requiere al menos ${min} elemento(s).`);
  if (items.length > max) throw new ErrorValidacion(campo, `El campo «${campo}» admite máximo ${max} elementos.`);
  return items;
}

export function listaIdentificadores(valor, campo, { min = 0 } = {}) {
  if (!Array.isArray(valor)) throw new ErrorValidacion(campo, `El campo «${campo}» debe ser una lista.`);
  const ids = valor.map((i) => identificador(i, campo));
  if (new Set(ids).size !== ids.length) throw new ErrorValidacion(campo, `El campo «${campo}» tiene identificadores repetidos.`);
  if (ids.length < min) throw new ErrorValidacion(campo, `El campo «${campo}» requiere al menos ${min} elemento(s).`);
  return ids;
}

export function subconjunto(valor, permitidos, campo) {
  if (!Array.isArray(valor)) throw new ErrorValidacion(campo, `El campo «${campo}» debe ser una lista.`);
  const unicos = [...new Set(valor)];
  for (const v of unicos) enLista(v, permitidos, campo);
  return unicos;
}

export function urlHttpOpcional(valor, campo) {
  if (valor === undefined || valor === null || valor === '') return '';
  const t = texto(valor, campo, { max: 300 });
  let url;
  try { url = new URL(t); } catch { throw new ErrorValidacion(campo, `El campo «${campo}» no es una URL válida.`); }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new ErrorValidacion(campo, `El campo «${campo}» debe usar http o https.`);
  }
  return t;
}
