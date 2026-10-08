const patterns = {
  name: /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ' -]{2,60}$/u,
  email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
  phone: /^(?:\+593|0)?9\d{8}$/,
  message: /^.{10,300}$/s
};

const messages = {
  name: 'Escribe un nombre válido de 2 a 60 caracteres.',
  email: 'Escribe un correo válido, por ejemplo nombre@correo.com.',
  phone: 'Usa un celular ecuatoriano válido, por ejemplo 0991234567.',
  occasion: 'Selecciona una ocasión.',
  contactPreference: 'Selecciona cómo prefieres que te contactemos.',
  message: 'Escribe entre 10 y 300 caracteres.'
};

export function validateField(field, form) {
  const value = field.value.trim();
  let valid = true;

  if (field.required && !value) valid = false;
  if (valid && patterns[field.name]) {
    const normalized = field.name === 'phone' ? value.replace(/[\s()-]/g, '') : value;
    valid = patterns[field.name].test(normalized);
  }

  field.setAttribute('aria-invalid', String(!valid));
  const error = form.querySelector(`[data-error-for="${field.name}"]`);
  if (error) error.textContent = valid ? '' : messages[field.name] || 'Revisa este campo.';
  return valid;
}

export function setupValidation(form, onSuccess) {
  const fields = [...form.querySelectorAll('input, select, textarea')];

  fields.forEach((field) => {
    field.addEventListener('blur', () => validateField(field, form));
    field.addEventListener('input', () => {
      if (field.getAttribute('aria-invalid') === 'true') validateField(field, form);
    });
    field.addEventListener('change', () => {
      if (field.getAttribute('aria-invalid') === 'true') validateField(field, form);
    });
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const isValid = fields.map((field) => validateField(field, form)).every(Boolean);
    const status = form.querySelector('[data-form-status]');

    if (!isValid) {
      if (status) status.textContent = 'Revisa los campos marcados para continuar.';
      fields.find((field) => field.getAttribute('aria-invalid') === 'true')?.focus();
      return;
    }

    const completed = await onSuccess?.(Object.fromEntries(new FormData(form).entries()));
    if (completed === false) return;
    form.reset();
    fields.forEach((field) => field.removeAttribute('aria-invalid'));
  });
}
