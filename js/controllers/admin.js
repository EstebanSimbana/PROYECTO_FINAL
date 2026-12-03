import { allPages, get, send } from '../models/api.js';
import { orderCommand, orderInvoice, options, destinations } from '../models/shop.js';
import { isAdmin, isOperator, session } from '../models/session.js';
import { actionForm, button, disclosure, calendar, date, field, money, node, pager, qs, qsa, select, status, table } from '../views/dom.js';
import { orderDetails } from '../views/orders.js';
import { productsView } from '../views/admin-products.js';
import { inventoryView, purchasesView, vendorsView } from '../views/admin-operations.js';
import { recordsView, citiesView } from '../views/admin-tables.js';
import { usersView } from '../views/admin-users.js';

const nav = qs('[data-admin-nav]');
const title = qs('#module-title');
const feedback = qs('[data-admin-status]');
const content = qs('[data-admin-content]');
const staffTabs = new Map([
  ['resumen', 'Resumen'], ['productos', 'Arreglos'], ['pedidos', 'Pedidos'], ['inventario', 'Inventario'],
  ['proveedores', 'Proveedores'], ['compras', 'Compras'], ['entregas', 'Entregas'], ['facturas', 'Comprobantes']
]);
const workflows = {
  usuario: 'usuarios', usuario_rol: 'usuarios', direccion: 'ciudades', producto: 'productos', producto_componente: 'productos',
  proveedor: 'proveedores', proveedor_componente: 'proveedores', compra: 'compras', detalle_compra: 'compras',
  componente: 'inventario', lote: 'inventario', movimiento_inventario: 'inventario', reserva_inventario: 'inventario',
  pedido: 'pedidos', entrega: 'entregas', factura: 'facturas'
};
let tabs = staffTabs;
let config;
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
    let element;
    if (isAdmin()) {
      const workflow = workflows[name];
      if (workflow === 'inventario') await send('/inventario/caducidades', 'POST', {});
      const [records, actions] = await Promise.all([
        recordsView(name, label), workflow ? moduleView(workflow, page, openOrder, name) : null
      ]);
      element = actions ? node('div', {}, actions, disclosure('Consultar registros de ' + name, records)) : records;
    } else {
      if (name === 'inventario') await send('/inventario/caducidades', 'POST', {});
      element = await moduleView(name, page, openOrder);
    }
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
  if (/^\/(productos|compras|inventario|componentes)/.test(path)) window.dispatchEvent(new Event('violetta:catalogo'));
  await refresh(selected, currentPage, true);
  status(feedback, 'Cambios guardados.');
};

async function moduleView(name, page, openOrder, section) {
  const operator = { admin: isAdmin(), submit, config, section };
  const change = next => refresh(section ?? name, next, true);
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
        fetchProduction: id => get('/pedidos/' + encodeURIComponent(id) + '/produccion'),
        execute: async (id, path, method, body) => {
          await orderCommand(id, path, method, body);
          await refresh(section ?? name, page, false, id);
          window.dispatchEvent(new Event('violetta:catalogo'));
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
        comp(), allPages('/inventario/lotes'), allPages('/inventario/movimientos'),
        allPages('/inventario/reservas'), data('/inventario/alertas')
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
        row.franja, row.nombreDestinatario, row.ciudad, date(row.fechaReal)]);
      return addPager(table(['Pedido', 'Fecha prevista', 'Modalidad', 'Franja', 'Destinatario', 'Ciudad', 'Fecha real'], rows, 'Agenda de entregas'), result, change);
    }
    case 'facturas': {
      const result = await get('/facturas' + paged);
      const rows = result.data.map(row => [row.id, row.pedidoId, date(row.fecha), money(row.total), row.estado, row.estado === 'EMITIDA' ? disclosure('Anular factura',
        actionForm([], 'Confirmar anulación', () => submit('/facturas/' + row.id + '/anular', 'PATCH', {}), { small: true })) : '—']);
      return addPager(table(['Comprobante', 'Pedido', 'Emisión', 'Importe', 'Estado', 'Acción'], rows, 'Comprobantes'), result, change);
    }
    case 'usuarios': {
      const [result, roles] = await Promise.all([get('/admin/usuarios' + paged), data('/admin/roles')]);
      return addPager(usersView(result.data, operator, roles), result, change);
    }
    case 'ciudades':
      return citiesView(await destinations(), submit);
    default:
      return node('p', {}, 'Selecciona un módulo.');
  }
}

export function setupAdmin() {
  async function initialize() {
    const turn = ++round;
    content.replaceChildren();
    nav.replaceChildren();
    if (!isOperator()) return;
    try {
      const [settings, sections] = await Promise.all([options(), isAdmin() ? data('/admin/tablas') : null]);
      if (turn !== round) return;
      config = settings;
      tabs = sections ? new Map(sections.map(row => [row.tabla, row.etiqueta])) : staffTabs;
      const groups = new Map();
      for (const [key, label] of tabs) {
        const group = sections?.find(row => row.tabla === key)?.grupo;
        let parent = nav;
        if (group) {
          if (!groups.has(group)) {
            const area = node('div', { class: 'admin-group' }, node('strong', {}, group));
            groups.set(group, area);
            nav.append(area);
          }
          parent = groups.get(group);
        }
        parent.append(button(label, () => refresh(key, 1, true), 'button-secondary', { 'data-module': key }));
      }
      await refresh(sections ? 'compra' : 'resumen', 1);
    } catch (error) {
      if (turn !== round) return;
      status(feedback, error.message, true);
      content.append(button('Reintentar', initialize));
    }
  }
  session.addEventListener('change', initialize);
}
