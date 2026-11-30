import { get, send } from './api.js';

export const cart = new EventTarget();
cart.data = { items: [], cantidad: 0, subtotal: 0, envio: 0, total: 0, actualizado: null };
const initial = cart.data;
let revision = 0;

function update(data) {
  cart.data = data;
  cart.dispatchEvent(new Event('change'));
}

export async function loadCart() {
  const turn = ++revision;
  const { data } = await get('/carrito');
  if (turn === revision) update(data);
}

export async function updateCart(method, productId, quantity) {
  const turn = ++revision;
  const path = '/carrito' + (productId ? '/items' + (method === 'POST' ? '' : '/' + encodeURIComponent(productId)) : '');
  const data = method === 'POST' ? { productoId: productId, cantidad: quantity }
    : method === 'PUT' ? { cantidad: quantity } : undefined;
  const response = await send(path, method, data);
  if (turn === revision) update(response.data);
}

export function resetCart() {
  revision += 1;
  update(initial);
}
