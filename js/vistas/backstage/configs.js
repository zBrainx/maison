/** Configuración de cada panel de Backstage. Las reglas de negocio están en CasaDeModas; aquí solo hay presentación. */
import { crearPrenda } from '../../modelo/fabricaPrendas.js';
import { Coleccion } from '../../modelo/Coleccion.js';
import { Cliente } from '../../modelo/Cliente.js';
import { Tecnica, Evento, Articulo } from '../../modelo/contenido.js';
import {
  SILUETAS, DISPONIBILIDADES, ESCOTES, TIPOS_COLA, TEMATICAS_XV, COMPLEMENTOS_POR_DIVISION, CATEGORIAS_ARTICULO,
  ESTADOS_CITA, ETAPAS_ENCARGO,
} from '../../modelo/catalogo.js';
import { normalizar } from '../../servicios/ConsultaCatalogo.js';
import { formatearMXN } from '../../utilidades/formato.js';
import { h } from '../../utilidades/dom.js';

const OPC_DIVISION = [{ valor: 'Gala', etiqueta: 'Gala' }, { valor: 'Novia', etiqueta: 'Novia' }, { valor: 'XV', etiqueta: 'XV años' }];
const ELEGIR = { valor: '', etiqueta: 'Selecciona…' };
const etiquetaDivision = (d) => (d === 'XV' ? 'XV años' : d);
const estadoTexto = (activo) => (activo ? 'Activo' : 'Inactivo');
const coincide = (q, ...textos) => !q || textos.some((t) => normalizar(t).includes(normalizar(q)));
const busqueda = (etiqueta) => ({ clave: 'busqueda', tipo: 'texto', etiqueta });
const porIdentidad = (clave) => (d) => ({ ...d, id: d.id || clave });
const campoId = (prefijo) => ({ clave: 'id', tipo: 'texto', etiqueta: 'Código', soloCrear: true, max: 40, ejemplo: 'XX-000', ayuda: `Opcional: vacío = se genera (${prefijo}-001…). No se puede cambiar después.` });

