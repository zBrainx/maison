import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CasaDeModas } from '../js/modelo/CasaDeModas.js';
import { ErrorIntegridad } from '../js/modelo/validaciones.js';
import { validarFecha, validarHorario, horasDisponibles, HORAS_ATENCION, diaSemana } from '../js/modelo/ReglasAgenda.js';
import { leerSemillas } from './ayudas.mjs';

const nueva = () => CasaDeModas.desdeJSON(leerSemillas());
// Reloj fijo: miércoles 2027-03-03, 09:00 hora local.
const AHORA = new Date(2027, 2, 3, 9, 0);
const solicitud = (x = {}) => ({ nombre: 'Lucía Paredes Gil', correo: 'lucia.paredes@ejemplo.com', telefono: '', servicio: 'Asesoría', division: 'Gala',
  prendaId: '', cotizacionId: '', fecha: '2027-03-09', hora: '11:00', observaciones: '', ...x });

test('reglas: lunes a sábado, 10:00–17:00 como último inicio', () => {
  assert.equal(diaSemana('2027-03-07'), 0);                       // domingo
  assert.match(validarFecha('2027-03-07', AHORA), /domingos/);
  assert.equal(validarFecha('2027-03-06', AHORA), '');            // sábado
  assert.match(validarFecha('2027-03-02', AHORA), /pasada/);
  assert.equal(validarFecha('2027-03-03', AHORA), '');            // hoy
  assert.equal(HORAS_ATENCION.at(-1), '17:00');
  assert.match(validarHorario('2027-03-09', '18:00', AHORA), /10:00 a 18:00/);
  assert.match(validarHorario('2027-03-09', '09:00', AHORA), /10:00 a 18:00/);
  assert.match(validarHorario('2027-03-03', '08:00', AHORA), /10:00 a 18:00/);
  assert.equal(validarHorario('2027-03-03', '10:00', AHORA), '');
  assert.match(validarHorario('2027-03-03', '10:00', new Date(2027, 2, 3, 10, 30)), /pasó/);
});

test('horasDisponibles excluye ocupadas y pasadas', () => {
  assert.equal(horasDisponibles('2027-03-09', [], AHORA).length, 8);
  assert.deepEqual(horasDisponibles('2027-03-09', ['10:00', '17:00'], AHORA), HORAS_ATENCION.slice(1, 7));
  assert.deepEqual(horasDisponibles('2027-03-07', [], AHORA), []);
  assert.deepEqual(horasDisponibles('2027-03-03', [], new Date(2027, 2, 3, 13, 30)), ['14:00', '15:00', '16:00', '17:00']);
});

test('diagnosticarCita devuelve todos los errores por campo', () => {
  const c = nueva();
  const e = c.diagnosticarCita({ nombre: '', correo: 'x', servicio: '', division: '', fecha: '', hora: '' }, AHORA);
  assert.deepEqual(Object.keys(e).sort(), ['correo', 'division', 'fecha', 'nombre', 'servicio']);
  assert.match(c.diagnosticarCita(solicitud({ fecha: '2027-03-07', hora: '' }), AHORA).fecha, /domingos/);
  assert.equal(c.diagnosticarCita(solicitud({ fecha: '2027-03-07', hora: '' }), AHORA).hora, undefined);   // el error de fecha manda
  assert.match(c.diagnosticarCita(solicitud({ hora: '' }), AHORA).hora, /hora/i);
  assert.match(c.diagnosticarCita(solicitud({ hora: '19:00' }), AHORA).hora, /10:00 a 18:00/);
  assert.deepEqual(c.diagnosticarCita(solicitud(), AHORA), {});
});

test('diagnosticarCita: diseño y cotización coherentes', () => {
  const c = nueva();
  const gala = c.prendas({ soloActivas: true, division: 'Gala' })[0].id;
  assert.match(c.diagnosticarCita(solicitud({ division: 'Novia', prendaId: gala }), AHORA).prendaId, /división Gala/);
  assert.match(c.diagnosticarCita(solicitud({ prendaId: 'ZZ-1' }), AHORA).prendaId, /no está disponible/);
  assert.match(c.diagnosticarCita(solicitud({ cotizacionId: 'COT-999' }), AHORA).cotizacionId, /no existe/);
});

test('registrarCita: crea cliente nuevo y cita Pendiente con ids secuenciales', () => {
  const c = nueva();
  const { cita, cliente, clienteCreado } = c.registrarCita(solicitud(), { ahora: AHORA });
  assert.equal(clienteCreado, true);
  assert.equal(cliente.id, 'CLI-004');
  assert.equal(cita.id, 'CIT-004');
  assert.equal(cita.estado, 'Pendiente');
  assert.equal(c.citasDe('CLI-004').length, 1);
});

test('registrarCita reutiliza al cliente por correo sin distinguir mayúsculas', () => {
  const c = nueva();
  const antes = c.clientes().length;
  const r = c.registrarCita(solicitud({ nombre: 'Valeria Montes Ruiz', correo: 'VALERIA.MONTES@EJEMPLO.COM' }), { ahora: AHORA });
  assert.equal(r.clienteCreado, false);
  assert.equal(r.cliente.id, 'CLI-001');
  assert.equal(c.clientes().length, antes);
});

test('registrarCita solo sobrescribe datos del cliente con actualizarCliente', () => {
  const c = nueva();
  c.registrarCita(solicitud({ nombre: 'Otro Nombre', correo: 'valeria.montes@ejemplo.com' }), { ahora: AHORA });
  assert.equal(c.obtenerCliente('CLI-001').nombre, 'Valeria Montes Ruiz');
  c.registrarCita(solicitud({ nombre: 'Valeria M. Ruiz', correo: 'valeria.montes@ejemplo.com', hora: '12:00' }), { ahora: AHORA, actualizarCliente: true });
  assert.equal(c.obtenerCliente('CLI-001').nombre, 'Valeria M. Ruiz');
});

test('no hay duplicados entre citas activas; cancelar libera el horario', () => {
  const c = nueva();
  const { cita } = c.registrarCita(solicitud(), { ahora: AHORA });
  assert.throws(() => c.registrarCita(solicitud({ correo: 'otra@ejemplo.com' }), { ahora: AHORA }), (e) => e instanceof ErrorIntegridad && e.campo === 'hora');
  assert.equal(c.clientes().some((x) => x.correo === 'otra@ejemplo.com'), false);   // atómico: no deja cliente huérfano
  c.cancelarCita(cita.id);
  assert.doesNotThrow(() => c.registrarCita(solicitud({ correo: 'otra@ejemplo.com' }), { ahora: AHORA }));
});

test('una solicitud inválida no consume ids ni cambia el estado', () => {
  const c = nueva();
  const antes = JSON.stringify(c.toJSON());
  assert.throws(() => c.registrarCita(solicitud({ fecha: '2027-03-07' }), { ahora: AHORA }), ErrorIntegridad);
  assert.equal(JSON.stringify(c.toJSON()), antes);
});

test('citasDe, cotizacionesDe y encargosDe aíslan por perfil', () => {
  const c = nueva();
  const todas = c.citas().length;
  const suma = c.clientes().reduce((n, x) => n + c.citasDe(x.id).length, 0);
  assert.equal(suma, todas);
  assert.equal(c.cotizacionesDe('CLI-001').every((q) => q.clienteId === 'CLI-001'), true);
  assert.equal(c.encargosDe('CLI-003').every((e) => e.clienteId === 'CLI-003'), true);
});
