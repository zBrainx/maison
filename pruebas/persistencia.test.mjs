import { test } from 'node:test';
import assert from 'node:assert/strict';
import { StorageService } from '../js/servicios/StorageService.js';
import { SemillaService } from '../js/servicios/SemillaService.js';
import { RepositorioCasa } from '../js/servicios/RepositorioCasa.js';
import { CasaDeModas } from '../js/modelo/CasaDeModas.js';
import { leerSemillas, AlmacenFalso } from './ayudas.mjs';

const semillasFalsas = () => ({ cargar: async () => leerSemillas() });
const repo = (almacen, extra = {}) => {
  const resultados = [];
  const r = new RepositorioCasa({
    almacenamiento: new StorageService({ almacen }), semillas: semillasFalsas(), alGuardar: (x) => resultados.push(x), ...extra,
  });
  return { r, resultados };
};

test('StorageService: vacío → guardar → cargar (JSON versionado)', () => {
  const almacen = new AlmacenFalso();
  const s = new StorageService({ almacen });
  assert.equal(s.cargar().estado, 'vacio');
  assert.deepEqual(s.guardar({ prendas: [] }), { ok: true });
  const lectura = s.cargar();
  assert.equal(lectura.estado, 'ok');
  assert.deepEqual(lectura.datos, { prendas: [] });
  assert.equal(JSON.parse(almacen.getItem('maison-elegance-v1')).version, 1);
});

test('StorageService: JSON inválido, estructura inválida y versión distinta', () => {
  const almacen = new AlmacenFalso();
  const s = new StorageService({ almacen });
  almacen.setItem('maison-elegance-v1', '{no es json');
  assert.equal(s.cargar().estado, 'corrupto');
  assert.equal(almacen.getItem('maison-elegance-v1-invalido'), '{no es json');   // respaldo del original
  almacen.setItem('maison-elegance-v1', JSON.stringify([1, 2]));
  assert.equal(s.cargar().estado, 'corrupto');
  almacen.setItem('maison-elegance-v1', JSON.stringify({ version: 99, datos: {} }));
  assert.equal(s.cargar().estado, 'version');
});

test('StorageService: cuota agotada, almacenamiento bloqueado y ausente no lanzan', () => {
  const almacen = new AlmacenFalso();
  const s = new StorageService({ almacen });
  almacen.fallaAlGuardar = Object.assign(new Error('lleno'), { name: 'QuotaExceededError' });
  assert.deepEqual(s.guardar({}), { ok: false, motivo: 'cuota' });
  assert.equal(s.soloMemoria, true);
  almacen.fallaAlGuardar = new Error('bloqueado');
  assert.deepEqual(s.guardar({}), { ok: false, motivo: 'bloqueado' });
  almacen.fallaAlGuardar = null;
  assert.equal(s.guardar({}).ok, true);
  assert.equal(s.soloMemoria, false);
  const sin = new StorageService({ almacen: null });
  assert.equal(sin.cargar().estado, 'sin-almacenamiento');
  assert.deepEqual(sin.guardar({}), { ok: false, motivo: 'sin-almacenamiento' });
  assert.equal(sin.soloMemoria, true);
});

test('Repositorio: primera vez carga semillas y las guarda', async () => {
  const almacen = new AlmacenFalso();
  const { r, resultados } = repo(almacen);
  const { casa, avisos } = await r.iniciar();
  assert.equal(casa.prendas().length, 28);
  assert.deepEqual(avisos, []);
  assert.ok(almacen.getItem('maison-elegance-v1'));
  assert.equal(resultados.at(-1).ok, true);
});

test('P10 Repositorio: los cambios se autoguardan y sobreviven a un reinicio', async () => {
  const almacen = new AlmacenFalso();
  const a = repo(almacen).r;
  const { casa } = await a.iniciar();
  casa.agregarFavorito('XV-003');
  casa.desactivarPrenda('HC-007');
  const b = repo(almacen).r;                                   // «recarga de página»
  const { casa: recargada, avisos } = await b.iniciar();
  assert.deepEqual(avisos, []);
  assert.deepEqual(recargada.favoritosDe(), ['XV-003']);
  assert.equal(recargada.obtenerPrenda('HC-007').activo, false);
  assert.equal(recargada.prendas().length, 28);
});

test('Repositorio: un estado vacío válido NO se repuebla con semillas', async () => {
  const almacen = new AlmacenFalso();
  new StorageService({ almacen }).guardar(new CasaDeModas().toJSON());
  const { casa, avisos } = await repo(almacen).r.iniciar();
  assert.equal(casa.prendas().length, 0);
  assert.deepEqual(avisos, []);
});