// ---------------------------------------------------------------- Diseños
export function configPrendas() {
  const siNovia = (d) => d.division === 'Novia';
  const siXV = (d) => d.division === 'XV';
  return {
    titulo: 'Diseños', singular: 'diseño', plural: 'diseños',
    descripcion: 'Registrar, consultar, editar y desactivar prendas. El código no puede repetirse y la colección debe ser de la misma división.',
    listar: (casa) => casa.prendas(), id: (r) => r.id,
    columnas: [
      { etiqueta: 'Código', valor: (r) => r.id }, { etiqueta: 'Nombre', valor: (r) => r.nombre },
      { etiqueta: 'División', valor: (r) => etiquetaDivision(r.division) },
      { etiqueta: 'Colección', valor: (r, casa) => casa.obtenerColeccion(r.coleccionId)?.nombre ?? r.coleccionId },
      { etiqueta: 'Precio base', valor: (r) => formatearMXN(r.precioBase) }, { etiqueta: 'Estado', valor: (r) => estadoTexto(r.activo) },
    ],
    filtros: () => [busqueda('Buscar por nombre o código'),
      { clave: 'division', tipo: 'select', etiqueta: 'División', opciones: OPC_DIVISION },
      { clave: 'estado', tipo: 'select', etiqueta: 'Estado', opciones: [{ valor: 'activo', etiqueta: 'Activo' }, { valor: 'inactivo', etiqueta: 'Inactivo' }] }],
    filtrar: (r, v) => coincide(v.busqueda, r.nombre, r.id) && (!v.division || r.division === v.division) && (!v.estado || (v.estado === 'activo') === r.activo),
    campos: [
      { clave: 'division', tipo: 'select', etiqueta: 'División', opciones: [ELEGIR, ...OPC_DIVISION], soloCrear: true, requerido: true, ejemplo: 'Gala' },
      campoId('HC / BR / XV'),
      { clave: 'nombre', tipo: 'texto', etiqueta: 'Nombre', requerido: true, max: 100 },
      { clave: 'categoria', tipo: 'texto', etiqueta: 'Categoría', requerido: true, max: 60, ayuda: 'Ej.: Noche, Ceremonia, Vestido de XV años.' },
      { clave: 'coleccionId', tipo: 'select', etiqueta: 'Colección', requerido: true, ejemplo: 'COL-001',
        opciones: (casa, d) => [ELEGIR, ...(d.division ? casa.colecciones({ division: d.division }).map((c) => ({ valor: c.id, etiqueta: `${c.nombre}${c.activo ? '' : ' (inactiva)'}` })) : [])],
        formato: (v, casa) => casa.obtenerColeccion(v)?.nombre ?? v },
      { clave: 'descripcion', tipo: 'area', etiqueta: 'Descripción', requerido: true, max: 1500 },
      { clave: 'inspiracion', tipo: 'area', etiqueta: 'Inspiración', max: 500 },
      { clave: 'material', tipo: 'texto', etiqueta: 'Material / tejido', requerido: true, max: 60 },
      { clave: 'color', tipo: 'texto', etiqueta: 'Color', requerido: true, max: 40 },
      { clave: 'silueta', tipo: 'select', etiqueta: 'Silueta', opciones: [ELEGIR, ...SILUETAS], requerido: true, ejemplo: 'Línea A' },
      { clave: 'precioBase', tipo: 'numero', etiqueta: 'Precio base (MXN)', requerido: true, ejemplo: '1', formato: (v) => formatearMXN(v) },
      { clave: 'imagenes', tipo: 'lista', etiqueta: 'Imágenes', requerido: true, ejemplo: ['a.svg', 'b.svg'], ayuda: 'Una ruta local por línea (mínimo 2).' },
      { clave: 'disponibilidad', tipo: 'select', etiqueta: 'Disponibilidad', opciones: DISPONIBILIDADES, porDefecto: 'Sobre pedido', ejemplo: 'Disponible' },
      { clave: 'tipoCola', tipo: 'select', etiqueta: 'Tipo de cola', opciones: [ELEGIR, ...TIPOS_COLA], visibleSi: siNovia, requerido: true, ejemplo: 'Barrida' },
      { clave: 'escote', tipo: 'select', etiqueta: 'Escote', opciones: [ELEGIR, ...ESCOTES], visibleSi: siNovia, requerido: true, ejemplo: 'V' },
      { clave: 'complementos', tipo: 'multi', etiqueta: 'Complementos compatibles', opciones: COMPLEMENTOS_POR_DIVISION.Novia, visibleSi: siNovia, ejemplo: [] },
      { clave: 'tematica', tipo: 'select', etiqueta: 'Línea temática', opciones: [ELEGIR, ...TEMATICAS_XV], visibleSi: siXV, requerido: true, ejemplo: 'Royal Princess' },
      { clave: 'complementos', tipo: 'multi', etiqueta: 'Complementos compatibles', opciones: COMPLEMENTOS_POR_DIVISION.XV, visibleSi: siXV, ejemplo: [] },
      { clave: 'mangasDesmontables', tipo: 'checkbox', etiqueta: 'Admite mangas desmontables', visibleSi: siXV, ejemplo: false },
      { clave: 'activo', tipo: 'checkbox', etiqueta: 'Activo (visible en el catálogo público)', porDefecto: true, ejemplo: true },
    ],
    aDatos: (r) => r.toJSON(),
    validar: (d) => crearPrenda({ ...d, id: d.id || 'XX-000' }),
    crear: (casa, d) => casa.registrarPrenda(d),
    actualizar: (casa, id, d) => casa.actualizarPrenda(id, d),
    acciones: (r) => [
      r.activo && { clave: 'desactivar', etiqueta: 'Desactivar', confirmar: { titulo: 'Desactivar diseño', mensaje: (x) => `«${x.nombre}» (${x.id}) dejará de mostrarse en el catálogo público. Las cotizaciones históricas se conservan. Podrás activarlo de nuevo.`, boton: 'Desactivar' },
        ejecutar: (casa, x) => { casa.desactivarPrenda(x.id); return `Diseño ${x.id} desactivado.`; } },
      !r.activo && { clave: 'activar', etiqueta: 'Activar', ejecutar: (casa, x) => { casa.actualizarPrenda(x.id, { activo: true }); return `Diseño ${x.id} activado.`; } },
      { clave: 'eliminar', etiqueta: 'Eliminar', peligro: true,
        confirmar: { titulo: 'Eliminar diseño', mensaje: (x) => `Se eliminará ${x.id} solo si nada lo referencia (citas, cotizaciones, técnicas, eventos, favoritos). Si está referenciado, se desactivará en su lugar.`, boton: 'Eliminar' },
        ejecutar: (casa, x) => (casa.retirarPrenda(x.id) === 'eliminada' ? `Diseño ${x.id} eliminado.` : `El diseño ${x.id} tiene referencias: se desactivó en lugar de eliminarse.`) },
    ].filter(Boolean),
  };
}

