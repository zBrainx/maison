import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CotizadorService, TARIFARIO } from '../js/servicios/CotizadorService.js';
import { CasaDeModas } from '../js/modelo/CasaDeModas.js';
import { ErrorIntegridad, ErrorValidacion } from '../js/modelo/validaciones.js';
import { leerSemillas } from './ayudas.mjs';

const cot = new CotizadorService();
const casa = () => CasaDeModas.desdeJSON(leerSemillas());
const medidas = { busto: '88', cintura: '68', cadera: '94', estatura: '165' };
const xv = (extra = {}) => ({ ...cot.borradorVacio(), tipo: 'XV', silueta: 'Princesa', tejido: 'Tul bordado', color: 'rosa', escote: 'Corazón', mangas: 'Sin mangas',
  detalles: ['Cristales', 'Tiara'], confeccion: 'A medida', medidas, ...extra });

test('P06 ejemplo oficial: XV + tul bordado + cristales + tiara + a medida = $33,800; sin tiara = $32,000', () => {
  const r = cot.calcular(xv());
  assert.equal(r.total, 33800);
  assert.deepEqual(r.desglose.map((l) => l.importe), [18000, 4500, 4500, 1800, 5000]);
  assert.equal(cot.calcular(xv({ detalles: ['Cristales'] })).total, 32000);
});

test('base desde cero por tipo y suplementos de tejido, detalle y confección', () => {
  const base = (tipo) => cot.calcular({ ...cot.borradorVacio(), tipo }).total;
  assert.deepEqual(['Gala', 'Novia', 'XV', 'Cóctel', 'Traje'].map(base), [18000, 35000, 18000, 12000, 16000]);
  assert.equal(cot.calcular({ ...cot.borradorVacio(), tipo: 'Novia', tejido: 'Encaje', detalles: ['Velo', 'Bordado'], confeccion: 'A medida' }).total, 35000 + 6500 + 2000 + 8500 + 5000);
  assert.deepEqual(Object.values(TARIFARIO.tejidos), [2500, 3500, 4500, 4500, 6500]);
});

test('los extras se cuentan una sola vez y sin tipo no hay total', () => {
  assert.equal(cot.calcular(xv({ detalles: ['Tiara', 'Tiara', 'Tiara'] })).total, cot.calcular(xv({ detalles: ['Tiara'] })).total);
  assert.deepEqual(cot.calcular(cot.borradorVacio()), { desglose: [], total: 0 });
});

test('reproducible: el mismo borrador siempre da el mismo desglose y el cálculo no muta el borrador', () => {
  const b = xv();
  const copia = structuredClone(b);
  assert.deepEqual(cot.calcular(b), cot.calcular(b));
  assert.deepEqual(b, copia);
});

test('compatibilidad: tiara y sobrefalda solo XV, velo solo Novia, capa y cristales solo vestidos, bordado en todos', () => {
  assert.deepEqual(cot.detallesPermitidos('XV'), ['Bordado', 'Cristales', 'Capa', 'Sobrefalda', 'Tiara']);
  assert.deepEqual(cot.detallesPermitidos('Novia'), ['Bordado', 'Cristales', 'Capa', 'Velo']);
  assert.deepEqual(cot.detallesPermitidos('Gala'), ['Bordado', 'Cristales', 'Capa']);
  assert.deepEqual(cot.detallesPermitidos('Cóctel'), ['Bordado', 'Cristales', 'Capa']);
  assert.deepEqual(cot.detallesPermitidos('Traje'), ['Bordado']);
  assert.deepEqual(cot.detallesPermitidos(''), []);
});

test('siluetas y escotes por tipo: el traje usa recta/entallada y solapas', () => {
  assert.deepEqual(cot.siluetasPara('XV'), ['Princesa', 'Línea A', 'Sirena']);
  assert.deepEqual(cot.siluetasPara('Traje'), ['Recta', 'Entallada']);
  assert.deepEqual(cot.escotesPara('Traje'), ['Solapa clásica', 'Solapa pico']);
  assert.deepEqual(cot.escotesPara('Novia'), ['Corazón', 'V', 'Redondo']);
});