test('P10 Repositorio: JSON corrupto → aviso, semillas y respaldo del original', async () => {
  const almacen = new AlmacenFalso();
  almacen.setItem('maison-elegance-v1', '{{{');
  const { casa, avisos } = await repo(almacen).r.iniciar();
  assert.equal(casa.prendas().length, 28);
  assert.equal(avisos.length, 1);
  assert.equal(avisos[0].tipo, 'error');
  assert.equal(almacen.getItem('maison-elegance-v1-invalido'), '{{{');
});

test('Repositorio: JSON válido pero con reglas rotas → aviso y semillas', async () => {
  const almacen = new AlmacenFalso();
  const rota = leerSemillas(); rota.prendas[0].coleccionId = 'COL-404';
  new StorageService({ almacen }).guardar(rota);
  const { casa, avisos } = await repo(almacen).r.iniciar();
  assert.equal(casa.obtenerPrenda('HC-001').coleccionId, 'COL-001');
  assert.match(avisos[0].texto, /no cumplen las reglas/);
});

test('Repositorio: sin almacenamiento avisa y la app sigue funcionando en memoria', async () => {
  const { r, resultados } = repo(null);
  const { casa, avisos } = await r.iniciar();
  assert.equal(casa.prendas().length, 28);
  assert.equal(avisos[0].tipo, 'info');
  casa.agregarFavorito('HC-001');
  assert.equal(resultados.at(-1).ok, false);
  assert.equal(resultados.at(-1).motivo, 'sin-almacenamiento');
});

test('Repositorio: cuota agotada se informa por alGuardar sin romper la mutación', async () => {
  const almacen = new AlmacenFalso();
  const { r, resultados } = repo(almacen);
  const { casa } = await r.iniciar();
  almacen.fallaAlGuardar = Object.assign(new Error('lleno'), { name: 'QuotaExceededError' });
  assert.equal(casa.agregarFavorito('HC-001'), true);          // el cambio queda en memoria
  assert.deepEqual(resultados.at(-1), { ok: false, motivo: 'cuota' });
});

test('Repositorio: restablecer reemplaza todo por las semillas y reengancha el autoguardado', async () => {
  const almacen = new AlmacenFalso();
  const { r } = repo(almacen);
  const { casa } = await r.iniciar();
  casa.desactivarPrenda('HC-007');
  const nueva = await r.restablecer();
  assert.notEqual(nueva, casa);
  assert.equal(r.casa.obtenerPrenda('HC-007').activo, true);
  nueva.agregarFavorito('HC-002');
  assert.deepEqual(new StorageService({ almacen }).cargar().datos.favoritos, { 'CLI-001': ['HC-002'] });
  casa.agregarFavorito('HC-003');                              // la instancia vieja ya no escribe
  assert.deepEqual(new StorageService({ almacen }).cargar().datos.favoritos, { 'CLI-001': ['HC-002'] });
});

test('SemillaService: HTTP 404, JSON inválido, red caída y éxito', async () => {
  const respuesta = (ok, cuerpo, status = 200) => ({ ok, status, json: async () => { if (cuerpo === undefined) throw new SyntaxError('x'); return cuerpo; } });
  await assert.rejects(new SemillaService({ fetchFn: async () => respuesta(false, [], 404) }).cargar(), /HTTP 404/);
  await assert.rejects(new SemillaService({ fetchFn: async () => respuesta(true, undefined) }).cargar(), /JSON válido/);
  await assert.rejects(new SemillaService({ fetchFn: async () => { throw new TypeError('Failed to fetch'); } }).cargar(), /No se pudo cargar/);
  const ok = await new SemillaService({ fetchFn: async () => respuesta(true, []) }).cargar();
  assert.deepEqual(Object.keys(ok), [...SemillaService.ENTIDADES]);
});

test('Repositorio.suscribir: avisa de cambios y de restablecer, y permite darse de baja', async () => {
  const { r } = repo(new AlmacenFalso());
  let n = 0;
  const baja = r.suscribir(() => n++);
  const { casa } = await r.iniciar();
  casa.agregarFavorito('HC-001');
  assert.equal(n, 1);
  await r.restablecer();
  assert.equal(n, 2);
  r.casa.agregarFavorito('HC-002');
  assert.equal(n, 3);
  baja();
  r.casa.agregarFavorito('HC-003');
  assert.equal(n, 3);
});
