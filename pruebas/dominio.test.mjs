import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CasaDeModas } from '../js/modelo/CasaDeModas.js';
import { PrendaGala } from '../js/modelo/PrendaGala.js';
import { PrendaXV } from '../js/modelo/PrendaXV.js';
import { Prenda } from '../js/modelo/Prenda.js';
import { Encargo } from '../js/modelo/Encargo.js';
import { Cita } from '../js/modelo/Cita.js';
import { Cotizacion } from '../js/modelo/Cotizacion.js';
import { ErrorIntegridad, ErrorValidacion, ErrorDatos } from '../js/modelo/validaciones.js';
import { leerSemillas } from './ayudas.mjs';

const nueva = () => CasaDeModas.desdeJSON(leerSemillas());
const datosPrenda = (extra = {}) => ({
  nombre: 'Prueba', division: 'Gala', categoria: 'Gala', coleccionId: 'COL-001', descripcion: 'Descripción de prueba.',
  material: 'Seda', color: 'negro', silueta: 'Línea A', precioBase: 20000,
  imagenes: ['recursos/imagenes/a.svg', 'recursos/imagenes/b.svg'], ...extra,
});

test('P02 semillas: 28 prendas (8/8/12), 6 colecciones, 3 clientes', () => {
  const casa = nueva();
  assert.equal(casa.prendas().length, 28);
  for (const [division, n] of [['Gala', 8], ['Novia', 8], ['XV', 12]]) assert.equal(casa.prendas({ division }).length, n);
  assert.equal(casa.colecciones().length, 6);
  assert.equal(casa.clientes().length, 3);
  for (const division of ['Gala', 'Novia', 'XV']) assert.equal(casa.colecciones({ division }).length, 2);
});

test('cada línea XV tiene al menos dos diseños y toda prenda tiene dos imágenes', () => {
  const casa = nueva();
  const lineas = Map.groupBy(casa.prendas({ division: 'XV' }), (p) => p.tematica);
  assert.equal(lineas.size, 6);
  for (const [, items] of lineas) assert.ok(items.length >= 2);
  assert.ok(casa.prendas().every((p) => p.imagenes.length >= 2));
});

test('semillas mínimas: 6 técnicas, 4 eventos (2 pasados y 2 futuros), 6 artículos, ≥2 citas', () => {
  const casa = nueva();
  assert.equal(casa.tecnicas().length, 6);
  assert.equal(casa.articulos().length, 6);
  assert.ok(casa.citas().length >= 2);
  const estados = casa.eventos().map((e) => e.estadoEn('2026-12-05'));
  assert.equal(estados.filter((e) => e === 'Realizado').length, 2);
  assert.equal(estados.filter((e) => e === 'Próximo').length, 2);
});

test('la cotización semilla suma $33,800 y está ligada a un encargo', () => {
  const casa = nueva();
  const [cot] = casa.cotizaciones();
  assert.equal(cot.totalMXN, 33800);
  assert.ok(casa.encargos().some((e) => e.cotizacionId === cot.id));
});

test('Prenda es abstracta y la subclase rechaza otra división', () => {
  assert.throws(() => new Prenda(datosPrenda()), TypeError);
  assert.throws(() => new PrendaGala(datosPrenda({ division: 'XV' })), ErrorValidacion);
});

test('polimorfismo: complementosPermitidos y detallesEspecificos según la subclase', () => {
  const casa = nueva();
  const traje = casa.obtenerPrenda('HC-004');
  const vestido = casa.obtenerPrenda('HC-001');
  const xv = casa.obtenerPrenda('XV-001');
  assert.deepEqual(traje.complementosPermitidos(), ['Bordado']);
  assert.ok(vestido.complementosPermitidos().includes('Capa'));
  assert.ok(xv.complementosPermitidos().includes('Tiara'));
  assert.ok(xv instanceof PrendaXV);
  assert.ok(xv.detallesEspecificos().some((d) => d.etiqueta === 'Temática'));
  assert.ok(casa.obtenerPrenda('BR-001').detallesEspecificos().some((d) => d.etiqueta === 'Tipo de cola'));
});

