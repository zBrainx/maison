import { VistaBase } from '../VistaBase.js';
import { h } from '../../utilidades/dom.js';
import { CasaDeModas } from '../../modelo/CasaDeModas.js';
import { StorageService } from '../../servicios/StorageService.js';
import { hoyLocalISO } from '../../modelo/validaciones.js';
import { confirmar } from '../../componentes/Modal.js';
import { MODOS_SIMULACION } from '../../servicios/SimuladorApi.js';

const ROTULOS = { prendas: 'Diseños', colecciones: 'Colecciones', clientes: 'Clientes', citas: 'Citas', cotizaciones: 'Cotizaciones', encargos: 'Encargos', tecnicas: 'Técnicas', eventos: 'Eventos', articulos: 'Artículos' };
const LIMITE_BYTES = 5_000_000;

/** Gestión de datos (M20): conteos, estado de guardado, respaldo JSON, importación validada y restablecimiento. */
export class VistaBsDatos extends VistaBase {
  #raiz = null; #estado = null; #conteos = null; #mensaje = null; #archivo = null;
  get titulo() { return 'Gestión de datos'; }
  get #repo() { return this.ctx.repositorio; }

  render() {
    this.#estado = h('p', { class: 'estado-datos', role: 'status' });
    this.#conteos = h('dl', { class: 'detalles' });
    this.#mensaje = h('p', { class: 'panel-mensaje', role: 'status', tabindex: '-1' });
    this.#archivo = h('input', { type: 'file', id: 'archivo-respaldo', accept: '.json,application/json' });
    this.#raiz = h('article', {},
      h('p', { class: 'ruta', texto: 'Backstage / Datos' }), h('h1', { texto: 'Gestión de datos' }),
      h('p', { texto: 'Los datos viven solo en este navegador (localStorage); no se comparten entre dispositivos.' }),
      this.#estado, this.#mensaje,
      h('h2', { texto: 'Registros' }), this.#conteos,
      h('h2', { texto: 'Respaldo' }),
      h('div', { class: 'ficha-acciones' }, h('button', { type: 'button', class: 'btn', datos: { accion: 'exportar' }, texto: 'Exportar respaldo (JSON)' })),
      h('div', { class: 'campo', style: 'max-width:28rem;margin-top:1rem' }, h('label', { for: 'archivo-respaldo', texto: 'Importar respaldo (.json)' }), this.#archivo,
        h('span', { class: 'campo-ayuda', texto: 'Se valida el archivo completo antes de reemplazar nada.' })),
      h('h2', { texto: 'Simulación de fallos de la API' }),
      h('p', { texto: 'Para pruebas y defensa técnica: fuerza un fallo controlado en las APIs externas (conversión de moneda y países). Los datos simulados nunca se presentan como actuales; mientras haya una simulación activa se avisa en el Atelier. Se desactiva al recargar.' }),
      h('div', { class: 'campo', style: 'max-width:28rem' }, h('label', { for: 'sim-modo', texto: 'Modo de simulación' }),
        h('select', { id: 'sim-modo' }, MODOS_SIMULACION.map((m) => h('option', { value: m.valor, texto: m.etiqueta }))),
        h('span', { class: 'campo-ayuda', id: 'sim-estado', role: 'status' })),
      h('h2', { texto: 'Datos de demostración' }),
      h('p', { texto: 'Restablecer vuelve a cargar las semillas y descarta todos los cambios.' }),
      h('button', { type: 'button', class: 'btn btn-peligro', datos: { accion: 'restablecer' }, texto: 'Restablecer datos de demostración' }));
    const sel = this.#raiz.querySelector('#sim-modo');
    sel.value = this.ctx.simulacion.modo;
    this.#raiz.querySelector('#sim-estado').textContent = sel.value ? 'Simulación ACTIVA.' : '';
    this.#actualizar();
    return this.#raiz;
  }

  #actualizar() {
    const c = this.casa.conteos();
    this.#conteos.replaceChildren(...Object.entries(ROTULOS).flatMap(([k, r]) => [h('dt', { texto: r }), h('dd', { texto: String(c[k]) })]));
    const ultimo = this.#repo?.ultimoGuardado;
    this.#estado.textContent = !this.#repo ? 'Sin persistencia: los datos no se pudieron cargar.'
      : this.#repo.soloMemoria ? 'Atención: los cambios están solo en memoria y se perderán al cerrar la página.'
      : ultimo?.ok === false ? 'El último guardado falló.' : 'Estado de guardado: los datos están guardados en este navegador.';
  }

  #avisar(texto, tipo) { this.#mensaje.textContent = texto; this.#mensaje.className = `panel-mensaje panel-mensaje-${tipo}`; this.#mensaje.focus(); }

  mount() {
    this.escuchar(this.#raiz, 'click', async (e) => {
      const accion = e.target.closest('button[data-accion]')?.dataset.accion;
      if (accion === 'exportar') this.#exportar();
      if (accion === 'restablecer') await this.#restablecer();
    });
    this.escuchar(this.#archivo, 'change', () => this.#importar(this.#archivo.files[0]));
    const sel = this.#raiz.querySelector('#sim-modo');
    this.escuchar(sel, 'change', () => {
      this.ctx.simulacion.modo = sel.value;
      this.#raiz.querySelector('#sim-estado').textContent = sel.value ? 'Simulación ACTIVA: las peticiones a APIs externas fallarán como se indica.' : 'Simulación desactivada.';
    });
  }

  #exportar() {
    const envoltorio = { app: 'maison-elegance', version: StorageService.VERSION, exportadoEn: new Date().toISOString(), datos: this.casa.toJSON() };
    const url = URL.createObjectURL(new Blob([JSON.stringify(envoltorio, null, 2)], { type: 'application/json' }));
    const enlace = h('a', { href: url, download: `maison-respaldo-${hoyLocalISO()}.json` });
    document.body.append(enlace);
    enlace.click();
    enlace.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    this.#avisar('Respaldo exportado.', 'exito');
  }

  async #importar(archivo) {
    if (!archivo) return;
    const limpiar = () => { this.#archivo.value = ''; };
    try {
      if (archivo.size > LIMITE_BYTES) throw new Error('El archivo supera el tamaño máximo (5 MB).');
      let json;
      try { json = JSON.parse(await archivo.text()); } catch { throw new Error('El archivo no contiene JSON válido.'); }
      const envuelto = json && typeof json === 'object' && 'datos' in json && 'version' in json;
      if (envuelto && json.version !== StorageService.VERSION) throw new Error(`Versión de respaldo no compatible (${json.version}).`);
      const nueva = CasaDeModas.desdeJSON(envuelto ? json.datos : json);   // valida estructura, ids y referencias
      const c = nueva.conteos();
      const resumen = `${c.prendas} diseños, ${c.colecciones} colecciones, ${c.clientes} clientes, ${c.citas} citas, ${c.encargos} encargos`;
      const ok = await confirmar({ titulo: 'Importar respaldo', mensaje: `Se reemplazarán TODOS los datos actuales por el respaldo (${resumen}). Esta acción no se puede deshacer.`, textoConfirmar: 'Importar', peligroso: true });
      if (!ok) { limpiar(); return; }
      this.#repo.reemplazar(nueva);
      this.#actualizar();
      this.#avisar(`Respaldo importado: ${resumen}.`, 'exito');
    } catch (error) {
      this.#avisar(`No se importó nada: ${error.message}`, 'error');   // el estado anterior se conserva
    }
    limpiar();
  }

  async #restablecer() {
    const ok = await confirmar({ titulo: 'Restablecer datos', mensaje: 'Se perderán todos los cambios y se cargarán los datos de demostración. Esta acción no se puede deshacer.', textoConfirmar: 'Restablecer', peligroso: true });
    if (!ok) return;
    try { await this.#repo.restablecer(); this.#actualizar(); this.#avisar('Datos de demostración restablecidos.', 'exito'); }
    catch (error) { this.#avisar(`No se pudo restablecer: ${error.message}`, 'error'); }
  }

  unmount() { super.unmount(); this.#raiz = null; }
}
