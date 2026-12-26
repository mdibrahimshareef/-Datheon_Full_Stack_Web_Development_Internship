import { Crosshair, Loader2, Monitor, Moon, Sun } from 'lucide-react';
import { useWeather } from '../../hooks/useWeather.js';
import { UnitSwitcher } from '../common/UnitSwitcher.jsx';
import { SearchCommandBar } from '../search/SearchCommandBar.jsx';

function TelemetryStatusPill({ isOffline, isFetching, isShowingOfflineCache, error }) {
  let tone = 'live';
  let label = 'Live';

  if (isOffline) {
    tone = 'offline';
    label = 'Offline';
  } else if (isFetching) {
    tone = 'syncing';
    label = 'Syncing';
  } else if (isShowingOfflineCache) {
    tone = 'cached';
    label = 'Cached';
  } else if (error) {
    tone = 'error';
    label = 'Attention';
  }

  return (
    <div className={`status-pill tone-${tone}`} title={`Telemetry status: ${label}`}>
      <span className="status-dot" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function Header() {
  const {
    themePreference,
    setThemePreference,
    locateCurrentUser,
    geoStatus,
    geoMessage,
    isOffline,
    isFetching,
    isShowingOfflineCache,
    error,
  } = useWeather();

  return (
    <header className="app-header">
      <div className="header-inner">
        <div className="brand-block">
          <svg
            width="34"
            height="34"
            viewBox="0 0 64 64"
            fill="none"
            className="brand-logo"
            aria-hidden="true"
          >
            <rect width="64" height="64" rx="16" fill="#101A2E" />
            <rect
              x="1.5"
              y="1.5"
              width="61"
              height="61"
              rx="14.5"
              stroke="#54D6E8"
              strokeOpacity="0.35"
              strokeWidth="1.5"
            />
            <circle cx="38" cy="24" r="10" fill="#54D6E8" />
            <path
              d="M21 44h22a8 8 0 0 0 1.2-15.9A11 11 0 0 0 22.8 25a9.5 9.5 0 0 0-1.8 19Z"
              fill="#F4F7FF"
            />
            <path
              d="M18 50h14M36 50h10"
              stroke="#967BFF"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </svg>
          <div className="brand-text">
            <span className="brand-title">WEATHER TELEMETRY</span>
            <span className="brand-subtitle">Atmospheric Intelligence</span>
          </div>
        </div>

        <div className="header-search-slot">
          <SearchCommandBar />
        </div>

        <div className="header-controls">
          <button
            type="button"
            className="btn-control locate-btn"
            onClick={locateCurrentUser}
            disabled={geoStatus === 'locating'}
            aria-label="Use my current location"
            title="Use current GPS location"
          >
            {geoStatus === 'locating' ? (
              <Loader2 size={16} className="spin-icon" aria-hidden="true" />
            ) : (
              <Crosshair size={16} aria-hidden="true" />
            )}
            <span className="locate-btn-label">Locate</span>
          </button>

          <UnitSwitcher />

          <div className="theme-switcher" role="group" aria-label="Color theme">
            <button
              type="button"
              className={`theme-btn ${themePreference === 'dark' ? 'is-active' : ''}`}
              aria-pressed={themePreference === 'dark'}
              onClick={() => setThemePreference('dark')}
              aria-label="Dark theme"
              title="Dark theme"
            >
              <Moon size={15} aria-hidden="true" />
            </button>
            <button
              type="button"
              className={`theme-btn ${themePreference === 'light' ? 'is-active' : ''}`}
              aria-pressed={themePreference === 'light'}
              onClick={() => setThemePreference('light')}
              aria-label="Light theme"
              title="Light theme"
            >
              <Sun size={15} aria-hidden="true" />
            </button>
            <button
              type="button"
              className={`theme-btn ${themePreference === 'system' ? 'is-active' : ''}`}
              aria-pressed={themePreference === 'system'}
              onClick={() => setThemePreference('system')}
              aria-label="Follow system theme"
              title="System theme"
            >
              <Monitor size={15} aria-hidden="true" />
            </button>
          </div>

          <TelemetryStatusPill
            isOffline={isOffline}
            isFetching={isFetching}
            isShowingOfflineCache={isShowingOfflineCache}
            error={error}
          />
        </div>
      </div>

      {geoMessage ? (
        <div className="header-notice" role="status" aria-live="polite">
          {geoMessage}
        </div>
      ) : null}
    </header>
  );
}