test('encapsulamiento: id sin setter y setters validan', () => {
  const p = nueva().obtenerPrenda('HC-001');
  assert.throws(() => { 'use strict'; p.id = 'X-999'; }, TypeError);
  assert.throws(() => { p.precioBase = -5; }, ErrorValidacion);
  assert.throws(() => { p.precioBase = Infinity; }, ErrorValidacion);
  assert.throws(() => { p.nombre = '   '; }, ErrorValidacion);
  assert.throws(() => { p.imagenes = ['solo-una.svg']; }, ErrorValidacion);
  assert.throws(() => { p.imagenes = ['https://externo.com/a.jpg', 'b.svg']; }, ErrorValidacion);
});

test('las consultas devuelven copias: mutarlas no altera el estado', () => {
  const casa = nueva();
  const copia = casa.obtenerPrenda('HC-001');
  copia.nombre = 'Modificado';
  casa.prendas()[0].precioBase = 1;
  assert.notEqual(casa.obtenerPrenda('HC-001').nombre, 'Modificado');
  assert.equal(casa.obtenerPrenda('HC-001').precioBase, 24500);
});

test('P04 CRUD: crear, editar y desactivar prenda actualiza indicadores; código duplicado rechazado', () => {
  const casa = nueva();
  const antes = casa.indicadores().prendasActivas;
  const creada = casa.registrarPrenda(datosPrenda());
  assert.equal(creada.id, 'HC-009');
  assert.equal(casa.indicadores().prendasActivas, antes + 1);
  casa.actualizarPrenda('HC-009', { precioBase: 22000 });
  assert.equal(casa.obtenerPrenda('HC-009').precioBase, 22000);
  casa.desactivarPrenda('HC-009');
  assert.equal(casa.indicadores().prendasActivas, antes);
  assert.throws(() => casa.registrarPrenda(datosPrenda({ id: 'HC-001' })), ErrorIntegridad);
});

test('validar antes de mutar: una edición inválida no deja cambios parciales', () => {
  const casa = nueva();
  const antes = JSON.stringify(casa);
  assert.throws(() => casa.actualizarPrenda('HC-001', { nombre: 'Nuevo nombre', precioBase: -1 }), ErrorValidacion);
  assert.throws(() => casa.registrarPrenda(datosPrenda({ coleccionId: 'COL-003' })), ErrorIntegridad); // colección de Novia
  assert.throws(() => casa.actualizarPrenda('HC-001', { division: 'XV' }), ErrorIntegridad);
  assert.equal(JSON.stringify(casa), antes);
});

test('la secuencia no reutiliza ids tras eliminar la última prenda', () => {
  const casa = nueva();
  casa.registrarPrenda(datosPrenda());           // HC-009
  casa.eliminarPrenda('HC-009');
  assert.equal(casa.registrarPrenda(datosPrenda()).id, 'HC-010');
});

test('P05 integridad: colección con prendas no se elimina ni se desactiva ni cambia de división', () => {
  const casa = nueva();
  const antes = JSON.stringify(casa);
  assert.throws(() => casa.eliminarColeccion('COL-001'), ErrorIntegridad);
  assert.throws(() => casa.actualizarColeccion('COL-001', { activo: false }), ErrorIntegridad);
  assert.throws(() => casa.actualizarColeccion('COL-001', { division: 'Novia' }), ErrorIntegridad);
  assert.equal(JSON.stringify(casa), antes);
});

test('colección vacía sí se elimina; con prendas inactivas se puede desactivar pero no eliminar', () => {
  const casa = nueva();
  const col = casa.registrarColeccion({ nombre: 'Nueva', division: 'Gala', temporada: 'Otoño-Invierno', anio: 2027, descripcion: 'x', imagen: 'recursos/imagenes/x.svg' });
  assert.equal(col.id, 'COL-007');
  casa.eliminarColeccion(col.id);
  casa.desactivarPrenda('HC-001'); casa.desactivarPrenda('HC-002'); casa.desactivarPrenda('HC-003'); casa.desactivarPrenda('HC-004');
  casa.actualizarColeccion('COL-001', { activo: false });
  assert.throws(() => casa.eliminarColeccion('COL-001'), ErrorIntegridad);
});

