import * as nager from '../services/nager.client.js';
import { validationError } from '../lib/errors.js';

export async function publicHolidays(req, res) {
  const errors = {};
  const yearRaw = req.query.year;
  const country = String(req.query.country || '').toUpperCase();

  if (yearRaw === undefined || yearRaw === '') {
    errors.year = 'year is required';
  } else {
    const y = Number(yearRaw);
    if (!Number.isInteger(y) || y < 2000 || y > 2100) {
      errors.year = 'year must be an integer between 2000 and 2100';
    }
  }
  if (!country) {
    errors.country = 'country is required';
  } else if (!/^[A-Z]{2}$/.test(country)) {
    errors.country = 'country must be a two-letter code like KZ';
  }

  if (Object.keys(errors).length > 0) throw validationError(errors);

  const holidays = await nager.getPublicHolidays(Number(yearRaw), country);
  res.json({ year: Number(yearRaw), country, count: holidays.length, holidays });
}