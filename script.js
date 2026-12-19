// ==========================================
// Weather App (Version 2) - script.js
// This file handles:
// - city search (existing feature)
// - current location weather (geolocation)
// - 5-day and hourly forecasts
// - dark/light mode
// - Celsius/Fahrenheit toggle
// - recent search history (localStorage)
// ==========================================

// ------------------------------------------
// 1. Get references to HTML elements
// ------------------------------------------
const cityInput = document.getElementById('city-input');
const searchBtn = document.getElementById('search-btn');
const locationBtn = document.getElementById('location-btn');
const unitToggleBtn = document.getElementById('unit-toggle');
const themeToggleBtn = document.getElementById('theme-toggle');

const errorMessage = document.getElementById('error-message');
const loadingText = document.getElementById('loading');
const weatherResult = document.getElementById('weather-result');

const weatherIcon = document.getElementById('weather-icon');
const temperatureText = document.getElementById('temperature');
const unitLabel = document.getElementById('unit-label');
const conditionText = document.getElementById('condition');
const cityNameText = document.getElementById('city-name');
const currentDateText = document.getElementById('current-date');

const humidityText = document.getElementById('humidity');
const windSpeedText = document.getElementById('wind-speed');
const feelsLikeText = document.getElementById('feels-like');
const locationDetailText = document.getElementById('location-detail');
const sunriseTimeText = document.getElementById('sunrise-time');
const sunsetTimeText = document.getElementById('sunset-time');

const hourlyForecastContainer = document.getElementById('hourly-forecast');
const dailyForecastContainer = document.getElementById('daily-forecast');

const recentSearchesSection = document.getElementById('recent-searches');
const recentList = document.getElementById('recent-list');
const clearHistoryBtn = document.getElementById('clear-history-btn');

// ------------------------------------------
// 2. App state (remembers current data/settings)
// ------------------------------------------
// We store the latest weather data so we can re-render it
// when the user switches between Celsius and Fahrenheit
// without fetching from the API again.
let currentWeatherData = null;
let currentUnit = 'C'; // 'C' for Celsius, 'F' for Fahrenheit

// Recent searches stored in localStorage under this key
const RECENT_SEARCHES_KEY = 'weatherRecentSearches';
const THEME_KEY = 'weatherTheme';

// ------------------------------------------
// 3. Weather code mapping
//    The API returns a numeric "weather code".
//    This turns it into text + an emoji icon.
// ------------------------------------------
function getWeatherInfo(code) {
  const weatherCodes = {
    0:  { description: 'Clear sky', icon: '☀️' },
    1:  { description: 'Mainly clear', icon: '🌤️' },
    2:  { description: 'Partly cloudy', icon: '⛅' },
    3:  { description: 'Overcast', icon: '☁️' },
    45: { description: 'Foggy', icon: '🌫️' },
    48: { description: 'Icy fog', icon: '🌫️' },
    51: { description: 'Light drizzle', icon: '🌦️' },
    53: { description: 'Moderate drizzle', icon: '🌦️' },
    55: { description: 'Heavy drizzle', icon: '🌧️' },
    56: { description: 'Light freezing drizzle', icon: '🌧️' },
    57: { description: 'Heavy freezing drizzle', icon: '🌧️' },
    61: { description: 'Slight rain', icon: '🌧️' },
    63: { description: 'Moderate rain', icon: '🌧️' },
    65: { description: 'Heavy rain', icon: '🌧️' },
    66: { description: 'Light freezing rain', icon: '🌧️' },
    67: { description: 'Heavy freezing rain', icon: '🌧️' },
    71: { description: 'Slight snow', icon: '🌨️' },
    73: { description: 'Moderate snow', icon: '🌨️' },
    75: { description: 'Heavy snow', icon: '❄️' },
    77: { description: 'Snow grains', icon: '❄️' },
    80: { description: 'Slight rain showers', icon: '🌦️' },
    81: { description: 'Moderate rain showers', icon: '🌦️' },
    82: { description: 'Heavy rain showers', icon: '⛈️' },
    85: { description: 'Slight snow showers', icon: '🌨️' },
    86: { description: 'Heavy snow showers', icon: '🌨️' },
    95: { description: 'Thunderstorm', icon: '⛈️' },
    96: { description: 'Thunderstorm with hail', icon: '⛈️' },
    99: { description: 'Thunderstorm with heavy hail', icon: '⛈️' }
  };

  return weatherCodes[code] || { description: 'Unknown condition', icon: '🌡️' };
}

