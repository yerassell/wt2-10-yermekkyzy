import { calculateGPA } from '../lib/calculator.js';
import { validateCalculation } from '../lib/validate.js';

function toArray(value) {
  if (value === undefined) return [];
  return Array.isArray(value) ? value : [value];
}

function normalize(query) {
  return {
    name: toArray(query.name),
    credits: toArray(query.credits),
    percentage: toArray(query.percentage),
  };
}

export function show(req, res) {
  const hasQuery = req.query.credits !== undefined || req.query.percentage !== undefined;
  if (!hasQuery) {
    return res.render('calculator', {
      rows: [{ name: '', credits: '', percentage: '' }],
      errors: {},
      result: null,
    });
  }

  const raw = normalize(req.query);
  const { ok, values, errors, rows } = validateCalculation(raw);

  if (!ok) {
    return res.status(400).render('calculator', { rows, errors, result: null });
  }

  const result = calculateGPA(values.courses);
  return res.render('calculator', { rows, errors: {}, result });
}

export function apiCalculate(req, res) {
  const raw = normalize(req.query);
  const { ok, values, errors } = validateCalculation(raw);

  if (!ok) {
    return res.status(400).json({ error: 'ValidationError', details: errors });
  }

  const result = calculateGPA(values.courses);
  return res.json({
    input: values,
    result,
    calculatedAt: new Date().toISOString(),
  });
}