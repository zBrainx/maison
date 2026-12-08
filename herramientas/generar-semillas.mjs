// Genera datos/*.json y las imágenes SVG de marcador de posición.
// Uso: npm run semillas   (reemplaza después las imágenes por recursos propios o con licencia).
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const escribir = (ruta, contenido) => { mkdirSync(dirname(ruta), { recursive: true }); writeFileSync(ruta, contenido); };
const json = (nombre, datos) => escribir(`datos/${nombre}.json`, JSON.stringify(datos, null, 2) + '\n');

// ---------- Imágenes de marcador (SVG) · Dark Botanical Couture ----------
// Paleta: plum #17131C · vino #422334 · marfil #EAE0D5 · cobre #C9A978 · oliva #A5A77B
const TELAS = { negro: '#0d0a10', marfil: '#d9ccbb', champagne: '#b99d6c', 'borgoña': '#6d2842', esmeralda: '#1d4a3c', 'azul royal': '#27356b', rosa: '#b78190' };
const SIL = {
  Princesa: '260,180 340,180 350,330 520,740 80,740 250,330',
  'Línea A': '265,180 335,180 345,320 450,740 150,740 255,320',
  Sirena: '270,180 330,180 345,330 360,560 460,740 140,740 240,560 255,330',
  Recta: '265,180 335,180 345,330 340,740 260,740 255,330',
  Entallada: '262,180 338,180 350,320 330,740 270,740 250,320',
};
/** Rama botánica de línea fina (hojas ovaladas) que sube desde (x,y) hacia arriba con la inclinación `inc`. */
function rama(x, y, largo, inc, color, op = 0.8, espejo = 1) {
  const hojas = [];
  const n = 7;
  for (let k = 1; k <= n; k++) {
    const f = k / (n + 1);
    const px = x + inc * largo * f * 0.4 * espejo, py = y - largo * f;
    const lado = k % 2 ? 1 : -1;
    const l = 26 + (n - k) * 3;
    hojas.push(`<path d="M${px.toFixed(1)},${py.toFixed(1)} q${(lado * l * 0.9).toFixed(1)},-${(l * 0.35).toFixed(1)} ${(lado * l * 1.5).toFixed(1)},-${(l * 0.1).toFixed(1)} q-${(lado * l * 0.6).toFixed(1)},${(l * 0.45).toFixed(1)} -${(lado * l * 1.5).toFixed(1)},${(l * 0.1).toFixed(1)}z"/>`);
  }
  return `<g fill="none" stroke="${color}" stroke-width="1.4" stroke-opacity="${op}" stroke-linecap="round"><path d="M${x},${y} q${(inc * largo * 0.2 * espejo).toFixed(1)},-${(largo * 0.5).toFixed(1)} ${(inc * largo * 0.4 * espejo).toFixed(1)},-${largo}"/>${hojas.join('')}</g>`;
}
const FONDO = (w, h, id) => `<defs><radialGradient id="${id}" cx=".5" cy=".38" r=".85"><stop offset="0" stop-color="#2b1f2c"/><stop offset=".65" stop-color="#17131c"/><stop offset="1" stop-color="#0f0c13"/></radialGradient></defs><rect width="${w}" height="${h}" fill="url(#${id})"/>`;
function svgPrenda(ruta, color, silueta, etiqueta, variante) {
  const tela = TELAS[color];
  const espejo = variante === 2 ? -1 : 1;
  const xr = variante === 2 ? 520 : 80;
  escribir(ruta, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800" role="img" aria-label="${etiqueta}">
${FONDO(600, 800, 'f')}
${rama(xr, 790, 520, 0.5, '#a5a77b', 0.55, espejo)}${rama(variante === 2 ? 40 : 560, 790, 360, 0.5, '#c9a978', 0.4, -espejo)}
<polygon points="${SIL[silueta]}" fill="${tela}" fill-opacity=".88" stroke="#c9a978" stroke-opacity=".75" stroke-width="1.5"/>
<polygon points="${SIL[silueta]}" fill="none" stroke="#eae0d5" stroke-opacity=".18" stroke-width="10" transform="translate(300 460) scale(.96) translate(-300 -460)"/>
<g stroke="#eae0d5" stroke-opacity=".16" stroke-width="1"><path d="M300,330 L220,740 M300,330 L300,740 M300,330 L380,740 M300,330 L150,740 M300,330 L450,740"/></g>
<rect x="22" y="22" width="556" height="756" fill="none" stroke="#c9a978" stroke-opacity=".55" stroke-width="1"/>
<text x="300" y="764" text-anchor="middle" font-family="Georgia,serif" font-size="17" letter-spacing="4" fill="#eae0d5" fill-opacity=".85">${etiqueta.toUpperCase()}</text></svg>\n`);
}
function svgGenerico(ruta, etiqueta, _fondo) {
  const id = `g${Math.abs([...ruta].reduce((a, c) => a * 31 + c.charCodeAt(0), 7)) % 9999}`;
  escribir(ruta, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 520" role="img" aria-label="${etiqueta}">
${FONDO(800, 520, id)}
${rama(70, 520, 380, 0.45, '#a5a77b', 0.5, 1)}${rama(740, 520, 300, 0.45, '#c9a978', 0.4, -1)}
<rect x="24" y="24" width="752" height="472" fill="none" stroke="#c9a978" stroke-opacity=".6" stroke-width="1"/>
<rect x="34" y="34" width="732" height="452" fill="none" stroke="#c9a978" stroke-opacity=".25" stroke-width="1"/>
<text x="400" y="262" text-anchor="middle" font-family="Georgia,serif" font-size="32" letter-spacing="3" fill="#eae0d5">${etiqueta}</text>
<path d="M360,288 h80" stroke="#c9a978" stroke-width="1"/></svg>\n`);
}

