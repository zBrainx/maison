import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { ErrorApi, pedirJson } from '../js/servicios/clienteHttp.js';
import { MonedaService, redondear2 } from '../js/servicios/MonedaService.js';
import { CacheTasas } from '../js/servicios/CacheTasas.js';
import { ConversionService } from '../js/servicios/ConversionService.js';
import { PaisesService } from '../js/servicios/PaisesService.js';
import { crearFetchSimulable } from '../js/servicios/SimuladorApi.js';
import { CasaDeModas } from '../js/modelo/CasaDeModas.js';
import { ErrorValidacion, ErrorIntegridad } from '../js/modelo/validaciones.js';
import { leerSemillas, AlmacenFalso } from './ayudas.mjs';

// En Node, AbortSignal.timeout no mantiene vivo el proceso: sin esto, una prueba que espera un timeout termina en vano.
const latido = setInterval(() => {}, 25);
after(() => clearInterval(latido));

const json = (cuerpo, status = 200) => new Response(JSON.stringify(cuerpo), { status, headers: { 'Content-Type': 'application/json' } });
const tasaOk = (quote = 'USD', rate = 0.055) => ({ date: '2026-12-04', base: 'MXN', quote, rate });
const fetchDe = (respuesta) => { const llamadas = []; const f = async (url, op) => { llamadas.push({ url, op }); return typeof respuesta === 'function' ? respuesta(url, op) : respuesta; }; f.llamadas = llamadas; return f; };
const sinRespuesta = (url, { signal }) => new Promise((_, rechazar) => {
  if (signal.aborted) { rechazar(signal.reason); return; }          // un fetch real rechaza de inmediato si la señal ya está cancelada
  signal.addEventListener('abort', () => rechazar(signal.reason), { once: true });
});
const tipoDe = async (promesa) => { try { await promesa; return 'sin-error'; } catch (e) { return e instanceof ErrorApi ? e.tipo : `otro:${e.name}`; } };
const AHORA = new Date('2026-12-06T12:00:00Z');

test('P09 MonedaService: tasa válida, URL de Frankfurter v2 y campos devueltos', async () => {
  const f = fetchDe(() => json(tasaOk('USD', 0.0547)));
  const s = new MonedaService({ fetchFn: f, ahora: () => AHORA });
  const t = await s.obtenerTasa('USD');
  assert.equal(f.llamadas[0].url, 'https://api.frankfurter.dev/v2/rate/MXN/USD');
  assert.equal(f.llamadas[0].op.headers.Accept, 'application/json');
  assert.deepEqual(t, { moneda: 'USD', tasa: 0.0547, fechaReferencia: '2026-12-04', fuente: 'Frankfurter (frankfurter.dev)', consultadaEn: '2026-12-06T12:00:00.000Z' });
});

test('MonedaService: URL configurable (se normaliza la barra final) y EUR', async () => {
  const f = fetchDe(() => json(tasaOk('EUR', 0.047)));
  const s = new MonedaService({ urlBase: 'https://espejo.ejemplo.com/api/v2///', fetchFn: f });
  assert.equal(s.urlBase, 'https://espejo.ejemplo.com/api/v2');
  assert.equal((await s.obtenerTasa('EUR')).moneda, 'EUR');
  assert.equal(f.llamadas[0].url, 'https://espejo.ejemplo.com/api/v2/rate/MXN/EUR');
});

test('MonedaService: solo USD y EUR; la moneda inválida no llega a la red', async () => {
  const f = fetchDe(() => json(tasaOk()));
  const s = new MonedaService({ fetchFn: f });
  for (const m of ['JPY', '', 'usd', undefined, 'MXN']) await assert.rejects(s.obtenerTasa(m), ErrorValidacion);
  assert.equal(f.llamadas.length, 0);
});

test('P09 errores HTTP 4xx y 5xx: mensaje legible con el detalle del servicio', async () => {
  for (const [status, cuerpo] of [[404, { message: 'not found' }], [422, { status: 422, message: 'invalid currency: ABC' }], [500, {}], [503, { message: 'Servicio no disponible' }]]) {
    const s = new MonedaService({ fetchFn: fetchDe(() => json(cuerpo, status)) });
    await assert.rejects(s.obtenerTasa('USD'), (e) => e instanceof ErrorApi && e.tipo === 'http' && e.status === status && e.message.includes(`HTTP ${status}`));
  }
  const s = new MonedaService({ fetchFn: fetchDe(() => json({ message: 'invalid currency: ABC' }, 422)) });
  await assert.rejects(s.obtenerTasa('USD'), /invalid currency: ABC/);
  const sinCuerpo = new MonedaService({ fetchFn: fetchDe(() => new Response('<html>502</html>', { status: 502 })) });
  await assert.rejects(sinCuerpo.obtenerTasa('USD'), (e) => e.tipo === 'http' && e.status === 502);
});