// ------------------------------------------------------------ Colecciones
export function configColecciones() {
  return {
    titulo: 'Colecciones', singular: 'colección', plural: 'colecciones',
    descripcion: 'No se puede eliminar ni desactivar una colección con prendas activas, ni cambiar su división si tiene prendas.',
    listar: (casa) => casa.colecciones(), id: (r) => r.id,
    columnas: [
      { etiqueta: 'Código', valor: (r) => r.id }, { etiqueta: 'Nombre', valor: (r) => r.nombre },
      { etiqueta: 'División', valor: (r) => etiquetaDivision(r.division) }, { etiqueta: 'Temporada', valor: (r) => `${r.temporada} ${r.anio}` },
      { etiqueta: 'Prendas activas', valor: (r, casa) => String(casa.prendasActivasDe(r.id)) }, { etiqueta: 'Estado', valor: (r) => estadoTexto(r.activo) },
    ],
    filtros: () => [busqueda('Buscar por nombre'), { clave: 'division', tipo: 'select', etiqueta: 'División', opciones: OPC_DIVISION }],
    filtrar: (r, v) => coincide(v.busqueda, r.nombre, r.id) && (!v.division || r.division === v.division),
    campos: [
      campoId('COL'),
      { clave: 'nombre', tipo: 'texto', etiqueta: 'Nombre', requerido: true, max: 100 },
      { clave: 'division', tipo: 'select', etiqueta: 'División', opciones: [ELEGIR, ...OPC_DIVISION], requerido: true, ejemplo: 'Gala' },
      { clave: 'temporada', tipo: 'texto', etiqueta: 'Temporada', requerido: true, max: 40, ayuda: 'Ej.: Otoño-Invierno.' },
      { clave: 'anio', tipo: 'numero', etiqueta: 'Año', requerido: true, ejemplo: '2026' },
      { clave: 'inspiracion', tipo: 'area', etiqueta: 'Inspiración', max: 500 },
      { clave: 'descripcion', tipo: 'area', etiqueta: 'Descripción', requerido: true, max: 1500 },
      { clave: 'imagen', tipo: 'texto', etiqueta: 'Imagen (ruta local)', requerido: true, max: 200, ejemplo: 'a.svg' },
      { clave: 'activo', tipo: 'checkbox', etiqueta: 'Activa', porDefecto: true, ejemplo: true },
    ],
    aDatos: (r) => r.toJSON(),
    validar: (d) => new Coleccion({ ...d, id: d.id || 'XX-000' }),
    crear: (casa, d) => casa.registrarColeccion(d),
    actualizar: (casa, id, d) => casa.actualizarColeccion(id, d),
    acciones: (r) => [
      r.activo && { clave: 'desactivar', etiqueta: 'Desactivar', confirmar: { titulo: 'Desactivar colección', mensaje: (x) => `«${x.nombre}» dejará de mostrarse en el sitio público.`, boton: 'Desactivar' },
        ejecutar: (casa, x) => { casa.actualizarColeccion(x.id, { activo: false }); return `Colección ${x.id} desactivada.`; } },
      !r.activo && { clave: 'activar', etiqueta: 'Activar', ejecutar: (casa, x) => { casa.actualizarColeccion(x.id, { activo: true }); return `Colección ${x.id} activada.`; } },
      { clave: 'eliminar', etiqueta: 'Eliminar', peligro: true, confirmar: { titulo: 'Eliminar colección', mensaje: (x) => `Se eliminará definitivamente «${x.nombre}». Solo es posible si no tiene prendas ni eventos asociados.`, boton: 'Eliminar' },
        ejecutar: (casa, x) => { casa.eliminarColeccion(x.id); return `Colección ${x.id} eliminada.`; } },
    ].filter(Boolean),
  };
}