// ---------- Identidad ----------
json('identidad', {
  nombre: 'VÉSPERA Atelier',
  lema: 'La belleza de lo extraordinario',
  historia: 'Fundada en 1998 en Morelia por la diseñadora ficticia Isabel Rivas, VÉSPERA Atelier nació como un taller privado de confección sobre pedido, entre jardines y telas a la luz de la tarde. Hoy reúne tres divisiones —gala, novia y XV años— y un atelier donde cada prenda se piensa junto a quien la vestirá.',
  filosofia: 'Creemos que una prenda memorable combina oficio artesanal, materiales honestos y una historia propia. Diseñamos pocas piezas, las confeccionamos con tiempo y las ajustamos hasta que se sientan como una segunda piel.',
  directorCreativo: 'Isabel Rivas Montenegro',
  imagenPrincipal: 'recursos/imagenes/maison.svg',
});
svgGenerico('recursos/imagenes/maison.svg', 'VÉSPERA Atelier');

// ---------- Colecciones ----------
const colecciones = [
  ['COL-001', 'Noche de Obsidiana', 'Gala', 'Otoño-Invierno', 2025, 'La elegancia de la noche en tonos profundos.', 'Vestidos y trajes de noche en satén, seda y organza, con siluetas que se mueven bajo la luz de los candiles.'],
  ['COL-002', 'Alfombra de Estrellas', 'Gala', 'Primavera-Verano', 2026, 'El brillo de una noche de estreno.', 'Prendas pensadas para alfombras rojas y recepciones: color, brillo y estructura limpia.'],
  ['COL-003', 'Seda y Encaje', 'Novia', 'Otoño-Invierno', 2025, 'Encajes y sedas de inspiración clásica.', 'Vestidos nupciales de líneas serenas para ceremonia religiosa y civil.'],
  ['COL-004', 'Jardín de Marfil', 'Novia', 'Primavera-Verano', 2026, 'Un jardín blanco al amanecer.', 'Organza, tul bordado y colas largas para ceremonias y recepciones al aire libre.'],
  ['COL-005', 'Reino de Cristal', 'XV', 'Otoño-Invierno', 2025, 'Cuentos de realeza y cielo nocturno.', 'Vestidos de XV años con volumen, cristales y complementos de corte real.'],
  ['COL-006', 'Herencia en Flor', 'XV', 'Primavera-Verano', 2026, 'Flores, tradición y color.', 'Vestidos de XV años con aplicaciones florales y referencias a la artesanía mexicana.'],
].map(([id, nombre, division, temporada, anio, inspiracion, descripcion]) => {
  svgGenerico(`recursos/imagenes/colecciones/${id}.svg`, nombre);
  return { id, nombre, division, temporada, anio, inspiracion, descripcion, imagen: `recursos/imagenes/colecciones/${id}.svg`, activo: true };
});
json('colecciones', colecciones);

