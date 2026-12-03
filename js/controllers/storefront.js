import { catalog, options } from '../models/shop.js';
import { cart, loadCart, resetCart, updateCart } from '../models/cart.js';
import { canShop, session } from '../models/session.js';
import { openLogin } from './account.js';
import { applyProductFilter, renderCart, renderProducts } from '../views/storefront.js';
import { button, node, money, qs, qsa, status } from '../views/dom.js';

const grid = qs('[data-product-grid]');
const cartDialog = qs('#cart-panel');
const cartItems = qs('[data-cart-items]', cartDialog);
const cartStatus = qs('[data-cart-live]');
const closeCart = qs('[data-close-cart]');
let filters = ['todos'];
let catalogRequest = 0;
let chosenFilter = 'todos';
let busy = false;
let pendingProduct;

function setFilter(value) {
  chosenFilter = filters.includes(value) ? value : 'todos';
  const count = applyProductFilter(grid, chosenFilter);
  for (const button of qsa('[data-filter]')) {
    const selected = button.dataset.filter === chosenFilter;
    button.classList.toggle('is-active', selected);
    button.setAttribute('aria-pressed', String(selected));
    if (selected) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  }
  status(qs('[data-filter-status]'), grid.getAttribute('aria-busy') === 'true' ? '' : count + ' arreglos disponibles en esta vista.');
  qs('[data-empty-filter]').hidden = count !== 0 || !grid.children.length;
}

async function loadCatalog() {
  const turn = ++catalogRequest;
  const feedback = qs('[data-data-status]');
  const retry = qs('[data-retry-catalog]');
  status(feedback, 'Cargando colección…');
  retry.hidden = true;
  grid.setAttribute('aria-busy', 'true');
  try {
    const [products, config] = await Promise.all([catalog(), options()]);
    if (turn !== catalogRequest) return;
    filters = ['todos', ...config.ocasiones.map(row => row.id)];
    const filterButton = (id, name) => button(name, () => setFilter(id), 'filter-button', { 'data-filter': id });
    qs('.filters').replaceChildren(filterButton('todos', 'Todos'), ...config.ocasiones.map(row => filterButton(row.id, row.nombre)));
    qs('.occasion-grid').replaceChildren(...config.ocasiones.map((row, index) => {
      const link = node('a', { href: '#coleccion' }, node('span', { 'aria-hidden': 'true' }, String(index + 1).padStart(2, '0')),
        node('strong', {}, row.nombre), node('small', {}, row.detalle));
      link.addEventListener('click', () => setFilter(row.id));
      return link;
    }));
    renderProducts(grid, products);
    status(feedback, products.length ? '' : 'Por el momento la colección está vacía.');
  } catch (error) {
    if (turn !== catalogRequest) return;
    status(feedback, error.message, true);
    retry.hidden = false;
  } finally {
    if (turn === catalogRequest) {
      grid.setAttribute('aria-busy', 'false');
      setFilter(chosenFilter);
    }
  }
}

function openCart() {
  if (!cartDialog.open) cartDialog.showModal();
  closeCart.focus();
}

