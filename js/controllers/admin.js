import { allPages, get, send } from '../models/api.js';
import { orderCommand, orderInvoice } from '../models/shop.js';
import { isAdmin, isOperator, session } from '../models/session.js';
import { button, calendar, date, field, money, node, pager, qs, qsa, select, status, table } from '../views/dom.js';
import { orderDetails } from '../views/orders.js';
import { productsView } from '../views/admin-products.js';
import { inventoryView, purchasesView, vendorsView } from '../views/admin-operations.js';
import { usersView } from '../views/admin-users.js';

const nav = qs('[data-admin-nav]');
const title = qs('#module-title');
const feedback = qs('[data-admin-status]');
const content = qs('[data-admin-content]');
const tabs = new Map([
  ['resumen', 'Resumen'], ['productos', 'Arreglos'], ['pedidos', 'Pedidos'],
  ['inventario', 'Inventario'], ['proveedores', 'Proveedores'], ['compras', 'Compras'],
  ['entregas', 'Entregas'], ['facturas', 'Comprobantes'], ['usuarios', 'Usuarios y roles'], ['tablas', 'Tablas']
]);
let round = 0;
let selected = 'resumen';
let currentPage = 1;

const data = async path => (await get(path)).data;
const comp = () => data('/componentes');
const addPager = (element, result, change) => node('div', {}, element, pager(result, change));

function summary(rows) {
  return node('dl', { class: 'info-cards' }, [
    ['Arreglos activos', rows.productos], ['Componentes activos', rows.componentes],
    ['Pedidos', rows.pedidos], ['Comprobantes emitidos', rows.facturas],
    ['Ventas facturadas', money(rows.ventasFacturadas)]
  ].map(([key, value]) => node('div', {}, node('dt', {}, key), node('dd', {}, value))));
}

async function tablesView() {
  const entries = await data('/admin/tablas');
  const selector = select('tabla', [['', 'Selecciona una tabla'], ...entries.map(row => [row.tabla, row.grupo + ' · ' + row.tabla])]);
  const tableStatus = node('p', { role: 'status' });
  const tableResult = node('div');
  let request = 0;
  async function load(page) {
    const key = selector.value;
    const turn = ++request;
    tableResult.replaceChildren();
    status(tableStatus, key ? 'Consultando tabla…' : '');
    if (!key) return;
    try {
      const [result, meta] = await Promise.all([
        get('/admin/tablas/' + key + '?limit=12&page=' + page),
        data('/admin/tablas/' + key + '/meta')
      ]);
      if (turn !== request) return;
      const columns = meta.columnas;
      const rows = result.data.map(row => columns.map(column => row[column.campo]));
      tableResult.append(table(columns.map(column => column.columna), rows, 'Datos de ' + key), pager(result, load));
      status(tableStatus, result.total ? result.total + ' registros' : 'Esta tabla todavía está vacía.');
    } catch (error) {
      if (turn === request) status(tableStatus, error.message, true);
    }
  }
  selector.addEventListener('change', () => load(1));
  return node('div', {}, field('Tabla del modelo', selector), tableStatus, tableResult);
}

async function refresh(name = selected, page = currentPage, focus = false, openOrder) {
  if (!isOperator()) return;
  selected = name;
  currentPage = page;
  const check = ++round;
  const label = tabs.get(name);
  title.textContent = label;
  for (const control of qsa('button', nav)) {
    if (control.dataset.module === name) control.setAttribute('aria-current', 'page');
    else control.removeAttribute('aria-current');
  }
  content.replaceChildren();
  status(feedback, 'Cargando ' + label.toLowerCase() + '…');
  content.setAttribute('aria-busy', 'true');
  if (focus) title.focus({ preventScroll: true });
  try {
    const element = await moduleView(name, page, openOrder);
    if (check !== round) return;
    content.replaceChildren(element);
    status(feedback);
    if (openOrder) qs('details[open] summary', content)?.focus({ preventScroll: true });
  } catch (error) {
    if (check !== round) return;
    status(feedback, error.message, true);
    content.append(button('Reintentar', () => refresh(name, page)));
  } finally {
    if (check === round) content.setAttribute('aria-busy', 'false');
  }
}

