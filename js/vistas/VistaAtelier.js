import { VistaBase } from './VistaBase.js';
import { h } from '../utilidades/dom.js';
import { formatearMXN } from '../utilidades/formato.js';
import { CotizadorService, PASOS_ATELIER } from '../servicios/CotizadorService.js';
import { crearBoceto, describirBoceto } from '../componentes/BocetoPrenda.js';
import { confirmar, elegir } from '../componentes/Modal.js';
import { PanelConversion, formatearMoneda } from '../componentes/PanelConversion.js';
import { TIPOS_PRENDA, CONFECCIONES, COLORES, MANGAS, RANGOS_MEDIDAS } from '../modelo/catalogo.js';

const TITULOS = { tipo: 'Tipo de prenda', silueta: 'Silueta', tejido: 'Tejido', color: 'Color', detalles: 'Detalles', confeccion: 'Confección', resumen: 'Resumen' };
const ELEGIR = { valor: '', etiqueta: 'Selecciona…' };
const DIVISION_DE_TIPO = { Gala: 'Gala', 'Cóctel': 'Gala', Traje: 'Gala', Novia: 'Novia', XV: 'XV' };
const ETIQUETA_MEDIDA = { busto: 'Busto / pecho (cm)', cintura: 'Cintura (cm)', cadera: 'Cadera (cm)', estatura: 'Estatura (cm)' };

/**
 * Configurador por pasos (RF-ATL). El borrador es un objeto plano en esta vista; el cálculo y las reglas
 * están en CotizadorService (puro) y la cotización guardada la crea CasaDeModas.
 */
export class VistaAtelier extends VistaBase {
  #cot = new CotizadorService();
  #params; #prenda = null;
  #b; #inicial; #paso = 0; #max = 0; #errores = {}; #avisos = []; #sucio = false; #guardada = null; #recuperado = false; #conversion = null; #panelConv = null;
  #raiz = null; #banner = null; #mensaje = null; #nav = null; #zonaPaso = null; #preview = null;

