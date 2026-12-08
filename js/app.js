import { EstadoAplicacion } from './core/EstadoAplicacion.js';
import { GestorVistas } from './core/GestorVistas.js';
import { RUTAS_PUBLICAS, RUTAS_BACKSTAGE } from './core/rutas.js';
import { MenuLateral } from './componentes/MenuLateral.js';
import { VistaMaison } from './vistas/VistaMaison.js';
import { VistaColecciones } from './vistas/VistaColecciones.js';
import { VistaColeccion } from './vistas/VistaColeccion.js';
import { VistaCatalogo } from './vistas/VistaCatalogo.js';
import { VistaFicha } from './vistas/VistaFicha.js';
import { VistaAtelier } from './vistas/VistaAtelier.js';
import { VistaSavoirFaire } from './vistas/VistaSavoirFaire.js';
import { VistaTecnica } from './vistas/VistaTecnica.js';
import { VistaRunway } from './vistas/VistaRunway.js';
import { VistaEvento } from './vistas/VistaEvento.js';
import { VistaJournal } from './vistas/VistaJournal.js';
import { VistaArticulo } from './vistas/VistaArticulo.js';
import { VistaSalon } from './vistas/VistaSalon.js';
import { VistaMiMaison } from './vistas/VistaMiMaison.js';
import { VistaBsPanel } from './vistas/backstage/VistaBsPanel.js';
import { VistaBsCrud } from './vistas/backstage/VistaBsCrud.js';
import { VistaBsContenido } from './vistas/backstage/VistaBsContenido.js';
import { VistaBsEncargos } from './vistas/backstage/VistaBsEncargos.js';
import { VistaBsDatos } from './vistas/backstage/VistaBsDatos.js';
import { configPrendas, configColecciones, configClientes, configCitas } from './vistas/backstage/configs.js';
import { CasaDeModas } from './modelo/CasaDeModas.js';
import { StorageService } from './servicios/StorageService.js';
import { SemillaService } from './servicios/SemillaService.js';
import { RepositorioCasa } from './servicios/RepositorioCasa.js';
import { MonedaService } from './servicios/MonedaService.js';
import { ConversionService } from './servicios/ConversionService.js';
import { PaisesService } from './servicios/PaisesService.js';
import { crearFetchSimulable } from './servicios/SimuladorApi.js';

const el = {
  cuerpo: document.body,
  menu: document.getElementById('menu-lateral'),
  nav: document.getElementById('menu-nav'),
  btnMenu: document.getElementById('btn-menu'),
  btnBackstage: document.getElementById('btn-backstage'),
  panel: document.getElementById('panel-principal'),
  titulo: document.getElementById('titulo-contextual'),
  estado: document.getElementById('estado-vista'),
  aviso: document.getElementById('aviso-backstage'),
  avisosDatos: document.getElementById('avisos-datos'),
  guardado: document.getElementById('estado-guardado'),
  anuncios: document.getElementById('anuncios'),
  perfil: document.getElementById('perfil-activo'),
  btnFavoritos: document.getElementById('btn-favoritos'),
  contadorFavoritos: document.getElementById('contador-favoritos'),
};

const MENSAJES_GUARDADO = {
  cuota: 'Almacenamiento lleno: el último cambio NO quedó guardado.',
  bloqueado: 'El navegador bloqueó el guardado: el último cambio NO quedó guardado.',
  'sin-almacenamiento': 'Sin almacenamiento: los cambios solo viven en memoria.',
};

function mostrarAviso(tipo, texto) {
  const p = document.createElement('p');
  p.className = `aviso aviso-${tipo}`;
  const span = document.createElement('span');
  span.textContent = texto;
  const cerrar = document.createElement('button');
  cerrar.type = 'button';
  cerrar.className = 'btn';
  cerrar.textContent = 'Entendido';
  cerrar.addEventListener('click', () => p.remove());
  p.append(span, cerrar);
  el.avisosDatos.append(p);
}

function mostrarEstadoGuardado({ ok, motivo }) {
  el.guardado.textContent = ok ? 'Datos guardados' : (MENSAJES_GUARDADO[motivo] ?? 'No se pudo guardar.');
}

