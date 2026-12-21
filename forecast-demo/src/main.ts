import './style.css';
import {
  ForecastError,
  formatDay,
  formatTemperature,
  getForecast,
  showAirQuality,
  showCurrentConditions,
  showForecast,
  showHourlyChart,
  showNowcast,
  showTextForecast,
  showWeatherIcon,
  weatherIconSvg,
  type Forecast,
  type WidgetOptions,
} from '@myradar/forecast';
import { ENVIRONMENT, MYRADAR_API_KEY, PLACES, readSettings, writeSettings, type Place, type Settings } from './config';

/** The page's own words; the widgets bring theirs. */
const TEXT = {
  en: { rightNow: 'Right now in', ownDesign: 'Your own design, from the data', forecast: 'Forecast' },
  es: { rightNow: 'Ahora en', ownDesign: 'Tu propio diseño, con los datos', forecast: 'Pronóstico' },
} as const;

const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;

let settings = readSettings();
/** Everything drawn for the current settings, so it can be removed when they change. */
let drawn: { remove(): void }[] = [];

function show(): void {
  for (const d of drawn) d.remove();
  drawn = [];
  writeSettings(settings);
  renderHeader();

  if (!MYRADAR_API_KEY) {
    showMessage('No MyRadar API key. Put one with the Weather API in .env.local as VITE_MYRADAR_API_KEY (see .env.example), then restart npm run dev.');
    return;
  }

  // The options every widget shares. All of them ask for the same place, so the SDK makes one
  // forecast request and shares it (for 10 minutes); each widget refreshes every 15 minutes.
  const { place, units, lang, theme } = settings;
  const options: WidgetOptions = { lat: place.lat, lon: place.lon, apiKey: MYRADAR_API_KEY, environment: ENVIRONMENT, units, lang, theme, onError };

  drawn.push(
    showWeatherIcon('#now', { lat: place.lat, lon: place.lon, apiKey: MYRADAR_API_KEY, environment: ENVIRONMENT, units, temperature: true, size: '1.3em' }),
    showCurrentConditions('#current', options),
    showNowcast('#nowcast', options),
    showAirQuality('#air', options),
    showForecast('#forecast', { ...options, days: 7 }),
    showHourlyChart('#hourly', { ...options, hours: 36 }),
    showTextForecast('#text', { ...options, periods: 4, title: TEXT[lang].forecast }),
  );

  // The same forecast as data, for a design of your own. This shares the widgets' request.
  getForecast({ lat: place.lat, lon: place.lon, apiKey: MYRADAR_API_KEY, environment: ENVIRONMENT, units, lang })
    .then(renderStrip)
    .catch(onError);
}

function renderStrip(forecast: Forecast): void {
  $('#strip').innerHTML = forecast.daily
    .slice(0, 5)
    .map(
      (day) => `
        <div class="day">
          <small>${formatDay(day, forecast)}</small>
          ${weatherIconSvg(day.icon)}
          <b>${formatTemperature(day.high)}</b> <span>${formatTemperature(day.low)}</span>
          <small>${day.description}</small>
        </div>`,
    )
    .join('');
}

function onError(error: unknown): void {
  if (error instanceof ForecastError) {
    const why: Record<string, string> = {
      'key-rejected': 'The MyRadar API key was rejected. Check that it is right and has the Weather API.',
      'quota-exceeded': "The key's Weather API quota is used up for now.",
      'invalid-location': 'That location is not valid.',
      unavailable: 'The forecast is unavailable right now. It will try again.',
    };
    showMessage(why[error.reason] ?? error.message);
  } else {
    console.error(error);
  }
}

function showMessage(text: string): void {
  const el = $('#message');
  el.textContent = text;
  el.hidden = false;
}

function renderHeader(): void {
  $('#message').hidden = true;
  document.body.classList.toggle('dark', settings.theme === 'dark');
  $('#place-name').textContent = settings.place.name;
  document.documentElement.lang = settings.lang;
  document.querySelectorAll<HTMLElement>('[data-text]').forEach((el) => (el.textContent = TEXT[settings.lang][el.dataset.text as keyof (typeof TEXT)['en']]));
  const places = [...PLACES];
  if (!places.some((p) => p.name === settings.place.name)) places.unshift(settings.place);
  $('#places').innerHTML =
    places.map((p) => `<button data-place="${p.name}" class="${p.name === settings.place.name ? 'on' : ''}">${p.name}</button>`).join('') +
    `<button data-locate>◎ My location</button>`;
  for (const [key, value] of [['units', settings.units], ['lang', settings.lang], ['theme', settings.theme]]) {
    document.querySelectorAll<HTMLButtonElement>(`[data-${key}]`).forEach((b) => b.classList.toggle('on', b.dataset[key] === value));
  }
  $('#places').onclick = (e) => {
    const b = (e.target as HTMLElement).closest('button');
    if (!b) return;
    if (b.dataset.locate !== undefined) return locate();
    const place = places.find((p) => p.name === b.dataset.place);
    if (place) update({ place });
  };
}

function update(change: Partial<Settings>): void {
  settings = { ...settings, ...change };
  show();
}

function locate(): void {
  if (!navigator.geolocation) return showMessage('This browser cannot share its location.');
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => {
      const place: Place = { name: 'My location', lat: Number(coords.latitude.toFixed(3)), lon: Number(coords.longitude.toFixed(3)) };
      update({ place });
    },
    () => showMessage('Location not available. Allow it for this page, or pick a place.'),
  );
}

document.querySelector('.settings')!.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest('button');
  if (!b) return;
  if (b.dataset.units) update({ units: b.dataset.units as Settings['units'] });
  if (b.dataset.lang) update({ lang: b.dataset.lang as Settings['lang'] });
  if (b.dataset.theme) update({ theme: b.dataset.theme as Settings['theme'] });
});

show();
