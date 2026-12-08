import { SERVICIOS, ESTADOS_CITA, DIVISIONES } from './catalogo.js';
import {
  ErrorValidacion, identificador, identificadorOpcional, enLista, fechaISO, hora, textoOpcional, marcaTiempo,
} from './validaciones.js';

/**
 * Máquina de estados: Pendiente → Confirmada → Realizada; Pendiente/Confirmada → Cancelada.
 * Las reglas de agenda (horario, duplicidad) viven en CasaDeModas (etapa 8).
 */
export class Cita {
  #id; #clienteId; #servicio; #fecha; #hora; #division; #prendaId; #cotizacionId;
  #observaciones; #estado; #fechaRegistro;

  constructor(datos) {
    this.#id = identificador(datos.id, 'id');
    this.#clienteId = identificador(datos.clienteId, 'clienteId');
    this.#servicio = enLista(datos.servicio, SERVICIOS, 'servicio');
    this.#fecha = fechaISO(datos.fecha, 'fecha');
    this.#hora = hora(datos.hora, 'hora');
    this.#division = enLista(datos.division, DIVISIONES, 'division');
    this.#prendaId = identificadorOpcional(datos.prendaId, 'prendaId');
    this.#cotizacionId = identificadorOpcional(datos.cotizacionId, 'cotizacionId');
    this.#observaciones = textoOpcional(datos.observaciones, 'observaciones', { max: 500 });
    this.#estado = enLista(datos.estado ?? 'Pendiente', ESTADOS_CITA, 'estado');
    this.#fechaRegistro = marcaTiempo(datos.fechaRegistro ?? new Date().toISOString(), 'fechaRegistro');
  }

  get id() { return this.#id; }
  get clienteId() { return this.#clienteId; }
  get servicio() { return this.#servicio; }
  get fecha() { return this.#fecha; }
  get hora() { return this.#hora; }
  get division() { return this.#division; }
  get prendaId() { return this.#prendaId; }
  get cotizacionId() { return this.#cotizacionId; }
  get observaciones() { return this.#observaciones; }
  get estado() { return this.#estado; }
  get fechaRegistro() { return this.#fechaRegistro; }

  /** Una cita activa ocupa su horario. Cancelar lo libera. */
  get esActiva() { return this.#estado === 'Pendiente' || this.#estado === 'Confirmada'; }

  /** Instante de inicio en hora local. */
  get inicio() {
    const [a, m, d] = this.#fecha.split('-').map(Number);
    const [h, min] = this.#hora.split(':').map(Number);
    return new Date(a, m - 1, d, h, min);
  }

  confirmar(ahora = new Date()) {
    if (this.#estado !== 'Pendiente') throw new ErrorValidacion('estado', 'Solo se puede confirmar una cita pendiente.');
    if (this.inicio <= ahora) throw new ErrorValidacion('estado', 'No se puede confirmar una cita vencida.');
    this.#estado = 'Confirmada';
  }

  cancelar() {
    if (!this.esActiva) throw new ErrorValidacion('estado', 'Solo se puede cancelar una cita pendiente o confirmada.');
    this.#estado = 'Cancelada';
  }

  marcarRealizada(ahora = new Date()) {
    if (this.#estado !== 'Confirmada') throw new ErrorValidacion('estado', 'Solo se puede marcar como realizada una cita confirmada.');
    if (this.inicio > ahora) throw new ErrorValidacion('estado', 'La cita aún no ha comenzado.');
    this.#estado = 'Realizada';
  }

  toJSON() {
    return {
      id: this.#id, clienteId: this.#clienteId, servicio: this.#servicio, fecha: this.#fecha, hora: this.#hora,
      division: this.#division, prendaId: this.#prendaId, cotizacionId: this.#cotizacionId,
      observaciones: this.#observaciones, estado: this.#estado, fechaRegistro: this.#fechaRegistro,
    };
  }

  static desdeJSON(datos) { return new Cita(datos); }
}
