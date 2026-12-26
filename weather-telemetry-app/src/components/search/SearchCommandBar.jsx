import { useEffect, useId, useRef, useState } from 'react';
import { Loader2, Search, X } from 'lucide-react';
import { useDebounce } from '../../hooks/useDebounce.js';
import { useWeather } from '../../hooks/useWeather.js';
import { isAbortError } from '../../services/apiClient.js';
import { searchCities } from '../../services/geocodingService.js';
import { SearchSuggestions } from './SearchSuggestions.jsx';

export function SearchCommandBar() {
  const { loadLocationWeather, searchAndSelectCity } = useWeather();

  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const debouncedQuery = useDebounce(query, 300);
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  const inputId = useId();
  const listboxId = useId();

  useEffect(() => {
    const trimmed = debouncedQuery.trim();
    if (trimmed.length < 2) {
      return;
    }

    const controller = new AbortController();

    (async () => {
      setIsSearching(true);
      setSearchError('');
      try {
        const results = await searchCities(trimmed, {
          signal: controller.signal,
          limit: 5,
        });
        if (controller.signal.aborted) return;
        setSuggestions(results);
        setHasSearched(true);
        setSearchError('');
        setActiveIndex(results.length > 0 ? 0 : -1);
      } catch (err) {
        if (controller.signal.aborted || isAbortError(err)) return;
        setSuggestions([]);
        setHasSearched(true);
        setSearchError(err?.message || 'Unable to search locations.');
        setActiveIndex(-1);
      } finally {
        if (!controller.signal.aborted) {
          setIsSearching(false);
        }
      }
    })();

    return () => controller.abort();
  }, [debouncedQuery]);

  useEffect(() => {
    const handlePointerDown = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, []);

  const handleSelectSuggestion = (location) => {
    setQuery(location.label || location.name);
    setIsOpen(false);
    setActiveIndex(-1);
    loadLocationWeather(location);
  };

  const handleQueryChange = (event) => {
    const nextValue = event.target.value;
    setQuery(nextValue);
    setHasSearched(false);
    setSearchError('');
    if (nextValue.trim().length < 2) {
      setSuggestions([]);
      setIsSearching(false);
      setIsOpen(false);
      setActiveIndex(-1);
    } else {
      setIsOpen(true);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (trimmed.length < 2) return;

    if (isOpen && activeIndex >= 0 && suggestions[activeIndex]) {
      handleSelectSuggestion(suggestions[activeIndex]);
      return;
    }

    setIsOpen(false);
    setActiveIndex(-1);
    searchAndSelectCity(trimmed);
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      setIsOpen(false);
      setActiveIndex(-1);
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!isOpen) setIsOpen(true);
      if (suggestions.length > 0) {
        setActiveIndex((prev) => (prev + 1) % suggestions.length);
      }
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (suggestions.length > 0) {
        setActiveIndex((prev) => (prev - 1 + suggestions.length) % suggestions.length);
      }
      return;
    }

    if (event.key === 'Enter') {
      // IME composition guard to avoid submitting incomplete CJK/IME characters
      if (event.isComposing || event.keyCode === 229) {
        event.preventDefault();
        return;
      }
      event.preventDefault();
      handleSubmit(event);
    }
  };

  const handleClear = () => {
    setQuery('');
    setSuggestions([]);
    setHasSearched(false);
    setSearchError('');
    setIsOpen(false);
    setActiveIndex(-1);
    inputRef.current?.focus();
  };

  const showDropdown = isOpen && query.trim().length >= 2;
  const activeOptionId =
    showDropdown && activeIndex >= 0 ? `${listboxId}-opt-${activeIndex}` : undefined;

  return (
    <div ref={containerRef} className="search-command-wrap">
      <form className="search-form" role="search" onSubmit={handleSubmit}>
        <label htmlFor={inputId} className="visually-hidden">
          Search city worldwide
        </label>

        <div className="search-input-shell">
          <Search size={16} className="search-leading-icon" aria-hidden="true" />
          <input
            ref={inputRef}
            id={inputId}
            type="search"
            className="search-input"
            placeholder="Search city (e.g., Hyderabad, Tokyo, London)…"
            value={query}
            onChange={handleQueryChange}
            onFocus={() => {
              if (query.trim().length >= 2) setIsOpen(true);
            }}
            onKeyDown={handleKeyDown}
            role="combobox"
            aria-expanded={showDropdown}
            aria-controls={listboxId}
            aria-autocomplete="list"
            aria-activedescendant={activeOptionId}
            autoComplete="off"
            spellCheck={false}
          />

          {isSearching ? (
            <Loader2
              size={16}
              className="search-spinner spin-icon"
              aria-label="Searching locations"
            />
          ) : query.length > 0 ? (
            <button
              type="button"
              className="search-clear-btn"
              onClick={handleClear}
              aria-label="Clear search query"
            >
              <X size={15} aria-hidden="true" />
            </button>
          ) : null}

          <button type="submit" className="search-submit-btn">
            Search
          </button>
        </div>
      </form>

      {showDropdown ? (
        <SearchSuggestions
          listboxId={listboxId}
          suggestions={suggestions}
          activeIndex={activeIndex}
          isSearching={isSearching}
          hasSearched={hasSearched}
          searchError={searchError}
          query={query}
          onSelect={handleSelectSuggestion}
          onHoverIndex={setActiveIndex}
        />
      ) : null}
    </div>
  );
}
