# Weather Telemetry

**Real-Time Weather Forecast & Climate Telemetry Dashboard**  
*DATHEON Full Stack Web Development Internship — Task 04*

Weather Telemetry is an environmental intelligence dashboard built with React, Vite, Recharts, and Vercel Serverless Functions. Users can search cities worldwide via geocoded coordinates, inspect current atmospheric readings and calculated dew point, analyze 24-hour trajectory curves and 5-day expandable forecasts, monitor 1–5 scale Air Quality telemetry, track solar trajectories across city-local timezones, switch measurement units without extra network calls, and persist pinned stations and search history locally.

---

## 1. Product Features

- **Geocoded Global City Search:** Debounced (300 ms) autocomplete supporting keyboard navigation (`ArrowUp`, `ArrowDown`, `Enter`, `Escape`) and IME-safe submission, distinguishing cities with identical names by state/region, country, and country code.
- **Hero Atmospheric Readout:** Displays selected city, state/country, city-local date/time with UTC offset, live temperature, feels-like temperature, daily high/low bounds, dynamic weather-aware SVG illustration, manual refresh, and pin/unpin controls.
- **6-Card Telemetry Bento Grid:** Humidity, Wind (speed, compass direction, and gusts when available), Atmospheric Pressure, Visibility, Cloud Coverage, and **Dew Point** (explicitly labeled as calculated via the Magnus-Tetens approximation).
- **24-Hour Forecast & Recharts Trend:** Interactive Recharts `AreaChart` inside `ResponsiveContainer` paired with a horizontally scrollable 3-hour interval strip (time, icon, temperature, precipitation probability).
- **Accurate 5-Day Forecast Aggregation:** Groups 3-hour OpenWeatherMap intervals by city-local calendar date, computes daily min/max temperatures, selects daytime representative conditions, preserves precipitation probabilities, and expands any day into full 3-hour details.
- **Independent Air Quality (OpenWeather 1–5 Scale):** Displays AQI (explicitly labeled `OpenWeather AQI (1–5 scale)`), status category (`Good`, `Fair`, `Moderate`, `Poor`, `Very Poor`), and pollutant concentrations (`PM2.5`, `PM10`, `NO₂`, `O₃`). Fails independently with `"Air quality data temporarily unavailable."` without affecting weather or forecasts.
- **SVG Solar Cycle Visualization:** Calculates daylight duration and solar progress from provider `sunrise`, `sunset`, and current timestamps in city-local time, explicitly reporting nighttime below-horizon states.
- **Geolocation, Pinned Cities & Recent Searches:** Uses `navigator.geolocation` with reverse-geocoding fallback (`"Your Location"`), persists up to 5 pinned stations with live temperature summaries, and stores up to 5 recent searches with a clear-history button.
- **Instant Unit & Theme Switching:** Metric (`°C`, `km/h`, `hPa`, `km`) and Imperial (`°F`, `mph`, `inHg`, `mi`) conversions run client-side with zero redundant API requests; supports Dark, Light, and System color schemes plus weather-aware atmospheric backgrounds and `prefers-reduced-motion`.
- **10-Minute TTL Cache & Offline Recovery:** Coordinates-based `localStorage` caching for current weather, forecasts, and air quality, paired with `AbortController` request cancellation, structured error taxonomy (`401`, `404`, `429`, `5xx`, network, timeout, empty geocode), and offline cached-data recovery.

---

## 2. Screenshots

### Desktop — Dark Atmospheric Mode
![Weather Telemetry Desktop Dark Mode](docs/screenshots/desktop-dark.png)

### Desktop — Light Mode
![Weather Telemetry Desktop Light Mode](docs/screenshots/desktop-light.png)

### Mobile Responsive View (`390px`)
![Weather Telemetry Mobile 390px View](docs/screenshots/mobile-390.png)

### Server Key Missing / Configuration Guard (`401`)
![Weather Telemetry API Configuration Error Fallback](docs/screenshots/api-config-fallback.png)

---

## 3. Technology Stack

- **Frontend:** React 19, Vite 8, JavaScript (ES6+), CSS3 (CSS Grid, Flexbox, Cascade Layers, CSS Custom Properties, `light-dark()`)
- **Icons & Visualization:** `lucide-react`, custom inline SVG weather & solar cycle graphics, `recharts` (lazy-loaded chart module)
- **Backend Proxy:** Vercel Serverless Functions (`/api/geocode.js`, `/api/weather.js`, `/api/air-quality.js`) + local Vite dev/preview API middleware
- **Testing & QA:** Vitest, React Testing Library, `@testing-library/user-event`, Playwright (`@playwright/test`), ESLint 10, Lighthouse

---

## 4. Application Architecture

