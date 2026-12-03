import { cart, resetCart } from '../models/cart.js';
import * as shop from '../models/shop.js';
import { canShop, session } from '../models/session.js';
import { button, field, formErrors, money, node, option, pager, qs, qsa, status, today, values } from '../views/dom.js';
import { orderDetails } from '../views/orders.js';

const checkoutForm = qs('[data-checkout]');
const checkoutStatus = qs('[data-checkout-status]');
const addressDialog = qs('#address-dialog');
const addressForm = qs('[data-address-form]');
const addressStatus = qs('[data-address-status]');
const ordersStatus = qs('[data-orders-status]');
const addressDialogStatus = qs('[data-address-dialog-status]');
let addressId;
let addressTurn = 0;
let historyTurn = 0;
let checkoutKey;
let sending = false;
let draft = new Map();
let orderPage = 1;

let locations = {};
let locationRequest = 0;
function cityChoices(province, current = '') {
  const cities = locations[province] ?? [];
  const control = addressForm.elements.ciudad;
  control.replaceChildren(option('', 'Selecciona una ciudad'), ...cities.map(city => option(city, city)));
  control.disabled = !cities.length;
  if (cities.includes(current)) control.value = current;
}

async function modalAddress(row) {
  const turn = ++locationRequest;
  addressId = row?.id;
  addressForm.reset();
  qsa('[aria-invalid]', addressForm).forEach(control => control.removeAttribute('aria-invalid'));
  const province = addressForm.elements.provincia;
  province.replaceChildren(option('', 'Selecciona una provincia'));
  cityChoices('');
  if (row) for (const control of addressForm.elements) {
    if (control.name === 'principal') control.checked = row.principal === 'S';
    else if (control.name) control.value = row[control.name] ?? '';
  }
  qs('#address-title').textContent = row ? 'Editar dirección' : 'Agregar dirección';
  addressDialog.showModal();
  status(addressDialogStatus, 'Cargando destinos…');
  try {
    const catalog = await shop.destinations();
    if (turn !== locationRequest || !addressDialog.open) return;
    locations = catalog;
    if (row) {
      locations[row.provincia] ??= [];
      if (!locations[row.provincia].includes(row.ciudad)) locations[row.provincia].push(row.ciudad);
    }
    province.append(...Object.keys(locations).map(name => option(name, name)));
    province.value = row?.provincia ?? '';
    cityChoices(province.value, row?.ciudad);
    status(addressDialogStatus);
  } catch (error) { status(addressDialogStatus, error.message, true); }
}

async function refreshAddresses(preferredId) {
  const turn = ++addressTurn;
  const addressList = qs('[data-addresses]');
  status(addressStatus, 'Cargando direcciones…');
  try {
    const rows = await shop.addresses();
    if (turn !== addressTurn || !canShop()) return;
    const selector = checkoutForm.elements.direccionId;
    const previous = preferredId ? String(preferredId) : selector.value;
    selector.replaceChildren(option('', 'Selecciona una dirección'));
    addressList.replaceChildren();
    if (!rows.length) addressList.append(node('p', { class: 'hint' }, 'Guarda una dirección para solicitar entrega.'));
    for (const row of rows) {
      const label = row.alias || row.callePrincipal;
      selector.append(option(row.id, label + ' · ' + row.ciudad));
      addressList.append(node('article', { class: 'panel-details' },
        node('h4', {}, label + (row.principal === 'S' ? ' · Principal' : '')),
        node('p', {}, row.callePrincipal + ', ' + row.ciudad),
        node('div', { class: 'panel-actions' },
          button('Editar', () => modalAddress(row), 'button-secondary', { 'aria-label': 'Editar dirección ' + label }),
          button('Eliminar', async event => {
            if (!window.confirm('¿Quitar la dirección ' + label + '?')) return;
            event.currentTarget.disabled = true;
            try {
              await shop.dropAddress(row.id);
              await refreshAddresses();
              qs('[data-add-address]').focus();
              status(addressStatus, 'Dirección eliminada.');
            } catch (error) {
              status(addressStatus, error.message, true);
              event.target.disabled = false;
            }
          }, 'button-secondary', { 'aria-label': 'Eliminar dirección ' + label })
        )
      ));
    }
    const selected = rows.find(row => String(row.id) === previous) ?? rows.find(row => row.principal === 'S');
    if (selected) selector.value = String(selected.id);
    status(addressStatus);
  } catch (error) {
    if (turn === addressTurn) status(addressStatus, error.message, true);
  }
}

async function refreshOrders(page = 1, focusedId) {
  if (!canShop()) return;
  const turn = ++historyTurn;
  orderPage = page;
  status(ordersStatus, 'Cargando pedidos…');
  try {
    const result = await shop.orderHistory(page);
    if (!canShop() || turn !== historyTurn) return;
    const handlers = {
      fetchInvoice: shop.orderInvoice,
      execute: async (id, path, method, body) => {
        await shop.orderCommand(id, path, method, body);
        await refreshOrders(orderPage, id);
        status(ordersStatus, 'Pedido actualizado.');
      }
    };
    const target = qs('[data-orders]');
    const cards = result.data.map(order => {
      const card = orderDetails(order, handlers);
      if (order.id === focusedId) card.open = true;
      return card;
    });
    target.replaceChildren(...cards);
    target.append(pager(result, number => refreshOrders(number)));
    status(ordersStatus, cards.length ? '' : 'Aún no has realizado pedidos.');
    if (focusedId) qs('details[open] summary', target)?.focus();
  } catch (error) {
    if (turn === historyTurn) status(ordersStatus, error.message, true);
  }
}

