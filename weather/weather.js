const cities = [
  { name: 'Antipolo', region: 'Rizal', lat: 14.5861, lon: 121.1767 },
  { name: 'Manila', region: 'NCR', lat: 14.5995, lon: 120.9842 },
  { name: 'Quezon City', region: 'NCR', lat: 14.676, lon: 121.0437 },
  { name: 'Cebu City', region: 'Visayas', lat: 10.3157, lon: 123.8854 },
  { name: 'Davao City', region: 'Mindanao', lat: 7.1907, lon: 125.4553 },
  { name: 'Baguio', region: 'Luzon', lat: 16.4023, lon: 120.596 },
  { name: 'Iloilo City', region: 'Visayas', lat: 10.7202, lon: 122.5621 },
  { name: 'Zamboanga City', region: 'Mindanao', lat: 6.9085, lon: 122.0746 },
  { name: 'Cagayan de Oro', region: 'Mindanao', lat: 8.4542, lon: 124.6319 },
  { name: 'Tuguegarao', region: 'Luzon', lat: 17.6133, lon: 121.7277 },
  { name: 'Legazpi', region: 'Luzon', lat: 13.1388, lon: 123.734 },
  { name: 'Puerto Princesa', region: 'Palawan', lat: 9.7392, lon: 118.7355 },
  { name: 'Dagupan', region: 'Luzon', lat: 16.0431, lon: 120.3333 }
];

const conditions = {
  0: 'Clear', 1: 'Mostly clear', 2: 'Partly cloudy', 3: 'Overcast',
  45: 'Fog', 48: 'Fog', 51: 'Light drizzle', 53: 'Drizzle', 55: 'Heavy drizzle',
  56: 'Freezing drizzle', 57: 'Freezing drizzle', 61: 'Light rain', 63: 'Rain',
  65: 'Heavy rain', 66: 'Freezing rain', 67: 'Freezing rain',
  71: 'Light snow', 73: 'Snow', 75: 'Heavy snow', 77: 'Snow grains',
  80: 'Rain showers', 81: 'Moderate showers', 82: 'Heavy showers',
  85: 'Snow showers', 86: 'Snow showers', 95: 'Thunderstorm',
  96: 'Thunderstorm with hail', 99: 'Thunderstorm with hail'
};
const timeZone = 'Asia/Manila';
const dayFormat = new Intl.DateTimeFormat('en-PH', { weekday: 'short', month: 'short', day: 'numeric', timeZone });
const hourFormat = new Intl.DateTimeFormat('en-PH', { weekday: 'short', hour: 'numeric', timeZone });
const timeFormat = new Intl.DateTimeFormat('en-PH', { hour: 'numeric', minute: '2-digit', timeZone });
const panel = document.querySelector('#forecastPanel');
const title = document.querySelector('#forecastTitle');
const retry = document.querySelector('#retry');
let activeCity = null;