// --------------------------------------------------------------- Clientes
export function configClientes() {
  return {
    titulo: 'Clientes', singular: 'cliente', plural: 'clientes',
    descripcion: 'Registros de personas adultas ficticias. El correo es único (sin distinguir mayúsculas) y un cliente con historial no puede eliminarse.',
    listar: (casa) => casa.clientes(), id: (r) => r.id,
    columnas: [{ etiqueta: 'Código', valor: (r) => r.id }, { etiqueta: 'Nombre', valor: (r) => r.nombre }, { etiqueta: 'Correo', valor: (r) => r.correo }, { etiqueta: 'Teléfono', valor: (r) => r.telefono || '—' }],
    filtros: () => [busqueda('Buscar por nombre o correo')],
    filtrar: (r, v) => coincide(v.busqueda, r.nombre, r.correo, r.id),
    campos: [
      campoId('CLI'),
      { clave: 'nombre', tipo: 'texto', etiqueta: 'Nombre completo (ficticio)', requerido: true, max: 100 },
      { clave: 'correo', tipo: 'texto', etiqueta: 'Correo (ficticio)', requerido: true, max: 120, ejemplo: 'a@ejemplo.com' },
      { clave: 'telefono', tipo: 'texto', etiqueta: 'Teléfono (opcional)', max: 20 },
    ],
    aDatos: (r) => r.toJSON(),
    validar: (d) => new Cliente({ ...d, id: d.id || 'XX-000' }),
    crear: (casa, d) => casa.registrarCliente(d),
    actualizar: (casa, id, d) => casa.actualizarCliente(id, d),
    acciones: () => [{ clave: 'eliminar', etiqueta: 'Eliminar', peligro: true, confirmar: { titulo: 'Eliminar cliente', mensaje: (x) => `Se eliminará a ${x.nombre} (${x.id}). No es posible si tiene citas, cotizaciones o encargos.`, boton: 'Eliminar' },
      ejecutar: (casa, x) => { casa.eliminarCliente(x.id); return `Cliente ${x.id} eliminado.`; } }],
  };
}

// ----------------------------------------------------- Contenido editorial
const accionEliminar = (singular, metodo) => () => [{ clave: 'eliminar', etiqueta: 'Eliminar', peligro: true,
  confirmar: { titulo: `Eliminar ${singular}`, mensaje: (x) => `Se eliminará definitivamente «${x.titulo}». Esta acción no se puede deshacer.`, boton: 'Eliminar' },
  ejecutar: (casa, x) => { casa[metodo](x.id); return `${singular[0].toUpperCase()}${singular.slice(1)} ${x.id} eliminado.`; } }];