function refreshCheckout() {
  qs('[data-checkout-total]').textContent = cart.data.cantidad
    ? 'Total del pedido ' + money(cart.data.total)
    : 'Agrega al menos un arreglo al carrito.';
  qs('button[type="submit"]', checkoutForm).disabled = !cart.data.cantidad || sending;
}

function drawDedications() {
  const container = qs('[data-dedications]');
  const entries = cart.data.items.map(({ producto }) => field('Dedicatoria para ' + producto.nombre + ' (opcional)',
    node('textarea', {
      rows: 2, maxlength: 250, 'data-message-for': producto.id
    }, draft.get(producto.id) ?? '')
  ));
  container.replaceChildren(...entries);
}

function clearCheckout() {
  checkoutForm.reset();
  checkoutForm.elements.fechaProgramada.min = today();
  checkoutForm.elements.fechaProgramada.value = today();
  draft = new Map();
  checkoutKey = undefined;
  status(checkoutStatus);
}

function syncCustomer() {
  const shopEnabled = canShop();
  checkoutForm.hidden = !shopEnabled;
  qs('[data-checkout-guest]').hidden = shopEnabled;
  addressTurn += 1;
  historyTurn += 1;
  qs('[data-addresses]').replaceChildren();
  qs('[data-orders]').replaceChildren();
  checkoutForm.elements.direccionId.replaceChildren();
  if (addressDialog.open) addressDialog.close();
  clearCheckout();
  const user = session.user;
  qs('[data-checkout-message]').textContent = user
    ? 'Tu cuenta necesita el rol Cliente para realizar pedidos.'
    : 'Inicia sesión para guardar tu carrito y confirmar tu pedido.';
  qs('[data-checkout-account]').textContent = user ? 'Mi cuenta' : 'Iniciar sesión';
  if (shopEnabled) {
    checkoutForm.elements.nombreDestinatario.value = user.nombre + ' ' + user.apellido;
    checkoutForm.elements.telefonoDestinatario.value = user.telefono ?? '';
    shop.options().then(({ franjas }) => {
      const labels = { MANANA: 'Mañana', TARDE: 'Tarde', NOCHE: 'Noche' };
      checkoutForm.elements.franja.replaceChildren(...franjas.map(slot => option(slot, labels[slot] ?? slot)));
    }).catch(error => status(checkoutStatus, error.message, true));
    void refreshAddresses();
    void refreshOrders();
  }
  refreshCheckout();
}

export function setupCustomer() {
  checkoutForm.elements.fechaProgramada.min = today();
  addressForm.elements.provincia.addEventListener('change', event => cityChoices(event.target.value));
  qs('[data-checkout-address]').addEventListener('click', () => modalAddress());
  checkoutForm.addEventListener('input', event => {
    if (event.target.dataset.messageFor) draft.set(event.target.dataset.messageFor, event.target.value);
  });
  cart.addEventListener('change', () => {
    drawDedications();
    refreshCheckout();
  });
  qs('[data-add-address]').addEventListener('click', () => modalAddress());
  qs('[data-refresh-orders]').addEventListener('click', () => refreshOrders(orderPage));

  addressForm.addEventListener('submit', async event => {
    event.preventDefault();
    const submit = qs('button[type="submit"]', addressForm);
    if (submit.disabled) return;
    submit.disabled = true;
    status(addressDialogStatus, 'Guardando dirección…');
    try {
      const input = values(addressForm);
      const saved = await shop.saveAddress(addressId, { ...input, principal: input.principal ? 'S' : 'N' });
      addressDialog.close();
      await refreshAddresses(saved.data.id);
      status(addressStatus, 'Dirección guardada.');
    } catch (error) {
      formErrors(addressForm, addressDialogStatus, error);
    } finally {
      submit.disabled = false;
    }
  });

  checkoutForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (sending || !canShop() || !cart.data.items.length) return;
    sending = true;
    refreshCheckout();
    status(checkoutStatus, 'Registrando el pago simulado…');
    const { observacion, direccionId, ...details } = values(checkoutForm);
    const entrega = { tipo: 'DOMICILIO', ...details, ...(direccionId ? { direccionId: Number(direccionId) } : {}) };
    const dedicatorias = cart.data.items.flatMap(({ producto }) => {
      const mensaje = draft.get(producto.id)?.trim();
      return mensaje ? [{ productoId: producto.id, mensaje }] : [];
    });
    checkoutKey ??= crypto.randomUUID();
    try {
      const { data } = await shop.checkoutOrder({ metodoPago: 'TARJETA', observacion, entrega, dedicatorias }, checkoutKey);
      clearCheckout();
      if (canShop()) {
        checkoutForm.elements.nombreDestinatario.value = session.user.nombre + ' ' + session.user.apellido;
        checkoutForm.elements.telefonoDestinatario.value = session.user.telefono ?? '';
      }
      resetCart();
      window.dispatchEvent(new Event('violetta:catalogo'));
      void refreshAddresses();
      status(checkoutStatus, 'Pago simulado confirmado. Pedido ' + data.id + '. Consulta el estado en Mis pedidos.');
      await refreshOrders(1, data.id);
    } catch (error) {
      if (error.status > 0 && error.status < 500) checkoutKey = undefined;
      formErrors(checkoutForm, checkoutStatus, error);
    } finally {
      sending = false;
      refreshCheckout();
    }
  });
  session.addEventListener('change', syncCustomer);
}