const submit = async (path, method, input) => {
  await send(path, method, input);
  await refresh(selected, currentPage, true);
  status(feedback, 'Cambios guardados.');
};

async function moduleView(name, page, openOrder) {
  const operator = { admin: isAdmin(), submit };
  const change = next => refresh(name, next, true);
  const paged = '?limit=12&page=' + page;
  switch (name) {
    case 'resumen':
      return summary(await data('/admin/resumen'));
    case 'productos': {
      const [rows, components] = await Promise.all([allPages('/admin/productos'), comp()]);
      return productsView(rows, components.filter(row => row.estado === 'A'), operator);
    }
    case 'pedidos': {
      const result = await get('/pedidos' + paged);
      const handlers = {
        fetchInvoice: orderInvoice,
        execute: async (id, path, method, body) => {
          await orderCommand(id, path, method, body);
          await refresh(name, page, false, id);
          status(feedback, 'Pedido actualizado.');
        }
      };
      const cards = result.data.map(order => {
        const card = orderDetails(order, handlers, { operator: true });
        if (order.id === openOrder) card.open = true;
        return card;
      });
      return addPager(node('div', {}, cards.length ? cards : node('p', {}, 'Aún no hay pedidos.')), result, change);
    }
    case 'inventario': {
      const [components, lots, moves, reservations, alerts] = await Promise.all([
        comp(), allPages('/inventario/lotes'), data('/inventario/movimientos?limit=30'),
        data('/inventario/reservas?limit=30'), data('/inventario/alertas')
      ]);
      return inventoryView({ components, lots, moves, reservations, alerts }, operator);
    }
    case 'proveedores': {
      const [vendors, components] = await Promise.all([data('/proveedores'), comp()]);
      return vendorsView(vendors, components.filter(row => row.estado === 'A'), operator);
    }
    case 'compras': {
      const [result, vendors, components] = await Promise.all([get('/compras' + paged), data('/proveedores'), comp()]);
      return addPager(purchasesView(result.data, vendors, components.filter(row => row.estado === 'A'), operator), result, change);
    }
    case 'entregas': {
      const result = await get('/entregas' + paged);
      const rows = result.data.map(row => [row.pedidoId, calendar(row.fechaProgramada), row.tipo,
        row.franja, row.nombreDestinatario, date(row.fechaReal)]);
      return addPager(table(['Pedido', 'Fecha prevista', 'Modalidad', 'Franja', 'Destinatario', 'Fecha real'], rows, 'Agenda de entregas'), result, change);
    }
    case 'facturas': {
      const result = await get('/facturas' + paged);
      const rows = result.data.map(row => [row.id, row.pedidoId, date(row.fecha), money(row.total), row.estado]);
      return addPager(table(['Comprobante', 'Pedido', 'Emisión', 'Importe', 'Estado'], rows, 'Comprobantes'), result, change);
    }
    case 'usuarios': {
      const result = await get('/admin/usuarios' + paged);
      return addPager(usersView(result.data, operator), result, change);
    }
    case 'tablas':
      return tablesView();
    default:
      return node('p', {}, 'Selecciona un módulo.');
  }
}

export function setupAdmin() {
  session.addEventListener('change', () => {
    round += 1;
    content.replaceChildren();
    nav.replaceChildren();
    if (!isOperator()) return;
    for (const [key, label] of tabs) {
      if (['usuarios', 'tablas'].includes(key) && !isAdmin()) continue;
      nav.append(button(label, () => refresh(key, 1, true), 'button-secondary', { 'data-module': key }));
    }
    void refresh('resumen', 1);
  });
}
