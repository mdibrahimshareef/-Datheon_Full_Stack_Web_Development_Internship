import {
  fetchOpenWeather,
  getQueryParams,
  parseCoordinates,
  sendError,
  sendJson,
} from './_lib/openweather.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    sendError(res, 405, 'METHOD_NOT_ALLOWED', 'Only GET requests are supported.');
    return;
  }

  const query = getQueryParams(req);
  const coords = parseCoordinates(query);
  if (!coords.ok) {
    sendError(res, 400, 'INVALID_COORDINATES', coords.message);
    return;
  }

  const result = await fetchOpenWeather('/data/2.5/air_pollution', {
    lat: coords.lat,
    lon: coords.lon,
  });

  if (!result.ok) {
    sendError(res, result.error.status, result.error.code, result.error.message);
    return;
  }

  sendJson(
    res,
    200,
    result.data,
    'public, s-maxage=300, stale-while-revalidate=600',
  );
}
