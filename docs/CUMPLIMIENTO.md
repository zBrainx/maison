# Matriz de cumplimiento M01–M20 y T01–T10

Ubicaciones relativas a la raíz del proyecto. «Prueba» remite a `pruebas/*.test.mjs` o a `herramientas/e2e.py` (ver `docs/MATRIZ_PRUEBAS.md`).

| ID | Requisito (resumen) | Implementación | Prueba |
|---|---|---|---|
| M01 | SPA, navegación sin recarga, vista activa, volver con contexto | `index.html`, `js/core/GestorVistas.js`, `EstadoAplicacion.js` (filtros por vista) | e2e SPA-01..03 |
| M02 | Público y Backstage separados, regreso al público | `js/core/rutas.js`, `js/app.js` (`cambiarModo`), `MenuLateral.js` | Manual |
| M03 | Identidad, lema, historia, filosofía, imagen, accesos, destacados y conteos derivados | `js/vistas/VistaMaison.js`, `datos/identidad.json`, `ConsultaCatalogo.disenosDestacados` | `catalogo.test.mjs` |
| M04 | Responsive, teclado, foco, etiquetas, alt, contraste, mensajes de estado | `css/*.css`, `aria-live` (`#anuncios`, `#estado-vista`), `Modal.js` (`<dialog>`) | axe 0 violaciones; e2e RES-*, TEC-01 |
| M05 | 6 colecciones, 28 prendas (8/8/12), colección compatible | `datos/*.json`, `CasaDeModas.#validarPrendaContraColeccion` | `dominio.test.mjs` P02 |
| M06 | Catálogo con atributos, búsqueda, ≥ 3 filtros, orden, estado vacío | `VistaCatalogo.js`, `BarraFiltros.js`, `ConsultaCatalogo.js` | `catalogo.test.mjs`; e2e CAT-01 |
| M07 | Ficha: ≥ 2 imágenes, favorito/personalizar/cita, atributos de novia y XV, complementos | `VistaFicha.js`, `PrendaNovia.js`, `PrendaXV.js` | `dominio.test.mjs` (polimorfismo) |
| M08 | ≥ 6 técnicas, 4 eventos (2+2), 6 artículos, filtros, detalle, vínculos | `VistaSavoirFaire/Runway/Journal/Tecnica/Evento/Articulo.js`, `ConsultaEditorial.js` | `editorial.test.mjs`; `dominio.test.mjs` |
| M09 | Configurar desde cero o desde prenda; borrador; validar | `VistaAtelier.js`, `CotizadorService.js`, borrador en `EstadoAplicacion` | `cotizador.test.mjs` |
| M10 | Representación visual y desglose/total dinámicos | `componentes/BocetoPrenda.js`, `VistaAtelier.#pintarPreview` | e2e ATL-02 |
| M11 | Guardar cotización (ID, fecha, cliente, copia), reiniciar, duplicar, solicitar cita | `CasaDeModas.registrarCotizacion`, `Cotizacion.js`, `VistaAtelier`, `VistaMiMaison` | `cotizador.test.mjs`; e2e ATL-03 |
| M12 | 3 perfiles ficticios, perfil activo persistido, datos por perfil | `datos/clientes.json`, `CasaDeModas.seleccionarPerfil/citasDe/…`, selector `#perfil-activo` | `agenda.test.mjs`; e2e PER-02 |
| M13 | Registrar cita con validación y estado Pendiente | `VistaSalon.js`, `ReglasAgenda.js`, `CasaDeModas.diagnosticarCita/registrarCita` | `agenda.test.mjs`; e2e CIT-01..05 |
| M14 | Consultar/cancelar citas; admin confirma/cancela/realiza | `VistaMiMaison.#citas`, `Cita.js` (máquina de estados), `configs.js` (`configCitas`) | `dominio.test.mjs`, `agenda.test.mjs` |
| M15 | Encargo desde cotización, uno por cotización, progreso, sin saltos | `Encargo.js`, `CasaDeModas.crearEncargo/avanzarEncargo`, `VistaBsEncargos.js`, `VistaMiMaison.#encargos` | `dominio.test.mjs` P08; e2e ENC-01 |
| M16 | Favoritos sin duplicados, cotizaciones/encargos, eliminar solo no referenciada | `VistaMiMaison.js`, `CasaDeModas.eliminarCotizacion/agregarFavorito` | `dominio.test.mjs` P03; `cotizador.test.mjs` |
| M17 | CRUD de las 6 entidades | `PanelCrud.js`, `FormularioAdmin.js`, `configs.js`, `VistaBsContenido.js` | `backstage.test.mjs` |
| M18 | Administrar citas/cotizaciones/encargos; indicadores calculados | `VistaBsPanel.js`, `CasaDeModas.indicadores` | `dominio.test.mjs` P04 |
| M19 | Validar antes de mutar; IDs, correo, precio, referencias; confirmar destructivas | `CasaDeModas.js`, `validaciones.js`, `Modal.confirmar` | `dominio.test.mjs` |
| M20 | Conteos, estado de guardado, exportar/importar/restablecer | `VistaBsDatos.js`, `RepositorioCasa.js`, `#estado-guardado` | `persistencia.test.mjs`; `dominio.test.mjs` |
| T01 | HTML semántico, CSS responsive, JS nativo, módulos ES | Toda la aplicación (sin frameworks) | — |
| T02 | DOM dinámico, eventos, búsqueda/filtro/orden/agregación, reutilización | `js/utilidades/dom.js` (`h`), `ConsultaCatalogo.js`, componentes | `catalogo.test.mjs` |
| T03 | Clases con campos privados, getters, setters validados, ids estables | `js/modelo/*.js` | `dominio.test.mjs` (encapsulamiento) |
| T04 | Herencia es-un, `super`, sobrescritura y polimorfismo | `Prenda` → `PrendaGala/Novia/XV` (`complementosPermitidos`, `detallesEspecificos`, `etiquetaCategoria`) | `dominio.test.mjs` |
| T05 | Colaboración entre objetos, reglas fuera del DOM | `CasaDeModas.js` (fachada), vistas sin reglas de negocio | `dominio.test.mjs`, `agenda.test.mjs` |
| T06 | Promesas/fetch/async-await, carga/éxito/error/recuperación | `clienteHttp.js`, `MonedaService.js`, `PaisesService.js`, `PanelConversion.js` | `api.test.mjs` |
| T07 | Semillas por Fetch, ≥ 2 citas, cotización con encargo | `SemillaService.js`, `datos/*.json` | `persistencia.test.mjs`; `dominio.test.mjs` |
| T08 | localStorage versionado, reconstrucción, no repoblar vacíos | `StorageService.js`, `RepositorioCasa.js`, `CasaDeModas.toJSON/desdeJSON` | `persistencia.test.mjs` |
| T09 | JSON corrupto, almacenamiento fallido, importar validando, restablecer | `StorageService.js`, `VistaBsDatos.js` | `persistencia.test.mjs`; `dominio.test.mjs` |
| T10 | Dos APIs REST, una funcional, timeout/errores/reintento/respaldo | Frankfurter (conversión del total) y REST Countries; `docs/API.md` | `api.test.mjs` |

Innovación (rúbrica de 20 puntos): `docs/INNOVACION.md`.