// ---------- Prendas ----------
// [id, nombre, categoría, colección, material, color, silueta, precio, disponibilidad, inspiración, ...extras]
const gala = [
  ['HC-001', 'Obsidiana', 'Noche', 'COL-001', 'Satén', 'negro', 'Sirena', 24500, 'Sobre pedido', 'Reflejos de vidrio volcánico bajo luz de candil.'],
  ['HC-002', 'Borgoña Imperial', 'Gala', 'COL-001', 'Seda', 'borgoña', 'Línea A', 28900, 'Sobre pedido', 'Los terciopelos de los salones de ópera.'],
  ['HC-003', 'Esmeralda Nocturna', 'Noche', 'COL-001', 'Organza', 'esmeralda', 'Princesa', 31200, 'Sobre pedido', 'Un invernadero iluminado de noche.'],
  ['HC-004', 'Smoking Dorado', 'Traje', 'COL-001', 'Satén', 'negro', 'Recta', 21500, 'Disponible', 'Sastrería masculina reinterpretada.'],
  ['HC-005', 'Azul Real', 'Alfombra roja', 'COL-002', 'Seda', 'azul royal', 'Sirena', 38500, 'Sobre pedido', 'El destello de las cámaras en un estreno.'],
  ['HC-006', 'Estelar', 'Gala', 'COL-002', 'Tul bordado', 'champagne', 'Línea A', 34900, 'Sobre pedido', 'Constelaciones bordadas a mano sobre tul.'],
  ['HC-007', 'Aurora', 'Cóctel', 'COL-002', 'Satén', 'rosa', 'Línea A', 16800, 'Disponible', 'La primera luz sobre un salón de baile.'],
  ['HC-008', 'Marfil Entallado', 'Traje', 'COL-002', 'Seda', 'marfil', 'Entallada', 23900, 'Disponible', 'Líneas limpias de un atelier minimalista.'],
];
const novia = [
  ['BR-001', 'Aurelia', 'Ceremonia', 'COL-003', 'Encaje', 'marfil', 'Princesa', 62000, 'Sobre pedido', 'Capillas barrocas y encaje de bolillos.', 'Catedral', 'Corazón', ['Velo', 'Capa', 'Bordado']],
  ['BR-002', 'Celeste', 'Ceremonia', 'COL-003', 'Organza', 'marfil', 'Línea A', 54000, 'Sobre pedido', 'Un cielo despejado en una boda al amanecer.', 'Capilla', 'V', ['Velo', 'Cristales']],
  ['BR-003', 'Isabella', 'Ceremonia', 'COL-004', 'Tul bordado', 'champagne', 'Sirena', 68500, 'Sobre pedido', 'Joyería antigua convertida en bordado.', 'Capilla', 'Corazón', ['Velo', 'Capa', 'Cristales']],
  ['BR-004', 'Lorena', 'Civil', 'COL-003', 'Satén', 'marfil', 'Línea A', 38500, 'Disponible', 'Una ceremonia sencilla en un juzgado antiguo.', 'Sin cola', 'Redondo', ['Velo']],
  ['BR-005', 'Mariana', 'Civil', 'COL-003', 'Seda', 'champagne', 'Sirena', 41200, 'Sobre pedido', 'La serenidad de una tarde de otoño.', 'Sin cola', 'V', ['Capa', 'Bordado']],
  ['BR-006', 'Valentina', 'Recepción', 'COL-004', 'Satén', 'rosa', 'Línea A', 36800, 'Disponible', 'Brindis y vals bajo luces cálidas.', 'Barrida', 'Redondo', ['Capa', 'Cristales']],
  ['BR-007', 'Gabriela', 'Recepción', 'COL-004', 'Encaje', 'marfil', 'Sirena', 47500, 'Sobre pedido', 'Encaje que sigue el ritmo del baile.', 'Barrida', 'Corazón', ['Capa', 'Bordado']],
  ['BR-008', 'Renata', 'Ceremonia', 'COL-004', 'Organza', 'marfil', 'Princesa', 59800, 'Sobre pedido', 'Volumen de nube y precisión de relojero.', 'Catedral', 'V', ['Velo', 'Capa', 'Cristales']],
];
const xv = [
  ['XV-001', 'Corona de Rosa', 'Royal Princess', 'COL-005', 'Tul bordado', 'rosa', 'Princesa', 46800, 'Sobre pedido', 'Cortes europeos del siglo XVIII.', ['Tiara', 'Capa', 'Cristales', 'Sobrefalda'], true],
  ['XV-002', 'Reina de Marfil', 'Royal Princess', 'COL-005', 'Satén', 'marfil', 'Princesa', 44200, 'Sobre pedido', 'Salones de baile y escaleras de mármol.', ['Tiara', 'Sobrefalda', 'Cristales'], false],
  ['XV-003', 'Vía Láctea', 'Celestial Dreams', 'COL-005', 'Tul bordado', 'azul royal', 'Línea A', 41500, 'Sobre pedido', 'Un cielo nocturno con cristales como estrellas.', ['Capa', 'Cristales', 'Tiara'], false],
  ['XV-004', 'Luna Nueva', 'Celestial Dreams', 'COL-005', 'Organza', 'champagne', 'Princesa', 39800, 'Disponible', 'La luz tenue de una noche despejada.', ['Capa', 'Sobrefalda'], true],
  ['XV-005', 'Línea Moderna', 'Modern Elegance', 'COL-005', 'Seda', 'negro', 'Sirena', 36500, 'Sobre pedido', 'Arquitectura contemporánea y líneas rectas.', ['Capa', 'Bordado'], false],
  ['XV-006', 'Perla Urbana', 'Modern Elegance', 'COL-005', 'Satén', 'champagne', 'Línea A', 33900, 'Disponible', 'El brillo discreto de una perla.', ['Capa', 'Sobrefalda'], false],
  ['XV-007', 'Jardín Secreto', 'Enchanted Garden', 'COL-006', 'Organza', 'esmeralda', 'Línea A', 42800, 'Sobre pedido', 'Un jardín escondido al caer la tarde.', ['Capa', 'Bordado', 'Sobrefalda'], false],
  ['XV-008', 'Flor de Cerezo', 'Enchanted Garden', 'COL-006', 'Tul bordado', 'rosa', 'Princesa', 45600, 'Sobre pedido', 'Pétalos aplicados uno a uno.', ['Sobrefalda', 'Cristales', 'Tiara'], true],
  ['XV-009', 'Tehuana Imperial', 'Herencia Mexicana', 'COL-006', 'Encaje', 'borgoña', 'Línea A', 40200, 'Sobre pedido', 'Bordados tradicionales reinterpretados.', ['Capa', 'Bordado'], true],
  ['XV-010', 'Alebrije', 'Herencia Mexicana', 'COL-006', 'Organza', 'esmeralda', 'Princesa', 43700, 'Sobre pedido', 'Los colores del arte popular.', ['Sobrefalda', 'Bordado'], false],
  ['XV-011', 'Suspiro Romántico', 'Romantic Dreams', 'COL-006', 'Encaje', 'rosa', 'Sirena', 38900, 'Disponible', 'Una carta de amor escrita en encaje.', ['Capa', 'Cristales'], false],
  ['XV-012', 'Bruma de Peonía', 'Romantic Dreams', 'COL-006', 'Tul bordado', 'champagne', 'Línea A', 41200, 'Sobre pedido', 'Peonías vistas a través de la niebla.', ['Capa', 'Sobrefalda', 'Tiara'], true],
];
const describir = (nombre, categoria, material, color, silueta, extra) =>
  `${nombre}: ${categoria.toLowerCase()} en ${material.toLowerCase()} de color ${color}, de silueta ${silueta.toLowerCase()}. ${extra} Confección sobre medidas con acabados a mano.`;
