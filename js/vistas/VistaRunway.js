import { VistaListaEditorial } from './VistaListaEditorial.js';
import { h } from '../utilidades/dom.js';
import { formatearFecha } from '../utilidades/formato.js';
import { hoyLocalISO } from '../modelo/validaciones.js';
import { crearTarjetaContenido } from '../componentes/TarjetaContenido.js';
import { filtrarEventos, ordenarEventos, aniosDeEventos, ORDENES_EVENTOS } from '../servicios/ConsultaEditorial.js';

const DIVISIONES = { Gala: 'Gala', Novia: 'Novia', XV: 'XV años' };
const coleccionesDe = (casa) => new Map(casa.colecciones().map((c) => [c.id, c]));

export const configRunway = {
  clave: 'runway', menuId: 'runway', titulo: 'Runway Experience', detalle: 'evento',
  intro: 'Desfiles y eventos de la casa. El estado (próximo o realizado) se calcula con la fecha de hoy.',
  vacio: 'Aún no hay eventos publicados.',
  cargar: (casa) => casa.eventos(),
  campos: (items, casa) => {
    const cols = coleccionesDe(casa);
    const divisiones = [...new Set(items.map((e) => cols.get(e.coleccionId)?.division).filter(Boolean))];
    return [
      { clave: 'anio', tipo: 'select', etiqueta: 'Año', opciones: aniosDeEventos(items) },
      { clave: 'division', tipo: 'select', etiqueta: 'División', opciones: divisiones.map((d) => ({ valor: d, etiqueta: DIVISIONES[d] })) },
      { clave: 'estado', tipo: 'select', etiqueta: 'Estado', opciones: ['Próximo', 'Realizado'] },
      { clave: 'orden', tipo: 'select', etiqueta: 'Ordenar por', opciones: ORDENES_EVENTOS, sinTodos: true, conservar: true },
    ];
  },
  filtrar: (items, v, casa) => ordenarEventos(filtrarEventos(items, v, { hoy: hoyLocalISO(), colecciones: coleccionesDe(casa) }), v.orden),
  tarjeta: (e, casa) => crearTarjetaContenido({
    imagen: e.imagenes[0], alt: `Imagen del evento ${e.titulo}`, kicker: e.estadoEn(), titulo: e.titulo,
    metas: [h('time', { datetime: e.fecha, texto: formatearFecha(e.fecha) }), e.lugar, coleccionesDe(casa).get(e.coleccionId)?.nombre ?? ''],
    texto: e.descripcion, boton: { etiqueta: 'Ver evento', datos: { accion: 'abrir', id: e.id }, aria: `Ver evento: ${e.titulo}` },
  }),
  /** Calendario: todos los eventos en orden cronológico con fecha y lugar (independiente de los filtros). */
  extra: (items) => h('section', { class: 'calendario-seccion', 'aria-labelledby': 'calendario-titulo' },
    h('h2', { id: 'calendario-titulo', texto: 'Calendario' }),
    h('ol', { class: 'calendario' }, ordenarEventos(items, 'fecha-asc').map((e) => h('li', {},
      h('time', { datetime: e.fecha, texto: formatearFecha(e.fecha) }),
      h('span', { class: 'cal-titulo' }, h('strong', { texto: e.titulo }), ` — ${e.lugar}`),
      h('span', { class: `estado-evento ${e.estadoEn() === 'Próximo' ? 'proximo' : ''}`, texto: e.estadoEn() }),
      h('button', { type: 'button', class: 'btn btn-secundario btn-chico', datos: { accion: 'abrir', id: e.id }, 'aria-label': `Ver evento: ${e.titulo}` }, 'Ver evento'))))),
};

export class VistaRunway extends VistaListaEditorial {
  constructor(ctx) { super(ctx, configRunway); }
}