export function configTecnicas() {
  return {
    titulo: 'Técnicas', singular: 'técnica', plural: 'técnicas', listar: (casa) => casa.tecnicas(), id: (r) => r.id,
    columnas: [{ etiqueta: 'Código', valor: (r) => r.id }, { etiqueta: 'Título', valor: (r) => r.titulo }, { etiqueta: 'Categoría', valor: (r) => r.categoria }, { etiqueta: 'Diseños relacionados', valor: (r) => String(r.disenoIds.length) }],
    filtros: () => [busqueda('Buscar por título')], filtrar: (r, v) => coincide(v.busqueda, r.titulo, r.id),
    campos: [campoId('TEC'),
      { clave: 'titulo', tipo: 'texto', etiqueta: 'Título', requerido: true, max: 100 },
      { clave: 'categoria', tipo: 'texto', etiqueta: 'Categoría', requerido: true, max: 60 },
      { clave: 'descripcion', tipo: 'area', etiqueta: 'Descripción', requerido: true, max: 1500 },
      { clave: 'imagen', tipo: 'texto', etiqueta: 'Imagen (ruta local)', requerido: true, max: 200, ejemplo: 'a.svg' },
      { clave: 'etapas', tipo: 'lista', etiqueta: 'Etapas del proceso', requerido: true, ayuda: 'Una etapa por línea (mínimo 1).', ejemplo: ['uno'] },
      { clave: 'disenoIds', tipo: 'lista', etiqueta: 'Diseños relacionados', requerido: true, ayuda: 'Códigos de diseño, uno por línea (mínimo 1). Deben existir.', ejemplo: ['HC-001'] }],
    aDatos: (r) => r.toJSON(), validar: (d) => new Tecnica({ ...d, id: d.id || 'XX-000' }),
    crear: (casa, d) => casa.registrarTecnica(d), actualizar: (casa, id, d) => casa.actualizarTecnica(id, d),
    acciones: accionEliminar('técnica', 'eliminarTecnica'),
  };
}

export function configEventos() {
  return {
    titulo: 'Eventos', singular: 'evento', plural: 'eventos', listar: (casa) => casa.eventos(), id: (r) => r.id,
    ordenar: (a, b) => a.fecha.localeCompare(b.fecha),
    columnas: [{ etiqueta: 'Código', valor: (r) => r.id }, { etiqueta: 'Título', valor: (r) => r.titulo }, { etiqueta: 'Fecha', valor: (r) => r.fecha }, { etiqueta: 'Lugar', valor: (r) => r.lugar }, { etiqueta: 'Estado', valor: (r) => r.estadoEn() }],
    filtros: () => [busqueda('Buscar por título o lugar')], filtrar: (r, v) => coincide(v.busqueda, r.titulo, r.lugar, r.id),
    campos: [campoId('EVT'),
      { clave: 'titulo', tipo: 'texto', etiqueta: 'Título', requerido: true, max: 100 },
      { clave: 'fecha', tipo: 'fecha', etiqueta: 'Fecha', requerido: true, ejemplo: '2000-01-01' },
      { clave: 'lugar', tipo: 'texto', etiqueta: 'Lugar', requerido: true, max: 100 },
      { clave: 'coleccionId', tipo: 'select', etiqueta: 'Colección', requerido: true, ejemplo: 'COL-001',
        opciones: (casa) => [ELEGIR, ...casa.colecciones().map((c) => ({ valor: c.id, etiqueta: c.nombre }))], formato: (v, casa) => casa.obtenerColeccion(v)?.nombre ?? v },
      { clave: 'descripcion', tipo: 'area', etiqueta: 'Descripción', requerido: true, max: 1500 },
      { clave: 'imagenes', tipo: 'lista', etiqueta: 'Imágenes', requerido: true, ayuda: 'Una ruta local por línea (mínimo 1).', ejemplo: ['a.svg'] },
      { clave: 'disenoIds', tipo: 'lista', etiqueta: 'Diseños en pasarela (en orden)', ayuda: 'Códigos de diseño, uno por línea, en el orden de aparición.', ejemplo: [] }],
    aDatos: (r) => r.toJSON(), validar: (d) => new Evento({ ...d, id: d.id || 'XX-000' }),
    crear: (casa, d) => casa.registrarEvento(d), actualizar: (casa, id, d) => casa.actualizarEvento(id, d),
    acciones: accionEliminar('evento', 'eliminarEvento'),
  };
}

