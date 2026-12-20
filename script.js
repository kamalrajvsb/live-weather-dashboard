/* ==========================================================================
   WeatherNow — Live Weather Dashboard Logic
   Vanilla JavaScript (ES6+) · Open-Meteo API · Async/Await · LocalStorage
   ========================================================================== */

"use strict";

/* ==================== Centralized API Configuration ==================== */

const API_CONFIG = {
  GEOCODING_URL: "https://geocoding-api.open-meteo.com/v1/search",
  FORECAST_URL: "https://api.open-meteo.com/v1/forecast",
  REQUEST_TIMEOUT_MS: 12000,
  FORECAST_DAYS: 6,
  CURRENT_FIELDS: [
    "temperature_2m",
    "relative_humidity_2m",
    "apparent_temperature",
    "is_day",
    "precipitation",
    "weather_code",
    "cloud_cover",
    "surface_pressure",
    "wind_speed_10m",
    "visibility",
  ].join(","),
  DAILY_FIELDS: [
    "weather_code",
    "temperature_2m_max",
    "temperature_2m_min",
    "sunrise",
    "sunset",
    "uv_index_max",
  ].join(","),
};

const STORAGE_KEYS = {
  LAST_CITY: "weathernow_last_city",
  RECENT_CITIES: "weathernow_recent_cities",
  UNIT: "weathernow_temp_unit",
};

const MAX_RECENT_CITIES = 5;

/* ==================== Friendly Error Messages ==================== */

const ERROR_MESSAGES = {
  EMPTY_INPUT: "Please enter a city name.",
  CITY_NOT_FOUND: "City not found. Please check the spelling and try again.",
  NETWORK_ERROR: "Unable to connect. Please check your internet connection.",
  API_ERROR: "Unable to retrieve weather data right now. Please try again shortly.",
  MISSING_DATA: "Weather information is currently unavailable.",
};

/* ==================== Application State ==================== */

const appState = {
  unit: "C", // "C" or "F"
  currentWeatherData: null, // Holds latest API response + location metadata
  isLoading: false,
  activeRequestController: null,
  lastSearchedCity: "",
};

/* ==================== DOM Element References ==================== */

const elements = {
  body: document.body,
  currentDate: document.getElementById("current-date"),
  footerYear: document.getElementById("footer-year"),

  unitCBtn: document.getElementById("unit-c"),
  unitFBtn: document.getElementById("unit-f"),
  refreshBtn: document.getElementById("refresh-btn"),

  searchForm: document.getElementById("search-form"),
  cityInput: document.getElementById("city-input"),
  clearBtn: document.getElementById("clear-btn"),
  searchBtn: document.getElementById("search-btn"),
  recentCitiesWrap: document.getElementById("recent-cities"),
  recentList: document.getElementById("recent-list"),

  errorBanner: document.getElementById("error-banner"),
  errorMessage: document.getElementById("error-message"),
  errorDismissBtn: document.getElementById("error-dismiss-btn"),

  loadingState: document.getElementById("loading-state"),
  emptyState: document.getElementById("empty-state"),
  weatherDashboard: document.getElementById("weather-dashboard"),

  cityName: document.getElementById("city-name"),
  countryName: document.getElementById("country-name"),
  locationMeta: document.getElementById("location-meta"),
  currentIcon: document.getElementById("current-icon"),
  currentTemp: document.getElementById("current-temp"),
  currentUnit: document.getElementById("current-unit"),
  weatherCondition: document.getElementById("weather-condition"),
  feelsLike: document.getElementById("feels-like"),
  tempMax: document.getElementById("temp-max"),
  tempMin: document.getElementById("temp-min"),
  precipitation: document.getElementById("precipitation"),

  sunriseTime: document.getElementById("sunrise-time"),
  sunsetTime: document.getElementById("sunset-time"),
  daylightDuration: document.getElementById("daylight-duration"),
  sunProgressFill: document.getElementById("sun-progress-fill"),
  sunProgressDot: document.getElementById("sun-progress-dot"),

  heroHumidity: document.getElementById("hero-humidity"),
  heroWind: document.getElementById("hero-wind"),
  heroPressure: document.getElementById("hero-pressure"),
  heroClouds: document.getElementById("hero-clouds"),

  forecastList: document.getElementById("forecast-list"),
  forecastRangeBadge: document.getElementById("forecast-range-badge"),

  detailHumidity: document.getElementById("detail-humidity"),
  detailHumidityNote: document.getElementById("detail-humidity-note"),
  detailWind: document.getElementById("detail-wind"),
  detailWindNote: document.getElementById("detail-wind-note"),
  detailPressure: document.getElementById("detail-pressure"),
  detailPressureNote: document.getElementById("detail-pressure-note"),
  visibilityCard: document.getElementById("visibility-card"),
  detailVisibility: document.getElementById("detail-visibility"),
  detailVisibilityNote: document.getElementById("detail-visibility-note"),
  detailClouds: document.getElementById("detail-clouds"),
  detailCloudsNote: document.getElementById("detail-clouds-note"),
  uvCard: document.getElementById("uv-card"),
  detailUv: document.getElementById("detail-uv"),
  detailUvNote: document.getElementById("detail-uv-note"),
};

/* ==================== Inline SVG Weather Icon Library ==================== */
/* Note: Static trusted SVG markup only — never interpolated with user or API data. */

