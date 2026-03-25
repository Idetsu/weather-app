import { formatTime, weatherCodeToText, weatherEmoji, windDirectionName } from './helpers.js';

const form = document.getElementById('searchForm');
const cityInput = document.getElementById('cityInput');
const result = document.getElementById('result');

async function fetchJson(url) {
  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}`);
  }
  return response.json();
}

async function getCoordinates(city) {
  const encoded = encodeURIComponent(city.trim());
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encoded}`;
  const data = await fetchJson(url);
  if (!Array.isArray(data) || data.length === 0) {
    throw new Error('No se encontró la ubicación. Intenta con otra ciudad.');
  }
  const { lat, lon, display_name } = data[0];
  return { lat: Number(lat), lon: Number(lon), displayName: display_name };
}

function renderError(message) {
  result.innerHTML = `<p class="error" role="alert">${message}</p>`;
}

function renderHint(message) {
  result.innerHTML = `<p class="hint">${message}</p>`;
}

function renderWeather(weather, location, timeZone) {
  const { temperature, windspeed, winddirection, weathercode, time } = weather.current_weather;
  const description = weatherCodeToText[weathercode] ?? 'Estado desconocido';

  result.innerHTML = `
    <div class="result__header">
      <div>
        <p class="result__location">${location}</p>
        <p class="result__time">Actualizado: ${formatTime(time, timeZone)}</p>
      </div>
      <div aria-hidden="true"><span style="font-size: 2.2rem;">${weatherEmoji(weathercode)}</span></div>
    </div>

    <div class="weather">
      <div>
        <p class="weather__temp">${temperature.toFixed(1)}°C</p>
        <p class="weather__desc">${description}</p>
      </div>
      <div class="weather__details">
        <div class="detail">
          <span>Viento</span>
          <strong>${windspeed.toFixed(1)} km/h</strong>
        </div>
        <div class="detail">
          <span>Dirección</span>
          <strong>${windDirectionName(winddirection)}</strong>
        </div>
        <div class="detail">
          <span>Código</span>
          <strong>${weathercode}</strong>
        </div>
      </div>
    </div>
  `;
}

async function lookupWeather(city) {
  renderHint('Buscando... ⏳');
  const { lat, lon, displayName } = await getCoordinates(city);
  const apiUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&timezone=auto`;
  const weatherData = await fetchJson(apiUrl);
  renderWeather(weatherData, displayName, weatherData.timezone);
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const city = cityInput.value.trim();
  if (!city) {
    renderError('Por favor ingresa el nombre de una ciudad.');
    return;
  }

  try {
    await lookupWeather(city);
  } catch (error) {
    renderError(error.message);
    console.error(error);
  }
});

// Autofocus and sample value
cityInput.value = 'Buenos Aires';
cityInput.select();
renderHint('Ingresa una ciudad y presiona Buscar.');
