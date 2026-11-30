import { canShop, enter, exit, isOperator, session } from '../models/session.js';
import { qs, qsa, status, values, formErrors } from '../views/dom.js';

const dialog = qs('#auth-dialog');
const form = qs('[data-auth-form]', dialog);
const formStatus = qs('[data-auth-status]', dialog);
const submit = qs('button[type="submit"]', form);
let mode = 'login';

function changeMode(value) {
  mode = value;
  const register = mode === 'register';
  const fields = qs('[data-register-fields]', form);
  fields.hidden = !register;
  fields.disabled = !register;
  qs('[data-password-hint]', form).hidden = !register;
  form.elements.password.autocomplete = register ? 'new-password' : 'current-password';
  form.elements.password.minLength = register ? 8 : 1;
  form.elements.password.value = '';
  qs('#auth-title').textContent = register ? 'Crear cuenta' : 'Iniciar sesión';
  submit.textContent = register ? 'Crear mi cuenta' : 'Entrar';
  qs('[data-toggle-auth]', dialog).textContent = register ? 'Ya tengo cuenta' : 'Crear cuenta';
  qsa('[aria-invalid]', form).forEach(control => control.removeAttribute('aria-invalid'));
  status(formStatus);
}

export function openLogin(message = '') {
  changeMode('login');
  qs('[data-auth-hint]', dialog).textContent = message || 'Demostración académica. Usa datos ficticios.';
  if (!dialog.open) dialog.showModal();
  form.elements.correo.focus();
}

function showAccount() {
  const heading = isOperator() ? qs('#admin-title') : qs('#account-title');
  heading?.scrollIntoView({ block: 'start' });
  heading?.focus({ preventScroll: true });
}

export function setupAccount() {
  qsa('[data-close-dialog]').forEach(button => button.addEventListener('click', () => button.closest('dialog').close()));
  dialog.addEventListener('close', () => {
    form.reset();
    if (!session.user) session.dispatchEvent(new Event('login-canceled'));
  });
  qsa('[data-account]').forEach(control => control.addEventListener('click', () => {
    if (session.user && (isOperator() || canShop())) showAccount();
    else openLogin();
  }));
  qs('[data-toggle-auth]', dialog).addEventListener('click', () => {
    changeMode(mode === 'login' ? 'register' : 'login');
    (mode === 'register' ? form.elements.cedula : form.elements.correo).focus();
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled) return;
    submit.disabled = true;
    const toggle = qs('[data-toggle-auth]', dialog);
    toggle.disabled = true;
    status(formStatus, 'Validando acceso…');
    try {
      await enter(mode, values(form));
      dialog.close();
      if (isOperator()) showAccount();
    } catch (error) {
      formErrors(form, formStatus, error);
    } finally {
      submit.disabled = false;
      toggle.disabled = false;
    }
  });

  for (const control of qsa('[data-logout]')) {
    control.addEventListener('click', async () => {
      control.disabled = true;
      const feedback = control.closest('section')?.querySelector('[role="status"]');
      try {
        await exit();
        qs('[data-account]')?.focus();
      } catch (error) {
        if (feedback) status(feedback, error.message, true);
      } finally {
        control.disabled = false;
      }
    });
  }

  session.addEventListener('change', () => {
    const user = session.user;
    qs('.account-trigger').textContent = user ? 'Mi cuenta' : 'Iniciar sesión';
    qs('#mi-cuenta').hidden = !canShop();
    qs('#administracion').hidden = !isOperator();
    qs('[data-customer]').textContent = user ? user.nombre + ' ' + user.apellido : '';
    qs('[data-staff]').textContent = user ? user.nombre + ' ' + user.apellido + ' · ' + (user.rol === 'admin' ? 'Administrador' : 'Empleado') : '';
  });
}
