import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DATA_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
const HISTORY_FILE = path.join(DATA_DIR, 'history.json');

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
    const text = await readFile(HISTORY_FILE, 'utf8');
    const parsed = JSON.parse(text);
    if (!Array.isArray(parsed)) throw new Error('history.json must contain a JSON array');
    return parsed;
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
}

export function readAll() {
  return enqueue(readAllUnsafe);
}

export function append(record) {
  return enqueue(async () => {
    const all = await readAllUnsafe();
    all.push(record);
    await mkdir(DATA_DIR, { recursive: true });
    await writeFile(HISTORY_FILE, `${JSON.stringify(all, null, 2)}\n`, 'utf8');
    return record;
  });
}

export function clear() {
  return enqueue(async () => {
    await mkdir(DATA_DIR, { recursive: true });
    await writeFile(HISTORY_FILE, '[]\n', 'utf8');
  });
}