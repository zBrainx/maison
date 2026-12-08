import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CasaDeModas } from '../js/modelo/CasaDeModas.js';
import { filtrarPrendas, ordenarPrendas, filtrarColecciones, ordenarColecciones, opcionesDistintas, disenosDestacados, normalizar } from '../js/servicios/ConsultaCatalogo.js';
import { leerSemillas } from './ayudas.mjs';

const casa = () => CasaDeModas.desdeJSON(leerSemillas());
const gala = () => casa().prendas({ division: 'Gala', soloActivas: true });

test('normalizar ignora acentos y mayúsculas', () => {
  assert.equal(normalizar('  Línea A '), 'linea a');
  assert.equal(normalizar('SEDA'), 'seda');
});

test('P06 búsqueda por nombre o código, sin acentos', () => {
  const g = gala();
  assert.deepEqual(filtrarPrendas(g, { busqueda: 'hc-005' }).resultados.map((p) => p.id), ['HC-005']);
  assert.deepEqual(filtrarPrendas(g, { busqueda: 'borgona' }).resultados.map((p) => p.id), ['HC-002']);
  assert.equal(filtrarPrendas(g, { busqueda: '   ' }).resultados.length, 8);
});

test('filtros combinados con lógica AND y filtro incompatible → vacío → recuperable', () => {
  const g = gala();
  assert.equal(filtrarPrendas(g, { categoria: 'Traje' }).resultados.length, 2);
  assert.deepEqual(filtrarPrendas(g, { categoria: 'Traje', color: 'marfil' }).resultados.map((p) => p.id), ['HC-008']);
  assert.equal(filtrarPrendas(g, { categoria: 'Traje', color: 'rosa' }).resultados.length, 0);   // incompatible
  assert.equal(filtrarPrendas(g, { categoria: '', color: '' }).resultados.length, 8);            // recuperado
});

test('rango de precio: límites inclusivos y entradas inválidas reportadas sin aplicarse', () => {
  const g = gala();
  assert.deepEqual(filtrarPrendas(g, { precioMin: 24500, precioMax: 24500 }).resultados.map((p) => p.id), ['HC-001']);
  const invertido = filtrarPrendas(g, { precioMin: '30000', precioMax: '20000' });
  assert.equal(invertido.resultados.length, 8);
  assert.ok(invertido.errores.precioMax);
  const negativo = filtrarPrendas(g, { precioMin: '-5' });
  assert.ok(negativo.errores.precioMin);
  assert.equal(negativo.resultados.length, 8);
  assert.ok(filtrarPrendas(g, { precioMax: 'abc' }).errores.precioMax);
});

test('orden por nombre y por precio, ascendente y descendente', () => {
  const g = gala();
  const precios = (o) => ordenarPrendas(g, o).map((p) => p.precioBase);
  assert.deepEqual(precios('precio-asc'), [...precios('precio-asc')].sort((a, b) => a - b));
  assert.deepEqual(precios('precio-desc'), [...precios('precio-asc')].reverse());
  const n = ordenarPrendas(g, 'nombre-asc').map((p) => p.nombre);
  assert.deepEqual(n, [...n].sort((a, b) => a.localeCompare(b, 'es')));
  assert.deepEqual(ordenarPrendas(g, 'nombre-desc').map((p) => p.nombre), [...n].reverse());
  assert.equal(g[0].id, 'HC-001');   // no muta la lista original
});

test('XV: filtro por temática y silueta', () => {
  const xv = casa().prendas({ division: 'XV', soloActivas: true });
  const celestial = filtrarPrendas(xv, { tematica: 'Celestial Dreams' }).resultados;
  assert.deepEqual(celestial.map((p) => p.id).sort(), ['XV-003', 'XV-004']);
  assert.deepEqual(filtrarPrendas(xv, { tematica: 'Celestial Dreams', silueta: 'Princesa' }).resultados.map((p) => p.id), ['XV-004']);
});

test('Novia: filtros de silueta, tejido, color y categoría', () => {
  const n = casa().prendas({ division: 'Novia', soloActivas: true });
  assert.deepEqual(filtrarPrendas(n, { silueta: 'Sirena' }).resultados.map((p) => p.id).sort(), ['BR-003', 'BR-005', 'BR-007']);
  assert.equal(filtrarPrendas(n, { categoria: 'Civil' }).resultados.length, 2);
  assert.equal(filtrarPrendas(n, { material: 'Encaje', color: 'marfil' }).resultados.length, 2);
});

test('las prendas inactivas no aparecen en el catálogo público', () => {
  const c = casa();
  c.desactivarPrenda('HC-001');
  assert.equal(c.prendas({ division: 'Gala', soloActivas: true }).length, 7);
});

test('P02 colecciones: filtrar por división y año, ordenar y opciones distintas', () => {
  const cols = casa().colecciones({ soloActivas: true });
  assert.deepEqual(filtrarColecciones(cols, { division: 'XV', anio: '2026' }).map((c) => c.id), ['COL-006']);
  assert.equal(filtrarColecciones(cols, { division: 'XV', anio: '2030' }).length, 0);
  assert.equal(filtrarColecciones(cols, { busqueda: 'jardin' })[0].id, 'COL-004');
  assert.equal(filtrarColecciones(cols, {}).length, 6);
  assert.deepEqual(ordenarColecciones(cols, 'anio-desc').map((c) => c.anio), [2026, 2026, 2026, 2025, 2025, 2025]);
  assert.deepEqual(opcionesDistintas(cols, 'anio', { descendente: true }), [2026, 2025]);
});

test('destacados: uno por división, el de mayor precio, solo activos', () => {
  const c = casa();
  const d = disenosDestacados(c.prendas({ soloActivas: true }));
  assert.deepEqual(d.map((p) => p.id), ['HC-005', 'BR-003', 'XV-001']);
  c.desactivarPrenda('HC-005');
  assert.equal(disenosDestacados(c.prendas({ soloActivas: true }))[0].id, 'HC-006');
});

test('etiquetaCategoria es polimórfica: temática en XV, categoría en el resto', () => {
  const c = casa();
  assert.equal(c.obtenerPrenda('XV-003').etiquetaCategoria(), 'Celestial Dreams');
  assert.equal(c.obtenerPrenda('HC-001').etiquetaCategoria(), 'Noche');
});

test('una colección con prendas activas cuenta correctamente', () => {
  const c = casa();
  assert.equal(c.prendasActivasDe('COL-005'), 6);
  c.desactivarPrenda('XV-001');
  assert.equal(c.prendasActivasDe('COL-005'), 5);
});
