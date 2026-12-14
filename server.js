import http from 'node:http';
import crypto from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { calculateGPA } from './lib/calculator.js';
import { validateCalculation } from './lib/validate.js';
import * as storage from './lib/storage.js';
import {
  sendHtml,
  sendJson,
  sendText,
  readBody,
  parseQuery,
  searchParamsToArrays,
  escapeHtml,
} from './lib/http-utils.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');

const STUDENT = {
  fullName: 'Assel Yermekkyzy',
  studentId: '250577',
  variant: 10,
  domain: 'University Course Platform',
};

const MAX_BODY_BYTES = 10 * 1024;
const PORT = Number(process.env.PORT) || 3000;
const FORM_SCRIPT = '<script type="module" src="/app.js"></script>';

function isApiPath(pathname) {
  return pathname === '/api' || pathname.startsWith('/api/');
}

function footerHtml() {
  return `<footer>${escapeHtml(STUDENT.fullName)} — ${escapeHtml(STUDENT.studentId)} — Variant ${STUDENT.variant}</footer>`;
}

function layout({ title, body, script = '' }) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <link rel="stylesheet" href="/style.css">
</head>
<body>
  <main>
${body}
  </main>
  ${footerHtml()}
  ${script}
</body>
</html>`;
}

function courseRowHtml(row = {}, index = 0, errors = {}) {
  const name = escapeHtml(row.name ?? '');
  const credits = escapeHtml(row.credits ?? '');
  const percentage = escapeHtml(row.percentage ?? '');
  const nameError = errors[`name[${index}]`];
  const creditsError = errors[`credits[${index}]`];
  const percentageError = errors[`percentage[${index}]`];
  return `
        <div class="course-row">
          <label>Course name (optional)
            <input name="name" type="text" maxlength="60" value="${name}" placeholder="e.g. Web Technologies 2">
            ${nameError ? `<span class="field-error">${escapeHtml(nameError)}</span>` : ''}
          </label>
          <label>Credits (1-10)
            <input name="credits" type="number" min="1" max="10" step="1" required value="${credits}">
            ${creditsError ? `<span class="field-error">${escapeHtml(creditsError)}</span>` : ''}
          </label>
          <label>Percentage (0-100)
            <input name="percentage" type="number" min="0" max="100" step="0.01" required value="${percentage}">
            ${percentageError ? `<span class="field-error">${escapeHtml(percentageError)}</span>` : ''}
          </label>
          <button type="button" class="remove-row" aria-label="Remove course ${index + 1}">Remove</button>
        </div>`;
}

function formPage({ rows, errors = {}, message = 'Please fix the following:' }) {
  const errorList = Object.entries(errors)
    .map(([field, text]) => `<li><code>${escapeHtml(field)}</code>: ${escapeHtml(text)}</li>`)
    .join('');
  const summary = errorList
    ? `<div class="error-summary" role="alert"><p>${escapeHtml(message)}</p><ul>${errorList}</ul></div>`
    : '';
  const rowsHtml = rows.map((row, index) => courseRowHtml(row, index, errors)).join('');

  const body = `
    <h1>GPA calculator — AITU scale</h1>
    <p class="lead">Enter your courses. The server maps each percentage to a letter and computes the credit-weighted GPA.</p>
    ${summary}
    <form id="gpa-form" action="/calculate" method="post">
      <div id="rows">${rowsHtml}
      </div>
      <div class="form-actions">
        <button type="button" id="add-row">Add course</button>
        <button type="submit">Calculate GPA</button>
      </div>
    </form>
    <template id="row-template">${courseRowHtml({}, 0, {})}</template>
    <p class="hint">Raw data: <a href="/api/history">/api/history</a> · <a href="/about">About</a></p>`;

  return layout({ title: 'GPA calculator — Variant 10', body, script: FORM_SCRIPT });
}

function letterGroup(letter) {
  if (letter.startsWith('A')) return 'letter-a';
  if (letter.startsWith('B')) return 'letter-b';
  if (letter.startsWith('C')) return 'letter-c';
  if (letter.startsWith('D')) return 'letter-d';
  return 'letter-f';
}

function formatDate(iso) {
  return `${iso.slice(0, 16).replace('T', ' ')} UTC`;
}

function resultPage({ record, history }) {
  const courseRows = record.result.courses
    .map((course, index) => `
          <tr>
            <td>${escapeHtml(course.name || `Course ${index + 1}`)}</td>
            <td>${course.credits}</td>
            <td>${course.percentage}</td>
            <td><span class="letter ${letterGroup(course.letter)}">${escapeHtml(course.letter)}</span></td>
            <td>${course.gpaPoints.toFixed(2)}</td>
          </tr>`)
    .join('');

  const historyItems = history
    .slice(-10)
    .reverse()
    .map((entry) => `<li>${escapeHtml(formatDate(entry.createdAt))} — GPA ${entry.result.gpa.toFixed(2)} (${entry.input.courses.length} course${entry.input.courses.length === 1 ? '' : 's'})</li>`)
    .join('');

  const body = `
    <h1>Result</h1>
    <p class="gpa">Credit-weighted GPA: <strong>${record.result.gpa.toFixed(2)}</strong>
      <span class="muted">over ${record.result.totalCredits} credits</span></p>
    <table class="result-table">
      <thead>
        <tr><th>Course</th><th>Credits</th><th>%</th><th>Letter</th><th>Points</th></tr>
      </thead>
      <tbody>${courseRows}
      </tbody>
    </table>
    <p><a class="button" href="/">Calculate again</a></p>
    <h2>Last 10 calculations</h2>
    <ul class="history">${historyItems || '<li>No calculations yet.</li>'}</ul>
    <p class="hint">Full history: <a href="/api/history">/api/history</a> · <a href="/api/history.csv">CSV</a></p>`;

  return layout({ title: 'GPA result — Variant 10', body });
}

function aboutPage() {
  const body = `
    <h1>About</h1>
    <p>Web Technologies 2, Assignment 1 — a plain Node.js HTTP server without frameworks or dependencies.</p>
    <dl class="facts">
      <dt>Student</dt><dd>${escapeHtml(STUDENT.fullName)}</dd>
      <dt>Student ID</dt><dd>${escapeHtml(STUDENT.studentId)}</dd>
      <dt>Variant</dt><dd>${STUDENT.variant} — ${escapeHtml(STUDENT.domain)}</dd>
      <dt>Calculator</dt><dd>Credit-weighted GPA on the AITU scale</dd>
      <dt>Stack</dt><dd>Node.js ${process.version}, built-in <code>http</code> module, JSON-file storage</dd>
    </dl>
    <p><a href="/">Back to the calculator</a></p>`;
  return layout({ title: 'About — Variant 10', body });
}

function errorPage(title, message) {
  return layout({
    title,
    body: `
    <h1>${escapeHtml(title)}</h1>
    <p>${escapeHtml(message)}</p>
    <p><a href="/">Back to the calculator</a></p>`,
  });
}
// ---------- Handlers ----------

async function serveIndex(req, res) {
  const html = await readFile(path.join(PUBLIC_DIR, 'index.html'), 'utf8');
  sendText(res, 200, html, 'text/html; charset=utf-8');
}

async function serveStyle(req, res) {
  const css = await readFile(path.join(PUBLIC_DIR, 'style.css'), 'utf8');
  sendText(res, 200, css, 'text/css; charset=utf-8');
}

async function serveApp(req, res) {
  const js = await readFile(path.join(PUBLIC_DIR, 'app.js'), 'utf8');
  sendText(res, 200, js, 'text/javascript; charset=utf-8');
}

async function serveAbout(req, res) {
  sendHtml(res, 200, aboutPage());
}

async function calculateAndStore(input) {
  const result = calculateGPA(input.courses);
  const record = {
    id: crypto.randomUUID(),
    input,
    result,
    createdAt: new Date().toISOString(),
  };
  await storage.append(record);
  return record;
}

async function handleCalculateForm(req, res) {
  let body;
  try {
    body = await readBody(req, MAX_BODY_BYTES);
  } catch (err) {
    if (err.code === 'PAYLOAD_TOO_LARGE') {
      return sendHtml(res, 413, errorPage('413 — Payload too large', 'The form data is larger than 10 KB.'));
    }
    throw err;
  }

  const raw = searchParamsToArrays(new URLSearchParams(body.toString('utf8')));
  const { ok, values, errors, rows } = validateCalculation(raw);

  if (!ok) {
    return sendHtml(res, 400, formPage({ rows, errors }));
  }

  const record = await calculateAndStore(values);
  const history = await storage.readAll();
  sendHtml(res, 200, resultPage({ record, history }));
}

async function handleCalculateApi(req, res, url) {
  const raw = parseQuery(url);
  const { ok, values, errors } = validateCalculation(raw);

  if (!ok) {
    return sendJson(res, 400, { error: 'ValidationError', details: errors });
  }

  const record = await calculateAndStore(values);
  sendJson(res, 200, {
    input: record.input,
    result: record.result,
    calculatedAt: record.createdAt,
  });
}

async function handleHistory(req, res, url) {
  const limitParam = url.searchParams.get('limit');
  let limit = 20;

  if (limitParam !== null) {
    if (!/^\d+$/.test(limitParam) || Number(limitParam) < 1 || Number(limitParam) > 100) {
      return sendJson(res, 400, {
        error: 'ValidationError',
        details: { limit: 'limit must be a whole number between 1 and 100' },
      });
    }
    limit = Number(limitParam);
  }

  const all = await storage.readAll();
  sendJson(res, 200, [...all].reverse().slice(0, limit));
}

async function handleHistoryCsv(req, res) {
  const all = await storage.readAll();
  const lines = ['id,createdAt,courses,gpa'];
  for (const entry of [...all].reverse()) {
    lines.push([entry.id, entry.createdAt, entry.input.courses.length, entry.result.gpa].join(','));
  }
  const body = Buffer.from(`${lines.join('\n')}\n`, 'utf8');
  res.writeHead(200, {
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': 'attachment; filename="history.csv"',
    'Content-Length': body.length,
  });
  res.end(body);
}

async function handleHistoryDelete(req, res) {
  await storage.clear();
  res.writeHead(204);
  res.end();
}

// ---------- Routing ----------

const routes = new Map([
  ['GET /', serveIndex],
  ['GET /style.css', serveStyle],
  ['GET /app.js', serveApp],
  ['GET /about', serveAbout],
  ['POST /calculate', handleCalculateForm],
  ['GET /api/calculate', handleCalculateApi],
  ['GET /api/history', handleHistory],
  ['GET /api/history.csv', handleHistoryCsv],
  ['DELETE /api/history', handleHistoryDelete],
]);

const server = http.createServer(async (req, res) => {
  const startedAt = performance.now();
  const url = new URL(req.url, 'http://localhost');

  res.on('finish', () => {
    const durationMs = (performance.now() - startedAt).toFixed(1);
    console.log(`${new Date().toISOString()} ${req.method} ${url.pathname} ${res.statusCode} ${durationMs}ms`);
  });

  let pathname = url.pathname;
  if (pathname.length > 1 && pathname.endsWith('/')) pathname = pathname.slice(0, -1);

  try {
    const handler = routes.get(`${req.method} ${pathname}`);
    if (handler) {
      await handler(req, res, url);
      return;
    }

    const allowed = [...routes.keys()]
      .filter((key) => key.endsWith(` ${pathname}`))
      .map((key) => key.split(' ')[0]);

    if (allowed.length > 0) {
      const message = `Method ${req.method} is not allowed for ${pathname}`;
      const headers = { Allow: allowed.join(', ') };
      return isApiPath(pathname)
        ? sendJson(res, 405, { error: 'MethodNotAllowed', details: { message } }, headers)
        : sendHtml(res, 405, errorPage('405 — Method not allowed', message), headers);
    }

    const message = `No route for ${req.method} ${pathname}`;
    return isApiPath(pathname)
      ? sendJson(res, 404, { error: 'NotFound', details: { message } })
      : sendHtml(res, 404, errorPage('404 — Page not found', message));
  } catch (err) {
    console.error(`${req.method} ${pathname} failed:`, err);
    if (res.headersSent) {
      res.end();
      return;
    }
    const message = 'Something went wrong on the server';
    return isApiPath(pathname)
      ? sendJson(res, 500, { error: 'ServerError', details: { message } })
      : sendHtml(res, 500, errorPage('500 — Server error', message));
  }
});

server.listen(PORT, () => {
  console.log(`GPA calculator listening on http://localhost:${PORT}`);
});