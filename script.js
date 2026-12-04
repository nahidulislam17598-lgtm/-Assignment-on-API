/**
 * Country Explorer - Main Application Script
 * Uses REST Countries API and Open-Meteo API with vanilla JavaScript (async/await).
 */

const COUNTRIES_API_BASE = "https://countries.dev/name";

// DOM Elements
const searchForm = document.getElementById("searchForm");
const searchInput = document.getElementById("searchInput");
const quickChips = document.querySelectorAll(".chip");

const resultsHeader = document.getElementById("resultsHeader");
const resultsTitle = document.getElementById("resultsTitle");
const resultsCount = document.getElementById("resultsCount");
const emptyState = document.getElementById("emptyState");
const errorState = document.getElementById("errorState");
const errorIcon = document.getElementById("errorIcon");
const errorTitle = document.getElementById("errorTitle");
const errorMessage = document.getElementById("errorMessage");
const skeletonGrid = document.getElementById("skeletonGrid");
const cardsGrid = document.getElementById("cardsGrid");

const hamburgerBtn = document.getElementById("hamburgerBtn");
const navLinks = document.getElementById("navLinks");
const themeToggle = document.getElementById("themeToggle");
const themeIcon = document.getElementById("themeIcon");

const THEME_STORAGE_KEY = "country-explorer-theme";

/**
 * Apply light or dark theme and update toggle button UI.
 * @param {"light" | "dark"} theme
 */
function applyTheme(theme) {
  const isDark = theme === "dark";
  document.documentElement.setAttribute("data-theme", theme);
  themeIcon.textContent = isDark ? "☀️" : "🌙";
  themeToggle.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
  themeToggle.setAttribute("title", isDark ? "Switch to light mode" : "Switch to dark mode");
}

// Initialize theme from localStorage or OS preference
const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
applyTheme(savedTheme || (prefersDark ? "dark" : "light"));

themeToggle.addEventListener("click", () => {
  const current = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
  const next = current === "dark" ? "light" : "dark";
  applyTheme(next);
  localStorage.setItem(THEME_STORAGE_KEY, next);
});

// Weather Modal DOM Elements
const OPEN_METEO_BASE = "https://api.open-meteo.com/v1/forecast";
const weatherModal = document.getElementById("weatherModal");
const modalCloseBtn = document.getElementById("modalCloseBtn");
const modalFlag = document.getElementById("modalFlag");
const modalTitle = document.getElementById("modalTitle");
const modalSubtitle = document.getElementById("modalSubtitle");
const modalLoading = document.getElementById("modalLoading");
const modalError = document.getElementById("modalError");
const modalErrorMsg = document.getElementById("modalErrorMsg");
const modalWeather = document.getElementById("modalWeather");

const weatherEmoji = document.getElementById("weatherEmoji");
const weatherTemp = document.getElementById("weatherTemp");
const weatherDesc = document.getElementById("weatherDesc");
const weatherFeels = document.getElementById("weatherFeels");
const weatherHumidity = document.getElementById("weatherHumidity");
const weatherWind = document.getElementById("weatherWind");
const weatherPressure = document.getElementById("weatherPressure");
const weatherPrecip = document.getElementById("weatherPrecip");
const weatherMinMax = document.getElementById("weatherMinMax");
const weatherSun = document.getElementById("weatherSun");

/**
 * Toggle mobile navigation menu.
 */
hamburgerBtn.addEventListener("click", () => {
  const isOpen = navLinks.classList.toggle("open");
  hamburgerBtn.setAttribute("aria-expanded", String(isOpen));
});

// Close mobile menu when a link is clicked
navLinks.querySelectorAll(".nav-link").forEach((link) => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("open");
    hamburgerBtn.setAttribute("aria-expanded", "false");
  });
});

/**
 * Show a specific UI state while hiding others.
 * @param {"empty" | "loading" | "error" | "results"} state
 */
function setUIState(state) {
  emptyState.classList.toggle("hidden", state !== "empty");
  skeletonGrid.classList.toggle("hidden", state !== "loading");
  errorState.classList.toggle("hidden", state !== "error");
  cardsGrid.classList.toggle("hidden", state !== "results");
  resultsHeader.classList.toggle("hidden", state !== "results");
}

/**
 * Display a friendly error message in the error state box.
 * @param {string} title
 * @param {string} message
 * @param {string} icon
 */
function showError(title, message, icon = "⚠️") {
  errorIcon.textContent = icon;
  errorTitle.textContent = title;
  errorMessage.textContent = message;
  setUIState("error");
}

/**
 * Format currencies (supports both array from countries.dev and object from v3.1).
 * @param {Array<{code?: string, name: string, symbol?: string}> | Record<string, {name: string, symbol?: string}> | undefined} currencies
 * @returns {string}
 */
