import { Coleccion } from './Coleccion.js';
import { Cliente } from './Cliente.js';
import { Cita } from './Cita.js';
import { Cotizacion } from './Cotizacion.js';
import { Encargo } from './Encargo.js';
import { Tecnica, Evento, Articulo } from './contenido.js';
import { Prenda } from './Prenda.js';
import { crearPrenda } from './fabricaPrendas.js';
import { DIVISIONES, SERVICIOS } from './catalogo.js';
import { validarFecha, validarHorario } from './ReglasAgenda.js';
import { correo as validarCorreo, texto as validarTexto } from './validaciones.js';
import { ErrorDatos, ErrorIntegridad, ErrorValidacion, enLista, texto, rutaLocal, fechaISO, hoyLocalISO } from './validaciones.js';

const PREFIJO_PRENDA = Object.freeze({ Gala: 'HC', Novia: 'BR', XV: 'XV' });

/** Copia independiente: mutar el resultado nunca altera el estado interno. */
function clonar(obj) {
  return obj instanceof Prenda ? crearPrenda(obj.toJSON()) : obj.constructor.desdeJSON(obj.toJSON());
}

function cargarLista(lista, seccion, fabrica) {
  if (lista === undefined) return new Map();
  if (!Array.isArray(lista)) throw new ErrorDatos(`«${seccion}» debe ser una lista.`);
  const mapa = new Map();
  lista.forEach((item, i) => {
    let objeto;
    try { objeto = fabrica(item); } catch (e) { throw new ErrorDatos(`${seccion}[${i}]: ${e.message}`); }
    if (mapa.has(objeto.id)) throw new ErrorDatos(`${seccion}: identificador repetido «${objeto.id}».`);
    mapa.set(objeto.id, objeto);
  });
  return mapa;
}

/**
 * Fachada del dominio. Guarda colecciones privadas de registros, devuelve copias y centraliza
 * las reglas de integridad. Toda operación valida primero y muta después (sin cambios parciales).
 */
export class CasaDeModas {
  #identidad = null;
  #prendas; #colecciones; #clientes; #citas; #cotizaciones; #encargos; #tecnicas; #eventos; #articulos;
  #favoritos = new Map();   // clienteId → Set<prendaId>
  #perfilActivo = null;
  #secuencias = {};
  #escuchas = new Set();

