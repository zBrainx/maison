import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CasaDeModas } from '../js/modelo/CasaDeModas.js';
import { ErrorIntegridad, ErrorValidacion } from '../js/modelo/validaciones.js';
import { leerSemillas } from './ayudas.mjs';

const nueva = () => CasaDeModas.desdeJSON(leerSemillas());
const fallo = (fn, Clase, campo) => assert.throws(fn, (e) => e instanceof Clase && (campo === undefined || e.campo === campo));
const tecnica = (x = {}) => ({ titulo: 'Plisado', categoria: 'Estructura', descripcion: 'Pliegues finos.', imagen: 'recursos/imagenes/x.svg', etapas: ['Medir', 'Plisar'], disenoIds: ['HC-001'], ...x });
const evento = (x = {}) => ({ titulo: 'Desfile', fecha: '2027-09-01', lugar: 'Morelia', coleccionId: 'COL-001', descripcion: 'Presentación.', imagenes: ['recursos/imagenes/a.svg'], disenoIds: ['HC-001', 'HC-002'], ...x });
const articulo = (x = {}) => ({ titulo: 'Nota', autor: 'Redacción', fecha: '2026-12-01', categoria: 'Tendencias', resumen: 'Resumen.', cuerpo: 'Cuerpo.', imagen: 'recursos/imagenes/x.svg', ...x });

test('técnicas: CRUD con ids secuenciales y referencias a diseños verificadas', () => {
  const c = nueva();
  const t = c.registrarTecnica(tecnica());
  assert.equal(t.id, 'TEC-007');
  c.actualizarTecnica('TEC-007', { titulo: 'Plisado fino' });
  assert.equal(c.tecnicas().find((x) => x.id === 'TEC-007').titulo, 'Plisado fino');
  fallo(() => c.registrarTecnica(tecnica({ disenoIds: ['ZZ-999'] })), ErrorIntegridad, 'disenoIds');
  fallo(() => c.registrarTecnica(tecnica({ disenoIds: [] })), ErrorValidacion, 'disenoIds');
  c.eliminarTecnica('TEC-007');
  assert.equal(c.registrarTecnica(tecnica()).id, 'TEC-008');   // la secuencia no retrocede
  fallo(() => c.eliminarTecnica('TEC-999'), ErrorIntegridad);
});

test('eventos: validan colección, diseños y fecha; no se rompen referencias', () => {
  const c = nueva();
  const e = c.registrarEvento(evento());
  assert.equal(e.id, 'EVT-005');
  fallo(() => c.registrarEvento(evento({ coleccionId: 'COL-999' })), ErrorIntegridad, 'coleccionId');
  fallo(() => c.registrarEvento(evento({ disenoIds: ['XX-1'] })), ErrorIntegridad, 'disenoIds');
  fallo(() => c.registrarEvento(evento({ fecha: '2027-02-30' })), ErrorValidacion, 'fecha');
  fallo(() => c.eliminarColeccion('COL-001'), ErrorIntegridad);          // prendas + evento
  fallo(() => c.eliminarPrenda('HC-002'), ErrorIntegridad);              // referenciada por evento/técnica
  c.eliminarEvento('EVT-005');
  assert.equal(c.eventos().length, 4);
});

test('artículos: CRUD, categoría y fuente con validación', () => {
  const c = nueva();
  assert.equal(c.registrarArticulo(articulo()).id, 'ART-007');
  fallo(() => c.registrarArticulo(articulo({ categoria: 'Deportes' })), ErrorValidacion, 'categoria');
  fallo(() => c.registrarArticulo(articulo({ fuente: 'javascript:alert(1)' })), ErrorValidacion, 'fuente');
  c.actualizarArticulo('ART-007', { fuente: 'https://ejemplo.com/nota', titulo: 'Nota editada' });
  assert.equal(c.articulos().at(-1).titulo, 'Nota editada');
  fallo(() => c.actualizarArticulo('ART-007', { id: 'ART-100' }), ErrorIntegridad, 'id');
  c.eliminarArticulo('ART-007');
});

test('id manual repetido se rechaza en cada entidad y no deja cambios', () => {
  const c = nueva();
  const antes = JSON.stringify(c);
  fallo(() => c.registrarTecnica(tecnica({ id: 'TEC-001' })), ErrorIntegridad, 'id');
  fallo(() => c.registrarEvento(evento({ id: 'EVT-001' })), ErrorIntegridad, 'id');
  fallo(() => c.registrarArticulo(articulo({ id: 'ART-001' })), ErrorIntegridad, 'id');
  assert.equal(JSON.stringify(c), antes);
});

test('P07 citas: confirmar, cancelar y realizar según estado y hora', () => {
  const c = nueva();
  const antes = new Date(2026, 11, 5);
  c.confirmarCita('CIT-002', antes);
  assert.equal(c.obtenerCita('CIT-002').estado, 'Confirmada');
  fallo(() => c.confirmarCita('CIT-002', antes), ErrorValidacion, 'estado');         // ya confirmada
  fallo(() => c.marcarCitaRealizada('CIT-002', antes), ErrorValidacion, 'estado');    // aún no empieza
  c.marcarCitaRealizada('CIT-002', new Date(2027, 0, 13));
  assert.equal(c.obtenerCita('CIT-002').estado, 'Realizada');
  c.cancelarCita('CIT-003');
  assert.equal(c.indicadores().citasPendientes, 0);
  fallo(() => c.cancelarCita('CIT-003'), ErrorValidacion, 'estado');                 // ya cancelada
  fallo(() => c.confirmarCita('CIT-999'), ErrorIntegridad);
});

