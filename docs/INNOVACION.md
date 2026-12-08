# Ficha de innovación: Asesor virtual

**Distinción importante.** Lo obligatorio (M01–M20, T01–T10) está en `docs/CUMPLIMIENTO.md`. Esta ficha describe solo lo **adicional**: el Asesor virtual
(pestaña «Asesor virtual» en Mi Maison). Es una de las ideas sugeridas en V4.0 §9 («algoritmo de recomendaciones por preferencias, presupuesto y evento»).

## Necesidad y beneficiario
Una clienta que llega sin saber qué diseño elegir (¿qué cabe en mi presupuesto para mis XV?, ¿hay algo parecido a lo que ya guardé?) tiene que recorrer
28 diseños en tres catálogos. El asesor le ahorra la búsqueda y le explica por qué recomienda cada diseño. A la casa le ayuda a convertir
la exploración en citas y cotizaciones.

## Solución
Formulario (evento, presupuesto máximo, color, silueta; todo opcional) → lista ordenada de diseños con **razones legibles** («Ideal para Novia · Dentro de
tu presupuesto · Color marfil · Afín a tus favoritos»). Desde cada resultado se puede ver la ficha o guardar el favorito.

## Algoritmo (`js/servicios/AsesorEstilo.js`, puro y determinista)
1. **Validación** (`validar`): evento ∈ divisiones, presupuesto numérico > 0 y ≤ 10,000,000, color ∈ paleta. Errores por campo.
2. **Filtro duro por evento** si existen diseños activos de esa división. **Filtro duro por presupuesto**: solo lo que cabe.
3. **Puntaje (0–100):** evento 35 · presupuesto 20 + hasta 10 por aprovechar el tope (`precio/presupuesto`) · color 15 · silueta 10 ·
   afinidad con favoritos hasta 10 (color 5 · silueta 3 · división 2, ponderados por la frecuencia en los favoritos del perfil).
4. **Orden:** puntaje descendente; desempate por precio ascendente y luego por código (resultado reproducible).
5. **Casos límite:** presupuesto menor que cualquier diseño → se muestran los más baratos marcados «supera tu presupuesto» con aviso (nunca una lista vacía
   engañosa); preferencias sin coincidencia → aviso explícito; sin diseños activos → mensaje; sin preferencias → orden determinista.

## Competencias aplicadas
Funciones puras y arreglos (`filter/map/sort/Map`), POO con servicio sin dependencias del DOM, validación por campo, accesibilidad (`aria-live`, foco al error,
pestañas ARIA), integración con favoritos por perfil y con el catálogo activo (un diseño desactivado deja de recomendarse).

## Integración
Usa `casa.prendas({soloActivas})` y `casa.favoritosDe()` del perfil activo; los botones reutilizan `crearTarjetaPrenda` y `ctx.guardarFavorito`.
Cambiar de perfil cambia el «gusto» inferido.

## Pruebas
`pruebas/asesor.test.mjs` (7): validación, caso normal, caso límite de presupuesto imposible, sin diseños, efecto de favoritos, determinismo y preferencias
sin coincidencia. E2E: INN-01 a INN-03 (`herramientas/e2e.py`).

## Límites declarados
Los pesos son una decisión de diseño sin calibrar con usuarios reales; no usa aprendizaje automático (V4.0 no lo exige); el gusto se infiere solo de favoritos.

## Guion de defensa (3 minutos)
Mostrar un caso normal (Novia, $50,000) → un caso límite ($100) → un error (−1) → guardar un favorito y repetir para ver «Afín a tus favoritos» → abrir
`AsesorEstilo.js` y explicar `recomendar`. Modificación típica pedida: cambiar un peso o añadir un criterio (p. ej. material) en `puntuar`.
