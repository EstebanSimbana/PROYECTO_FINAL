const money = new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD' });

const escapeHTML = (value = '') => String(value)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#039;');

export const formatMoney = (value) => money.format(value);

export function renderProducts(container, products) {
  container.innerHTML = products.map((product) => `
    <article class="product-card" data-product-card data-category="${escapeHTML(product.categorias.join(' '))}">
      <div class="product-image ${escapeHTML(product.crop)}">
        <img src="${escapeHTML(product.imagen)}" alt="${escapeHTML(product.alt)}" width="1536" height="1024" loading="lazy">
      </div>
      <div class="product-info">
        <div>
          <p class="product-tag">${escapeHTML(product.detalle)}</p>
          <h3>${escapeHTML(product.nombre)}</h3>
          <p class="product-description">${escapeHTML(product.descripcion)}</p>
        </div>
        <p class="price">${money.format(product.precio)}</p>
      </div>
      <button class="card-action" type="button" data-add-to-cart="${product.id}" aria-label="Agregar ${escapeHTML(product.nombre)} al carrito">
        Agregar al carrito <span aria-hidden="true">＋</span>
      </button>
    </article>
  `).join('');
}

export function applyProductFilter(container, filter) {
  const cards = [...container.querySelectorAll('[data-product-card]')];
  let visible = 0;

  cards.forEach((card) => {
    const categories = card.dataset.category.split(' ');
    const show = filter === 'todos' || categories.includes(filter);
    card.hidden = !show;
    if (show) visible += 1;
  });

  return visible;
}

export function renderCart(container, cart) {
  const items = cart.getDetailedItems();
  if (!items.length) {
    container.innerHTML = `
      <div class="empty-cart">
        <p aria-hidden="true" class="empty-cart-icon">✿</p>
        <h3>Tu carrito está vacío</h3>
        <p>Agrega un arreglo de la colección para comenzar.</p>
      </div>`;
    return;
  }

  container.innerHTML = items.map(({ product, quantity, lineTotal }) => `
    <article class="cart-item" data-cart-item="${product.id}">
      <img src="${escapeHTML(product.imagen)}" alt="" width="96" height="96">
      <div class="cart-item-main">
        <div class="cart-item-heading">
          <div><h3>${escapeHTML(product.nombre)}</h3><p>${money.format(product.precio)} c/u</p></div>
          <button class="icon-button" type="button" data-remove="${product.id}" aria-label="Eliminar ${escapeHTML(product.nombre)} del carrito">×</button>
        </div>
        <div class="quantity-row">
          <div class="quantity-control" role="group" aria-label="Cantidad de ${escapeHTML(product.nombre)}">
            <button type="button" data-decrease="${product.id}" aria-label="Disminuir cantidad de ${escapeHTML(product.nombre)}">−</button>
            <input type="number" min="1" max="99" value="${quantity}" inputmode="numeric" data-quantity="${product.id}" aria-label="Cantidad de ${escapeHTML(product.nombre)}">
            <button type="button" data-increase="${product.id}" aria-label="Aumentar cantidad de ${escapeHTML(product.nombre)}">+</button>
          </div>
          <strong>${money.format(lineTotal)}</strong>
        </div>
      </div>
    </article>
  `).join('');
}

export function renderSummary(cart, elements) {
  elements.count.textContent = String(cart.getCount());
  elements.subtotal.textContent = money.format(cart.getSubtotal());
  elements.delivery.textContent = money.format(cart.getDeliveryFee());
  elements.total.textContent = money.format(cart.getTotal());
}

export function formatDateTime(iso) {
  if (!iso) return 'Sin cambios todavía';
  const date = new Date(iso);
  return new Intl.DateTimeFormat('es-EC', {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(date);
}