function formatCurrencies(currencies) {
  if (!currencies) {
    return "N/A";
  }
  if (Array.isArray(currencies)) {
    if (currencies.length === 0) return "N/A";
    return currencies
      .map((info) => (info.symbol ? `${info.name} (${info.symbol})` : `${info.name} (${info.code || ""})`))
      .join(", ");
  }
  if (Object.keys(currencies).length === 0) {
    return "N/A";
  }
  return Object.entries(currencies)
    .map(([code, info]) => (info.symbol ? `${info.name} (${info.symbol})` : `${info.name} (${code})`))
    .join(", ");
}

/**
 * Format languages (supports both array from countries.dev and object from v3.1).
 * @param {Array<{name: string}> | Record<string, string> | undefined} languages
 * @returns {string}
 */
function formatLanguages(languages) {
  if (!languages) {
    return "N/A";
  }
  if (Array.isArray(languages)) {
    return languages.length > 0 ? languages.map((l) => l.name).filter(Boolean).join(", ") : "N/A";
  }
  if (Object.keys(languages).length === 0) {
    return "N/A";
  }
  return Object.values(languages).join(", ");
}

/**
 * Format timezones array concisely.
 * @param {string[] | undefined} timezones
 * @returns {string}
 */
function formatTimezones(timezones) {
  if (!timezones || timezones.length === 0) {
    return "N/A";
  }
  if (timezones.length <= 2) {
    return timezones.join(", ");
  }
  return `${timezones[0]} (+${timezones.length - 1} more)`;
}

/**
 * Escape HTML special characters to prevent XSS when inserting API strings.
 * @param {string} value
 * @returns {string}
 */
function escapeHTML(value) {
  const div = document.createElement("div");
  div.textContent = String(value ?? "");
  return div.innerHTML;
}

/**
 * Render an array of country objects into the responsive grid.
 * @param {Array<object>} countries
 * @param {string} query
 */
function renderCountries(countries, query) {
  cardsGrid.innerHTML = "";
  resultsTitle.textContent = `Results for "${query}"`;
  resultsCount.textContent = `${countries.length} ${countries.length === 1 ? "country" : "countries"}`;

  countries.forEach((country) => {
    const name = typeof country.name === "string"
      ? country.name
      : country.name?.common || "Unknown Country";
    const flagUrl = country.flags?.svg || country.flags?.png || "";
    const flagAlt = country.flags?.alt || `Flag of ${name}`;
    const capital = Array.isArray(country.capital)
      ? country.capital[0] || "N/A"
      : country.capital || "N/A";
    const code = country.cca2 || country.alpha2Code || "--";
    const regionText = country.subregion
      ? `${country.region || "N/A"} / ${country.subregion}`
      : country.region || "N/A";
    const population = typeof country.population === "number"
      ? country.population.toLocaleString("en-US")
      : "N/A";
    const area = typeof country.area === "number"
      ? `${country.area.toLocaleString("en-US")} km²`
      : "N/A";
    const currencies = formatCurrencies(country.currencies);
    const languages = formatLanguages(country.languages);
    const timezones = formatTimezones(country.timezones);

    const card = document.createElement("article");
    card.className = "country-card";

    card.innerHTML = `
      <div class="card-flag-wrap">
        <img class="card-flag" src="${escapeHTML(flagUrl)}" alt="${escapeHTML(flagAlt)}" loading="lazy" />
      </div>
      <div class="card-body">
        <div class="card-title-row">
          <h3 class="card-country-name">${escapeHTML(name)}</h3>
          <span class="card-code">${escapeHTML(code)}</span>
        </div>
        <ul class="card-details">
          <li class="card-detail-item">
            <span class="detail-label">Capital</span>
            <span class="detail-value">${escapeHTML(capital)}</span>
          </li>
          <li class="card-detail-item">
            <span class="detail-label">Region</span>
            <span class="detail-value">${escapeHTML(regionText)}</span>
          </li>
          <li class="card-detail-item">
            <span class="detail-label">Population</span>
            <span class="detail-value">${escapeHTML(population)}</span>
          </li>
          <li class="card-detail-item">
            <span class="detail-label">Area</span>
            <span class="detail-value">${escapeHTML(area)}</span>
          </li>
          <li class="card-detail-item">
            <span class="detail-label">Currencies</span>
            <span class="detail-value">${escapeHTML(currencies)}</span>
          </li>
          <li class="card-detail-item">
            <span class="detail-label">Languages</span>
            <span class="detail-value">${escapeHTML(languages)}</span>
          </li>
          <li class="card-detail-item">
            <span class="detail-label">Timezones</span>
            <span class="detail-value">${escapeHTML(timezones)}</span>
          </li>
        </ul>
        <button type="button" class="btn btn-primary card-btn">
          More Details
        </button>
      </div>
    `;

    const detailsBtn = card.querySelector(".card-btn");
    detailsBtn.addEventListener("click", () => {
      if (typeof openWeatherModal === "function") {
        openWeatherModal(country);
      }
    });

    cardsGrid.appendChild(card);
  });

  setUIState("results");
}