// ------------------------------------------
// 4. Helper functions (UI + formatting)
// ------------------------------------------
function showError(message) {
  errorMessage.textContent = message;
  errorMessage.classList.add('show');
}

function hideError() {
  errorMessage.textContent = '';
  errorMessage.classList.remove('show');
}

function showLoading(message) {
  loadingText.textContent = message || 'Loading weather data...';
  loadingText.classList.add('show');
  // Disable buttons while loading to prevent repeated requests
  searchBtn.disabled = true;
  locationBtn.disabled = true;
}

function hideLoading() {
  loadingText.classList.remove('show');
  searchBtn.disabled = false;
  locationBtn.disabled = false;
}

function showWeather() {
  weatherResult.classList.add('show');
}

function hideWeather() {
  weatherResult.classList.remove('show');
}

// Convert a Celsius temperature to the selected unit
function convertTemperature(tempC) {
  if (currentUnit === 'F') {
    return (tempC * 9) / 5 + 32;
  }
  return tempC;
}

// Format a temperature for display (rounded, with no extra decimals)
function formatTemperature(tempC) {
  const converted = convertTemperature(tempC);
  return Math.round(converted);
}

// Get the unit symbol to show next to temperatures
function getUnitSymbol() {
  return currentUnit === 'C' ? '°C' : '°F';
}

// Format an ISO date/time string into a friendly date
function formatDate(isoString) {
  const date = new Date(isoString);
  return date.toLocaleDateString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

// Format a time string (like "2026-12-19T14:00") into "2:00 PM"
function formatHour(isoString) {
  const date = new Date(isoString);
  return date.toLocaleTimeString(undefined, {
    hour: 'numeric'
  });
}

// Format a daily date (YYYY-MM-DD) into a short day name and date
function formatDay(dateString) {
  // Add T00:00:00 so the date is interpreted in local time consistently
  const date = new Date(dateString + 'T00:00:00');
  const dayName = date.toLocaleDateString(undefined, { weekday: 'long' });
  const shortDate = date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  return { dayName, shortDate };
}

// Format a sunrise/sunset time (ISO string) into a readable local time
function formatSunTime(isoString) {
  if (!isoString || typeof isoString !== 'string') {
    return 'N/A';
  }

  // Open-Meteo returns local ISO times like "2026-12-19T06:25" when timezone=auto.
  // We parse the hour/minute directly to avoid the browser re-interpreting timezones.
  const match = isoString.match(/T(\d{2}):(\d{2})/);
  if (match) {
    const hours = Number(match[1]);
    const minutes = Number(match[2]);
    const date = new Date();
    date.setHours(hours, minutes, 0, 0);
    return date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  }

  // Fallback: try normal Date parsing
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return 'N/A';
  }
  return date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

// ------------------------------------------
// 5. Recent searches (localStorage)
// ------------------------------------------

// Load recent searches from localStorage
function getRecentSearches() {
  const saved = localStorage.getItem(RECENT_SEARCHES_KEY);
  if (!saved) {
    return [];
  }

  try {
    const parsed = JSON.parse(saved);
    // Make sure it's an array
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    // If saved data is broken, start fresh
    return [];
  }
}

// Save recent searches to localStorage
function saveRecentSearches(searches) {
  localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(searches));
}

// Add a city to recent searches (most recent first, no duplicates)
function addRecentSearch(cityName) {
  if (!cityName) return;

  let searches = getRecentSearches();

  // Remove the city if it already exists (so we can move it to the top)
  const cityLower = cityName.toLowerCase();
  searches = searches.filter(function (item) {
    return item.toLowerCase() !== cityLower;
  });

  // Add the new city to the front
  searches.unshift(cityName);

  // Keep only the latest 5 searches
  searches = searches.slice(0, 5);

  saveRecentSearches(searches);
  renderRecentSearches();
}