```text
Real-Time Weather Forecast & Climate Telemetry App/
├── api/
│   ├── _lib/openweather.js       # Input validation, upstream fetch, timeout, error mapping, secret redaction
│   ├── geocode.js                # Direct (/geo/1.0/direct) & reverse (/geo/1.0/reverse) proxy
│   ├── weather.js                # Current (/data/2.5/weather) & 5-day (/data/2.5/forecast) proxy
│   └── air-quality.js            # Air Pollution (/data/2.5/air_pollution) proxy
├── docs/screenshots/             # Verified UI captures
├── e2e/weather-telemetry.spec.js # Playwright end-to-end & responsive overflow checks
├── public/
│   ├── assets/favicon.svg
│   └── robots.txt
├── src/
│   ├── components/
│   │   ├── cities/               # PinnedCities, CityCard
│   │   ├── common/               # LoadingSkeleton, ErrorState, EmptyState, UnitSwitcher
│   │   ├── forecast/             # HourlyForecast, HourlyChart, FiveDayForecast, ForecastDetails
│   │   ├── layout/               # DashboardLayout, Header, Sidebar
│   │   ├── search/               # SearchCommandBar, SearchSuggestions, RecentSearches
│   │   └── weather/              # HeroWeather, WeatherIcon, TelemetryCard, metric cards, AirQualityCard, SunCycleCard
│   ├── context/                  # WeatherContext & weatherContextInstance
│   ├── hooks/                    # useWeather, useGeolocation, useLocalStorage, useDebounce
│   ├── services/                 # apiClient, geocodingService, weatherService, airQualityService, cacheService
│   ├── styles/                   # variables.css, global.css, dashboard.css, components.css, responsive.css
│   └── utils/                    # forecastParser, unitConverters, weatherTheme, weatherHelpers, dateHelpers, airQualityHelpers
├── tests/                        # Vitest unit & RTL integration test suites
├── .env.example
├── .gitignore
├── playwright.config.js
├── vercel.json
├── vite.config.js
└── vitest.config.js
```

### Architecture & Data-Flow Diagram

```mermaid
flowchart LR
    U[User / Browser UI] --> S[SearchCommandBar / Geolocation / Pinned City]
    S --> GS[geocodingService.js]
    GS -->|GET /api/geocode| PG[Vercel Proxy: api/geocode.js]
    PG -->|direct / reverse| OWM_GEO[OpenWeatherMap Geo API]
    GS -->|lat, lon| WC[WeatherContext + AbortController]
    WC -->|Promise.allSettled| WS[weatherService.js]
    WC -->|Promise.allSettled| AQS[airQualityService.js]
    WS <-->|10-min TTL| CS[cacheService.js localStorage]
    AQS <-->|10-min TTL| CS
    WS -->|GET /api/weather?resource=current/forecast| PW[Vercel Proxy: api/weather.js]
    AQS -->|GET /api/air-quality| PAQ[Vercel Proxy: api/air-quality.js]
    PW --> OWM_W[OpenWeatherMap Weather & Forecast APIs]
    PAQ --> OWM_AQ[OpenWeatherMap Air Pollution API]
    WC --> FP[forecastParser.js + unitConverters.js + weatherTheme.js]
    FP --> UI[Hero, Telemetry Bento, Hourly Chart, 5-Day Outlook, AQI, Sun Cycle]
```

---

## 5. API Integration & Data Flow

| App Proxy Route | Upstream OpenWeatherMap Endpoint | Purpose |
| --- | --- | --- |
| `GET /api/geocode?q=...&limit=5` | `/geo/1.0/direct` | Resolve city name into candidate coordinates and region metadata |
| `GET /api/geocode?lat=...&lon=...&limit=1` | `/geo/1.0/reverse` | Reverse geocode browser geolocation coordinates |
| `GET /api/weather?resource=current&lat=...&lon=...` | `/data/2.5/weather?units=metric` | Fetch current atmospheric telemetry, sunrise/sunset, and timezone |
| `GET /api/weather?resource=forecast&lat=...&lon=...` | `/data/2.5/forecast?units=metric` | Fetch 40 three-hour intervals for 24h trajectory and 5-day grouping |
| `GET /api/air-quality?lat=...&lon=...` | `/data/2.5/air_pollution` | Fetch 1–5 AQI index and pollutant concentrations |

1. **Coordinate-First Pipeline:** Raw city names are never sent directly to weather endpoints; `SearchCommandBar`, default city bootstrap, and geolocation all resolve `{ lat, lon }` coordinates first.
2. **Concurrent Fetching & Cancellation:** After coordinates resolve, `weatherService.getCityWeatherBundle` executes current weather, forecast, and air quality requests concurrently via `Promise.allSettled()`, wrapped in `AbortController` and `AbortSignal.any` so stale searches abort cleanly without overwriting newer selections.
3. **Client-Side Conversion & Caching:** The proxy fetches metric values once and caches each resource separately by rounded coordinates (`lat.toFixed(2),lon.toFixed(2)`) for 10 minutes. Switching between `°C` and `°F` performs pure client-side conversions.

---

## 6. Environment Variables

Copy `.env.example` to `.env` for local development (never commit `.env`):

```env
# Server-side secret (never expose to client or commit to Git)
OPENWEATHER_API_KEY=

# Public client configuration (safe for frontend)
VITE_DEFAULT_CITY=Hyderabad
```

- `OPENWEATHER_API_KEY`: Server-only OpenWeatherMap API key read inside `api/_lib/openweather.js` (and loaded server-side by the Vite dev/preview proxy plugin). Never prefixed with `VITE_`.
- `VITE_DEFAULT_CITY`: Public default city name resolved at startup (defaults to `Hyderabad`).

