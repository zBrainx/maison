import { h } from '../utilidades/dom.js';
import { formatearMXN, formatearFecha } from '../utilidades/formato.js';
import { MONEDAS } from '../modelo/catalogo.js';
import { PaisesService } from '../servicios/PaisesService.js';

const SELECCIONA = { valor: '', etiqueta: 'Selecciona…' };
const DOS_DECIMALES = new Intl.NumberFormat('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** «1,859.00 USD»: importe + código ISO. Se evita el símbolo ($ es ambiguo entre MXN y USD). */
export const formatearMoneda = (moneda, n) => `${DOS_DECIMALES.format(n)} ${moneda}`;
const tasaTexto = (t) => t.toLocaleString('es-MX', { maximumFractionDigits: 6 });

/**
 * Conversión de la cotización de MXN a USD/EUR (RF-API-02…04).
 * Estados: reposo → cargando → exito | error (con Reintentar y, si existe, respaldo) | sin-conversion.
 * Una respuesta de una solicitud anterior se ignora si el usuario cambió de moneda o salió de la vista.
 * servicios: { conversion: ConversionService, paises: PaisesService }
 */
export class PanelConversion {
  #servicios; #total; #alConvertir; #simulacion;
  #estado = 'reposo'; #conversion; #ultimo = null; #id = 0; #control = null; #ac = new AbortController();
  #raiz; #selPais; #selMoneda; #boton; #sugerencia; #zona; #avisoPaises; #paises = [];

  constructor({ servicios, total, conversion = null, alConvertir = () => {}, simulacion = { modo: '' } }) {
    this.#servicios = servicios; this.#total = total; this.#conversion = conversion; this.#alConvertir = alConvertir; this.#simulacion = simulacion;
    if (conversion) this.#estado = conversion.esRespaldo ? 'respaldo' : 'exito';
  }

  render() {
    this.#selPais = h('select', { id: 'conv-pais', 'aria-describedby': 'conv-sugerencia' }, h('option', { value: '', texto: 'Cargando países…' }));
    this.#selPais.disabled = true;
    this.#selMoneda = h('select', { id: 'conv-moneda', 'aria-describedby': 'conv-error' },
      [SELECCIONA, ...MONEDAS.map((m) => ({ valor: m, etiqueta: m === 'USD' ? 'USD · dólar estadounidense' : 'EUR · euro' }))].map((o) => h('option', { value: o.valor, texto: o.etiqueta })));
    this.#selMoneda.value = this.#conversion?.moneda ?? '';
    this.#boton = h('button', { type: 'button', class: 'btn', datos: { accion: 'convertir' }, texto: 'Convertir' });
    this.#sugerencia = h('p', { class: 'nota', id: 'conv-sugerencia', role: 'status', 'aria-live': 'polite' });
    this.#avisoPaises = h('p', { class: 'nota', role: 'status' });
    this.#zona = h('div', { class: 'conv-estado', role: 'status', 'aria-live': 'polite' });
    this.#raiz = h('section', { class: 'conversion', 'aria-labelledby': 'conv-titulo' },
      h('h3', { id: 'conv-titulo', texto: 'Conversión de moneda (opcional)' }),
      h('p', { class: 'nota', texto: `Estima el total de ${formatearMXN(this.#total)} MXN en otra moneda con tasas de referencia de Frankfurter. No es un precio comercial.` }),
      this.#simulacion.modo && h('p', { class: 'aviso-simulacion', role: 'status', texto: 'Simulación de fallo activa (Backstage > Datos). Los resultados NO son datos reales.' }),
      h('div', { class: 'form-rejilla' },
        h('div', { class: 'campo' }, h('label', { for: 'conv-pais', texto: 'País del cliente (opcional)' }), this.#selPais, this.#avisoPaises),
        h('div', { class: 'campo' }, h('label', { for: 'conv-moneda', texto: 'Moneda de destino' }), this.#selMoneda),
        h('div', { class: 'campo campo-accion' }, this.#boton)),
      this.#sugerencia, this.#zona);
    this.#pintar();
    return this.#raiz;
  }

  mount() {
    const { signal } = this.#ac;
    this.#raiz.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-accion]');
      if (!b) return;
      if (b.dataset.accion === 'convertir' || b.dataset.accion === 'reintentar') this.#convertir();
      else if (b.dataset.accion === 'respaldo') this.#usarRespaldo();
    }, { signal });
    this.#selMoneda.addEventListener('change', () => this.#reiniciar(), { signal });
    this.#selPais.addEventListener('change', () => this.#alElegirPais(), { signal });
    this.#cargarPaises();
  }

  /** Cancela cualquier solicitud en curso: al salir de la vista no debe quedar nada activo ni aplicarse respuestas tardías. */
  destruir() { this.#id++; this.#control?.abort(); this.#ac.abort(); }

  // ---------------------------------------------------------------- países
  async #cargarPaises() {
    const id = this.#id;
    try {
      const r = await this.#servicios.paises.listar({ signal: this.#ac.signal });
      if (this.#ac.signal.aborted) return;
      this.#paises = r.paises;
      this.#selPais.replaceChildren(h('option', { value: '', texto: 'Selecciona (opcional)…' }), ...r.paises.map((p) => h('option', { value: p.codigo, texto: p.nombre })));
      this.#selPais.disabled = false;
      this.#avisoPaises.textContent = r.esRespaldo ? 'Lista local de respaldo (no se pudo consultar el servicio de países).' : '';
    } catch (error) {
      if (this.#ac.signal.aborted || id !== this.#id && error?.tipo === 'cancelada') return;
      this.#selPais.replaceChildren(h('option', { value: '', texto: 'No disponible' }));
      this.#avisoPaises.textContent = 'El catálogo de países no está disponible. Elige la moneda manualmente.';
    }
  }

  #alElegirPais() {
    const pais = this.#paises.find((p) => p.codigo === this.#selPais.value);
    const { moneda, mensaje } = PaisesService.sugerirMoneda(pais);
    this.#sugerencia.textContent = mensaje;
    if (moneda) { this.#selMoneda.value = moneda; this.#reiniciar(); }
  }

  // ---------------------------------------------------------------- conversión
  #reiniciar() {
    this.#id++; this.#control?.abort(); this.#control = null;    // ignora la respuesta pendiente (RF-API-03)
    const habia = this.#conversion;
    this.#estado = 'reposo'; this.#conversion = null; this.#ultimo = null;
    if (habia) this.#alConvertir(null);
    this.#pintar();
  }

  async #convertir() {
    const moneda = this.#selMoneda.value;
    if (!moneda) { this.#estado = 'validacion'; this.#pintar(); this.#selMoneda.focus(); return; }
    this.#id++; this.#control?.abort();
    const id = this.#id;
    this.#control = new AbortController();
    this.#estado = 'cargando'; this.#pintar();

    let resultado;
    try { resultado = await this.#servicios.conversion.convertir(this.#total, moneda, { signal: this.#control.signal }); }
    catch (error) { resultado = { estado: 'error', error, respaldo: null }; }
    if (id !== this.#id) return;                                  // respuesta obsoleta: se descarta
    if (resultado.estado === 'cancelada') { this.#estado = 'reposo'; this.#pintar(); return; }
    if (resultado.estado === 'exito') {
      this.#conversion = resultado.conversion; this.#estado = 'exito';
      this.#alConvertir(resultado.conversion);
    } else { this.#ultimo = { ...resultado, moneda }; this.#estado = 'error'; }
    this.#pintar();
  }

  #usarRespaldo() {
    const moneda = this.#ultimo?.moneda;
    const conversion = moneda ? this.#servicios.conversion.desdeRespaldo(this.#total, moneda) : null;
    if (!conversion) { this.#estado = 'sin-conversion'; this.#pintar(); return; }
    this.#conversion = conversion; this.#estado = 'respaldo';
    this.#alConvertir(conversion);
    this.#pintar();
  }

  // ---------------------------------------------------------------- presentación
  #pintar() {
    const cargando = this.#estado === 'cargando';
    this.#boton.disabled = cargando;                                // deshabilitado mientras dura la solicitud
    this.#boton.textContent = cargando ? 'Convirtiendo…' : 'Convertir';
    this.#boton.setAttribute('aria-busy', String(cargando));
    this.#zona.replaceChildren(...[this.#contenido()].flat().filter(Boolean));
  }

  #contenido() {
    switch (this.#estado) {
      case 'validacion': return h('p', { class: 'campo-error', id: 'conv-error', role: 'alert', texto: 'Elige una moneda de destino (USD o EUR).' });
      case 'cargando': return h('p', { class: 'cargando', texto: 'Consultando la tasa de cambio…' });
      case 'exito': case 'respaldo': return this.#resultado(this.#conversion);
      case 'sin-conversion': return this.#sinConversion();
      case 'error': {
        const { error, respaldo } = this.#ultimo;
        return h('div', { class: 'conv-error', id: 'conv-error' },
          h('p', { class: 'panel-mensaje panel-mensaje-error', role: 'alert', texto: `No se pudo obtener la conversión. ${error.message}` }),
          h('div', { class: 'ficha-acciones' },
            h('button', { type: 'button', class: 'btn', datos: { accion: 'reintentar' }, texto: 'Reintentar' }),
            respaldo && h('button', { type: 'button', class: 'btn btn-secundario', datos: { accion: 'respaldo' },
              texto: `Usar la última tasa guardada (consultada hace ${respaldo.antiguedadDias} ${respaldo.antiguedadDias === 1 ? 'día' : 'días'})` })),
          respaldo
            ? h('p', { class: 'nota', texto: `Respaldo disponible: 1 MXN = ${tasaTexto(respaldo.tasa)} ${respaldo.moneda}, referencia del ${formatearFecha(respaldo.fechaReferencia)}, origen: ${respaldo.fuente}. No es una tasa actual.` })
            : h('p', { class: 'nota', texto: 'No hay una tasa guardada para usar como respaldo. El total sigue en MXN.' }));
      }
      default: return null;
    }
  }

  #sinConversion() {
    return h('p', { class: 'panel-mensaje panel-mensaje-error', role: 'alert', texto: `Conversión no disponible por ahora. El total se mantiene en ${formatearMXN(this.#total)} MXN.` });
  }

  #resultado(c) {
    return h('div', { class: `conv-resultado ${c.esRespaldo ? 'es-respaldo' : ''}` },
      c.esRespaldo && h('p', { class: 'aviso-simulacion', texto: `Tasa de respaldo: consultada el ${formatearFecha(c.consultadaEn.slice(0, 10))}. No es una tasa actual.` }),
      h('p', { class: 'conv-total' }, `${formatearMXN(this.#total)} MXN ≈ `, h('strong', { texto: formatearMoneda(c.moneda, c.resultado) })),
      h('dl', { class: 'detalles' },
        h('dt', { texto: 'Tasa' }), h('dd', { texto: `1 MXN = ${tasaTexto(c.tasa)} ${c.moneda}` }),
        h('dt', { texto: 'Fecha de referencia' }), h('dd', {}, h('time', { datetime: c.fechaReferencia, texto: formatearFecha(c.fechaReferencia) })),
        h('dt', { texto: 'Fuente' }), h('dd', { texto: c.fuente + (c.esRespaldo ? ' · respaldo guardado' : '') })));
  }
}