const repositorio = new RepositorioCasa({
  almacenamiento: new StorageService(),
  semillas: new SemillaService(),
  alGuardar: mostrarEstadoGuardado,
});
// Respaldo si las semillas no cargan: casa vacía SIN autoguardado, para no persistir un estado vacío.
let casaDeEmergencia = null;
const casaActual = () => repositorio.casa ?? casaDeEmergencia;

const estado = new EstadoAplicacion();

let temporizadorAnuncio = null;
let alternarAnuncio = false;
/** Mensaje visible y anunciado por lectores de pantalla (aria-live). */
function anunciar(texto) {
  // El carácter invisible alterna para que repetir el mismo mensaje vuelva a anunciarse.
  alternarAnuncio = !alternarAnuncio;
  el.anuncios.textContent = alternarAnuncio ? texto : `${texto}\u200B`;
  el.anuncios.classList.add('visible');
  clearTimeout(temporizadorAnuncio);
  temporizadorAnuncio = setTimeout(() => { el.anuncios.classList.remove('visible'); el.anuncios.textContent = ''; }, 4500);
}

function actualizarContadorFavoritos() {
  const n = casaActual().favoritosDe().length;
  el.contadorFavoritos.textContent = String(n);
  el.btnFavoritos.setAttribute('aria-label', `Favoritos: ${n}`);
}

/** Selector de perfil: Mi Maison y el Salón muestran solo los datos del perfil activo. */
function actualizarSelectorPerfil() {
  const casa = casaActual();
  const clientes = casa.clientes();
  const activo = casa.perfilActivo;
  el.perfil.replaceChildren(...(clientes.length ? clientes.map((c) => {
    const o = document.createElement('option');
    o.value = c.id; o.textContent = `${c.nombre} (${c.id})`; o.selected = c.id === activo;
    return o;
  }) : [Object.assign(document.createElement('option'), { value: '', textContent: 'Sin perfiles' })]));
  el.perfil.disabled = !clientes.length;
}

const gestor = new GestorVistas(el.panel, {
  alNavegarNuevo: (vista) => { if (vista.claveFiltros) estado.limpiarFiltros(vista.claveFiltros); },
  alCambiar: ({ id, titulo, opcionMenu }) => {
    estado.establecerVistaActiva(id);
    menu.marcarActivo(opcionMenu);
    el.titulo.textContent = titulo;
    el.estado.textContent = `Vista activa: ${titulo}`;
    document.title = `${titulo} · VÉSPERA Atelier`;
    cerrarMenuMovil();
  },
});

const menu = new MenuLateral(el.nav, {
  alSeleccionar: (id) => gestor.navegar(id),
  alSalir: () => cambiarModo('publico'),
});

// APIs externas. La simulación de fallos (Backstage > Datos) solo afecta a las peticiones a servicios externos.
const simulacion = { modo: '' };
const fetchApi = crearFetchSimulable(simulacion);
const servicios = {
  conversion: new ConversionService({ moneda: new MonedaService({ fetchFn: fetchApi }) }),
  paises: new PaisesService({ fetchFn: fetchApi, fetchLocal: (...a) => fetch(...a) }),
};

// Contexto que reciben las vistas reales.
const contexto = {
  gestor, estado, anunciar, obtenerCasa: casaActual, repositorio, servicios, simulacion,
  /** Vuelve a la vista anterior (restaurando sus filtros) o, si no hay historial, a `destinoPorDefecto`. */
  volver: (destinoPorDefecto) => { if (!gestor.volver()) gestor.navegar(destinoPorDefecto); },
  guardarFavorito(id) {
    try {
      const nuevo = casaActual().agregarFavorito(id);
      anunciar(nuevo ? 'Diseño guardado en favoritos.' : 'Este diseño ya estaba en tus favoritos.');
    } catch (error) { anunciar(error.message); }
  },
};

// Vistas públicas.
gestor.registrar('maison', () => new VistaMaison(contexto));
gestor.registrar('colecciones', () => new VistaColecciones(contexto));
gestor.registrar('coleccion', (params) => new VistaColeccion(contexto, params));
gestor.registrar('haute', () => new VistaCatalogo(contexto, 'Gala'));
gestor.registrar('bridal', () => new VistaCatalogo(contexto, 'Novia'));
gestor.registrar('quince', () => new VistaCatalogo(contexto, 'XV'));
gestor.registrar('ficha', (params) => new VistaFicha(contexto, params));
gestor.registrar('atelier', (params) => new VistaAtelier(contexto, params));

