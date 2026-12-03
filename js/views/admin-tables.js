import { allPages, get } from '../models/api.js';
import { actionForm, disclosure, field, input, node, pager, select, status, table } from './dom.js';

export async function recordsView(name, label) {
  const path = '/admin/tablas/' + name;
  const { data: meta } = await get(path + '/meta');
  const target = node('div');
  const feedback = node('p', { role: 'status' });
  const controls = [];
  const params = new URLSearchParams();
  let turn = 0;
  async function load(page = 1) {
    const request = ++turn;
    status(feedback, 'Consultando registros…');
    try {
      const result = await get(path + '?limit=12&page=' + page + '&' + params);
      if (request !== turn) return;
      target.replaceChildren(table(meta.columnas.map(column => column.columna),
        result.data.map(row => meta.columnas.map(column => row[column.campo])), label), pager(result, load));
      status(feedback, result.total + ' registros.');
    } catch (error) { if (request === turn) status(feedback, error.message, true); }
  }
  const form = actionForm(controls, 'Buscar registros', (_values, body) => {
    for (const key of [...params.keys()]) params.delete(key);
    for (const control of body.querySelectorAll('[data-fields]')) {
      if (!control.value) continue;
      const keys = JSON.parse(control.dataset.fields);
      const vals = control.tagName === 'SELECT' ? JSON.parse(control.value) : [control.value];
      keys.forEach((key, i) => params.set(key, vals[i]));
    }
    return load();
  }, { small: true });
  const filters = node('div', { class: 'fields' });
  form.prepend(filters);
  const addFilters = async () => {
    const foreignKeys = new Set(meta.referencias.flatMap(link => link.campos));
    for (const key of meta.idCampos.filter(col => !foreignKeys.has(col))) {
      const column = meta.columnas.find(item => item.campo === key);
      filters.append(field(column.columna, input(key, 'text', { 'data-fields': JSON.stringify([key]) })));
    }
    for (const link of meta.referencias) {
      const parents = await allPages('/admin/tablas/' + link.tabla);
      const choices = parents.map(row => {
        const values = link.destino.map(key => String(row[key]));
        const title = row.nombre ?? row.razonSocial ?? row.alias;
        return [JSON.stringify(values), values.join(' · ') + (title ? ' · ' + title : '')];
      });
      filters.append(field(link.tabla, select(link.tabla, [['', 'Todos'], ...choices], '', { 'data-fields': JSON.stringify(link.campos) })));
    }
  };
  const filterGroup = disclosure('Filtrar registros', form);
  let ready = false;
  filterGroup.addEventListener('toggle', async () => {
    if (!filterGroup.open || ready) return;
    ready = true;
    try { await addFilters(); } catch (error) { filters.replaceChildren(); ready = false; status(feedback, error.message, true); }
  });
  await load();
  return node('div', {}, filterGroup, feedback, target);
}

export function citiesView(catalog, submit) {
  const provinces = Object.keys(catalog).sort((a, b) => a.localeCompare(b, 'es'));
  return disclosure('Administrar ciudades de entrega', actionForm([
    field('Provincia', select('provincia', provinces.map(name => [name, name]), undefined, { required: true })),
    field('Nueva ciudad', input('ciudad', 'text', { maxlength: 60, required: true }))
  ], 'Agregar ciudad', data => submit('/admin/ciudades', 'POST', data)),
  table(['Provincia', 'Ciudades disponibles'], provinces.map(name => [name, catalog[name].join(', ')]), 'Cobertura de entrega'));
}
