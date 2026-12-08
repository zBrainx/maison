import { VistaBase } from './VistaBase.js';
import { h, encabezadoOculto } from '../utilidades/dom.js';
import { formatearFecha, formatearMXN } from '../utilidades/formato.js';
import { ETAPAS_ENCARGO } from '../modelo/catalogo.js';
import { AsesorEstilo } from '../servicios/AsesorEstilo.js';
import { COLORES, DIVISIONES } from '../modelo/catalogo.js';
import { crearTarjetaPrenda, actualizarBotonesFavorito } from '../componentes/TarjetaPrenda.js';
import { formatearMoneda } from '../componentes/PanelConversion.js';
import { confirmar, mostrarContenido } from '../componentes/Modal.js';

const PESTANAS = [
  { id: 'favoritos', etiqueta: 'Favoritos' },
  { id: 'cotizaciones', etiqueta: 'Cotizaciones' },
  { id: 'citas', etiqueta: 'Citas' },
  { id: 'encargos', etiqueta: 'Encargos' },
  { id: 'asesor', etiqueta: 'Asesor virtual' },
];

/** Mi Maison: favoritos, cotizaciones, citas y encargos del perfil activo (RF-MIM). Pestañas ARIA con teclado. */
export class VistaMiMaison extends VistaBase {
  #asesor = new AsesorEstilo(); #prefsAsesor = { evento: '', presupuesto: '', color: '', silueta: '' }; #resultadoAsesor = null; #erroresAsesor = {};
  #raiz = null; #pestana = 'favoritos'; #lista = null; #panel = null; #mensaje = null;

  constructor(ctx, params = {}) { super(ctx); if (PESTANAS.some((p) => p.id === params.pestana)) this.#pestana = params.pestana; }

  get titulo() { return 'Mi Maison'; }

  render() {
    const casa = this.casa;
    const perfil = casa.perfilActivo ? casa.obtenerCliente(casa.perfilActivo) : null;
    this.#lista = h('div', { role: 'tablist', 'aria-label': 'Secciones de Mi Maison', class: 'pestanas' });
    this.#panel = h('div', { class: 'pestana-panel' });
    this.#mensaje = h('p', { class: 'panel-mensaje', role: 'status', 'aria-live': 'polite' });
    this.#raiz = h('article', { class: 'mimaison' },
      h('p', { class: 'ruta', texto: 'VÉSPERA Atelier / Mi Maison' }),
      h('h1', { texto: 'Mi Maison' }),
      perfil
        ? h('p', { class: 'perfil-activo' }, 'Perfil activo: ', h('strong', { texto: perfil.nombre }), ` (${perfil.id}). Cambia de perfil desde el encabezado.`)
        : h('p', { class: 'vacio', texto: 'Aún no hay clientes. Solicita una cita en el Salón Privado para crear tu perfil.' }),
      this.#mensaje, this.#lista, this.#panel);
    this.#pintarPestanas();
    this.#pintarPanel();
    return this.#raiz;
  }

  #conteo(id) {
    const c = this.casa;
    return { favoritos: c.favoritosDe().length, cotizaciones: c.cotizacionesDe().length, citas: c.citasDe().length, encargos: c.encargosDe().length }[id];
  }

