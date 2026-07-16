import { local, KEYS } from './storage.js';

const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const REVERSE_URL = 'https://nominatim.openstreetmap.org/reverse';

const REQUEST_TIMEOUT = 12000;

export class NetworkError extends Error {
  constructor(message) {
    super(message);
    this.name = 'NetworkError';
  }
}

const CACHE_TTL = 1000 * 60 * 60 * 12;
const CACHE_LIMIT = 30;

function cacheGet(key) {
  const store = local.get(KEYS.CACHE, {});
  const entry = store[key];
  if (!entry) return null;
  // Fuera de linea servimos la copia aunque haya expirado: es mejor que nada.
  if (navigator.onLine && Date.now() - entry.at > CACHE_TTL) return null;
  return entry.data;
}

function cacheSet(key, data) {
  const store = local.get(KEYS.CACHE, {});
  store[key] = { at: Date.now(), data };

  // Poda las entradas mas antiguas para no agotar la cuota de localStorage.
  const keys = Object.keys(store);
  if (keys.length > CACHE_LIMIT) {
    keys
      .sort((a, b) => store[a].at - store[b].at)
      .slice(0, keys.length - CACHE_LIMIT)
      .forEach((k) => delete store[k]);
  }

  local.set(KEYS.CACHE, store);
}

async function request(url, cacheKey) {
  if (!navigator.onLine) {
    const cached = cacheKey && cacheGet(cacheKey);
    if (cached) return cached;
    throw new NetworkError('Sin conexión y sin datos guardados para esta consulta.');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      throw new Error(`El servicio respondió con estado ${response.status}.`);
    }

    const data = await response.json();
    if (cacheKey) cacheSet(cacheKey, data);
    return data;
  } catch (error) {
    // Timeout o caida de red: intentamos rescatar la ultima copia buena.
    const cached = cacheKey && cacheGet(cacheKey);
    if (cached) return cached;

    if (error.name === 'AbortError') {
      throw new NetworkError('El servicio tardó demasiado en responder.');
    }
    if (error instanceof TypeError) {
      throw new NetworkError('No se pudo contactar el servicio meteorológico.');
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchWeather(lat, lon) {
  const params = new URLSearchParams({
    latitude: lat.toFixed(4),
    longitude: lon.toFixed(4),
    current: [
      'temperature_2m', 'relative_humidity_2m', 'apparent_temperature',
      'is_day', 'precipitation', 'weather_code', 'surface_pressure',
      'wind_speed_10m', 'wind_direction_10m',
    ].join(','),
    daily: [
      'weather_code', 'temperature_2m_max', 'temperature_2m_min',
      'precipitation_probability_max', 'wind_speed_10m_max',
      'sunrise', 'sunset',
    ].join(','),
    timezone: 'auto',
    forecast_days: '7',
  });

  const key = `weather:${lat.toFixed(2)},${lon.toFixed(2)}`;
  return request(`${FORECAST_URL}?${params}`, key);
}

export async function searchLocations(query) {
  const params = new URLSearchParams({
    name: query,
    count: '6',
    language: 'es',
    format: 'json',
  });

  const key = `geo:${query.toLowerCase().trim()}`;
  const data = await request(`${GEOCODING_URL}?${params}`, key);
  return data.results ?? [];
}

export async function reverseGeocode(lat, lon) {
  const params = new URLSearchParams({
    format: 'jsonv2',
    lat: String(lat),
    lon: String(lon),
    zoom: '10',
    addressdetails: '1',
    'accept-language': 'es',
  });

  const key = `rev:${lat.toFixed(2)},${lon.toFixed(2)}`;

  // Un clic en mar abierto no tiene toponimo: degradamos a las coordenadas en
  // vez de fallar, porque un nombre ausente no debe impedir ver el clima.
  const fallback = {
    name: `Punto ${lat.toFixed(2)}, ${lon.toFixed(2)}`,
    country: '',
    countryCode: '',
  };

  try {
    const data = await request(`${REVERSE_URL}?${params}`, key);
    if (data.error) return fallback;

    const a = data.address ?? {};
    const locality =
      a.city ?? a.town ?? a.village ?? a.municipality ??
      a.county ?? a.state ?? a.region;

    return {
      name: locality ?? data.name ?? a.country ?? fallback.name,
      country: a.country ?? '',
      countryCode: (a.country_code ?? '').toUpperCase(),
    };
  } catch {
    return fallback;
  }
}
