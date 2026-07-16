import { initTheme } from './theme.js';
import { initAuth, initLogout, isAuthenticated, getCurrentUser } from './auth.js';
import { fetchWeather, searchLocations, reverseGeocode, NetworkError } from './api.js';
import {
  initMap, refreshMapSize, setMainMarker, flyTo,
  renderFavoriteMarkers, openMainPopup,
} from './map.js';
import { renderCurrent, renderForecast } from './weather-panel.js';
import {
  renderFavorites, toggleFavorite, syncFavButton, getFavorites,
} from './favorites.js';
import {
  toast, showPanelState, initConnectivityWatcher, countryFlag,
} from './ui.js';
import { local, KEYS } from './storage.js';

const views = {
  login: document.getElementById('view-login'),
  app: document.getElementById('view-app'),
};

let currentPlace = null;
let requestId = 0;

async function loadPlace(lat, lon, name, { fly = true } = {}) {
  const ticket = ++requestId;
  showPanelState('loading');

  try {
    // Sin nombre (clic en el mapa) resolvemos la localidad en paralelo al clima.
    const [weather, geo] = await Promise.all([
      fetchWeather(lat, lon),
      name ? Promise.resolve(null) : reverseGeocode(lat, lon),
    ]);

    // Otra consulta se disparo mientras esperabamos: esta ya no interesa.
    if (ticket !== requestId) return;

    const label = name ?? geo.name;
    const place = { name: label, lat, lon };

    const emoji = renderCurrent(weather, place);
    renderForecast(weather);
    showPanelState('content');

    currentPlace = { ...place, emoji };
    local.set(KEYS.LAST_PLACE, currentPlace);

    syncFavButton(lat, lon);
    setMainMarker(lat, lon, emoji, label, `${Math.round(weather.current.temperature_2m)}°C`);
    if (fly) flyTo(lat, lon);
    openMainPopup();
  } catch (error) {
    if (ticket !== requestId) return;

    showPanelState('empty');
    toast(
      error instanceof NetworkError
        ? error.message
        : 'No se pudo obtener el clima de esta ubicación.',
      'error',
      5000
    );
  }
}

function initSearch() {
  const form = document.getElementById('search-form');
  const input = document.getElementById('search-input');
  const spinner = document.getElementById('search-spinner');
  const resultsEl = document.getElementById('search-results');

  let debounceTimer = null;

  const closeResults = () => {
    resultsEl.hidden = true;
    resultsEl.replaceChildren();
  };

  function renderResults(results) {
    resultsEl.replaceChildren();

    if (!results.length) {
      const empty = document.createElement('li');
      empty.className = 'result';
      empty.textContent = 'Sin coincidencias para esta búsqueda.';
      resultsEl.appendChild(empty);
      resultsEl.hidden = false;
      return;
    }

    results.forEach((r) => {
      const region = [r.admin1, r.country].filter(Boolean).join(', ');

      const item = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'result';
      button.innerHTML = `
        <span class="result__flag" aria-hidden="true">${countryFlag(r.country_code)}</span>
        <span>
          <span class="result__name"></span><br>
          <span class="result__meta"></span>
        </span>`;
      button.querySelector('.result__name').textContent = r.name;
      button.querySelector('.result__meta').textContent = region;

      button.addEventListener('click', () => {
        input.value = r.name;
        closeResults();
        loadPlace(r.latitude, r.longitude, region ? `${r.name}, ${region}` : r.name);
      });

      item.appendChild(button);
      resultsEl.appendChild(item);
    });

    resultsEl.hidden = false;
  }

  async function runSearch(query) {
    if (query.trim().length < 2) {
      closeResults();
      return;
    }

    spinner.hidden = false;
    try {
      renderResults(await searchLocations(query));
    } catch (error) {
      closeResults();
      toast(
        error instanceof NetworkError
          ? 'La búsqueda no está disponible sin conexión.'
          : 'No se pudo completar la búsqueda.',
        'warn'
      );
    } finally {
      spinner.hidden = true;
    }
  }

  // Anti-rebote: evita una peticion por cada tecla.
  input.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => runSearch(input.value), 420);
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    clearTimeout(debounceTimer);
    runSearch(input.value);
  });

  input.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeResults();
      input.blur();
    }
  });

  document.addEventListener('click', (event) => {
    if (!form.contains(event.target)) closeResults();
  });
}

function refreshFavorites() {
  const onSelect = (fav) => loadPlace(fav.lat, fav.lon, fav.name);
  renderFavorites(onSelect, refreshFavorites);
  renderFavoriteMarkers(getFavorites(), onSelect);
  if (currentPlace) syncFavButton(currentPlace.lat, currentPlace.lon);
}

function initFavoriteButton() {
  document.getElementById('fav-btn').addEventListener('click', () => {
    if (!currentPlace) return;
    toggleFavorite(currentPlace);
    refreshFavorites();
  });
}

let mapReady = false;

function showApp() {
  const user = getCurrentUser();
  if (!user) return showLogin();

  views.login.hidden = true;
  views.app.hidden = false;

  document.getElementById('user-name').textContent = user.displayName;
  document.getElementById('user-avatar').textContent = user.displayName.charAt(0);

  if (!mapReady) {
    initMap((lat, lon) => loadPlace(lat, lon, undefined, { fly: false }));
    initFavoriteButton();
    initSearch();
    mapReady = true;
  }

  refreshMapSize();
  refreshFavorites();

  // Restaura la ultima ubicacion consultada; tambien alimenta el modo offline.
  const last = local.get(KEYS.LAST_PLACE);
  if (last) loadPlace(last.lat, last.lon, last.name);
  else showPanelState('empty');
}

function showLogin() {
  views.app.hidden = true;
  views.login.hidden = false;
  currentPlace = null;
  showPanelState('empty');
  document.getElementById('username').focus();
}

function initServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('sw.js')
      .catch(() => console.warn('SkyDash: no se pudo registrar el service worker.'));
  });
}

function init() {
  initTheme();
  initConnectivityWatcher();
  initServiceWorker();

  initAuth(showApp);
  initLogout(showLogin);

  if (isAuthenticated()) showApp();
  else showLogin();
}

init();