// Display recent search buttons on the page
function renderRecentSearches() {
  const searches = getRecentSearches();
  recentList.innerHTML = '';

  if (searches.length === 0) {
    recentSearchesSection.classList.remove('show');
    return;
  }

  searches.forEach(function (city) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'recent-chip';
    button.textContent = city;
    button.title = `Search for ${city}`;

    // When a recent city is clicked, search for it
    button.addEventListener('click', function () {
      cityInput.value = city;
      getWeatherByCity(city);
    });

    recentList.appendChild(button);
  });

  recentSearchesSection.classList.add('show');
}

// Clear all saved recent searches
function clearRecentSearches() {
  localStorage.removeItem(RECENT_SEARCHES_KEY);
  renderRecentSearches();
}

// ------------------------------------------
// 6. Theme (dark / light mode)
// ------------------------------------------
function applyTheme(theme) {
  const themeIcon = themeToggleBtn.querySelector('.theme-toggle-icon');
  const themeText = themeToggleBtn.querySelector('.theme-toggle-text');

  if (theme === 'dark') {
    document.body.classList.add('dark');
    if (themeIcon) themeIcon.textContent = '☀️';
    if (themeText) themeText.textContent = 'Light';
    themeToggleBtn.setAttribute('aria-label', 'Switch to light mode');
    themeToggleBtn.title = 'Switch to light mode';
  } else {
    document.body.classList.remove('dark');
    if (themeIcon) themeIcon.textContent = '🌙';
    if (themeText) themeText.textContent = 'Dark';
    themeToggleBtn.setAttribute('aria-label', 'Switch to dark mode');
    themeToggleBtn.title = 'Switch to dark mode';
  }
}

function loadTheme() {
  // Read the saved theme from localStorage (if any)
  const savedTheme = localStorage.getItem(THEME_KEY);

  // Default to light mode if nothing is saved
  applyTheme(savedTheme === 'dark' ? 'dark' : 'light');
}

function toggleTheme() {
  const isDark = document.body.classList.contains('dark');
  const newTheme = isDark ? 'light' : 'dark';

  // Save the user's choice so it persists after refresh
  localStorage.setItem(THEME_KEY, newTheme);
  applyTheme(newTheme);
}

// ------------------------------------------
// 7. Fetch weather data from Open-Meteo
// ------------------------------------------

// Build the API URL for current + hourly + daily weather
function buildWeatherUrl(latitude, longitude) {
  return (
    'https://api.open-meteo.com/v1/forecast' +
    `?latitude=${latitude}` +
    `&longitude=${longitude}` +
    '&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m' +
    '&hourly=temperature_2m,weather_code,precipitation_probability' +
    '&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset' +
    '&timezone=auto'
  );
}

// Fetch and return weather data for a location
async function fetchWeatherData(latitude, longitude) {
  const weatherUrl = buildWeatherUrl(latitude, longitude);
  console.log('Fetching weather data from:', weatherUrl);

  const response = await fetch(weatherUrl);

  if (!response.ok) {
    // Show the HTTP status in the console to make debugging easier
    console.error('Weather API HTTP error:', response.status, response.statusText, weatherUrl);
    throw new Error(`Weather service error (HTTP ${response.status}).`);
  }

  const data = await response.json();

  // Basic safety check: make sure the response has the data we need
  if (!data || !data.current || !data.hourly || !data.daily) {
    console.error('Weather API returned unexpected data:', data);
    throw new Error('Weather service returned incomplete data.');
  }

  return data;
}

