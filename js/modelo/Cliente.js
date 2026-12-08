import { identificador, texto, correo, textoOpcional } from './validaciones.js';

/** Cliente adulto ficticio. El correo se compara sin distinguir mayúsculas (claveCorreo). */
export class Cliente {
  #id; #nombre; #correo; #telefono;

  constructor(datos) {
    this.#id = identificador(datos.id, 'id');
    this.nombre = datos.nombre;
    this.correo = datos.correo;
    this.telefono = datos.telefono;
  }

  get id() { return this.#id; }
  get nombre() { return this.#nombre; }
  set nombre(v) { this.#nombre = texto(v, 'nombre', { max: 100 }); }
  get correo() { return this.#correo; }
  set correo(v) { this.#correo = correo(v, 'correo'); }
  get claveCorreo() { return this.#correo.toLowerCase(); }
  get telefono() { return this.#telefono; }
  set telefono(v) { this.#telefono = textoOpcional(v, 'telefono', { max: 20 }); }

  toJSON() { return { id: this.#id, nombre: this.#nombre, correo: this.#correo, telefono: this.#telefono }; }
  static desdeJSON(datos) { return new Cliente(datos); }
}