test('P09 JSON inválido, red caída/CORS, tiempo agotado y cancelación se distinguen', async () => {
  assert.equal(await tipoDe(new MonedaService({ fetchFn: fetchDe(() => new Response('{ roto', { status: 200 })) }).obtenerTasa('USD')), 'json');
  assert.equal(await tipoDe(new MonedaService({ fetchFn: async () => { throw new TypeError('Failed to fetch'); } }).obtenerTasa('USD')), 'red');
  assert.equal(await tipoDe(new MonedaService({ fetchFn: sinRespuesta, tiempoLimiteMs: 30 }).obtenerTasa('USD')), 'tiempo');
  const ctrl = new AbortController();
  const p = new MonedaService({ fetchFn: sinRespuesta }).obtenerTasa('USD', { signal: ctrl.signal });
  ctrl.abort();
  assert.equal(await tipoDe(p), 'cancelada');
  const yaCancelada = new AbortController(); yaCancelada.abort();
  assert.equal(await tipoDe(new MonedaService({ fetchFn: sinRespuesta }).obtenerTasa('USD', { signal: yaCancelada.signal })), 'cancelada');
});

test('tiempo límite: el mensaje indica los segundos configurados', async () => {
  const s = new MonedaService({ fetchFn: sinRespuesta, tiempoLimiteMs: 15000 });
  const ctrl = new AbortController();
  // con 15 s reales no esperamos: comprobamos el texto con un límite corto equivalente
  const corto = new MonedaService({ fetchFn: sinRespuesta, tiempoLimiteMs: 40 });
  await assert.rejects(corto.obtenerTasa('EUR'), (e) => e.tipo === 'tiempo' && /segundos/.test(e.message));
  assert.equal(s.urlBase.startsWith('https://'), true);
  ctrl.abort();
});

test('P09 datos incompletos o incoherentes se rechazan (nunca se inventa una tasa)', async () => {
  const casos = [
    [{ date: '2026-12-04', base: 'MXN', quote: 'USD' }, 'sin tasa'],
    [{ ...tasaOk(), rate: 0 }, 'tasa cero'], [{ ...tasaOk(), rate: -1 }, 'tasa negativa'], [{ ...tasaOk(), rate: '0.05' }, 'tasa en texto'],
    [{ ...tasaOk(), rate: null }, 'tasa nula'], [{ ...tasaOk(), rate: Infinity }, 'infinito'],
    [{ ...tasaOk('EUR') }, 'moneda de destino distinta'], [{ ...tasaOk(), base: 'EUR' }, 'base distinta'],
    [{ ...tasaOk(), date: '2026-13-45' }, 'fecha imposible'], [{ ...tasaOk(), date: undefined }, 'sin fecha'],
    [[tasaOk()], 'arreglo en lugar de objeto'], [null, 'null'], ['texto', 'texto'], [{}, 'objeto vacío'],
  ];
  for (const [cuerpo, motivo] of casos) {
    const s = new MonedaService({ fetchFn: fetchDe(() => json(cuerpo)) });
    assert.equal(await tipoDe(s.obtenerTasa('USD')), 'datos', motivo);
  }
  const mayus = new MonedaService({ fetchFn: fetchDe(() => json({ date: '2026-12-04', base: 'mxn', quote: 'usd', rate: 0.05 })) });
  assert.equal((await mayus.obtenerTasa('USD')).tasa, 0.05);   // mayúsculas/minúsculas no importan
});

test('conversión: total × tasa a dos decimales (incluye el ejemplo de $33,800)', () => {
  assert.equal(MonedaService.convertir(33800, 0.055), 1859);
  assert.equal(MonedaService.convertir(33800, 0.0547), 1848.86);
  assert.equal(MonedaService.convertir(32000, 0.0471), 1507.2);
  assert.equal(redondear2(1.005), 1.01);
  assert.equal(redondear2(0.1 + 0.2), 0.3);
});

