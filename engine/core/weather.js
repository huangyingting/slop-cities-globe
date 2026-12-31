import { hasSeasons, seasonOn } from '../shared/season.js';

// The weather's kinds, and the real weather of a city as it is now. What falls from the sky is in render/precipitation.js.

const CALM = { rain: 0, wetness: 0, clouds: 0, fog: 0, snow: 0, snowfall: 0, wind: 0, storm: 0, dust: 0, rainbow: 0 };
export const WEATHER = Object.fromEntries(Object.entries({
  clear: {},
  fair: { clouds: 0.3, wind: 0.15 },
  cloudy: { clouds: 0.75, wind: 0.2 },
  windy: { clouds: 0.25, wind: 1 },
  drizzle: { rain: 0.25, wetness: 0.55, clouds: 0.85, fog: 0.05, wind: 0.1 },
  rain: { rain: 0.65, wetness: 0.8, clouds: 1, wind: 0.3 },
  storm: { rain: 1, wetness: 1, clouds: 1, wind: 0.85, storm: 1 },
  rainbow: { wetness: 0.7, clouds: 0.12, wind: 0.15, rainbow: 1 },
  fog: { wetness: 0.25, clouds: 0.35, fog: 0.8 },
  haze: { clouds: 0.1, fog: 0.16, dust: 0.3 },
  dust: { clouds: 0.3, fog: 0.42, wind: 0.75, dust: 1 },
  snow: { clouds: 0.85, fog: 0.06, snow: 1, snowfall: 0.6, wind: 0.1 },
  blizzard: { clouds: 1, fog: 0.62, snow: 1, snowfall: 1, wind: 1 }
}).map(([id, values]) => [id, { ...CALM, ...values }]));
export const WEATHER_KEYS = Object.keys(CALM);

/** Part of the way (0 to 1) from one weather to another. */
export function blendWeather(from, to, t) {
  return Object.fromEntries(WEATHER_KEYS.map((key) => [key, t >= 1 ? to[key] : from[key] + (to[key] - from[key]) * t]));
}

const LIVE_URL = 'https://api.open-meteo.com/v1/forecast';
const LIVE_VALUES = 'temperature_2m,precipitation,snowfall,snow_depth,cloud_cover,visibility,weather_code,wind_speed_10m';

/** The height of the sun (degrees) at a place, to about half a degree */
export function sunElevation(date, lat, lon) {
  const rad = Math.PI / 180, days = date / 86400000 - 10957.5; // since noon on 1 January 2000
  const anomaly = (357.529 + 0.98560028 * days) * rad;
  const longitude = (280.459 + 0.98564736 * days + 1.915 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly)) * rad;
  const tilt = 23.439 * rad;
  const declination = Math.asin(Math.sin(tilt) * Math.sin(longitude));
  const ascension = Math.atan2(Math.cos(tilt) * Math.sin(longitude), Math.cos(longitude));
  const hour = (280.46061837 + 360.98564736629 * days + lon) * rad - ascension;
  return Math.asin(Math.sin(lat * rad) * Math.sin(declination) + Math.cos(lat * rad) * Math.cos(declination) * Math.cos(hour)) / rad;
}

const timeAt = (elevation) => (elevation > 14 ? 'midday' : elevation > 0 ? 'golden' : elevation > -9 ? 'twilight' : 'midnight');

/**
 * What it is like in a city right now: { weather, time, season, temperature }, the weather from Open-Meteo's open data
 * (CC BY 4.0). Throws without a connection.
 */
export async function liveConditions({ lat, lon }) {
  const response = await fetch(`${LIVE_URL}?latitude=${lat}&longitude=${lon}&current=${LIVE_VALUES}`);
  if (!response.ok) throw new Error(`Open-Meteo answered ${response.status}`);
  const { current } = await response.json();
  const { weather_code: code, precipitation, snowfall, temperature_2m: temperature } = current;
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const snowing = snowfall > 0 || (code >= 71 && code <= 77) || code === 85 || code === 86;
  const raining = !snowing && code >= 51 && code <= 99;
  const rain = raining ? clamp(0.25 + precipitation * 0.6) : 0; // (mm in a quarter of an hour)
  const storm = code >= 95 ? 1 : 0;
  const foggy = code === 45 || code === 48;
  const now = new Date();
  return {
    temperature: Math.round(temperature),
    time: timeAt(sunElevation(now, lat, lon)),
    season: hasSeasons(lat) ? seasonOn(now, lat) : 'summer',
    weather: {
      ...CALM, storm, wind: clamp((current.wind_speed_10m - 8) / 50), // (km/h)
      rain, wetness: raining ? clamp(0.5 + rain) : foggy ? 0.3 : 0,
      clouds: Math.max(raining || snowing ? 0.85 : 0, clamp((current.cloud_cover - 25) / 85)),
      fog: foggy ? 0.8 : clamp(0.6 - current.visibility / 6000),
      snow: clamp(Math.max((current.snow_depth ?? 0) * 12, snowing ? 0.45 : 0)),
      snowfall: snowing ? clamp(0.4 + snowfall) : 0
    }
  };
}