const WEATHER_ICONS = {
  sun: `<svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <radialGradient id="wn-sun-core" cx="50%" cy="40%" r="55%">
        <stop offset="0%" stop-color="#FEF08A"/>
        <stop offset="65%" stop-color="#FACC15"/>
        <stop offset="100%" stop-color="#F59E0B"/>
      </radialGradient>
    </defs>
    <circle cx="40" cy="40" r="18" fill="url(#wn-sun-core)"/>
    <g stroke="#FDE047" stroke-width="4" stroke-linecap="round">
      <line x1="40" y1="8" x2="40" y2="15"/>
      <line x1="40" y1="65" x2="40" y2="72"/>
      <line x1="8" y1="40" x2="15" y2="40"/>
      <line x1="65" y1="40" x2="72" y2="40"/>
      <line x1="17.4" y1="17.4" x2="22.3" y2="22.3"/>
      <line x1="57.7" y1="57.7" x2="62.6" y2="62.6"/>
      <line x1="62.6" y1="17.4" x2="57.7" y2="22.3"/>
      <line x1="22.3" y1="57.7" x2="17.4" y2="62.6"/>
    </g>
  </svg>`,

  moon: `<svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <linearGradient id="wn-moon" x1="22" y1="14" x2="58" y2="66" gradientUnits="userSpaceOnUse">
        <stop stop-color="#F8FAFC"/>
        <stop offset="1" stop-color="#A5B4FC"/>
      </linearGradient>
    </defs>
    <path d="M51 17a24 24 0 1 0 12.8 40.3A20 20 0 0 1 51 17Z" fill="url(#wn-moon)"/>
    <circle cx="57" cy="24" r="2.6" fill="#FEF08A"/>
    <circle cx="65" cy="36" r="1.9" fill="#E0E7FF"/>
    <circle cx="48" cy="14" r="1.6" fill="#E0E7FF"/>
  </svg>`,

  partlyCloudyDay: `<svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <radialGradient id="wn-pc-sun" cx="50%" cy="40%" r="55%">
        <stop offset="0%" stop-color="#FEF08A"/>
        <stop offset="100%" stop-color="#F59E0B"/>
      </radialGradient>
      <linearGradient id="wn-pc-cloud" x1="16" y1="32" x2="66" y2="64" gradientUnits="userSpaceOnUse">
        <stop stop-color="#FFFFFF"/>
        <stop offset="1" stop-color="#CBD5E1"/>
      </linearGradient>
    </defs>
    <circle cx="30" cy="30" r="13" fill="url(#wn-pc-sun)"/>
    <g stroke="#FDE047" stroke-width="3" stroke-linecap="round">
      <line x1="30" y1="10" x2="30" y2="14"/>
      <line x1="14" y1="16" x2="17" y2="19"/>
      <line x1="10" y1="30" x2="14" y2="30"/>
      <line x1="46" y1="16" x2="43" y2="19"/>
    </g>
    <path d="M23 61h34a11 11 0 0 0 1.4-21.9A15 15 0 0 0 29.4 36a12.5 12.5 0 0 0-6.4 25Z" fill="url(#wn-pc-cloud)"/>
  </svg>`,

  partlyCloudyNight: `<svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <linearGradient id="wn-pcn-moon" x1="18" y1="12" x2="44" y2="42" gradientUnits="userSpaceOnUse">
        <stop stop-color="#F8FAFC"/>
        <stop offset="1" stop-color="#93C5FD"/>
      </linearGradient>
      <linearGradient id="wn-pcn-cloud" x1="18" y1="34" x2="66" y2="66" gradientUnits="userSpaceOnUse">
        <stop stop-color="#E2E8F0"/>
        <stop offset="1" stop-color="#94A3B8"/>
      </linearGradient>
    </defs>
    <path d="M36 14a14 14 0 1 0 7.5 23.4A11.5 11.5 0 0 1 36 14Z" fill="url(#wn-pcn-moon)"/>
    <circle cx="49" cy="18" r="2" fill="#FEF08A"/>
    <path d="M22 61h36a11 11 0 0 0 1.4-21.9A15 15 0 0 0 30.4 36a12.5 12.5 0 0 0-8.4 25Z" fill="url(#wn-pcn-cloud)"/>
  </svg>`,

  cloudy: `<svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <linearGradient id="wn-cl-back" x1="26" y1="20" x2="68" y2="48" gradientUnits="userSpaceOnUse">
        <stop stop-color="#CBD5E1"/>
        <stop offset="1" stop-color="#64748B"/>
      </linearGradient>
      <linearGradient id="wn-cl-front" x1="12" y1="30" x2="64" y2="62" gradientUnits="userSpaceOnUse">
        <stop stop-color="#F8FAFC"/>
        <stop offset="1" stop-color="#CBD5E1"/>
      </linearGradient>
    </defs>
    <path d="M36 46h26a8.5 8.5 0 0 0 1-16.9A11.5 11.5 0 0 0 41 26.8 9.6 9.6 0 0 0 36 46Z" fill="url(#wn-cl-back)" opacity="0.88"/>
    <path d="M21 60h35a11.5 11.5 0 0 0 1.4-22.9A15.5 15.5 0 0 0 27.6 34 13 13 0 0 0 21 60Z" fill="url(#wn-cl-front)"/>
  </svg>`,

  fog: `<svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <linearGradient id="wn-fog-cloud" x1="14" y1="18" x2="66" y2="46" gradientUnits="userSpaceOnUse">
        <stop stop-color="#E2E8F0"/>
        <stop offset="1" stop-color="#94A3B8"/>
      </linearGradient>
    </defs>
    <path d="M22 46h36a10 10 0 0 0 1.2-19.9A13.5 13.5 0 0 0 33.4 23 11.5 11.5 0 0 0 22 46Z" fill="url(#wn-fog-cloud)"/>
    <g stroke="#CBD5E1" stroke-width="4" stroke-linecap="round">
      <line x1="18" y1="55" x2="54" y2="55"/>
      <line x1="28" y1="64" x2="64" y2="64" stroke="#94A3B8"/>
    </g>
  </svg>`,

  rain: `<svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <linearGradient id="wn-rain-cloud" x1="14" y1="16" x2="64" y2="48" gradientUnits="userSpaceOnUse">
        <stop stop-color="#F1F5F9"/>
        <stop offset="1" stop-color="#94A3B8"/>
      </linearGradient>
    </defs>
    <path d="M21 48h36a11 11 0 0 0 1.4-21.9A14.8 14.8 0 0 0 29.8 23a12.5 12.5 0 0 0-8.8 25Z" fill="url(#wn-rain-cloud)"/>
    <g stroke="#38BDF8" stroke-width="3.8" stroke-linecap="round">
      <line x1="27" y1="54" x2="23" y2="65"/>
      <line x1="41" y1="54" x2="37" y2="68"/>
      <line x1="55" y1="54" x2="51" y2="65"/>
    </g>
  </svg>`,

  thunderstorm: `<svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <linearGradient id="wn-ts-cloud" x1="14" y1="16" x2="66" y2="48" gradientUnits="userSpaceOnUse">
        <stop stop-color="#CBD5E1"/>
        <stop offset="1" stop-color="#475569"/>
      </linearGradient>
    </defs>
    <path d="M21 47h37a10.5 10.5 0 0 0 1.2-20.9A14.5 14.5 0 0 0 31.2 23 12 12 0 0 0 21 47Z" fill="url(#wn-ts-cloud)"/>
    <path d="M41 44 31 59h9l-3 13 14-18h-9l4-10Z" fill="#FDE047"/>
    <line x1="24" y1="53" x2="20" y2="62" stroke="#38BDF8" stroke-width="3.2" stroke-linecap="round"/>
    <line x1="57" y1="53" x2="53" y2="62" stroke="#38BDF8" stroke-width="3.2" stroke-linecap="round"/>
  </svg>`,

  snow: `<svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <linearGradient id="wn-sn-cloud" x1="14" y1="16" x2="64" y2="48" gradientUnits="userSpaceOnUse">
        <stop stop-color="#FFFFFF"/>
        <stop offset="1" stop-color="#CBD5E1"/>
      </linearGradient>
    </defs>
    <path d="M21 48h36a11 11 0 0 0 1.4-21.9A14.8 14.8 0 0 0 29.8 23a12.5 12.5 0 0 0-8.8 25Z" fill="url(#wn-sn-cloud)"/>
    <g fill="#E0F2FE">
      <circle cx="27" cy="57" r="3.4"/>
      <circle cx="40" cy="64" r="3.8"/>
      <circle cx="53" cy="57" r="3.4"/>
      <circle cx="33" cy="69" r="2.2"/>
      <circle cx="48" cy="69" r="2.2"/>
    </g>
  </svg>`,
};

