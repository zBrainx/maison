# Documento técnico: VÉSPERA Atelier (prototipo académico)

## 1. Arquitectura por capas
```
index.html ─ js/app.js (composición: repositorio, servicios, vistas, perfil)
 ├─ core/        GestorVistas (SPA, historial, confirmarSalida) · EstadoAplicacion (filtros y borrador en memoria) · rutas
 ├─ vistas/      una clase por vista (contrato: titulo, render, mount, unmount); vistas/backstage/*
 ├─ componentes/ MenuLateral, TarjetaPrenda, BarraFiltros, Modal (<dialog>), FormularioAdmin, PanelCrud, BocetoPrenda, PanelConversion
 ├─ modelo/      dominio puro (sin DOM): clases + CasaDeModas (fachada) + ReglasAgenda + validaciones
 ├─ servicios/   StorageService, RepositorioCasa, SemillaService · ConsultaCatalogo/Editorial · CotizadorService · AsesorEstilo
 │               · clienteHttp, MonedaService, PaisesService, ConversionService, CacheTasas, SimuladorApi
 └─ utilidades/  dom.js (h, sin innerHTML), formato.js, errores.js
datos/*.json (semillas, Fetch) · recursos/imagenes (SVG de marcador) · pruebas/ (node --test) · herramientas/ (semillas, e2e)
```
Las reglas viven en `modelo/`; las vistas solo presentan y llaman a la fachada. Cada vista libera sus listeners en `unmount()` (`VistaBase.escuchar`).

## 2. Modelo de clases
```mermaid
classDiagram
  class Prenda { <<abstract>> -id -division -nombre -precioBase -activo +complementosPermitidos()* +detallesEspecificos()* +etiquetaCategoria()* +toJSON() }
  Prenda <|-- PrendaGala
  Prenda <|-- PrendaNovia
  Prenda <|-- PrendaXV
  class Coleccion { -id -division -nombre -activo }
  class Cliente { -id -nombre -correo -telefono +claveCorreo }
  class Cita { -id -servicio -fecha -hora -estado +confirmar() +cancelar() +marcarRealizada() +esActiva }
  class Configuracion { -tipo -silueta -tejido -color -detalles -confeccion -medidas }
  class Cotizacion { -id -desglose -totalMXN -fecha -conversion +registrarConversion() }
  class Encargo { -id -fechaEstimada -historial +avanzar() +progreso +entregado }
  class Tecnica
  class Evento
  class Articulo
  class CasaDeModas { -mapas privados -secuencias +registrarCita() +diagnosticarCita() +registrarCotizacion() +crearEncargo() +avanzarEncargo() +agregarFavorito() +toJSON() }
  Coleccion "1" o-- "*" Prenda
  Cliente "1" o-- "*" Cita
  Cliente "1" o-- "*" Cotizacion
  Cotizacion "1" *-- "1" Configuracion
  Cotizacion "1" -- "0..1" Encargo
  Cita ..> Prenda : referencia opcional
  Cita ..> Cotizacion : referencia opcional
  Evento ..> Coleccion
  Evento ..> Prenda
  Tecnica ..> Prenda
  CasaDeModas o-- Prenda
  CasaDeModas o-- Coleccion
  CasaDeModas o-- Cliente
  CasaDeModas o-- Cita
  CasaDeModas o-- Cotizacion
  CasaDeModas o-- Encargo
```
- **Encapsulamiento:** campos `#privados`, ids sin setter, setters que validan. Las consultas de `CasaDeModas` devuelven **copias** (`toJSON/desdeJSON`).
- **Herencia justificada:** gala, novia y XV *son* prendas con detalles propios. **Polimorfismo observable:** la misma llamada `complementosPermitidos()` /
  `detallesEspecificos()` / `etiquetaCategoria()` devuelve distinto según la subclase (la ficha y el Atelier la usan sin `if` por división).
- **Colaboración:** `CasaDeModas` es el único punto de escritura; verifica referencias entre colecciones, prendas, clientes, citas, cotizaciones y encargos.

## 3. Cómo se valida una operación (ejemplo: solicitar una cita)
1. `VistaSalon` lee el formulario y llama `casa.diagnosticarCita(datos)` → errores **por campo** (nombre, correo, servicio, fecha, hora, división, coherencia diseño/cotización).
2. Si hay errores se muestran junto a cada campo, con foco al primero y anuncio `aria-live`.
3. Si el correo ya existe con otro nombre/teléfono, un diálogo pregunta (actualizar / conservar / cancelar).
4. `casa.registrarCita` **vuelve a validar** (la interfaz es solo una primera capa), reserva ids, construye cliente y cita y **solo entonces muta** (sin estados parciales).
5. La mutación notifica a los suscriptores → `RepositorioCasa` autoguarda → `#estado-guardado` informa éxito o fallo (cuota/bloqueo).

## 4. Persistencia y APIs
- `localStorage` clave `maison-elegance-v1`, objeto `{app, version, datos}`; el estado se reconstruye con `CasaDeModas.desdeJSON`. Un arreglo vacío válido **no** se repuebla.
- JSON corrupto o con reglas rotas → aviso + semillas, conservando copia del original. Importar valida todo **antes** de reemplazar.
- APIs: Frankfurter (conversión del total de una cotización a USD/EUR) y REST Countries (catálogo de países para sugerir la moneda de conversión). Detalle, formatos y respaldo en `docs/API.md`.
  El simulador de fallos (Backstage > Datos) permite demostrar red caída, timeout, HTTP 5xx y JSON inválido.

## 5. Decisiones propias y límites
- V4.0 prevalece sobre V3.0 donde difieren (confirmar con el docente).
- Backstage **no** tiene autenticación (simulación declarada en pantalla). `localStorage` no se comparte entre dispositivos.
- Las imágenes son SVG de marcador generados por `herramientas/generar-semillas.mjs`; sustituirlas por recursos propios o con licencia (ver `docs/LICENCIAS.md`).
- Las semillas contienen fechas absolutas (`CIT-002`: 2027-01-12, `CIT-003`: 2027-01-14, eventos 2025–2027). Tras esas fechas conviene regenerarlas
  para mantener «2 eventos pasados y 2 futuros» y citas futuras.
