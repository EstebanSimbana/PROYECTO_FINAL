import { actionForm, disclosure, field, input, node, select } from './dom.js';

const roles = [['CLI', 'Cliente'], ['EMP', 'Empleado'], ['ADM', 'Administrador']];
const states = [['ACTIVO', 'Activo'], ['INACTIVO', 'Inactivo'], ['BLOQUEADO', 'Bloqueado']];

function roleFields(assigned = ['CLI']) {
  return node('fieldset', { class: 'fields' }, node('legend', {}, 'Roles'),
    roles.map(([id, label]) => node('label', { class: 'checkbox' },
      input('rol', 'checkbox', { value: id, checked: assigned.includes(id) }), label
    ))
  );
}

export function usersView(rows, { submit }) {
  const create = disclosure('Crear cuenta de personal', actionForm([
    field('Cédula', input('cedula', 'text', { pattern: '[0-9]{10}', inputmode: 'numeric', maxlength: 10, required: true })),
    field('Nombre', input('nombre', 'text', { maxlength: 60, required: true })),
    field('Apellido', input('apellido', 'text', { maxlength: 60, required: true })),
    field('Correo', input('correo', 'email', { maxlength: 150, required: true })),
    field('Contraseña inicial', input('password', 'password', { minlength: 8, maxlength: 72, autocomplete: 'new-password', required: true })),
    roleFields(['EMP'])
  ], 'Crear cuenta', (data, form) => {
    const { rol, ...inputs } = data;
    return submit('/admin/usuarios', 'POST', { ...inputs, roles: new FormData(form).getAll('rol') });
  }));
  return node('div', {}, create, rows.map(row => {
    const path = '/admin/usuarios/' + row.id;
    return disclosure(row.nombre + ' ' + row.apellido + ' · ' + row.correo,
      actionForm(roleFields(row.roles), 'Actualizar roles', (_data, form) =>
        submit(path + '/roles', 'PUT', { roles: new FormData(form).getAll('rol') }), { small: true }),
      actionForm(field('Estado de la cuenta', select('estado', states, row.estado)), 'Actualizar estado', data =>
        submit(path + '/estado', 'PATCH', data), { small: true })
    );
  }));
}