/* ==================== WMO Weather Code Mapping ==================== */

function getWeatherMeta(wmoCode, isDay = 1) {
  const daytime = isDay !== 0;

  switch (Number(wmoCode)) {
    case 0:
      return {
        label: daytime ? "Clear Sky" : "Clear Night",
        theme: "clear",
        iconKey: daytime ? "sun" : "moon",
      };
    case 1:
      return {
        label: daytime ? "Mostly Clear" : "Mostly Clear Night",
        theme: "clear",
        iconKey: daytime ? "sun" : "moon",
      };
    case 2:
      return {
        label: "Partly Cloudy",
        theme: "partly-cloudy",
        iconKey: daytime ? "partlyCloudyDay" : "partlyCloudyNight",
      };
    case 3:
      return { label: "Cloudy", theme: "cloudy", iconKey: "cloudy" };
    case 45:
    case 48:
      return { label: "Fog", theme: "fog", iconKey: "fog" };
    case 51:
    case 53:
    case 55:
      return { label: "Light Drizzle", theme: "rain", iconKey: "rain" };
    case 56:
    case 57:
      return { label: "Freezing Drizzle", theme: "snow", iconKey: "snow" };
    case 61:
    case 63:
      return { label: "Rain", theme: "rain", iconKey: "rain" };
    case 65:
      return { label: "Heavy Rain", theme: "rain", iconKey: "rain" };
    case 66:
    case 67:
      return { label: "Freezing Rain", theme: "snow", iconKey: "snow" };
    case 71:
    case 73:
      return { label: "Snow", theme: "snow", iconKey: "snow" };
    case 75:
    case 77:
      return { label: "Heavy Snow", theme: "snow", iconKey: "snow" };
    case 80:
    case 81:
    case 82:
      return { label: "Rain Showers", theme: "rain", iconKey: "rain" };
    case 85:
    case 86:
      return { label: "Snow Showers", theme: "snow", iconKey: "snow" };
    case 95:
      return { label: "Thunderstorm", theme: "thunderstorm", iconKey: "thunderstorm" };
    case 96:
    case 99:
      return {
        label: "Thunderstorm & Hail",
        theme: "thunderstorm",
        iconKey: "thunderstorm",
      };
    default:
      return {
        label: "Variable Conditions",
        theme: "partly-cloudy",
        iconKey: daytime ? "partlyCloudyDay" : "partlyCloudyNight",
      };
  }
}