function textElement(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function formatMeasure(value, unit) {
  return Number.isFinite(value) ? `${Math.round(value)}${unit}` : '—';
}

async function fetchWeather(city) {
  const options = new URLSearchParams({
    latitude: city.lat,
    longitude: city.lon,
    current: 'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m',
    hourly: 'temperature_2m,precipitation_probability,weather_code,wind_speed_10m',
    daily: 'temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code',
    timezone: timeZone,
    forecast_days: '3'
  });
  const response = await fetch(`https://api.open-meteo.com/v1/forecast?${options}`, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error('Weather data unavailable');
  const data = await response.json();
  if (!data.current || !data.hourly?.time || !data.daily?.time) throw new Error('Incomplete weather data');
  return data;
}

function cityCard(city, data) {
  const card = document.createElement(data ? 'button' : 'div');
  card.className = 'panel city-card';
  card.append(textElement('span', city.name, 'city-name'), textElement('span', city.region, 'city-meta'));
  if (!data) {
    card.append(textElement('span', 'Data unavailable', 'city-meta'));
    return card;
  }
  const current = data.current;
  card.type = 'button';
  card.setAttribute('aria-controls', panel.id);
  card.setAttribute('aria-expanded', 'false');
  card.append(
    textElement('span', formatMeasure(current.temperature_2m, '°C'), 'city-temperature'),
    textElement('span', conditions[current.weather_code] || 'Conditions unavailable'),
    textElement('span', `Feels like ${formatMeasure(current.apparent_temperature, '°C')}`, 'city-meta'),
    textElement('span', `Humidity ${formatMeasure(current.relative_humidity_2m, '%')} · Wind ${formatMeasure(current.wind_speed_10m, ' km/h')}`, 'city-meta')
  );
  card.addEventListener('click', () => showForecast(city, data, card));
  return card;
}

function forecastCard(label, temperature, condition, detail) {
  const card = document.createElement('div');
  card.append(
    textElement('span', label, 'city-meta'),
    textElement('strong', temperature),
    textElement('span', conditions[condition] || 'Unknown conditions', 'city-meta'),
    textElement('span', detail, 'city-meta')
  );
  return card;
}

function showForecast(city, data, button) {
  activeCity?.setAttribute('aria-expanded', 'false');
  activeCity = button;
  button.setAttribute('aria-expanded', 'true');
  title.textContent = `${city.name} forecast`;

  const daily = data.daily;
  document.querySelector('#daily').replaceChildren(...daily.time.map((date, index) => forecastCard(
    dayFormat.format(new Date(`${date}T00:00:00+08:00`)),
    `${formatMeasure(daily.temperature_2m_max[index], '°')} / ${formatMeasure(daily.temperature_2m_min[index], '°C')}`,
    daily.weather_code[index],
    `Rain chance ${formatMeasure(daily.precipitation_probability_max[index], '%')}`
  )));

  const hourly = data.hourly;
  const now = Date.now();
  const start = hourly.time.findIndex(time => Date.parse(`${time}+08:00`) > now);
  const nextHours = start < 0 ? [] : hourly.time.slice(start, start + 24);
  const cells = nextHours.map((time, offset) => {
    const index = start + offset;
    return forecastCard(
      hourFormat.format(new Date(`${time}+08:00`)),
      formatMeasure(hourly.temperature_2m[index], '°C'),
      hourly.weather_code[index],
      `Rain ${formatMeasure(hourly.precipitation_probability[index], '%')} · Wind ${formatMeasure(hourly.wind_speed_10m[index], ' km/h')}`
    );
  });
  document.querySelector('#hourly').replaceChildren(...(cells.length ? cells : [textElement('p', 'Hourly data is unavailable.')]));
  panel.hidden = false;
  title.focus({ preventScroll: true });
  panel.scrollIntoView({ block: 'start' });
}

document.querySelector('#closeForecast').addEventListener('click', () => {
  panel.hidden = true;
  activeCity.setAttribute('aria-expanded', 'false');
  activeCity.focus();
  activeCity = null;
});

async function loadCities() {
  retry.hidden = true;
  const status = document.querySelector('#updateTime');
  status.textContent = 'Fetching weather data…';
  const results = await Promise.allSettled(cities.map(fetchWeather));
  const count = results.filter(result => result.status === 'fulfilled').length;
  if (activeCity) activeCity.setAttribute('aria-expanded', 'false');
  activeCity = null;
  panel.hidden = true;
  const cards = results.map((result, index) => cityCard(cities[index], result.value));
  document.querySelector('#cityGrid').replaceChildren(...cards);
  document.querySelector('#citySection').hidden = false;
  status.textContent = count
    ? `Updated ${timeFormat.format(new Date())} PHT · Data for ${count} of ${cities.length} cities`
    : 'Current conditions are temporarily unavailable.';
  retry.hidden = count === cities.length;
}

retry.addEventListener('click', loadCities);
loadCities();
