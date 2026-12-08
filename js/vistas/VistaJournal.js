import { VistaListaEditorial } from './VistaListaEditorial.js';
import { h } from '../utilidades/dom.js';
import { formatearFecha } from '../utilidades/formato.js';
import { crearTarjetaContenido } from '../componentes/TarjetaContenido.js';
import { filtrarArticulos, ordenarArticulos, ORDENES_ARTICULOS } from '../servicios/ConsultaEditorial.js';
import { opcionesDistintas } from '../servicios/ConsultaCatalogo.js';

export const configJournal = {
  clave: 'journal', menuId: 'journal', titulo: 'Fashion Journal', detalle: 'articulo',
  intro: 'Una revista digital de moda, cultura e innovación.',
  vacio: 'Aún no hay artículos publicados.',
  cargar: (casa) => casa.articulos(),
  campos: (items) => [
    { clave: 'busqueda', tipo: 'texto', etiqueta: 'Buscar por título o resumen' },
    { clave: 'categoria', tipo: 'select', etiqueta: 'Categoría', opciones: opcionesDistintas(items, 'categoria') },
    { clave: 'orden', tipo: 'select', etiqueta: 'Ordenar por', opciones: ORDENES_ARTICULOS, sinTodos: true, conservar: true },
  ],
  filtrar: (items, v) => ordenarArticulos(filtrarArticulos(items, v), v.orden),
  tarjeta: (a) => crearTarjetaContenido({
    imagen: a.imagen, alt: `Imagen del artículo ${a.titulo}`, kicker: a.categoria, titulo: a.titulo,
    metas: [h('time', { datetime: a.fecha, texto: formatearFecha(a.fecha) }), `Por ${a.autor}`],
    texto: a.resumen, boton: { etiqueta: 'Leer artículo', datos: { accion: 'abrir', id: a.id }, aria: `Leer artículo: ${a.titulo}` },
  }),
};

export class VistaJournal extends VistaListaEditorial {
  constructor(ctx) { super(ctx, configJournal); }
}