test('CacheTasas: guarda solo registros válidos, sobrevive a datos corruptos y no mezcla con los de negocio', () => {
  const almacen = new AlmacenFalso();
  const c = new CacheTasas({ almacen });
  const t = { moneda: 'USD', tasa: 0.055, fechaReferencia: '2026-12-04', fuente: 'Frankfurter', consultadaEn: '2026-12-06T12:00:00.000Z' };
  assert.equal(c.obtener('USD'), null);
  assert.equal(c.guardar(t), true);
  assert.equal(new CacheTasas({ almacen }).obtener('USD').tasa, 0.055);                 // persiste
  assert.equal(almacen.getItem('maison-elegance-v1'), null);                              // clave distinta a la de negocio
  for (const malo of [{ ...t, tasa: 0 }, { ...t, moneda: 'JPY' }, { ...t, fechaReferencia: 'x' }, { ...t, fuente: '' }, { ...t, consultadaEn: 'no' }, null]) assert.equal(c.guardar(malo), false);
  almacen.setItem(CacheTasas.CLAVE, '{{{');
  assert.equal(new CacheTasas({ almacen }).obtener('USD'), null);                         // corrupto → null, sin lanzar
  almacen.setItem(CacheTasas.CLAVE, JSON.stringify({ version: 1, tasas: { EUR: { moneda: 'EUR', tasa: -3 } } }));
  assert.equal(new CacheTasas({ almacen }).obtener('EUR'), null);                         // registro inválido ignorado
  const lleno = new AlmacenFalso(); lleno.fallaAlGuardar = new Error('cuota');
  const enMemoria = new CacheTasas({ almacen: lleno });
  assert.equal(enMemoria.guardar(t), true);
  assert.equal(enMemoria.obtener('USD').tasa, 0.055);                                      // queda en memoria
  assert.equal(new CacheTasas({ almacen: null }).guardar(t), true);
});

const servicio = (fetchFn, almacen = new AlmacenFalso()) => new ConversionService({ moneda: new MonedaService({ fetchFn, ahora: () => AHORA, tiempoLimiteMs: 40 }), cache: new CacheTasas({ almacen }), ahora: () => AHORA });

test('P09 ConversionService: éxito devuelve la conversión y guarda la última tasa válida', async () => {
  const almacen = new AlmacenFalso();
  const r = await servicio(fetchDe(() => json(tasaOk('USD', 0.055))), almacen).convertir(33800, 'USD');
  assert.equal(r.estado, 'exito');
  assert.deepEqual(r.conversion, { moneda: 'USD', tasa: 0.055, resultado: 1859, fechaReferencia: '2026-12-04', fuente: 'Frankfurter (frankfurter.dev)', consultadaEn: '2026-12-06T12:00:00.000Z', esRespaldo: false });
  assert.equal(new CacheTasas({ almacen }).obtener('USD').tasa, 0.055);
});

test('P09 ConversionService: fallo con respaldo → lo ofrece con su antigüedad y origen, sin aplicarlo solo', async () => {
  const almacen = new AlmacenFalso();
  const antiguo = { moneda: 'EUR', tasa: 0.047, fechaReferencia: '2026-11-26', fuente: 'Frankfurter (frankfurter.dev)', consultadaEn: '2026-11-26T09:00:00.000Z' };
  new CacheTasas({ almacen }).guardar(antiguo);
  const s = servicio(fetchDe(() => json({ message: 'caído' }, 503)), almacen);
  const r = await s.convertir(32000, 'EUR');
  assert.equal(r.estado, 'error');
  assert.equal(r.error.tipo, 'http');
  assert.equal(r.respaldo.tasa, 0.047);
  assert.equal(r.respaldo.antiguedadDias, 10);
  const c = s.desdeRespaldo(32000, 'EUR');
  assert.deepEqual([c.esRespaldo, c.resultado, c.fechaReferencia, c.consultadaEn], [true, 1504, '2026-11-26', '2026-11-26T09:00:00.000Z']);
});

