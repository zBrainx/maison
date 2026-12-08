import { PrendaGala } from './PrendaGala.js';
import { PrendaNovia } from './PrendaNovia.js';
import { PrendaXV } from './PrendaXV.js';
import { ErrorValidacion } from './validaciones.js';

const POR_DIVISION = { Gala: PrendaGala, Novia: PrendaNovia, XV: PrendaXV };

/** Reconstruye la subclase correcta a partir de un objeto plano (JSON.parse no recupera clases). */
export function crearPrenda(datos) {
  const Clase = POR_DIVISION[datos?.division];
  if (!Clase) throw new ErrorValidacion('division', 'La división debe ser Gala, Novia o XV.');
  return new Clase(datos);
}
