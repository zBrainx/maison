import { DIVISIONES, DISPONIBILIDADES, SILUETAS } from './catalogo.js';
import {
  ErrorValidacion, identificador, texto, textoOpcional, precioPositivo, enLista, booleano, listaImagenes,
} from './validaciones.js';

/**
 * Clase abstracta. Las subclases (PrendaGala, PrendaNovia, PrendaXV) sobrescriben
 * complementosPermitidos() y detallesEspecificos(): polimorfismo que usa la ficha (RF-HC-04).
 */
export class Prenda {
  #id; #nombre; #division; #categoria; #coleccionId; #descripcion; #inspiracion;
  #material; #color; #silueta; #precioBase; #imagenes; #disponibilidad; #activo;

  constructor(datos) {
    if (new.target === Prenda) throw new TypeError('Prenda es abstracta: usa PrendaGala, PrendaNovia o PrendaXV.');
    this.#id = identificador(datos.id, 'id');
    this.#division = enLista(datos.division, DIVISIONES, 'division');
    this.nombre = datos.nombre;
    this.categoria = datos.categoria;
    this.coleccionId = datos.coleccionId;
    this.descripcion = datos.descripcion;
    this.inspiracion = datos.inspiracion;
    this.material = datos.material;
    this.color = datos.color;
    this.silueta = datos.silueta;
    this.precioBase = datos.precioBase;
    this.imagenes = datos.imagenes;
    this.disponibilidad = datos.disponibilidad ?? 'Sobre pedido';
    this.activo = datos.activo ?? true;
  }

  get id() { return this.#id; }
  get division() { return this.#division; }
  get nombre() { return this.#nombre; }
  set nombre(v) { this.#nombre = texto(v, 'nombre', { max: 100 }); }
  get categoria() { return this.#categoria; }
  set categoria(v) { this.#categoria = texto(v, 'categoria', { max: 60 }); }
  get coleccionId() { return this.#coleccionId; }
  set coleccionId(v) { this.#coleccionId = identificador(v, 'coleccionId'); }
  get descripcion() { return this.#descripcion; }
  set descripcion(v) { this.#descripcion = texto(v, 'descripcion', { max: 1500 }); }
  get inspiracion() { return this.#inspiracion; }
  set inspiracion(v) { this.#inspiracion = textoOpcional(v, 'inspiracion', { max: 500 }); }
  get material() { return this.#material; }
  set material(v) { this.#material = texto(v, 'material', { max: 60 }); }
  get color() { return this.#color; }
  set color(v) { this.#color = texto(v, 'color', { max: 40 }); }
  get silueta() { return this.#silueta; }
  set silueta(v) { this.#silueta = enLista(v, SILUETAS, 'silueta'); }
  get precioBase() { return this.#precioBase; }
  set precioBase(v) { this.#precioBase = precioPositivo(v, 'precioBase'); }
  get imagenes() { return [...this.#imagenes]; }
  set imagenes(v) { this.#imagenes = listaImagenes(v, 'imagenes', { min: 2 }); }
  get disponibilidad() { return this.#disponibilidad; }
  set disponibilidad(v) { this.#disponibilidad = enLista(v, DISPONIBILIDADES, 'disponibilidad'); }
  get activo() { return this.#activo; }
  set activo(v) { this.#activo = booleano(v, 'activo'); }

  /** Polimórfico: complementos que admite esta prenda en Atelier. */
  complementosPermitidos() { return []; }

  /** Polimórfico: texto corto bajo el nombre en las tarjetas (en XV, la temática). */
  etiquetaCategoria() { return this.categoria; }

  /** Polimórfico: pares {etiqueta, valor} propios de la división, para la ficha. */
  detallesEspecificos() { return []; }

  toJSON() {
    return {
      id: this.#id, nombre: this.#nombre, division: this.#division, categoria: this.#categoria,
      coleccionId: this.#coleccionId, descripcion: this.#descripcion, inspiracion: this.#inspiracion,
      material: this.#material, color: this.#color, silueta: this.#silueta, precioBase: this.#precioBase,
      imagenes: [...this.#imagenes], disponibilidad: this.#disponibilidad, activo: this.#activo,
    };
  }
}

/** Evita que una subclase se construya con datos de otra división. */
export function exigirDivision(datos, division) {
  if (datos.division !== undefined && datos.division !== division) {
    throw new ErrorValidacion('division', `Esta prenda pertenece a la división ${division}.`);
  }
}
