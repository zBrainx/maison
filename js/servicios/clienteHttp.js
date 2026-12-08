/**
 * Cliente HTTP mínimo para las APIs REST externas (Fetch + async/await).
 * Reglas: revisar siempre respuesta.ok, tiempo límite, cancelación externa y errores tipificados.
 */
export class ErrorApi extends Error {
  /** tipo: 'red' | 'tiempo' | 'http' | 'json' | 'datos' | 'cancelada' */
  constructor(tipo, mensaje, { status = null } = {}) {
    super(mensaje);
    this.name = 'ErrorApi';
    this.tipo = tipo;
    this.status = status;
  }
}

/** AbortSignal.any no existe en navegadores antiguos: se combina a mano. */
function combinar(señales) {
  if (typeof AbortSignal.any === 'function') return AbortSignal.any(señales);
  const control = new AbortController();
  for (const s of señales) {
    if (s.aborted) { control.abort(s.reason); break; }
    s.addEventListener('abort', () => control.abort(s.reason), { once: true });
  }
  return control.signal;
}

function clasificar(error, externa, tiempoLimiteMs) {
  if (externa?.aborted) return new ErrorApi('cancelada', 'Solicitud cancelada.');
  if (error?.name === 'TimeoutError') return new ErrorApi('tiempo', `El servicio tardó más de ${Math.round(tiempoLimiteMs / 1000)} segundos en responder.`);
  if (error?.name === 'AbortError') return new ErrorApi('cancelada', 'Solicitud cancelada.');
  return new ErrorApi('red', 'No se pudo contactar al servicio. Revisa tu conexión (también puede deberse a un bloqueo del navegador).');
}

/**
 * GET que devuelve el JSON ya analizado.
 * @param {Function} fetchFn  fetch (o uno simulado)
 * @param {{tiempoLimiteMs?: number, signal?: AbortSignal|null}} opciones
 */
export async function pedirJson(fetchFn, url, { tiempoLimiteMs = 15000, signal = null } = {}) {
  const señales = [AbortSignal.timeout(tiempoLimiteMs), ...(signal ? [signal] : [])];
  const combinada = señales.length > 1 ? combinar(señales) : señales[0];

  let respuesta;
  try {
    respuesta = await fetchFn(url, { signal: combinada, headers: { Accept: 'application/json' } });
  } catch (error) {
    throw clasificar(error, signal, tiempoLimiteMs);
  }

  if (!respuesta.ok) {
    let detalle = '';
    try { const cuerpo = await respuesta.json(); detalle = typeof cuerpo?.message === 'string' ? cuerpo.message : ''; } catch { /* sin cuerpo útil */ }
    throw new ErrorApi('http', `El servicio respondió con error HTTP ${respuesta.status}${detalle ? `: ${detalle}` : ''}.`, { status: respuesta.status });
  }
  try {
    return await respuesta.json();
  } catch (error) {
    if (signal?.aborted) throw new ErrorApi('cancelada', 'Solicitud cancelada.');
    if (error?.name === 'TimeoutError') throw clasificar(error, signal, tiempoLimiteMs);
    throw new ErrorApi('json', 'El servicio devolvió una respuesta que no es JSON válido.');
  }
}
