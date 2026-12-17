import { notFoundError } from '../lib/errors.js';

export function notFound(req, res, next) {
  next(notFoundError(`Not found: ${req.method} ${req.originalUrl}`));
}