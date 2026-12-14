export function sendText(res, status, text, contentType, headers = {}) {
  const body = Buffer.from(text, 'utf8');
  res.writeHead(status, {
    'Content-Type': contentType,
    'Content-Length': body.length,
    ...headers,
  });
  res.end(body);
}

export function sendHtml(res, status, html, headers = {}) {
  sendText(res, status, html, 'text/html; charset=utf-8', headers);
}

export function sendJson(res, status, data, headers = {}) {
  sendText(res, status, JSON.stringify(data), 'application/json; charset=utf-8', headers);
}

export function readBody(req, limit = 10 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let settled = false;

    const fail = (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    };

    req.on('data', (chunk) => {
      if (settled) return;
      size += chunk.length;
      if (size > limit) {
        chunks.length = 0;
        const err = new Error('Request body is too large');
        err.code = 'PAYLOAD_TOO_LARGE';
        fail(err);
        return; 
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (settled) return;
      settled = true;
      resolve(Buffer.concat(chunks));
    });

    req.on('error', fail);
  });
}

export function searchParamsToArrays(searchParams) {
  const out = {};
  for (const [key, value] of searchParams) {
    if (!out[key]) out[key] = [];
    out[key].push(value);
  }
  return out;
}

export function parseQuery(url) {
  return searchParamsToArrays(url.searchParams);
}

export function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}