  constructor(ctx, params = {}) {
    super(ctx);
    this.#params = params;
    const casa = this.casa;
    const origen = params.cotizacionId ? casa.obtenerCotizacion(params.cotizacionId) : null;
    const idPrenda = origen ? origen.prendaId : params.prendaId;
    const prenda = idPrenda ? casa.obtenerPrenda(idPrenda) : null;
    this.#prenda = prenda?.activo ? prenda : null;
    if (idPrenda && !this.#prenda) this.#avisos = ['El diseño elegido ya no está disponible: se inicia desde cero.'];
    this.#inicial = this.#prenda ? this.#cot.borradorDesdePrenda(this.#prenda) : this.#cot.borradorVacio();

    const guardado = !params.prendaId && !origen ? ctx.estado.borradorAtelier : null;
    if (origen) {
      // «Duplicar como borrador»: la cotización original no cambia; se edita una copia.
      this.#b = this.#cot.borradorDesdeConfiguracion(origen.configuracion.toJSON());
      this.#paso = 6; this.#max = 6; this.#sucio = true;
      this.#avisos = [...this.#avisos, `Duplicaste la cotización ${origen.id} como borrador: la original no cambia. Guarda una nueva cotización al terminar.`];
    } else if (guardado) {
      const prendaGuardada = guardado.b.prendaId ? casa.obtenerPrenda(guardado.b.prendaId) : null;
      this.#prenda = prendaGuardada?.activo ? prendaGuardada : null;
      this.#inicial = this.#prenda ? this.#cot.borradorDesdePrenda(this.#prenda) : this.#cot.borradorVacio();
      this.#b = guardado.b; this.#paso = guardado.paso; this.#max = guardado.max; this.#sucio = true; this.#recuperado = true;
    } else {
      this.#b = structuredClone(this.#inicial);
    }
  }

  get titulo() { return 'Atelier Privé'; }
  get #division() { return DIVISION_DE_TIPO[this.#b.tipo] ?? null; }

  // ---------------------------------------------------------------- Estructura
  render() {
    this.#banner = h('div', { class: 'atelier-banner' });
    this.#mensaje = h('div', { class: 'atelier-mensajes', role: 'status', 'aria-live': 'polite' });
    this.#nav = h('ol', { class: 'pasos', 'aria-label': 'Pasos del configurador' });
    this.#zonaPaso = h('div', { class: 'paso-panel' });
    this.#preview = h('aside', { class: 'atelier-preview', 'aria-label': 'Boceto y cotización' });
    this.#raiz = h('article', { class: 'atelier' },
      h('p', { class: 'ruta', texto: 'VÉSPERA Atelier / Atelier Privé' }),
      h('h1', { texto: 'Atelier Privé' }),
      h('p', { texto: 'Configura una prenda exclusiva paso a paso. El boceto y la estimación se actualizan con cada elección.' }),
      this.#banner, this.#mensaje, this.#nav,
      h('div', { class: 'atelier-grid' }, this.#zonaPaso, this.#preview));
    if (this.#recuperado) this.#avisos = ['Se recuperó tu borrador en memoria.', ...this.#avisos];
    this.#pintarTodo();
    return this.#raiz;
  }

  #pintarTodo() { this.#pintarBanner(); this.#pintarMensajes(); this.#pintarNav(); this.#pintarPaso(); this.#pintarPreview(); }

  #pintarBanner() {
    this.#banner.replaceChildren(...(this.#prenda ? [
      h('p', {}, 'Personalizando el diseño ', h('strong', { texto: `${this.#prenda.nombre} (${this.#prenda.id})` }), '. Su tejido original está incluido en la base.'),
      h('button', { type: 'button', class: 'btn btn-secundario btn-chico', datos: { accion: 'desde-cero' }, texto: 'Empezar desde cero' }),
    ] : [h('p', { texto: 'Configuración desde cero con el tarifario de la casa.' })]));
  }

  #pintarMensajes() {
    this.#mensaje.replaceChildren(...this.#avisos.map((a) => h('p', { class: 'aviso-atelier', texto: a })));
  }

  #pintarNav() {
    this.#nav.replaceChildren(...PASOS_ATELIER.map((clave, i) => h('li', { class: i === this.#paso ? 'actual' : '' },
      i <= this.#max
        ? h('button', { type: 'button', class: 'paso-boton', datos: { accion: 'ir', indice: i }, 'aria-current': i === this.#paso ? 'step' : null, texto: `${i + 1}. ${TITULOS[clave]}` })
        : h('span', { class: 'paso-boton inactivo', texto: `${i + 1}. ${TITULOS[clave]}` }))));
  }

  // ---------------------------------------------------------------- Paso actual
  #err(campo) { return h('span', { class: 'campo-error', id: `err-${campo}`, role: 'alert', hidden: !this.#errores[campo], texto: this.#errores[campo] ?? '' }); }

  #radio(nombre, valor, etiqueta, { marcado, extra, deshabilitado, muestra } = {}) {
    return h('label', { class: 'opcion' },
      h('input', { type: 'radio', name: nombre, value: valor, checked: marcado, disabled: deshabilitado, 'aria-describedby': `err-${nombre}` }),
      muestra && h('span', { class: 'muestra', style: `background:${muestra}`, 'aria-hidden': 'true' }),
      h('span', { class: 'opcion-texto', texto: etiqueta }), extra && h('span', { class: 'opcion-precio', texto: extra }));
  }

  #grupo(leyenda, campo, opciones) {
    return h('fieldset', { class: 'grupo-opciones' }, h('legend', { texto: leyenda }), h('div', { class: 'opciones' }, opciones), this.#err(campo));
  }

  #select(nombre, etiqueta, opciones, valor) {
    const sel = h('select', { id: `sel-${nombre}`, name: nombre, 'aria-describedby': `err-${nombre}` }, opciones.map((o) => h('option', { value: o.valor, texto: o.etiqueta })));
    sel.value = valor;
    return h('div', { class: 'campo' }, h('label', { for: `sel-${nombre}`, texto: etiqueta }), sel, this.#err(nombre));
  }

  #contenido(clave) {
    const b = this.#b; const cot = this.#cot; const prenda = this.#prenda;
    switch (clave) {
      case 'tipo':
        return [prenda && h('p', { class: 'nota', texto: 'El tipo lo define el diseño elegido. Para cambiarlo, empieza desde cero.' }),
          this.#grupo('¿Qué prenda quieres crear?', 'tipo', TIPOS_PRENDA.map((t) => this.#radio('tipo', t, t, { marcado: b.tipo === t, deshabilitado: Boolean(prenda) && b.tipo !== t,
            extra: prenda ? null : `base ${formatearMXN(cot.precioBase(t))}` })))];
      case 'silueta':
        return this.#grupo('Silueta', 'silueta', cot.siluetasPara(b.tipo).map((x) => this.#radio('silueta', x, x, { marcado: b.silueta === x })));
      case 'tejido':
        return this.#grupo('Tejido', 'tejido', cot.tejidos.map((t) => {
          const incluido = prenda && prenda.material.toLowerCase() === t.toLowerCase();
          return this.#radio('tejido', t, t, { marcado: b.tejido === t, extra: incluido ? 'incluido' : `+${formatearMXN(cot.suplementoTejido(t))}` });
        }));
      case 'color':
        return this.#grupo('Color', 'color', Object.entries(COLORES).map(([c, hex]) => this.#radio('color', c, c, { marcado: b.color === c, muestra: hex })));
      case 'detalles': {
        const permitidos = cot.detallesPermitidos(b.tipo, prenda);
        const casillas = permitidos.map((d) => h('label', { class: 'opcion' },
          h('input', { type: 'checkbox', name: 'detalle', value: d, checked: b.detalles.includes(d) }), h('span', { class: 'opcion-texto', texto: d }), h('span', { class: 'opcion-precio', texto: `+${formatearMXN(cot.precioDetalle(d))}` })));
        return [h('fieldset', { class: 'grupo-opciones' }, h('legend', { texto: 'Detalles adicionales (opcionales)' }),
            casillas.length ? h('div', { class: 'opciones' }, casillas) : h('p', { class: 'nota', texto: 'Esta prenda no admite detalles adicionales.' }), this.#err('detalles')),
          h('div', { class: 'form-rejilla' },
            this.#select('escote', b.tipo === 'Traje' ? 'Solapa' : 'Escote', [ELEGIR, ...cot.escotesPara(b.tipo).map((e) => ({ valor: e, etiqueta: e }))], b.escote),
            this.#select('mangas', 'Mangas', [ELEGIR, ...MANGAS.map((m) => ({ valor: m, etiqueta: m }))], b.mangas))];
      }
      case 'confeccion':
        return [this.#grupo('Tipo de confección', 'confeccion', CONFECCIONES.map((c) => this.#radio('confeccion', c, c === 'Estándar' ? 'Estándar (incluida)' : 'A medida', { marcado: b.confeccion === c, extra: c === 'A medida' ? `+${formatearMXN(cot.precioConfeccion(c))}` : null }))),
          h('fieldset', { class: 'grupo-opciones medidas', hidden: b.confeccion !== 'A medida' }, h('legend', { texto: 'Medidas ficticias (no escribas datos reales)' }),
            h('div', { class: 'form-rejilla' }, Object.keys(RANGOS_MEDIDAS).map((m) => h('div', { class: 'campo' },
              h('label', { for: `med-${m}`, texto: `${ETIQUETA_MEDIDA[m]}, ${RANGOS_MEDIDAS[m][0]}–${RANGOS_MEDIDAS[m][1]}` }),
              h('input', { id: `med-${m}`, name: m, type: 'number', step: 'any', inputmode: 'decimal', value: b.medidas[m], 'aria-describedby': `err-${m}` }), this.#err(m)))))];
      default: return this.#resumen();
    }
  }

  #resumen() {
    const b = this.#b; const { desglose, total } = this.#cot.calcular(b, this.#prenda);
    const fila = (e, v) => [h('dt', { texto: e }), h('dd', { texto: v || '—' })];
    const g = this.#guardada;
    return [
      h('dl', { class: 'detalles' }, fila('Tipo', b.tipo), fila('Silueta', b.silueta), fila('Tejido', b.tejido), fila('Color', b.color),
        fila(b.tipo === 'Traje' ? 'Solapa' : 'Escote', b.escote), fila('Mangas', b.mangas), fila('Detalles', b.detalles.join(', ') || 'Ninguno'),
        fila('Confección', b.confeccion), b.confeccion === 'A medida' && fila('Medidas (cm)', Object.entries(b.medidas).map(([k, v]) => `${k} ${v}`).join(' · '))),
      h('p', { class: 'total-resumen', texto: `Total estimado: ${formatearMXN(total)} MXN` }),
      h('p', { class: 'nota', texto: `${desglose.length} conceptos incluidos. Una cotización guardada no es un pedido confirmado ni un pago.` }),
      this.#crearPanelConversion(total),
      g && h('div', { class: 'panel-mensaje panel-mensaje-exito', role: 'status' },
        h('p', {}, `Cotización ${g.id} guardada por ${formatearMXN(g.totalMXN)} MXN. Es solo una estimación local.`),
        g.conversion && h('p', { texto: `Conversión guardada: ${formatearMoneda(g.conversion.moneda, g.conversion.resultado)}${g.conversion.esRespaldo ? ' (tasa de respaldo)' : ''}.` }),
        h('div', { class: 'ficha-acciones' }, h('button', { type: 'button', class: 'btn btn-secundario', datos: { accion: 'nueva' }, texto: 'Nueva configuración' }))),
      h('div', { class: 'ficha-acciones' },
        h('button', { type: 'button', class: 'btn', datos: { accion: 'guardar' }, texto: 'Guardar cotización' }),
        h('button', { type: 'button', class: 'btn btn-secundario', datos: { accion: 'cita' }, texto: 'Solicitar cita' }),
        h('button', { type: 'button', class: 'btn btn-secundario btn-peligro-sec', datos: { accion: 'reiniciar' }, texto: 'Reiniciar' })),
    ];
  }

  #crearPanelConversion(total) {
    this.#panelConv?.destruir();
    this.#panelConv = total > 0 ? new PanelConversion({
      servicios: this.ctx.servicios, total, conversion: this.#conversion, simulacion: this.ctx.simulacion,
      alConvertir: (c) => this.#alRecibirConversion(c),
    }) : null;
    return this.#panelConv?.render();
  }

  /** La conversión obtenida viaja con la cotización: se incluye al guardar y, si ya se guardó, se actualiza. */
  #alRecibirConversion(conversion) {
    this.#conversion = conversion;
    if (conversion && this.#guardada) {
      try {
        this.#guardada = this.casa.guardarConversion(this.#guardada.id, conversion);
        this.#avisos = [`Conversión a ${conversion.moneda} guardada en la cotización ${this.#guardada.id}.`];
      } catch (error) { this.#avisos = [`No se pudo guardar la conversión: ${error.message}`]; }
      this.#pintarMensajes();
    }
  }

  #pintarPaso() {
    this.#panelConv?.destruir(); this.#panelConv = null;
    const clave = PASOS_ATELIER[this.#paso];
    const ultimo = this.#paso === PASOS_ATELIER.length - 1;
    const contenido = [this.#contenido(clave)].flat(2).filter(Boolean);
    this.#zonaPaso.replaceChildren(
      h('h2', { id: 'titulo-paso', tabindex: '-1', texto: `Paso ${this.#paso + 1} de ${PASOS_ATELIER.length}: ${TITULOS[clave]}` }),
      ...contenido,
      h('div', { class: 'paso-nav' },
        h('button', { type: 'button', class: 'btn btn-secundario', datos: { accion: 'anterior' }, disabled: this.#paso === 0, texto: 'Anterior' }),
        !ultimo && h('button', { type: 'button', class: 'btn', datos: { accion: 'siguiente' }, texto: 'Siguiente' })));
    this.#panelConv?.mount();
  }

  #pintarPreview() {
    const { desglose, total } = this.#cot.calcular(this.#b, this.#prenda);
    this.#preview.replaceChildren(
      h('figure', { class: 'boceto' }, crearBoceto(this.#b), h('figcaption', { texto: describirBoceto(this.#b) })),
      h('h2', { class: 'preview-titulo', texto: 'Cotización estimada' }),
      desglose.length
        ? h('table', { class: 'desglose' }, h('caption', { class: 'solo-lectores', texto: 'Desglose de la cotización' }),
          h('tbody', {}, desglose.map((l) => h('tr', {}, h('th', { scope: 'row', texto: l.concepto }), h('td', { texto: formatearMXN(l.importe) })))))
        : h('p', { class: 'nota', texto: 'Elige un tipo de prenda para ver el desglose.' }),
      h('p', { class: 'total', role: 'status', 'aria-live': 'polite', texto: desglose.length ? `Total: ${formatearMXN(total)} MXN` : 'Total: —' }),
      h('p', { class: 'nota', texto: 'Estimación académica; no es un precio comercial. Sin impuestos, descuentos ni envío.' }));
  }

  // ---------------------------------------------------------------- Interacción
  mount() {
    this.escuchar(this.#raiz, 'input', () => this.#alCambiar());
    this.escuchar(this.#raiz, 'click', (e) => {
      const boton = e.target.closest('button[data-accion]');
      if (!boton || !this.#raiz.contains(boton)) return;
      const { accion, indice } = boton.dataset;
      if (accion === 'siguiente') this.#siguiente();
      else if (accion === 'anterior') this.#irA(this.#paso - 1);
      else if (accion === 'ir') this.#irA(Number(indice));
      else if (accion === 'guardar') this.#guardar();
      else if (accion === 'cita') this.#solicitarCita();
      else if (accion === 'reiniciar') this.#reiniciar();
      else if (accion === 'desde-cero') this.#desdeCero();
      else if (accion === 'nueva') this.#nueva();
    });
  }

  /** Lee los controles del paso visible hacia el borrador, retira lo incompatible y refresca el boceto y el total. */
  #alCambiar() {
    // El resumen no tiene campos del borrador: sus controles (p. ej. la conversión de moneda) no deben marcarlo
    // como modificado ni invalidar la cotización recién guardada.
    if (PASOS_ATELIER[this.#paso] === 'resumen') return;
    const c = this.#zonaPaso; const b = this.#b; const q = (s) => c.querySelector(s);
    switch (PASOS_ATELIER[this.#paso]) {
      case 'tipo': b.tipo = q('input[name=tipo]:checked')?.value ?? b.tipo; break;
      case 'silueta': b.silueta = q('input[name=silueta]:checked')?.value ?? b.silueta; break;
      case 'tejido': b.tejido = q('input[name=tejido]:checked')?.value ?? b.tejido; break;
      case 'color': b.color = q('input[name=color]:checked')?.value ?? b.color; break;
      case 'detalles':
        b.detalles = [...c.querySelectorAll('input[name=detalle]:checked')].map((i) => i.value);
        b.escote = q('select[name=escote]').value; b.mangas = q('select[name=mangas]').value; break;
      case 'confeccion':
        b.confeccion = q('input[name=confeccion]:checked')?.value ?? b.confeccion;
        for (const m of Object.keys(RANGOS_MEDIDAS)) { const campo = q(`input[name=${m}]`); if (campo) b.medidas[m] = campo.value; }
        q('.medidas').hidden = b.confeccion !== 'A medida';
        break;
      default: break;
    }
    const { borrador, avisos } = this.#cot.normalizar(b, this.#prenda);
    Object.assign(b, borrador);
    this.#avisos = avisos;
    this.#sucio = true; this.#guardada = null; this.#conversion = null;
    this.#persistir();
    this.#pintarMensajes();
    this.#pintarPreview();
  }

  #persistir() { this.ctx.estado.borradorAtelier = this.#sucio ? { b: this.#b, paso: this.#paso, max: this.#max } : null; }

  #irA(indice) {
    if (indice < 0 || indice > this.#max) return;
    this.#paso = indice; this.#errores = {};
    this.#persistir();
    this.#pintarNav(); this.#pintarPaso();
    this.#zonaPaso.querySelector('#titulo-paso').focus();
  }

  #siguiente() {
    const errores = this.#cot.validarPaso(PASOS_ATELIER[this.#paso], this.#b, this.#prenda);
    if (Object.keys(errores).length) { this.#mostrarErrores(errores); return; }
    this.#max = Math.max(this.#max, this.#paso + 1);
    this.#irA(this.#paso + 1);
  }

  #mostrarErrores(errores) {
    this.#errores = errores;
    this.#pintarPaso();
    const primero = Object.keys(errores)[0];
    const control = this.#zonaPaso.querySelector(`[name=${primero}]`) ?? this.#zonaPaso.querySelector('input, select');
    control?.setAttribute('aria-invalid', 'true');
    control?.focus();
  }

  #guardar() {
    const fallo = this.#cot.validarTodo(this.#b, this.#prenda);
    if (fallo) {
      this.#paso = fallo.indice; this.#max = Math.max(this.#max, fallo.indice);
      this.#pintarNav(); this.#mostrarErrores(fallo.errores);
      this.#avisos = [`Antes de guardar completa el paso ${fallo.indice + 1}: ${TITULOS[PASOS_ATELIER[fallo.indice]]}.`];
      this.#pintarMensajes();
      return;
    }
    try {
      const { desglose, total } = this.#cot.calcular(this.#b, this.#prenda);
      this.#guardada = this.casa.registrarCotizacion({ configuracion: this.#cot.aConfiguracion(this.#b), desglose, totalMXN: total, conversion: this.#conversion });
      this.#sucio = false; this.#persistir();
      this.#avisos = [`Cotización ${this.#guardada.id} guardada. No es un pedido ni un pago.`];
      this.ctx.anunciar(`Cotización ${this.#guardada.id} guardada.`);
    } catch (error) {
      this.#avisos = [`No se pudo guardar la cotización: ${error.message}`];
    }
    this.#pintarMensajes(); this.#pintarPaso();
  }

  #solicitarCita() {
    this.ctx.gestor.navegar('salon', { prendaId: this.#b.prendaId ?? undefined, cotizacionId: this.#guardada?.id, division: this.#division ?? undefined });
  }

  async #reiniciar() {
    const ok = await confirmar({ titulo: 'Reiniciar configuración', mensaje: 'Se descartarán todas tus elecciones y volverás al primer paso. Las cotizaciones ya guardadas no se modifican.', textoConfirmar: 'Reiniciar', peligroso: true });
    if (ok) this.#empezar(this.#inicial);
  }

  async #desdeCero() {
    if (this.#sucio && !(await confirmar({ titulo: 'Empezar desde cero', mensaje: 'Se descartarán los cambios sin guardar de este borrador.', textoConfirmar: 'Empezar desde cero', peligroso: true }))) return;
    this.#prenda = null; this.#inicial = this.#cot.borradorVacio();
    this.#empezar(this.#inicial);
  }

  #nueva() { this.#empezar(this.#prenda ? this.#cot.borradorDesdePrenda(this.#prenda) : this.#cot.borradorVacio()); }

  #empezar(borrador) {
    this.#b = structuredClone(borrador);
    this.#paso = 0; this.#max = 0; this.#errores = {}; this.#avisos = []; this.#sucio = false; this.#guardada = null; this.#conversion = null;
    this.#persistir();
    this.#pintarTodo();
    this.#zonaPaso.querySelector('#titulo-paso').focus();
  }

  /** Al salir con cambios sin guardar: conservar el borrador en memoria, descartarlo o seguir editando. */
  confirmarSalida() {
    if (!this.#sucio) { this.ctx.estado.borradorAtelier = null; return true; }
    return elegir({
      titulo: 'Tienes cambios sin guardar', mensaje: 'Tu configuración no se ha guardado como cotización. ¿Qué quieres hacer?', alEscape: 'seguir',
      opciones: [
        { etiqueta: 'Seguir editando', valor: 'seguir', secundario: true, focoInicial: true },
        { etiqueta: 'Conservar borrador', valor: 'conservar' },
        { etiqueta: 'Descartar', valor: 'descartar', peligro: true },
      ],
    }).then((r) => {
      if (r === 'seguir') return false;
      if (r === 'descartar') this.ctx.estado.borradorAtelier = null; else this.#persistir();
      return true;
    });
  }

  unmount() {
    this.#panelConv?.destruir(); this.#panelConv = null;
    super.unmount();
    this.#raiz = this.#zonaPaso = this.#preview = this.#nav = this.#mensaje = this.#banner = null;
  }
}
