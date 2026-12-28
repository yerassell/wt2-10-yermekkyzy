import { validationError } from '../lib/errors.js';

export function validate(schema) {
  return (req, res, next) => {
    const body = req.body || {};
    const errors = {};
    const values = {};

    for (const [field, rules] of Object.entries(schema)) {
      const raw = body[field];
      const str = raw === undefined || raw === null ? '' : String(raw).trim();

      if (rules.required && str === '') {
        errors[field] = `${field} is required`;
        continue;
      }
      if (str === '') continue;

      let value = str;
      if (rules.type === 'integer' || rules.type === 'number') {
        const num = Number(str);
        if (!Number.isFinite(num)) {
          errors[field] = `${field} must be a number`;
          continue;
        }
        if (rules.type === 'integer' && !Number.isInteger(num)) {
          errors[field] = `${field} must be an integer`;
          continue;
        }
        value = num;
      } else if (rules.type === 'date') {
        const date = new Date(str);
        if (Number.isNaN(date.getTime())) {
          errors[field] = `${field} must be a valid date`;
          continue;
        }
      } else if (rules.type === 'enum') {
        if (!Array.isArray(rules.values) || !rules.values.includes(str)) {
          errors[field] = `${field} must be one of: ${(rules.values || []).join(', ')}`;
          continue;
        }
      }

      if (rules.min !== undefined) {
        if (typeof value === 'number' && value < rules.min) {
          errors[field] = `${field} must be at least ${rules.min}`;
          continue;
        }
        if (typeof value === 'string' && value.length < rules.min) {
          errors[field] = `${field} must be at least ${rules.min} characters`;
          continue;
        }
      }
      if (rules.max !== undefined) {
        if (typeof value === 'number' && value > rules.max) {
          errors[field] = `${field} must be at most ${rules.max}`;
          continue;
        }
        if (typeof value === 'string' && value.length > rules.max) {
          errors[field] = `${field} must be at most ${rules.max} characters`;
          continue;
        }
      }

      if (rules.pattern) {
        const re = rules.pattern instanceof RegExp ? rules.pattern : new RegExp(rules.pattern);
        if (!re.test(String(value))) {
          errors[field] = `${field} has an invalid format`;
          continue;
        }
      }

      values[field] = value;
    }

    if (Object.keys(errors).length > 0) {
      return next(validationError(errors));
    }
    req.validated = values;
    next();
  };
}