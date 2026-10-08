# Violetta — Carrito de compras floral

## Descripción

**Violetta** es un sitio web estático de comercio electrónico desarrollado para el Reto 1 de la asignatura Desarrollo en Plataformas. El proyecto integra HTML5 semántico, Tailwind CSS, JavaScript ES6+, carga de datos desde JSON, un carrito de compras persistente, validaciones con expresiones regulares, confirmación simulada de pedidos y prácticas de accesibilidad web.

El sitio no necesita backend ni servidor dinámico. Para desarrollo local se recomienda utilizar **Live Server** de Visual Studio Code, ya que los navegadores restringen la lectura de archivos JSON y módulos ES cuando el proyecto se abre directamente con `file://`.

## Estructura del proyecto

```text
Violetta/
├── index.html
├── README.md
├── package.json
├── .gitignore
├── assets/
│   ├── css/
│   │   ├── tailwind.css      # fuente de Tailwind
│   │   └── styles.css        # CSS compilado que usa el sitio
│   └── img/
│       └── hero-violetta.png
├── data/
│   └── productos.json
└── js/
    ├── app.js                # inicialización y eventos principales
    ├── repo.js               # lectura de productos.json
    ├── cart.js               # lógica del carrito
    ├── storage.js            # localStorage, sessionStorage, IndexedDB y cookies
    ├── validation.js         # regex y validación accesible
    └── view.js               # renderizado del catálogo y carrito
```

## Tecnologías utilizadas

- HTML5 semántico.
- Tailwind CSS 4.
- JavaScript ES6+ con módulos.
- Fetch API para cargar `data/productos.json`.
- DOM API y eventos.
- localStorage.
- sessionStorage.
- IndexedDB.
- Cookies.
- Expresiones regulares.
- Atributos ARIA y navegación por teclado.

## Funcionalidades principales

### Catálogo

Los productos se leen desde `data/productos.json` mediante Fetch API. Las tarjetas se crean dinámicamente con JavaScript. Es posible filtrar por Amor, Cumpleaños, Gratitud y Serenidad.

### Carrito de compras

El carrito permite:

- agregar productos;
- aumentar o disminuir cantidades;
- escribir una cantidad directamente;
- eliminar productos;
- vaciar el carrito;
- calcular subtotal;
- calcular una entrega estimada;
- calcular el total;
- conservar el contenido al recargar la página.

### Persistencia

El proyecto usa cuatro mecanismos del navegador:

1. **localStorage:** guarda el carrito y la fecha de su última actualización.
2. **sessionStorage:** recuerda el filtro de catálogo elegido durante la sesión actual.
3. **IndexedDB:** almacena una copia del catálogo para utilizarla como respaldo si el JSON no puede cargarse después de una primera visita exitosa.
4. **Cookies:** guarda durante 30 días la preferencia de contacto seleccionada en el formulario.

### Validaciones

El formulario utiliza expresiones regulares para validar:

- nombre;
- correo electrónico;
- número de celular ecuatoriano;
- longitud del mensaje.

Los errores se relacionan con sus campos mediante `aria-describedby` y se marca el estado mediante `aria-invalid`.

## Accesibilidad

El proyecto incorpora:

- estructura semántica con `header`, `nav`, `main`, `section`, `aside` y `footer`;
- enlace “Saltar al contenido”;
- textos alternativos en imágenes;
- navegación por teclado;
- foco visible con `:focus-visible`;
- mensajes dinámicos con `aria-live`;
- carrito con `role="dialog"` y `aria-modal="true"`;
- control del foco al abrir y cerrar el carrito;
- cierre de menú y carrito con la tecla Escape;
- acordeón con `aria-expanded` y `aria-controls`;
- soporte para `prefers-reduced-motion`;
- contraste visual suficiente en los principales componentes.

## Cómo ejecutar en Visual Studio Code

### Opción recomendada: Live Server

1. Descomprime la carpeta `Violetta`.
2. Ábrela desde Visual Studio Code con **File > Open Folder**.
3. Instala la extensión **Live Server** si no la tienes.
4. Haz clic derecho sobre `index.html`.
5. Selecciona **Open with Live Server**.

No se requiere servidor backend. Live Server únicamente sirve los archivos estáticos y permite que Fetch API lea `productos.json` correctamente.

### Tailwind CSS

El archivo `assets/css/styles.css` ya viene compilado, por lo que el sitio puede ejecutarse sin instalar dependencias.

Solo si deseas modificar las clases o el archivo fuente de Tailwind:

```bash
npm install
npm run dev
```

Para generar una versión minificada:

```bash
npm run build
```

## Publicación

El proyecto es completamente estático y puede publicarse en **GitHub Pages** o en **Neocities**. Al publicarlo deben conservarse las rutas y carpetas tal como están dentro del proyecto.

### GitHub Pages

Repositorio: [EstebanSimbana/PROYECTO_FINAL](https://github.com/EstebanSimbana/PROYECTO_FINAL).

Dirección de GitHub Pages: [Violetta](https://estebansimbana.github.io/PROYECTO_FINAL/).

1. Subir los cambios a la rama `main`.
2. Entrar en **Settings > Pages**.
3. Seleccionar **Deploy from a branch**, rama `main` y carpeta raíz `/`.
4. Guardar y esperar a que termine la publicación.

El archivo `.nojekyll` permite servir los archivos estáticos directamente. El CSS compilado está incluido; GitHub Pages no necesita ejecutar npm.

### Neocities

Se puede subir el contenido de la carpeta del proyecto respetando la estructura `assets`, `data` y `js`. No es necesario subir `node_modules`.

## Observaciones

- `node_modules` no se incluye en la entrega porque no es necesario para ejecutar la versión final.
- El sitio debe abrirse mediante un servidor estático local o desde un hosting. Abrir `index.html` directamente mediante `file://` puede bloquear Fetch API y los módulos ES por políticas de seguridad del navegador.
- La tarifa de entrega utilizada en el carrito es demostrativa y forma parte de la lógica académica del proyecto.


## Flujo de compra

1. El usuario explora el catálogo y agrega arreglos al carrito.
2. Puede aumentar, disminuir o eliminar productos y revisar subtotal, entrega y total.
3. El botón **Finalizar compra** lleva al formulario del pedido.
4. El formulario valida los datos y, al confirmar, genera un número de pedido con formato `VIO-XXXXXXXX`.
5. El pedido se guarda localmente en IndexedDB como demostración académica; no existe cobro real ni conexión con una pasarela de pagos.
6. Después de confirmar correctamente, el carrito se vacía.

## Imágenes del catálogo

Cada producto utiliza una imagen diferente y coherente con su descripción. La imagen principal y la de Mañana Bonita permanecen dentro de `assets/img/`; las otras fotografías del catálogo se cargan desde recursos web externos y se usan únicamente con fines de prototipo académico. Para visualizar todas las fotografías externas se requiere conexión a Internet.

`assets/img/manana-bonita.jpg`: [Vase of Ranunculus and Eucalyptus](https://commons.wikimedia.org/wiki/File:Vase_of_Ranunculus_and_Eucalyptus.jpg), de Anbertin20, bajo [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Archivo original sin modificaciones; el sitio ajusta su encuadre con CSS.
