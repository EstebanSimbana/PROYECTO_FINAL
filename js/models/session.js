import { request, sessionExpired } from './api.js';

export const session = new EventTarget();
session.user = null;

function setUser(user) {
  session.user = user;
  session.dispatchEvent(new Event('change'));
}

sessionExpired.addEventListener('expired', () => {
  if (session.user) {
    setUser(null);
    session.dispatchEvent(new Event('expired'));
  }
});

export async function restoreSession() {
  try {
    const { usuario } = await request('/auth/me', { auth: false });
    setUser(usuario);
  } catch {
    // La tienda y el catálogo también se pueden usar como invitado.
  }
}

export async function enter(mode, data) {
  await request('/auth/' + mode, { method: 'POST', body: data, auth: false });
  try {
    const { usuario } = await request('/auth/me', { auth: false });
    setUser(usuario);
  } catch (error) {
    if (error.status === 401) throw new Error('Permite la cookie de sesión de Violetta en tu navegador para iniciar sesión.');
    throw error;
  }
}

export async function exit() {
  await request('/auth/logout', { method: 'POST', auth: false });
  setUser(null);
}

export const canShop = () => session.user?.roles.includes('CLI') ?? false;
export const isAdmin = () => session.user?.roles.includes('ADM') ?? false;
export const isOperator = () => isAdmin() || (session.user?.roles.includes('EMP') ?? false);
