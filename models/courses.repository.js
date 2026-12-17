import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DATA_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
const FILE = path.join(DATA_DIR, 'courses.json');

let queue = Promise.resolve();

function enqueue(task) {
  const run = queue.then(task);
  queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

async function readAllUnsafe() {
  try {
    const text = await readFile(FILE, 'utf8');
    const parsed = JSON.parse(text);
    if (!Array.isArray(parsed)) throw new Error('courses.json must contain a JSON array');
    return parsed;
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
}

async function writeAllUnsafe(all) {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(FILE, `${JSON.stringify(all, null, 2)}\n`, 'utf8');
}

export function findAll() {
  return enqueue(readAllUnsafe);
}

export function findById(id) {
  return enqueue(async () => {
    const all = await readAllUnsafe();
    return all.find((c) => c.id === id) ?? null;
  });
}

export function findByCode(code) {
  return enqueue(async () => {
    const all = await readAllUnsafe();
    return all.find((c) => c.code === code) ?? null;
  });
}

export function create(record) {
  return enqueue(async () => {
    const all = await readAllUnsafe();
    all.push(record);
    await writeAllUnsafe(all);
    return record;
  });
}

export function update(id, patch) {
  return enqueue(async () => {
    const all = await readAllUnsafe();
    const index = all.findIndex((c) => c.id === id);
    if (index === -1) return null;
    const updated = { ...all[index], ...patch, id: all[index].id };
    all[index] = updated;
    await writeAllUnsafe(all);
    return updated;
  });
}

export function remove(id) {
  return enqueue(async () => {
    const all = await readAllUnsafe();
    const next = all.filter((c) => c.id !== id);
    if (next.length === all.length) return false;
    await writeAllUnsafe(next);
    return true;
  });
}