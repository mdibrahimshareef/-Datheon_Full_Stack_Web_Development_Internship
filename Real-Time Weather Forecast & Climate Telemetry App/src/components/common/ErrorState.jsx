import {
  AlertTriangle,
  DatabaseBackup,
  KeyRound,
  RefreshCw,
  SearchX,
  WifiOff,
  X,
} from 'lucide-react';

const SUGGESTED_CITIES = ['Hyderabad', 'London', 'Tokyo', 'New York', 'Singapore'];

function getErrorPresentation(error) {
  const code = error?.code || 'REQUEST_FAILED';

  if (code === 'EMPTY_GEOCODE' || code === 'CITY_NOT_FOUND') {
    return {
      icon: SearchX,
      badge: 'Location Not Found',
      title: error?.message || 'No matching location found.',
      hint:
        error?.recoveryHint ||
        'Check spelling or pick one of the verified cities below.',
      showSuggestions: true,
    };
  }

  if (code === 'INVALID_API_KEY') {
    return {
      icon: KeyRound,
      badge: 'Configuration Required',
      title: error?.message || 'Invalid or inactive API key.',
      hint:
        error?.recoveryHint ||
        'Configure a valid OPENWEATHER_API_KEY in your server environment variables and restart the server.',
      showSuggestions: false,
    };
  }

  if (code === 'RATE_LIMITED') {
    return {
      icon: AlertTriangle,
      badge: 'Rate Limit Reached',
      title: 'API rate limit reached.',
      hint:
        error?.recoveryHint ||
        'Upstream quota is temporarily exhausted. Wait briefly before retrying.',
      showSuggestions: false,
    };
  }

  if (code === 'NETWORK_ERROR') {
    return {
      icon: WifiOff,
      badge: 'Connection Interrupted',
      title: 'Unable to connect.',
      hint:
        error?.recoveryHint ||
        'Check your network connection or restore the last cached weather snapshot.',
      showSuggestions: false,
    };
  }

  return {
    icon: AlertTriangle,
    badge: 'Telemetry Error',
    title: error?.message || 'Weather service temporarily unavailable.',
    hint: error?.recoveryHint || 'Please retry your request.',
    showSuggestions: false,
  };
}

export function ErrorState({
  error,
  onRetry,
  onSelectSuggestion,
  canRecoverCache = false,
  onRecoverCache,
  onDismiss,
  compact = false,
}) {
  if (!error) return null;

  const { icon: Icon, badge, title, hint, showSuggestions } = getErrorPresentation(error);

  return (
    <section
      className={`card error-state ${compact ? 'is-compact' : ''}`}
      role="alert"
      aria-live="assertive"
    >
      <div className="error-state-header">
        <div className="error-state-badge-row">
          <span className="error-icon-wrap" aria-hidden="true">
            <Icon size={20} strokeWidth={1.9} />
          </span>
          <span className="error-badge">{badge}</span>
        </div>
        {onDismiss ? (
          <button
            type="button"
            className="icon-btn-subtle"
            onClick={onDismiss}
            aria-label="Dismiss alert"
          >
            <X size={16} />
          </button>
        ) : null}
      </div>

      <h2 className="error-state-title">{title}</h2>
      <p className="error-state-hint">{hint}</p>

      <div className="error-state-actions">
        {error.retryable !== false && onRetry ? (
          <button type="button" className="btn-primary" onClick={onRetry}>
            <RefreshCw size={15} aria-hidden="true" />
            <span>Retry</span>
          </button>
        ) : null}

        {canRecoverCache && onRecoverCache ? (
          <button type="button" className="btn-secondary" onClick={onRecoverCache}>
            <DatabaseBackup size={15} aria-hidden="true" />
            <span>Load cached data</span>
          </button>
        ) : null}
      </div>

      {showSuggestions && onSelectSuggestion ? (
        <div className="error-suggestions">
          <span className="error-suggestions-label">Try a location:</span>
          <div className="error-suggestion-pills">
            {SUGGESTED_CITIES.map((city) => (
              <button
                key={city}
                type="button"
                className="chip-btn"
                onClick={() => onSelectSuggestion(city)}
              >
                {city}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}
