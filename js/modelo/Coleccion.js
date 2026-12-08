import { DIVISIONES } from './catalogo.js';
import { identificador, texto, textoOpcional, anio, enLista, booleano, rutaLocal } from './validaciones.js';

export class Coleccion {
  #id; #nombre; #division; #temporada; #anio; #inspiracion; #descripcion; #imagen; #activo;

  constructor(datos) {
    this.#id = identificador(datos.id, 'id');
    this.nombre = datos.nombre;
    this.division = datos.division;
    this.temporada = datos.temporada;
    this.anio = datos.anio;
    this.inspiracion = datos.inspiracion;
    this.descripcion = datos.descripcion;
    this.imagen = datos.imagen;
    this.activo = datos.activo ?? true;
  }

  get id() { return this.#id; }
  get nombre() { return this.#nombre; }
  set nombre(v) { this.#nombre = texto(v, 'nombre', { max: 100 }); }
  get division() { return this.#division; }
  set division(v) { this.#division = enLista(v, DIVISIONES, 'division'); }
  get temporada() { return this.#temporada; }
  set temporada(v) { this.#temporada = texto(v, 'temporada', { max: 40 }); }
  get anio() { return this.#anio; }
  set anio(v) { this.#anio = anio(v, 'anio'); }
  get inspiracion() { return this.#inspiracion; }
  set inspiracion(v) { this.#inspiracion = textoOpcional(v, 'inspiracion', { max: 500 }); }
  get descripcion() { return this.#descripcion; }
  set descripcion(v) { this.#descripcion = texto(v, 'descripcion', { max: 1500 }); }
  get imagen() { return this.#imagen; }
  set imagen(v) { this.#imagen = rutaLocal(v, 'imagen'); }
  get activo() { return this.#activo; }
  set activo(v) { this.#activo = booleano(v, 'activo'); }

  toJSON() {
    return {
      id: this.#id, nombre: this.#nombre, division: this.#division, temporada: this.#temporada,
      anio: this.#anio, inspiracion: this.#inspiracion, descripcion: this.#descripcion,
      imagen: this.#imagen, activo: this.#activo,
    };
  }

  static desdeJSON(datos) { return new Coleccion(datos); }
}