---

## 7. Local Development

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env
# Add your OpenWeatherMap API key to OPENWEATHER_API_KEY in .env

# 3. Start Vite dev server (includes /api/* local proxy middleware)
npm run dev
```

---

## 8. Testing & Quality Assurance

```bash
# Lint codebase
npm run lint

# Run Vitest unit and React Testing Library integration tests
npm run test:run

# Build production bundle
npm run build

# Run Playwright end-to-end tests (uses mocked /api/* routes against built preview)
npm run test:e2e
```

### Observed Verification Snapshot

- **ESLint:** Passed with `0` errors and `0` warnings.
- **Vitest (`npm run test:run`):** `5` test files, `17` tests passing (unit conversions, Magnus dew point, timezone-aware 5-day forecast grouping, 10-minute cache TTL/corrupt JSON recovery, weather theme mapping, serverless proxy validation, concurrent fetching, independent AQI failure, error taxonomy, request cancellation, search error feedback, and UI integration).
- **Playwright (`npm run test:e2e`):** `4` E2E specs passing in headless Chrome against `vite preview` with mocked `/api/*` responses, covering default load, autocomplete disambiguation, invalid city error recovery, unit switching without refetching, 5-day expansion, pinned city & search history persistence, geolocation granted/denied flows, independent AQI failure & Retry recovery, dark/light themes, and zero horizontal overflow across `360px`, `390px`, `430px`, `768px`, `1024px`, and `1440px`.
- **Chrome DevTools Live Browser QA:** Verified directly in Chrome on the unconfigured `vite preview` server (`http://127.0.0.1:4173/`): Dark/Light/System theme switching (`<meta name="color-scheme">` and computed styles), `°C`/`°F` unit toggle, search dropdown `401` error reporting and `Escape`/clear controls, `0` broken images, `11` valid non-zero SVGs, compact `20px` mobile card gap, and zero horizontal overflow (`390 <= 390`).
- **Lighthouse (against unconfigured `vite preview` at `http://127.0.0.1:4173/`):**
  - Performance: **96** (`CLS: 0.084`, `LCP: 2.4 s`)
  - Accessibility: **100**
  - Best Practices: **96** (`errors-in-console` reflects the expected `401` status when `OPENWEATHER_API_KEY` is intentionally unset)
  - SEO: **100**

---

## 9. Vercel Deployment

1. Push this project directory to GitHub (ensure `.env` is excluded via `.gitignore`).
2. Import the repository into **Vercel** and set the **Root Directory** to `Real-Time Weather Forecast & Climate Telemetry App` (if deploying from the monorepo root).
3. Under **Project Settings → Environment Variables**, configure:
   - `OPENWEATHER_API_KEY` = your active OpenWeatherMap API key (Serverless Functions)
   - `VITE_DEFAULT_CITY` = `Hyderabad` (optional override)
4. Deploy. `vercel.json` builds with `npm run build`, outputs `dist/`, preserves `/api/*` serverless routes, applies security headers (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`), and routes SPA navigation to `index.html`.

---

## 10. API Security Considerations

- `OPENWEATHER_API_KEY` is read exclusively server-side (`process.env.OPENWEATHER_API_KEY`) inside `api/_lib/openweather.js`.
- All proxy endpoints restrict HTTP methods to `GET`, validate finite coordinate bounds (`lat ∈ [-90, 90]`, `lon ∈ [-180, 180]`) and query lengths (`2–100` chars), enforce an `8000 ms` upstream timeout via `AbortSignal.timeout()`, and redact any secret tokens before surfacing errors.
- Error responses return `Cache-Control: no-store`. Public non-personalized weather queries apply bounded CDN edge caching (`s-maxage=300, stale-while-revalidate=600`).

---

## 11. Known Limitations

- **Live Provider Credentials:** An `OPENWEATHER_API_KEY` was not present in the development environment during build/QA, so live upstream OpenWeatherMap responses were not directly exercised against production credentials; automated integration and E2E suites use deterministic mocked API payloads, while the unconfigured `/api/*` proxy was verified directly to return `401` without leaking secrets.
- **OpenWeatherMap Free-Tier Forecast Horizon:** `/data/2.5/forecast` supplies 40 three-hour steps (120 hours total). Around midnight–02:59 city-local time, the 5 calendar days returned span today plus 4 future days rather than 5 strictly future calendar days.
- **Calculated Dew Point:** OpenWeatherMap `/data/2.5/weather` does not provide dew point directly; it is computed via the Magnus-Tetens approximation and clearly tagged `Calculated` in the UI.
- **Air Pollution Access:** Availability of `/data/2.5/air_pollution` depends on OpenWeatherMap key activation; the dashboard degrades gracefully if unavailable.

---

## 12. Future Improvements

- Severe weather alerts banner via One Call API 3.0 where subscription permits.
- Interactive precipitation / wind radar tile layer toggle.
- Multi-city side-by-side comparison mode for pinned stations.
- PWA service worker asset precaching for offline shell startup.
