/**
 * Country Explorer - Main Application Script
 * Uses REST Countries API and Open-Meteo API with vanilla JavaScript (async/await).
 */

const REST_COUNTRIES_BASE = "https://restcountries.com/v3.1/name";
const COUNTRY_FIELDS =
  "name,flags,population,capital,capitalInfo,region,subregion,area,currencies,languages,timezones,cca2,latlng";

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
 * Format currencies object into a readable string.
 * @param {Record<string, {name: string, symbol?: string}> | undefined} currencies
 * @returns {string}
 */
function formatCurrencies(currencies) {
  if (!currencies || Object.keys(currencies).length === 0) {
    return "N/A";
  }
  return Object.entries(currencies)
    .map(([code, info]) => (info.symbol ? `${info.name} (${info.symbol})` : `${info.name} (${code})`))
    .join(", ");
}

/**
 * Format languages object into a comma-separated string.
 * @param {Record<string, string> | undefined} languages
 * @returns {string}
 */
function formatLanguages(languages) {
  if (!languages || Object.keys(languages).length === 0) {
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
    const name = country.name?.common || "Unknown Country";
    const flagUrl = country.flags?.svg || country.flags?.png || "";
    const flagAlt = country.flags?.alt || `Flag of ${name}`;
    const capital = Array.isArray(country.capital) && country.capital.length > 0
      ? country.capital[0]
      : "N/A";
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
          <span class="card-code">${escapeHTML(country.cca2 || "--")}</span>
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
    const url = `${REST_COUNTRIES_BASE}/${encodeURIComponent(query)}?fields=${COUNTRY_FIELDS}`;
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