/* ==================== Safe LocalStorage Helpers ==================== */

function readStorage(key, fallback = null) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw !== null ? raw : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or private browsing errors gracefully.
  }
}

function getRecentCities() {
  const raw = readStorage(STORAGE_KEYS.RECENT_CITIES, "[]");
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((c) => typeof c === "string" && c.trim()) : [];
  } catch {
    return [];
  }
}

function saveCityToStorage(cityName) {
  const trimmed = cityName.trim();
  if (!trimmed) return;

  writeStorage(STORAGE_KEYS.LAST_CITY, trimmed);

  const existing = getRecentCities().filter(
    (item) => item.toLowerCase() !== trimmed.toLowerCase()
  );
  const updated = [trimmed, ...existing].slice(0, MAX_RECENT_CITIES);
  writeStorage(STORAGE_KEYS.RECENT_CITIES, JSON.stringify(updated));
  renderRecentCities();
}

/* ==================== Formatting & Utility Helpers ==================== */

function isFiniteNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

function celsiusToFahrenheit(tempC) {
  return (tempC * 9) / 5 + 32;
}

function formatTemp(tempC, includeUnit = true) {
  if (!isFiniteNumber(tempC)) return "--°";
  const converted = appState.unit === "F" ? celsiusToFahrenheit(tempC) : tempC;
  const rounded = Math.round(converted);
  return includeUnit ? `${rounded}°${appState.unit}` : `${rounded}°`;
}

function formatWind(speedKmh) {
  if (!isFiniteNumber(speedKmh)) return "Unavailable";
  if (appState.unit === "F") {
    return `${Math.round(speedKmh * 0.621371)} mph`;
  }
  return `${Math.round(speedKmh)} km/h`;
}

function formatVisibility(meters) {
  if (!isFiniteNumber(meters)) return null;
  const km = meters / 1000;
  if (appState.unit === "F") {
    return `${(km * 0.621371).toFixed(1)} mi`;
  }
  return `${km >= 10 ? Math.round(km) : km.toFixed(1)} km`;
}

/**
 * Formats an ISO local time string ("YYYY-MM-DDTHH:MM") into "06:25 AM"
 * without shifting across browser timezones.
 */
function formatIsoClockTime(isoString) {
  if (typeof isoString !== "string" || !isoString.includes("T")) return "--:--";
  const timePart = isoString.split("T")[1];
  const [hourStr, minStr] = timePart.split(":");
  const hour24 = Number(hourStr);
  const minute = Number(minStr);
  if (!Number.isFinite(hour24) || !Number.isFinite(minute)) return "--:--";

  const period = hour24 >= 12 ? "PM" : "AM";
  const hour12 = hour24 % 12 || 12;
  return `${hour12}:${String(minute).padStart(2, "0")} ${period}`;
}

function isoTimeToMinutes(isoString) {
  if (typeof isoString !== "string" || !isoString.includes("T")) return null;
  const [hourStr, minStr] = isoString.split("T")[1].split(":");
  const h = Number(hourStr);
  const m = Number(minStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
  return h * 60 + m;
}

/**
 * Formats "YYYY-MM-DD" safely in UTC so local browser timezone never shifts the day.
 */
function formatForecastDateParts(dateStr) {
  const parts = typeof dateStr === "string" ? dateStr.split("-").map(Number) : [];
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return { dayName: "--", shortDate: "--" };
  }
  const [year, month, day] = parts;
  const utcDate = new Date(Date.UTC(year, month - 1, day));

  return {
    dayName: new Intl.DateTimeFormat("en-US", {
      weekday: "short",
      timeZone: "UTC",
    }).format(utcDate),
    shortDate: new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    }).format(utcDate),
  };
}

function getHumidityDescriptor(humidity) {
  if (!isFiniteNumber(humidity)) return "Relative moisture";
  if (humidity < 30) return "Dry air";
  if (humidity <= 60) return "Comfortable level";
  if (humidity <= 80) return "Humid conditions";
  return "Very humid air";
}

function getWindDescriptor(speedKmh) {
  if (!isFiniteNumber(speedKmh)) return "Surface wind at 10m";
  if (speedKmh < 8) return "Calm breeze";
  if (speedKmh < 20) return "Light to gentle breeze";
  if (speedKmh < 38) return "Moderately breezy";
  return "Strong gusty winds";
}

function getPressureDescriptor(hPa) {
  if (!isFiniteNumber(hPa)) return "Atmospheric pressure";
  if (hPa < 1005) return "Low pressure system";
  if (hPa <= 1020) return "Normal pressure";
  return "High pressure system";
}

function getCloudDescriptor(percent) {
  if (!isFiniteNumber(percent)) return "Total sky cloud cover";
  if (percent < 20) return "Mostly clear sky";
  if (percent < 55) return "Scattered clouds";
  if (percent < 85) return "Mostly cloudy sky";
  return "Overcast sky";
}

function getVisibilityDescriptor(meters) {
  if (!isFiniteNumber(meters)) return "Not reported for this location";
  if (meters >= 10000) return "Excellent clarity";
  if (meters >= 5000) return "Good visibility";
  if (meters >= 2000) return "Moderate haze";
  return "Poor visibility";
}