const comunes = (division, [id, nombre, categoria, coleccionId, material, color, silueta, precioBase, disponibilidad, inspiracion], extra) => {
  const imagenes = [1, 2].map((n) => `recursos/imagenes/prendas/${id}-${n}.svg`);
  imagenes.forEach((ruta, i) => svgPrenda(ruta, color, silueta, `${id} · ${nombre}`, i + 1));
  return { id, nombre: division === 'XV' ? `${nombre}` : nombre, division, categoria, coleccionId,
    descripcion: describir(nombre, categoria, material, color, silueta, extra), inspiracion, material, color, silueta,
    precioBase, imagenes, disponibilidad, activo: true };
};
const prendas = [
  ...gala.map((f) => comunes('Gala', f, 'Pensado para ocasiones especiales.')),
  ...novia.map((f) => ({ ...comunes('Novia', f, 'Diseñado para una ceremonia inolvidable.'), tipoCola: f[10], escote: f[11], complementos: f[12] })),
  ...xv.map((f) => ({ ...comunes('XV', f, 'Creado para la fiesta de quince años.'), tematica: f[2], complementos: f[10], mangasDesmontables: f[11] })),
];
// En XV la «categoría» común es el tipo de prenda; la temática va aparte.
prendas.filter((p) => p.division === 'XV').forEach((p) => { p.categoria = 'Vestido de XV años'; });
json('prendas', prendas);

