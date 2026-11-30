import { money } from './dom.js';

const escapeHTML = (value = '') => String(value ?? '')
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#039;');

function imageSource(value) {
  if (/^assets\/img\/[\w-]+\.(jpg|jpeg|png|webp|avif)$/i.test(value)) return value;
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && !url.username && !url.password) return url.href;
  } catch {
    // La imagen local también sirve como respaldo de arreglos sin foto.
  }
  return 'assets/img/hero-violetta.png';
}

export function renderProducts(container, products) {
  container.innerHTML = products.map(product => `
    <article class="product-card" data-product-card data-category="${escapeHTML(product.categorias.join(' '))}">
      <div class="product-image ${escapeHTML(product.crop)}">
        <img src="${escapeHTML(imageSource(product.imagen))}" alt="${escapeHTML(product.alt)}" referrerpolicy="no-referrer"
             width="1536" height="1024" loading="lazy">
      </div>
      <div class="product-info">
        <div>
          <p class="product-tag">${escapeHTML(product.detalle)}</p>
          <h3>${escapeHTML(product.nombre)}</h3>
          <p class="product-description">${escapeHTML(product.descripcion)}</p>
        </div>
        <p class="price">${money(product.precio)}</p>
      </div>
      <button class="card-action" type="button" data-add-to-cart="${escapeHTML(product.id)}"
              ${product.cantidadFabricable ? 'aria-label="Agregar ' + escapeHTML(product.nombre) + ' al carrito"' : 'disabled'}>
        ${product.cantidadFabricable ? 'Agregar al carrito <span aria-hidden="true">＋</span>' : 'Agotado'}
      </button>
    </article>
  `).join('');
}

export function applyProductFilter(container, filter) {
  const cards = [...container.querySelectorAll('[data-product-card]')];
  let visible = 0;
  for (const card of cards) {
    const show = filter === 'todos' || card.dataset.category.split(' ').includes(filter);
    card.hidden = !show;
    if (show) visible += 1;
  }
  return visible;
}

export function renderCart(container, items) {
  if (!items.length) {
    container.innerHTML = '<div class="empty-cart"><h3>Tu carrito está vacío</h3><p>Explora la colección para agregar un arreglo.</p></div>';
    return;
  }

  container.innerHTML = items.map(({ producto, cantidad, totalLinea }) => {
    const id = escapeHTML(producto.id);
    const name = escapeHTML(producto.nombre);
    return `
    <article class="cart-item" data-cart-item="${id}">
      <img src="${escapeHTML(imageSource(producto.imagen))}" alt="" width="96" height="96" referrerpolicy="no-referrer">
      <div class="cart-item-main">
        <div class="cart-item-heading">
          <div><h3>${name}</h3><p>${money(producto.precio)} c/u</p></div>
          <button class="icon-button" type="button" data-cart-action="remove" aria-label="Eliminar ${name} del carrito">×</button>
        </div>
        <div class="quantity-row">
          <div class="quantity-control" role="group" aria-label="Cantidad de ${name}">
            <button type="button" data-cart-action="decrease" aria-label="Disminuir cantidad de ${name}">−</button>
            <input type="number" min="1" max="99999" value="${cantidad}" inputmode="numeric" data-cart-action="quantity"
              aria-label="Cantidad de ${name}">
            <button type="button" data-cart-action="increase" aria-label="Aumentar cantidad de ${name}">+</button>
          </div>
          <strong>${money(totalLinea)}</strong>
        </div>
      </div>
    </article>`;
  }).join('');
}
