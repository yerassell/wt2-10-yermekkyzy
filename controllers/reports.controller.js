import * as reportsRepo from '../models/reports.repository.js';
import { validationError } from '../lib/errors.js';

export async function courseEnrollmentStats(req, res) {
  const errors = {};
  let from = null;
  let to = null;

  if (req.query.from !== undefined && req.query.from !== '') {
    const d = new Date(req.query.from);
    if (Number.isNaN(d.getTime())) errors.from = 'from must be a valid date (YYYY-MM-DD)';
    else from = d.toISOString();
  }
  if (req.query.to !== undefined && req.query.to !== '') {
    const d = new Date(req.query.to);
    if (Number.isNaN(d.getTime())) errors.to = 'to must be a valid date (YYYY-MM-DD)';
    else to = d.toISOString();
  }
  if (from && to && from > to) {
    errors.to = 'to must be after from';
  }
  if (Object.keys(errors).length > 0) throw validationError(errors);

  const rows = await reportsRepo.courseEnrollmentStats({ from, to });
  res.json(rows);
}