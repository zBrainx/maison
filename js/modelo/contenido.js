/** Contenido editorial: Tecnica, Evento y Articulo. */
import { CATEGORIAS_ARTICULO } from './catalogo.js';
import {
  identificador, texto, textoOpcional, fechaISO, listaTextos, listaImagenes, listaIdentificadores,
  rutaLocal, enLista, urlHttpOpcional, hoyLocalISO,
} from './validaciones.js';

export class Tecnica {
  #id; #titulo; #categoria; #descripcion; #imagen; #etapas; #disenoIds;

  constructor(d) {
    this.#id = identificador(d.id, 'id');
    this.titulo = d.titulo; this.categoria = d.categoria; this.descripcion = d.descripcion;
    this.imagen = d.imagen; this.etapas = d.etapas; this.disenoIds = d.disenoIds;
  }
  get id() { return this.#id; }
  get titulo() { return this.#titulo; }
  set titulo(v) { this.#titulo = texto(v, 'titulo', { max: 100 }); }
  get categoria() { return this.#categoria; }
  set categoria(v) { this.#categoria = texto(v, 'categoria', { max: 60 }); }
  get descripcion() { return this.#descripcion; }
  set descripcion(v) { this.#descripcion = texto(v, 'descripcion', { max: 1500 }); }
  get imagen() { return this.#imagen; }
  set imagen(v) { this.#imagen = rutaLocal(v, 'imagen'); }
  get etapas() { return [...this.#etapas]; }
  set etapas(v) { this.#etapas = listaTextos(v, 'etapas', { min: 1 }); }
  /** Diseños relacionados (al menos uno). CasaDeModas filtra los inactivos al mostrarlos. */
  get disenoIds() { return [...this.#disenoIds]; }
  set disenoIds(v) { this.#disenoIds = listaIdentificadores(v, 'disenoIds', { min: 1 }); }
  toJSON() {
    return { id: this.#id, titulo: this.#titulo, categoria: this.#categoria, descripcion: this.#descripcion,
      imagen: this.#imagen, etapas: this.etapas, disenoIds: this.disenoIds };
  }
  static desdeJSON(d) { return new Tecnica(d); }
}

export class Evento {
  #id; #titulo; #fecha; #lugar; #coleccionId; #descripcion; #imagenes; #disenoIds;

  constructor(d) {
    this.#id = identificador(d.id, 'id');
    this.titulo = d.titulo; this.fecha = d.fecha; this.lugar = d.lugar; this.coleccionId = d.coleccionId;
    this.descripcion = d.descripcion; this.imagenes = d.imagenes; this.disenoIds = d.disenoIds;
  }
  get id() { return this.#id; }
  get titulo() { return this.#titulo; }
  set titulo(v) { this.#titulo = texto(v, 'titulo', { max: 100 }); }
  get fecha() { return this.#fecha; }
  set fecha(v) { this.#fecha = fechaISO(v, 'fecha'); }
  get lugar() { return this.#lugar; }
  set lugar(v) { this.#lugar = texto(v, 'lugar', { max: 100 }); }
  get coleccionId() { return this.#coleccionId; }
  set coleccionId(v) { this.#coleccionId = identificador(v, 'coleccionId'); }
  get descripcion() { return this.#descripcion; }
  set descripcion(v) { this.#descripcion = texto(v, 'descripcion', { max: 1500 }); }
  get imagenes() { return [...this.#imagenes]; }
  set imagenes(v) { this.#imagenes = listaImagenes(v, 'imagenes', { min: 1 }); }
  /** Lista ordenada: es el orden de aparición en pasarela. */
  get disenoIds() { return [...this.#disenoIds]; }
  set disenoIds(v) { this.#disenoIds = listaIdentificadores(v, 'disenoIds'); }
  /** «Próximo» o «Realizado» según la fecha local indicada (por defecto, hoy). */
  estadoEn(hoy = hoyLocalISO()) { return this.#fecha >= hoy ? 'Próximo' : 'Realizado'; }
  toJSON() {
    return { id: this.#id, titulo: this.#titulo, fecha: this.#fecha, lugar: this.#lugar,
      coleccionId: this.#coleccionId, descripcion: this.#descripcion, imagenes: this.imagenes, disenoIds: this.disenoIds };
  }
  static desdeJSON(d) { return new Evento(d); }
}

export class Articulo {
  #id; #titulo; #autor; #fecha; #categoria; #resumen; #cuerpo; #imagen; #fuente;

  constructor(d) {
    this.#id = identificador(d.id, 'id');
    this.titulo = d.titulo; this.autor = d.autor; this.fecha = d.fecha; this.categoria = d.categoria;
    this.resumen = d.resumen; this.cuerpo = d.cuerpo; this.imagen = d.imagen; this.fuente = d.fuente;
  }
  get id() { return this.#id; }
  get titulo() { return this.#titulo; }
  set titulo(v) { this.#titulo = texto(v, 'titulo', { max: 120 }); }
  get autor() { return this.#autor; }
  set autor(v) { this.#autor = texto(v, 'autor', { max: 80 }); }
  get fecha() { return this.#fecha; }
  set fecha(v) { this.#fecha = fechaISO(v, 'fecha'); }
  get categoria() { return this.#categoria; }
  set categoria(v) { this.#categoria = enLista(v, CATEGORIAS_ARTICULO, 'categoria'); }
  get resumen() { return this.#resumen; }
  set resumen(v) { this.#resumen = texto(v, 'resumen', { max: 300 }); }
  get cuerpo() { return this.#cuerpo; }
  set cuerpo(v) { this.#cuerpo = texto(v, 'cuerpo', { max: 6000 }); }
  get imagen() { return this.#imagen; }
  set imagen(v) { this.#imagen = rutaLocal(v, 'imagen'); }
  /** URL externa opcional. Se muestra siempre como enlace con rel="noopener noreferrer". */
  get fuente() { return this.#fuente; }
  set fuente(v) { this.#fuente = urlHttpOpcional(v, 'fuente'); }
  toJSON() {
    return { id: this.#id, titulo: this.#titulo, autor: this.#autor, fecha: this.#fecha, categoria: this.#categoria,
      resumen: this.#resumen, cuerpo: this.#cuerpo, imagen: this.#imagen, fuente: this.#fuente };
  }
  static desdeJSON(d) { return new Articulo(d); }
}