test('P06 cambiar de tipo retira las opciones incompatibles y avisa', () => {
  const { borrador, avisos } = cot.normalizar({ ...xv(), tipo: 'Gala', detalles: ['Cristales', 'Tiara', 'Sobrefalda'] });
  assert.deepEqual(borrador.detalles, ['Cristales']);
  assert.match(avisos.join(' '), /Tiara, Sobrefalda/);
  const traje = cot.normalizar({ ...xv(), tipo: 'Traje' });
  assert.equal(traje.borrador.silueta, '');
  assert.equal(traje.borrador.escote, '');
  assert.deepEqual(traje.borrador.detalles, []);
  assert.equal(traje.avisos.length, 3);
  assert.deepEqual(cot.normalizar(xv()).avisos, []);                       // sin cambios: sin avisos
});

test('desde una prenda: base = precio de la prenda, su tejido va incluido y uno distinto cobra completo', () => {
  const c = casa();
  const p = c.obtenerPrenda('HC-005');                                      // Seda, azul royal, Sirena, $38,500
  const b = cot.borradorDesdePrenda(p);
  assert.deepEqual([b.tipo, b.silueta, b.tejido, b.color, b.prendaId], ['Gala', 'Sirena', 'Seda', 'azul royal', 'HC-005']);
  assert.deepEqual(cot.calcular(b, p).desglose.map((l) => l.importe), [38500, 0, 0]);
  assert.equal(cot.calcular({ ...b, detalles: ['Capa'], confeccion: 'A medida' }, p).total, 38500 + 2800 + 5000);
  assert.equal(cot.calcular({ ...b, tejido: 'Encaje' }, p).total, 38500 + 6500);   // tejido nuevo: suplemento completo
});

test('desde una prenda: se aplica además la restricción de complementos de la prenda', () => {
  const c = casa();
  const traje = c.obtenerPrenda('HC-004');
  assert.equal(cot.borradorDesdePrenda(traje).tipo, 'Traje');
  const xv004 = c.obtenerPrenda('XV-004');                                   // admite solo Capa y Sobrefalda
  assert.deepEqual(cot.detallesPermitidos('XV', xv004), ['Capa', 'Sobrefalda']);
  const { borrador, avisos } = cot.normalizar({ ...cot.borradorDesdePrenda(xv004), detalles: ['Capa', 'Tiara', 'Bordado'] }, xv004);
  assert.deepEqual(borrador.detalles, ['Capa']);
  assert.equal(avisos.length, 1);
  assert.equal(cot.borradorDesdePrenda(c.obtenerPrenda('BR-001')).escote, 'Corazón');
});

test('validación por paso: cada paso valida solo sus campos', () => {
  const v = (paso, b) => Object.keys(cot.validarPaso(paso, b));
  const vacio = cot.borradorVacio();
  assert.deepEqual(v('tipo', vacio), ['tipo']);
  assert.deepEqual(v('silueta', { ...vacio, tipo: 'XV' }), ['silueta']);
  assert.deepEqual(v('silueta', { ...vacio, tipo: 'Traje', silueta: 'Sirena' }), ['silueta']);
  assert.deepEqual(v('tejido', vacio), ['tejido']);
  assert.deepEqual(v('color', { ...vacio, color: 'verde lima' }), ['color']);
  assert.deepEqual(v('detalles', { ...vacio, tipo: 'XV' }).sort(), ['escote', 'mangas']);
  assert.deepEqual(v('detalles', xv()), []);
  assert.deepEqual(v('confeccion', vacio), []);                              // estándar: sin medidas
  assert.deepEqual(v('resumen', vacio), []);
});

test('medidas de la confección a medida: obligatorias, numéricas y dentro de rango', () => {
  const v = (m) => Object.keys(cot.validarPaso('confeccion', xv({ medidas: { ...medidas, ...m } })));
  assert.deepEqual(v({}), []);
  assert.deepEqual(v({ busto: '' }), ['busto']);
  assert.deepEqual(v({ busto: '29' }), ['busto']);
  assert.deepEqual(v({ busto: '30' }), []);                                  // límite inclusivo
  assert.deepEqual(v({ busto: '251' }), ['busto']);
  assert.deepEqual(v({ estatura: '79' }), ['estatura']);
  assert.deepEqual(v({ estatura: '230' }), []);
  assert.deepEqual(v({ estatura: '231' }), ['estatura']);
  assert.deepEqual(v({ cintura: 'abc', cadera: '-4' }).sort(), ['cadera', 'cintura']);
  assert.deepEqual(v({ cintura: 'Infinity' }), ['cintura']);
});

