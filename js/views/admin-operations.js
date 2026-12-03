import {
  actionForm, calendar, date, disclosure, field, input, money, node, select, table, today
} from './dom.js';
import { recurringFields } from './admin-products.js';

const choices = values => values.map(value => [value, value[0] + value.slice(1).toLowerCase().replaceAll('_', ' ')]);
const componentOptions = items => [['', 'Selecciona un componente'], ...items.map(row => [row.id, row.nombre])];
const optionalEmail = data => {
  const { correo, ...rest } = data;
  return correo ? { ...rest, correo } : rest;
};

function componentFields(config, row = {}) {
  return [
    field('Nombre', input('nombre', 'text', { value: row.nombre, maxlength: 80, required: true })),
    field('Descripción', input('descripcion', 'text', { value: row.descripcion, maxlength: 250 })),
    field('Tipo', select('tipo', choices(config.tiposComponente), row.tipo)),
    field('Unidad', select('unidad', choices(config.unidades), row.unidad)),
    field('Perecible', select('perecible', config.perecible, row.perecible)),
    field('Stock mínimo', input('stockMinimo', 'number', { value: row.stockMinimo ?? 0, min: 0, step: .01, required: true })),
    field('Estado', select('estado', config.estados, row.estado))
  ];
}

export function inventoryView({ components, lots, moves, reservations, alerts }, { admin, submit, config, section }) {
  const number = data => ({ ...data, stockMinimo: Number(data.stockMinimo) });
  const summary = table(['Componente', 'Unidad', 'Físico', 'Utilizable', 'Reservado', 'Disponible', 'Mínimo'],
    components.map(row => [row.nombre, row.unidad, row.stock.fisico, row.stock.utilizable,
      row.stock.reservado, row.stock.disponible, row.stockMinimo]), 'Saldos de inventario');
  const alertList = table(['Alerta', 'Registros'], [
    ['Stock bajo', alerts.bajoMinimo.map(row => row.nombre).join(', ') || 'Ninguno'],
    ['Déficit de reservas', alerts.deficit.map(row => row.nombre).join(', ') || 'Ninguno'],
    ['Lotes vencidos', alerts.vencidos.map(row => row.id).join(', ') || 'Ninguno'],
    ['Vencen en tres días', alerts.proximos.map(row => row.id).join(', ') || 'Ninguno']
  ], 'Alertas de inventario');
  const note = (path, current, max) => actionForm(field('Observación', input('observacion', 'text', {
    value: current ?? '', maxlength: max
  })), 'Guardar observación', data => submit(path, 'PATCH', data), { small: true });
  const lotsTable = table(['Lote', 'Componente', 'Saldo', 'Ingreso', 'Vence', 'Observación'], lots.map(row => [
    row.id, row.componenteId, row.saldo, calendar(row.fechaIngreso), row.fechaCaducidad ? calendar(row.fechaCaducidad) : 'Sin vencimiento',
    note('/inventario/lotes/' + row.id + '/observacion', row.observacion, 300)
  ]), 'Lotes y caducidades');
  const kardex = table(['Fecha', 'Lote', 'Tipo', 'Cantidad', 'Pedido', 'Motivo', 'Observación'], moves.map(row =>
    [date(row.fecha), row.loteId, row.tipo, row.cantidad, row.pedidoId, row.motivo,
      note('/inventario/movimientos/' + row.id + '/observacion', row.referencia, 50)]), 'Kardex');
  const process = actionForm([], 'Procesar caducidades', () => submit('/inventario/caducidades', 'POST', {}), { small: true });
  const adjustments = actionForm([
    field('Lote', select('loteId', lots.map(row => [row.id, row.id + ' · ' + row.componenteId]), undefined, { required: true })),
    field('Movimiento', select('tipo', choices(config.ajustes))),
    field('Cantidad', input('cantidad', 'number', { min: .01, max: 99999999.99, step: .01, required: true })),
    field('Motivo', input('motivo', 'text', { maxlength: 300, required: true }))
  ], 'Registrar ajuste', data => submit('/inventario/ajustes', 'POST', { ...data, cantidad: Number(data.cantidad) }));

  const maintenance = admin ? disclosure('Mantenimiento de componentes',
    disclosure('Nuevo componente', actionForm([
      field('Código', input('id', 'text', { maxlength: 10, required: true })), ...componentFields(config)
    ], 'Crear componente', data => submit('/componentes', 'POST', number(data)))),
    ...components.map(row => disclosure(row.nombre, actionForm(componentFields(config, row), 'Guardar componente',
      data => submit('/componentes/' + row.id, 'PUT', number(data)))))
  ) : '';
  const reserved = table(['Pedido', 'Componente', 'Cantidad', 'Estado'], reservations.map(row =>
    [row.pedidoId, row.componenteId, row.cantidad, row.estado]), 'Reservas de inventario');
  if (section === 'lote') return node('div', {}, process, lotsTable);
  if (section === 'movimiento_inventario') return node('div', {}, process, disclosure('Registrar ajuste', adjustments), kardex);
  if (section === 'reserva_inventario') return reserved;
  if (section === 'componente') return node('div', {}, summary, disclosure('Alertas', alertList), maintenance);
  return node('div', {}, summary, disclosure('Alertas', alertList), disclosure('Lotes y caducidad', process, lotsTable),
    disclosure('Registrar ajuste', adjustments), disclosure('Kardex', kardex), disclosure('Reservas', reserved), maintenance);
}

