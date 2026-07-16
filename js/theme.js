import { local, KEYS } from './storage.js';

const root = document.documentElement;
const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)');

function resolveInitialTheme() {
  const saved = local.get(KEYS.THEME);
  if (saved === 'light' || saved === 'dark') return saved;
  return systemPrefersDark.matches ? 'dark' : 'light';
}

function apply(theme) {
  root.setAttribute('data-theme', theme);
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', theme === 'dark' ? '#0b1220' : '#eef2f8');
}

export function getTheme() {
  return root.getAttribute('data-theme');
}

export function toggleTheme() {
  const next = getTheme() === 'dark' ? 'light' : 'dark';
  apply(next);
  local.set(KEYS.THEME, next);
  return next;
}

export function initTheme() {
  apply(resolveInitialTheme());

  // Solo seguimos al sistema mientras el usuario no haya elegido.
  systemPrefersDark.addEventListener('change', (e) => {
    if (!local.get(KEYS.THEME)) apply(e.matches ? 'dark' : 'light');
  });

  document.querySelectorAll('#theme-toggle, #theme-toggle-login').forEach((btn) => {
    btn.addEventListener('click', toggleTheme);
  });
}