/**
 * Fetch countries by name from REST Countries API.
 * @param {string} rawQuery
 */
async function searchCountries(rawQuery) {
  const query = rawQuery.trim();
  if (!query) {
    setUIState("empty");
    return;
  }

  setUIState("loading");

  try {
    const url = `${COUNTRIES_API_BASE}/${encodeURIComponent(query)}`;
    const response = await fetch(url);

    if (response.status === 404) {
      showError(
        "Country Not Found",
        `No countries matched "${query}". Please check the spelling and try another search.`,
        "🔎"
      );
      return;
    }

    if (!response.ok) {
      throw new Error(`HTTP error ${response.status}`);
    }

    const data = await response.json();
    if (!Array.isArray(data) || data.length === 0) {
      showError(
        "No Results",
        `No countries matched "${query}". Please try a different name.`,
        "🔎"
      );
      return;
    }

    renderCountries(data, query);
  } catch (error) {
    console.error("Country search failed:", error);
    showError(
      "Network Error",
      "Unable to reach the REST Countries service. Please check your internet connection and try again.",
      "📡"
    );
  }
}

// Form submission (handles Search button and Enter key)
searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  searchCountries(searchInput.value);
});

// Quick-search chips
quickChips.forEach((chip) => {
  chip.addEventListener("click", () => {
    const country = chip.dataset.country || "";
    searchInput.value = country;
    searchCountries(country);
  });
});

// Initialize empty state on page load
setUIState("empty");

/* ==========================================================================
   Weather Details Modal & Open-Meteo Integration
   ========================================================================== */

/**
 * Map WMO weather code to a human-readable description and emoji.
 * @param {number} code
 * @returns {{ text: string, emoji: string }}
 */
function mapWmoWeatherCode(code) {
  const wmoMap = {
    0: { text: "Clear sky", emoji: "☀️" },
    1: { text: "Mainly clear", emoji: "🌤️" },
    2: { text: "Partly cloudy", emoji: "⛅" },
    3: { text: "Overcast", emoji: "☁️" },
    45: { text: "Fog", emoji: "🌫️" },
    48: { text: "Depositing rime fog", emoji: "🌫️" },
    51: { text: "Light drizzle", emoji: "🌦️" },
    53: { text: "Moderate drizzle", emoji: "🌦️" },
    55: { text: "Dense drizzle", emoji: "🌧️" },
    56: { text: "Light freezing drizzle", emoji: "🌧️" },
    57: { text: "Dense freezing drizzle", emoji: "🌧️" },
    61: { text: "Slight rain", emoji: "🌦️" },
    63: { text: "Moderate rain", emoji: "🌧️" },
    65: { text: "Heavy rain", emoji: "🌧️" },
    66: { text: "Light freezing rain", emoji: "🌨️" },
    67: { text: "Heavy freezing rain", emoji: "🌨️" },
    71: { text: "Slight snowfall", emoji: "❄️" },
    73: { text: "Moderate snowfall", emoji: "❄️" },
    75: { text: "Heavy snowfall", emoji: "❄️" },
    77: { text: "Snow grains", emoji: "❄️" },
    80: { text: "Slight rain showers", emoji: "🌦️" },
    81: { text: "Moderate rain showers", emoji: "🌧️" },
    82: { text: "Violent rain showers", emoji: "⛈️" },
    85: { text: "Slight snow showers", emoji: "🌨️" },
    86: { text: "Heavy snow showers", emoji: "🌨️" },
    95: { text: "Thunderstorm", emoji: "⛈️" },
    96: { text: "Thunderstorm with slight hail", emoji: "⛈️" },
    99: { text: "Thunderstorm with heavy hail", emoji: "⛈️" },
  };
  return wmoMap[code] || { text: "Unknown weather", emoji: "🌡️" };
}

/**
 * Convert wind direction in degrees to a 16-point compass label.
 * @param {number} degrees
 * @returns {string}
 */
function formatWindDirection(degrees) {
  if (typeof degrees !== "number" || Number.isNaN(degrees)) {
    return "--";
  }
  const directions = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
  const index = Math.round(((degrees % 360) / 22.5)) % 16;
  return `${directions[index]} (${Math.round(degrees)}°)`;
}

/**
 * Format an ISO datetime string (e.g., sunrise/sunset) into HH:MM.
 * @param {string | undefined} isoString
 * @returns {string}
 */
