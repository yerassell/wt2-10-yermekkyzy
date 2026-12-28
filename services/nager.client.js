import { notFoundError, upstreamError, upstreamTimeoutError } from '../lib/errors.js';

const BASE_URL = process.env.EXTERNAL_BASE_URL || 'https://date.nager.at';
const TIMEOUT_MS = 5000;
const CACHE_TTL_MS = 10 * 60 * 1000;

const cache = new Map();

function todayUtcMs() {
  const d = new Date();
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

export async function getPublicHolidays(year, countryCode) {
  const key = `${year}:${countryCode}`;
  const cached = cache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    console.log(`[nager] cache HIT ${key}`);
    return cached.data;
  }

  let response;
  try {
    response = await fetch(
      `${BASE_URL}/api/v3/PublicHolidays/${year}/${countryCode}`,
      { signal: AbortSignal.timeout(TIMEOUT_MS) },
    );
  } catch (err) {
    if (err.name === 'TimeoutError' || err.name === 'AbortError') {
      throw upstreamTimeoutError('External holidays API timed out');
    }
    throw upstreamError('External holidays API is unreachable');
  }

  if (!response.ok) {
    if (response.status === 404) {
      throw notFoundError('Country not found in external holidays API');
    }
    throw upstreamError(`External holidays API returned ${response.status}`);
  }

  let raw;
  try {
    raw = await response.json();
  } catch {
    throw upstreamError('External holidays API returned invalid JSON');
  }

  if (!Array.isArray(raw) || raw.length === 0) {
    throw notFoundError('No holidays found for the given year and country');
  }

  const today = todayUtcMs();
  const data = raw.map((h) => {
    const hDate = new Date(`${h.date}T00:00:00Z`).getTime();
    return {
      date: h.date,
      localName: h.localName,
      name: h.name,
      countryCode: h.countryCode,
      global: h.global,
      types: h.types,
      daysUntil: Math.ceil((hDate - today) / 86400000),
    };
  });

  cache.set(key, { data, expiresAt: Date.now() + CACHE_TTL_MS });
  console.log(`[nager] cache MISS ${key}`);
  return data;
}