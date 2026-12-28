import * as repo from '../models/courses.repository.js';
import { validationError, conflictError } from '../lib/errors.js';

const LANGUAGES = ['en', 'ru', 'kz'];
const SORT_FIELDS = ['title', 'credits', 'trimester', 'capacity'];

function validateListQuery(query = {}) {
  const { language, sort, order } = query;
  const errors = {};

  if (language !== undefined && language !== '' && !LANGUAGES.includes(language)) {
    errors.language = `Language must be one of: ${LANGUAGES.join(', ')}`;
  }
  const sortField = sort === undefined || sort === '' ? 'title' : sort;
  if (sort !== undefined && sort !== '' && !SORT_FIELDS.includes(sortField)) {
    errors.sort = `Sort must be one of: ${SORT_FIELDS.join(', ')}`;
  }
  const sortOrder = order === undefined || order === '' ? 'asc' : order;
  if (order !== undefined && order !== '' && sortOrder !== 'asc' && sortOrder !== 'desc') {
    errors.order = 'Order must be asc or desc';
  }

  if (Object.keys(errors).length > 0) throw validationError(errors);
  return { sortField, sortOrder };
}

export async function list(query = {}) {
  const { q, language } = query;
  const { sortField, sortOrder } = validateListQuery(query);
  const { rows } = await repo.list({
    q,
    language,
    sort: sortField,
    order: sortOrder,
    page: null,
    limit: null,
  });
  return rows;
}

export async function listPaged(query = {}) {
  const { q, language } = query;
  const { sortField, sortOrder } = validateListQuery(query);

  const errors = {};
  const page = query.page === undefined || query.page === '' ? 1 : Number(query.page);
  if (!Number.isInteger(page) || page < 1) {
    errors.page = 'page must be a positive integer';
  }
  const limit = query.limit === undefined || query.limit === '' ? 10 : Number(query.limit);
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
    errors.limit = 'limit must be an integer between 1 and 50';
  }
  if (Object.keys(errors).length > 0) throw validationError(errors);

  const { rows, total } = await repo.list({
    q,
    language,
    sort: sortField,
    order: sortOrder,
    page,
    limit,
  });
  return { data: rows, meta: { page, limit, total } };
}

export function getById(id) {
  return repo.findById(id);
}

export function getWithEnrollments(id) {
  return repo.findWithEnrollments(id);
}

export async function create(input) {
  const existing = await repo.findByCode(input.code);
  if (existing) {
    throw conflictError('Course code already exists', { code: 'Course code already exists' });
  }
  return repo.create({
    code: input.code,
    title: input.title,
    credits: input.credits,
    trimester: input.trimester,
    language: input.language,
    capacity: input.capacity,
  });
}

export async function update(id, input) {
  const existing = await repo.findById(id);
  if (!existing) return null;

  if (input.code && input.code !== existing.code) {
    const other = await repo.findByCode(input.code);
    if (other && other.id !== id) {
      throw conflictError('Course code already exists', { code: 'Course code already exists' });
    }
  }

  return repo.update(id, {
    code: input.code,
    title: input.title,
    credits: input.credits,
    trimester: input.trimester,
    language: input.language,
    capacity: input.capacity,
  });
}

export function remove(id) {
  return repo.remove(id);
}