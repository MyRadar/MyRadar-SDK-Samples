import type { Language, MyRadarEnvironment, Units } from '@myradar/forecast';

const params = new URLSearchParams(location.search);

/**
 * MyRadar API key with the Weather API. Set `VITE_MYRADAR_API_KEY` in `.env.local` (see
 * `.env.example`) or pass `?apiKey=...`.
 */
export const MYRADAR_API_KEY = params.get('apiKey') || (import.meta.env.VITE_MYRADAR_API_KEY as string | undefined) || '';

/** `?environment=development` uses MyRadar's development gateway (for MyRadar's own testing). */
export const ENVIRONMENT: MyRadarEnvironment | undefined = params.get('environment') === 'development' ? 'development' : undefined;

export interface Place {
  name: string;
  lat: number;
  lon: number;
}

/** The places in the picker. Any other: `?lat=..&lon=..&name=..`, or "My location". */
export const PLACES: Place[] = [
  { name: 'Seattle', lat: 47.61, lon: -122.33 },
  { name: 'Denver', lat: 39.74, lon: -104.99 },
  { name: 'Chicago', lat: 41.88, lon: -87.63 },
  { name: 'New York', lat: 40.71, lon: -74.01 },
  { name: 'Miami', lat: 25.76, lon: -80.19 },
  { name: 'Los Angeles', lat: 34.05, lon: -118.24 },
  { name: 'London', lat: 51.51, lon: -0.13 },
];

export interface Settings {
  place: Place;
  units: Units;
  lang: Language;
  theme: 'light' | 'dark';
}

/** The settings in the URL, so a view can be shared. */
export function readSettings(): Settings {
  const lat = Number(params.get('lat'));
  const lon = Number(params.get('lon'));
  const place =
    params.has('lat') && params.has('lon') && Number.isFinite(lat) && Number.isFinite(lon)
      ? { name: params.get('name') || `${lat.toFixed(2)}, ${lon.toFixed(2)}`, lat, lon }
      : PLACES[0];
  return {
    place,
    units: params.get('units') === 'metric' ? 'metric' : 'us',
    lang: params.get('lang') === 'es' ? 'es' : 'en',
    theme: params.get('theme') === 'dark' ? 'dark' : 'light',
  };
}

export function writeSettings(s: Settings): void {
  const q = new URLSearchParams(location.search);
  q.set('name', s.place.name);
  q.set('lat', String(s.place.lat));
  q.set('lon', String(s.place.lon));
  for (const [k, v, d] of [['units', s.units, 'us'], ['lang', s.lang, 'en'], ['theme', s.theme, 'light']] as const) {
    if (v === d) q.delete(k);
    else q.set(k, v);
  }
  history.replaceState(null, '', `?${q}`);
}