// Experiencia privada (etapa 8).
gestor.registrar('salon', (params) => new VistaSalon(contexto, params));
gestor.registrar('mimaison', (params) => new VistaMiMaison(contexto, params));

// Contenido editorial (etapa 6).
gestor.registrar('savoir', () => new VistaSavoirFaire(contexto));
gestor.registrar('tecnica', (params) => new VistaTecnica(contexto, params));
gestor.registrar('runway', () => new VistaRunway(contexto));
gestor.registrar('evento', (params) => new VistaEvento(contexto, params));
gestor.registrar('journal', () => new VistaJournal(contexto));
gestor.registrar('articulo', (params) => new VistaArticulo(contexto, params));

// Backstage (etapa 4).
gestor.registrar('bk-panel', () => new VistaBsPanel(contexto));
gestor.registrar('bk-disenos', () => new VistaBsCrud(contexto, configPrendas()));
gestor.registrar('bk-colecciones', () => new VistaBsCrud(contexto, configColecciones()));
gestor.registrar('bk-clientes', () => new VistaBsCrud(contexto, configClientes()));
gestor.registrar('bk-citas', () => new VistaBsCrud(contexto, configCitas()));
gestor.registrar('bk-encargos', () => new VistaBsEncargos(contexto));
gestor.registrar('bk-contenido', () => new VistaBsContenido(contexto));
gestor.registrar('bk-datos', () => new VistaBsDatos(contexto));

// Todas las rutas del menú tienen vista real; este chequeo detecta rutas sin registrar durante el desarrollo.
for (const { opciones } of [...RUTAS_PUBLICAS, ...RUTAS_BACKSTAGE]) {
  for (const ruta of opciones) if (!gestor.tiene(ruta.id)) console.error(`Ruta sin vista registrada: ${ruta.id}`);
}

function cambiarModo(modo) {
  estado.cambiarModo(modo);
  const backstage = modo === 'backstage';
  el.cuerpo.dataset.modo = modo;
  el.aviso.hidden = !backstage;
  menu.mostrar(backstage ? RUTAS_BACKSTAGE : RUTAS_PUBLICAS, { backstage });
  gestor.reiniciarHistorial();
  gestor.navegar(backstage ? 'bk-panel' : 'maison', {}, { reemplazar: true });
}

function cerrarMenuMovil() {
  el.menu.classList.remove('abierto');
  el.btnMenu.setAttribute('aria-expanded', 'false');
}

el.btnMenu.addEventListener('click', () => {
  const abierto = el.menu.classList.toggle('abierto');
  el.btnMenu.setAttribute('aria-expanded', String(abierto));
});
el.btnBackstage.addEventListener('click', () => cambiarModo('backstage'));
el.btnFavoritos.addEventListener('click', () => gestor.navegar('mimaison'));
repositorio.suscribir(() => { actualizarContadorFavoritos(); actualizarSelectorPerfil(); });
el.perfil.addEventListener('change', () => {
  try { casaActual().seleccionarPerfil(el.perfil.value); } catch (error) { anunciar(error.message); actualizarSelectorPerfil(); return; }
  actualizarContadorFavoritos();
  const nombre = casaActual().obtenerCliente(el.perfil.value)?.nombre ?? '';
  anunciar(`Perfil activo: ${nombre}.`);
  // Las vistas que dependen del perfil se vuelven a pintar sin añadir historial.
  if (['mimaison', 'salon'].includes(gestor.idActual)) gestor.navegar(gestor.idActual, gestor.paramsActuales, { reemplazar: true });
});
document.addEventListener('keydown', (evento) => {
  if (evento.key === 'Escape' && el.menu.classList.contains('abierto')) {
    cerrarMenuMovil();
    el.btnMenu.focus();
  }
});

async function iniciar() {
  try {
    const { avisos } = await repositorio.iniciar();
    avisos.forEach(({ tipo, texto }) => mostrarAviso(tipo, texto));
  } catch (error) {
    casaDeEmergencia = new CasaDeModas();
    mostrarAviso('error', `${error.message} La aplicación se abrió sin datos y no guardará nada; recarga la página.`);
    el.guardado.textContent = 'Datos no disponibles';
  }
  actualizarContadorFavoritos();
  actualizarSelectorPerfil();
  cambiarModo('publico');
}

iniciar();
