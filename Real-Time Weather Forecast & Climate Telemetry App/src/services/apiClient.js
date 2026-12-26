const DEFAULT_TIMEOUT_MS = 10000;

export class WeatherApiError extends Error {
  constructor({ code, status = 0, message, recoveryHint = '', retryable = true, cause }) {
    super(message, { cause });
    this.name = 'WeatherApiError';
    this.code = code;
    this.status = status;
    this.recoveryHint = recoveryHint;
    this.retryable = retryable;
  }
}

export function isAbortError(err) {
  return (
    err?.name === 'AbortError' &&
    err?.code !== 'TIMEOUT'
  );
}

export function buildErrorFromStatus(status, serverMessage = '') {
  if (status === 404) {
    return new WeatherApiError({
      code: 'CITY_NOT_FOUND',
      status: 404,
      message: 'City not found.',
      recoveryHint: 'Check the city spelling or select a matching location from suggestions.',
      retryable: false,
    });
  }
  if (status === 401 || status === 403) {
    return new WeatherApiError({
      code: 'INVALID_API_KEY',
      status: 401,
      message: 'Invalid or inactive API key.',
      recoveryHint:
        'Verify that OPENWEATHER_API_KEY is configured and active in your server environment.',
      retryable: false,
    });
  }
  if (status === 429) {
    return new WeatherApiError({
      code: 'RATE_LIMITED',
      status: 429,
      message: 'API rate limit reached.',
      recoveryHint: 'Please wait a moment before retrying or switch to cached telemetry.',
      retryable: true,
    });
  }
  if (status === 504) {
    return new WeatherApiError({
      code: 'TIMEOUT',
      status: 504,
      message: 'Request took too long.',
      recoveryHint: 'The weather upstream server timed out. Retry your request.',
      retryable: true,
    });
  }
  if (status >= 500) {
    return new WeatherApiError({
      code: 'UPSTREAM_UNAVAILABLE',
      status,
      message: 'Weather service temporarily unavailable.',
      recoveryHint: 'The weather provider is experiencing a temporary outage. Please retry.',
      retryable: true,
    });
  }
  return new WeatherApiError({
    code: 'REQUEST_FAILED',
    status,
    message: serverMessage || 'Unable to retrieve weather telemetry.',
    recoveryHint: 'Verify your query and retry.',
    retryable: true,
  });
}

export async function requestJson(url, { signal, timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  const combinedSignal = signal
    ? AbortSignal.any([signal, timeoutSignal])
    : timeoutSignal;

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: combinedSignal,
    });

    if (!response.ok) {
      let serverCode = '';
      let serverMessage = '';
      try {
        const body = await response.json();
        serverCode = body?.error?.code || '';
        serverMessage = body?.error?.message || '';
      } catch {
        // Ignore invalid JSON error bodies
      }
      const mapped = buildErrorFromStatus(response.status, serverMessage);
      if (serverCode === 'NETWORK_ERROR') {
        throw new WeatherApiError({
          code: 'NETWORK_ERROR',
          status: response.status,
          message: 'Unable to connect.',
          recoveryHint: 'Check your network connection or load cached telemetry.',
          retryable: true,
        });
      }
      throw mapped;
    }

    return await response.json();
  } catch (err) {
    if (err instanceof WeatherApiError) {
      throw err;
    }
    if (signal?.aborted) {
      throw err;
    }
    if (err?.name === 'TimeoutError' || timeoutSignal.aborted) {
      throw new WeatherApiError({
        code: 'TIMEOUT',
        status: 504,
        message: 'Request took too long.',
        recoveryHint: 'The request timed out. Please try again.',
        retryable: true,
        cause: err,
      });
    }
    if (err?.name === 'AbortError') {
      throw err;
    }
    throw new WeatherApiError({
      code: 'NETWORK_ERROR',
      status: 0,
      message: 'Unable to connect.',
      recoveryHint: 'Check your internet connection or recover from cached telemetry.',
      retryable: true,
      cause: err,
    });
  }
}
