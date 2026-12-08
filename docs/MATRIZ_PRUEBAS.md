# Matriz de pruebas (Etapa 9)

Entorno: Chromium (Playwright) + Node 20 `node --test`. Fecha de ejecución: 8 dic 2026. Servidor local `python3 -m http.server 8765`.
Reproducir: `npm test` (124 pruebas de dominio/servicios) y `python3 herramientas/e2e.py` (26 comprobaciones de extremo a extremo).
**Evidencia pendiente por el estudiante** (no se puede obtener desde el entorno de desarrollo): ejecución sobre la URL HTTPS publicada
(consola y red), APIs reales sin simulación, y capturas de pantalla. Está marcado como «Pendiente».

| ID | Acción / entrada | Resultado esperado | Resultado obtenido | Estado | Evidencia |
|---|---|---|---|---|---|
| SPA-01 | Haute Couture → filtro color «negro» | Menos tarjetas que sin filtro | 8 → solo negras | Aprobada | e2e SPA-01 |
| SPA-02 | Abrir ficha y pulsar «Volver» | Mismo filtro y mismo conteo | Filtro restaurado | Aprobada | e2e SPA-02 |
| SPA-03 | Navegar entre vistas | Sin recarga de página | Variable `window` intacta | Aprobada | e2e SPA-03 |
| CAT-01 | Buscar «zzzz» | Estado vacío con mensaje | Bloque `.vacio` | Aprobada | e2e CAT-01; `catalogo.test.mjs` |
| CAT-02 | Combinar categoría + color + rango de precio + orden | Filtros combinados y orden correcto | Correcto | Aprobada | `catalogo.test.mjs` |
| CRUD-01 | Alta con código duplicado / precio ≤ 0 | Error por campo, sin cambios | Rechazado, estado intacto | Aprobada | `dominio.test.mjs` P04, «validar antes de mutar» |
| CRUD-02 | Eliminar prenda referenciada | Se rechaza; «retirar» la desactiva y desaparece del catálogo | Correcto | Aprobada | `dominio.test.mjs` |
| CRUD-03 | Desactivar/eliminar colección con prendas activas; borrar cliente con historial | Rechazado con mensaje | Correcto | Aprobada | `dominio.test.mjs` P05 |
| CAL-01 | XV + tul bordado + cristales + tiara + a medida | $33,800 MXN; sin tiara $32,000 | Igual | Aprobada | `cotizador.test.mjs` P06 |
| CAL-02 | Extra incompatible (tiara en Gala, velo en XV) | No se ofrece / se retira con aviso | Correcto | Aprobada | `cotizador.test.mjs` |
| FAV-01 | Guardar el mismo favorito dos veces | Contador 1 | 1 | Aprobada | e2e FAV-01; `dominio.test.mjs` P03 |
| CIT-01 | Enviar formulario vacío | Todos los errores a la vez, foco al primero | ≥ 3 errores visibles | Aprobada | e2e CIT-01 |
| CIT-02 | Fecha pasada | «La fecha no puede ser pasada» | Igual | Aprobada | e2e CIT-02; `agenda.test.mjs` |
| CIT-03 | Domingo | «No hay atención los domingos» | Igual | Aprobada | e2e CIT-03 |
| CIT-04 | Cita válida (Asesoría, Gala, 10:00) | Estado Pendiente, perfil asociado | Pendiente | Aprobada | e2e CIT-04 |
| CIT-05 | Mismo horario otra vez | Hora ocupada no ofrecida; el alta directa falla | Correcto | Aprobada | e2e CIT-05; `agenda.test.mjs` |
| CIT-06 | Cancelar cita | Estado Cancelada, horario libre | Correcto | Aprobada | `agenda.test.mjs` (la UI se verificó con un script Playwright de sesión, no incluido en el repositorio) |
| PER-01 | Guardar favorito y recargar | Sigue en 1 | 1 | Aprobada | e2e PER-01 |
| PER-02 | Cambiar a otro perfil | No ve citas ajenas | No aparece CIT-004 | Aprobada | e2e PER-02 |
| ENC-01 | Línea de tiempo de ENC-001 | 8 etapas visibles | 8 | Aprobada | e2e ENC-01 |
| ENC-02 | Avanzar encargo hasta la entrega y una vez más | Sin saltos ni retrocesos; Entrega es terminal | Correcto | Aprobada | `dominio.test.mjs` P08 |
| ATL-01..03 | Desde una ficha → completar pasos → resumen → guardar | Total en MXN y cotización guardada | Correcto | Aprobada | e2e ATL-01..03 |
| PER-03 | JSON corrupto / estructura inválida / cuota llena | Aviso, semillas, app sigue | Correcto | Aprobada | `persistencia.test.mjs` |
| IMP-01 | Importar respaldo inválido | Rechazado conservando estado previo | Correcto | Aprobada | `dominio.test.mjs` («datos inválidos al cargar»); la importación valida con el mismo constructor |
| API-01 | Simulador de fallos en Backstage > Datos | Hay ≥ 3 modos de fallo | Sí | Aprobada | e2e API-01 |
| API-02 | Frankfurter y países: éxito, HTTP 4xx/5xx, JSON inválido, timeout, red | Mensaje legible; respaldo etiquetado, nunca automático | Correcto (fetch simulado) | Aprobada | `api.test.mjs` (21 pruebas) |
| API-03 | Mismas APIs reales sobre la URL publicada | Tasa y países reales | — | **Pendiente** | Completar tabla en `docs/API.md` |
| INN-01 | Asesor: Novia, ≤ $50,000 | Solo Novia dentro del presupuesto, ordenado por afinidad | Correcto | Aprobada | e2e INN-01; `asesor.test.mjs` |
| INN-02 | Asesor: presupuesto $100 (caso límite) | Aviso y alternativas más cercanas, no lista vacía | Correcto | Aprobada | e2e INN-02 |
| INN-03 | Asesor: presupuesto −1 | Error junto al campo, foco al campo | Correcto | Aprobada | e2e INN-03 |
| TEC-01 | Pestañas de Mi Maison con flechas/Inicio/Fin | Cambia pestaña y foco | Correcto | Aprobada | e2e TEC-01 |
| RES-1440 / 1024 / 390 | Recorrer las 11 vistas públicas | Sin desborde horizontal ni errores JS | Correcto | Aprobada | e2e RES-* |
| A11Y-01 | axe-core 4.10 (WCAG 2.1 A/AA + buenas prácticas) en 11 vistas públicas y 8 de Backstage | 0 violaciones | 0 (tras corregir orden de encabezados, contraste y región del aviso) | Aprobada | Ejecución del 8-dic-2026 |
| LH-01 | Lighthouse 12 sobre servidor local sin compresión | Accesibilidad ≥ 90 | Escritorio: Rend. 98 · Acc. 100 · Buenas prácticas 96 · SEO 100. Móvil (simulado): 80 · 100 · 96 · 100 | Aprobada (local) | Reejecutar sobre la URL pública: **Pendiente** |
| PUB-01 | Consola y red en el sitio publicado | Sin errores 404 ni de consola | — | **Pendiente** | Tras publicar |

Notas de Lighthouse local: la «buena práctica» 96 pierde puntos por el error de consola al bloquearse Google Fonts en el entorno de pruebas;
el rendimiento móvil se calcula con red simulada lenta y sin compresión (el servidor de GitHub Pages comprime texto).
