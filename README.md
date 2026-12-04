# Country Explorer

A modern, responsive web application built with **HTML**, **CSS**, and **vanilla JavaScript** for the **MIS455** API integration assignment. It lets users search any country in the world, explore key demographic and geographic facts, and view live weather conditions in its capital city—without any frameworks, build tools, or API keys.

Live demo: [Add your live demo URL here]

## Features

- **Sticky Navigation Bar**: Includes the Country Explorer brand, smooth section links (`Home`, `Search`, `About`), a responsive mobile hamburger menu, and a persistent dark-mode toggle.
- **Instant Country Search**: Search by country name via the Search button or `Enter` key, or click quick-search chips (`Bangladesh`, `Japan`, `Brazil`, `Canada`).
- **Responsive Card Grid**: Displays results in a 1-column (mobile), 2-column (tablet), or 3–4 column (desktop) CSS Grid with flag images, capital, region/subregion, formatted population, area, currencies, languages, and timezones.
- **Live Capital Weather Modal**: Clicking **More Details** fetches real-time weather from Open-Meteo using `capitalInfo.latlng` (falling back to the country's `latlng`), displaying current temperature, feels-like temperature, humidity, wind speed & compass direction, pressure, precipitation, WMO weather description with emoji, today's min/max temperatures, and sunrise/sunset times.
- **Accessible & Resilient UX**: Includes loading skeletons, a modal loading spinner, friendly error states (404 country not found, network errors, unavailable weather), and modal dismissal via close button, `Esc` key, or outside click.

## APIs Used

1. **REST Countries API** (no key required)
   - `https://restcountries.com/v3.1/name/{query}?fields=name,flags,population,capital,capitalInfo,region,subregion,area,currencies,languages,timezones,cca2,latlng`
2. **Open-Meteo Weather Forecast API** (no key required)
   - `https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lng}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m,pressure_msl&daily=temperature_2m_max,temperature_2m_min,sunrise,sunset&timezone=auto`

## How to Run Locally

1. Clone or download this repository:
   ```bash
   git clone https://github.com/nahidulislam17598-lgtm/-Assignment-on-API.git
   ```
2. Open the project folder and double-click `index.html` (or open it in any modern web browser).

No `npm install` or build step is required.

## Author

- **Md. Nahidul Islam** — Course: **MIS455**
- GitHub: [nahidulislam17598-lgtm/-Assignment-on-API](https://github.com/nahidulislam17598-lgtm/-Assignment-on-API)
