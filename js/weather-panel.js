import { describeWeather } from './weather-codes.js';
import { formatCoords, formatTime, formatDayName, formatDayDate } from './ui.js';

const el = {
  place: document.getElementById('weather-title'),
  coords: document.getElementById('weather-coords'),
  emoji: document.getElementById('weather-emoji'),
  temp: document.getElementById('weather-temp'),
  desc: document.getElementById('weather-desc'),
  feels: document.getElementById('weather-feels'),
  humidity: document.getElementById('weather-humidity'),
  wind: document.getElementById('weather-wind'),
  precip: document.getElementById('weather-precip'),
  pressure: document.getElementById('weather-pressure'),
  stamp: document.getElementById('weather-stamp'),
  forecastList: document.getElementById('forecast-list'),
};

const round = (value) => (Number.isFinite(value) ? Math.round(value) : '--');

// Reemplaza el numero conservando la unidad, que vive en un <small> aparte.
function setMetric(node, value) {
  node.firstChild.nodeValue = String(value);
}

export function renderCurrent(data, place) {
  const c = data.current;
  const isDay = c.is_day === 1;
  const { text, emoji } = describeWeather(c.weather_code, isDay);

  el.place.textContent = place.name;
  el.coords.textContent = formatCoords(place.lat, place.lon);

  el.emoji.textContent = emoji;
  el.temp.textContent = round(c.temperature_2m);
  el.desc.textContent = text;
  el.feels.textContent = round(c.apparent_temperature);

  setMetric(el.humidity, round(c.relative_humidity_2m));
  setMetric(el.wind, round(c.wind_speed_10m));
  setMetric(el.precip, (c.precipitation ?? 0).toFixed(1));
  setMetric(el.pressure, round(c.surface_pressure));

  el.stamp.textContent = `Actualizado: ${formatTime(c.time)} · ${data.timezone_abbreviation ?? ''}`;

  return emoji;
}

export function renderForecast(data) {
  const d = data.daily;
  el.forecastList.replaceChildren();

  // Escala comun a los 7 dias para que las barras sean comparables entre si.
  const weekMin = Math.min(...d.temperature_2m_min);
  const weekMax = Math.max(...d.temperature_2m_max);
  const weekSpan = Math.max(weekMax - weekMin, 1);

  d.time.forEach((date, i) => {
    const { text, emoji } = describeWeather(d.weather_code[i], true);
    const min = d.temperature_2m_min[i];
    const max = d.temperature_2m_max[i];

    const offset = ((min - weekMin) / weekSpan) * 100;
    const width = Math.max(((max - min) / weekSpan) * 100, 6);

    const item = document.createElement('li');
    item.className = 'forecast__item';
    item.title = `${text} · ${d.precipitation_probability_max[i] ?? 0}% de probabilidad de lluvia`;
    item.innerHTML = `
      <span class="forecast__day">
        <span class="forecast__day-name"></span>
        <small>${formatDayDate(date)}</small>
      </span>
      <span class="forecast__icon" role="img" aria-label="${text}">${emoji}</span>
      <span class="forecast__range">
        <span class="forecast__bar" style="margin-left:${offset.toFixed(1)}%; width:${width.toFixed(1)}%"></span>
      </span>
      <span class="forecast__temps">
        <span class="is-max">${round(max)}°</span>
        <span class="is-min">${round(min)}°</span>
      </span>`;
    item.querySelector('.forecast__day-name').textContent = formatDayName(date, i);

    el.forecastList.appendChild(item);
  });
}
