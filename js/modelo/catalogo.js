/** Catálogos cerrados compartidos por el dominio, el cotizador (etapa 5) y los filtros. */
export const DIVISIONES = Object.freeze(['Gala', 'Novia', 'XV']);
export const DISPONIBILIDADES = Object.freeze(['Sobre pedido', 'Disponible']);
export const SILUETAS = Object.freeze(['Princesa', 'Línea A', 'Sirena', 'Recta', 'Entallada']);
export const TIPOS_PRENDA = Object.freeze(['Gala', 'Novia', 'XV', 'Cóctel', 'Traje']);
export const CONFECCIONES = Object.freeze(['Estándar', 'A medida']);
export const ESCOTES = Object.freeze(['Corazón', 'V', 'Redondo']);
export const TIPOS_COLA = Object.freeze(['Sin cola', 'Barrida', 'Capilla', 'Catedral']);
export const TEMATICAS_XV = Object.freeze([
  'Royal Princess', 'Enchanted Garden', 'Celestial Dreams',
  'Modern Elegance', 'Herencia Mexicana', 'Romantic Dreams',
]);

export const COMPLEMENTOS = Object.freeze(['Bordado', 'Cristales', 'Capa', 'Sobrefalda', 'Tiara', 'Velo']);
/** Tiara y sobrefalda solo XV; velo solo Novia; capa y cristales solo vestidos; bordado en todos (sección 16). */
export const COMPLEMENTOS_POR_DIVISION = Object.freeze({
  Gala: Object.freeze(['Bordado', 'Cristales', 'Capa']),
  Novia: Object.freeze(['Bordado', 'Cristales', 'Capa', 'Velo']),
  XV: Object.freeze(['Bordado', 'Cristales', 'Capa', 'Sobrefalda', 'Tiara']),
});

export const SERVICIOS = Object.freeze(['Asesoría', 'Consulta de diseño', 'Toma de medidas', 'Prueba', 'Presentación privada']);
export const ESTADOS_CITA = Object.freeze(['Pendiente', 'Confirmada', 'Cancelada', 'Realizada']);
export const ETAPAS_ENCARGO = Object.freeze([
  'Consulta', 'Aprobación', 'Medidas', 'Confección', 'Primera prueba', 'Acabados', 'Prueba final', 'Entrega',
]);
export const CATEGORIAS_ARTICULO = Object.freeze([
  'Tendencias', 'Historia', 'Diseñadores', 'Tecnología', 'Sostenibilidad', 'Moda mexicana',
]);
export const MONEDAS = Object.freeze(['USD', 'EUR']);

/** Colores mínimos del configurador, con el tono usado por el boceto. */
export const COLORES = Object.freeze({
  negro: '#1c1c1c', marfil: '#efe6d2', champagne: '#d4bb8c', 'borgoña': '#6d1f33',
  esmeralda: '#135c48', 'azul royal': '#1f3f9a', rosa: '#e3a9b8',
});
export const MANGAS = Object.freeze(['Sin mangas', 'Corta', 'Larga']);
export const SOLAPAS = Object.freeze(['Solapa clásica', 'Solapa pico']);
/** Rangos didácticos en cm (sección 16). */
export const RANGOS_MEDIDAS = Object.freeze({ busto: [30, 250], cintura: [30, 250], cadera: [30, 250], estatura: [80, 230] });