export function configArticulos() {
  return {
    titulo: 'Artículos', singular: 'artículo', plural: 'artículos', listar: (casa) => casa.articulos(), id: (r) => r.id,
    ordenar: (a, b) => b.fecha.localeCompare(a.fecha),
    columnas: [{ etiqueta: 'Código', valor: (r) => r.id }, { etiqueta: 'Título', valor: (r) => r.titulo }, { etiqueta: 'Autor', valor: (r) => r.autor }, { etiqueta: 'Fecha', valor: (r) => r.fecha }, { etiqueta: 'Categoría', valor: (r) => r.categoria }],
    filtros: () => [busqueda('Buscar por título o resumen'), { clave: 'categoria', tipo: 'select', etiqueta: 'Categoría', opciones: CATEGORIAS_ARTICULO }],
    filtrar: (r, v) => coincide(v.busqueda, r.titulo, r.resumen) && (!v.categoria || r.categoria === v.categoria),
    campos: [campoId('ART'),
      { clave: 'titulo', tipo: 'texto', etiqueta: 'Título', requerido: true, max: 120 },
      { clave: 'autor', tipo: 'texto', etiqueta: 'Autor', requerido: true, max: 80 },
      { clave: 'fecha', tipo: 'fecha', etiqueta: 'Fecha', requerido: true, ejemplo: '2000-01-01' },
      { clave: 'categoria', tipo: 'select', etiqueta: 'Categoría', opciones: [ELEGIR, ...CATEGORIAS_ARTICULO], requerido: true, ejemplo: 'Tendencias' },
      { clave: 'resumen', tipo: 'area', etiqueta: 'Resumen', requerido: true, max: 300 },
      { clave: 'cuerpo', tipo: 'area', etiqueta: 'Cuerpo', requerido: true, max: 6000 },
      { clave: 'imagen', tipo: 'texto', etiqueta: 'Imagen (ruta local)', requerido: true, max: 200, ejemplo: 'a.svg' },
      { clave: 'fuente', tipo: 'texto', etiqueta: 'Fuente (URL externa, opcional)', max: 300, ayuda: 'Debe empezar con https:// o http://.' }],
    aDatos: (r) => r.toJSON(), validar: (d) => new Articulo({ ...d, id: d.id || 'XX-000' }),
    crear: (casa, d) => casa.registrarArticulo(d), actualizar: (casa, id, d) => casa.actualizarArticulo(id, d),
    acciones: accionEliminar('artículo', 'eliminarArticulo'),
  };
}

// ------------------------------------------------------------------ Citas
export function configCitas() {
  const cliente = (casa, id) => casa.obtenerCliente(id);
  return {
    titulo: 'Citas', singular: 'cita', plural: 'citas', creable: false, editable: false,
    descripcion: 'Confirmar, cancelar o marcar como realizada. Solo se marca realizada una cita confirmada cuya hora de inicio ya pasó; no se confirman citas vencidas ni dos activas en el mismo horario.',
    listar: (casa) => casa.citas(), id: (r) => r.id,
    ordenar: (a, b) => `${a.fecha}${a.hora}`.localeCompare(`${b.fecha}${b.hora}`),
    columnas: [
      { etiqueta: 'Código', valor: (r) => r.id }, { etiqueta: 'Cliente', valor: (r, casa) => cliente(casa, r.clienteId)?.nombre ?? r.clienteId },
      { etiqueta: 'Servicio', valor: (r) => r.servicio }, { etiqueta: 'Fecha', valor: (r) => r.fecha }, { etiqueta: 'Hora', valor: (r) => r.hora },
      { etiqueta: 'División', valor: (r) => etiquetaDivision(r.division) }, { etiqueta: 'Estado', valor: (r) => r.estado },
    ],
    filtros: () => [busqueda('Buscar por cliente, servicio o código'), { clave: 'estado', tipo: 'select', etiqueta: 'Estado', opciones: ESTADOS_CITA }, { clave: 'fecha', tipo: 'fecha', etiqueta: 'Fecha' }],
    filtrar: (r, v, casa) => coincide(v.busqueda, r.id, r.servicio, cliente(casa, r.clienteId)?.nombre ?? '') && (!v.estado || r.estado === v.estado) && (!v.fecha || r.fecha === v.fecha),
    detalle: (r, casa) => {
      const c = cliente(casa, r.clienteId); const p = r.prendaId ? casa.obtenerPrenda(r.prendaId) : null;
      return [['Código', r.id], ['Cliente', c ? `${c.nombre} (${c.correo})` : r.clienteId], ['Servicio', r.servicio], ['Fecha', r.fecha], ['Hora', r.hora],
        ['División', etiquetaDivision(r.division)], ['Diseño', p ? `${p.nombre} (${p.id})` : '—'], ['Cotización', r.cotizacionId ?? '—'],
        ['Observaciones', r.observaciones || '—'], ['Estado', r.estado], ['Registrada', r.fechaRegistro]];
    },
    acciones: (r) => [
      r.estado === 'Pendiente' && { clave: 'confirmar', etiqueta: 'Confirmar', ejecutar: (casa, x) => { casa.confirmarCita(x.id); return `Cita ${x.id} confirmada.`; } },
      r.esActiva && { clave: 'cancelar', etiqueta: 'Cancelar', peligro: true, confirmar: { titulo: 'Cancelar cita', mensaje: (x) => `Se cancelará la cita ${x.id} (${x.fecha} ${x.hora}) y su horario quedará libre. El historial se conserva.`, boton: 'Cancelar cita' },
        ejecutar: (casa, x) => { casa.cancelarCita(x.id); return `Cita ${x.id} cancelada.`; } },
      r.estado === 'Confirmada' && r.inicio <= new Date() && { clave: 'realizada', etiqueta: 'Marcar realizada', ejecutar: (casa, x) => { casa.marcarCitaRealizada(x.id); return `Cita ${x.id} marcada como realizada.`; } },
    ].filter(Boolean),
  };
}

