# Auditoria WCAG 2.2 AA, UX y responsive

**Estado al 08/10/2026: hallazgos corregidos.** Se ajustaron contraste, imagen local, nombres de botones, foco del carrito, menu movil, overflow a 320 px, enlace del footer (44 px) y favicon. El detalle siguiente conserva la auditoria inicial.

**Verificacion:** build Tailwind y sintaxis de los 6 JS correctos. Chrome/Playwright a 320, 398, 768 y 1366 px: contraste de 6.04 a 6.77:1 en textos corregidos, sin overflow ni errores JS/HTTP, 7 imagenes cargadas; teclado, filtros, carrito y formulario probados. Axe no detecto infracciones WCAG A/AA en los estados evaluados; no equivale a una certificacion completa.

## 1. Resumen ejecutivo

No se modifico codigo fuente. La estructura general cumple bien: `header`, `nav`, `main`, `section`, `footer`, un solo `h1`, jerarquia sin saltos, labels en formulario, alt en imagenes, foco visible, menu movil y dialogo del carrito con foco inicial. No hubo errores JavaScript: `node --check` paso en `js/app.js`, `cart.js`, `view.js`, `validation.js`, `repo.js` y `storage.js`.

## 2. Hallazgos criticos, altos, medios y bajos

- Criticos: ninguno.
- Altos: contraste insuficiente en textos secundarios.
- Medios: una imagen externa bloqueada, botones `+/-` del carrito con nombres genericos, enlace de footer con alto tactil bajo.
- Bajos: solo se observo `favicon.ico` 404; no es error JS.

## 3. Evidencia concreta

- Alto: `assets/css/tailwind.css:84`, `109`, `110`, `151` usan opacidades (`/55`, `/60`, `/65`). Medicion Chrome: `product-tag` 2.96:1, `product-description` 3.73:1, `hint` 2.97:1, `small` 4.07:1; requerido 4.5:1.
- Medio: `data/productos.json:25` imagen de "Manana Bonita" devuelve 403 y en Chrome aparece rota; se renderiza desde `js/view.js:16`.
- Medio: `js/view.js:69` y `71` repiten `aria-label="Disminuir cantidad"` / `Aumentar cantidad`; con varios productos no identifican a cual afectan.
- Medio: `index.html:255` enlace "Volver arriba" mide 88x20 px; queda bajo el minimo tactil WCAG 2.2 de 24 px en alto.

## 4. Como se solucionarian

- Subir contraste: reemplazar `text-leaf-900/55`, `/60`, `/65` por color opaco o al menos una opacidad que alcance 4.5:1.
- Cambiar la URL bloqueada por una imagen local o CDN confiable; mantener el `alt`.
- Hacer los labels especificos: `Disminuir cantidad de ${product.nombre}` y `Aumentar cantidad de ${product.nombre}`.
- Dar al enlace del footer `min-height: 24px` o padding vertical; ideal UX movil: 44px.

## 5. Pruebas que deberian repetirse

- Repetir `node --check js/*.js`.
- Reprobar en Chrome a 320, 398, 768 y escritorio: sin overflow horizontal, menu movil, carrito, foco visible y consola.
- Recalcular contraste WCAG AA y verificar que las imagenes carguen sin 403.

## Cumple

Semantica, encabezados, alt, nombres accesibles principales, ARIA basico, foco visible, navegacion movil, dialogo del carrito, responsive sin overflow horizontal y sin errores JS.
