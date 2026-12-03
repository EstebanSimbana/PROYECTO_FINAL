import { allPages, get, send } from './api.js';

export const catalog = () => allPages('/productos');
export const addresses = () => get('/direcciones').then(({ data }) => data);
export const saveAddress = (id, input) => id
  ? send('/direcciones/' + id, 'PUT', input) : send('/direcciones', 'POST', input);
export const dropAddress = id => send('/direcciones/' + id, 'DELETE');
export const checkoutOrder = (input, key) => send('/pedidos', 'POST', input, key);
export const orderHistory = page => get('/pedidos/mis-pedidos?limit=6&page=' + page);
export const orderCommand = (id, action, method, data) =>
  send('/pedidos/' + encodeURIComponent(id) + '/' + action, method, data);
export const orderInvoice = id => get('/pedidos/' + encodeURIComponent(id) + '/factura');

export const destinations = () => get('/destinos').then(result => result.data);
export const options = () => get('/opciones').then(result => result.data);