function getUvDescriptor(uv) {
  if (!isFiniteNumber(uv)) return "Not reported for this location";
  if (uv < 3) return "Low risk";
  if (uv < 6) return "Moderate — wear sunglasses";
  if (uv < 8) return "High — use SPF protection";
  if (uv < 11) return "Very high — limit midday sun";
  return "Extreme UV exposure";
}

function debounce(fn, delayMs) {
  let timerId = null;
  return (...args) => {
    window.clearTimeout(timerId);
    timerId = window.setTimeout(() => fn(...args), delayMs);
  };
}

function updateHeaderClock() {
  const now = new Date();
  const formatted = new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(now);
  elements.currentDate.textContent = formatted;
  elements.footerYear.textContent = String(now.getFullYear());
}

/* ==================== UI State Helpers ==================== */

function setLoadingState(loading) {
  appState.isLoading = loading;
  elements.searchBtn.disabled = loading;
  elements.refreshBtn.disabled = loading || !appState.currentWeatherData;
  elements.refreshBtn.classList.toggle("is-spinning", loading);

  if (loading) {
    hideError();
    elements.loadingState.hidden = false;
    elements.emptyState.hidden = true;
    elements.weatherDashboard.hidden = true;
  } else {
    elements.loadingState.hidden = true;
    if (appState.currentWeatherData) {
      elements.weatherDashboard.hidden = false;
      elements.emptyState.hidden = true;
    } else {
      elements.weatherDashboard.hidden = true;
      elements.emptyState.hidden = false;
    }
  }
}

function showError(message) {
  elements.errorMessage.textContent = message;
  elements.errorBanner.hidden = false;
}

function hideError() {
  elements.errorBanner.hidden = true;
  elements.errorMessage.textContent = "";
}

function updateClearButtonVisibility() {
  elements.clearBtn.hidden = elements.cityInput.value.length === 0;
}

function updateUnitToggleUI() {
  const isC = appState.unit === "C";
  elements.unitCBtn.classList.toggle("is-active", isC);
  elements.unitCBtn.setAttribute("aria-pressed", String(isC));
  elements.unitFBtn.classList.toggle("is-active", !isC);
  elements.unitFBtn.setAttribute("aria-pressed", String(!isC));
}

function setTheme(themeKey, isDay) {
  elements.body.dataset.weather = themeKey || "default";
  elements.body.dataset.time = isDay === 0 ? "night" : "day";
}

function renderRecentCities() {
  const cities = getRecentCities();
  elements.recentList.replaceChildren();

  if (cities.length === 0) {
    elements.recentCitiesWrap.hidden = true;
    return;
  }

  cities.forEach((city) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip-btn";
    btn.textContent = city;
    btn.setAttribute("aria-label", `Load weather for ${city}`);
    btn.addEventListener("click", () => {
      elements.cityInput.value = city;
      updateClearButtonVisibility();
      fetchAndDisplayWeather(city, { force: true });
    });
    elements.recentList.appendChild(btn);
  });

  elements.recentCitiesWrap.hidden = false;
}

/* ==================== Fetch Helper with Timeout & Error Classification ==================== */

async function fetchJsonWithTimeout(url, signal) {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(
    () => controller.abort(),
    API_CONFIG.REQUEST_TIMEOUT_MS
  );

  const onParentAbort = () => controller.abort();
  if (signal) {
    signal.addEventListener("abort", onParentAbort, { once: true });
  }

  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      const apiErr = new Error(`HTTP ${response.status}`);
      apiErr.code = "API_ERROR";
      throw apiErr;
    }
    return await response.json();
  } catch (err) {
    if (err.code === "API_ERROR") {
      throw err;
    }
    if (signal && signal.aborted) {
      const abortErr = new Error("Request superseded");
      abortErr.code = "ABORTED";
      throw abortErr;
    }
    if (err.name === "AbortError") {
      const timeoutErr = new Error("Request timed out");
      timeoutErr.code = "NETWORK_ERROR";
      throw timeoutErr;
    }
    // TypeError from fetch usually indicates offline / DNS / CORS network failure
    const netErr = new Error("Network failure");
    netErr.code = "NETWORK_ERROR";
    throw netErr;
  } finally {
    window.clearTimeout(timeoutId);
    if (signal) {
      signal.removeEventListener("abort", onParentAbort);
    }
  }
}

/* ==================== API Integration (Open-Meteo) ==================== */

async function geocodeCity(cityQuery, signal) {
  const encodedCity = encodeURIComponent(cityQuery);
  const url = `${API_CONFIG.GEOCODING_URL}?name=${encodedCity}&count=5&language=en&format=json`;
  const data = await fetchJsonWithTimeout(url, signal);

  if (!data || !Array.isArray(data.results) || data.results.length === 0) {
    const notFoundErr = new Error("City not found");
    notFoundErr.code = "CITY_NOT_FOUND";
    throw notFoundErr;
  }

  const bestMatch = data.results[0];
  if (!isFiniteNumber(bestMatch.latitude) || !isFiniteNumber(bestMatch.longitude)) {
    const missingErr = new Error("Invalid coordinates");
    missingErr.code = "MISSING_DATA";
    throw missingErr;
  }

  return bestMatch;
}