test('P09 ConversionService: fallo sin respaldo → sin conversión (nunca una tasa inventada)', async () => {
  const s = servicio(fetchDe(async () => { throw new TypeError('Failed to fetch'); }));
  const r = await s.convertir(33800, 'USD');
  assert.deepEqual([r.estado, r.error.tipo, r.respaldo], ['error', 'red', null]);
  assert.equal(s.desdeRespaldo(33800, 'USD'), null);
  const datosMalos = await servicio(fetchDe(() => json({ date: '2026-01-01' }))).convertir(100, 'USD');
  assert.equal(datosMalos.error.tipo, 'datos');
  assert.equal(datosMalos.respaldo, null);
});

test('ConversionService: una respuesta inválida no pisa la última tasa válida', async () => {
  const almacen = new AlmacenFalso();
  await servicio(fetchDe(() => json(tasaOk('USD', 0.055))), almacen).convertir(1000, 'USD');
  await servicio(fetchDe(() => json({ ...tasaOk('USD'), rate: -9 })), almacen).convertir(1000, 'USD');
  assert.equal(new CacheTasas({ almacen }).obtener('USD').tasa, 0.055);
});

test('ConversionService: cancelación no es un error y total inválido se rechaza', async () => {
  const ctrl = new AbortController();
  const s = new ConversionService({ moneda: new MonedaService({ fetchFn: sinRespuesta }), cache: new CacheTasas({ almacen: new AlmacenFalso() }) });
  const p = s.convertir(100, 'USD', { signal: ctrl.signal });
  ctrl.abort();
  assert.deepEqual(await p, { estado: 'cancelada' });
  for (const total of [0, -5, NaN, Infinity, '100', null]) await assert.rejects(s.convertir(total, 'USD'), ErrorValidacion);
});

test('PaisesService: normaliza, descarta incompletos, ordena y prefiere el nombre en español', async () => {
  const crudos = [
    { name: { common: 'Spain' }, cca2: 'ES', currencies: { EUR: { name: 'Euro' } }, translations: { spa: { common: 'España' } } },
    { name: { common: 'Mexico' }, cca2: 'MX', currencies: { MXN: {} } },
    { name: { common: 'Sin código' }, currencies: {} }, { cca2: 'ZZ' }, { name: { common: 'Mala' }, cca2: 'XYZ' }, null,
    { name: { common: 'Panama' }, cca2: 'PA', currencies: { PAB: {}, USD: {} } },
  ];
  const f = fetchDe(() => json(crudos));
  const r = await new PaisesService({ fetchFn: f }).listar();
  assert.equal(f.llamadas[0].url, 'https://restcountries.com/v3.1/all?fields=name,cca2,currencies,translations');
  assert.deepEqual(r.paises.map((p) => p.nombre), ['España', 'Mexico', 'Panama']);
  assert.deepEqual(r.paises[2].monedas, ['PAB', 'USD']);
  assert.equal(r.esRespaldo, false);
  await new PaisesService({ fetchFn: f }).listar();
});

test('PaisesService: se cachea el éxito; si falla la API usa el respaldo local etiquetado', async () => {
  let n = 0;
  const ok = new PaisesService({ fetchFn: async () => { n++; return json([{ name: { common: 'Chile' }, cca2: 'CL', currencies: { CLP: {} } }]); } });
  await ok.listar(); await ok.listar();
  assert.equal(n, 1);
  const local = [{ codigo: 'MX', nombre: 'México', monedas: ['MXN'] }];
  const s = new PaisesService({ fetchFn: fetchDe(() => json({ message: 'x' }, 500)), fetchLocal: fetchDe(() => json(local)) });
  const r = await s.listar();
  assert.deepEqual([r.esRespaldo, r.paises[0].nombre, /HTTP 500/.test(r.motivo)], [true, 'México', true]);
  const sinNada = new PaisesService({ fetchFn: fetchDe(() => json({}, 500)), fetchLocal: fetchDe(() => json({}, 404)) });
  await assert.rejects(sinNada.listar(), (e) => e instanceof ErrorApi && e.tipo === 'http' && e.status === 500);   // se informa el fallo original
  await assert.rejects(new PaisesService({ fetchFn: fetchDe(() => json({ no: 'lista' })), fetchLocal: fetchDe(() => json([])) }).listar(), ErrorApi);
});

test('PaisesService: la cancelación no activa el respaldo', async () => {
  const ctrl = new AbortController();
  const s = new PaisesService({ fetchFn: sinRespuesta, fetchLocal: fetchDe(() => json([{ codigo: 'MX', nombre: 'México', monedas: ['MXN'] }])) });
  const p = s.listar({ signal: ctrl.signal });
  ctrl.abort();
  assert.equal(await tipoDe(p), 'cancelada');
});

