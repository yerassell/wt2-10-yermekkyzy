import * as coursesService from '../services/courses.service.js';
import { notFoundError } from '../lib/errors.js';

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
  const courses = await coursesService.list(req.query);
  res.json(courses);
}

export function showApi(req, res) {
  res.json(req.course);
}