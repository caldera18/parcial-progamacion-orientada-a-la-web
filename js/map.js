const TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · Clima por <a href="https://open-meteo.com/">Open-Meteo</a>';

const DEFAULT_VIEW = { center: [10.4806, -66.9036], zoom: 5 };
const FOCUS_ZOOM = 10;

let map = null;
let mainMarker = null;
let favoritesLayer = null;

function buildIcon(emoji, isFav = false) {
  return L.divIcon({
    className: '', // Suprime los estilos que Leaflet inyecta por defecto.
    html: `<div class="sky-marker${isFav ? ' sky-marker--fav' : ''}">
             <span class="sky-marker__emoji">${emoji}</span>
           </div>`,
    iconSize: [52, 52],
    iconAnchor: [26, 52],
    popupAnchor: [0, -50],
  });
}

export function initMap(onMapClick) {
  map = L.map('map', {
    center: DEFAULT_VIEW.center,
    zoom: DEFAULT_VIEW.zoom,
    zoomControl: true,
    worldCopyJump: true,
  });

  L.tileLayer(TILE_URL, {
    attribution: TILE_ATTRIBUTION,
    maxZoom: 18,
  }).addTo(map);

  favoritesLayer = L.layerGroup().addTo(map);

  map.on('click', (event) => {
    const { lat, lng } = event.latlng;
    onMapClick(lat, lng);
  });

  return map;
}

// El mapa se inicializa mientras el dashboard esta oculto (dimensiones 0), asi
// que Leaflet necesita re-medir una vez el contenedor es visible.
export function refreshMapSize() {
  setTimeout(() => map?.invalidateSize(), 60);
}

export function setMainMarker(lat, lon, emoji, label, detail = '') {
  const icon = buildIcon(emoji);

  if (mainMarker) {
    mainMarker.setLatLng([lat, lon]);
    mainMarker.setIcon(icon);
  } else {
    mainMarker = L.marker([lat, lon], { icon, riseOnHover: true }).addTo(map);
  }

  mainMarker.bindPopup(
    `<div class="popup__title">${emoji} ${escapeHtml(label)}</div>
     ${detail ? `<div class="popup__meta">${escapeHtml(detail)}</div>` : ''}`
  );

  return mainMarker;
}

export function openMainPopup() {
  mainMarker?.openPopup();
}

export function flyTo(lat, lon, zoom = FOCUS_ZOOM) {
  map?.flyTo([lat, lon], zoom, { duration: 1.2, easeLinearity: 0.25 });
}

export function renderFavoriteMarkers(favorites, onSelect) {
  if (!favoritesLayer) return;
  favoritesLayer.clearLayers();

  favorites.forEach((fav) => {
    const marker = L.marker([fav.lat, fav.lon], {
      icon: buildIcon(fav.emoji ?? '⭐', true),
      opacity: 0.9,
    });
    marker.bindTooltip(fav.name, { direction: 'top', offset: [0, -48] });
    marker.on('click', () => onSelect(fav));
    marker.addTo(favoritesLayer);
  });
}

function escapeHtml(value) {
  const div = document.createElement('div');
  div.textContent = String(value ?? '');
  return div.innerHTML;
}