// ------------------------------------------
// 8. Render weather data on the page
// ------------------------------------------
function displayWeather(data) {
  // Save the data so we can re-render when the unit changes
  currentWeatherData = data;

  const current = data.current;
  const weatherInfo = getWeatherInfo(current.weather_code);

  // Current weather (main area)
  weatherIcon.textContent = weatherInfo.icon;
  temperatureText.textContent = formatTemperature(current.temperature_2m);
  unitLabel.textContent = getUnitSymbol();
  conditionText.textContent = weatherInfo.description;

  // Show "City, Country" (or just the name we have)
  const locationLabel = data.location.country
    ? `${data.location.name}, ${data.location.country}`
    : data.location.name;
  cityNameText.textContent = locationLabel;

  // Show the current date/time from the API
  currentDateText.textContent = current.time ? `Updated for ${formatDate(current.time)}` : '';

  // Detail cards
  humidityText.textContent = `${current.relative_humidity_2m}%`;
  windSpeedText.textContent = `${Math.round(current.wind_speed_10m)} km/h`;
  feelsLikeText.textContent = `${formatTemperature(current.apparent_temperature)}${getUnitSymbol()}`;
  locationDetailText.textContent = data.location.admin1
    ? `${data.location.admin1}`
    : (data.location.country || data.location.name);

  // Sunrise & sunset (today, in the city's local timezone because of timezone=auto)
  renderSunTimes(data.daily);

  // Render forecasts
  renderHourlyForecast(data.hourly, data.current.time);
  renderDailyForecast(data.daily);

  showWeather();
}

// Show today's sunrise and sunset times
function renderSunTimes(daily) {
  // If the daily data is missing, show a friendly fallback
  if (!daily || !Array.isArray(daily.sunrise) || !Array.isArray(daily.sunset)) {
    sunriseTimeText.textContent = 'N/A';
    sunsetTimeText.textContent = 'N/A';
    console.warn('Sunrise/sunset data is missing from the API response.');
    return;
  }

  const sunriseValue = daily.sunrise[0];
  const sunsetValue = daily.sunset[0];

  sunriseTimeText.textContent = formatSunTime(sunriseValue);
  sunsetTimeText.textContent = formatSunTime(sunsetValue);
}

// Show the next 24 hours of forecast
function renderHourlyForecast(hourly, currentTime) {
  hourlyForecastContainer.innerHTML = '';

  if (!hourly || !hourly.time) {
    return;
  }

  // Find the index of the current hour (or the next one)
  let startIndex = 0;
  for (let i = 0; i < hourly.time.length; i++) {
    if (hourly.time[i] >= currentTime) {
      startIndex = i;
      break;
    }
  }

  // Show the next 24 hours
  const endIndex = Math.min(startIndex + 24, hourly.time.length);

  for (let i = startIndex; i < endIndex; i++) {
    const time = hourly.time[i];
    const tempC = hourly.temperature_2m[i];
    const code = hourly.weather_code[i];
    const rainChance = hourly.precipitation_probability[i];
    const info = getWeatherInfo(code);

    // Format the hour label (show "Now" for the first item)
    const hourLabel = i === startIndex ? 'Now' : formatHour(time);

    // Rain probability can sometimes be missing, so we fall back to 0
    const rainValue = (rainChance === null || rainChance === undefined) ? 0 : rainChance;

    // Create a card for this hour
    const card = document.createElement('div');
    card.className = 'hourly-card';
    card.innerHTML = `
      <p class="hourly-time">${hourLabel}</p>
      <div class="hourly-icon" aria-hidden="true">${info.icon}</div>
      <p class="hourly-temp">${Math.round(tempC)}°C</p>
      <p class="hourly-rain">🌧️ ${rainValue}%</p>
      <p class="hourly-rain-label">Rain chance</p>
    `;

    // Add a helpful title for accessibility/hover
    card.title = `${hourLabel}: ${info.description}, ${Math.round(tempC)}°C, rain chance ${rainValue}%`;

    hourlyForecastContainer.appendChild(card);
  }
}

