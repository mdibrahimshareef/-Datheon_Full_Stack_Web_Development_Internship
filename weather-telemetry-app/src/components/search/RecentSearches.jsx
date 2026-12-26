import { History, Trash2 } from 'lucide-react';
import { useWeather } from '../../hooks/useWeather.js';
import { EmptyState } from '../common/EmptyState.jsx';

export function RecentSearches() {
  const { recentSearches, clearRecentSearches, loadLocationWeather, selectedCity } =
    useWeather();

  return (
    <section className="card sidebar-card" aria-labelledby="recent-searches-heading">
      <div className="sidebar-card-header">
        <h2 id="recent-searches-heading" className="sidebar-heading">
          <History size={16} aria-hidden="true" />
          <span>Recent Searches</span>
        </h2>

        {recentSearches.length > 0 ? (
          <button
            type="button"
            className="text-action-btn"
            onClick={clearRecentSearches}
            aria-label="Clear recent search history"
          >
            <Trash2 size={13} aria-hidden="true" />
            <span>Clear</span>
          </button>
        ) : null}
      </div>

      {recentSearches.length === 0 ? (
        <EmptyState
          icon={History}
          title="No recent searches"
          description="Cities you inspect will appear here for quick recall."
        />
      ) : (
        <ul className="recent-list" aria-label="Recently searched cities">
          {recentSearches.map((city) => {
            const isActive =
              selectedCity &&
              Math.abs(selectedCity.lat - city.lat) < 0.02 &&
              Math.abs(selectedCity.lon - city.lon) < 0.02;

            return (
              <li key={`${city.name}-${city.lat}-${city.lon}`}>
                <button
                  type="button"
                  className={`recent-item-btn ${isActive ? 'is-active' : ''}`}
                  onClick={() => loadLocationWeather(city)}
                >
                  <span className="recent-city-name">{city.name}</span>
                  <span className="recent-city-meta">
                    {[city.state, city.countryCode || city.country]
                      .filter(Boolean)
                      .join(', ')}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