// ---------------------------------------------------------------- Encargos
const redondear = (n) => Number(n.toFixed(1));

export function configEncargos() {
  return {
    titulo: 'Encargos', singular: 'encargo', plural: 'encargos', editable: false,
    descripcion: 'Un encargo nace de una cotización guardada y un cliente existente (máximo uno por cotización). Avanza una etapa a la vez; Entrega es terminal.',
    listar: (casa) => casa.encargos(), id: (r) => r.id,
    columnas: [
      { etiqueta: 'Código', valor: (r) => r.id }, { etiqueta: 'Cliente', valor: (r, casa) => casa.obtenerCliente(r.clienteId)?.nombre ?? r.clienteId },
      { etiqueta: 'Cotización', valor: (r, casa) => `${r.cotizacionId} · ${formatearMXN(casa.obtenerCotizacion(r.cotizacionId)?.totalMXN ?? 0)}` },
      { etiqueta: 'Fecha estimada', valor: (r) => r.fechaEstimada }, { etiqueta: 'Estado', valor: (r) => r.estado },
      { etiqueta: 'Progreso', valor: (r) => h('span', { class: 'progreso' }, h('progress', { value: redondear(r.progreso), max: 100, 'aria-label': `Progreso de ${r.id}` }), ` ${redondear(r.progreso)} %`) },
    ],
    filtros: () => [busqueda('Buscar por código o cliente')],
    filtrar: (r, v, casa) => coincide(v.busqueda, r.id, casa.obtenerCliente(r.clienteId)?.nombre ?? ''),
    campos: [
      { clave: 'clienteId', tipo: 'select', etiqueta: 'Cliente', requerido: true, opciones: (casa) => [ELEGIR, ...casa.clientes().map((c) => ({ valor: c.id, etiqueta: `${c.id} · ${c.nombre}` }))] },
      { clave: 'cotizacionId', tipo: 'select', etiqueta: 'Cotización guardada', requerido: true,
        opciones: (casa) => [ELEGIR, ...casa.cotizaciones().filter((q) => !casa.encargoDeCotizacion(q.id)).map((q) => ({ valor: q.id, etiqueta: `${q.id} · ${formatearMXN(q.totalMXN)} · ${q.fecha}` }))],
        ayuda: 'Solo aparecen cotizaciones sin encargo.' },
      { clave: 'fechaEstimada', tipo: 'fecha', etiqueta: 'Fecha estimada de entrega', requerido: true, ayuda: 'No puede ser anterior a hoy.' },
    ],
    diagnosticar: (casa, d) => casa.diagnosticarEncargo(d),
    crear: (casa, d) => casa.crearEncargo(d),
    detalle: (r, casa) => [['Código', r.id], ['Cliente', casa.obtenerCliente(r.clienteId)?.nombre ?? r.clienteId], ['Cotización', r.cotizacionId],
      ['Fecha estimada', r.fechaEstimada], ['Estado actual', r.estado], ['Progreso', `${redondear(r.progreso)} % (${r.etapasCompletadas} de ${ETAPAS_ENCARGO.length} etapas)`],
      ['Historial', r.historial.length ? r.historial.map((x) => `${x.etapa} — ${x.fecha}`) : ['Sin avances registrados']]],
    acciones: (r) => (r.entregado ? [] : [{ clave: 'avanzar', etiqueta: 'Avanzar etapa',
      confirmar: { titulo: 'Avanzar etapa', boton: 'Avanzar', mensaje: (x) => `Se completará la etapa «${x.estado}»${ETAPAS_ENCARGO[x.etapasCompletadas + 1] ? ` y el encargo pasará a «${ETAPAS_ENCARGO[x.etapasCompletadas + 1]}».` : ' y el encargo quedará Entregado (estado terminal).'}` },
      ejecutar: (casa, x) => { const e = casa.avanzarEncargo(x.id); return `Encargo ${x.id}: ${e.estado} (${redondear(e.progreso)} %).`; } }]),
  };
}