async function fetchForecast(latitude, longitude, signal) {
  const url =
    `${API_CONFIG.FORECAST_URL}` +
    `?latitude=${encodeURIComponent(latitude)}` +
    `&longitude=${encodeURIComponent(longitude)}` +
    `&current=${API_CONFIG.CURRENT_FIELDS}` +
    `&daily=${API_CONFIG.DAILY_FIELDS}` +
    `&timezone=auto` +
    `&forecast_days=${API_CONFIG.FORECAST_DAYS}`;

  const data = await fetchJsonWithTimeout(url, signal);

  if (!data || !data.current || !data.daily || !Array.isArray(data.daily.time)) {
    const missingErr = new Error("Incomplete weather payload");
    missingErr.code = "MISSING_DATA";
    throw missingErr;
  }

  return data;
}

/**
 * Selects up to 5 upcoming forecast days (excluding today when forecast_days=6 returns it).
 */
function extractUpcomingForecastDays(weatherData) {
  const { current, daily } = weatherData;
  const todayIsoDate =
    typeof current.time === "string" ? current.time.slice(0, 10) : "";

  const items = [];
  for (let i = 0; i < daily.time.length; i += 1) {
    const dateStr = daily.time[i];
    if (todayIsoDate && dateStr <= todayIsoDate) {
      continue;
    }
    items.push({
      dateStr,
      weatherCode: daily.weather_code?.[i],
      tempMax: daily.temperature_2m_max?.[i],
      tempMin: daily.temperature_2m_min?.[i],
    });
    if (items.length === 5) break;
  }

  // Fallback if API returned fewer than 5 strictly future days
  if (items.length < 5 && daily.time.length >= 2) {
    const fallbackStart = Math.max(0, daily.time.length - 5);
    return daily.time.slice(fallbackStart, fallbackStart + 5).map((dateStr, idx) => {
      const sourceIndex = fallbackStart + idx;
      return {
        dateStr,
        weatherCode: daily.weather_code?.[sourceIndex],
        tempMax: daily.temperature_2m_max?.[sourceIndex],
        tempMin: daily.temperature_2m_min?.[sourceIndex],
      };
    });
  }

  return items;
}

/* ==================== DOM Rendering Functions ==================== */

function renderWeatherDashboard() {
  const payload = appState.currentWeatherData;
  if (!payload) return;

  const { location, weather, fetchedAt } = payload;
  const { current, daily } = weather;

  const weatherMeta = getWeatherMeta(current.weather_code, current.is_day);
  setTheme(weatherMeta.theme, current.is_day);

  // Location & Metadata (all user/API strings assigned safely via textContent)
  const regionLabel = [location.admin1, location.country]
    .filter((part, idx, arr) => part && arr.indexOf(part) === idx && part !== location.name)
    .join(", ");

  elements.cityName.textContent = location.name || "Unknown City";
  elements.countryName.textContent = regionLabel || location.country || "Global Location";

  const localTimeText = formatIsoClockTime(current.time);
  const updatedText = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(fetchedAt);
  const tzLabel = weather.timezone_abbreviation ? ` (${weather.timezone_abbreviation})` : "";
  elements.locationMeta.textContent = `Local time: ${localTimeText}${tzLabel} · Updated ${updatedText}`;

  // Hero Icon & Primary Temperature
  elements.currentIcon.innerHTML = WEATHER_ICONS[weatherMeta.iconKey] || WEATHER_ICONS.cloudy;
  elements.currentIcon.setAttribute("aria-label", weatherMeta.label);

  elements.currentTemp.textContent = formatTemp(current.temperature_2m, false);
  elements.currentUnit.textContent = appState.unit;
  elements.weatherCondition.textContent = weatherMeta.label;
  elements.feelsLike.textContent = formatTemp(current.apparent_temperature);

  // Today's high / low & sunrise / sunset
  const todayIsoDate =
    typeof current.time === "string" ? current.time.slice(0, 10) : "";
  const todayIndex = Math.max(0, daily.time.indexOf(todayIsoDate));
  const todayMax = daily.temperature_2m_max?.[todayIndex];
  const todayMin = daily.temperature_2m_min?.[todayIndex];
  const sunriseIso = daily.sunrise?.[todayIndex];
  const sunsetIso = daily.sunset?.[todayIndex];
  const todayUv = daily.uv_index_max?.[todayIndex];

  elements.tempMax.textContent = formatTemp(todayMax);
  elements.tempMin.textContent = formatTemp(todayMin);

  const precip = isFiniteNumber(current.precipitation) ? current.precipitation : 0;
  elements.precipitation.textContent = `${precip.toFixed(precip > 0 && precip < 1 ? 1 : 0)} mm`;

  // Sun Schedule & Daylight Progress Bar
  elements.sunriseTime.textContent = formatIsoClockTime(sunriseIso);
  elements.sunsetTime.textContent = formatIsoClockTime(sunsetIso);

  const sunriseMin = isoTimeToMinutes(sunriseIso);
  const sunsetMin = isoTimeToMinutes(sunsetIso);
  const nowMin = isoTimeToMinutes(current.time);

  if (sunriseMin !== null && sunsetMin !== null && sunsetMin > sunriseMin) {
    const durationMin = sunsetMin - sunriseMin;
    const hours = Math.floor(durationMin / 60);
    const mins = durationMin % 60;
    elements.daylightDuration.textContent = `${hours}h ${mins}m daylight`;

    const progress =
      nowMin === null
        ? 50
        : Math.max(0, Math.min(100, ((nowMin - sunriseMin) / durationMin) * 100));
    elements.sunProgressFill.style.width = `${progress.toFixed(1)}%`;
    elements.sunProgressDot.style.left = `${progress.toFixed(1)}%`;
  } else {
    elements.daylightDuration.textContent = "Daylight";
    elements.sunProgressFill.style.width = "50%";
    elements.sunProgressDot.style.left = "50%";
  }

  // Hero Quick Stats
  const humidityText = isFiniteNumber(current.relative_humidity_2m)
    ? `${Math.round(current.relative_humidity_2m)}%`
    : "Unavailable";
  const windText = formatWind(current.wind_speed_10m);
  const pressureText = isFiniteNumber(current.surface_pressure)
    ? `${Math.round(current.surface_pressure)} hPa`
    : "Unavailable";
  const cloudText = isFiniteNumber(current.cloud_cover)
    ? `${Math.round(current.cloud_cover)}%`
    : "Unavailable";

  elements.heroHumidity.textContent = humidityText;
  elements.heroWind.textContent = windText;
  elements.heroPressure.textContent = pressureText;
  elements.heroClouds.textContent = cloudText;

  // Additional Weather Details Cards
  elements.detailHumidity.textContent = humidityText;
  elements.detailHumidityNote.textContent = getHumidityDescriptor(current.relative_humidity_2m);

  elements.detailWind.textContent = windText;
  elements.detailWindNote.textContent = getWindDescriptor(current.wind_speed_10m);

  elements.detailPressure.textContent = pressureText;
  elements.detailPressureNote.textContent = getPressureDescriptor(current.surface_pressure);

  const formattedVisibility = formatVisibility(current.visibility);
  if (formattedVisibility !== null) {
    elements.visibilityCard.hidden = false;
    elements.detailVisibility.textContent = formattedVisibility;
    elements.detailVisibilityNote.textContent = getVisibilityDescriptor(current.visibility);
  } else {
    elements.detailVisibility.textContent = "Unavailable";
    elements.detailVisibilityNote.textContent = "Not reported for this location";
  }

  elements.detailClouds.textContent = cloudText;
  elements.detailCloudsNote.textContent = getCloudDescriptor(current.cloud_cover);

  if (isFiniteNumber(todayUv)) {
    elements.uvCard.hidden = false;
    elements.detailUv.textContent = todayUv.toFixed(1);
    elements.detailUvNote.textContent = getUvDescriptor(todayUv);
  } else {
    elements.detailUv.textContent = "Unavailable";
    elements.detailUvNote.textContent = "Not reported for this location";
  }

  // Render 5-Day Forecast Cards
  renderForecast(extractUpcomingForecastDays(weather));

  elements.refreshBtn.disabled = false;
}

