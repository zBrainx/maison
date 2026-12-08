import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CasaDeModas } from '../js/modelo/CasaDeModas.js';
import {
  filtrarTecnicas, filtrarEventos, ordenarEventos, aniosDeEventos, filtrarArticulos, ordenarArticulos,
  disenosActivos, fuenteSegura, parrafos,
} from '../js/servicios/ConsultaEditorial.js';
import { formatearFecha } from '../js/utilidades/formato.js';
import { leerSemillas } from './ayudas.mjs';

const casa = () => CasaDeModas.desdeJSON(leerSemillas());
const cols = (c) => new Map(c.colecciones().map((x) => [x.id, x]));
const HOY = '2026-12-05';

test('P11 técnicas: búsqueda sin acentos por título, filtro por categoría y orden alfabético', () => {
  const t = casa().tecnicas();
  assert.deepEqual(filtrarTecnicas(t, { busqueda: 'BORDADO' }).map((x) => x.id), ['TEC-001']);
  assert.deepEqual(filtrarTecnicas(t, { busqueda: 'confeccion' }).map((x) => x.id), ['TEC-006']);
  assert.deepEqual(filtrarTecnicas(t, { categoria: 'Ornamentación' }).map((x) => x.titulo), ['Aplicaciones', 'Bordado a mano']);
  assert.equal(filtrarTecnicas(t, { categoria: 'Ornamentación', busqueda: 'patronaje' }).length, 0);   // AND
  assert.equal(filtrarTecnicas(t, {}).length, 6);
});

test('P11 eventos: estado Próximo/Realizado calculado con la fecha local (límite = el mismo día)', () => {
  const c = casa();
  const ev = c.eventos();
  const f = (filtros, hoy = HOY) => filtrarEventos(ev, filtros, { hoy, colecciones: cols(c) }).map((e) => e.id);
  assert.deepEqual(f({ estado: 'Próximo' }), ['EVT-003', 'EVT-004']);
  assert.deepEqual(f({ estado: 'Realizado' }), ['EVT-001', 'EVT-002']);
  assert.deepEqual(f({ estado: 'Próximo' }, '2027-03-20'), ['EVT-003', 'EVT-004']);     // el mismo día aún es «Próximo»
  assert.deepEqual(f({ estado: 'Próximo' }, '2027-03-21'), ['EVT-004']);
  assert.deepEqual(f({ estado: 'Realizado' }, '2028-01-01'), ['EVT-001', 'EVT-002', 'EVT-003', 'EVT-004']);
});

test('eventos: filtros por año y división (la de su colección), combinados con AND', () => {
  const c = casa();
  const ev = c.eventos();
  const f = (filtros) => filtrarEventos(ev, filtros, { hoy: HOY, colecciones: cols(c) }).map((e) => e.id);
  assert.deepEqual(f({ anio: '2026' }), ['EVT-002']);
  assert.deepEqual(f({ anio: '2027' }), ['EVT-003', 'EVT-004']);
  assert.deepEqual(f({ division: 'Novia' }), ['EVT-003']);
  assert.deepEqual(f({ division: 'Gala' }), ['EVT-001', 'EVT-002']);
  assert.deepEqual(f({ division: 'XV', anio: '2027', estado: 'Próximo' }), ['EVT-004']);
  assert.deepEqual(f({ division: 'XV', anio: '2026' }), []);
  assert.equal(f({}).length, 4);
});

test('eventos: orden por fecha ascendente y descendente; años distintos', () => {
  const ev = casa().eventos();
  assert.deepEqual(ordenarEventos(ev, 'fecha-asc').map((e) => e.fecha), ['2025-10-18', '2026-03-14', '2027-03-20', '2027-06-05']);
  assert.deepEqual(ordenarEventos(ev, 'fecha-desc').map((e) => e.fecha), ['2027-06-05', '2027-03-20', '2026-03-14', '2025-10-18']);
  assert.deepEqual(aniosDeEventos(ev), [2027, 2026, 2025]);
  assert.equal(ev[0].id, 'EVT-001');                                                    // no muta la lista original
});

