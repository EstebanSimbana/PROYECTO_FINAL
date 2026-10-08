import { loadProducts } from './repo.js';
import { Cart } from './cart.js';
import { storage, orderStore } from './storage.js';
import {
  renderProducts,
  applyProductFilter,
  renderCart,
  renderSummary,
  formatDateTime
} from './view.js';
import { setupValidation } from './validation.js';

const qs = (selector, context = document) => context.querySelector(selector);
const qsa = (selector, context = document) => [...context.querySelectorAll(selector)];

const state = {
  products: [],
  cart: null,
  filter: storage.getFilter()
};

const productGrid = qs('[data-product-grid]');
const filterStatus = qs('[data-filter-status]');
const dataStatus = qs('[data-data-status]');
const cartPanel = qs('[data-cart-panel]');
const cartOverlay = qs('[data-cart-overlay]');
const cartItems = qs('[data-cart-items]');
const cartCount = qs('[data-cart-count]');
const cartUpdated = qs('[data-cart-updated]');
const cartLive = qs('[data-cart-live]');
const openCartButtons = qsa('[data-open-cart]');
const closeCartButton = qs('[data-close-cart]');
let lastFocused = null;

function setupMenu() {
  const button = qs('.menu-toggle');
  const nav = qs('[data-nav]');
  const header = qs('[data-header]');
  const desktop = window.matchMedia('(min-width: 64rem)');
  if (!button || !nav) return;

  const focusable = () => qsa('a, button', nav).filter((element) => !element.disabled && element.getClientRects().length);
  const close = ({ restoreFocus = false } = {}) => {
    button.setAttribute('aria-expanded', 'false');
    qs('.sr-only', button).textContent = 'Abrir menú';
    nav.classList.remove('is-open');
    nav.setAttribute('aria-hidden', String(!desktop.matches));
    document.body.classList.remove('menu-open');
    if (restoreFocus) button.focus();
  };

  const sync = () => nav.setAttribute('aria-hidden', String(!desktop.matches && !nav.classList.contains('is-open')));

  button.addEventListener('click', () => {
    const open = button.getAttribute('aria-expanded') === 'true';
    button.setAttribute('aria-expanded', String(!open));
    qs('.sr-only', button).textContent = open ? 'Abrir menú' : 'Cerrar menú';
    nav.classList.toggle('is-open', !open);
    nav.setAttribute('aria-hidden', String(open));
    document.body.classList.toggle('menu-open', !open);
    if (!open) focusable()[0]?.focus();
  });

  qsa('a', nav).forEach((link) => link.addEventListener('click', () => close()));
  window.addEventListener('resize', () => {
    if (desktop.matches) close();
    sync();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && button.getAttribute('aria-expanded') === 'true') {
      close({ restoreFocus: true });
      return;
    }
    if (event.key !== 'Tab' || button.getAttribute('aria-expanded') !== 'true') return;
    const items = [button, ...focusable()];
    if (event.shiftKey && document.activeElement === items[0]) {
      event.preventDefault();
      items.at(-1)?.focus();
    } else if (!event.shiftKey && document.activeElement === items.at(-1)) {
      event.preventDefault();
      items[0]?.focus();
    }
  });

  sync();
  window.addEventListener('scroll', () => header?.classList.toggle('is-scrolled', window.scrollY > 8), { passive: true });
}

function setupAccordion() {
  qsa('.accordion button').forEach((button) => {
    button.addEventListener('click', () => {
      const answer = qs('.answer', button.closest('article'));
      const expanded = button.getAttribute('aria-expanded') === 'true';
      button.setAttribute('aria-expanded', String(!expanded));
      answer.hidden = expanded;
      qs('[aria-hidden]', button).textContent = expanded ? '+' : '−';
    });
  });
}

function setFilter(filter) {
  state.filter = filter;
  storage.saveFilter(filter);
  const visible = applyProductFilter(productGrid, filter);

  qsa('[data-filter]').forEach((button) => {
    const active = button.dataset.filter === filter;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
    active ? button.setAttribute('aria-current', 'true') : button.removeAttribute('aria-current');
  });

  if (filterStatus) filterStatus.textContent = `${visible} arreglos visibles.`;
}

