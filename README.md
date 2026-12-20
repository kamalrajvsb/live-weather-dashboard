# 🌦️ WeatherNow — Live Weather Dashboard

A modern, responsive, glassmorphism-styled **Live Weather Dashboard** built with pure **HTML5**, **CSS3**, and **Vanilla JavaScript (ES6+)**. Search for any city around the world to view real-time weather conditions, atmospheric metrics, sunrise/sunset schedule, and a 5-day weather forecast powered by the free **Open-Meteo API** — with no API key or frontend framework required.

> Ideal for college projects, internship submissions, and frontend developer portfolios.

---

## ✨ Features

- **Global City Search**: Search any city worldwide with Enter-key support, clear button, input validation, and `encodeURIComponent()` query handling.
- **Real-Time Current Weather**:
  - City, region, and country name
  - Local time & timezone abbreviation
  - Current temperature (prominent hero display)
  - Custom layered inline SVG weather icon matched to Open-Meteo WMO codes
  - Feels-like temperature, daily High/Low, and precipitation
  - Sunrise, sunset, daylight duration, and live sun progress bar
- **5-Day Weather Forecast**: Shows the **next 5 upcoming days** (using `forecast_days=6`) with day name, date, weather icon, condition label, high/low temperatures, and proportional gradient range bars.
- **Detailed Weather Metrics Grid**:
  - Humidity (`%`) with comfort indicator
  - Wind Speed (`km/h` / `mph`) with breeze scale
  - Atmospheric Pressure (`hPa`)
  - Visibility (`km` / `mi`, gracefully handled if unavailable)
  - Cloud Coverage (`%`)
  - UV Index (daily max with risk guidance)
- **Unit Conversion Toggle**: Switch smoothly between Celsius (`°C`, `km/h`, `km`) and Fahrenheit (`°F`, `mph`, `mi`).
- **Dynamic Weather-Based Themes**: Background gradients and ambient lighting adapt smoothly to the current weather condition and day/night state.
- **LocalStorage Persistence**: Automatically saves and restores the last searched city, recent cities history (up to 5), and preferred temperature unit.
- **Refresh Button & Live Clock**: Manually refresh live weather data anytime and view the current date and time in the header.
- **Polished UI States**: Dedicated welcome/empty state (with quick-pick cities), loading spinner state, and friendly error banners.
- **Accessible & Responsive**: Semantic HTML5, ARIA labels/live regions, keyboard navigation, `prefers-reduced-motion` support, and responsive layouts across desktop, laptop, tablet, and mobile.

---

## 🛠️ Technologies Used

| Category | Technology |
| --- | --- |
| **Markup** | HTML5 (Semantic elements & ARIA) |
| **Styling** | CSS3 (Custom properties, Flexbox, Grid, Glassmorphism, Media Queries) |
| **Logic** | Vanilla JavaScript (ES6+, Fetch API, Async/Await, AbortController) |
| **Storage** | Browser `localStorage` |
| **Icons** | Custom inline SVG icons (zero external icon CDN dependency) |
| **APIs** | Open-Meteo Geocoding API & Weather Forecast API |
| **Tools** | Visual Studio Code, Git & GitHub |

---

## 🌐 API Information

This project uses two free, public, no-key-required APIs from **[Open-Meteo](https://open-meteo.com/)**:

1. **Geocoding API** (converts a city name into latitude & longitude):
   ```text
   https://geocoding-api.open-meteo.com/v1/search?name={CITY}&count=5&language=en&format=json
   ```

2. **Weather Forecast API** (fetches live current conditions & 6-day daily forecast):
   ```text
   https://api.open-meteo.com/v1/forecast?latitude={LAT}&longitude={LON}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,surface_pressure,wind_speed_10m,visibility&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max&timezone=auto&forecast_days=6
   ```

All API endpoints and requested fields are centralized in `API_CONFIG` at the top of `script.js`.

---

## 📁 Project Folder Structure

```text
weather-dashboard/
│
├── index.html   # Semantic HTML5 layout, header, search, weather & forecast sections
├── style.css    # Glassmorphism theme, dynamic weather backgrounds & responsive grid
├── script.js    # Fetch API integration, WMO icon mapping, state & LocalStorage logic
└── README.md    # Project documentation and setup guide
```

---

## 🚀 How to Run the Project Locally

1. **Clone or download the repository**:
   ```bash
   git clone https://github.com/<your-username>/weather-dashboard.git
   cd weather-dashboard
   ```

2. **Open in Visual Studio Code**:
   ```bash
   code .
   ```

3. **Run the app**:
   - **Recommended**: Install the **Live Server** extension in VS Code, right-click `index.html`, and select **Open with Live Server**.
   - **Alternative**: Simply double-click `index.html` to open it directly in any modern browser.

4. **Try it out**:
   - Search for `Chennai`, `London`, `Tokyo`, or any city in the world.
   - Toggle between `°C` and `°F`.
   - Reload the page to confirm your last searched city is restored automatically from LocalStorage.

---

## 🔄 How the API Integration Works

1. **User submits a city name** (clicks **Search**, presses **Enter**, or clicks a recent/quick city chip).
2. **Input validation & URL encoding**: Trims whitespace, rejects empty input, cancels any stale in-flight request via `AbortController`, and encodes the city name with `encodeURIComponent()`.
3. **Step 1 — Geocoding (`geocodeCity`)**: Calls the Open-Meteo Geocoding API, validates `response.ok`, parses JSON, and extracts the top result's `latitude`, `longitude`, `name`, `admin1`, and `country`.
4. **Step 2 — Forecast (`fetchForecast`)**: Calls the Open-Meteo Weather Forecast API using those coordinates with `timezone=auto` and `forecast_days=6`.
5. **Step 3 — Processing & Rendering**:
   - Maps WMO weather codes to friendly descriptions, weather themes, and custom SVG icons.
   - Selects the **5 upcoming forecast days** excluding today.
   - Updates the DOM safely using `textContent` (preventing XSS from external text).
   - Persists the city and recent history in `localStorage`.

> Note: API calls only run when a user submits a search, selects a chip, or clicks **Refresh** — never on every keystroke.

---

## 🛡️ Error Handling

Raw JavaScript errors are never shown to users. All async operations are wrapped in `try / catch / finally` blocks with `response.ok` checks and request timeouts:

| Scenario | User-Friendly Message |
| --- | --- |
| Empty search input | `Please enter a city name.` |
| Unknown / misspelled city | `City not found. Please check the spelling and try again.` |
| Offline / timeout / network issue | `Unable to connect. Please check your internet connection.` |
| Non-OK HTTP API response | `Unable to retrieve weather data right now. Please try again shortly.` |
| Missing/incomplete weather data | `Weather information is currently unavailable.` |

---

## 📸 Screenshots

Add screenshots of your running dashboard inside a `screenshots/` folder and link them below:

| Desktop View | Mobile View |
| --- | --- |
| `![Desktop Screenshot](screenshots/desktop-view.png)` | `![Mobile Screenshot](screenshots/mobile-view.png)` |

---

## 🔗 GitHub Repository Information

- **Repository**: `https://github.com/<your-username>/weather-dashboard`
- **Author**: `<Your Name>`
- **Branch**: `main`

---

## 🌍 Live Demo

- **Live Demo Link**: `https://<your-username>.github.io/weather-dashboard/` *(replace after deploying to GitHub Pages or Vercel)*

---

## 📄 License

This project is open-source and available for educational and portfolio use. Weather data is provided free of charge by [Open-Meteo](https://open-meteo.com/).

