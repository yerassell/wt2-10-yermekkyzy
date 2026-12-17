import crypto from 'node:crypto';
import * as repo from '../models/courses.repository.js';
import { validationError, conflictError } from '../lib/errors.js';

const LANGUAGES = ['en', 'ru', 'kz'];
const SORT_FIELDS = ['title', 'credits', 'trimester', 'capacity'];

export async function list({ q, language, sort, order } = {}) {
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

  let all = await repo.findAll();

  if (q && String(q).trim() !== '') {
    const needle = String(q).toLowerCase();
    all = all.filter(
      (c) => c.code.toLowerCase().includes(needle) || c.title.toLowerCase().includes(needle),
    );
  }
  if (language) {
    all = all.filter((c) => c.language === language);
  }

  const dir = sortOrder === 'desc' ? -1 : 1;
  return [...all].sort((a, b) => {
    const va = a[sortField];
    const vb = b[sortField];
    if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * dir;
    return String(va).localeCompare(String(vb)) * dir;
  });
}

export function getById(id) {
  return repo.findById(id);
}

export async function create(input) {
  const existing = await repo.findByCode(input.code);
  if (existing) {
    throw conflictError('Course code already exists', { code: 'Course code already exists' });
  }
  const now = new Date().toISOString();
  const record = {
    id: crypto.randomUUID(),
    code: input.code,
    title: input.title,
    credits: input.credits,
    trimester: input.trimester,
    language: input.language,
    capacity: input.capacity,
    createdAt: now,
    updatedAt: now,
  };
  return repo.create(record);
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

  const patch = {
    code: input.code,
    title: input.title,
    credits: input.credits,
    trimester: input.trimester,
    language: input.language,
    capacity: input.capacity,
    updatedAt: new Date().toISOString(),
  };

  return repo.update(id, patch);
}

export function remove(id) {
  return repo.remove(id);
}