import {
  actionForm, calendar, date, disclosure, field, input, money, node, select, table, today
} from './dom.js';
import { recurringFields } from './admin-products.js';

const active = [['A', 'Activo'], ['I', 'Inactivo']];
const choices = values => values.map(value => [value, value[0] + value.slice(1).toLowerCase().replaceAll('_', ' ')]);
const componentOptions = items => [['', 'Selecciona un componente'], ...items.map(row => [row.id, row.nombre])];
const typeOptions = choices(['FLOR', 'FOLLAJE', 'INSUMO', 'ENVOLTURA', 'DECORACION']);
const unitOptions = choices(['TALLO', 'UNIDAD', 'METRO', 'PAQUETE']);
const optionalEmail = data => {
  const { correo, ...rest } = data;
  return correo ? { ...rest, correo } : rest;
};

function componentFields(row = {}) {
  return [
    field('Nombre', input('nombre', 'text', { value: row.nombre, maxlength: 80, required: true })),
    field('Descripción', input('descripcion', 'text', { value: row.descripcion, maxlength: 250 })),
    field('Tipo', select('tipo', typeOptions, row.tipo)),
    field('Unidad', select('unidad', unitOptions, row.unidad)),
    field('Perecible', select('perecible', [['N', 'No'], ['S', 'Sí']], row.perecible)),
    field('Stock mínimo', input('stockMinimo', 'number', { value: row.stockMinimo ?? 0, min: 0, step: .01, required: true })),
    field('Estado', select('estado', active, row.estado))
  ];
}

export function inventoryView({ components, lots, moves, reservations, alerts }, { admin, submit }) {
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
  const lotsTable = table(['Lote', 'Componente', 'Saldo', 'Vence', 'Estado', 'Acción'], lots.map(row => [
    row.id, row.componenteId, row.saldo, calendar(row.fechaCaducidad), row.estado,
    actionForm([], row.estado === 'ACTIVO' ? 'Bloquear lote' : 'Desbloquear lote',
      () => submit('/inventario/lotes/' + row.id + '/estado', 'PATCH', { estado: row.estado === 'ACTIVO' ? 'BLOQUEADO' : 'ACTIVO' }),
      { small: true })
  ]), 'Lotes y caducidades');
  const adjustments = actionForm([
    field('Lote', select('loteId', lots.map(row => [row.id, row.id + ' · ' + row.componenteId]), undefined, { required: true })),
    field('Movimiento', select('tipo', choices(['AJUSTE_POSITIVO', 'AJUSTE_NEGATIVO', 'DETERIORO', 'CADUCIDAD']))),
    field('Cantidad', input('cantidad', 'number', { min: .01, max: 99999999.99, step: .01, required: true })),
    field('Motivo', input('motivo', 'text', { maxlength: 300, required: true }))
  ], 'Registrar ajuste', data => submit('/inventario/ajustes', 'POST', { ...data, cantidad: Number(data.cantidad) }));

  const maintenance = admin ? disclosure('Mantenimiento de componentes',
    disclosure('Nuevo componente', actionForm([
      field('Código', input('id', 'text', { maxlength: 10, required: true })), ...componentFields()
    ], 'Crear componente', data => submit('/componentes', 'POST', number(data)))),
    ...components.map(row => disclosure(row.nombre, actionForm(componentFields(row), 'Guardar componente',
      data => submit('/componentes/' + row.id, 'PUT', number(data)))))
  ) : '';
  return node('div', {}, summary, disclosure('Alertas', alertList), disclosure('Lotes y caducidad', lotsTable),
    disclosure('Registrar ajuste', adjustments),
    disclosure('Movimientos recientes', table(['Fecha', 'Lote', 'Tipo', 'Cantidad', 'Pedido'], moves.map(row =>
      [date(row.fecha), row.loteId, row.tipo, row.cantidad, row.pedidoId]), 'Movimientos recientes')),
    disclosure('Reservas recientes', table(['Pedido', 'Componente', 'Cantidad', 'Estado'], reservations.map(row =>
      [row.pedidoId, row.componenteId, row.cantidad, row.estado]), 'Reservas recientes')),
    maintenance
  );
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

export function purchasesView(rows, vendors, components, { submit }) {
  const activeVendors = vendors.filter(row => row.estado === 'A');
  const entries = recurringFields([], 'Componentes recibidos', () => node('div', { class: 'fields panel-details' },
    field('Componente', select('componenteId', componentOptions(components), undefined, { required: true })),
    field('Cantidad del lote', input('cantidad', 'number', { min: .01, step: .01, required: true })),
    field('Costo unitario (USD)', input('precioUnitario', 'number', { min: 0, step: .01, required: true })),
    field('Caducidad (obligatoria para perecibles)', input('fechaCaducidad', 'date'))
  ));
  const save = actionForm([
    field('Proveedor', select('proveedorId', [['', 'Selecciona un proveedor'], ...activeVendors.map(row => [row.id, row.razonSocial])], '', { required: true })),
    field('Fecha de recepción', input('fecha', 'date', { value: today(), max: today(), required: true })),
    field('Documento (opcional)', input('numeroDocumento', 'text', { maxlength: 30 })),
    entries.fieldset
  ], 'Registrar compra', data => {
    const grouped = new Map();
    for (const row of entries.rows()) {
      const component = row.querySelector('select').value;
      const cantidad = Number(row.querySelector('[name="cantidad"]').value);
      const precioUnitario = Number(row.querySelector('[name="precioUnitario"]').value);
      const expiry = row.querySelector('[name="fechaCaducidad"]').value;
      const line = grouped.get(component) ?? { componenteId: component, precioUnitario, lotes: [] };
      if (line.precioUnitario !== precioUnitario) throw new Error('Usa el mismo costo unitario para lotes del mismo componente.');
      line.lotes.push({ cantidad, ...(expiry ? { fechaCaducidad: expiry } : {}) });
      grouped.set(component, line);
    }
    return submit('/compras', 'POST', {
      proveedorId: data.proveedorId, fecha: data.fecha, numeroDocumento: data.numeroDocumento,
      detalles: [...grouped.values()]
    });
  });

  return node('div', {}, disclosure('Registrar recepción', save),
    rows.map(row => disclosure(row.id + ' · ' + row.proveedor.razonSocial + ' · ' + calendar(row.fecha),
      table(['Componente', 'Cantidad', 'Costo unitario', 'Lotes'], row.detalleCompraList.map(line =>
        [line.componenteId, line.cantidad, money(line.precioUnitario), line.loteList.map(lot => lot.id).join(', ')]),
      'Detalle de la recepción')
    ))
  );
}