test('eliminarPrenda con referencias se rechaza y retirarPrenda desactiva', () => {
  const casa = nueva();
  assert.throws(() => casa.eliminarPrenda('HC-005'), ErrorIntegridad);   // referenciada por cita y evento
  assert.equal(casa.retirarPrenda('HC-005'), 'desactivada');
  assert.equal(casa.obtenerPrenda('HC-005').activo, false);
  const libre = casa.registrarPrenda(datosPrenda());
  assert.equal(casa.retirarPrenda(libre.id), 'eliminada');
});

test('clientes: correo único sin distinguir mayúsculas; no se borra con historial', () => {
  const casa = nueva();
  assert.throws(() => casa.registrarCliente({ nombre: 'Otra', correo: 'VALERIA.MONTES@EJEMPLO.COM' }), ErrorIntegridad);
  assert.throws(() => casa.registrarCliente({ nombre: 'Otra', correo: 'sin-arroba' }), ErrorValidacion);
  assert.throws(() => casa.eliminarCliente('CLI-001'), ErrorIntegridad);
  const libre = casa.registrarCliente({ nombre: 'Libre Prueba', correo: 'libre@ejemplo.com' });
  assert.equal(casa.buscarClientePorCorreo(' LIBRE@ejemplo.com ').id, libre.id);
  casa.eliminarCliente(libre.id);
  assert.equal(casa.buscarClientePorCorreo('libre@ejemplo.com'), null);
});

test('P03 favoritos: sin duplicados, solo activos y por perfil', () => {
  const casa = nueva();
  assert.equal(casa.agregarFavorito('HC-001'), true);
  assert.equal(casa.agregarFavorito('HC-001'), false);
  assert.deepEqual(casa.favoritosDe(), ['HC-001']);
  casa.seleccionarPerfil('CLI-002');
  assert.deepEqual(casa.favoritosDe(), []);
  casa.seleccionarPerfil('CLI-001');
  casa.desactivarPrenda('HC-001');
  assert.deepEqual(casa.favoritosDe(), []);            // inactiva: no se muestra ni cuenta
  assert.throws(() => casa.agregarFavorito('HC-001'), ErrorIntegridad);
});

test('P08 encargo: avanza una etapa a la vez, 8 etapas = 100 % y estado Entregado', () => {
  const e = new Encargo({ id: 'ENC-9', clienteId: 'CLI-001', cotizacionId: 'COT-9', fechaEstimada: '2027-03-01' });
  assert.equal(e.estado, 'Consulta');
  assert.equal(e.progreso, 0);
  e.avanzar('2026-12-01');
  assert.equal(e.progreso, 12.5);
  assert.equal(e.estado, 'Aprobación');
  for (let i = 0; i < 7; i++) e.avanzar('2026-12-02');
  assert.equal(e.progreso, 100);
  assert.equal(e.estado, 'Entregado');
  assert.throws(() => e.avanzar('2026-12-03'), ErrorValidacion);
  assert.throws(() => new Encargo({ id: 'E', clienteId: 'C-1', cotizacionId: 'Q-1', fechaEstimada: '2027-03-01', etapasCompletadas: 3, historial: [] }), ErrorValidacion);
});

test('citas: fechas inválidas, estados y vencidas', () => {
  const base = { id: 'CIT-9', clienteId: 'CLI-001', servicio: 'Asesoría', fecha: '2027-02-02', hora: '10:00', division: 'Gala' };
  assert.throws(() => new Cita({ ...base, fecha: '2027-02-30' }), ErrorValidacion);
  assert.throws(() => new Cita({ ...base, hora: '25:00' }), ErrorValidacion);
  assert.throws(() => new Cita({ ...base, observaciones: 'x'.repeat(501) }), ErrorValidacion);
  const c = new Cita(base);
  assert.equal(c.estado, 'Pendiente');
  assert.throws(() => c.marcarRealizada(), ErrorValidacion);            // no confirmada
  c.confirmar(new Date(2026, 11, 5));
  assert.throws(() => c.marcarRealizada(new Date(2026, 11, 5)), ErrorValidacion); // aún no empieza
  c.marcarRealizada(new Date(2027, 1, 3));
  assert.throws(() => c.cancelar(), ErrorValidacion);
  const vencida = new Cita({ ...base, fecha: '2026-01-05' });
  assert.throws(() => vencida.confirmar(new Date(2026, 11, 5)), ErrorValidacion);
  const cancelada = new Cita(base); cancelada.cancelar();
  assert.equal(cancelada.esActiva, false);
});