function drawCart() {
  const focused = cartItems.contains(document.activeElement) ? document.activeElement : null;
  const detail = focused?.closest('[data-cart-item]')?.dataset.cartItem;
  const action = focused?.dataset.cartAction;
  renderCart(cartItems, cart.data.items);
  if (detail && action) {
    const item = qsa('[data-cart-item]', cartItems).find(row => row.dataset.cartItem === detail);
    (qs('[data-cart-action="' + action + '"]', item ?? cartItems) ?? closeCart).focus({ preventScroll: true });
  }
  const { cantidad, subtotal, envio, total, actualizado } = cart.data;
  for (const badge of qsa('[data-cart-count]')) badge.textContent = String(cantidad);
  qs('[data-cart-subtotal]').textContent = money(subtotal);
  qs('[data-cart-delivery]').textContent = money(envio);
  qs('[data-cart-total]').textContent = money(total);
  qs('[data-clear-cart]').disabled = !cantidad;
  qs('[data-cart-checkout]').disabled = !cantidad && canShop();
  qs('[data-cart-checkout]').textContent = canShop() ? 'Finalizar compra' : 'Iniciar sesión';
  qs('[data-cart-updated]').textContent = actualizado
    ? 'Actualizado ' + new Intl.DateTimeFormat('es-EC', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Guayaquil' }).format(new Date(actualizado))
    : '';
}

async function mutate(method, productId, quantity, show = false) {
  if (busy) return;
  busy = true;
  const feedback = show && !cartDialog.open ? qs('[data-data-status]') : cartStatus;
  status(feedback, 'Actualizando carrito…');
  try {
    await updateCart(method, productId, quantity);
    status(feedback);
    if (show) openCart();
    status(cartStatus, method === 'POST' ? 'Arreglo agregado al carrito.' : 'Carrito actualizado.');
  } catch (error) {
    drawCart();
    status(feedback, error.message, true);
  } finally {
    busy = false;
  }
}

export function setupStorefront() {
  cart.addEventListener('change', drawCart);
  drawCart();
  window.addEventListener('violetta:catalogo', loadCatalog);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) void loadCatalog(); });
  qs('[data-retry-catalog]').addEventListener('click', loadCatalog);
  qsa('[data-open-cart]').forEach(button => button.addEventListener('click', openCart));
  closeCart.addEventListener('click', () => cartDialog.close());
  qs('[data-clear-cart]').addEventListener('click', () => mutate('DELETE'));
  qs('[data-cart-checkout]').addEventListener('click', () => {
    cartDialog.close();
    if (!canShop()) {
      openLogin('Ingresa con una cuenta de cliente para comprar.');
      return;
    }
    qs('#pedido').scrollIntoView({ block: 'start' });
    qs('[data-checkout] select').focus({ preventScroll: true });
  });
  grid.addEventListener('click', event => {
    const target = event.target.closest('[data-add-to-cart]');
    if (!target) return;
    if (!canShop()) {
      pendingProduct = target.dataset.addToCart;
      openLogin('Ingresa con una cuenta de cliente para guardar este arreglo en tu carrito.');
    } else {
      void mutate('POST', target.dataset.addToCart, 1, true);
    }
  });
  cartItems.addEventListener('click', event => {
    const target = event.target.closest('button[data-cart-action]');
    if (!target) return;
    const id = target.closest('[data-cart-item]').dataset.cartItem;
    const item = cart.data.items.find(row => row.producto.id === id);
    if (!item) return;
    const action = target.dataset.cartAction;
    if (action === 'remove' || (action === 'decrease' && item.cantidad === 1)) void mutate('DELETE', id);
    else void mutate('PUT', id, item.cantidad + (action === 'increase' ? 1 : -1));
  });
  cartItems.addEventListener('change', event => {
    const target = event.target.closest('input[data-cart-action="quantity"]');
    if (!target) return;
    if (!target.validity.valid || !target.value) {
      status(cartStatus, 'Ingresa una cantidad entera entre 1 y 99999.', true);
      drawCart();
      return;
    }
    void mutate('PUT', target.closest('[data-cart-item]').dataset.cartItem, Number(target.value));
  });

  session.addEventListener('login-canceled', () => { pendingProduct = undefined; });
  session.addEventListener('change', async () => {
    resetCart();
    status(cartStatus);
    const id = pendingProduct;
    pendingProduct = undefined;
    if (!canShop()) return;
    try {
      await loadCart();
      if (id) await mutate('POST', id, 1, true);
    } catch (error) {
      status(cartStatus, error.message, true);
    }
  });
  session.addEventListener('expired', () => {
    status(qs('[data-data-status]'), 'La sesión terminó. Puedes ingresar de nuevo para recuperar tu carrito.', true);
  });

  void loadCatalog();
}