  #pintarPestanas() {
    this.#lista.replaceChildren(...PESTANAS.map((p) => {
      const activa = p.id === this.#pestana;
      return h('button', {
        type: 'button', role: 'tab', id: `tab-${p.id}`, class: `pestana ${activa ? 'activa' : ''}`, 'aria-selected': String(activa),
        'aria-controls': 'pestana-panel', tabindex: activa ? '0' : '-1', datos: { pestana: p.id },
      }, this.#conteo(p.id) === undefined ? p.etiqueta : `${p.etiqueta} (${this.#conteo(p.id)})`);
    }));
    this.#panel.setAttribute('role', 'tabpanel');
    this.#panel.id = 'pestana-panel';
    this.#panel.setAttribute('aria-labelledby', `tab-${this.#pestana}`);
  }

  #pintarPanel() {
    const pinta = { favoritos: () => this.#favoritos(), cotizaciones: () => this.#cotizaciones(), citas: () => this.#citas(), encargos: () => this.#encargos(), asesor: () => this.#vistaAsesor() }[this.#pestana];
    this.#panel.replaceChildren(encabezadoOculto(PESTANAS.find((x) => x.id === this.#pestana).etiqueta), pinta());
  }

  #seleccionar(id, { foco = false } = {}) {
    this.#pestana = id;
    this.#pintarPestanas();
    this.#pintarPanel();
    if (foco) this.#lista.querySelector(`#tab-${id}`).focus();
  }

  #vacio(texto, destino, etiquetaBoton) {
    return h('div', { class: 'vacio' }, h('p', { texto }),
      destino && h('button', { type: 'button', class: 'btn', datos: { destino }, texto: etiquetaBoton }));
  }

  #favoritos() {
    const casa = this.casa;
    const colecciones = new Map(casa.colecciones().map((c) => [c.id, c]));
    const prendas = casa.favoritosDe().map((id) => casa.obtenerPrenda(id)).filter(Boolean);
    if (!prendas.length) return this.#vacio('Aún no has guardado favoritos. Explora los catálogos y guarda los diseños que te inspiren.', 'haute', 'Explorar Haute Couture');
    return h('div', { class: 'rejilla', id: 'lista-favoritos' }, prendas.map((p) => crearTarjetaPrenda(p, { coleccion: colecciones.get(p.coleccionId), quitar: true })));
  }

  #cotizaciones() {
    const lista = this.casa.cotizacionesDe();
    if (!lista.length) return this.#vacio('No tienes cotizaciones guardadas. Configura una prenda en el Atelier Privé.', 'atelier', 'Ir al Atelier Privé');
    const encargos = new Set(this.casa.encargos().map((e) => e.cotizacionId));
    return h('div', { class: 'lista-tarjetas', id: 'lista-cotizaciones' }, lista.map((q) => {
      const cfg = q.configuracion;
      return h('article', { class: 'tarjeta-lista', datos: { id: q.id } },
        h('h3', { texto: `${q.id} · ${cfg.tipo}` }),
        h('p', { class: 'tarjeta-meta', texto: `${formatearFecha(q.fecha)}${q.prendaId ? ` · Diseño ${q.prendaId}` : ' · Desde cero'}` }),
        h('p', { class: 'tarjeta-precio' }, h('strong', { texto: formatearMXN(q.totalMXN) }), ' MXN'),
        q.conversion && h('p', { class: 'tarjeta-meta', texto: `Conversión: ${formatearMoneda(q.conversion.moneda, q.conversion.resultado)}${q.conversion.esRespaldo ? ' (tasa de respaldo)' : ''}` }),
        encargos.has(q.id) && h('p', { class: 'tarjeta-meta', texto: 'Tiene un encargo vinculado.' }),
        h('div', { class: 'tarjeta-acciones' },
          h('button', { type: 'button', class: 'btn btn-chico', datos: { accion: 'abrir-cot', id: q.id }, 'aria-label': `Abrir cotización ${q.id}` }, 'Abrir'),
          h('button', { type: 'button', class: 'btn btn-chico btn-secundario', datos: { accion: 'duplicar', id: q.id }, 'aria-label': `Duplicar cotización ${q.id} como borrador` }, 'Duplicar como borrador'),
          h('button', { type: 'button', class: 'btn btn-chico btn-secundario', datos: { accion: 'cita-cot', id: q.id }, 'aria-label': `Solicitar cita para la cotización ${q.id}` }, 'Solicitar cita'),
          h('button', { type: 'button', class: 'btn btn-chico btn-peligro', datos: { accion: 'eliminar-cot', id: q.id }, 'aria-label': `Eliminar cotización ${q.id}` }, 'Eliminar')));
    }));
  }

  #citas() {
    const lista = this.casa.citasDe().sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));
    if (!lista.length) return this.#vacio('No tienes citas registradas.', 'salon', 'Solicitar una cita');
    return h('div', { class: 'lista-tarjetas', id: 'lista-citas' }, lista.map((c) => h('article', { class: 'tarjeta-lista', datos: { id: c.id } },
      h('h3', { texto: `${c.id} · ${c.servicio}` }),
      h('p', { class: 'tarjeta-meta', texto: `${formatearFecha(c.fecha)}, ${c.hora} h · ${c.division}` }),
      h('p', {}, 'Estado: ', h('strong', { class: `estado-cita estado-${c.estado.toLowerCase()}`, texto: c.estado })),
      c.cotizacionId && h('p', { class: 'tarjeta-meta', texto: `Cotización ${c.cotizacionId}` }),
      c.esActiva && h('div', { class: 'tarjeta-acciones' },
        h('button', { type: 'button', class: 'btn btn-chico btn-peligro', datos: { accion: 'cancelar-cita', id: c.id }, 'aria-label': `Cancelar cita ${c.id}` }, 'Cancelar cita')))));
  }

  #encargos() {
    const lista = this.casa.encargosDe();
    if (!lista.length) return this.#vacio('No tienes encargos. Un encargo nace de una cotización aprobada por la casa.');
    return h('div', { class: 'lista-tarjetas', id: 'lista-encargos' }, lista.map((e) => {
      const hist = e.historial;
      return h('article', { class: 'tarjeta-lista', datos: { id: e.id } },
        h('h3', { texto: `${e.id} · Cotización ${e.cotizacionId}` }),
        h('p', {}, 'Estado: ', h('strong', { texto: e.estado }), ` · ${Math.round(e.progreso)}% · Entrega estimada: ${formatearFecha(e.fechaEstimada)}`),
        h('progress', { max: 100, value: e.progreso, 'aria-label': `Avance del encargo ${e.id}` }),
        h('ol', { class: 'linea-tiempo', 'aria-label': `Etapas del encargo ${e.id}` }, ETAPAS_ENCARGO.map((etapa, i) => {
          const hecha = i < hist.length;
          const actual = !e.entregado && i === hist.length;
          return h('li', { class: hecha ? 'hecha' : (actual ? 'actual' : 'pendiente'), 'aria-current': actual ? 'step' : null },
            h('strong', { texto: etapa }),
            h('span', { texto: hecha ? ` — completada el ${formatearFecha(hist[i].fecha)}` : (actual ? ' — en curso' : ' — pendiente') }));
        })));
    }));
  }


  // ---------------------------------------------------------------- Asesor virtual (innovación)
  #vistaAsesor() {
    const casa = this.casa;
    const p = this.#prefsAsesor; const err = this.#erroresAsesor;
    const siluetas = [...new Set(casa.prendas({ soloActivas: true }).map((x) => x.silueta))].sort();
    const campo = (clave, etiqueta, control) => {
      const id = `asesor-${clave}`;
      control.id = id; control.name = clave; control.setAttribute('aria-describedby', `${id}-error`);
      if (err[clave]) control.setAttribute('aria-invalid', 'true');
      return h('div', { class: 'campo' }, h('label', { for: id, texto: etiqueta }), control,
        h('span', { class: 'campo-error', id: `${id}-error`, role: 'alert', hidden: !err[clave], texto: err[clave] ?? '' }));
    };
    const sel = (opciones, valor) => h('select', {}, opciones.map(([v, e]) => h('option', { value: v, selected: v === valor, texto: e })));
    const form = h('form', { class: 'form-admin form-asesor', novalidate: true, id: 'form-asesor', 'aria-labelledby': 'asesor-titulo' },
      h('h2', { id: 'asesor-titulo', texto: 'Asesor virtual' }),
      h('p', { class: 'campo-ayuda', texto: 'Cuéntanos tu ocasión y presupuesto. Ordenamos los diseños por afinidad y tomamos en cuenta tus favoritos.' }),
      h('div', { class: 'form-rejilla' },
        campo('evento', 'Evento', sel([['', 'Cualquiera'], ...DIVISIONES.map((d) => [d, d === 'XV' ? 'XV años' : d])], p.evento)),
        campo('presupuesto', 'Presupuesto máximo (MXN)', h('input', { type: 'number', min: 1, step: 'any', inputmode: 'decimal', value: p.presupuesto })),
        campo('color', 'Color preferido', sel([['', 'Cualquiera'], ...Object.keys(COLORES).map((c) => [c, c])], p.color)),
        campo('silueta', 'Silueta', sel([['', 'Cualquiera'], ...siluetas.map((s) => [s, s])], p.silueta))),
      h('div', { class: 'form-acciones' }, h('button', { type: 'submit', class: 'btn', texto: 'Recomendar' })));
    const zona = h('div', { id: 'resultado-asesor', role: 'status', 'aria-live': 'polite' }, this.#resultadosAsesor());
    return h('div', {}, form, zona);
  }

  #resultadosAsesor() {
    const r = this.#resultadoAsesor;
    if (!r) return h('p', { class: 'campo-ayuda', texto: 'Completa tus preferencias (todas son opcionales) y pulsa «Recomendar».' });
    const casa = this.casa;
    const colecciones = new Map(casa.colecciones().map((c) => [c.id, c]));
    const favoritos = new Set(casa.favoritosDe());
    return h('div', {},
      r.mensaje && h('p', { class: 'aviso-atelier', texto: r.mensaje }),
      r.resultados.length
        ? h('div', { class: 'rejilla', id: 'lista-recomendaciones' }, r.resultados.map((x) => h('div', { class: 'recomendacion' },
          crearTarjetaPrenda(x.prenda, { coleccion: colecciones.get(x.prenda.coleccionId), esFavorita: favoritos.has(x.prenda.id) }),
          h('p', { class: 'razones', texto: `Afinidad ${x.puntaje}${x.razones.length ? ` · ${x.razones.join(' · ')}` : ''}` }))))
        : h('p', { class: 'vacio', texto: 'No hay diseños para recomendar.' }));
  }

  #recomendar(form) {
    const datos = Object.fromEntries(new FormData(form).entries());
    this.#prefsAsesor = { evento: datos.evento ?? '', presupuesto: datos.presupuesto ?? '', color: datos.color ?? '', silueta: datos.silueta ?? '' };
    const { preferencias, errores } = this.#asesor.validar(this.#prefsAsesor);
    this.#erroresAsesor = errores;
    if (Object.keys(errores).length) {
      this.#resultadoAsesor = null;
      this.#pintarPanel();
      const primero = this.#panel.querySelector('[aria-invalid="true"]');
      primero?.focus();
      this.ctx.anunciar(`Revisa el formulario: ${Object.values(errores)[0]}`);
      return;
    }
    const favoritas = this.casa.favoritosDe().map((id) => this.casa.obtenerPrenda(id)).filter(Boolean);
    this.#resultadoAsesor = this.#asesor.recomendar(this.casa.prendas({ soloActivas: true }), preferencias, favoritas);
    this.#pintarPanel();
    this.ctx.anunciar(this.#resultadoAsesor.resultados.length ? `${this.#resultadoAsesor.resultados.length} recomendaciones.` : 'Sin recomendaciones.');
  }

  mount() {
    this.escuchar(this.#raiz, 'click', (e) => {
      const pestana = e.target.closest('[role="tab"]');
      if (pestana) { this.#seleccionar(pestana.dataset.pestana); return; }
      const destino = e.target.closest('button[data-destino]');
      if (destino) { this.ctx.gestor.navegar(destino.dataset.destino); return; }
      const boton = e.target.closest('button[data-accion]');
      if (boton) this.#accion(boton.dataset.accion, boton.dataset.id);
    });
    this.escuchar(this.#raiz, 'submit', (e) => { if (e.target.id === 'form-asesor') { e.preventDefault(); this.#recomendar(e.target); } });
    this.escuchar(this.#lista, 'keydown', (e) => {
      const i = PESTANAS.findIndex((p) => p.id === this.#pestana);
      const siguiente = { ArrowRight: (i + 1) % PESTANAS.length, ArrowLeft: (i - 1 + PESTANAS.length) % PESTANAS.length, Home: 0, End: PESTANAS.length - 1 }[e.key];
      if (siguiente === undefined) return;
      e.preventDefault();
      this.#seleccionar(PESTANAS[siguiente].id, { foco: true });
    });
  }

  #refrescar(texto) {
    this.#pintarPestanas();
    this.#pintarPanel();
    this.#mensaje.textContent = texto ?? '';
    if (texto) this.ctx.anunciar(texto);
  }

  async #accion(accion, id) {
    const casa = this.casa;
    try {
      if (accion === 'ver') { this.ctx.gestor.navegar('ficha', { id }); return; }
      if (accion === 'favorito') {
        this.ctx.guardarFavorito(id);
        actualizarBotonesFavorito(this.#panel, new Set(casa.favoritosDe()));
        this.#pintarPestanas();
        return;
      }
      if (accion === 'quitar') {
        const nombre = casa.obtenerPrenda(id)?.nombre ?? id;
        casa.quitarFavorito(id);
        this.#refrescar(`«${nombre}» se quitó de tus favoritos.`);
        this.#lista.querySelector('[aria-selected="true"]')?.focus();
      } else if (accion === 'abrir-cot') {
        this.#abrirCotizacion(casa.obtenerCotizacion(id));
      } else if (accion === 'duplicar') {
        this.ctx.gestor.navegar('atelier', { cotizacionId: id });
      } else if (accion === 'cita-cot') {
        const q = casa.obtenerCotizacion(id);
        this.ctx.gestor.navegar('salon', { cotizacionId: id, prendaId: q?.prendaId ?? undefined });
      } else if (accion === 'eliminar-cot') {
        const ok = await confirmar({ titulo: 'Eliminar cotización', mensaje: `Se eliminará la cotización ${id}. Esta acción no se puede deshacer.`, textoConfirmar: 'Eliminar', peligroso: true });
        if (!ok) return;
        casa.eliminarCotizacion(id);
        this.#refrescar(`Cotización ${id} eliminada.`);
      } else if (accion === 'cancelar-cita') {
        const ok = await confirmar({ titulo: 'Cancelar cita', mensaje: `¿Cancelar la cita ${id}? El horario quedará libre.`, textoConfirmar: 'Cancelar cita', textoCancelar: 'Conservar', peligroso: true });
        if (!ok) return;
        casa.cancelarCita(id);
        this.#refrescar(`Cita ${id} cancelada.`);
      }
    } catch (error) {
      // Integridad (p. ej. cotización vinculada a un encargo): se explica sin perder la pantalla.
      this.#mensaje.textContent = error.message;
      this.#mensaje.classList.add('panel-mensaje-error');
      this.ctx.anunciar(error.message);
    }
  }

  #abrirCotizacion(q) {
    if (!q) return;
    const cfg = q.configuracion;
    mostrarContenido({
      titulo: `Cotización ${q.id}`,
      contenido: h('div', {},
        h('p', { texto: `${cfg.tipo} · ${cfg.tejido || 'sin tejido'} · ${cfg.color || 'sin color'} · confección ${cfg.confeccion}` }),
        h('table', { class: 'tabla' },
          h('tbody', {}, q.desglose.map((l) => h('tr', {}, h('td', { texto: l.concepto ?? l.etiqueta ?? '' }), h('td', { texto: formatearMXN(l.importe ?? l.monto ?? 0) })))),
          h('tfoot', {}, h('tr', {}, h('th', { scope: 'row', texto: 'Total' }), h('td', { texto: `${formatearMXN(q.totalMXN)} MXN` })))),
        h('p', { class: 'nota', texto: 'Estimación local: no es un pedido ni un pago.' })),
    });
  }

  unmount() { super.unmount(); this.#raiz = null; }
}
