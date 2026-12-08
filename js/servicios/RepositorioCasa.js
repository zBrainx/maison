import { CasaDeModas } from '../modelo/CasaDeModas.js';

const AVISOS_CARGA = {
  corrupto: 'Los datos guardados estaban dañados. Se cargaron los datos de demostración; el texto original quedó en una clave de respaldo del navegador.',
  version: 'Los datos guardados pertenecen a una versión incompatible. Se cargaron los datos de demostración.',
  'sin-almacenamiento': 'Este navegador no permite guardar datos. Los cambios se conservarán solo mientras la página esté abierta.',
  invalido: 'Los datos guardados no cumplen las reglas del sistema. Se cargaron los datos de demostración.',
};

/**
 * Orquesta semillas + persistencia. Las vistas deben leer `repositorio.casa` en cada uso,
 * porque restablecer() la sustituye por una instancia nueva.
 */
export class RepositorioCasa {
  #almacenamiento; #semillas; #alGuardar;
  #casa = null;
  #desuscribir = null;
  #escuchas = new Set();
  #ultimoGuardado = null;

  constructor({ almacenamiento, semillas, alGuardar = () => {} }) {
    this.#almacenamiento = almacenamiento;
    this.#semillas = semillas;
    this.#alGuardar = alGuardar;
  }

  get casa() { return this.#casa; }
  /** Resultado del último guardado ({ok, motivo?}) o null si aún no se guardó. */
  get ultimoGuardado() { return this.#ultimoGuardado; }
  get soloMemoria() { return this.#almacenamiento.soloMemoria; }

  /** Avisa de cada cambio de datos (también tras restablecer). Devuelve la función para darse de baja. */
  suscribir(escucha) {
    this.#escuchas.add(escucha);
    return () => this.#escuchas.delete(escucha);
  }

  /**
   * Regla de arranque: semillas SOLO si no hay almacenamiento previo (o es inutilizable).
   * Una lista vacía válida se respeta y no se repuebla.
   * @returns {Promise<{casa: CasaDeModas, avisos: Array<{tipo: string, texto: string}>}>}
   */
  async iniciar() {
    const avisos = [];
    const lectura = this.#almacenamiento.cargar();
    let casa = null;

    if (lectura.estado === 'ok') {
      try { casa = CasaDeModas.desdeJSON(lectura.datos); }
      catch (error) { avisos.push({ tipo: 'error', texto: `${AVISOS_CARGA.invalido} (${error.message})` }); }
    } else if (AVISOS_CARGA[lectura.estado]) {
      avisos.push({ tipo: lectura.estado === 'sin-almacenamiento' ? 'info' : 'error', texto: AVISOS_CARGA[lectura.estado] });
    }

    if (!casa) {
      casa = CasaDeModas.desdeJSON(await this.#semillas.cargar());
      this.#adoptar(casa);
      this.guardar();
    } else {
      this.#adoptar(casa);
    }
    return { casa, avisos };
  }

  /** Persiste el estado completo. Informa el resultado por el callback `alGuardar`. */
  guardar() {
    const resultado = this.#almacenamiento.guardar(this.#casa.toJSON());
    this.#ultimoGuardado = resultado;
    this.#alGuardar(resultado);
    return resultado;
  }

  /** Reemplaza todo por las semillas. La confirmación del usuario la pide la interfaz. */
  async restablecer() {
    const casa = CasaDeModas.desdeJSON(await this.#semillas.cargar());
    this.#adoptar(casa);
    this.guardar();
    this.#escuchas.forEach((e) => e());
    return casa;
  }

  /** Sustituye todo el estado por una casa ya validada (importación de respaldo). */
  reemplazar(casa) {
    this.#adoptar(casa);
    const resultado = this.guardar();
    this.#escuchas.forEach((e) => e());
    return resultado;
  }

  #adoptar(casa) {
    this.#desuscribir?.();
    this.#casa = casa;
    this.#desuscribir = casa.suscribir(() => { this.guardar(); this.#escuchas.forEach((e) => e()); });
  }
}
