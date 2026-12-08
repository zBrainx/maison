import { ETAPAS_ENCARGO } from './catalogo.js';
import { ErrorValidacion, identificador, fechaISO } from './validaciones.js';

/** Progreso = etapas completadas / 8 × 100. Se avanza una etapa a la vez; Entrega es terminal. */
export class Encargo {
  #id; #clienteId; #cotizacionId; #fechaEstimada; #historial;

  constructor(datos) {
    this.#id = identificador(datos.id, 'id');
    this.#clienteId = identificador(datos.clienteId, 'clienteId');
    this.#cotizacionId = identificador(datos.cotizacionId, 'cotizacionId');
    this.#fechaEstimada = fechaISO(datos.fechaEstimada, 'fechaEstimada');
    this.#historial = Encargo.#validarHistorial(datos.historial ?? [], datos.etapasCompletadas ?? 0);
  }

  static #validarHistorial(historial, completadas) {
    if (!Array.isArray(historial)) throw new ErrorValidacion('historial', 'El historial debe ser una lista.');
    if (!Number.isInteger(completadas) || completadas < 0 || completadas > ETAPAS_ENCARGO.length) {
      throw new ErrorValidacion('etapasCompletadas', 'Las etapas completadas deben estar entre 0 y 8.');
    }
    if (historial.length !== completadas) {
      throw new ErrorValidacion('historial', 'El historial no coincide con las etapas completadas.');
    }
    return historial.map((h, i) => {
      if (h?.etapa !== ETAPAS_ENCARGO[i]) throw new ErrorValidacion('historial', `La etapa ${i + 1} debe ser «${ETAPAS_ENCARGO[i]}».`);
      return { etapa: h.etapa, fecha: fechaISO(h.fecha, 'fecha') };
    });
  }

  get id() { return this.#id; }
  get clienteId() { return this.#clienteId; }
  get cotizacionId() { return this.#cotizacionId; }
  get fechaEstimada() { return this.#fechaEstimada; }
  get etapasCompletadas() { return this.#historial.length; }
  get historial() { return this.#historial.map((h) => ({ ...h })); }
  get entregado() { return this.#historial.length === ETAPAS_ENCARGO.length; }
  get progreso() { return (this.#historial.length / ETAPAS_ENCARGO.length) * 100; }
  /** Etapa en curso, o «Entregado» al completar las ocho. */
  get estado() { return this.entregado ? 'Entregado' : ETAPAS_ENCARGO[this.#historial.length]; }

  avanzar(fecha) {
    if (this.entregado) throw new ErrorValidacion('estado', 'El encargo ya fue entregado; no admite más avances.');
    this.#historial.push({ etapa: ETAPAS_ENCARGO[this.#historial.length], fecha: fechaISO(fecha, 'fecha') });
  }

  toJSON() {
    return {
      id: this.#id, clienteId: this.#clienteId, cotizacionId: this.#cotizacionId,
      fechaEstimada: this.#fechaEstimada, etapasCompletadas: this.#historial.length, historial: this.historial,
    };
  }

  static desdeJSON(datos) { return new Encargo(datos); }
}
