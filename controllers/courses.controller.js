import * as coursesService from '../services/courses.service.js';
import { notFoundError } from '../lib/errors.js';
import * as nager from '../services/nager.client.js';

export async function list(req, res) {
  const courses = await coursesService.list(req.query);
  res.render('courses/list', { courses, query: req.query, msg: req.query.msg });
}

export function newForm(req, res) {
  res.render('courses/form', {
    heading: 'New course',
    action: '/courses',
    course: {},
    errors: {},
    formError: null,
  });
}

export async function create(req, res) {
  const record = await coursesService.create(req.validated);
  res.redirect(303, `/courses/${record.id}?msg=created`);
}

export function show(req, res) {
  res.render('courses/show', { course: req.course, msg: req.query.msg });
}

export function editForm(req, res) {
  res.render('courses/form', {
    heading: 'Edit course',
    action: `/courses/${req.course.id}`,
    course: req.course,
    errors: {},
    formError: null,
  });
}

export async function update(req, res) {
  const updated = await coursesService.update(req.course.id, req.validated);
  if (!updated) throw notFoundError('Course not found');
  res.redirect(303, `/courses/${req.course.id}?msg=updated`);
}

export async function remove(req, res) {
  await coursesService.remove(req.course.id);
  res.redirect(303, '/courses?msg=deleted');
}


export async function listApi(req, res) {
  const { data, meta } = await coursesService.listPaged(req.query);
  res.json({ data, meta });
}

const LANGUAGE_TO_COUNTRY = { en: 'US', ru: 'RU', kz: 'KZ' };

export async function showApi(req, res) {
  const full = await coursesService.getWithEnrollments(req.course.id);
  if (!full) throw notFoundError('Course not found');

  if (req.query.include === 'external') {
    const year = new Date().getUTCFullYear();
    const country = LANGUAGE_TO_COUNTRY[full.language] || 'KZ';
    const holidays = await nager.getPublicHolidays(year, country);

    const today = Date.UTC(
      new Date().getUTCFullYear(),
      new Date().getUTCMonth(),
      new Date().getUTCDate(),
    );
    const nextHoliday = holidays
      .filter((h) => new Date(`${h.date}T00:00:00Z`).getTime() >= today)
      .sort((a, b) => a.date.localeCompare(b.date))[0] ?? null;

    full.external = {
      source: 'Nager.Date',
      year,
      country,
      count: holidays.length,
      nextHoliday,
    };
  }

  res.json(full);
}

export async function createApi(req, res) {
  const record = await coursesService.create(req.validated);
  res.status(201).location(`/api/courses/${record.id}`).json(record);
}

export async function updateApi(req, res) {
  const updated = await coursesService.update(req.course.id, req.validated);
  if (!updated) throw notFoundError('Course not found');
  res.json(updated);
}

export async function removeApi(req, res) {
  const removed = await coursesService.remove(req.course.id);
  if (!removed) throw notFoundError('Course not found');
  res.status(204).end();
}