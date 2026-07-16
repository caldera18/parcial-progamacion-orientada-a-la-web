const toastRegion = document.getElementById('toast-region');
const offlineBanner = document.getElementById('offline-banner');

const TOAST_ICONS = {
  info: 'ℹ️',
  success: '✅',
  error: '⛔',
  warn: '⚠️',
};

export function toast(message, type = 'info', duration = 3600) {
  const el = document.createElement('div');
  el.className = `toast toast--${type}`;
  el.innerHTML = `<span aria-hidden="true">${TOAST_ICONS[type] ?? TOAST_ICONS.info}</span><span></span>`;
  el.lastElementChild.textContent = message;
  toastRegion.appendChild(el);

  setTimeout(() => {
    el.classList.add('is-leaving');
    el.addEventListener('animationend', () => el.remove(), { once: true });
  }, duration);
}

export function setButtonLoading(button, isLoading) {
  button.classList.toggle('is-loading', isLoading);
  button.disabled = isLoading;
  button.setAttribute('aria-busy', String(isLoading));
}

export function showPanelState(state) {
  const states = {
    empty: document.getElementById('weather-empty'),
    loading: document.getElementById('weather-loading'),
    content: document.getElementById('weather-content'),
  };
  Object.entries(states).forEach(([name, el]) => {
    el.hidden = name !== state;
  });
  document.getElementById('forecast-card').hidden = state !== 'content';
}

export const formatCoords = (lat, lon) =>
  `${lat.toFixed(4)}°, ${lon.toFixed(4)}°`;

export const formatTime = (iso) =>
  new Date(iso).toLocaleString('es-VE', {
    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
  });

export function formatDayName(iso, index) {
  if (index === 0) return 'Hoy';
  if (index === 1) return 'Mañana';
  return new Date(`${iso}T12:00:00`).toLocaleDateString('es-VE', { weekday: 'long' });
}

export const formatDayDate = (iso) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString('es-VE', { day: '2-digit', month: 'short' });

// Desplaza cada letra del codigo ISO al rango de los Regional Indicator Symbols.
export function countryFlag(code) {
  if (!code || code.length !== 2) return '📍';
  const OFFSET = 0x1f1e6 - 65;
  return String.fromCodePoint(...[...code.toUpperCase()].map((c) => c.charCodeAt(0) + OFFSET));
}

export function initConnectivityWatcher(onChange) {
  const sync = (notify) => {
    const online = navigator.onLine;
    offlineBanner.hidden = online;
    document.body.classList.toggle('is-offline', !online);
    if (notify) {
      toast(
        online ? 'Conexión restablecida' : 'Sin conexión — modo offline activo',
        online ? 'success' : 'warn'
      );
    }
    onChange?.(online);
  };

  window.addEventListener('online', () => sync(true));
  window.addEventListener('offline', () => sync(true));
  sync(false);
}
