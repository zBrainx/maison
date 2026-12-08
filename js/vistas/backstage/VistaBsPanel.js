import { VistaBase } from '../VistaBase.js';
import { h } from '../../utilidades/dom.js';

const ATAJOS = [['bk-disenos', 'Diseños'], ['bk-colecciones', 'Colecciones'], ['bk-clientes', 'Clientes'], ['bk-citas', 'Citas'], ['bk-encargos', 'Encargos'], ['bk-contenido', 'Contenido'], ['bk-datos', 'Datos']];

export class VistaBsPanel extends VistaBase {
  #raiz = null;
  get titulo() { return 'Indicadores'; }

  render() {
    const ind = this.casa.indicadores();
    const caja = (valor, rotulo) => h('div', {}, h('dd', { texto: String(valor) }), h('dt', { texto: rotulo }));
    this.#raiz = h('article', {},
      h('p', { class: 'ruta', texto: 'Backstage / Indicadores' }), h('h1', { texto: 'Indicadores' }),
      h('p', { texto: 'Cifras calculadas a partir de los registros; se actualizan con cada cambio.' }),
      h('dl', { class: 'indicadores' }, caja(ind.prendasActivas, 'Prendas activas'), caja(ind.coleccionesActivas, 'Colecciones activas'),
        caja(ind.citasPendientes, 'Citas pendientes'), caja(ind.encargosEnProceso, 'Encargos en proceso')),
      h('h2', { texto: 'Gestionar' }),
      h('div', { class: 'ficha-acciones' }, ATAJOS.map(([id, etiqueta]) => h('button', { type: 'button', class: 'btn btn-secundario', datos: { destino: id }, texto: etiqueta }))));
    return this.#raiz;
  }
  mount() {
    this.escuchar(this.#raiz, 'click', (e) => { const b = e.target.closest('button[data-destino]'); if (b) this.ctx.gestor.navegar(b.dataset.destino); });
  }
  unmount() { super.unmount(); this.#raiz = null; }
}
