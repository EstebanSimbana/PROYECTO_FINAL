import { qs, qsa } from '../views/dom.js';

export function setupMenu() {
  const button = qs('.menu-toggle');
  const nav = qs('[data-nav]');
  const header = qs('[data-header]');
  const desktop = window.matchMedia('(min-width: 64rem)');
  if (!button || !nav) return;

  const focusable = () => qsa('a, button', nav).filter((element) => !element.disabled && element.getClientRects().length);
  const close = ({ restoreFocus = false } = {}) => {
    button.setAttribute('aria-expanded', 'false');
    qs('.sr-only', button).textContent = 'Abrir menú';
    nav.classList.remove('is-open');
    nav.setAttribute('aria-hidden', String(!desktop.matches));
    document.body.classList.remove('menu-open');
    if (restoreFocus) button.focus();
  };

  const sync = () => nav.setAttribute('aria-hidden', String(!desktop.matches && !nav.classList.contains('is-open')));

  button.addEventListener('click', () => {
    const open = button.getAttribute('aria-expanded') === 'true';
    button.setAttribute('aria-expanded', String(!open));
    qs('.sr-only', button).textContent = open ? 'Abrir menú' : 'Cerrar menú';
    nav.classList.toggle('is-open', !open);
    nav.setAttribute('aria-hidden', String(open));
    document.body.classList.toggle('menu-open', !open);
    if (!open) focusable()[0]?.focus();
  });

  qsa('a', nav).forEach((link) => link.addEventListener('click', () => close()));
  window.addEventListener('resize', () => {
    if (desktop.matches) close();
    sync();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && button.getAttribute('aria-expanded') === 'true') {
      close({ restoreFocus: true });
      return;
    }
    if (event.key !== 'Tab' || button.getAttribute('aria-expanded') !== 'true') return;
    const items = [button, ...focusable()];
    if (event.shiftKey && document.activeElement === items[0]) {
      event.preventDefault();
      items.at(-1)?.focus();
    } else if (!event.shiftKey && document.activeElement === items.at(-1)) {
      event.preventDefault();
      items[0]?.focus();
    }
  });

  sync();
  window.addEventListener('scroll', () => header?.classList.toggle('is-scrolled', window.scrollY > 8), { passive: true });
}

export function setupAccordion() {
  qsa('.accordion button').forEach((button) => {
    button.addEventListener('click', () => {
      const answer = qs('.answer', button.closest('article'));
      const expanded = button.getAttribute('aria-expanded') === 'true';
      button.setAttribute('aria-expanded', String(!expanded));
      answer.hidden = expanded;
      qs('[aria-hidden]', button).textContent = expanded ? '+' : '−';
    });
  });
}