test('citas: no se confirma una vencida ni dos activas en el mismo horario', () => {
  const s = leerSemillas();
  s.citas.push({ ...s.citas[1], id: 'CIT-004' });                  // mismo horario que CIT-002 (pendiente)
  const c = CasaDeModas.desdeJSON(s);
  fallo(() => c.confirmarCita('CIT-002', new Date(2026, 11, 5)), ErrorIntegridad);
  c.cancelarCita('CIT-004');                                      // cancelar libera el horario
  c.confirmarCita('CIT-002', new Date(2026, 11, 5));
  const v = nueva();
  fallo(() => v.confirmarCita('CIT-002', new Date(2027, 5, 1)), ErrorValidacion, 'estado');   // vencida
});

test('P08 encargos: máximo uno por cotización, fecha no pasada y cliente existente', () => {
  const s = leerSemillas();
  s.cotizaciones.push({ ...s.cotizaciones[0], id: 'COT-002' });
  const c = CasaDeModas.desdeJSON(s);
  const hoy = '2026-12-05';
  fallo(() => c.crearEncargo({ clienteId: 'CLI-001', cotizacionId: 'COT-001', fechaEstimada: '2027-03-01' }, hoy), ErrorIntegridad, 'cotizacionId'); // ya tiene
  fallo(() => c.crearEncargo({ clienteId: 'CLI-999', cotizacionId: 'COT-002', fechaEstimada: '2027-03-01' }, hoy), ErrorIntegridad, 'clienteId');
  fallo(() => c.crearEncargo({ clienteId: 'CLI-002', cotizacionId: 'COT-002', fechaEstimada: '2026-12-04' }, hoy), ErrorIntegridad, 'fechaEstimada');
  const e = c.crearEncargo({ clienteId: 'CLI-002', cotizacionId: 'COT-002', fechaEstimada: '2026-12-05' }, hoy);
  assert.equal(e.id, 'ENC-002');
  assert.equal(e.estado, 'Consulta');
  assert.equal(e.progreso, 0);
  assert.equal(c.indicadores().encargosEnProceso, 2);
  assert.deepEqual(Object.keys(c.diagnosticarEncargo({ clienteId: '', cotizacionId: '', fechaEstimada: 'x' }, hoy)).sort(), ['clienteId', 'cotizacionId', 'fechaEstimada']);
});

test('encargos: avance de una etapa, historial con fechas y entrega terminal', () => {
  const c = nueva();
  assert.equal(c.obtenerEncargo('ENC-001').estado, 'Medidas');          // 2 de 8 etapas completadas
  assert.equal(c.obtenerEncargo('ENC-001').progreso, 25);
  c.avanzarEncargo('ENC-001', '2026-12-05');
  const e = c.obtenerEncargo('ENC-001');
  assert.equal(e.progreso, 37.5);
  assert.deepEqual(e.historial.at(-1), { etapa: 'Medidas', fecha: '2026-12-05' });
  for (let i = 0; i < 5; i++) c.avanzarEncargo('ENC-001', '2026-12-06');
  assert.equal(c.obtenerEncargo('ENC-001').estado, 'Entregado');
  assert.equal(c.indicadores().encargosEnProceso, 0);
  fallo(() => c.avanzarEncargo('ENC-001'), ErrorValidacion, 'estado');
  fallo(() => c.avanzarEncargo('ENC-999'), ErrorIntegridad);
});

test('cotizaciones: no se elimina si está vinculada a un encargo o a una cita', () => {
  const c = nueva();
  fallo(() => c.eliminarCotizacion('COT-001'), ErrorIntegridad);
  const s = leerSemillas();
  s.cotizaciones.push({ ...s.cotizaciones[0], id: 'COT-002' });
  const d = CasaDeModas.desdeJSON(s);
  d.eliminarCotizacion('COT-002');
  assert.equal(d.cotizaciones().length, 1);
  assert.equal(d.encargoDeCotizacion('COT-001').id, 'ENC-001');
});

test('P05 sin cambios parciales: operaciones rechazadas de Backstage dejan el estado intacto', () => {
  const c = nueva();
  const antes = JSON.stringify(c);
  fallo(() => c.registrarEvento(evento({ disenoIds: ['HC-001', 'NOPE'] })), ErrorIntegridad);
  fallo(() => c.crearEncargo({ clienteId: 'CLI-001', cotizacionId: 'COT-001', fechaEstimada: '2030-01-01' }), ErrorIntegridad);
  fallo(() => c.eliminarCotizacion('COT-001'), ErrorIntegridad);
  fallo(() => c.eliminarCliente('CLI-001'), ErrorIntegridad);
  assert.equal(JSON.stringify(c), antes);
});
