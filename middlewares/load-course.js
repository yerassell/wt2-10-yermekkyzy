import * as coursesService from '../services/courses.service.js';
import { notFoundError } from '../lib/errors.js';

export async function loadCourse(req, res, next) {
  const course = await coursesService.getById(req.params.id);
  if (!course) return next(notFoundError('Course not found'));
  req.course = course;
  res.locals.course = course;
  next();
}