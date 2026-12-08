import { VistaBase } from './VistaBase.js';
import { h } from '../utilidades/dom.js';
import { formatearFecha, formatearMXN } from '../utilidades/formato.js';
import { SERVICIOS, DIVISIONES } from '../modelo/catalogo.js';
import { HORAS_ATENCION, MENSAJE_HORARIO, validarFecha, horasDisponibles } from '../modelo/ReglasAgenda.js';
import { hoyLocalISO } from '../modelo/validaciones.js';
import { elegir, confirmar } from '../componentes/Modal.js';

const ETIQUETA_DIVISION = { Gala: 'Gala', Novia: 'Novia', XV: 'XV años' };
const CAMPOS = ['nombre', 'correo', 'telefono', 'servicio', 'division', 'prendaId', 'cotizacionId', 'fecha', 'hora', 'observaciones'];

/**
 * Salón Privado: solicitud simulada de cita (V4.0 RF-SAL). Valida el registro completo, muestra cada error junto
 * a su campo, no permite duplicados ni horarios fuera de atención, y reutiliza al cliente por correo.
 * Params opcionales: prendaId, cotizacionId, division (vienen de la ficha o del Atelier).
 */
export class VistaSalon extends VistaBase {
  #params; #raiz = null; #form = null; #resumen = null; #zonaResultado = null; #sucio = false; #enviando = false;
  #c = {}; // controles por clave

  constructor(ctx, params = {}) { super(ctx); this.#params = params; }

  get titulo() { return 'Salón Privado'; }

  render() {
    const casa = this.casa;
    const perfil = casa.perfilActivo ? casa.obtenerCliente(casa.perfilActivo) : null;
    const prenda = this.#params.prendaId ? casa.obtenerPrenda(this.#params.prendaId) : null;
    const cotizacion = this.#params.cotizacionId ? casa.obtenerCotizacion(this.#params.cotizacionId) : null;
    const division = prenda?.division ?? this.#params.division ?? (DIVISIONES.includes(this.#params.division) ? this.#params.division : '');
    this.valoresIniciales = {
      nombre: perfil?.nombre ?? '', correo: perfil?.correo ?? '', telefono: perfil?.telefono ?? '', servicio: '',
      division: DIVISIONES.includes(division) ? division : '', prendaId: prenda?.activo ? prenda.id : '',
      cotizacionId: cotizacion ? cotizacion.id : '', fecha: '', hora: '', observaciones: '',
    };

    this.#resumen = h('p', { class: 'form-resumen', role: 'alert', tabindex: '-1', hidden: true });
    this.#zonaResultado = h('div', { class: 'salon-resultado', role: 'status', 'aria-live': 'polite' });
    this.#form = h('form', { class: 'form-admin form-salon', novalidate: true, 'aria-labelledby': 'salon-titulo-form' },
      h('h2', { id: 'salon-titulo-form', texto: 'Solicitar una cita' }),
      h('p', { class: 'campo-ayuda', texto: MENSAJE_HORARIO }),
      this.#resumen,
      h('div', { class: 'form-rejilla' },
        this.#campo('nombre', 'Nombre completo', () => h('input', { type: 'text', autocomplete: 'name', maxlength: 100 }), true),
        this.#campo('correo', 'Correo electrónico', () => h('input', { type: 'email', autocomplete: 'email', maxlength: 120 }), true),
        this.#campo('telefono', 'Teléfono (opcional)', () => h('input', { type: 'tel', autocomplete: 'tel', maxlength: 20 })),
        this.#campo('servicio', 'Servicio', () => this.#select([['', 'Selecciona…'], ...SERVICIOS.map((s) => [s, s])]), true),
        this.#campo('division', 'División', () => this.#select([['', 'Selecciona…'], ...DIVISIONES.map((d) => [d, ETIQUETA_DIVISION[d]])]), true),
        this.#campo('prendaId', 'Diseño de interés (opcional)', () => this.#select([['', 'Sin diseño específico']])),
        this.#campo('cotizacionId', 'Cotización relacionada (opcional)', () => this.#select([['', 'Sin cotización']])),
        this.#campo('fecha', 'Fecha', () => h('input', { type: 'date', min: hoyLocalISO() }), true),
        this.#campo('hora', 'Hora', () => this.#select([['', 'Elige primero una fecha']]), true),
        this.#campo('observaciones', 'Observaciones (opcional)', () => h('textarea', { rows: 3, maxlength: 500 }), false, true)),
      h('div', { class: 'form-acciones' },
        h('button', { type: 'submit', class: 'btn', texto: 'Solicitar cita' }),
        h('button', { type: 'button', class: 'btn btn-secundario', datos: { accion: 'limpiar' }, texto: 'Limpiar' }),
        h('span', { class: 'campo-ayuda', texto: '* obligatorio · Solicitud simulada: no se envía a ningún servidor.' })));

    this.#raiz = h('article', { class: 'salon' },
      h('p', { class: 'ruta', texto: 'VÉSPERA Atelier / Salón Privado' }),
      h('h1', { texto: 'Salón Privado' }),
      h('p', { texto: 'Reserva una asesoría personalizada con la casa. Todos los datos son ficticios y viven solo en este navegador.' }),
      prenda && h('p', { class: 'contexto-recibido', texto: `Diseño de interés: ${prenda.nombre} (${prenda.id}).` }),
      this.#form, this.#zonaResultado);
    this.#poblarSelects();
    this.#aplicarValores(this.valoresIniciales);
    return this.#raiz;
  }

  #select(opciones) {
    return h('select', {}, opciones.map(([v, e]) => h('option', { value: v, texto: e })));
  }