function renderForecast(days) {
  elements.forecastList.replaceChildren();

  if (!Array.isArray(days) || days.length === 0) {
    const emptyMsg = document.createElement("p");
    emptyMsg.className = "section-subtitle";
    emptyMsg.textContent = ERROR_MESSAGES.MISSING_DATA;
    elements.forecastList.appendChild(emptyMsg);
    elements.forecastRangeBadge.textContent = "Unavailable";
    return;
  }

  elements.forecastRangeBadge.textContent = `Next ${days.length} days`;

  // Compute global min/max range for proportional temperature range bars
  const allTemps = [];
  days.forEach((day) => {
    if (isFiniteNumber(day.tempMin)) allTemps.push(day.tempMin);
    if (isFiniteNumber(day.tempMax)) allTemps.push(day.tempMax);
  });
  const globalMin = allTemps.length ? Math.min(...allTemps) : 0;
  const globalMax = allTemps.length ? Math.max(...allTemps) : 1;
  const span = Math.max(1, globalMax - globalMin);

  days.forEach((day) => {
    const meta = getWeatherMeta(day.weatherCode, 1);
    const { dayName, shortDate } = formatForecastDateParts(day.dateStr);

    const card = document.createElement("article");
    card.className = "forecast-card";
    card.setAttribute("role", "listitem");

    const head = document.createElement("div");
    head.className = "forecast-card-head";

    const dayEl = document.createElement("h3");
    dayEl.className = "forecast-day";
    dayEl.textContent = dayName;

    const dateEl = document.createElement("p");
    dateEl.className = "forecast-date";
    dateEl.textContent = shortDate;

    head.append(dayEl, dateEl);

    const iconWrap = document.createElement("div");
    iconWrap.className = "forecast-icon";
    iconWrap.innerHTML = WEATHER_ICONS[meta.iconKey] || WEATHER_ICONS.cloudy;

    const condEl = document.createElement("p");
    condEl.className = "forecast-condition";
    condEl.textContent = meta.label;

    const tempsRow = document.createElement("div");
    tempsRow.className = "forecast-temps";

    const maxEl = document.createElement("span");
    maxEl.className = "forecast-max";
    maxEl.textContent = formatTemp(day.tempMax, false);
    maxEl.title = "Maximum temperature";

    const minEl = document.createElement("span");
    minEl.className = "forecast-min";
    minEl.textContent = formatTemp(day.tempMin, false);
    minEl.title = "Minimum temperature";

    tempsRow.append(maxEl, minEl);

    const bar = document.createElement("div");
    bar.className = "temp-bar";
    bar.setAttribute("aria-hidden", "true");

    const barFill = document.createElement("div");
    barFill.className = "temp-bar-fill";
    const startPct = isFiniteNumber(day.tempMin)
      ? ((day.tempMin - globalMin) / span) * 100
      : 0;
    const endPct = isFiniteNumber(day.tempMax)
      ? ((day.tempMax - globalMin) / span) * 100
      : 100;
    barFill.style.left = `${Math.max(0, startPct).toFixed(1)}%`;
    barFill.style.width = `${Math.max(10, endPct - startPct).toFixed(1)}%`;
    bar.appendChild(barFill);

    card.append(head, iconWrap, condEl, tempsRow, bar);
    elements.forecastList.appendChild(card);
  });
}