function formatSunTime(isoString) {
  if (!isoString || !isoString.includes("T")) {
    return "--:--";
  }
  return isoString.split("T")[1].slice(0, 5);
}

/**
 * Switch modal internal state between loading, error, and content.
 * @param {"loading" | "error" | "weather"} state
 */
function setModalState(state) {
  modalLoading.classList.toggle("hidden", state !== "loading");
  modalError.classList.toggle("hidden", state !== "error");
  modalWeather.classList.toggle("hidden", state !== "weather");
}

/**
 * Close the weather modal and restore page scroll.
 */
function closeWeatherModal() {
  weatherModal.classList.add("hidden");
  document.body.style.overflow = "";
}

/**
 * Open the weather modal for a country and fetch live Open-Meteo data.
 * Uses capitalInfo.latlng first, falling back to country.latlng.
 * @param {object} country
 */
async function openWeatherModal(country) {
  const countryName = typeof country.name === "string"
    ? country.name
    : country.name?.common || "Unknown Country";
  const capital = Array.isArray(country.capital)
    ? country.capital[0] || null
    : country.capital || null;

  modalTitle.textContent = capital ? `${capital}, ${countryName}` : countryName;
  modalSubtitle.textContent = capital ? "Capital City Weather" : "Country Weather";

  const flagUrl = country.flags?.svg || country.flags?.png || "";
  if (flagUrl) {
    modalFlag.src = flagUrl;
    modalFlag.alt = `Flag of ${countryName}`;
    modalFlag.classList.remove("hidden");
  } else {
    modalFlag.classList.add("hidden");
  }

  weatherModal.classList.remove("hidden");
  document.body.style.overflow = "hidden";
  setModalState("loading");

  // Resolve coordinates: prefer capitalInfo.latlng, fallback to country.latlng
  const hasCapitalCoords =
    Array.isArray(country.capitalInfo?.latlng) && country.capitalInfo.latlng.length === 2;
  const hasCountryCoords =
    Array.isArray(country.latlng) && country.latlng.length === 2;

  const coords = hasCapitalCoords
    ? country.capitalInfo.latlng
    : hasCountryCoords
      ? country.latlng
      : null;

  if (!coords) {
    modalErrorMsg.textContent = `Coordinates are unavailable for ${countryName}.`;
    setModalState("error");
    return;
  }

  const [lat, lng] = coords;

  try {
    const params = new URLSearchParams({
      latitude: lat,
      longitude: lng,
      current:
        "temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m,pressure_msl",
      daily: "temperature_2m_max,temperature_2m_min,sunrise,sunset",
      timezone: "auto",
    });

    const response = await fetch(`${OPEN_METEO_BASE}?${params.toString()}`);
    if (!response.ok) {
      throw new Error(`Weather API error: ${response.status}`);
    }

    const weather = await response.json();
    if (!weather.current || !weather.daily) {
      throw new Error("Incomplete weather data returned.");
    }

    const current = weather.current;
    const daily = weather.daily;
    const { text, emoji } = mapWmoWeatherCode(current.weather_code);

    weatherEmoji.textContent = emoji;
    weatherTemp.textContent = `${Math.round(current.temperature_2m)}°C`;
    weatherDesc.textContent = text;
    weatherFeels.textContent = `Feels like ${Math.round(current.apparent_temperature)}°C`;

    weatherHumidity.textContent = `${current.relative_humidity_2m}%`;
    weatherWind.textContent = `${current.wind_speed_10m} km/h • ${formatWindDirection(current.wind_direction_10m)}`;
    weatherPressure.textContent = `${current.pressure_msl} hPa`;
    weatherPrecip.textContent = `${current.precipitation} mm`;

    const minTemp = Array.isArray(daily.temperature_2m_min) ? Math.round(daily.temperature_2m_min[0]) : "--";
    const maxTemp = Array.isArray(daily.temperature_2m_max) ? Math.round(daily.temperature_2m_max[0]) : "--";
    weatherMinMax.textContent = `${minTemp}°C / ${maxTemp}°C`;

    const sunrise = formatSunTime(daily.sunrise?.[0]);
    const sunset = formatSunTime(daily.sunset?.[0]);
    weatherSun.textContent = `${sunrise} / ${sunset}`;

    setModalState("weather");
  } catch (error) {
    console.error("Weather fetch failed:", error);
    modalErrorMsg.textContent =
      "Weather data is currently unavailable for this location. Please try again later.";
    setModalState("error");
  }
}

// Close modal on close button click
modalCloseBtn.addEventListener("click", closeWeatherModal);

// Close modal on outside (overlay) click
weatherModal.addEventListener("click", (event) => {
  if (event.target === weatherModal) {
    closeWeatherModal();
  }
});

// Close modal on Escape key press
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !weatherModal.classList.contains("hidden")) {
    closeWeatherModal();
  }
});