test('el respaldo local de países es válido y está ordenable', async () => {
  const { readFileSync } = await import('node:fs');
  const lista = JSON.parse(readFileSync(new URL('../datos/paises-respaldo.json', import.meta.url), 'utf8'));
  const n = PaisesService.normalizar(lista);
  assert.equal(n.length, lista.length);
  assert.ok(n.some((p) => p.codigo === 'MX' && p.monedas.includes('MXN')));
});

test('sugerirMoneda: euro y dólar se proponen; el resto explica la alternativa', () => {
  const s = PaisesService.sugerirMoneda;
  assert.equal(s({ nombre: 'España', monedas: ['EUR'] }).moneda, 'EUR');
  assert.equal(s({ nombre: 'Ecuador', monedas: ['USD'] }).moneda, 'USD');
  assert.equal(s({ nombre: 'Panamá', monedas: ['PAB', 'USD'] }).moneda, 'USD');
  const mx = s({ nombre: 'México', monedas: ['MXN'] });
  assert.deepEqual([mx.moneda, /ya está en MXN/.test(mx.mensaje)], [null, true]);
  assert.match(s({ nombre: 'Japón', monedas: ['JPY'] }).mensaje, /JPY.*no está disponible/);
  assert.match(s({ nombre: 'X', monedas: [] }).mensaje, /no disponible/);
  assert.deepEqual(s(null), { moneda: null, mensaje: '' });
});

test('SimuladorApi: cada modo produce el fallo esperado y sin modo usa el fetch real', async () => {
  const real = fetchDe(() => json(tasaOk()));
  const estado = { modo: '' };
  const f = crearFetchSimulable(estado, real);
  const servicio = () => new MonedaService({ fetchFn: f, tiempoLimiteMs: 40 });
  assert.equal((await servicio().obtenerTasa('USD')).moneda, 'USD');
  assert.equal(real.llamadas.length, 1);
  const esperado = { red: 'red', http503: 'http', json: 'json', incompleto: 'datos', tiempo: 'tiempo' };
  for (const [modo, tipo] of Object.entries(esperado)) { estado.modo = modo; assert.equal(await tipoDe(servicio().obtenerTasa('USD')), tipo, modo); }
  assert.equal(real.llamadas.length, 1);                                                   // nunca llegó a la red real
  estado.modo = '';
  assert.equal((await servicio().obtenerTasa('USD')).moneda, 'USD');                          // al quitar la simulación vuelve el fetch real
  assert.equal(real.llamadas.length, 2);
});

test('Cotizacion: la conversión guardada debe ser coherente con el total y conserva fecha de consulta', () => {
  const c = CasaDeModas.desdeJSON(leerSemillas());
  const conv = { moneda: 'USD', tasa: 0.055, resultado: 1859, fechaReferencia: '2026-12-04', fuente: 'Frankfurter (frankfurter.dev)', consultadaEn: '2026-12-06T12:00:00.000Z', esRespaldo: false };
  const g = c.guardarConversion('COT-001', conv);
  assert.deepEqual(g.conversion, conv);
  assert.throws(() => c.guardarConversion('COT-001', { ...conv, resultado: 1900 }), (e) => e instanceof ErrorValidacion && e.campo === 'resultado');
  assert.throws(() => c.guardarConversion('COT-001', { ...conv, tasa: 0 }), ErrorValidacion);
  assert.throws(() => c.guardarConversion('COT-001', { ...conv, moneda: 'JPY' }), ErrorValidacion);
  assert.throws(() => c.guardarConversion('COT-999', conv), ErrorIntegridad);
  assert.equal(c.obtenerCotizacion('COT-001').conversion.resultado, 1859);                  // sin cambios parciales
  const respaldo = c.guardarConversion('COT-001', { ...conv, esRespaldo: true, consultadaEn: '2026-11-26T09:00:00.000Z' });
  assert.equal(respaldo.conversion.esRespaldo, true);
  assert.equal(CasaDeModas.desdeJSON(JSON.parse(JSON.stringify(c))).obtenerCotizacion('COT-001').conversion.consultadaEn, '2026-11-26T09:00:00.000Z');
});
