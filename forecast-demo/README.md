# MyRadar Forecast demo

A forecast page built on [`@myradar/forecast`](https://www.npmjs.com/package/@myradar/forecast):
pick a place (or use your location) and see the weather now as a MyRadar icon, the current
conditions, the next two hours of precipitation, air quality, a 7-day forecast, an hourly chart,
the forecast in words, and a forecast strip of the sample's own design built from the data. US or
metric units, English or Spanish, light or dark.

## Quickstart (command line)

With [Node.js](https://nodejs.org) 20.19 or later, these commands clone the sample, install it,
write your key to `.env.local` and start the dev server. Replace `your-myradar-api-key`.

```sh
export MYRADAR_API_KEY=your-myradar-api-key
git clone https://github.com/MyRadar/MyRadar-SDK-Samples.git
cd MyRadar-SDK-Samples/forecast-demo
npm install
printf 'VITE_MYRADAR_API_KEY=%s\n' "$MYRADAR_API_KEY" > .env.local
npm run dev
```

Then open <http://localhost:5174>.

`.env.local` is git-ignored. Restart `npm run dev` after changing it.

## Your key

The key needs the **Weather API**: in the [developer portal](https://myradar.com/developer_portal),
pick a Weather API plan (the free plan works for trying this out). Each forecast request counts
against the key's Weather API quota.

If the page says the key was rejected, it is wrong or doesn't have the Weather API. If it says
there is no key, `.env.local` is missing or the dev server was started before you wrote it.

## How it works

Every part of the page is one call to the SDK with the same place and settings
(`src/main.ts`):

```ts
const options = { lat: 47.61, lon: -122.33, apiKey, units: 'us', lang: 'en', theme: 'light' };

showWeatherIcon('#now', { ...options, temperature: true }); // the icon in the header
showCurrentConditions('#current', options);
showNowcast('#nowcast', options);
showAirQuality('#air', options);
showForecast('#forecast', { ...options, days: 7 });
showHourlyChart('#hourly', { ...options, hours: 36 });
showTextForecast('#text', options);
```

They all ask for the same place, so the SDK makes **one** forecast request and shares it; each
widget fetches a new forecast every 15 minutes. Changing the place or a setting removes them
(`handle.remove()`) and draws them again.

The strip at the bottom is the sample's own HTML and CSS. It uses the same forecast as data
from `getForecast()`, and draws MyRadar's weather icons with `weatherIconSvg(day.icon)`:

```ts
const forecast = await getForecast({ lat, lon, apiKey });
strip.innerHTML = forecast.daily
  .slice(0, 5)
  .map((day) => `<div class="day">${formatDay(day, forecast)} ${weatherIconSvg(day.icon)} ${formatTemperature(day.high)}</div>`)
  .join('');
```

The widgets draw inside shadow roots, so the page's CSS doesn't change them; the page's light
and dark themes pass `theme` to them instead.

## URL parameters

The page keeps its settings in the URL, so a view can be shared:
`?name=Denver&lat=39.74&lon=-104.99` any place, `?units=metric`, `?lang=es`, `?theme=dark`,
`?apiKey=...` a MyRadar key, `?environment=development` MyRadar's development gateway (for
MyRadar's own testing).

## Learn more

- [MyRadar Forecast for the Web](https://myradar.com/apidocs/forecast-sdk-overview): every widget,
  option and field.
- [Build a weather panel](https://myradar.com/apidocs/build-a-weather-panel): a step-by-step
  walk-through.