// Show a 5-day forecast: today + the next 4 days
function renderDailyForecast(daily) {
  dailyForecastContainer.innerHTML = '';

  if (!daily || !daily.time) {
    return;
  }

  // Show 5 days total (today + next 4 days)
  // The Open-Meteo API returns daily data (including today) in daily.time[]
  const daysToShow = Math.min(5, daily.time.length);

  for (let i = 0; i < daysToShow; i++) {
    const dateString = daily.time[i];
    const maxTemp = daily.temperature_2m_max[i];
    const minTemp = daily.temperature_2m_min[i];
    const code = daily.weather_code[i];
    const info = getWeatherInfo(code);
    const { dayName, shortDate } = formatDay(dateString);

    // Label the first day as "Today" and also show its day name
    const dayLabel = i === 0 ? `Today (${dayName})` : dayName;

    const card = document.createElement('div');
    card.className = 'daily-card';
    card.innerHTML = `
      <div class="daily-day">
        ${dayLabel}
        <span class="daily-date">${shortDate}</span>
      </div>
      <div class="daily-icon" aria-hidden="true">${info.icon}</div>
      <div class="daily-condition">${info.description}</div>
      <div class="daily-temps">
        <span class="daily-temp-max">${formatTemperature(maxTemp)}°</span>
        <span class="daily-temp-sep">/</span>
        <span class="daily-temp-min">${formatTemperature(minTemp)}°</span>
      </div>
    `;

    dailyForecastContainer.appendChild(card);
  }
}

// ------------------------------------------
// 9. Main actions: search by city / by coordinates
// ------------------------------------------

// Get weather by city name (uses geocoding first)
async function getWeatherByCity(city) {
  const trimmedCity = city.trim();

  if (trimmedCity === '') {
    hideWeather();
    showError('Please type a city name before searching.');
    return;
  }

  hideError();
  hideWeather();
  showLoading('Loading weather data...');

  try {
    // STEP A: Convert the city name into coordinates
    const geoUrl =
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(trimmedCity)}` +
      '&count=1&language=en&format=json';

    console.log('Fetching location (geocoding) from:', geoUrl);
    const geoResponse = await fetch(geoUrl);

    if (!geoResponse.ok) {
      console.error('Geocoding API HTTP error:', geoResponse.status, geoResponse.statusText, geoUrl);
      throw new Error(`Location service error (HTTP ${geoResponse.status}).`);
    }

    const geoData = await geoResponse.json();
    console.log('Geocoding result for', trimmedCity, ':', geoData);

    // If no matching location was found, show a friendly error
    if (!geoData.results || geoData.results.length === 0) {
      showError(`We couldn't find "${trimmedCity}". Please check the spelling and try again.`);
      return;
    }

    const location = geoData.results[0];

    // Make sure we actually received coordinates
    if (typeof location.latitude !== 'number' || typeof location.longitude !== 'number') {
      console.error('Geocoding result is missing coordinates:', location);
      throw new Error('Location data was incomplete (missing coordinates).');
    }

    // STEP B: Fetch weather data using the coordinates
    const weatherData = await fetchWeatherData(location.latitude, location.longitude);

    // Attach a clean location object for display
    weatherData.location = {
      name: location.name || trimmedCity,
      country: location.country || '',
      admin1: location.admin1 || ''
    };

    // STEP C: Display the weather and save the city to history
    displayWeather(weatherData);
    addRecentSearch(weatherData.location.name);

  } catch (error) {
    // Log the actual error details for debugging in the browser console
    console.error('Weather fetch error:', error);
    console.error('Error message:', error && error.message ? error.message : error);
    if (error && error.stack) {
      console.error('Error stack:', error.stack);
    }

    // Show a friendly message, but include a small hint for debugging
    const detail = (error && error.message) ? ` (${error.message})` : '';
    showError(`Something went wrong while getting the weather. Please check your connection and try again.${detail}`);
  } finally {
    hideLoading();
  }
}

