import { actionForm, button, calendar, date, disclosure, field, input, money, node, select, status, table } from './dom.js';

const labels = {
  PENDIENTE_PAGO: 'Pendiente de pago', CONFIRMADO: 'Confirmado', EN_PREPARACION: 'En preparación',
  LISTO_ENVIO: 'Listo para entrega', ENVIADO: 'Enviado', ENTREGADO: 'Entregado', CANCELADO: 'Cancelado',
  PENDIENTE: 'Pendiente', RECHAZADO: 'Rechazado',
  EFECTIVO: 'Efectivo', TRANSFERENCIA: 'Transferencia', TARJETA: 'Tarjeta de prueba'
};
export const stateLabel = state => labels[state] ?? state;

function nextState(order) {
  if (order.estado === 'LISTO_ENVIO') return order.entrega.tipo === 'RETIRO' ? 'ENTREGADO' : 'ENVIADO';
  return { CONFIRMADO: 'EN_PREPARACION', EN_PREPARACION: 'LISTO_ENVIO', ENVIADO: 'ENTREGADO' }[order.estado];
}

function renderInvoice(invoice) {
  return node('article', { class: 'panel-details' },
    node('h5', {}, 'Comprobante académico ' + invoice.id),
    node('p', {}, invoice.nombreRazonSocial + ' · ' + invoice.identificacion),
    node('p', {}, invoice.direccion),
    node('p', {}, date(invoice.fecha) + ' · ' + (invoice.estado === 'EMITIDA' ? 'Emitido' : 'Anulado')),
    table(['Arreglo', 'Cantidad', 'Precio unitario'], invoice.detalleFacturaList.map(item =>
      [item.descripcion, item.cantidad, money(item.precioUnitario)]), 'Detalle del comprobante'),
    node('p', {}, 'Envío incluido en el total ' + money(invoice.costoEnvio)),
    node('p', {}, 'Base ' + money(invoice.subtotal) + ' · IVA ' + money(invoice.iva) + ' · Total ' + money(invoice.total))
  );
}

