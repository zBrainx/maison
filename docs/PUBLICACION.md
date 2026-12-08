# Publicación HTTPS (sitio estático)

La aplicación no tiene paso de compilación: se publica tal cual. Opción recomendada: **GitHub Pages**.

1. Crear un repositorio público y subir el contenido de la carpeta `maison-elegance/` en la raíz (con `index.html`).
2. Ajustes → Pages → *Deploy from a branch* → rama `main`, carpeta `/ (root)`. La URL será `https://<usuario>.github.io/<repositorio>/`
   (HTTPS automático). Las rutas del proyecto son **relativas**, así que funciona dentro de un subdirectorio.
3. Esperar el despliegue y abrir la URL en una ventana privada (sin datos previos en `localStorage`).

## Lista de verificación sobre la URL publicada
- [ ] Consola sin errores y pestaña Red sin 404 en las 11 vistas públicas y Backstage.
- [ ] Semillas cargadas (28 diseños, 6 colecciones) y «Datos guardados» en el pie.
- [ ] Conversión real en el Atelier (Frankfurter) y lista de países reales; probar también un modo de fallo del simulador.
- [ ] Lighthouse (DevTools → Lighthouse, móvil y escritorio): guardar capturas de Rendimiento, Accesibilidad, Buenas prácticas y SEO.
- [ ] Recargar y comprobar que cotizaciones, citas y perfil activo persisten.
- [ ] Probar en 1440×900, 1024×768 y 390×844 y solo con teclado.
- [ ] Completar la tabla de evidencia de `docs/API.md` y la columna «Pendiente» de `docs/MATRIZ_PRUEBAS.md`.

Referencia local (servidor sin compresión, 8-dic-2026): escritorio 98/100/96/100; móvil simulado 80/100/96/100 (rendimiento/accesibilidad/buenas prácticas/SEO).
