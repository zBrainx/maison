import { ErrorValidacion } from '../modelo/validaciones.js';

/**
 * Los constructores del dominio lanzan el PRIMER error de campo. Para mostrar todos a la vez se
 * vuelve a construir sustituyendo cada campo inválido por un valor de ejemplo hasta que no haya más.
 * `construir(datos)` no debe tener efectos secundarios.
 * @returns {Record<string,string>} errores por campo ({} si construir() no falla por validación)
 */
export function recolectarErroresDeCampo(construir, datos, ejemplos) {
  const errores = {};
  const trabajo = { ...datos };
  const maximo = Object.keys(ejemplos).length + 1;
  for (let i = 0; i < maximo; i++) {
    try { construir(trabajo); return errores; } catch (error) {
      const campo = error?.campo;
      if (!(error instanceof ErrorValidacion) || !campo || errores[campo] || !(campo in ejemplos)) {
        if (error instanceof ErrorValidacion && campo && !errores[campo]) errores[campo] = error.message;
        else if (!Object.keys(errores).length) errores._general = error.message;
        return errores;
      }
      errores[campo] = error.message;
      trabajo[campo] = ejemplos[campo];
    }
  }
  return errores;
}
