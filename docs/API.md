# Documentación de las APIs REST externas

> Documento de trabajo: las secciones «Evidencia de prueba» se completan **al probar la aplicación publicada con red real**.
> No se ha rellenado ninguna fecha ni captura que no se haya obtenido.

## 1. Conversión de moneda — Frankfurter

| Dato | Valor |
|---|---|
| Proveedor | Frankfurter (https://frankfurter.dev/) |
| Documentación consultada | 6 de diciembre de 2026 (documentación oficial y OpenAPI v2) |
| Endpoint usado | `GET https://api.frankfurter.dev/v2/rate/{base}/{quote}` → p. ej. `/v2/rate/MXN/USD` |
| Parámetros | `base` = `MXN` (fija); `quote` = `USD` \| `EUR` |
| Respuesta (JSON) | `{ "date": "AAAA-MM-DD", "base": "MXN", "quote": "USD", "rate": <número> }` |
| Errores | HTTP 4xx/5xx con JSON `{ "message": "..." }` (p. ej. 422 por moneda inválida) |
| Clave de API | No requiere |
| CORS | Documentado como abierto (se puede llamar desde el navegador). **Verifícalo en la pestaña Network** |
| Cobertura | MXN, USD y EUR están cubiertos según el catálogo de monedas del proveedor |
| Versión | Se usa **v2**; v1 (`/v1/latest`) está documentada como obsoleta |

No existe un endpoint de conversión: la aplicación pide la tasa y calcula `totalMXN × tasa`, redondeado a dos decimales.

### Comportamiento implementado (`js/servicios/`)
- `MonedaService`: URL configurable; `fetch` + `await` + `respuesta.ok` + `respuesta.json()`; valida que la tasa sea un número
  finito y positivo, que la base sea MXN y que `quote` coincida con la moneda pedida, y que la fecha sea real.
- Tiempo límite de **15 s** (`AbortSignal.timeout`), cancelación (`AbortController`) y errores tipificados:
  `red` (red/CORS), `tiempo`, `http`, `json`, `datos`, `cancelada`.
- La respuesta de una solicitud anterior se **ignora** si el usuario cambia de moneda o sale de la vista.
- `CacheTasas` guarda la **última tasa válida** por moneda en su propia clave (`maison-elegance-tasas-v1`), separada de los datos de negocio.
- Si la API falla, la interfaz ofrece **Reintentar** y, si existe, **usar la última tasa guardada** indicando su antigüedad y origen.
  El respaldo nunca se aplica solo y siempre queda marcado (`esRespaldo`). Sin respaldo, el total sigue en MXN y se indica
  «conversión no disponible». **No se inventan tasas ni hay tasas fijas en el código.**

### Limitaciones
- Tasas de referencia diarias de bancos centrales, no de operación comercial; pueden tardar en actualizarse.
- Solo USD y EUR (requisito de la práctica). El servicio admite otras monedas, pero la interfaz no las ofrece.
- Disponibilidad y límites de uso dependen del proveedor.

### Alternativa
Cualquier servicio con un endpoint equivalente (par base/destino → tasa) se puede usar cambiando `urlBase` y adaptando
`MonedaService.validar`. Mientras tanto, la aplicación sigue funcionando con la última tasa guardada o sin conversión.

## 2. Catálogo de países — REST Countries (segunda API, V4.0)

| Dato | Valor |
|---|---|
| Proveedor | REST Countries v3.1 (https://restcountries.com/) |
| Endpoint | `GET https://restcountries.com/v3.1/all?fields=name,cca2,currencies,translations` (`fields` es obligatorio, máximo 10) |
| Respuesta | Arreglo de `{ name:{common}, cca2, currencies:{USD:{…}}, translations:{spa:{common}} }` |
| CORS | **No verificado en esta documentación: compruébalo en Network.** Si falla, se usa la lista local |
| Uso en la app | El país del cliente propone la moneda de conversión (euro → EUR, dólar → USD); otras monedas explican la alternativa |
| Normalización | Descarta registros sin código de 2 letras o sin nombre; nombre en español si existe; orden alfabético |
| Respaldo | `datos/paises-respaldo.json` (26 países, **no actualizada**), siempre etiquetada «Lista local de respaldo» |
| Sin servicio ni lista | El selector se deshabilita y la moneda se elige manualmente |

## 3. Simulación controlada de fallos (pruebas y defensa)
Backstage > Datos > «Simulación de fallos de la API» fuerza, sin tocar la red: sin conexión, HTTP 503, respuesta que no es JSON,
datos incompletos y tiempo agotado (espera real de 15 s). Mientras hay una simulación activa el Atelier lo avisa y
**ningún dato simulado se presenta como actual**. Se desactiva al recargar.

## 4. Evidencia de prueba (completar con la aplicación publicada)
| Prueba | Cómo hacerla | Fecha | Resultado | Evidencia |
|---|---|---|---|---|
| Conversión exitosa a USD | Atelier > Resumen > Convertir | _pendiente_ | _pendiente_ | Captura de Network con la solicitud y el JSON |
| Conversión exitosa a EUR | ídem | _pendiente_ | _pendiente_ | Captura |
| Sin conexión | DevTools > Network > Offline | _pendiente_ | _pendiente_ | Captura del mensaje y de Reintentar |
| Error HTTP / respuesta inválida | Modo de simulación (503, JSON, incompleto) | _pendiente_ | _pendiente_ | Captura |
| Tiempo agotado | Modo «Tiempo agotado» | _pendiente_ | _pendiente_ | Captura (≈15 s) |
| Respaldo identificado | Convertir con éxito, luego simular fallo y usar respaldo | _pendiente_ | _pendiente_ | Captura con antigüedad y origen |
| Países | Verificar CORS del endpoint en Network | _pendiente_ | _pendiente_ | Captura |