function setupFilters() {
  qsa('[data-filter]').forEach((button) => button.addEventListener('click', () => setFilter(button.dataset.filter)));
  qsa('[data-filter-link]').forEach((link) => link.addEventListener('click', () => setFilter(link.dataset.filterLink)));
}

function openCart() {
  lastFocused = document.activeElement;
  cartPanel.hidden = false;
  cartOverlay.hidden = false;
  requestAnimationFrame(() => {
    cartPanel.classList.add('is-open');
    cartOverlay.classList.add('is-open');
  });
  document.body.classList.add('cart-open');
  closeCartButton?.focus();
}

function closeCart() {
  cartPanel.classList.remove('is-open');
  cartOverlay.classList.remove('is-open');
  document.body.classList.remove('cart-open');
  window.setTimeout(() => {
    cartPanel.hidden = true;
    cartOverlay.hidden = true;
  }, 200);
  lastFocused?.focus?.();
}

function updateCartUI(message = '') {
  const focusedControl = cartItems.contains(document.activeElement) ? document.activeElement : null;
  const focusedAttribute = focusedControl && ['data-remove', 'data-increase', 'data-decrease', 'data-quantity']
    .find((attribute) => focusedControl.hasAttribute(attribute));
  const focusedValue = focusedAttribute && focusedControl.getAttribute(focusedAttribute);
  const itemIndex = focusedControl && qsa('[data-cart-item]', cartItems).indexOf(focusedControl.closest('[data-cart-item]'));

  renderCart(cartItems, state.cart);
  // El render reemplaza los controles; conserva el foco incluso al eliminar una fila.
  if (focusedAttribute) {
    const items = qsa('[data-cart-item]', cartItems);
    const nextItem = items[Math.min(itemIndex, items.length - 1)];
    const nextControl = qs(`[${focusedAttribute}="${focusedValue}"]`, cartItems)
      || qs('[data-remove]', nextItem || cartItems) || closeCartButton;
    nextControl?.focus({ preventScroll: true });
  }
  renderSummary(state.cart, {
    count: cartCount,
    subtotal: qs('[data-cart-subtotal]'),
    delivery: qs('[data-cart-delivery]'),
    total: qs('[data-cart-total]')
  });
  cartUpdated.textContent = formatDateTime(storage.getLastUpdated());
  if (message) cartLive.textContent = message;
}

function setupCart() {
  openCartButtons.forEach((button) => button.addEventListener('click', openCart));
  closeCartButton?.addEventListener('click', closeCart);
  cartOverlay?.addEventListener('click', closeCart);
  qs('[data-clear-cart]')?.addEventListener('click', () => {
    state.cart.clear();
    updateCartUI('Carrito vaciado.');
  });

  qs('[data-cart-checkout]')?.addEventListener('click', () => {
    if (!state.cart.getCount()) {
      cartLive.textContent = 'Agrega al menos un arreglo antes de finalizar la compra.';
      return;
    }
    closeCart();
    qs('#pedido')?.scrollIntoView({ behavior: 'smooth' });
    window.setTimeout(() => qs('#name')?.focus(), 250);
  });

  productGrid.addEventListener('click', (event) => {
    const button = event.target.closest('[data-add-to-cart]');
    if (!button) return;
    const product = state.products.find((item) => item.id === Number(button.dataset.addToCart));
    if (!product) return;
    state.cart.add(product.id);
    updateCartUI(`${product.nombre} fue agregado al carrito.`);
    openCart();
  });

  cartItems.addEventListener('click', (event) => {
    const remove = event.target.closest('[data-remove]');
    const increase = event.target.closest('[data-increase]');
    const decrease = event.target.closest('[data-decrease]');

    if (remove) {
      state.cart.remove(remove.dataset.remove);
      updateCartUI('Producto eliminado del carrito.');
    }
    if (increase) {
      const item = state.cart.items.find((entry) => entry.id === Number(increase.dataset.increase));
      state.cart.setQuantity(increase.dataset.increase, (item?.quantity || 1) + 1);
      updateCartUI('Cantidad actualizada.');
    }
    if (decrease) {
      const item = state.cart.items.find((entry) => entry.id === Number(decrease.dataset.decrease));
      if ((item?.quantity || 1) <= 1) state.cart.remove(decrease.dataset.decrease);
      else state.cart.setQuantity(decrease.dataset.decrease, item.quantity - 1);
      updateCartUI('Cantidad actualizada.');
    }
  });

  cartItems.addEventListener('change', (event) => {
    const input = event.target.closest('[data-quantity]');
    if (!input) return;
    state.cart.setQuantity(input.dataset.quantity, input.value);
    updateCartUI('Cantidad actualizada.');
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && cartPanel.classList.contains('is-open')) closeCart();
    if (event.key !== 'Tab' || !cartPanel.classList.contains('is-open')) return;

    const focusable = qsa('button, input, a[href], select, textarea', cartPanel).filter((element) => !element.disabled && element.getClientRects().length);
    const first = focusable[0];
    const last = focusable.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  });
}

