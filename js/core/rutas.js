/** Configuración declarativa del menú. El orden de grupos y opciones es obligatorio (RF-02). */

export const RUTAS_PUBLICAS = [
  { grupo: 'La casa', opciones: [
    { id: 'maison', etiqueta: 'La Maison', titulo: 'El arte de lo extraordinario',
      descripcion: 'Historia, identidad y filosofía creativa.',
      indicadores: ['prendasActivas', 'coleccionesActivas'],
      accesos: [
        { etiqueta: 'Gala', texto: 'Alta costura para ocasiones especiales.', destino: 'haute' },
        { etiqueta: 'Novia', texto: 'Moda nupcial y confección exclusiva.', destino: 'bridal' },
        { etiqueta: 'XV años', texto: 'Vestidos para una celebración única.', destino: 'quince' },
      ] },
  ] },
  { grupo: 'Universo Couture', opciones: [
    { id: 'colecciones', etiqueta: 'Colecciones', titulo: 'Colecciones', descripcion: 'Producción creativa por temporada y temática.' },
    { id: 'haute', etiqueta: 'Haute Couture', titulo: 'Haute Couture', descripcion: 'Prendas de gala y ocasiones especiales.' },
    { id: 'bridal', etiqueta: 'Bridal Couture', titulo: 'Bridal Couture', descripcion: 'Moda nupcial y servicios de confección exclusiva.' },
    { id: 'quince', etiqueta: 'Quinceañera Couture', titulo: 'Quinceañera Couture', descripcion: 'División propia para la celebración de los quince años.' },
  ] },
  { grupo: 'Arte y creación', opciones: [
    { id: 'atelier', etiqueta: 'Atelier Privé', titulo: 'Atelier Privé', descripcion: 'Configura una prenda y calcula una cotización.' },
    { id: 'savoir', etiqueta: 'Savoir-Faire', titulo: 'Savoir-Faire', descripcion: 'El valor del trabajo artesanal.' },
    { id: 'runway', etiqueta: 'Runway Experience', titulo: 'Runway Experience', descripcion: 'Desfiles y eventos de la casa.' },
    { id: 'journal', etiqueta: 'Fashion Journal', titulo: 'Fashion Journal', descripcion: 'Moda, cultura e innovación.' },
  ] },
  { grupo: 'Experiencia privada', opciones: [
    { id: 'salon', etiqueta: 'Salón Privado', titulo: 'Salón Privado', descripcion: 'Solicita atención personalizada (simulada).' },
    { id: 'mimaison', etiqueta: 'Mi Maison', titulo: 'Mi Maison', descripcion: 'Favoritos, cotizaciones, citas y encargos.' },
  ] },
];

export const RUTAS_BACKSTAGE = [
  { grupo: 'Backstage', opciones: [
    { id: 'bk-panel', etiqueta: 'Indicadores', titulo: 'Indicadores', descripcion: 'Prendas y colecciones activas, citas pendientes y encargos en proceso.',
      indicadores: ['prendasActivas', 'coleccionesActivas', 'citasPendientes', 'encargosEnProceso'] },
    { id: 'bk-disenos', etiqueta: 'Diseños', titulo: 'Diseños', descripcion: 'Alta, consulta, edición y desactivación de prendas.' },
    { id: 'bk-colecciones', etiqueta: 'Colecciones', titulo: 'Colecciones', descripcion: 'Gestión de colecciones con reglas de integridad.' },
    { id: 'bk-clientes', etiqueta: 'Clientes', titulo: 'Clientes', descripcion: 'Registros adultos ficticios.' },
    { id: 'bk-citas', etiqueta: 'Citas', titulo: 'Citas', descripcion: 'Confirmar, cancelar o marcar como realizada.' },
    { id: 'bk-encargos', etiqueta: 'Encargos', titulo: 'Encargos', descripcion: 'Avance por etapas, sin saltos ni retrocesos.' },
    { id: 'bk-contenido', etiqueta: 'Contenido', titulo: 'Contenido', descripcion: 'Técnicas, eventos y artículos.' },
    { id: 'bk-datos', etiqueta: 'Datos', titulo: 'Gestión de datos', descripcion: 'Respaldo JSON, importación y restablecimiento.' },
  ] },
];
