export const qs = (selector, root = document) => root.querySelector(selector);
export const qsa = (selector, root = document) => Array.from(root.querySelectorAll(selector));

export function node(tag, attributes = {}, ...children) {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (value === false || value === null || value === undefined) continue;
    element.setAttribute(name, value === true ? '' : String(value));
  }
  element.append(...children.flat().filter(child => child !== null && child !== undefined));
  return element;
}

export function button(label, action, css = 'button-secondary', attributes = {}) {
  const element = node('button', { type: 'button', class: css, ...attributes }, label);
  element.addEventListener('click', action);
  return element;
}

export const field = (label, input) => node('label', { class: 'field' }, node('span', {}, label), input);
export const input = (name, type = 'text', attributes = {}) => node('input', { name, type, ...attributes });
export const option = (value, label) => node('option', { value }, label);

export function select(name, entries, current, attributes = {}) {
  const element = node('select', { name, ...attributes }, entries.map(([value, label]) => option(value, label)));
  if (current !== undefined) element.value = current;
  return element;
}

export function status(target, message = '', error = false) {
  target.textContent = message;
  target.classList.toggle('status-error', error);
}

export function values(form) {
  return Object.fromEntries(new FormData(form));
}

export function formErrors(form, target, error) {
  qsa('[aria-invalid="true"]', form).forEach(field => field.removeAttribute('aria-invalid'));
  const details = error.details ?? [];
  let first;
  for (const detail of details) {
    const control = form.elements.namedItem(detail.field);
    if (control instanceof HTMLElement) {
      control.setAttribute('aria-invalid', 'true');
      first ??= control;
    }
  }
  status(target, details.length ? details.map(detail => detail.message).join(' ') : error.message, true);
  first?.focus();
}

export const money = value => new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD' }).format(value);
export const date = value => value ? new Intl.DateTimeFormat('es-EC', {
  dateStyle: 'medium', timeZone: 'America/Guayaquil'
}).format(new Date(value)) : '—';
export const calendar = value => value ? new Intl.DateTimeFormat('es-EC', {
  dateStyle: 'medium', timeZone: 'UTC'
}).format(new Date(value)) : '—';
export const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Guayaquil' }).format();

export function pager(result, change) {
  const { page, totalPages } = result;
  const nav = node('nav', { class: 'pager', 'aria-label': 'Paginación' });
  if (totalPages <= 1) return nav;
  nav.append(
    button('Anterior', () => change(page - 1), 'button-secondary', { disabled: page <= 1 }),
    node('span', {}, 'Página ' + page + ' de ' + totalPages),
    button('Siguiente', () => change(page + 1), 'button-secondary', { disabled: page >= totalPages })
  );
  return nav;
}

export function table(columns, rows, caption) {
  return node('div', { class: 'table-scroll', tabIndex: '0', role: 'region', 'aria-label': caption },
    node('table', { class: 'data-table' },
      node('caption', { class: 'sr-only' }, caption),
      node('thead', {}, node('tr', {}, columns.map(label => node('th', { scope: 'col' }, label)))),
      node('tbody', {}, rows.map(row => node('tr', {}, row.map(value => node('td', {}, value ?? '—')))))
    )
  );
}

export function actionForm(children, label, handle, options = {}) {
  const feedback = node('p', { role: 'status', class: 'form-feedback' });
  const submit = node('button', { type: 'submit', class: options.small ? 'button-secondary' : 'button' }, label);
  const form = node('form', { class: options.small ? 'inline-form' : 'panel-form' }, children, submit, feedback);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled) return;
    submit.disabled = true;
    status(feedback, 'Guardando…');
    try {
      const message = await handle(values(form), form);
      status(feedback, message ?? 'Cambios guardados.');
    } catch (error) {
      formErrors(form, feedback, error);
    } finally {
      submit.disabled = false;
    }
  });
  return form;
}

export function disclosure(title, ...content) {
  return node('details', { class: 'panel-details' }, node('summary', {}, title), ...content);
}