function vendorFields(row = {}) {
  const fields = [
    ['Razón social', 'razonSocial', 'text', 150, true], ['Contacto', 'contacto', 'text', 100, false],
    ['Teléfono', 'telefono', 'tel', 15, false], ['Correo', 'correo', 'email', 150, false],
    ['Dirección', 'direccion', 'text', 250, false]
  ];
  return fields.map(([label, key, type, maxlength, required]) => field(label, input(key, type, {
    value: row[key], maxlength, required
  })));
}

export function vendorsView(rows, components, { admin, submit }) {
  const create = disclosure('Nuevo proveedor', actionForm([
    field('RUC', input('id', 'text', { pattern: '[0-9]{13}', inputmode: 'numeric', maxlength: 13, required: true })),
    ...vendorFields()
  ], 'Crear proveedor', data => submit('/proveedores', 'POST', optionalEmail(data))));
  return node('div', {}, create, rows.map(row => {
    const path = '/proveedores/' + row.id;
    const checked = new Set(row.proveedorComponenteList.filter(line => line.estado === 'A').map(line => line.componenteId));
    const fields = components.map(item => node('label', { class: 'checkbox' },
      input('componente', 'checkbox', { value: item.id, checked: checked.has(item.id) }), item.nombre
    ));
    return disclosure(row.razonSocial + ' · ' + row.id + ' · ' + (row.estado === 'A' ? 'Activo' : 'Inactivo'),
      actionForm(vendorFields(row), 'Guardar proveedor', data => submit(path, 'PUT', optionalEmail(data))),
      row.estado === 'A' ? disclosure('Componentes del proveedor', actionForm(fields, 'Guardar asociaciones',
        (_data, form) => submit(path + '/componentes', 'PUT', { componentes: new FormData(form).getAll('componente') }))) : '',
      admin && row.estado === 'A' ? disclosure('Dar de baja', actionForm([], 'Confirmar baja', () => submit(path, 'DELETE'))) : ''
    );
  }));
}

