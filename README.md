# WT2-10 — University Course Platform (Assignment 1)

**Variant 10 — University Course Platform.** Assignment 1: a plain Node.js web service that validates a list of courses, calculates the credit-weighted GPA on the AITU scale, stores every calculation in `data/history.json`, and serves an HTML form, a result page and a JSON API.

Author: Assel Yermekkyzy, 250577


## Run

```bash
npm install
npm test        
npm start       
npm run dev
```

## Endpoints

| Method | Path | Input | Success | Errors |
|---|---|---|---|---|
| `GET` | `/` | — | `200` HTML, the form | — |
| `GET` | `/style.css` | — | `200` `text/css` | — |
| `GET` | `/app.js` | — | `200` `text/javascript` | — |
| `POST` | `/calculate` | form body, `application/x-www-form-urlencoded`: repeated `name`, `credits`, `percentage` | `200` HTML result page | `400` HTML page with all errors and entered values kept; `413` if body > 10 KB |
| `GET` | `/api/calculate` | repeated `credits`, `percentage`, optional `name` in the query string | `200` JSON `{ input, result, calculatedAt }` | `400` JSON `{ error: "ValidationError", details: { "<field>": "<message>" } }` |
| `GET` | `/api/history` | `?limit=` 1–100, default 20 | `200` JSON array, newest first | `400` JSON for an invalid limit |
| `GET` | `/api/history.csv` | — | `200` `text/csv`, `Content-Disposition: attachment; filename="history.csv"` | — |
| `DELETE` | `/api/history` | — | `204`, empty body | — |
| `GET` | `/about` | — | `200` HTML with name, ID, variant, domain | — |
| any | unknown path | — | — | `404` HTML page (JSON `{ error: "NotFound", details }` for `/api/*`) |
| any | wrong method on a known path | — | — | `405` with `Allow` header (JSON `{ error: "MethodNotAllowed", details }` for `/api/*`) |

### Example: successful API call

```bash
curl "http://localhost:3000/api/calculate?credits=3&credits=4&percentage=88&percentage=92"
```


## Environment variables

| Name | Default | Meaning |
|---|---|---|
| `PORT` | `3000` | HTTP port |

## Screenshots

- `docs/screenshots/form.png` — the form page
- `docs/screenshots/form-mobile-version.png` — the form page on mobile device
- `docs/screenshots/form-filled.png` — the form page with filled data
- `docs/screenshots/result.png` — result page with letters and GPA
- `docs/screenshots/error.png` — browser HTML5 validation errors 
- `docs/screenshots/error-400.png` — server-side validation errors 
- `docs/screenshots/postman-api.png` — `GET /api/calculate` returning 200 JSON

## Decisions

1. The calculator takes a list of courses, so the form repeats the field names `credits`/`percentage`/`name` and the server reads them as arrays, which lets the form and the JSON API share one validation path.
2. AITU bands are applied as continuous lower bounds (95 → A, 90 → A−, …, 25 → FX, 0 → F), so 94.5 grades as A−; all boundaries are pinned by tests.
3. `data/history.json` holds a seed record with the author's name and ID, and all reads and writes go through one promise queue so concurrent requests cannot lose records.
4. `GET /api/calculate` appends a history record even though GET should be safe because the assignment requires it; in a real API this endpoint would be POST.
5. Credits validate as 1–10 per the variant card rather than AITU's 1–5, because the assignment says required fields may not be narrowed.