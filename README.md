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

## Demostración

1. Como cliente, agrega un arreglo, cambia la cantidad, confirma el pedido y revísalo en **Mis pedidos**.
2. Como administrador, entra a **Administración** para consultar ese pedido y gestionar los arreglos.
3. Usa datos ficticios. Los pagos y comprobantes corresponden al ejercicio académico.

La entrega aplica sesiones de servidor según la excepción del criterio JWT confirmada para el proyecto. El README del backend documenta la autenticación, la API REST, CORS, las migraciones de Prisma y las 22 tablas del modelo.

`AUDITORIA.md` documenta la evaluación de la primera versión de la tienda.
