# Violetta Floristería · Frontend

Tienda académica de arreglos florales. El cliente consulta el catálogo, gestiona su carrito y sus direcciones y sigue el estado de sus pedidos. La cuenta administradora accede al catálogo, pedidos, inventario y usuarios desde **Administración**.

- [Tienda en GitHub Pages](https://estebansimbana.github.io/PROYECTO_FINAL/)
- [Repositorio del backend](https://github.com/EstebanSimbana/VIOLETTA_BACKEND)
- [Estado de la API en Render](https://violetta-floristeria-api.onrender.com/api/v1/salud)

## Ejecutar en local

1. Ejecuta el backend con las instrucciones de su README. Su puerto local es `5050`.
2. Desde la raíz del frontend, abre `index.html` con Live Server en el puerto `5500`. También puedes servir esta carpeta con `python -m http.server 5500` y abrir [localhost:5500](http://localhost:5500/).
3. Para editar los estilos, instala las dependencias con `npm ci` y ejecuta `npm run dev`. `npm run build` regenera `assets/css/styles.css`.

## MVC en el frontend

| Capa | Archivos | Responsabilidad |
|---|---|---|
| Modelo | `js/models/` | Solicitudes HTTP con Fetch, sesión, carrito y acceso a recursos. |
| Vista | `index.html`, `js/views/`, `assets/css/` | HTML semántico, formularios y estados de carga, error y confirmación. |
| Controlador | `js/controllers/`, `js/app.js` | Eventos, navegación, foco y coordinación entre modelos y vistas. |

Los formularios tienen etiquetas y mensajes de validación. La interfaz incluye enlace de salto, controles nativos, navegación por teclado, diálogos y regiones de estado.

## Despliegue y conexión

GitHub Pages publica los archivos estáticos de la rama `main`. La etiqueta `violetta-api` de `index.html` indica el origen de Render. `js/models/api.js` usa el prefijo `/api/v1` y el backend permite el origen `https://estebansimbana.github.io`. Las cuentas, carritos y pedidos se guardan en PostgreSQL a través del backend.

## Demostración desde el lote hasta el domicilio

1. Entra como administrador. En **Compras y recepción → Registrar recepción**, selecciona el proveedor y el componente, indica la cantidad y registra el lote. La fecha de vencimiento se calcula a partir de la especie y la fecha de ingreso.
2. En **Arreglos → Crear arreglo**, registra el precio, las ocasiones y la receta. Abre la colección para consultar su disponibilidad.
3. Entra como cliente. Agrega el arreglo al carrito, pulsa **Finalizar compra** y selecciona una dirección guardada o **Agregar dirección**. Escoge la provincia, su ciudad, el destinatario y el horario. **Pagar** confirma el pago simulado y muestra el número de pedido.
4. En **Administración → Pedidos y producción**, abre ese número y pulsa **Marcar en preparación**. **Ver orden de producción** muestra la receta reservada y los lotes consumidos. El comprobante queda disponible desde el pedido. Luego pulsa **Marcar listo para entrega** y **Marcar enviado**.
5. En la cuenta cliente, abre **Mis pedidos → Actualizar pedidos**, elige el pedido enviado y pulsa **Confirmar que recibí mi pedido**. El historial muestra **Entregado** y la fecha efectiva.
6. En **Kardex** se pueden consultar las salidas, su motivo y su pedido asociado. En **Direcciones y ciudades** se puede agregar un destino y seleccionarlo enseguida en la tienda.

La restauración de sesión usa una cookie HTTP-only y consulta al servidor al recargar. El frontend solicita el catálogo, los filtros, los destinos, las opciones y las relaciones por API. El backend conserva el carrito, los pedidos y los datos de la simulación en PostgreSQL.

[Mapa de las 22 tablas y sus pantallas](https://github.com/EstebanSimbana/VIOLETTA_BACKEND#correspondencia-entre-tablas-y-secciones) · [Reglas de inventario y permisos](https://github.com/EstebanSimbana/VIOLETTA_BACKEND#inventario-y-permisos-de-edición)

`AUDITORIA.md` documenta la evaluación de la primera versión de la tienda.
