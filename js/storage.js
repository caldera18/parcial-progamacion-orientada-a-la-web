const PREFIX = 'skydash:';

export const KEYS = {
  TOKEN: `${PREFIX}token`,
  USER: `${PREFIX}user`,
  THEME: `${PREFIX}theme`,
  FAVORITES: `${PREFIX}favorites`,
  CACHE: `${PREFIX}cache`,
  LAST_PLACE: `${PREFIX}last-place`,
};

// Devuelve `fallback` si el JSON esta corrupto o el almacenamiento no esta
// disponible (modo privado, cuota agotada).
function read(store, key, fallback = null) {
  try {
    const raw = store.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function write(store, key, value) {
  try {
    store.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function remove(store, key) {
  try {
    store.removeItem(key);
  } catch {
    /* nada que limpiar */
  }
}

export const local = {
  get: (key, fallback) => read(localStorage, key, fallback),
  set: (key, value) => write(localStorage, key, value),
  remove: (key) => remove(localStorage, key),
};

export const session = {
  get: (key, fallback) => read(sessionStorage, key, fallback),
  set: (key, value) => write(sessionStorage, key, value),
  remove: (key) => remove(sessionStorage, key),
};

// Los favoritos y el tema se conservan: son del usuario, no de la sesion.
export function clearSession() {
  session.remove(KEYS.TOKEN);
  session.remove(KEYS.USER);
  local.remove(KEYS.LAST_PLACE);
}