test('un evento cambia de estado al cambiar su fecha en Backstage', () => {
  const c = casa();
  c.actualizarEvento('EVT-003', { fecha: '2026-01-01' });
  const e = c.eventos().find((x) => x.id === 'EVT-003');
  assert.equal(e.estadoEn(HOY), 'Realizado');
});

test('P11 artículos: buscar por título o resumen, filtrar por categoría y ordenar por fecha', () => {
  const a = casa().articulos();
  assert.deepEqual(filtrarArticulos(a, { busqueda: 'patronaje' }).map((x) => x.id), ['ART-003']);
  assert.deepEqual(filtrarArticulos(a, { busqueda: 'DIGITAL' }).map((x) => x.id), ['ART-004']);          // en el resumen/título
  assert.deepEqual(filtrarArticulos(a, { categoria: 'Historia' }).map((x) => x.id), ['ART-002']);
  assert.equal(filtrarArticulos(a, { categoria: 'Historia', busqueda: 'bordados' }).length, 0);
  const fechas = ordenarArticulos(a).map((x) => x.fecha);
  assert.deepEqual(fechas, [...fechas].sort().reverse());
  assert.equal(ordenarArticulos(a)[0].id, 'ART-001');
  assert.equal(ordenarArticulos(a, 'fecha-asc')[0].id, 'ART-006');
});

test('modificar un artículo en Backstage se refleja en el listado', () => {
  const c = casa();
  c.actualizarArticulo('ART-003', { titulo: 'Patronaje: el plano invisible' });
  assert.equal(c.articulos().find((x) => x.id === 'ART-003').titulo, 'Patronaje: el plano invisible');
  assert.deepEqual(filtrarArticulos(c.articulos(), { busqueda: 'plano invisible' }).map((x) => x.id), ['ART-003']);
});

test('P11 diseños relacionados: se omiten los desactivados y los inexistentes (sin enlaces inválidos)', () => {
  const c = casa();
  const [tec] = c.tecnicas();
  assert.deepEqual(disenosActivos(c, tec.disenoIds).map((p) => p.id), ['HC-006', 'XV-003']);
  c.desactivarPrenda('HC-006');
  assert.deepEqual(disenosActivos(c, tec.disenoIds).map((p) => p.id), ['XV-003']);
  c.desactivarPrenda('XV-003');
  assert.deepEqual(disenosActivos(c, tec.disenoIds), []);
  assert.deepEqual(disenosActivos(c, ['ZZ-999']), []);
});

test('un evento conserva el orden de pasarela de sus diseños activos', () => {
  const c = casa();
  const ev = c.eventos().find((e) => e.id === 'EVT-003');
  assert.deepEqual(disenosActivos(c, ev.disenoIds).map((p) => p.id), ['BR-003', 'BR-006', 'BR-007', 'BR-008']);
  c.desactivarPrenda('BR-006');
  assert.deepEqual(disenosActivos(c, ev.disenoIds).map((p) => p.id), ['BR-003', 'BR-007', 'BR-008']);
});

test('seguridad: solo se aceptan fuentes http(s)', () => {
  assert.equal(fuenteSegura('https://ejemplo.com/nota').hostname, 'ejemplo.com');
  assert.ok(fuenteSegura('http://ejemplo.com'));
  for (const malo of ['javascript:alert(1)', 'data:text/html,<b>x</b>', 'ftp://x.com', 'no es url', '', 'vbscript:x']) assert.equal(fuenteSegura(malo), null, malo);
});

test('el cuerpo de un artículo se divide en párrafos y no se interpreta como HTML', () => {
  assert.deepEqual(parrafos('Uno.\n\nDos.\n\n\n\nTres.  '), ['Uno.', 'Dos.', 'Tres.']);
  assert.deepEqual(parrafos('<script>alert(1)</script>\n\n<b>x</b>'), ['<script>alert(1)</script>', '<b>x</b>']);
  assert.deepEqual(parrafos(''), []);
});

test('formatearFecha usa hora local: no desfasa el día', () => {
  assert.equal(formatearFecha('2027-03-20'), '20 de marzo de 2027');
  assert.equal(formatearFecha('2026-01-01'), '1 de enero de 2026');
  assert.equal(formatearFecha('2026-12-31'), '31 de diciembre de 2026');
});