  constructor(datos = {}) {
    if (datos === null || typeof datos !== 'object' || Array.isArray(datos)) {
      throw new ErrorDatos('El estado debe ser un objeto.');
    }
    this.#identidad = datos.identidad ? CasaDeModas.#validarIdentidad(datos.identidad) : null;
    this.#colecciones = cargarLista(datos.colecciones, 'colecciones', (d) => new Coleccion(d));
    this.#prendas = cargarLista(datos.prendas, 'prendas', crearPrenda);
    this.#clientes = cargarLista(datos.clientes, 'clientes', (d) => new Cliente(d));
    this.#citas = cargarLista(datos.citas, 'citas', (d) => new Cita(d));
    this.#cotizaciones = cargarLista(datos.cotizaciones, 'cotizaciones', (d) => new Cotizacion(d));
    this.#encargos = cargarLista(datos.encargos, 'encargos', (d) => new Encargo(d));
    this.#tecnicas = cargarLista(datos.tecnicas, 'tecnicas', (d) => new Tecnica(d));
    this.#eventos = cargarLista(datos.eventos, 'eventos', (d) => new Evento(d));
    this.#articulos = cargarLista(datos.articulos, 'articulos', (d) => new Articulo(d));
    this.#verificarReferencias();
    this.#cargarFavoritos(datos.favoritos ?? {});
    this.#perfilActivo = datos.perfilActivo && this.#clientes.has(datos.perfilActivo)
      ? datos.perfilActivo : ([...this.#clientes.keys()][0] ?? null);
    this.#calcularSecuencias(datos.secuencias);
  }

  static desdeJSON(datos) { return new CasaDeModas(datos); }

  static #validarIdentidad(i) {
    try {
      return Object.freeze({
        nombre: texto(i.nombre, 'nombre'), lema: texto(i.lema, 'lema', { max: 160 }),
        historia: texto(i.historia, 'historia', { max: 1500 }), filosofia: texto(i.filosofia, 'filosofia', { max: 1500 }),
        directorCreativo: texto(i.directorCreativo, 'directorCreativo'), imagenPrincipal: rutaLocal(i.imagenPrincipal, 'imagenPrincipal'),
      });
    } catch (e) { throw new ErrorDatos(`identidad: ${e.message}`); }
  }

  // ---------- Verificación de referencias (carga) ----------
  #verificarReferencias() {
    const falla = (m) => { throw new ErrorDatos(m); };
    for (const p of this.#prendas.values()) {
      const col = this.#colecciones.get(p.coleccionId);
      if (!col) falla(`La prenda ${p.id} referencia una colección inexistente (${p.coleccionId}).`);
      if (col.division !== p.division) falla(`La prenda ${p.id} pertenece a una colección de otra división.`);
    }
    for (const c of this.#citas.values()) {
      if (!this.#clientes.has(c.clienteId)) falla(`La cita ${c.id} referencia un cliente inexistente.`);
      if (c.prendaId && !this.#prendas.has(c.prendaId)) falla(`La cita ${c.id} referencia una prenda inexistente.`);
      if (c.cotizacionId && !this.#cotizaciones.has(c.cotizacionId)) falla(`La cita ${c.id} referencia una cotización inexistente.`);
    }
    for (const q of this.#cotizaciones.values()) {
      if (q.clienteId && !this.#clientes.has(q.clienteId)) falla(`La cotización ${q.id} referencia un cliente inexistente.`);
      if (q.prendaId && !this.#prendas.has(q.prendaId)) falla(`La cotización ${q.id} referencia una prenda inexistente.`);
    }
    const usadas = new Set();
    for (const e of this.#encargos.values()) {
      if (!this.#clientes.has(e.clienteId)) falla(`El encargo ${e.id} referencia un cliente inexistente.`);
      if (!this.#cotizaciones.has(e.cotizacionId)) falla(`El encargo ${e.id} referencia una cotización inexistente.`);
      if (usadas.has(e.cotizacionId)) falla(`La cotización ${e.cotizacionId} tiene más de un encargo.`);
      usadas.add(e.cotizacionId);
    }
    for (const t of this.#tecnicas.values()) {
      t.disenoIds.forEach((id) => { if (!this.#prendas.has(id)) falla(`La técnica ${t.id} referencia un diseño inexistente (${id}).`); });
    }
    for (const ev of this.#eventos.values()) {
      if (!this.#colecciones.has(ev.coleccionId)) falla(`El evento ${ev.id} referencia una colección inexistente.`);
      ev.disenoIds.forEach((id) => { if (!this.#prendas.has(id)) falla(`El evento ${ev.id} referencia un diseño inexistente (${id}).`); });
    }
  }

  #cargarFavoritos(favoritos) {
    if (typeof favoritos !== 'object' || favoritos === null || Array.isArray(favoritos)) {
      throw new ErrorDatos('«favoritos» debe ser un objeto.');
    }
    for (const [clienteId, ids] of Object.entries(favoritos)) {
      if (!this.#clientes.has(clienteId)) throw new ErrorDatos(`Favoritos: cliente inexistente (${clienteId}).`);
      if (!Array.isArray(ids)) throw new ErrorDatos(`Favoritos de ${clienteId} debe ser una lista.`);
      ids.forEach((id) => { if (!this.#prendas.has(id)) throw new ErrorDatos(`Favoritos: prenda inexistente (${id}).`); });
      this.#favoritos.set(clienteId, new Set(ids));
    }
  }

  /** La secuencia nunca retrocede: se toma el mayor entre lo guardado y los identificadores existentes. */
  #calcularSecuencias(guardadas = {}) {
    const todas = [this.#prendas, this.#colecciones, this.#clientes, this.#citas, this.#cotizaciones, this.#encargos, this.#tecnicas, this.#eventos, this.#articulos];
    const seq = { ...guardadas };
    for (const mapa of todas) {
      for (const id of mapa.keys()) {
        const m = /^([A-Z]+)-(\d+)$/.exec(id);
        if (m) seq[m[1]] = Math.max(seq[m[1]] ?? 0, Number(m[2]));
      }
    }
    this.#secuencias = seq;
  }

  #reservarId(prefijo) {
    const n = (this.#secuencias[prefijo] ?? 0) + 1;
    return { id: `${prefijo}-${String(n).padStart(3, '0')}`, confirmar: () => { this.#secuencias[prefijo] = n; } };
  }

  // ---------- Suscripción a cambios (autoguardado) ----------
  suscribir(escucha) { this.#escuchas.add(escucha); return () => this.#escuchas.delete(escucha); }
  #cambio() { this.#escuchas.forEach((e) => e()); }

  // ---------- Consultas (siempre devuelven copias) ----------
  get identidad() { return this.#identidad ? { ...this.#identidad } : null; }

  prendas({ soloActivas = false, division = null, coleccionId = null } = {}) {
    return [...this.#prendas.values()]
      .filter((p) => (!soloActivas || p.activo) && (!division || p.division === division) && (!coleccionId || p.coleccionId === coleccionId))
      .map(clonar);
  }
  obtenerPrenda(id) { const p = this.#prendas.get(id); return p ? clonar(p) : null; }

  colecciones({ soloActivas = false, division = null } = {}) {
    return [...this.#colecciones.values()].filter((c) => (!soloActivas || c.activo) && (!division || c.division === division)).map(clonar);
  }
  obtenerColeccion(id) { const c = this.#colecciones.get(id); return c ? clonar(c) : null; }
  prendasActivasDe(coleccionId) { return [...this.#prendas.values()].filter((p) => p.coleccionId === coleccionId && p.activo).length; }

  clientes() { return [...this.#clientes.values()].map(clonar); }
  obtenerCliente(id) { const c = this.#clientes.get(id); return c ? clonar(c) : null; }
  buscarClientePorCorreo(correo) {
    const clave = String(correo ?? '').trim().toLowerCase();
    const c = [...this.#clientes.values()].find((x) => x.claveCorreo === clave);
    return c ? clonar(c) : null;
  }

  citas() { return [...this.#citas.values()].map(clonar); }
  cotizaciones() { return [...this.#cotizaciones.values()].map(clonar); }
  encargos() { return [...this.#encargos.values()].map(clonar); }
  /** Registros de un cliente (Mi Maison): cada perfil solo ve lo suyo. */
  citasDe(clienteId = this.#perfilActivo) { return this.citas().filter((c) => c.clienteId === clienteId); }
  cotizacionesDe(clienteId = this.#perfilActivo) { return this.cotizaciones().filter((c) => c.clienteId === clienteId); }
  encargosDe(clienteId = this.#perfilActivo) { return this.encargos().filter((e) => e.clienteId === clienteId); }
  tecnicas() { return [...this.#tecnicas.values()].map(clonar); }
  eventos() { return [...this.#eventos.values()].map(clonar); }
  articulos() { return [...this.#articulos.values()].map(clonar); }

  /** Indicadores calculados a partir de los registros (nunca almacenados). */
  indicadores() {
    return {
      prendasActivas: [...this.#prendas.values()].filter((p) => p.activo).length,
      coleccionesActivas: [...this.#colecciones.values()].filter((c) => c.activo).length,
      citasPendientes: [...this.#citas.values()].filter((c) => c.estado === 'Pendiente').length,
      encargosEnProceso: [...this.#encargos.values()].filter((e) => !e.entregado).length,
    };
  }

  conteos() {
    return {
      prendas: this.#prendas.size, colecciones: this.#colecciones.size, clientes: this.#clientes.size,
      citas: this.#citas.size, cotizaciones: this.#cotizaciones.size, encargos: this.#encargos.size,
      tecnicas: this.#tecnicas.size, eventos: this.#eventos.size, articulos: this.#articulos.size,
    };
  }

  // ---------- Prendas ----------
  registrarPrenda(datos) {
    const division = enLista(datos?.division, DIVISIONES, 'division');
    const reserva = datos.id ? null : this.#reservarId(PREFIJO_PRENDA[division]);
    const id = reserva ? reserva.id : datos.id;
    if (this.#prendas.has(id)) throw new ErrorIntegridad(`El código ${id} ya existe.`, 'id');
    const nueva = crearPrenda({ ...datos, id });
    this.#validarPrendaContraColeccion(nueva);
    this.#prendas.set(id, nueva);
    reserva?.confirmar();
    this.#cambio();
    return clonar(nueva);
  }

  actualizarPrenda(id, cambios) {
    const actual = this.#prendaOError(id);
    if (cambios.division !== undefined && cambios.division !== actual.division) {
      throw new ErrorIntegridad('La división de una prenda no puede cambiar.', 'division');
    }
    if (cambios.id !== undefined && cambios.id !== id) throw new ErrorIntegridad('El código de una prenda no puede cambiar.');
    const candidata = crearPrenda({ ...actual.toJSON(), ...cambios, id });
    this.#validarPrendaContraColeccion(candidata);
    this.#prendas.set(id, candidata);
    this.#cambio();
    return clonar(candidata);
  }

  desactivarPrenda(id) { return this.actualizarPrenda(id, { activo: false }); }

  /** Elimina físicamente solo si nada la referencia; si no, lanza ErrorIntegridad. */
  eliminarPrenda(id) {
    this.#prendaOError(id);
    const refs = this.referenciasDePrenda(id);
    const total = Object.values(refs).reduce((a, b) => a + b, 0);
    if (total > 0) {
      throw new ErrorIntegridad(`No se puede eliminar ${id}: tiene referencias (${Object.entries(refs).filter(([, n]) => n).map(([k, n]) => `${k}: ${n}`).join(', ')}). Desactívala en su lugar.`);
    }
    this.#prendas.delete(id);
    this.#cambio();
  }

  /** Elimina si es posible; de lo contrario desactiva. Devuelve 'eliminada' o 'desactivada'. */
  retirarPrenda(id) {
    const refs = this.referenciasDePrenda(id);
    if (Object.values(refs).some((n) => n > 0)) { this.desactivarPrenda(id); return 'desactivada'; }
    this.eliminarPrenda(id);
    return 'eliminada';
  }

  referenciasDePrenda(id) {
    return {
      citas: [...this.#citas.values()].filter((c) => c.prendaId === id).length,
      cotizaciones: [...this.#cotizaciones.values()].filter((q) => q.prendaId === id).length,
      tecnicas: [...this.#tecnicas.values()].filter((t) => t.disenoIds.includes(id)).length,
      eventos: [...this.#eventos.values()].filter((e) => e.disenoIds.includes(id)).length,
      favoritos: [...this.#favoritos.values()].filter((s) => s.has(id)).length,
    };
  }

  #prendaOError(id) {
    const p = this.#prendas.get(id);
    if (!p) throw new ErrorIntegridad(`La prenda ${id} no existe.`);
    return p;
  }

  #validarPrendaContraColeccion(prenda) {
    const col = this.#colecciones.get(prenda.coleccionId);
    if (!col) throw new ErrorIntegridad(`La colección ${prenda.coleccionId} no existe.`, 'coleccionId');
    if (col.division !== prenda.division) throw new ErrorIntegridad('La colección pertenece a otra división.', 'coleccionId');
    if (prenda.activo && !col.activo) throw new ErrorIntegridad('No se puede activar una prenda en una colección inactiva.', 'activo');
  }

  // ---------- Colecciones ----------
  registrarColeccion(datos) {
    const reserva = datos.id ? null : this.#reservarId('COL');
    const id = reserva ? reserva.id : datos.id;
    if (this.#colecciones.has(id)) throw new ErrorIntegridad(`La colección ${id} ya existe.`, 'id');
    const nueva = new Coleccion({ ...datos, id });
    this.#colecciones.set(id, nueva);
    reserva?.confirmar();
    this.#cambio();
    return clonar(nueva);
  }

  actualizarColeccion(id, cambios) {
    const actual = this.#coleccionOError(id);
    if (cambios.id !== undefined && cambios.id !== id) throw new ErrorIntegridad('El identificador no puede cambiar.');
    const candidata = new Coleccion({ ...actual.toJSON(), ...cambios, id });
    const prendas = [...this.#prendas.values()].filter((p) => p.coleccionId === id);
    if (candidata.division !== actual.division && prendas.length) {
      throw new ErrorIntegridad('No se puede cambiar la división: la colección tiene prendas asociadas.', 'division');
    }
    if (actual.activo && !candidata.activo && prendas.some((p) => p.activo)) {
      throw new ErrorIntegridad('No se puede desactivar: tiene prendas activas. Reasígnalas o desactívalas primero.', 'activo');
    }
    this.#colecciones.set(id, candidata);
    this.#cambio();
    return clonar(candidata);
  }

  eliminarColeccion(id) {
    this.#coleccionOError(id);
    if ([...this.#prendas.values()].some((p) => p.coleccionId === id)) {
      throw new ErrorIntegridad('No se puede eliminar: la colección tiene prendas asociadas.');
    }
    if ([...this.#eventos.values()].some((e) => e.coleccionId === id)) {
      throw new ErrorIntegridad('No se puede eliminar: la colección está referenciada por un evento.');
    }
    this.#colecciones.delete(id);
    this.#cambio();
  }

  #coleccionOError(id) {
    const c = this.#colecciones.get(id);
    if (!c) throw new ErrorIntegridad(`La colección ${id} no existe.`);
    return c;
  }

  // ---------- Clientes ----------
  registrarCliente(datos) {
    const reserva = datos.id ? null : this.#reservarId('CLI');
    const id = reserva ? reserva.id : datos.id;
    if (this.#clientes.has(id)) throw new ErrorIntegridad(`El cliente ${id} ya existe.`, 'id');
    const nuevo = new Cliente({ ...datos, id });
    this.#exigirCorreoUnico(nuevo.claveCorreo, id);
    this.#clientes.set(id, nuevo);
    reserva?.confirmar();
    if (!this.#perfilActivo) this.#perfilActivo = id;
    this.#cambio();
    return clonar(nuevo);
  }

  actualizarCliente(id, cambios) {
    const actual = this.#clientes.get(id);
    if (!actual) throw new ErrorIntegridad(`El cliente ${id} no existe.`);
    const candidato = new Cliente({ ...actual.toJSON(), ...cambios, id });
    this.#exigirCorreoUnico(candidato.claveCorreo, id);
    this.#clientes.set(id, candidato);
    this.#cambio();
    return clonar(candidato);
  }

  eliminarCliente(id) {
    if (!this.#clientes.has(id)) throw new ErrorIntegridad(`El cliente ${id} no existe.`);
    const tieneHistorial = [...this.#citas.values()].some((c) => c.clienteId === id)
      || [...this.#encargos.values()].some((e) => e.clienteId === id)
      || [...this.#cotizaciones.values()].some((q) => q.clienteId === id);
    if (tieneHistorial) throw new ErrorIntegridad('No se puede eliminar un cliente con citas, cotizaciones o encargos.');
    this.#clientes.delete(id);
    this.#favoritos.delete(id);
    if (this.#perfilActivo === id) this.#perfilActivo = [...this.#clientes.keys()][0] ?? null;
    this.#cambio();
  }

  #exigirCorreoUnico(clave, idPropio) {
    const repetido = [...this.#clientes.values()].find((c) => c.claveCorreo === clave && c.id !== idPropio);
    if (repetido) throw new ErrorIntegridad('Ya existe un cliente con ese correo.', 'correo');
  }

  // ---------- Perfil activo y favoritos ----------
  get perfilActivo() { return this.#perfilActivo; }

  seleccionarPerfil(clienteId) {
    if (!this.#clientes.has(clienteId)) throw new ErrorIntegridad('El perfil no existe.');
    this.#perfilActivo = clienteId;
    this.#cambio();
  }

  /** Ids de favoritos del cliente que siguen activos (los inactivos no se muestran ni cuentan). */
  favoritosDe(clienteId = this.#perfilActivo) {
    return [...(this.#favoritos.get(clienteId) ?? [])].filter((id) => this.#prendas.get(id)?.activo);
  }

  /** Devuelve true si se agregó; false si ya estaba (sin duplicados). */
  agregarFavorito(prendaId, clienteId = this.#perfilActivo) {
    if (!this.#clientes.has(clienteId)) throw new ErrorIntegridad('No hay un perfil activo.');
    if (!this.#prendas.get(prendaId)?.activo) throw new ErrorIntegridad('Solo se pueden guardar diseños activos.');
    const set = this.#favoritos.get(clienteId) ?? new Set();
    if (set.has(prendaId)) return false;
    set.add(prendaId);
    this.#favoritos.set(clienteId, set);
    this.#cambio();
    return true;
  }

  quitarFavorito(prendaId, clienteId = this.#perfilActivo) {
    const quitado = this.#favoritos.get(clienteId)?.delete(prendaId) ?? false;
    if (quitado) this.#cambio();
    return quitado;
  }

  // ---------- Ayudantes genéricos de alta, edición y baja ----------
  #registrarEn(mapa, Clase, prefijo, datos, verificar) {
    const reserva = datos.id ? null : this.#reservarId(prefijo);
    const id = reserva ? reserva.id : datos.id;
    if (mapa.has(id)) throw new ErrorIntegridad(`El identificador ${id} ya existe.`, 'id');
    const nuevo = new Clase({ ...datos, id });
    verificar?.(nuevo);
    mapa.set(id, nuevo);
    reserva?.confirmar();
    this.#cambio();
    return clonar(nuevo);
  }

  #actualizarEn(mapa, Clase, id, cambios, verificar, nombre) {
    const actual = mapa.get(id);
    if (!actual) throw new ErrorIntegridad(`${nombre} ${id} no existe.`);
    if (cambios.id !== undefined && cambios.id !== id) throw new ErrorIntegridad('El identificador no puede cambiar.', 'id');
    const candidato = new Clase({ ...actual.toJSON(), ...cambios, id });
    verificar?.(candidato);
    mapa.set(id, candidato);
    this.#cambio();
    return clonar(candidato);
  }

  #eliminarDe(mapa, id, nombre) {
    if (!mapa.has(id)) throw new ErrorIntegridad(`${nombre} ${id} no existe.`);
    mapa.delete(id);
    this.#cambio();
  }

  // ---------- Contenido editorial: técnicas, eventos y artículos ----------
  #verificarDisenos(ids) {
    for (const id of ids) if (!this.#prendas.has(id)) throw new ErrorIntegridad(`El diseño ${id} no existe.`, 'disenoIds');
  }
  #verificarEvento(evento) {
    if (!this.#colecciones.has(evento.coleccionId)) throw new ErrorIntegridad(`La colección ${evento.coleccionId} no existe.`, 'coleccionId');
    this.#verificarDisenos(evento.disenoIds);
  }

  registrarTecnica(datos) { return this.#registrarEn(this.#tecnicas, Tecnica, 'TEC', datos, (t) => this.#verificarDisenos(t.disenoIds)); }
  actualizarTecnica(id, cambios) { return this.#actualizarEn(this.#tecnicas, Tecnica, id, cambios, (t) => this.#verificarDisenos(t.disenoIds), 'La técnica'); }
  eliminarTecnica(id) { this.#eliminarDe(this.#tecnicas, id, 'La técnica'); }

  registrarEvento(datos) { return this.#registrarEn(this.#eventos, Evento, 'EVT', datos, (e) => this.#verificarEvento(e)); }
  actualizarEvento(id, cambios) { return this.#actualizarEn(this.#eventos, Evento, id, cambios, (e) => this.#verificarEvento(e), 'El evento'); }
  eliminarEvento(id) { this.#eliminarDe(this.#eventos, id, 'El evento'); }

  registrarArticulo(datos) { return this.#registrarEn(this.#articulos, Articulo, 'ART', datos); }
  actualizarArticulo(id, cambios) { return this.#actualizarEn(this.#articulos, Articulo, id, cambios, null, 'El artículo'); }
  eliminarArticulo(id) { this.#eliminarDe(this.#articulos, id, 'El artículo'); }

  // ---------- Citas (el alta con reglas de agenda llega en la etapa 8) ----------
  obtenerCita(id) { const c = this.#citas.get(id); return c ? clonar(c) : null; }

  #citaOError(id) {
    const c = this.#citas.get(id);
    if (!c) throw new ErrorIntegridad(`La cita ${id} no existe.`);
    return c;
  }

  /** Confirma una cita pendiente y futura. No admite dos citas activas en el mismo horario. */
  confirmarCita(id, ahora = new Date()) {
    const cita = this.#citaOError(id);
    const choque = [...this.#citas.values()].find((c) => c.id !== id && c.esActiva && c.fecha === cita.fecha && c.hora === cita.hora);
    if (choque) throw new ErrorIntegridad(`Ya existe otra cita activa (${choque.id}) en ese horario.`);
    cita.confirmar(ahora);
    this.#cambio();
  }

  /** Horas ya ocupadas por citas activas en una fecha. */
  horasOcupadas(fecha) { return [...this.#citas.values()].filter((c) => c.esActiva && c.fecha === fecha).map((c) => c.hora); }

  /**
   * Devuelve TODOS los errores de una solicitud de cita, por campo ({} si es válida).
   * datos: { nombre, correo, telefono, servicio, fecha, hora, division, prendaId, cotizacionId, observaciones }
   */
  diagnosticarCita(datos, ahora = new Date()) {
    const errores = {};
    const probar = (campo, fn) => { try { fn(); } catch (e) { errores[campo] = e.message; } };
    probar('nombre', () => validarTexto(datos?.nombre, 'nombre', { max: 100 }));
    probar('correo', () => validarCorreo(datos?.correo, 'correo'));
    if (datos?.telefono && String(datos.telefono).trim().length > 20) errores.telefono = 'El teléfono admite máximo 20 caracteres.';
    if (!SERVICIOS.includes(datos?.servicio)) errores.servicio = 'Elige un servicio.';
    if (!DIVISIONES.includes(datos?.division)) errores.division = 'Elige una división.';
    if ((datos?.observaciones ?? '').length > 500) errores.observaciones = 'Las observaciones admiten máximo 500 caracteres.';
    const errFecha = validarFecha(datos?.fecha, ahora);
    if (errFecha) errores.fecha = errFecha;
    if (!errFecha) {
      if (!datos?.hora) errores.hora = 'Elige una hora.';
      else {
        const errHora = validarHorario(datos.fecha, datos.hora, ahora);
        if (errHora) errores.hora = errHora;
        else if (this.horasOcupadas(datos.fecha).includes(datos.hora)) errores.hora = 'Ese horario ya está ocupado. Elige otro.';
      }
    }
    if (datos?.prendaId) {
      const p = this.#prendas.get(datos.prendaId);
      if (!p || !p.activo) errores.prendaId = 'El diseño elegido no está disponible.';
      else if (DIVISIONES.includes(datos.division) && p.division !== datos.division) errores.prendaId = `El diseño pertenece a la división ${p.division}.`;
    }
    if (datos?.cotizacionId) {
      const q = this.#cotizaciones.get(datos.cotizacionId);
      if (!q) errores.cotizacionId = 'La cotización elegida no existe.';
      else if (q.clienteId && datos.clienteId && q.clienteId !== datos.clienteId) errores.cotizacionId = 'Esa cotización pertenece a otro cliente.';
    }
    return errores;
  }

  /**
   * Alta atómica de una cita (estado Pendiente). Reutiliza al cliente por correo (sin distinguir
   * mayúsculas); si el nombre o teléfono difieren solo los sobrescribe con `actualizarCliente: true`.
   * Devuelve { cita, cliente, clienteCreado }.
   */
  registrarCita(datos, { ahora = new Date(), actualizarCliente = false } = {}) {
    const existente = this.buscarClientePorCorreo(datos?.correo);
    const errores = this.diagnosticarCita({ ...datos, clienteId: existente?.id }, ahora);
    const campo = Object.keys(errores)[0];
    if (campo) throw new ErrorIntegridad(errores[campo], campo);
    const reservaCita = this.#reservarId('CIT');
    let reservaCli = null; let cliente;
    let clienteNuevo = null;
    if (existente) {
      cliente = existente;
      if (actualizarCliente) {
        const cambios = { nombre: datos.nombre };
        if (datos.telefono) cambios.telefono = datos.telefono;
        clienteNuevo = new Cliente({ ...existente.toJSON(), ...cambios });
      }
    } else {
      reservaCli = this.#reservarId('CLI');
      clienteNuevo = new Cliente({ id: reservaCli.id, nombre: datos.nombre, correo: datos.correo, telefono: datos.telefono ?? '' });
    }
    const cita = new Cita({
      id: reservaCita.id, clienteId: (clienteNuevo ?? cliente).id, servicio: datos.servicio, fecha: datos.fecha, hora: datos.hora,
      division: datos.division, prendaId: datos.prendaId || null, cotizacionId: datos.cotizacionId || null,
      observaciones: datos.observaciones ?? '', estado: 'Pendiente', fechaRegistro: ahora.toISOString(),
    });
    // Todo validado: ahora se muta.
    if (clienteNuevo) { this.#clientes.set(clienteNuevo.id, clienteNuevo); reservaCli?.confirmar(); cliente = clienteNuevo; }
    if (!this.#perfilActivo) this.#perfilActivo = cliente.id;
    this.#citas.set(cita.id, cita);
    reservaCita.confirmar();
    this.#cambio();
    return { cita: clonar(cita), cliente: clonar(cliente), clienteCreado: Boolean(reservaCli) };
  }

  cancelarCita(id) { this.#citaOError(id).cancelar(); this.#cambio(); }

  marcarCitaRealizada(id, ahora = new Date()) { this.#citaOError(id).marcarRealizada(ahora); this.#cambio(); }

  // ---------- Cotizaciones y encargos ----------
  /**
   * Guarda una cotización con COPIA de la configuración y del desglose (los cambios posteriores del
   * catálogo no la alteran). Una cotización no es un pedido ni un pago. El total debe coincidir con el desglose.
   */
  registrarCotizacion({ configuracion, desglose, totalMXN, clienteId = this.#perfilActivo, conversion = null }, hoy = hoyLocalISO()) {
    if (configuracion?.prendaId && !this.#prendas.has(configuracion.prendaId)) throw new ErrorIntegridad(`El diseño ${configuracion.prendaId} no existe.`, 'prendaId');
    if (clienteId && !this.#clientes.has(clienteId)) throw new ErrorIntegridad(`El cliente ${clienteId} no existe.`, 'clienteId');
    const reserva = this.#reservarId('COT');
    const cotizacion = new Cotizacion({
      id: reserva.id, configuracion: { ...configuracion, id: reserva.id.replace('COT-', 'CFG-') },
      desglose, totalMXN, fecha: hoy, clienteId: clienteId ?? null, conversion,
    });
    this.#cotizaciones.set(cotizacion.id, cotizacion);
    reserva.confirmar();
    this.#cambio();
    return clonar(cotizacion);
  }

  /** Guarda (o reemplaza) la conversión de moneda de una cotización ya registrada. Valida coherencia con el total. */
  guardarConversion(id, conversion) {
    const c = this.#cotizaciones.get(id);
    if (!c) throw new ErrorIntegridad(`La cotización ${id} no existe.`);
    c.registrarConversion(conversion);
    this.#cambio();
    return clonar(c);
  }

  obtenerCotizacion(id) { const c = this.#cotizaciones.get(id); return c ? clonar(c) : null; }
  encargoDeCotizacion(cotizacionId) {
    const e = [...this.#encargos.values()].find((x) => x.cotizacionId === cotizacionId);
    return e ? clonar(e) : null;
  }

  /** Una cotización solo se elimina si ningún encargo ni cita la referencia. */
  eliminarCotizacion(id) {
    if (!this.#cotizaciones.has(id)) throw new ErrorIntegridad(`La cotización ${id} no existe.`);
    if ([...this.#encargos.values()].some((e) => e.cotizacionId === id)) throw new ErrorIntegridad('No se puede eliminar: la cotización está vinculada a un encargo.');
    if ([...this.#citas.values()].some((c) => c.cotizacionId === id)) throw new ErrorIntegridad('No se puede eliminar: una cita referencia esta cotización.');
    this.#cotizaciones.delete(id);
    this.#cambio();
  }

  obtenerEncargo(id) { const e = this.#encargos.get(id); return e ? clonar(e) : null; }

  /** Devuelve TODOS los errores de un alta de encargo, por campo ({} si es válido). */
  diagnosticarEncargo(datos, hoy = hoyLocalISO()) {
    const errores = {};
    if (!this.#clientes.has(datos?.clienteId)) errores.clienteId = 'Selecciona un cliente existente.';
    if (!this.#cotizaciones.has(datos?.cotizacionId)) errores.cotizacionId = 'Selecciona una cotización guardada.';
    else if ([...this.#encargos.values()].some((e) => e.cotizacionId === datos.cotizacionId)) errores.cotizacionId = 'Esa cotización ya tiene un encargo (máximo uno por cotización).';
    try {
      if (fechaISO(datos?.fechaEstimada, 'fechaEstimada') < hoy) errores.fechaEstimada = 'La fecha estimada no puede ser pasada.';
    } catch (e) { errores.fechaEstimada = e.message; }
    return errores;
  }

  crearEncargo(datos, hoy = hoyLocalISO()) {
    const errores = this.diagnosticarEncargo(datos, hoy);
    const campo = Object.keys(errores)[0];
    if (campo) throw new ErrorIntegridad(errores[campo], campo);
    const reserva = this.#reservarId('ENC');
    const nuevo = new Encargo({ id: reserva.id, clienteId: datos.clienteId, cotizacionId: datos.cotizacionId, fechaEstimada: datos.fechaEstimada });
    this.#encargos.set(nuevo.id, nuevo);
    reserva.confirmar();
    this.#cambio();
    return clonar(nuevo);
  }

  /** Avanza una sola etapa y registra la fecha. Entrega es terminal. */
  avanzarEncargo(id, fecha = hoyLocalISO()) {
    const e = this.#encargos.get(id);
    if (!e) throw new ErrorIntegridad(`El encargo ${id} no existe.`);
    e.avanzar(fecha);
    this.#cambio();
    return clonar(e);
  }

  // ---------- Serialización explícita ----------
  toJSON() {
    const lista = (mapa) => [...mapa.values()].map((o) => o.toJSON());
    return {
      identidad: this.identidad,
      colecciones: lista(this.#colecciones), prendas: lista(this.#prendas), clientes: lista(this.#clientes),
      citas: lista(this.#citas), cotizaciones: lista(this.#cotizaciones), encargos: lista(this.#encargos),
      tecnicas: lista(this.#tecnicas), eventos: lista(this.#eventos), articulos: lista(this.#articulos),
      favoritos: Object.fromEntries([...this.#favoritos].map(([k, s]) => [k, [...s]])),
      perfilActivo: this.#perfilActivo, secuencias: { ...this.#secuencias },
    };
  }
}

export { ErrorValidacion };