  #campo(clave, etiqueta, crear, requerido = false, ancho = false) {
    const id = `salon-${clave}`;
    const control = crear();
    control.id = id; control.name = clave;
    control.setAttribute('aria-describedby', `${id}-error`);
    if (requerido) control.setAttribute('aria-required', 'true');
    const error = h('span', { class: 'campo-error', id: `${id}-error`, role: 'alert', hidden: true });
    this.#c[clave] = { control, error };
    return h('div', { class: `campo ${ancho ? 'ancho' : ''}` },
      h('label', { for: id }, etiqueta, requerido && h('span', { class: 'req', 'aria-hidden': 'true', texto: ' *' })), control, error);
  }

  #valor(clave) { return this.#c[clave].control.value.trim(); }
  #valores() { return Object.fromEntries(CAMPOS.map((k) => [k, this.#valor(k)])); }

  #aplicarValores(v) {
    for (const k of ['nombre', 'correo', 'telefono', 'servicio', 'division', 'fecha', 'observaciones']) this.#c[k].control.value = v[k] ?? '';
    this.#poblarSelects(v);
  }

  /** Diseños: solo activos de la división elegida. Cotizaciones: las del perfil activo. Horas: según la fecha. */
  #poblarSelects(v = null) {
    const casa = this.casa;
    const division = this.#c.division.control.value;
    const prevPrenda = v?.prendaId ?? this.#c.prendaId.control.value;
    const prevCot = v?.cotizacionId ?? this.#c.cotizacionId.control.value;
    const prendas = division ? casa.prendas({ soloActivas: true, division }) : [];
    this.#c.prendaId.control.replaceChildren(
      h('option', { value: '', texto: division ? 'Sin diseño específico' : 'Elige primero una división' }),
      ...prendas.map((p) => h('option', { value: p.id, texto: `${p.nombre} (${p.id})` })));
    this.#c.prendaId.control.value = prendas.some((p) => p.id === prevPrenda) ? prevPrenda : '';
    const cots = casa.cotizacionesDe();
    this.#c.cotizacionId.control.replaceChildren(
      h('option', { value: '', texto: 'Sin cotización' }),
      ...cots.map((q) => h('option', { value: q.id, texto: `${q.id} · ${formatearMXN(q.totalMXN)} MXN` })));
    this.#c.cotizacionId.control.value = cots.some((q) => q.id === prevCot) ? prevCot : '';
    this.#poblarHoras();
  }

  #poblarHoras() {
    const fecha = this.#c.fecha.control.value;
    const sel = this.#c.hora.control;
    const previa = sel.value;
    const errFecha = validarFecha(fecha);
    if (!fecha || errFecha) {
      sel.replaceChildren(h('option', { value: '', texto: fecha ? 'Corrige la fecha' : 'Elige primero una fecha' }));
      sel.disabled = true;
      return;
    }
    const libres = horasDisponibles(fecha, this.casa.horasOcupadas(fecha));
    sel.disabled = false;
    sel.replaceChildren(
      h('option', { value: '', texto: libres.length ? 'Selecciona…' : 'Sin horarios disponibles ese día' }),
      ...libres.map((hr) => h('option', { value: hr, texto: `${hr} h` })));
    sel.value = libres.includes(previa) ? previa : '';
  }

  mount() {
    this.escuchar(this.#form, 'input', () => { this.#sucio = true; });
    this.escuchar(this.#c.division.control, 'change', () => this.#poblarSelects());
    this.escuchar(this.#c.fecha.control, 'change', () => {
      this.#poblarHoras();
      const err = this.#c.fecha.control.value ? validarFecha(this.#c.fecha.control.value) : '';
      this.#mostrarError('fecha', err);
    });
    this.escuchar(this.#form, 'submit', (e) => { e.preventDefault(); this.#enviar(); });
    this.escuchar(this.#form, 'click', (e) => { if (e.target.closest('[data-accion="limpiar"]')) this.#limpiar(); });
    this.escuchar(this.#zonaResultado, 'click', (e) => {
      const destino = e.target.closest('[data-destino]')?.dataset.destino;
      if (destino) { this.#sucio = false; this.ctx.gestor.navegar(destino); }
    });
  }

  #mostrarError(clave, mensaje) {
    const { control, error } = this.#c[clave];
    error.textContent = mensaje ?? '';
    error.hidden = !mensaje;
    if (mensaje) control.setAttribute('aria-invalid', 'true'); else control.removeAttribute('aria-invalid');
  }

  #limpiar() {
    this.#aplicarValores({ ...this.valoresIniciales, servicio: '', fecha: '', hora: '', observaciones: '' });
    CAMPOS.forEach((k) => this.#mostrarError(k, ''));
    this.#resumen.hidden = true;
    this.#zonaResultado.replaceChildren();
    this.#sucio = false;
    this.#c.nombre.control.focus();
  }

  #mostrarErrores(errores) {
    CAMPOS.forEach((k) => this.#mostrarError(k, errores[k] ?? ''));
    const primero = CAMPOS.find((k) => errores[k]);
    if (!primero) { this.#resumen.hidden = true; return; }
    this.#resumen.hidden = false;
    this.#resumen.textContent = `Revisa ${Object.keys(errores).length} campo(s): corrige los errores marcados y vuelve a enviar.`;
    this.#c[primero].control.focus();
    this.ctx.anunciar(`Hay errores en el formulario: ${errores[primero]}`);
  }

  async #enviar() {
    if (this.#enviando) return;
    this.#enviando = true;
    try {
      const datos = this.#valores();
      const casa = this.casa;
      const existente = casa.buscarClientePorCorreo(datos.correo);
      const errores = casa.diagnosticarCita({ ...datos, clienteId: existente?.id });
      this.#mostrarErrores(errores);
      if (Object.keys(errores).length) return;

      let actualizarCliente = false;
      if (existente && (existente.nombre !== datos.nombre || (datos.telefono && existente.telefono !== datos.telefono))) {
        const r = await elegir({
          titulo: 'Ya existe un cliente con ese correo',
          mensaje: `El correo ${existente.correo} pertenece a ${existente.nombre}. ¿Quieres actualizar sus datos con los que escribiste o conservar los guardados?`,
          alEscape: 'cancelar',
          opciones: [
            { etiqueta: 'Cancelar', valor: 'cancelar', secundario: true, focoInicial: true },
            { etiqueta: 'Conservar guardados', valor: 'conservar', secundario: true },
            { etiqueta: 'Actualizar datos', valor: 'actualizar' },
          ],
        });
        if (r === 'cancelar') return;
        actualizarCliente = r === 'actualizar';
      }
      try {
        const { cita, cliente, clienteCreado } = this.casa.registrarCita(datos, { actualizarCliente });
        this.casa.seleccionarPerfil(cliente.id);
        this.#sucio = false;
        this.#mostrarExito(cita, cliente, clienteCreado);
        this.ctx.anunciar(`Cita ${cita.id} solicitada para el ${formatearFecha(cita.fecha)} a las ${cita.hora}.`);
      } catch (error) {
        // Otra pestaña o una condición de carrera pudo ocupar el horario entre la validación y el alta.
        if (error.campo) this.#mostrarErrores({ [error.campo]: error.message });
        else this.#resumen.textContent = error.message, this.#resumen.hidden = false;
        this.#poblarHoras();
      }
    } finally { this.#enviando = false; }
  }

  #mostrarExito(cita, cliente, clienteCreado) {
    this.#form.hidden = true;
    this.#zonaResultado.replaceChildren(h('section', { class: 'panel-mensaje panel-mensaje-exito', tabindex: '-1', id: 'salon-exito' },
      h('h2', { texto: `Cita ${cita.id} solicitada` }),
      h('p', {}, `${cliente.nombre}, tu solicitud quedó en estado `, h('strong', { texto: cita.estado }),
        ` para el ${formatearFecha(cita.fecha)} a las ${cita.hora} h (${cita.servicio}, ${ETIQUETA_DIVISION[cita.division]}).`),
      h('p', { texto: clienteCreado ? `Se creó tu perfil ${cliente.id}.` : `Se asoció a tu perfil ${cliente.id}.` }),
      h('p', { class: 'nota', texto: 'Simulación académica: la casa confirmará la cita desde Backstage.' }),
      h('div', { class: 'tarjeta-acciones' },
        h('button', { type: 'button', class: 'btn', datos: { destino: 'mimaison' }, texto: 'Ver en Mi Maison' }),
        h('button', { type: 'button', class: 'btn btn-secundario', datos: { destino: 'maison' }, texto: 'Volver a La Maison' }))));
    this.#raiz.querySelector('#salon-exito').focus();
  }

  confirmarSalida() {
    if (!this.#sucio) return true;
    return confirmar({ titulo: 'Tienes una solicitud sin enviar', mensaje: 'Si sales, se perderán los datos escritos.', textoConfirmar: 'Salir', textoCancelar: 'Seguir editando', peligroso: false })
      .then((ok) => ok);
  }
}
