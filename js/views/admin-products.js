import { actionForm, button, disclosure, field, input, money, node, select } from './dom.js';

const qty = { min: 0.01, max: 99999, step: 0.01, required: true };
const statuses = [['A', 'Activo'], ['I', 'Inactivo']];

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

function productFields(product = {}) {
  return [
    field('Nombre del arreglo', input('nombre', 'text', { required: true, maxlength: 100, value: product.nombre })),
    field('Descripción', node('textarea', { name: 'descripcion', rows: 2, maxlength: 500 }, product.descripcion ?? '')),
    field('Precio final (USD)', input('precio', 'number', { min: .01, max: 99999999.99, step: .01, required: true, value: product.precio })),
    field('Imagen (URL HTTPS o ruta de catálogo)', input('imagen', 'text', { maxlength: 500, value: product.imagen })),
    field('Estado', select('estado', statuses, product.estado, { required: true }))
  ];
}

export function productsView(rows, components, { admin, submit }) {
  const region = node('div');
  if (admin) {
    const recipe = recipeFields([], components);
    region.append(disclosure('Crear arreglo', actionForm([
      field('Código del arreglo', input('id', 'text', { pattern: '[A-Z0-9][A-Z0-9_\\-]{0,9}', maxlength: 10, required: true })),
      ...productFields(), recipe.fieldset
    ], 'Crear arreglo', data => {
      const { componenteId, cantidad, ...inputs } = data;
      return submit('/productos', 'POST', { ...inputs, precio: Number(inputs.precio), receta: recipe.read() });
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
        actionForm(productFields(row), 'Guardar arreglo', data => submit(path, 'PUT', { ...data, precio: Number(data.precio) })),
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