// ---------- Clientes, cotización, citas, encargo ----------
json('clientes', [
  { id: 'CLI-001', nombre: 'Valeria Montes Ruiz', correo: 'valeria.montes@ejemplo.com', telefono: '4430000001' },
  { id: 'CLI-002', nombre: 'Andrés Beltrán Ochoa', correo: 'andres.beltran@ejemplo.com', telefono: '' },
  { id: 'CLI-003', nombre: 'Camila Duarte Lozano', correo: 'camila.duarte@ejemplo.com', telefono: '4430000003' },
]);
json('cotizaciones', [{
  id: 'COT-001',
  configuracion: { id: 'CFG-001', prendaId: null, tipo: 'XV', silueta: 'Princesa', tejido: 'Tul bordado', color: 'rosa',
    escote: 'Corazón', mangas: 'Sin mangas', detalles: ['Cristales', 'Tiara'], confeccion: 'A medida',
    medidas: { busto: 88, cintura: 68, cadera: 94, estatura: 165 } },
  desglose: [
    { concepto: 'Base XV', importe: 18000 }, { concepto: 'Tejido: Tul bordado', importe: 4500 },
    { concepto: 'Cristales', importe: 4500 }, { concepto: 'Tiara', importe: 1800 }, { concepto: 'Confección a medida', importe: 5000 },
  ],
  totalMXN: 33800, fecha: '2026-11-03', clienteId: 'CLI-001', conversion: null,
}]);
json('citas', [
  { id: 'CIT-001', clienteId: 'CLI-001', servicio: 'Consulta de diseño', fecha: '2026-11-10', hora: '12:00', division: 'XV',
    prendaId: null, cotizacionId: 'COT-001', observaciones: 'Primera asesoría (datos ficticios).', estado: 'Realizada', fechaRegistro: '2026-11-03T16:20:00.000Z' },
  { id: 'CIT-002', clienteId: 'CLI-002', servicio: 'Asesoría', fecha: '2027-01-12', hora: '10:00', division: 'Gala',
    prendaId: 'HC-005', cotizacionId: null, observaciones: '', estado: 'Pendiente', fechaRegistro: '2026-12-01T15:00:00.000Z' },
  { id: 'CIT-003', clienteId: 'CLI-003', servicio: 'Prueba', fecha: '2027-01-14', hora: '11:00', division: 'Novia',
    prendaId: 'BR-002', cotizacionId: null, observaciones: 'Prueba privada.', estado: 'Confirmada', fechaRegistro: '2026-12-02T18:30:00.000Z' },
]);
json('encargos', [{
  id: 'ENC-001', clienteId: 'CLI-001', cotizacionId: 'COT-001', fechaEstimada: '2027-02-20', etapasCompletadas: 2,
  historial: [{ etapa: 'Consulta', fecha: '2026-11-10' }, { etapa: 'Aprobación', fecha: '2026-11-17' }],
}]);

