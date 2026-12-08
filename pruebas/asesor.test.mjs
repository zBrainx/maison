import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CasaDeModas } from '../js/modelo/CasaDeModas.js';
import { AsesorEstilo } from '../js/servicios/AsesorEstilo.js';
import { leerSemillas } from './ayudas.mjs';

const casa = () => CasaDeModas.desdeJSON(leerSemillas());
const asesor = new AsesorEstilo();
const prefs = (x) => asesor.validar(x).preferencias;

test('validar: presupuesto, color y evento inválidos se reportan por campo', () => {
  const { errores } = asesor.validar({ evento: 'Boda', presupuesto: '-5', color: 'fucsia' });
  assert.deepEqual(Object.keys(errores).sort(), ['color', 'evento', 'presupuesto']);
  assert.equal(asesor.validar({ presupuesto: 'abc' }).errores.presupuesto.includes('número'), true);
  assert.deepEqual(asesor.validar({}).errores, {});
});

test('caso normal: evento y presupuesto filtran y ordenan', () => {
  const c = casa();
  const r = asesor.recomendar(c.prendas({ soloActivas: true }), prefs({ evento: 'Novia', presupuesto: 40000, color: 'marfil' }));
  assert.ok(r.resultados.length > 0);
  assert.ok(r.resultados.every((x) => x.prenda.precioBase <= 40000 && !x.fueraDePresupuesto));
  assert.ok(r.resultados.every((x) => x.prenda.division === 'Novia'));
  for (let i = 1; i < r.resultados.length; i++) assert.ok(r.resultados[i - 1].puntaje >= r.resultados[i].puntaje);
  assert.ok(r.resultados[0].razones.includes('Color marfil') || r.resultados[0].prenda.color !== 'marfil');
});

test('caso límite: presupuesto menor que todo → alternativas más cercanas con aviso', () => {
  const c = casa();
  const r = asesor.recomendar(c.prendas({ soloActivas: true }), prefs({ presupuesto: 100 }));
  assert.equal(r.sinCoincidencias, true);
  assert.match(r.mensaje, /alternativas/);
  assert.ok(r.resultados.length > 0 && r.resultados.every((x) => x.fueraDePresupuesto));
  assert.ok(r.resultados[0].prenda.precioBase <= r.resultados.at(-1).prenda.precioBase);
});

test('caso límite: sin diseños activos devuelve vacío con mensaje', () => {
  const r = asesor.recomendar([], prefs({}));
  assert.deepEqual(r.resultados, []);
  assert.match(r.mensaje, /No hay diseños/);
});

test('los favoritos afinan el orden sin cambiar el filtro de presupuesto', () => {
  const c = casa();
  const activas = c.prendas({ soloActivas: true });
  const rosa = activas.find((p) => p.color === 'rosa');
  const sin = asesor.recomendar(activas, prefs({}), [], { limite: 28 });
  const con = asesor.recomendar(activas, prefs({}), [rosa], { limite: 28 });
  const pos = (r, id) => r.resultados.findIndex((x) => x.prenda.id === id);
  const otraRosa = activas.find((p) => p.color === 'rosa' && p.id !== rosa.id);
  assert.ok(pos(con, otraRosa.id) < pos(sin, otraRosa.id) || pos(sin, otraRosa.id) === 0);
  assert.ok(con.resultados.find((x) => x.prenda.id === otraRosa.id).razones.includes('Afín a tus favoritos'));
});

test('sin preferencias: resultado determinista (mismo orden dos veces)', () => {
  const a = casa().prendas({ soloActivas: true });
  const ids = (r) => r.resultados.map((x) => x.prenda.id).join();
  assert.equal(ids(asesor.recomendar(a, prefs({}))), ids(asesor.recomendar(a, prefs({}))));
});

test('preferencias sin coincidencia exacta avisan en lugar de fingir', () => {
  const c = casa();
  const solo = c.prendas({ soloActivas: true, division: 'Gala' }).filter((p) => p.color !== 'marfil');
  const r = asesor.recomendar(solo, prefs({ evento: 'Novia' }));
  assert.equal(r.sinCoincidencias, true);
  assert.match(r.mensaje, /No hay diseños que coincidan/);
});