export function orderDetails(order, handlers, { operator = false } = {}) {
  const { execute, fetchInvoice } = handlers;
  const pending = order.pagos.find(payment => payment.estado === 'PENDIENTE');
  const paid = order.pagos.some(payment => payment.estado === 'CONFIRMADO');
  const heading = order.id + ' · ' + stateLabel(order.estado) + ' · ' + money(order.total);
  const card = disclosure(heading);
  const act = (path, method, body) => execute(order.id, path, method, body);
  const feedback = node('p', { role: 'status' });
  const address = order.entrega;
  card.append(
    node('p', {}, 'Pedido del ' + date(order.fecha) + (operator ? ' · ' + order.comprador.nombre + ' ' + order.comprador.apellido : '')),
    node('p', {}, (address.tipo === 'RETIRO' ? 'Retiro' : 'Domicilio') + ' · ' + calendar(address.fechaProgramada)),
    address.tipo === 'DOMICILIO' ? node('p', {}, address.nombreDestinatario + ' · ' + address.callePrincipal + ', ' + address.ciudad + ', ' + address.provincia) : '',
    address.fechaReal ? node('p', {}, 'Entrega registrada el ' + date(address.fechaReal)) : '',
    node('ul', { class: 'detail-list' }, order.items.map(item => node('li', {},
      item.cantidad + ' × ' + item.nombre + ' · ' + money(item.totalLinea) + (item.mensaje ? ' · ' + item.mensaje : '')
    ))),
    node('p', {}, 'Subtotal ' + money(order.subtotal) + ' · Envío ' + money(order.costoEnvio)),
    disclosure('Historial', node('ul', { class: 'detail-list' }, order.historial.map(event =>
      node('li', {}, stateLabel(event.estado) + ' · ' + date(event.fecha))
    ))),
    disclosure('Pagos', node('ul', { class: 'detail-list' }, order.pagos.map(payment => node('li', {},
      stateLabel(payment.metodo) + ' · ' + stateLabel(payment.estado) + ' · ' + money(payment.monto)
      + (payment.referencia ? ' · Ref. ' + payment.referencia : '')
      + (payment.observacion ? ' · ' + payment.observacion : '')
    )))),
    feedback
  );

  if (!operator && order.estado === 'PENDIENTE_PAGO') {
    card.append(actionForm([], 'Pagar', () => act('pagos', 'POST', { metodo: 'TARJETA' }), { small: true }));
  }
  if (!operator && order.estado === 'ENVIADO' && order.entrega.tipo === 'DOMICILIO') {
    card.append(actionForm([], 'Confirmar que recibí mi pedido', () => act('recibir', 'PATCH', {}), { small: true }));
  }
  if (operator && pending && pending.metodo !== 'EFECTIVO') {
    card.append(actionForm([], 'Confirmar pago de prueba', () => act('pagos/' + pending.id + '/confirmar', 'PATCH', {}), { small: true }),
      actionForm(field('Motivo de rechazo', input('motivo', 'text', { maxlength: 300, required: true })),
        'Rechazar intento', data => act('pagos/' + pending.id + '/rechazar', 'PATCH', data), { small: true }));
  }
  if (operator) {
    const target = node('div');
    const show = button('Ver orden de producción', async () => {
      try {
        const { data } = await handlers.fetchProduction(order.id);
        target.replaceChildren(node('h5', {}, 'Orden de producción · ' + data.pedidoId),
          node('p', {}, data.motivo), table(['Componente', 'Cantidad', 'Unidad', 'Reserva'],
            data.componentes.map(row => [row.nombre, row.cantidad, row.unidad, row.estado]), 'Componentes del pedido'),
          table(['Componente', 'Lote', 'Consumido'], data.salidas.map(row => [row.componenteId, row.loteId, row.cantidad]), 'Lotes consumidos'));
      } catch (error) { status(feedback, error.message, true); }
    });
    card.append(show, target);
  }
  if (operator && nextState(order)) {
    const next = nextState(order);
    const cash = next === 'ENTREGADO' && pending?.metodo === 'EFECTIVO';
    const confirmation = cash ? field('Confirmo la recepción de efectivo de prueba',
      input('efectivoRecibido', 'checkbox', { required: true })) : [];
    card.append(actionForm(confirmation, 'Marcar ' + stateLabel(next).toLowerCase(),
      data => act('estado', 'PATCH', { estado: next, efectivoRecibido: Boolean(data.efectivoRecibido) }), { small: true }));
  }
  const simulated = order.pagos.some(payment => payment.estado === 'CONFIRMADO' && payment.observacion === 'Pago simulado confirmado');
  if (['PENDIENTE_PAGO', 'CONFIRMADO'].includes(order.estado) && (!paid || simulated || operator)) {
    const fields = paid && !simulated ? [
      field('Referencia de reversión', input('referenciaReversion', 'text', { maxlength: 80, required: true })),
      field('Motivo', input('motivo', 'text', { maxlength: 160, required: true }))
    ] : [];
    card.append(disclosure('Cancelar pedido', actionForm(fields, 'Confirmar cancelación', data => act('cancelar', 'PATCH', data), { small: true })));
  }
  if (operator && paid && !order.factura && !['CANCELADO', 'CONFIRMADO'].includes(order.estado)) {
    card.append(disclosure('Emitir comprobante académico', actionForm([
      field('Identificación', input('identificacion', 'text', { maxlength: 13, pattern: '[0-9]{10}|[0-9]{13}', required: true })),
      field('Nombre o razón social', input('nombreRazonSocial', 'text', { maxlength: 150, required: true })),
      field('Dirección de facturación', input('direccion', 'text', { maxlength: 250, required: true }))
    ], 'Emitir comprobante', data => act('factura', 'POST', data))));
  }
  if (order.factura) {
    const target = node('div');
    const control = button('Ver comprobante académico', async () => {
      control.disabled = true;
      status(feedback, 'Cargando comprobante…');
      try {
        const response = await fetchInvoice(order.id);
        target.replaceChildren(renderInvoice(response.data));
        status(feedback);
      } catch (error) {
        status(feedback, error.message, true);
      } finally {
        control.disabled = false;
      }
    });
    card.append(control, target);
  }
  return card;
}