// ---------- Contenido editorial ----------
const tecnicasDef = [
  ['TEC-001', 'Bordado a mano', 'Ornamentación', 'Motivos metálicos y de cuentas que se bordan pieza por pieza sobre tul o seda.', ['Diseño del motivo', 'Trazo sobre el tejido', 'Bordado con hilo y cuentas', 'Fijación y limpieza'], ['HC-006', 'XV-003']],
  ['TEC-002', 'Patronaje', 'Estructura', 'El patrón es el plano de la prenda: define caída, comodidad y proporciones.', ['Toma de medidas', 'Trazo del patrón', 'Prueba en tela de ensayo', 'Ajuste final'], ['HC-004', 'HC-008']],
  ['TEC-003', 'Drapeado', 'Estructura', 'Modelar la tela directamente sobre el maniquí para obtener pliegues fluidos.', ['Elección de la tela', 'Montaje sobre maniquí', 'Fijación de pliegues', 'Costura invisible'], ['HC-002', 'HC-003']],
  ['TEC-004', 'Encaje', 'Materiales', 'Selección y colocación de encaje para respetar el dibujo en cada costura.', ['Selección del encaje', 'Corte siguiendo el motivo', 'Unión de piezas', 'Aplicación sobre forro'], ['BR-001', 'BR-007']],
  ['TEC-005', 'Aplicaciones', 'Ornamentación', 'Flores, hojas y detalles que se cosen a mano sobre la falda o el corpiño.', ['Diseño de la composición', 'Preparación de piezas', 'Cosido a mano', 'Revisión de volumen'], ['XV-001', 'XV-008']],
  ['TEC-006', 'Confección a medida', 'Confección', 'Cada prenda se corta y se ajusta sobre las medidas de quien la usará.', ['Entrevista y medidas', 'Primera prueba', 'Ajustes', 'Prueba final'], ['BR-005', 'XV-005']],
].map(([id, titulo, categoria, descripcion, etapas, disenoIds]) => {
  svgGenerico(`recursos/imagenes/tecnicas/${id}.svg`, titulo);
  return { id, titulo, categoria, descripcion, imagen: `recursos/imagenes/tecnicas/${id}.svg`, etapas, disenoIds };
});
json('tecnicas', tecnicasDef);

const eventosDef = [
  ['EVT-001', 'Desfile Noche de Obsidiana', '2025-10-18', 'Casa Maison, Morelia', 'COL-001', 'Presentación de la colección de gala de otoño en el salón principal.', ['HC-001', 'HC-002', 'HC-003', 'HC-004']],
  ['EVT-002', 'Alfombra de Estrellas', '2026-03-14', 'Teatro Ficticio, Morelia', 'COL-002', 'Una noche de estreno con la colección de primavera.', ['HC-005', 'HC-006', 'HC-007', 'HC-008']],
  ['EVT-003', 'Jardín de Marfil: pasarela nupcial', '2027-03-20', 'Jardín Botánico Ficticio', 'COL-004', 'Desfile al aire libre de la nueva colección nupcial.', ['BR-003', 'BR-006', 'BR-007', 'BR-008']],
  ['EVT-004', 'Herencia en Flor', '2027-06-05', 'Casa Maison, Morelia', 'COL-006', 'Presentación de la colección de XV años de primavera.', ['XV-007', 'XV-008', 'XV-009', 'XV-010', 'XV-011', 'XV-012']],
].map(([id, titulo, fecha, lugar, coleccionId, descripcion, disenoIds]) => {
  const imagenes = [1, 2, 3].map((n) => `recursos/imagenes/eventos/${id}-${n}.svg`);
  imagenes.forEach((r, i) => svgGenerico(r, `${titulo} (${i + 1}/3)`));
  return { id, titulo, fecha, lugar, coleccionId, descripcion, imagenes, disenoIds };
});
json('eventos', eventosDef);