export function purchasesView(rows, vendors, components, { submit, config }) {
  const active = vendors.filter(row => row.estado === 'A');
  const vendorOptions = active.map(row => [row.id, row.razonSocial]);
  const vendor = select('proveedorId', [['', 'Selecciona un proveedor'], ...vendorOptions], '', { required: true });
  const dateInput = input('fecha', 'date', { value: today(), max: today(), required: true });
  const validComponents = () => {
    const allowed = vendors.find(row => row.id === vendor.value)?.proveedorComponenteList ?? [];
    return components.filter(row => allowed.some(link => link.componenteId === row.id && link.estado === 'A'));
  };
  function expiration(row) {
    const chosen = components.find(component => component.id === row.querySelector('select').value);
    let message = '';
    if (chosen && dateInput.value) {
      const received = new Date(dateInput.value + 'T00:00:00Z');
      message = chosen.diasVidaUtil ? 'Vence el ' + calendar(new Date(+received + chosen.diasVidaUtil * 86400000))
        + ' (' + chosen.diasVidaUtil + ' días).' : 'Insumo sin vencimiento.';
    }
    row.querySelector('[role="status"]').textContent = message;
  }
  const entries = recurringFields([], 'Componentes recibidos', () => {
    const selector = select('componenteId', componentOptions(validComponents()), undefined, { required: true });
    const row = node('div', { class: 'fields panel-details' }, field('Componente', selector),
      field('Código de lote (opcional)', input('lote', 'text', { maxlength: 20, pattern: '[A-Z0-9][A-Z0-9\\-]{0,19}' })),
      field('Cantidad del lote', input('cantidad', 'number', { min: .01, step: .01, required: true })),
      field('Costo unitario (USD)', input('precioUnitario', 'number', { min: 0, step: .01, required: true })),
      node('p', { role: 'status' }));
    selector.addEventListener('change', () => expiration(row));
    return row;
  });
  vendor.addEventListener('change', () => entries.rows().forEach(row => {
    row.querySelector('select').replaceChildren(...componentOptions(validComponents()).map(([value, label]) => node('option', { value }, label)));
    expiration(row);
  }));
  dateInput.addEventListener('change', () => entries.rows().forEach(expiration));
  const save = actionForm([field('Proveedor', vendor), field('Fecha de recepción', dateInput),
    field('Documento (opcional)', input('numeroDocumento', 'text', { maxlength: 30 })), entries.fieldset
  ], 'Registrar compra', data => {
    const grouped = new Map();
    for (const row of entries.rows()) {
      const component = row.querySelector('select').value;
      const cantidad = Number(row.querySelector('[name="cantidad"]').value);
      const precioUnitario = Number(row.querySelector('[name="precioUnitario"]').value);
      const id = row.querySelector('[name="lote"]').value.trim();
      const line = grouped.get(component) ?? { componenteId: component, precioUnitario, lotes: [] };
      if (line.precioUnitario !== precioUnitario) throw new Error('Usa el mismo costo unitario para lotes del mismo componente.');
      line.lotes.push({ cantidad, ...(id ? { id } : {}) });
      grouped.set(component, line);
    }
    return submit('/compras', 'POST', { proveedorId: vendor.value, fecha: data.fecha, numeroDocumento: data.numeroDocumento,
      detalles: [...grouped.values()] });
  });

  return node('div', {}, disclosure('Registrar recepción', save), rows.map(row => {
    const received = row.detalleCompraList.flatMap(line => line.loteList);
    const editable = row.estado === 'REGISTRADA';
    const suppliers = vendors.filter(supplier => supplier.id === row.proveedorId || (supplier.estado === 'A' &&
      row.detalleCompraList.every(line => supplier.proveedorComponenteList.some(link =>
        link.componenteId === line.componenteId && link.estado === 'A'))));
    const fields = [
      field('Proveedor', select('proveedorId', suppliers.map(item => [item.id, item.razonSocial]), row.proveedorId, { disabled: !editable })),
      field('Estado', select('estado', config.estadosCompra, row.estado, { disabled: !editable })),
      field('Observación', input('observacion', 'text', { value: row.observacion, maxlength: 500 }))
    ];
    if (editable) for (const lot of received) fields.push(field('Cantidad recibida · ' + lot.id,
      input('cantidad-' + lot.id, 'number', { value: lot.cantidadRecibida, min: .01, step: .01, required: true })));
    return disclosure(row.id + ' · ' + row.proveedor.razonSocial + ' · ' + calendar(row.fecha) + ' · ' + row.estado,
      table(['Componente', 'Cantidad', 'Costo unitario', 'Lotes'], row.detalleCompraList.map(line =>
        [line.componente.nombre, line.cantidad, money(line.precioUnitario), line.loteList.map(lot => lot.id).join(', ')]), 'Detalle de la recepción'),
      disclosure('Editar recepción', actionForm(fields, 'Guardar recepción', data => {
        const lotes = editable && data.estado !== 'ANULADA' ? received.map(lot => ({ id: lot.id, cantidad: Number(data['cantidad-' + lot.id]) })) : [];
        return submit('/compras/' + row.id, 'PATCH', { proveedorId: data.proveedorId, estado: data.estado, observacion: data.observacion, lotes });
      })));
  }));
}