test('validarTodo devuelve el primer paso inválido', () => {
  assert.equal(cot.validarTodo(xv()), null);
  assert.equal(cot.validarTodo(xv({ color: '' })).indice, 3);
  assert.equal(cot.validarTodo(xv({ tipo: '' })).indice, 0);
  assert.equal(cot.validarTodo(xv({ medidas: { ...medidas, busto: '1' } })).indice, 5);
});

test('aConfiguracion: medidas numéricas solo si es a medida', () => {
  assert.deepEqual(cot.aConfiguracion(xv()).medidas, { busto: 88, cintura: 68, cadera: 94, estatura: 165 });
  assert.equal(cot.aConfiguracion(xv({ confeccion: 'Estándar' })).medidas, null);
  assert.equal(cot.borradorDesdeConfiguracion(cot.aConfiguracion(xv())).medidas.busto, '88');
});

test('registrarCotizacion: ids, fecha, perfil activo y copia independiente del catálogo', () => {
  const c = casa();
  const p = c.obtenerPrenda('HC-005');
  const b = cot.borradorDesdePrenda(p);
  const { desglose, total } = cot.calcular({ ...b, detalles: ['Capa'] }, p);
  const g = c.registrarCotizacion({ configuracion: cot.aConfiguracion({ ...b, detalles: ['Capa'], mangas: 'Larga' }), desglose, totalMXN: total }, '2026-12-05');
  assert.deepEqual([g.id, g.fecha, g.clienteId, g.totalMXN, g.configuracion.id], ['COT-002', '2026-12-05', 'CLI-001', 41300, 'CFG-002']);
  c.actualizarPrenda('HC-005', { precioBase: 99999, color: 'rosa' });        // el catálogo cambia después
  assert.equal(c.obtenerCotizacion('COT-002').totalMXN, 41300);
  assert.equal(c.obtenerCotizacion('COT-002').desglose[0].importe, 38500);
  assert.equal(c.obtenerCotizacion('COT-002').configuracion.color, 'azul royal');
  assert.equal(c.cotizaciones().length, 2);
});

test('registrarCotizacion: rechaza prenda/cliente inexistentes y totales incoherentes sin cambios', () => {
  const c = casa();
  const antes = JSON.stringify(c);
  const base = cot.calcular(xv());
  const datos = { configuracion: cot.aConfiguracion(xv()), desglose: base.desglose, totalMXN: base.total };
  assert.throws(() => c.registrarCotizacion({ ...datos, configuracion: { ...datos.configuracion, prendaId: 'ZZ-1' } }), (e) => e instanceof ErrorIntegridad && e.campo === 'prendaId');
  assert.throws(() => c.registrarCotizacion({ ...datos, clienteId: 'CLI-404' }), ErrorIntegridad);
  assert.throws(() => c.registrarCotizacion({ ...datos, totalMXN: 1 }), ErrorValidacion);
  assert.equal(JSON.stringify(c), antes);
  assert.equal(c.registrarCotizacion(datos).totalMXN, 33800);
  assert.equal(c.registrarCotizacion({ ...datos, clienteId: null }).clienteId, null);
});

test('una cotización guardada sobrevive a la serialización y puede eliminarse si no tiene encargo', () => {
  const c = casa();
  const base = cot.calcular(xv());
  const g = c.registrarCotizacion({ configuracion: cot.aConfiguracion(xv()), desglose: base.desglose, totalMXN: base.total });
  const copia = CasaDeModas.desdeJSON(JSON.parse(JSON.stringify(c)));
  assert.equal(copia.obtenerCotizacion(g.id).totalMXN, 33800);
  copia.eliminarCotizacion(g.id);
  assert.equal(copia.cotizaciones().length, 1);
});
