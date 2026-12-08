import { COLORES } from '../modelo/catalogo.js';

const NS = 'http://www.w3.org/2000/svg';
let contador = 0;

/** Crea un elemento SVG (sin innerHTML). */
function s(etiqueta, atributos = {}, ...hijos) {
  const nodo = document.createElementNS(NS, etiqueta);
  for (const [k, v] of Object.entries(atributos)) nodo.setAttribute(k, String(v));
  nodo.append(...hijos);
  return nodo;
}

// Siluetas sobre un lienzo de 300 × 480. El eje central es x = 150; hombros en y = 110; cintura en y = 200.
const VESTIDO = {
  Princesa: 'M120,110 L180,110 L171,200 L270,450 L30,450 L129,200 Z',
  'Línea A': 'M122,110 L178,110 L172,200 L235,450 L65,450 L128,200 Z',
  Sirena: 'M124,110 L176,110 L172,200 L176,330 L215,450 L85,450 L124,330 L128,200 Z',
};
const CHAQUETA = {
  Recta: 'M116,110 L184,110 L184,330 L116,330 Z',
  Entallada: 'M118,110 L182,110 L174,200 L188,330 L112,330 L126,200 Z',
};
const PIERNAS = 'M122,330 L148,330 L146,450 L124,450 Z M152,330 L178,330 L176,450 L154,450 Z';
const ESCOTE = { 'Corazón': 'M130,110 Q140,132 150,120 Q160,132 170,110 Z', V: 'M128,110 L150,142 L172,110 Z', Redondo: 'M130,110 Q150,148 170,110 Z' };
const SOLAPA = { 'Solapa clásica': 'M134,110 L150,162 L166,110 Z', 'Solapa pico': 'M126,110 L150,188 L174,110 Z' };
const MANGA = {
  Corta: ['M112,108 L96,150 L116,158 L120,118 Z', 'M188,108 L204,150 L184,158 L180,118 Z'],
  Larga: ['M112,108 L84,250 L104,256 L122,126 Z', 'M188,108 L216,250 L196,256 L178,126 Z'],
};
const PIEL = '#e8c9a8';

const esOscuro = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) < 110;
};

/** Texto alternativo del boceto: describe lo que se ve, no solo «imagen». */
export function describirBoceto(b) {
  if (!b.tipo) return 'Boceto en blanco: elige un tipo de prenda para empezar.';
  const partes = [`Boceto de ${b.tipo}`];
  if (b.silueta) partes.push(`silueta ${b.silueta.toLowerCase()}`);
  partes.push(b.color ? `color ${b.color}` : 'sin color elegido');
  if (b.mangas) partes.push(b.mangas.toLowerCase());
  const extras = b.detalles.length ? `con ${b.detalles.map((d) => d.toLowerCase()).join(', ')}` : 'sin detalles adicionales';
  return `${partes.join(', ')}, ${extras}.`;
}

/**
 * Boceto vectorial que cambia con la silueta, el color, las mangas, el escote y los detalles.
 * Se vuelve a dibujar completo en cada cambio (es pequeño), sin estado interno.
 */
export function crearBoceto(b) {
  const id = `boceto${++contador}`;
  const esTraje = b.tipo === 'Traje';
  const sinElegir = !b.silueta;
  const silueta = b.silueta || (esTraje ? 'Recta' : 'Línea A');
  const trazoVestido = esTraje ? CHAQUETA[silueta] : VESTIDO[silueta];
  const color = COLORES[b.color] ?? '#d5ccb6';
  const acento = esOscuro(color) ? '#e2c98f' : '#7a6330';
  const linea = esOscuro(color) ? '#f8f5ed' : '#141414';
  const veladura = sinElegir || !b.color ? { 'fill-opacity': 0.45, 'stroke-dasharray': '5 4' } : { 'fill-opacity': 1 };
  const tiene = (d) => b.detalles.includes(d);

  const vestido = { d: trazoVestido, fill: color, stroke: linea, 'stroke-width': 1.5, ...veladura };
  const svg = s('svg', { viewBox: '0 0 300 480', role: 'img', 'aria-label': describirBoceto(b), class: 'boceto-svg' },
    s('title', {}, describirBoceto(b)),
    s('defs', {}, s('clipPath', { id: `${id}-corte` }, s('path', { d: trazoVestido }))),
    s('rect', { width: 300, height: 480, fill: '#f1ebdc' }),
    s('line', { x1: 20, y1: 452, x2: 280, y2: 452, stroke: '#b69a60', 'stroke-width': 1 }));

  if (tiene('Capa')) svg.append(s('path', { d: 'M118,108 L52,352 L248,352 L182,108 Z', fill: color, 'fill-opacity': 0.6, stroke: linea, 'stroke-width': 1.2 }));
  if (esTraje) svg.append(s('path', { d: PIERNAS, fill: color, stroke: linea, 'stroke-width': 1.5, ...veladura }));

  svg.append(
    s('circle', { cx: 150, cy: 70, r: 18, fill: PIEL }), s('rect', { x: 144, y: 86, width: 12, height: 26, fill: PIEL }),
    s('path', { d: 'M112,112 Q150,98 188,112 L184,126 L116,126 Z', fill: PIEL }),
    s('path', vestido));

  for (const d of MANGA[b.mangas] ?? []) svg.append(s('path', { d, fill: color, stroke: linea, 'stroke-width': 1.2, ...veladura }));
  if (tiene('Sobrefalda')) svg.append(s('path', { d: 'M150,200 L262,440 L88,452 Q120,330 150,200 Z', fill: color, 'fill-opacity': 0.5, stroke: linea, 'stroke-width': 1.2, 'stroke-dasharray': '6 3' }));

  const recorte = s('g', { 'clip-path': `url(#${id}-corte)` });
  if (tiene('Bordado')) {
    for (const d of ['M100,150 Q150,185 200,150', 'M90,265 Q150,305 210,265', 'M60,385 Q150,430 240,385']) {
      recorte.append(s('path', { d, fill: 'none', stroke: acento, 'stroke-width': 1.8, 'stroke-dasharray': '5 3' }));
    }
  }
  if (tiene('Cristales')) {
    for (let fila = 0; fila < 12; fila++) for (let col = 0; col < 10; col++) {
      recorte.append(s('circle', { cx: 50 + col * 22 + (fila % 2) * 11, cy: 128 + fila * 28, r: 2.2, fill: acento }));
    }
  }
  svg.append(recorte);

  if (esTraje) {
    if (SOLAPA[b.escote]) svg.append(s('path', { d: SOLAPA[b.escote], fill: '#f8f5ed', stroke: linea, 'stroke-width': 1 }));
  } else if (ESCOTE[b.escote]) {
    svg.append(s('path', { d: ESCOTE[b.escote], fill: PIEL, stroke: linea, 'stroke-width': 0.8 }));
  }
  if (tiene('Tiara')) svg.append(s('path', { d: 'M132,54 L137,40 L144,50 L150,36 L156,50 L163,40 L168,54 Z', fill: '#b69a60', stroke: '#7a6330', 'stroke-width': 1 }));
  if (tiene('Velo')) svg.append(s('path', { d: 'M150,56 Q92,150 76,392 L224,392 Q208,150 150,56 Z', fill: '#ffffff', 'fill-opacity': 0.38, stroke: '#7a7a7a', 'stroke-width': 1, 'stroke-dasharray': '4 3' }));
  return svg;
}
