# Violetta Floristería

Tienda académica de arreglos florales predefinidos. Violetta permite consultar la colección, registrar una cuenta, guardar direcciones, administrar un carrito persistente y seguir un pedido hasta su entrega. El personal opera pedidos, pagos de prueba, inventario y comprobantes.

- [Tienda en GitHub Pages](https://estebansimbana.github.io/PROYECTO_FINAL/)
- [Tienda y API en Render](https://violetta-floristeria-api.onrender.com/)
- [Estado de la API y PostgreSQL](https://violetta-floristeria-api.onrender.com/api/v1/salud)

Usa cuentas y datos ficticios. El alcance académico utiliza pagos simulados y comprobantes internos.

## Ejecutar en local

Necesitas Node.js 22 o superior, npm y PostgreSQL 15 o superior. Crea una base de datos vacía, por ejemplo `violetta`. Desde la raíz del repositorio ejecuta:

```bash
cd server
npm ci
cp .env.example .env
```

En PowerShell usa `Copy-Item .env.example .env`. Define `DATABASE_URL` y elige `SEED_ADMIN_PASSWORD` con al menos 12 caracteres y un máximo de 72 bytes. Las variables `SEED_ADMIN_ID` y `SEED_ADMIN_EMAIL` identifican la cuenta inicial. Conserva la clave fuera del repositorio.

```bash
npm run db:generate
npm run db:deploy
npm run db:seed
npm start
```

Abre [localhost:5050](http://localhost:5050/). El mismo puerto sirve la tienda y la API. Para una separación local, sirve la raíz con Live Server en el puerto 5500 y agrega su origen exacto a `CORS_ORIGINS`. Las hojas de estilo compiladas forman parte del repositorio. Para editarlas, usa `npm install` y `npm run build` en la raíz.

| Variable | Finalidad |
|---|---|
| `DATABASE_URL` | Conexión PostgreSQL. Selecciona el esquema con `?schema=...` o `DATABASE_SCHEMA`. |
| `DATABASE_SCHEMA` | Esquema explícito de la aplicación. El despliegue de Violetta usa `violetta`. |
| `PORT` | Puerto HTTP. Por defecto, 5050. Render asigna el puerto de producción. |
| `CORS_ORIGINS` | Orígenes habilitados, separados por comas y sin rutas ni barra final. |
| `DELIVERY_FEE` | Tarifa de entrega a domicilio en USD. Por defecto, 5.00. |
| `IVA_PORCENTAJE` | Tasa de prueba usada al emitir el comprobante. Por defecto, 0. |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_ID`, `SEED_ADMIN_PASSWORD` | Datos de inicialización del primer administrador. El seed deja intacta la contraseña de una cuenta creada. |

## Arquitectura y modelo

| Capa | Ubicación | Responsabilidad |
|---|---|---|
| Modelo del frontend | `js/models/` | Fetch, sesión, carrito y acceso a recursos. |
| Vista del frontend | `index.html`, `js/views/`, `assets/css/` | HTML semántico, componentes DOM, formularios y estados visibles. |
| Controlador del frontend | `js/controllers/`, `js/app.js` | Navegación, eventos, coordinación de peticiones y foco. |
| Rutas y middleware del backend | `server/routes/`, `server/middleware/` | Recursos HTTP, CORS, autenticación, roles, validación y errores. |
| Controlador del backend | `server/controllers/` | Recibe entradas validadas y entrega respuestas JSON con códigos HTTP. |
| Servicios y modelo del backend | `server/services/`, `server/models/` | Reglas de negocio, transacciones y consultas de repositorios con Prisma. |
| Persistencia | `server/prisma/` | 22 modelos relacionales, migraciones SQL y seed con el catálogo original. |

El cliente envía solicitudes a la API por Fetch. Express valida la identidad y los datos y llama a los controladores. Prisma mantiene una instancia por proceso. El panel de tablas usa una lista cerrada de modelos y selecciona columnas de consulta seguras.

| Área | Tablas |
|---|---|
| Cuentas | `usuario`, `rol`, `usuario_rol`, `direccion` |
| Catálogo | `producto`, `componente`, `producto_componente` |
| Compras | `proveedor`, `proveedor_componente`, `compra`, `detalle_compra` |
| Inventario | `lote`, `movimiento_inventario`, `reserva_inventario` |
| Pedido | `detalle_carrito`, `pedido`, `detalle_pedido`, `historial_estado_pedido` |
| Pago, entrega y factura | `pago`, `entrega`, `factura`, `detalle_factura` |

El MER mantiene 8 claves primarias compuestas y 30 relaciones foráneas. Las migraciones aplican restricciones de dominio, índices y unicidad. El seed crea roles, el administrador inicial, los seis arreglos, sus recetas y lotes de demostración. Se puede ejecutar otra vez y conserva precios, contraseñas y movimientos ya registrados.

El carrito reside en PostgreSQL y pertenece al cliente autenticado. El checkout reúne pedido, líneas, pago, entrega e historial en una transacción serializable. Puede repetirse con el mismo `Idempotency-Key` para recuperar el pedido tras una interrupción de red. El precio histórico se conserva en el detalle. La disponibilidad resulta de movimientos, caducidad y reservas. La preparación consume primero los lotes utilizables con caducidad más cercana. Las bajas del catálogo conservan referencias históricas.

## Autenticación y permisos

La entrega aplica la excepción del docente al criterio 5 de la rúbrica. Violetta usa **sesiones en servidor con identificadores opacos**. La API comprueba expiración, cuenta activa y roles de base de datos en cada ruta protegida.

- En el sitio servido por Express se emite una cookie `HttpOnly`, `SameSite=Lax` y `Secure` en producción.
- Desde GitHub Pages el cliente recibe un identificador de sesión opaco por HTTPS y lo envía como `Authorization: Bearer`. Lo mantiene en memoria mientras se usa la página. Al recargar, el cliente puede volver a iniciar sesión para recuperar el carrito.
- Las sesiones vencen tras dos horas y se revocan al cerrar sesión. El proceso conserva las sesiones en memoria, por lo que un reinicio de Render solicita un nuevo inicio de sesión. PostgreSQL conserva carritos, pedidos y demás registros.
- El registro público asigna `CLI`. `EMP` atiende operaciones. `ADM` mantiene catálogo, cuentas, roles y consulta administrativa. Los roles viven en `usuario_rol`. El campo calculado `rol` presenta `admin` para `ADM` y `user` para las demás cuentas.

Se aplican bcrypt con factor de trabajo 12, límites de peticiones y de tamaño de JSON, lista permitida de orígenes, Helmet, política CSP, validación y sanitización por campo, protección mediante cabecera propia contra peticiones de modificación desde formularios externos, serialización segura de datos y consultas parametrizadas. Revisa las guías de [gestión de sesiones](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) y [almacenamiento de contraseñas](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html).

## API REST

Prefijo recomendado `/api/v1`. También está disponible `/api`. En POST, PUT, PATCH y DELETE agrega `X-Violetta-Request: 1`. Para cuerpo JSON agrega `Content-Type: application/json`. Las listas paginadas incluyen `data`, `page`, `limit`, `total` y `totalPages`.

| Recurso | Método y ruta | Acceso |
|---|---|---|
| Salud | GET `/salud` | Público |
| Cuenta | POST `/auth/register`, `/auth/login`, `/auth/logout` y GET `/auth/me` | Cuenta propia para consultar la identidad |
| Catálogo | GET `/productos`, `/productos/:id`, `/productos/:id/disponibilidad` | Público |
| Arreglos | POST `/productos`, PUT y DELETE `/productos/:id`, PUT `/productos/:id/receta` | ADMINISTRADOR |
| Direcciones | GET y POST `/direcciones`, PUT y DELETE `/direcciones/:id` | CLIENTE propietario |
| Carrito | GET y DELETE `/carrito`, POST `/carrito/items`, PUT y DELETE `/carrito/items/:productoId` | CLIENTE propietario |
| Pedidos | POST `/pedidos`, GET `/pedidos/mis-pedidos` | CLIENTE propietario |
| Seguimiento | GET `/pedidos/:id`, `/pedidos/:id/historial`, `/pedidos/:id/entrega` y PATCH `/pedidos/:id/cancelar` | Propietario o personal |
| Operación | GET `/pedidos` y PATCH `/pedidos/:id/estado` | EMPLEADO o ADMINISTRADOR |
| Pagos | POST `/pedidos/:id/pagos` y PATCH `/pedidos/:id/pagos/:pagoId/referencia` | CLIENTE propietario |
| Verificación | PATCH `/pedidos/:id/pagos/:pagoId/confirmar` o `/rechazar` | EMPLEADO o ADMINISTRADOR |
| Entregas y comprobantes | GET `/entregas` y `/facturas`, POST `/pedidos/:id/factura` | EMPLEADO o ADMINISTRADOR |
| Consulta de comprobante | GET `/pedidos/:id/factura` o `/facturas/:id` | Propietario o personal |
| Inventario | GET `/componentes`, `/inventario/lotes`, `/inventario/movimientos`, `/inventario/reservas` y `/inventario/alertas` | EMPLEADO o ADMINISTRADOR |
| Ajustes | POST `/inventario/ajustes` y PATCH `/inventario/lotes/:id/estado` | EMPLEADO o ADMINISTRADOR |
| Compras y proveedores | GET y POST `/compras`, GET `/compras/:id`, GET y POST `/proveedores`, PUT `/proveedores/:id/componentes` | EMPLEADO o ADMINISTRADOR |
| Mantenimiento | POST `/componentes`, PUT y DELETE `/componentes/:id`, DELETE `/proveedores/:id` | ADMINISTRADOR |
| Panel operativo | GET `/admin/resumen` y `/admin/productos` | EMPLEADO o ADMINISTRADOR |
| Roles | GET `/admin/roles`, GET y POST `/admin/usuarios`, PATCH `/admin/usuarios/:id/estado`, PUT `/admin/usuarios/:id/roles` | ADMINISTRADOR |
| Consulta del MER | GET `/admin/tablas`, `/admin/tablas/:tabla/meta`, `/admin/tablas/:tabla` y `/admin/tablas/:tabla/:id` | ADMINISTRADOR |

La API devuelve `201` al crear un recurso, `204` en bajas sin cuerpo, `400` para entradas inválidas, `401` para sesiones ausentes o caducadas, `403` para permisos insuficientes, `404` para recursos inaccesibles y `409` cuando una regla de estado o integridad impide una operación.

## Pruebas y demostración

Aplica migraciones y seed a una base de pruebas independiente. Usa la misma clave de administrador inicial en el seed y en la prueba. En `server/.env` define `TEST_DATABASE_URL` para esa base y ejecuta `npm test` desde `server/`. Las pruebas escriben cuentas, pedidos y movimientos ficticios.

| Criterio | Evidencia |
|---|---|
| MVC frontend | Modelos, vistas y controladores en `js/`. |
| MVC backend | Rutas, middleware, controladores, servicios y repositorios en `server/`. |
| Prisma y persistencia | Dos migraciones, seed repetible, 22 tablas y operaciones en PostgreSQL. |
| REST | Rutas versionadas, DTO, validaciones, paginación y estados HTTP. |
| Autenticación | Sesiones revocables como excepción a JWT acordada para la entrega. |
| Autorización | Registro cliente y restricciones de rol y propiedad comprobadas en la API. |
| Seguridad | bcrypt, CORS, Helmet, límites, validación de entradas, selección segura de campos y CSP. |
| Frontend | Agregar un arreglo, ajustar cantidades, guardar dirección, confirmar pedido y consultar historial. |
| Accesibilidad | Etiquetas, enlace de salto, controles nativos, navegación por teclado, diálogos modales, indicación de foco y regiones de estado. |
| Documentación | Instalación, modelo, API, configuración y guía de pruebas en este README. |

Para defender la entrega, registra un cliente ficticio y realiza un pedido. Muestra el historial desde la cuenta. Después ingresa al panel administrativo, consulta el mismo pedido y demuestra el CRUD de un arreglo y el avance del pedido por sus estados. La cuenta de administración inicial del despliegue usa `administracion@violetta.example`. El propietario del servicio puede consultar `SEED_ADMIN_PASSWORD` en la sección **Environment** de Render.

## Despliegue

GitHub Pages sirve el frontend estático. La etiqueta `violetta-api` en `index.html` identifica el backend autorizado. El `render.yaml` arranca el API como servicio Node.js gratuito en Oregon, aplica las migraciones, carga el seed y publica el chequeo `/api/v1/salud`. El nombre de la instancia PostgreSQL se configura mediante `fromDatabase` para que Render inyecte la conexión privada.

Violetta se conecta al esquema `violetta` de `bdproductos-db` para compartir la instancia gratuita con el ejercicio anterior. El panel de Render indica el **19 de diciembre de 2026** como vencimiento de esa instancia. Para continuar después de esa fecha se necesita una conexión PostgreSQL activa con los datos del esquema.