export function configCotizaciones() {
  return {
    titulo: 'Cotizaciones guardadas', singular: 'cotización', plural: 'cotizaciones', creable: false, editable: false,
    descripcion: 'Una cotización vinculada a un encargo o a una cita no puede eliminarse.',
    listar: (casa) => casa.cotizaciones(), id: (r) => r.id,
    columnas: [
      { etiqueta: 'Código', valor: (r) => r.id }, { etiqueta: 'Fecha', valor: (r) => r.fecha },
      { etiqueta: 'Cliente', valor: (r, casa) => (r.clienteId ? casa.obtenerCliente(r.clienteId)?.nombre ?? r.clienteId : '—') },
      { etiqueta: 'Total', valor: (r) => `${formatearMXN(r.totalMXN)} MXN` },
      { etiqueta: 'Encargo', valor: (r, casa) => casa.encargoDeCotizacion(r.id)?.id ?? '—' },
    ],
    detalle: (r) => [['Código', r.id], ['Fecha', r.fecha], ['Total', `${formatearMXN(r.totalMXN)} MXN`],
      ['Desglose', r.desglose.map((l) => `${l.concepto}: ${formatearMXN(l.importe)}`)],
      ['Conversión', r.conversion ? `${new Intl.NumberFormat('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(r.conversion.resultado)} ${r.conversion.moneda} (1 MXN = ${r.conversion.tasa}; referencia ${r.conversion.fechaReferencia}; ${r.conversion.fuente}${r.conversion.esRespaldo ? '; tasa de RESPALDO' : ''})` : 'Sin conversión'],
      ['Configuración', `${r.configuracion.tipo}, ${r.configuracion.silueta ?? 'sin silueta'}, ${r.configuracion.tejido || 'sin tejido'}, ${r.configuracion.color || 'sin color'}`]],
    acciones: (r, casa) => (casa.encargoDeCotizacion(r.id) ? [] : [{ clave: 'eliminar', etiqueta: 'Eliminar', peligro: true,
      confirmar: { titulo: 'Eliminar cotización', mensaje: (x) => `Se eliminará la cotización ${x.id}. Esta acción no se puede deshacer.`, boton: 'Eliminar' },
      ejecutar: (c, x) => { c.eliminarCotizacion(x.id); return `Cotización ${x.id} eliminada.`; } }]),
  };
}