// Get weather using the browser's geolocation (current location)
function getWeatherByLocation() {
  // Check if the browser supports geolocation
  if (!navigator.geolocation) {
    showError('Geolocation is not supported by your browser. Please search for a city instead.');
    return;
  }

  hideError();
  hideWeather();
  showLoading('Getting your location... (please allow permission)');

  navigator.geolocation.getCurrentPosition(
    // Success: we got the user's coordinates
    async function (position) {
      const latitude = position.coords.latitude;
      const longitude = position.coords.longitude;

      showLoading('Loading weather for your location...');

      try {
        // Fetch weather using the coordinates
        const weatherData = await fetchWeatherData(latitude, longitude);

        // Try to get a nice place name using reverse geocoding
        const locationName = await reverseGeocode(latitude, longitude);

        weatherData.location = {
          name: locationName.name,
          country: locationName.country,
          admin1: locationName.admin1
        };

        displayWeather(weatherData);

        // Also save this location name to recent searches (if it's a real name)
        if (locationName.name && locationName.name !== 'Your location') {
          addRecentSearch(locationName.name);
        }

      } catch (error) {
        console.error('Location weather error:', error);
        console.error('Error message:', error && error.message ? error.message : error);
        const detail = (error && error.message) ? ` (${error.message})` : '';
        showError(`We got your location, but could not load the weather. Please try again.${detail}`);
      } finally {
        hideLoading();
      }
    },

    // Error: user denied permission or location unavailable
    function (error) {
      hideLoading();

      // Show a friendly message based on what went wrong
      if (error.code === error.PERMISSION_DENIED) {
        showError('Location permission was denied. You can still search for a city by name.');
      } else if (error.code === error.POSITION_UNAVAILABLE) {
        showError('Your location could not be determined. Please try searching for a city.');
      } else if (error.code === error.TIMEOUT) {
        showError('Getting your location took too long. Please try again.');
      } else {
        showError('Could not get your location. Please try searching for a city.');
      }
    },

    // Options: ask for a reasonably accurate position, with a timeout
    {
      enableHighAccuracy: false,
      timeout: 10000,
      maximumAge: 300000 // allow a cached position up to 5 minutes old
    }
  );
}

// Reverse geocoding: turn coordinates into a place name
// Uses Open-Meteo's geocoding API with a "name" fallback to BigDataCloud's free endpoint.
// To keep it simple and key-free, we'll use Open-Meteo's reverse-style lookup via
// the Nominatim-compatible free service is not required; instead we use a small trick:
// We'll call Open-Meteo's geocoding?name= with a nearby search isn't reliable.
// So we use the free BigDataCloud client-side endpoint (no key) as a friendly fallback.
async function reverseGeocode(latitude, longitude) {
  try {
    const url =
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}` +
      `&longitude=${longitude}&localityLanguage=en`;

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error('Reverse geocoding failed');
    }

    const data = await response.json();

    // Pick the best available name
    const name = data.city || data.locality || data.principalSubdivision || 'Your location';
    const country = data.countryName || '';
    const admin1 = data.principalSubdivision || '';

    return { name, country, admin1 };
  } catch (error) {
    // If reverse geocoding fails, we still show the weather
    console.warn('Reverse geocoding failed, using fallback name.', error);
    return { name: 'Your location', country: '', admin1: '' };
  }
}

// ------------------------------------------
// 10. Event listeners (user interactions)
// ------------------------------------------

// Search button click
searchBtn.addEventListener('click', function () {
  getWeatherByCity(cityInput.value);
});

// Press Enter in the input to search
cityInput.addEventListener('keypress', function (event) {
  if (event.key === 'Enter') {
    getWeatherByCity(cityInput.value);
  }
});

// Current location button
locationBtn.addEventListener('click', getWeatherByLocation);

// Unit toggle (Celsius <-> Fahrenheit)
unitToggleBtn.addEventListener('click', function () {
  currentUnit = currentUnit === 'C' ? 'F' : 'C';

  // Update the button label to hint at the other option
  unitToggleBtn.textContent = currentUnit === 'C' ? '°C / °F' : '°F / °C';
  unitToggleBtn.title = currentUnit === 'C' ? 'Switch to Fahrenheit' : 'Switch to Celsius';

  // Re-render the existing weather data with the new unit (no new API call needed)
  if (currentWeatherData) {
    displayWeather(currentWeatherData);
  }
});

// Dark/light mode toggle
themeToggleBtn.addEventListener('click', toggleTheme);

// Clear recent searches
clearHistoryBtn.addEventListener('click', clearRecentSearches);

// ------------------------------------------
// 11. Initial setup when the page loads
// ------------------------------------------
window.addEventListener('load', function () {
  // Load saved theme and recent searches
  loadTheme();
  renderRecentSearches();

  // Show a default city so the app isn't empty on first load
  // (This keeps the original behavior from Version 1)
  cityInput.value = 'London';
  getWeatherByCity('London');
});