function setupOrderForm() {
  const form = qs('[data-order-form]');
  if (!form) return;

  const preference = qs('#contactPreference');
  const savedPreference = storage.getContactPreference();
  if (savedPreference && [...preference.options].some((option) => option.value === savedPreference)) {
    preference.value = savedPreference;
  }

  preference.addEventListener('change', () => {
    if (preference.value) storage.setContactPreference(preference.value);
  });

  setupValidation(form, async (data) => {
    const status = qs('[data-form-status]', form);
    if (!state.cart || !state.cart.getCount()) {
      status.textContent = 'Tu carrito está vacío. Agrega al menos un arreglo antes de confirmar el pedido.';
      qs('[data-open-cart]')?.focus();
      return false;
    }

    storage.setContactPreference(data.contactPreference);
    const orderId = `VIO-${Date.now().toString().slice(-8)}`;
    const order = {
      id: orderId,
      createdAt: new Date().toISOString(),
      customer: data,
      items: state.cart.getDetailedItems().map(({ product, quantity, lineTotal }) => ({
        id: product.id, nombre: product.nombre, precio: product.precio, quantity, lineTotal
      })),
      subtotal: state.cart.getSubtotal(),
      delivery: state.cart.getDeliveryFee(),
      total: state.cart.getTotal()
    };

    try {
      await orderStore.save(order);
      state.cart.clear();
      updateCartUI('Pedido confirmado.');
      status.textContent = `¡Pedido confirmado! Tu número es ${orderId}. Guárdalo como referencia.`;
      return true;
    } catch (error) {
      console.error(error);
      status.textContent = 'No pudimos confirmar el pedido en este momento. Inténtalo nuevamente.';
      return false;
    }
  });
}

async function init() {
  setupMenu();
  setupAccordion();
  setupFilters();
  setupOrderForm();
  qs('[data-year]').textContent = new Date().getFullYear();

  try {
    const result = await loadProducts();
    state.products = result.products;
    renderProducts(productGrid, state.products);
    productGrid.setAttribute('aria-busy', 'false');
    state.cart = new Cart(state.products);
    setupCart();
    setFilter(state.filter);
    updateCartUI();
    if (dataStatus) {
      dataStatus.textContent = 'Catálogo listo.';
    }
  } catch (error) {
    console.error(error);
    if (dataStatus) dataStatus.textContent = 'No se pudo cargar el catálogo. Abre el proyecto con Live Server o publícalo en un hosting estático.';
    productGrid.setAttribute('aria-busy', 'false');
    productGrid.innerHTML = '<p class="load-error" role="alert">No se pudo cargar el catálogo. Inicia el proyecto con Live Server para permitir la lectura de productos.json.</p>';
  }
}

init();