/* ==================== Core Search Controller ==================== */

async function fetchAndDisplayWeather(rawCityName, options = {}) {
  const { force = false, saveToHistory = true } = options;
  const query = typeof rawCityName === "string" ? rawCityName.trim() : "";

  if (!query) {
    showError(ERROR_MESSAGES.EMPTY_INPUT);
    elements.cityInput.focus();
    return;
  }

  // Prevent unnecessary duplicate requests while already loading the same city
  if (
    appState.isLoading &&
    appState.lastSearchedCity.toLowerCase() === query.toLowerCase() &&
    !force
  ) {
    return;
  }

  // Abort any previous in-flight request to avoid race conditions
  if (appState.activeRequestController) {
    appState.activeRequestController.abort();
  }
  const requestController = new AbortController();
  appState.activeRequestController = requestController;
  appState.lastSearchedCity = query;

  setLoadingState(true);

  try {
    const location = await geocodeCity(query, requestController.signal);
    const weather = await fetchForecast(
      location.latitude,
      location.longitude,
      requestController.signal
    );

    if (appState.activeRequestController !== requestController) {
      return;
    }

    appState.currentWeatherData = {
      location,
      weather,
      fetchedAt: new Date(),
    };

    if (saveToHistory) {
      saveCityToStorage(location.name || query);
    }

    renderWeatherDashboard();
  } catch (error) {
    if (error.code === "ABORTED") {
      return;
    }

    switch (error.code) {
      case "CITY_NOT_FOUND":
        showError(ERROR_MESSAGES.CITY_NOT_FOUND);
        break;
      case "NETWORK_ERROR":
        showError(ERROR_MESSAGES.NETWORK_ERROR);
        break;
      case "MISSING_DATA":
        showError(ERROR_MESSAGES.MISSING_DATA);
        break;
      default:
        showError(ERROR_MESSAGES.API_ERROR);
        break;
    }
  } finally {
    if (appState.activeRequestController === requestController) {
      appState.activeRequestController = null;
      setLoadingState(false);
    }
  }
}

/* ==================== Event Listeners ==================== */

function attachEventListeners() {
  // Search form submission (click Search button or press Enter)
  elements.searchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    fetchAndDisplayWeather(elements.cityInput.value);
  });

  // Debounced input UI sync (does NOT fire unnecessary API requests on each keystroke)
  const debouncedInputSync = debounce(() => {
    updateClearButtonVisibility();
    if (!elements.errorBanner.hidden && elements.cityInput.value.trim().length > 0) {
      hideError();
    }
  }, 200);

  elements.cityInput.addEventListener("input", () => {
    updateClearButtonVisibility();
    debouncedInputSync();
  });

  // Clear search input button
  elements.clearBtn.addEventListener("click", () => {
    elements.cityInput.value = "";
    updateClearButtonVisibility();
    hideError();
    elements.cityInput.focus();
  });

  // Dismiss error alert banner
  elements.errorDismissBtn.addEventListener("click", hideError);

  // Temperature unit toggle (°C / °F)
  elements.unitCBtn.addEventListener("click", () => {
    if (appState.unit === "C") return;
    appState.unit = "C";
    writeStorage(STORAGE_KEYS.UNIT, "C");
    updateUnitToggleUI();
    renderWeatherDashboard();
  });

  elements.unitFBtn.addEventListener("click", () => {
    if (appState.unit === "F") return;
    appState.unit = "F";
    writeStorage(STORAGE_KEYS.UNIT, "F");
    updateUnitToggleUI();
    renderWeatherDashboard();
  });

  // Refresh weather button
  elements.refreshBtn.addEventListener("click", () => {
    const cityToRefresh =
      appState.currentWeatherData?.location?.name || appState.lastSearchedCity;
    if (cityToRefresh) {
      fetchAndDisplayWeather(cityToRefresh, { force: true, saveToHistory: false });
    }
  });

  // Quick-search suggestion chips on welcome screen
  document.querySelectorAll(".quick-cities .chip-btn").forEach((chip) => {
    chip.addEventListener("click", () => {
      const city = chip.dataset.city;
      if (city) {
        elements.cityInput.value = city;
        updateClearButtonVisibility();
        fetchAndDisplayWeather(city, { force: true });
      }
    });
  });
}

/* ==================== Application Initialization ==================== */

function initApp() {
  updateHeaderClock();
  window.setInterval(updateHeaderClock, 30000);

  // Restore saved temperature unit preference safely
  const savedUnit = readStorage(STORAGE_KEYS.UNIT, "C");
  appState.unit = savedUnit === "F" ? "F" : "C";
  updateUnitToggleUI();

  renderRecentCities();
  attachEventListeners();

  // Restore and auto-load last searched city from LocalStorage
  const savedCity = readStorage(STORAGE_KEYS.LAST_CITY, "");
  if (savedCity && savedCity.trim()) {
    elements.cityInput.value = savedCity.trim();
    updateClearButtonVisibility();
    fetchAndDisplayWeather(savedCity.trim(), { saveToHistory: false });
  }
}

document.addEventListener("DOMContentLoaded", initApp);

