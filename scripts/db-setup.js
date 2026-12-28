import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is not set. Create .env from .env.example');
  process.exit(1);
}

const schemaSql = await readFile(path.join(ROOT, 'db', 'schema.sql'), 'utf8');
const seedSql = await readFile(path.join(ROOT, 'db', 'seed.sql'), 'utf8');

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });

try {
  await client.connect();
  console.log('Connected to database');
  await client.query(schemaSql);
  console.log('Schema applied');
  await client.query(seedSql);
  console.log('Seed data inserted');
} catch (err) {
  console.error('db:setup failed:', err.message);
  process.exitCode = 1;
} finally {
  await client.end();
}