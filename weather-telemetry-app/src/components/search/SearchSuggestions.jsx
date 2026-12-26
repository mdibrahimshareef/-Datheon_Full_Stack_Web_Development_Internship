import { MapPin } from 'lucide-react';

export function SearchSuggestions({
  listboxId,
  suggestions,
  activeIndex,
  isSearching,
  hasSearched,
  searchError = '',
  query,
  onSelect,
  onHoverIndex,
}) {
  const trimmed = query.trim();
  if (trimmed.length < 2) return null;

  return (
    <div className="search-suggestions-popover">
      {isSearching && suggestions.length === 0 ? (
        <div className="suggestions-status" role="status">
          Searching global locations…
        </div>
      ) : null}

      {!isSearching && searchError ? (
        <div className="suggestions-status is-error" role="status">
          {searchError}
        </div>
      ) : null}

      {!isSearching && !searchError && hasSearched && suggestions.length === 0 ? (
        <div className="suggestions-status" role="status">
          No matching location found for “{trimmed}”. Press Enter to view suggestions.
        </div>
      ) : null}

      {suggestions.length > 0 ? (
        <ul
          id={listboxId}
          role="listbox"
          aria-label="Matching city locations"
          className="suggestions-list"
        >
          {suggestions.map((item, idx) => {
            const isSelected = idx === activeIndex;
            const optionId = `${listboxId}-opt-${idx}`;
            const regionText = [item.state, item.country].filter(Boolean).join(', ');

            return (
              <li
                key={`${item.name}-${item.lat}-${item.lon}`}
                id={optionId}
                role="option"
                aria-selected={isSelected}
                className={`suggestion-option ${isSelected ? 'is-active' : ''}`}
                onMouseEnter={() => onHoverIndex(idx)}
                onMouseDown={(event) => {
                  // Prevent blur from closing dropdown before selection completes
                  event.preventDefault();
                }}
                onClick={() => onSelect(item)}
              >
                <MapPin size={15} className="suggestion-pin" aria-hidden="true" />
                <div className="suggestion-text">
                  <span className="suggestion-city">{item.name}</span>
                  <span className="suggestion-region">
                    {regionText || 'Unknown region'}
                  </span>
                </div>
                <span className="suggestion-code" title="Country code">
                  {item.countryCode || '--'}
                </span>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
