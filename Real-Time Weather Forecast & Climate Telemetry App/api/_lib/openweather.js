const OWM_BASE_URL = 'https://api.openweathermap.org';
const REQUEST_TIMEOUT_MS = 8000;

/**
 * Extract query parameters consistently across Vercel Functions and Node IncomingMessage.
 */
export function getQueryParams(req) {
  if (req?.query && typeof req.query === 'object' && Object.keys(req.query).length > 0) {
    return req.query;
  }
  const url = new URL(req?.url || '/', 'http://localhost');
  return Object.fromEntries(url.searchParams.entries());
}

/**
 * Send a JSON response with explicit cache-control and security headers.
 */
export function sendJson(res, statusCode, body, cacheControl = 'no-store') {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', cacheControl);
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    res.status(statusCode).json(body);
    return;
  }
  res.statusCode = statusCode;
  res.end(JSON.stringify(body));
}

export function sendError(res, status, code, message) {
  sendJson(
    res,
    status,
    {
      error: {
        code,
        status,
        message,
      },
    },
    'no-store',
  );
}

/**
 * Validate numeric latitude and longitude bounds.
 */
export function parseCoordinates(query) {
  const rawLat = query?.lat;
  const rawLon = query?.lon;

  if (rawLat === undefined || rawLon === undefined || rawLat === '' || rawLon === '') {
    return { ok: false, message: 'Latitude and longitude are required.' };
  }

  const lat = Number(rawLat);
  const lon = Number(rawLon);

  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return { ok: false, message: 'Coordinates must be valid numbers.' };
  }

  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return { ok: false, message: 'Coordinates are out of valid geographic range.' };
  }

  return { ok: true, lat, lon };
}

/**
 * Validate city search query string.
 */
export function parseCityQuery(query) {
  const raw = typeof query?.q === 'string' ? query.q.trim() : '';
  if (raw.length < 2 || raw.length > 100) {
    return {
      ok: false,
      message: 'Search query must be between 2 and 100 characters.',
    };
  }
  // Reject ASCII control characters
  for (let i = 0; i < raw.length; i += 1) {
    const code = raw.charCodeAt(i);
    if (code < 32 || code === 127) {
      return { ok: false, message: 'Search query contains invalid characters.' };
    }
  }
  return { ok: true, q: raw };
}

/**
 * Parse bounded result limit.
 */
export function parseLimit(query, fallback = 5) {
  if (query?.limit === undefined || query?.limit === '') return fallback;
  const parsed = Number.parseInt(String(query.limit), 10);
  if (!Number.isFinite(parsed) || parsed < 1 || parsed > 10) {
    return fallback;
  }
  return parsed;
}

function redactSecret(text, secret) {
  if (!text) return '';
  if (!secret) return String(text);
  return String(text).replaceAll(secret, '[REDACTED]');
}

/**
 * Map upstream OpenWeatherMap HTTP errors and fetch failures into normalized client errors.
 */
export function mapUpstreamError(status, detail = '') {
  if (status === 401 || status === 403) {
    return {
      status: 401,
      code: 'INVALID_API_KEY',
      message: 'Invalid or inactive API key.',
    };
  }
  if (status === 404) {
    return {
      status: 404,
      code: 'CITY_NOT_FOUND',
      message: 'City not found.',
    };
  }
  if (status === 429) {
    return {
      status: 429,
      code: 'RATE_LIMITED',
      message: 'API rate limit reached.',
    };
  }
  if (status >= 500) {
    return {
      status: 503,
      code: 'UPSTREAM_UNAVAILABLE',
      message: 'Weather service temporarily unavailable.',
    };
  }
  return {
    status: status || 502,
    code: 'UPSTREAM_ERROR',
    message: detail || 'Unable to retrieve weather telemetry.',
  };
}

/**
 * Execute an authenticated OpenWeatherMap GET request with strict timeout and zero secret leakage.
 */
export async function fetchOpenWeather(pathname, params = {}) {
  const apiKey = process.env.OPENWEATHER_API_KEY?.trim();
  if (!apiKey) {
    return {
      ok: false,
      error: {
        status: 401,
        code: 'INVALID_API_KEY',
        message: 'Server weather API key is not configured.',
      },
    };
  }

  const upstreamUrl = new URL(pathname, OWM_BASE_URL);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      upstreamUrl.searchParams.set(key, String(value));
    }
  }
  upstreamUrl.searchParams.set('appid', apiKey);

  try {
    const response = await fetch(upstreamUrl.toString(), {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      let detail = '';
      try {
        const errPayload = await response.json();
        detail = redactSecret(errPayload?.message || '', apiKey);
      } catch {
        detail = '';
      }
      return {
        ok: false,
        error: mapUpstreamError(response.status, detail),
      };
    }

    const data = await response.json();
    return { ok: true, data };
  } catch (err) {
    if (err?.name === 'TimeoutError' || err?.name === 'AbortError') {
      return {
        ok: false,
        error: {
          status: 504,
          code: 'TIMEOUT',
          message: 'Request took too long.',
        },
      };
    }

    return {
      ok: false,
      error: {
        status: 503,
        code: 'NETWORK_ERROR',
        message: 'Unable to connect.',
      },
    };
  }
}
