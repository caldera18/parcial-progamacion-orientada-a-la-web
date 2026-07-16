import { local, KEYS } from './storage.js';
import { toast, formatCoords } from './ui.js';

const listEl = document.getElementById('favorites-list');
const emptyEl = document.getElementById('favorites-empty');
const countEl = document.getElementById('fav-count');
const favBtn = document.getElementById('fav-btn');

// Dos puntos a menos de ~100 m se consideran el mismo lugar.
const makeId = (lat, lon) => `${lat.toFixed(3)}|${lon.toFixed(3)}`;

export function getFavorites() {
  const stored = local.get(KEYS.FAVORITES, []);
  return Array.isArray(stored) ? stored : [];
}

function persist(favorites) {
  const ok = local.set(KEYS.FAVORITES, favorites);
  if (!ok) toast('No se pudo guardar: almacenamiento local no disponible.', 'error');
  return ok;
}

export const isFavorite = (lat, lon) =>
  getFavorites().some((f) => f.id === makeId(lat, lon));

export function toggleFavorite(place) {
  const id = makeId(place.lat, place.lon);
  const favorites = getFavorites();
  const index = favorites.findIndex((f) => f.id === id);

  if (index >= 0) {
    favorites.splice(index, 1);
    persist(favorites);
    toast(`"${place.name}" se eliminó de sus ubicaciones`, 'info');
    return false;
  }

  favorites.unshift({
    id,
    name: place.name,
    lat: place.lat,
    lon: place.lon,
    emoji: place.emoji ?? '📍',
    savedAt: Date.now(),
  });
  persist(favorites);
  toast(`"${place.name}" se guardó en sus ubicaciones`, 'success');
  return true;
}

export function removeFavorite(id) {
  persist(getFavorites().filter((f) => f.id !== id));
}

export function syncFavButton(lat, lon) {
  const active = isFavorite(lat, lon);
  favBtn.textContent = active ? '★' : '☆';
  favBtn.classList.toggle('is-active', active);
  favBtn.setAttribute(
    'aria-label',
    active ? 'Quitar de mis ubicaciones' : 'Guardar en mis ubicaciones'
  );
  favBtn.setAttribute('aria-pressed', String(active));
}

export function renderFavorites(onSelect, onChange) {
  const favorites = getFavorites();

  countEl.textContent = String(favorites.length);
  emptyEl.hidden = favorites.length > 0;
  listEl.replaceChildren();

  favorites.forEach((fav) => {
    const item = document.createElement('li');
    item.className = 'favorite';

    const go = document.createElement('button');
    go.type = 'button';
    go.className = 'favorite__go';
    go.innerHTML = `
      <span class="favorite__icon" aria-hidden="true">${fav.emoji ?? '📍'}</span>
      <span class="favorite__body">
        <span class="favorite__name"></span>
        <span class="favorite__meta">${formatCoords(fav.lat, fav.lon)}</span>
      </span>`;
    go.querySelector('.favorite__name').textContent = fav.name;
    go.addEventListener('click', () => onSelect(fav));

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'favorite__remove';
    remove.textContent = '×';
    remove.title = `Eliminar ${fav.name}`;
    remove.setAttribute('aria-label', `Eliminar ${fav.name} de mis ubicaciones`);
    remove.addEventListener('click', () => {
      removeFavorite(fav.id);
      toast(`"${fav.name}" se eliminó de sus ubicaciones`, 'info');
      onChange();
    });

    item.append(go, remove);
    listEl.appendChild(item);
  });
}
