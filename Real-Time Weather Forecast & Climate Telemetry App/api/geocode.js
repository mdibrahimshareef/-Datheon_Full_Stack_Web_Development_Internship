import {
  fetchOpenWeather,
  getQueryParams,
  parseCityQuery,
  parseCoordinates,
  parseLimit,
  sendError,
  sendJson,
} from './_lib/openweather.js';

function normalizeLocation(item) {
  return {
    name: item.name,
    state: item.state || '',
    country: item.country || '',
    countryCode: item.country || '',
    lat: Number(item.lat),
    lon: Number(item.lon),
    label: [item.name, item.state, item.country].filter(Boolean).join(', '),
  };
}

/**
 * Deduplicate geographically overlapping geocoding results with identical names/regions.
 */
function deduplicateLocations(items) {
  const seen = new Set();
  const unique = [];
  for (const item of items) {
    const key = `${item.name.toLowerCase()}|${item.state.toLowerCase()}|${item.country.toLowerCase()}|${item.lat.toFixed(2)},${item.lon.toFixed(2)}`;
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(item);
    }
  }
  return unique;
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    sendError(res, 405, 'METHOD_NOT_ALLOWED', 'Only GET requests are supported.');
    return;
  }

  const query = getQueryParams(req);
  const hasCoords = query.lat !== undefined || query.lon !== undefined;

  if (hasCoords) {
    const coords = parseCoordinates(query);
    if (!coords.ok) {
      sendError(res, 400, 'INVALID_COORDINATES', coords.message);
      return;
    }

    const result = await fetchOpenWeather('/geo/1.0/reverse', {
      lat: coords.lat,
      lon: coords.lon,
      limit: parseLimit(query, 1),
    });

    if (!result.ok) {
      sendError(res, result.error.status, result.error.code, result.error.message);
      return;
    }

    const locations = Array.isArray(result.data)
      ? deduplicateLocations(result.data.map(normalizeLocation))
      : [];

    sendJson(
      res,
      200,
      { results: locations },
      'public, s-maxage=3600, stale-while-revalidate=86400',
    );
    return;
  }

  const city = parseCityQuery(query);
  if (!city.ok) {
    sendError(res, 400, 'INVALID_QUERY', city.message);
    return;
  }

  const result = await fetchOpenWeather('/geo/1.0/direct', {
    q: city.q,
    limit: parseLimit(query, 5),
  });

  if (!result.ok) {
    sendError(res, result.error.status, result.error.code, result.error.message);
    return;
  }

  const locations = Array.isArray(result.data)
    ? deduplicateLocations(result.data.map(normalizeLocation))
    : [];

  sendJson(
    res,
    200,
    { results: locations },
    'public, s-maxage=3600, stale-while-revalidate=86400',
  );
}
