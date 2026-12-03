import { actionForm, button, disclosure, field, input, money, node, select } from './dom.js';

const qty = { min: 0.01, max: 99999, step: 0.01, required: true };

export function recurringFields(rows, fieldsetTitle, render) {
  const group = node('div', { class: 'fields' });
  const add = button('Agregar componente', () => {
    const row = append();
    row.querySelector('select').focus();
  });
  function append(data) {
    const row = render(data);
    const remove = button('Quitar', () => {
      if (group.children.length === 1) return;
      row.remove();
      add.focus();
    });
    row.append(remove);
    group.append(row);
    return row;
  }
  for (const row of rows.length ? rows : [undefined]) append(row);
  const fieldset = node('fieldset', { class: 'fields' }, node('legend', {}, fieldsetTitle), group, add);
  return { fieldset, rows: () => Array.from(group.children) };
}

function recipeFields(rows, components) {
  const options = [['', 'Selecciona un componente'], ...components.map(row => [row.id, row.nombre + ' · ' + row.unidad])];
  const elements = recurringFields(rows, 'Receta', (line = {}) => node('div', { class: 'recipe-row' },
    field('Componente', select('componenteId', options, line.componenteId, { required: true })),
    field('Cantidad', input('cantidad', 'number', { ...qty, value: line.cantidad }))
  ));
  return {
    fieldset: elements.fieldset,
    read: () => elements.rows().map(row => ({
      componenteId: row.querySelector('select').value, cantidad: Number(row.querySelector('input').value)
    }))
  };
}

function productFields(config, product = {}) {
  return [
    field('Nombre del arreglo', input('nombre', 'text', { required: true, maxlength: 100, value: product.nombre })),
    field('Descripción', node('textarea', { name: 'descripcion', rows: 2, maxlength: 500 }, product.descripcion ?? '')),
    field('PVP', node('p', { class: 'field-help' }, product.precio
      ? 'PVP actual: ' + money(product.precio) + '. Se recalcula con un margen del 50 % al guardar la receta.'
      : 'Se calcula automáticamente con un margen del 50 % sobre el último precio de compra de cada componente.')),
    field('Imagen (URL HTTPS o ruta de catálogo)', input('imagen', 'text', { maxlength: 500, value: product.imagen })),
    field('Estado', select('estado', config.estados, product.estado, { required: true })),
    node('fieldset', { class: 'fields' }, node('legend', {}, 'Ocasiones'), config.ocasiones.map(row =>
      node('label', { class: 'checkbox' }, input('categoria', 'checkbox', {
        value: row.id, checked: product.categorias?.includes(row.id)
      }), row.nombre)))
  ];
}

export function productsView(rows, components, { admin, submit, config }) {
  const region = node('div');
  if (admin) {
    const recipe = recipeFields([], components);
    region.append(disclosure('Crear arreglo', actionForm([
      field('Código del arreglo', input('id', 'text', { pattern: '[A-Z0-9][A-Z0-9_\\-]{0,9}', maxlength: 10, required: true })),
      ...productFields(config), recipe.fieldset
    ], 'Crear arreglo', (data, form) => {
      const { componenteId, cantidad, categoria, ...inputs } = data;
      return submit('/productos', 'POST', { ...inputs, categorias: new FormData(form).getAll('categoria'), receta: recipe.read() });
    })));
  }
  if (!rows.length) region.append(node('p', {}, 'Aún no hay arreglos.'));
  for (const row of rows) {
    const card = disclosure(row.id + ' · ' + row.nombre + ' · ' + money(row.precio));
    card.append(node('p', {}, (row.estado === 'A' ? 'Activo' : 'Inactivo') + ' · Fabricables: ' + row.cantidadFabricable));
    if (admin) {
      const path = '/productos/' + row.id;
      const recipe = recipeFields(row.receta, components);
      card.append(
        actionForm(productFields(config, row), 'Guardar arreglo', (data, form) => {
          const { categoria, ...inputs } = data;
          return submit(path, 'PUT', { ...inputs, categorias: new FormData(form).getAll('categoria') });
        }),
        disclosure('Editar receta', actionForm(recipe.fieldset, 'Guardar receta', () => submit(path + '/receta', 'PUT', { receta: recipe.read() }))),
        row.estado === 'A' ? disclosure('Dar de baja', actionForm([], 'Confirmar baja', () => submit(path, 'DELETE'))) : ''
      );
    } else {
      card.append(node('ul', { class: 'detail-list' }, row.receta.map(line => node('li', {},
        line.cantidad + ' × ' + (components.find(item => item.id === line.componenteId)?.nombre ?? line.componenteId)
      ))));
    }
    region.append(card);
  }
  return region;
}
