# VÉSPERA Atelier (prototipo académico)

Etapa 1: shell SPA con navegación sin recarga y Backstage separado.
Etapa 2: modelo de dominio, semillas JSON, persistencia versionada y pruebas automáticas.
Etapa 3: La Maison, Colecciones, catálogos (Gala, Novia, XV), ficha de diseño y favoritos.
Etapa 4: Backstage con CRUD e integridad (diseños, colecciones, clientes, citas, encargos, contenido y gestión de datos).
Etapa 5: Atelier Privé (configurador de 7 pasos, boceto SVG, cotizador puro y cotizaciones guardadas).
Etapa 6: Savoir-Faire, Runway Experience y Fashion Journal (listados, detalle, galería y enlaces a diseños activos).
Etapa 7: APIs REST (conversión de moneda con Frankfurter y catálogo de países), estados de carga/error, respaldo y simulación de fallos.
Etapa 9: Asesor virtual (innovación), accesibilidad verificada con axe-core, pruebas E2E, matrices de cumplimiento y pruebas, documento técnico y guía de publicación.
Etapa 8: Salón Privado (solicitud de cita con reglas de agenda), Mi Maison (favoritos, cotizaciones, citas y encargos por perfil) y selector de perfil.

## Ejecutar
Requiere servidor HTTP local (los módulos ES no funcionan con file://):

    npx serve .        # o la extensión Live Server de VS Code

## Pruebas
    npm test            # Node 20+; no necesita dependencias

## Semillas
`npm run semillas` regenera `datos/*.json` y las imágenes SVG de marcador. Las imágenes son
**marcadores de posición**: sustitúyelas por recursos propios o con licencia (WebP, < 350 KB).

## Decisiones de la etapa 3
- Un solo `VistaCatalogo` parametrizado por división; los filtros y el orden viven en `ConsultaCatalogo` (funciones puras, con pruebas).
- Los filtros se guardan en `EstadoAplicacion`, por eso «Volver» desde una ficha los restaura.
- «Guardar favorito» es idempotente; los favoritos se quitan desde Mi Maison (etapa 8).
- Un rango de precio inválido se avisa junto al campo y no se aplica.
- Diseño destacado = el de mayor precio base activo de cada división.

## Decisiones de la etapa 4
- Backstage está dirigido por configuración (`js/vistas/backstage/configs.js`): `PanelCrud` (tabla + filtros + acciones) y
  `FormularioAdmin` (validación por campo) se reutilizan en todas las entidades.
- Las reglas viven en `CasaDeModas`; la interfaz solo presenta. Cada operación valida primero y muta después.
- El formulario muestra todos los errores de campo a la vez (`recolectarErroresDeCampo`) y conserva lo escrito.
- Eliminar un diseño referenciado lo desactiva en su lugar (`retirarPrenda`).
- Respaldo: `{app, version, exportadoEn, datos}`. Importar valida todo (estructura, ids, referencias) antes de reemplazar.
- Backstage es una simulación: no hay autenticación (indicado en pantalla).

## Decisiones de la etapa 5 (documenta las tuyas)
- `CotizadorService` es puro (sin DOM): el mismo borrador y la misma prenda dan siempre el mismo desglose.
- Total = base + suplemento de tejido + extras únicos + confección. Color, escote, mangas y silueta no cambian el precio.
- Desde una prenda del catálogo: la base es su `precioBase`; **su tejido original va incluido** (sin cargo) y un tejido
  distinto cobra el suplemento completo; los detalles son siempre cargos adicionales (V3: «personalizaciones adicionales»).
  El tipo queda bloqueado; la prenda puede limitar los complementos.
- Al cambiar de tipo se retiran silueta, escote o detalles incompatibles y se avisa (`normalizar`).
- La cotización guarda una copia de la configuración y del desglose; cambiar el catálogo después no la altera.
- Salir del Atelier con cambios pide elegir: seguir editando, conservar el borrador (memoria) o descartarlo.
- Pendiente: conversión de moneda en la cotización (etapa 7) y «duplicar como borrador» (Mi Maison, etapa 8).

## Decisiones de la etapa 6
- Los tres listados comparten `VistaListaEditorial` (filtros, conteo, estados vacíos); cada uno solo aporta su configuración.
- El estado de un evento (Próximo/Realizado) se calcula con la fecha local: el mismo día todavía es «Próximo».
  La división de un evento es la de su colección.
- Los diseños relacionados se resuelven en cada vista con `disenosActivos`: un diseño desactivado desaparece
  (sin enlaces inválidos) y los looks de una pasarela se renumeran.
- El texto de artículos se inserta siempre con `textContent`; la fuente solo se enlaza si es http(s), con
  `target="_blank" rel="noopener noreferrer"`.
- Los filtros se reinician en una navegación nueva (menú, accesos) y se restauran con «Volver».
- El calendario de Runway muestra todos los eventos en orden cronológico, independientemente de los filtros.
- Las imágenes son marcadores de posición; sustitúyelas por recursos propios o con licencia y no presentes afirmaciones
  ficticias como certificaciones reales.

## Decisiones de la etapa 7 (detalle en `docs/API.md`)
- Frankfurter **v2**: `GET /v2/rate/MXN/{USD|EUR}`; no hay endpoint de conversión, se calcula `total × tasa` (2 decimales).
- Importes convertidos se muestran como «1,859.00 USD» (código ISO, sin símbolo: `$` es ambiguo entre MXN y USD).
- La última tasa válida se guarda en una clave aparte; el respaldo se **ofrece**, nunca se aplica solo y siempre se etiqueta.
- La conversión viaja con la cotización (se valida que `resultado ≈ total × tasa`).
- Simulación de fallos en Backstage > Datos para pruebas y defensa; no hay tasas fijas en el código.
- Las pruebas de navegador usan respuestas simuladas con `page.route`: **no sustituyen la prueba con la API real**
  (CORS de REST Countries sin verificar). Completa la tabla de evidencia de `docs/API.md`.

## Estructura
- `js/modelo/`: clases de dominio con campos privados, getters y setters validados (`Prenda` abstracta con
  `PrendaGala`, `PrendaNovia`, `PrendaXV`), `CasaDeModas` (fachada con reglas de integridad).
- `js/servicios/`: `StorageService` (clave `maison-elegance-v1`), `SemillaService` (Fetch),
  `RepositorioCasa` (arranque, autoguardado y restablecer).
- `js/core/GestorVistas.js`: monta/desmonta vistas con `replaceChildren()`, historial y foco accesible.
- `js/core/EstadoAplicacion.js`: modo, vista activa y filtros (el DOM no guarda estado).
- `js/core/rutas.js`: menú declarativo (orden obligatorio de RF-02).

## Pendiente
Etapa 9: Asesor virtual (innovación), accesibilidad verificada con axe-core, pruebas E2E, matrices de cumplimiento y pruebas, documento técnico y guía de publicación.
Etapa 8: Salón Privado (citas), Mi Maison (favoritos, cotizaciones, citas, encargos) y perfiles.

## Licencias
Fuentes: Cormorant Garamond y Jost (SIL OFL, Google Fonts). Sin imágenes de terceros.

## Decisiones de la etapa 8
- Agenda (`js/modelo/ReglasAgenda.js`): lunes a sábado, 10:00–18:00, citas de 60 min, último inicio 17:00; sin fechas ni horas pasadas;
  sin dos citas activas (Pendiente/Confirmada) en el mismo horario; cancelar libera el horario.
- `CasaDeModas.diagnosticarCita` devuelve todos los errores por campo (el error de fecha manda sobre el de hora);
  `registrarCita` es atómica: valida todo, y solo entonces crea cliente (CLI-nnn) y cita (CIT-nnn, Pendiente).
- El cliente se reutiliza por correo sin distinguir mayúsculas; si el nombre o teléfono difieren se pregunta (actualizar / conservar / cancelar).
- Tras solicitar una cita el perfil activo pasa a ser el de ese cliente, para que la vea en Mi Maison.
- Mi Maison filtra por perfil (`citasDe`, `cotizacionesDe`, `encargosDe`, `favoritosDe`); pestañas ARIA con flechas, Inicio y Fin.
- «Duplicar como borrador» abre el Atelier en el resumen con una copia de la configuración; la cotización original no cambia.
- Eliminar una cotización vinculada a un encargo o cita se rechaza con mensaje; los ids eliminados no se reutilizan.
- Salir del Salón con datos escritos pide confirmación.
- Nota: V4.0 prevalece sobre V3.0 donde difieren; confirmar con el docente.


## Etapa 9: cierre, pruebas y publicación
- **Innovación:** Asesor virtual en Mi Maison (`js/servicios/AsesorEstilo.js`); ficha en `docs/INNOVACION.md`.
- **Accesibilidad:** axe-core 4.10 (WCAG 2.1 A/AA + buenas prácticas) sin violaciones en las 19 vistas; se corrigieron el orden de encabezados
  (`encabezadoOculto`), el contraste de los pasos inactivos del Atelier y la región del aviso de Backstage.
- **Pruebas:** `npm test` (124) y `python3 herramientas/e2e.py` (26, con el sitio en http://localhost:8765). Matriz en `docs/MATRIZ_PRUEBAS.md`.
- **Documentación:** `docs/CUMPLIMIENTO.md` (M01–M20, T01–T10), `docs/DOCUMENTO_TECNICO.md` (arquitectura, diagrama de clases, flujo de validación),
  `docs/API.md`, `docs/LICENCIAS.md`, `docs/PUBLICACION.md`.
- **Se eliminó** `VistaPreliminar` (todas las rutas tienen vista real).
- **Imágenes:** siguen siendo SVG de marcador (ligeros, < 10 KB c/u); al sustituirlas por fotografías, exportar a WebP < 350 KB con `width/height` y `loading="lazy"`.
- **Pendiente del estudiante (no verificable desde el entorno de desarrollo):** publicar en HTTPS, ejecutar Lighthouse y revisar consola/red en la URL pública,
  probar las APIs reales y completar la evidencia en `docs/API.md` y `docs/MATRIZ_PRUEBAS.md`; sustituir imágenes de marcador; ajustar el aviso de uso de IA.

## Uso de herramientas de asistencia
Este proyecto se desarrolló con asistencia de IA (Claude). El estudiante debe poder explicar y modificar cada módulo en la defensa técnica.

## Identidad visual: VÉSPERA Atelier · Dark Botanical Couture
- Nombre y lema: **VÉSPERA Atelier**, «La belleza de lo extraordinario» (el nombre anterior del proyecto se reemplazó en interfaz, semillas y documentación).
- Paleta (variables en `css/estilos.css` y `css/tema.css`): plum `#17131C`, vino `#422334`, marfil `#EAE0D5`, cobre `#C9A978`, oliva `#A5A77B`.
- Tipografía: Cormorant Garamond (títulos, cursivas en agrupaciones y citas) + Jost (interfaz), con versalitas y espaciado amplio.
- `css/tema.css` es la capa de tema y se carga después de `layout.css`; los tokens (`--texto`, `--cobre`, `--superficie`…) permiten cambiar la identidad sin tocar los componentes.
  Los modales y el resumen del Atelier usan «papel» marfil re-definiendo esos tokens.
- Composición: La Maison en rejilla asimétrica de 12 columnas, tarjetas sin caja (imagen con filete desplazado) y escalonadas, divisores con ornamento botánico (`recursos/ornamentos/rama.svg`), textura de ruido sutil.
- Imágenes: marcadores SVG en la paleta (ramas botánicas de línea fina, siluetas y marcos de filete). **Siguen siendo marcadores**: sustituirlos por fotografías editoriales propias o con licencia
  (vestidos de gala/novia/XV, bordados, flores oscuras, escenarios arquitectónicos) y exportarlos a WebP.
- Accesibilidad: contraste revisado con axe-core (0 violaciones) y foco visible en cobre.