test('cotización: el total debe coincidir con el desglose y conserva una copia de la configuración', () => {
  const [semilla] = leerSemillas().cotizaciones;
  assert.throws(() => new Cotizacion({ ...semilla, totalMXN: 32000 }), ErrorValidacion);
  const cot = new Cotizacion(semilla);
  const cfg = cot.configuracion;
  cfg.color = 'negro';
  assert.equal(cot.configuracion.color, 'rosa');
  assert.throws(() => cot.registrarConversion({ moneda: 'JPY', tasa: 1, resultado: 1, fechaReferencia: '2026-12-01', fuente: 'x' }), ErrorValidacion);
  cot.registrarConversion({ moneda: 'USD', tasa: 0.055, resultado: 1859, fechaReferencia: '2026-12-01', fuente: 'Prueba' });
  assert.equal(cot.conversion.esRespaldo, false);
  assert.throws(() => new Cotizacion({ ...semilla, configuracion: { ...semilla.configuracion, medidas: { busto: 10, cintura: 68, cadera: 94, estatura: 165 } } }), ErrorValidacion);
});

test('P10 serialización: JSON.stringify → desdeJSON conserva clases, datos y secuencias', () => {
  const casa = nueva();
  casa.agregarFavorito('XV-003');
  casa.registrarPrenda(datosPrenda());
  const copia = CasaDeModas.desdeJSON(JSON.parse(JSON.stringify(casa)));
  assert.deepEqual(copia.toJSON(), casa.toJSON());
  assert.ok(copia.obtenerPrenda('XV-003') instanceof PrendaXV);
  assert.equal(copia.registrarPrenda(datosPrenda()).id, 'HC-010');
});

test('datos inválidos al cargar: referencias rotas, duplicados y estructura', () => {
  const s = leerSemillas();
  const clon = () => structuredClone(s);
  let d = clon(); d.prendas[0].coleccionId = 'COL-999';
  assert.throws(() => CasaDeModas.desdeJSON(d), ErrorDatos);
  d = clon(); d.prendas[0].coleccionId = 'COL-003';           // división distinta
  assert.throws(() => CasaDeModas.desdeJSON(d), ErrorDatos);
  d = clon(); d.prendas.push(structuredClone(d.prendas[0]));
  assert.throws(() => CasaDeModas.desdeJSON(d), /repetido/);
  d = clon(); d.encargos.push({ ...d.encargos[0], id: 'ENC-002' });  // segunda cita de la misma cotización
  assert.throws(() => CasaDeModas.desdeJSON(d), /más de un encargo/);
  d = clon(); d.prendas = 'no es lista';
  assert.throws(() => CasaDeModas.desdeJSON(d), ErrorDatos);
  assert.throws(() => CasaDeModas.desdeJSON([]), ErrorDatos);
  assert.throws(() => CasaDeModas.desdeJSON(null), ErrorDatos);
});

test('un estado vacío es válido y no se repuebla', () => {
  const vacia = CasaDeModas.desdeJSON({ prendas: [], colecciones: [] });
  assert.equal(vacia.prendas().length, 0);
  assert.deepEqual(vacia.indicadores(), { prendasActivas: 0, coleccionesActivas: 0, citasPendientes: 0, encargosEnProceso: 0 });
});

test('suscripción: las mutaciones válidas notifican y las inválidas no', () => {
  const casa = nueva();
  let n = 0;
  const baja = casa.suscribir(() => n++);
  casa.agregarFavorito('HC-001');
  casa.agregarFavorito('HC-001');                         // duplicado: sin cambio
  assert.throws(() => casa.actualizarPrenda('HC-001', { precioBase: 0 }));
  assert.equal(n, 1);
  baja();
  casa.quitarFavorito('HC-001');
  assert.equal(n, 1);
});
