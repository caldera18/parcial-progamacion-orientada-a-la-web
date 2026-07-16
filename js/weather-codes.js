// Codigos WMO 4677 que devuelve Open-Meteo.
const CATALOG = {
  0:  { text: 'Despejado',                emoji: '☀️', night: '🌙' },
  1:  { text: 'Mayormente despejado',     emoji: '🌤️', night: '🌙' },
  2:  { text: 'Parcialmente nublado',     emoji: '⛅', night: '☁️' },
  3:  { text: 'Nublado',                  emoji: '☁️' },
  45: { text: 'Neblina',                  emoji: '🌫️' },
  48: { text: 'Neblina con escarcha',     emoji: '🌫️' },
  51: { text: 'Llovizna ligera',          emoji: '🌦️' },
  53: { text: 'Llovizna moderada',        emoji: '🌦️' },
  55: { text: 'Llovizna densa',           emoji: '🌧️' },
  56: { text: 'Llovizna helada ligera',   emoji: '🌨️' },
  57: { text: 'Llovizna helada densa',    emoji: '🌨️' },
  61: { text: 'Lluvia ligera',            emoji: '🌦️' },
  63: { text: 'Lluvia moderada',          emoji: '🌧️' },
  65: { text: 'Lluvia intensa',           emoji: '🌧️' },
  66: { text: 'Lluvia helada ligera',     emoji: '🌨️' },
  67: { text: 'Lluvia helada intensa',    emoji: '🌨️' },
  71: { text: 'Nevada ligera',            emoji: '🌨️' },
  73: { text: 'Nevada moderada',          emoji: '❄️' },
  75: { text: 'Nevada intensa',           emoji: '❄️' },
  77: { text: 'Granos de nieve',          emoji: '❄️' },
  80: { text: 'Chubascos ligeros',        emoji: '🌦️' },
  81: { text: 'Chubascos moderados',      emoji: '🌧️' },
  82: { text: 'Chubascos violentos',      emoji: '⛈️' },
  85: { text: 'Chubascos de nieve',       emoji: '🌨️' },
  86: { text: 'Chubascos de nieve densos', emoji: '❄️' },
  95: { text: 'Tormenta eléctrica',       emoji: '⛈️' },
  96: { text: 'Tormenta con granizo',     emoji: '⛈️' },
  99: { text: 'Tormenta con granizo fuerte', emoji: '🌩️' },
};

const UNKNOWN = { text: 'Condición desconocida', emoji: '🌡️' };

export function describeWeather(code, isDay = true) {
  const entry = CATALOG[code] ?? UNKNOWN;
  return {
    text: entry.text,
    emoji: !isDay && entry.night ? entry.night : entry.emoji,
  };
}