const articulosDef = [
  ['ART-001', 'Tendencias de gala: el regreso del color profundo', 'Redacción VÉSPERA Atelier', '2026-09-12', 'Tendencias', 'Borgoña, esmeralda y azul royal ganan terreno frente al negro de siempre.', 'Las pasarelas de la temporada apuestan por colores intensos que se leen bien con luz artificial. En nuestro atelier lo vemos en los pedidos: cada vez más clientas piden tonos joya en satén y seda.\n\nLa clave es el contraste: una tela con brillo, una silueta limpia y un solo detalle bordado.'],
  ['ART-002', 'Breve historia del vestido de novia blanco', 'Lucía Ferrer', '2026-08-02', 'Historia', 'Del color de la ocasión a símbolo nupcial: cómo cambió una costumbre.', 'Durante siglos las novias se casaron con su mejor vestido, del color que fuera. El blanco se popularizó en el siglo XIX y, con él, la idea de un vestido pensado para un solo día.\n\nHoy el marfil y el champagne conviven con el blanco, y cada vez más novias eligen piezas que podrán reutilizar.'],
  ['ART-003', 'El oficio detrás del patronaje', 'Isabel Rivas', '2026-07-15', 'Diseñadores', 'Por qué un buen patrón importa más que el adorno.', 'Un vestido puede llevar cristales y bordados, pero si el patrón no está bien trazado no se verá bien. El patronaje es el trabajo que nadie ve y que define la caída de la prenda.\n\nEn VÉSPERA Atelier cada patrón se prueba en tela de ensayo antes de cortar la tela final.'],
  ['ART-004', 'Boceto digital y prueba virtual', 'Redacción VÉSPERA Atelier', '2026-06-20', 'Tecnología', 'Cómo la tecnología ayuda a decidir antes de cortar la tela.', 'Los bocetos digitales permiten comparar siluetas y colores en minutos. No sustituyen la prueba presencial, pero reducen las dudas y acortan las primeras reuniones.\n\nNuestro configurador usa la misma lógica: cada cambio actualiza el boceto y la cotización.'],
  ['ART-005', 'Moda lenta: menos piezas, más tiempo', 'Lucía Ferrer', '2026-05-08', 'Sostenibilidad', 'Confeccionar sobre pedido evita el excedente y alarga la vida de la prenda.', 'Producir solo lo que se encarga reduce el desperdicio de tela y de tiempo. También cambia la relación con la ropa: una prenda hecha a medida se cuida y se usa más veces.\n\nAdemás, los retazos de cada confección se reutilizan en aplicaciones y complementos.'],
  ['ART-006', 'Bordados mexicanos en la alta costura', 'Isabel Rivas', '2026-04-11', 'Moda mexicana', 'Flores, colores y puntadas tradicionales en prendas de gala y de XV años.', 'La artesanía mexicana ofrece un vocabulario de formas y colores que se adapta bien a la alta costura. Flores, aves y grecas pueden bordarse sobre seda, encaje o tul.\n\nLa colección Herencia en Flor reinterpreta estas referencias con una paleta contemporánea. Las piezas son originales; no copian diseños de comunidades artesanas.'],
].map(([id, titulo, autor, fecha, categoria, resumen, cuerpo]) => {
  svgGenerico(`recursos/imagenes/articulos/${id}.svg`, titulo.length > 38 ? `${titulo.slice(0, 36)}…` : titulo);
  return { id, titulo, autor, fecha, categoria, resumen, cuerpo, imagen: `recursos/imagenes/articulos/${id}.svg`, fuente: '' };
});
json('articulos', articulosDef);

console.log(`Semillas generadas: ${prendas.length} prendas, ${colecciones.length} colecciones.`);
