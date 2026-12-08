/**
 * Simulación CONTROLADA de fallos de las APIs externas (para pruebas y defensa técnica).
 * Devuelve un `fetch` que, según `estado.modo`, simula el fallo; sin modo, usa el fetch real.
 * Los datos simulados nunca se presentan como actuales: la interfaz muestra un aviso mientras hay un modo activo.
 */
export const MODOS_SIMULACION = Object.freeze([
  { valor: '', etiqueta: 'Sin simulación (API real)' },
  { valor: 'red', etiqueta: 'Sin conexión (error de red)' },
  { valor: 'http503', etiqueta: 'Error HTTP 503' },
  { valor: 'json', etiqueta: 'Respuesta que no es JSON' },
  { valor: 'incompleto', etiqueta: 'Datos incompletos (sin tasa)' },
  { valor: 'tiempo', etiqueta: 'Tiempo agotado (no responde)' },
]);

export function crearFetchSimulable(estado, fetchReal = (...a) => fetch(...a)) {
  return (url, opciones = {}) => {
    switch (estado.modo) {
      case 'red': return Promise.reject(new TypeError('Failed to fetch (simulado)'));
      case 'http503': return Promise.resolve(new Response(JSON.stringify({ message: 'Servicio no disponible (simulado)' }), { status: 503, headers: { 'Content-Type': 'application/json' } }));
      case 'json': return Promise.resolve(new Response('{ esto no es JSON', { status: 200 }));
      case 'incompleto': return Promise.resolve(new Response(JSON.stringify({ date: '2026-01-01' }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
      case 'tiempo': return new Promise((_, rechazar) => {
        const { signal } = opciones;
        if (signal?.aborted) rechazar(signal.reason);
        signal?.addEventListener('abort', () => rechazar(signal.reason), { once: true });   // solo termina al agotarse el tiempo o cancelarse
      });
      default: return fetchReal(url, opciones);
    }
  };
}
