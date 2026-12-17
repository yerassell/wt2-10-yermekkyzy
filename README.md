# WT2-10 — University Course Platform 

**Variant 10 — University Course Platform.** 
Assignment 2: Express 5 + EJS application for managing university courses (CRUD, search/filter/sort, JSON API) with the A1 GPA calculator
kept as a feature.

Author: Assel Yermekkyzy, 250577


## Run

```bash
npm install
npm test        
npm start       
npm run dev
```

## Pages

| Method | Path | Purpose |
|---|---|---|
| GET | `/` | Home |
| GET | `/about` | Author, ID, variant, domain |
| GET | `/courses` | List with `?q=&language=&sort=&order=` |
| GET | `/courses/new` | New course form |
| POST | `/courses` | Create → 303 to `/courses/:id?msg=created`; 400 form; 409 duplicate code |
| GET | `/courses/:id` | Details |
| GET | `/courses/:id/edit` | Edit form |
| POST | `/courses/:id` | Update → 303 to `/courses/:id?msg=updated`; 400/404/409 |
| POST | `/courses/:id/delete` | Delete → 303 to `/courses?msg=deleted` |
| GET | `/calculator` | A1 GPA calculator as EJS view |


## JSON API

| Method | Path | Success | Errors |
|---|---|---|---|
| GET | `/api/courses` | 200 array; same `q`, `language`, `sort`, `order` as the list | 400 `{ error, message, details }` |
| GET | `/api/courses/:id` | 200 object | 404 `{ "error": "NotFound", "message": "…" }` |
| GET | `/api/calculate` | 200 `{ input, result, calculatedAt }` | 400 `{ "error": "ValidationError", "details": … }` |


## Business rule

`code` is unique. Creating or updating a course with an existing `code` returns
**409 Conflict** with `details.code = "Course code already exists"` shown under
the field. This is enforced in `services/courses.service.js`.
```


## Environment variables

| Name | Default | Meaning |
|---|---|---|
| `PORT` | `3000` | HTTP port |

## Screenshots

- `docs/screenshots/a2/a2-list.png` - the filtered list of courses
- `docs/screenshots/a2/a2-form-errors.png` - the form with errors
- `docs/screenshots/a2/a2-details.png` - detailed information about specific course
- `docs/screenshots/a2/a2-404.png` - page not found error
- `docs/screenshots/a2/a2-xss-test.png` - <script> test
- `docs/screenshots/a2/a2-calculator.png` - calculator results

## Decisions

1. Resource `courses` with fields from the variant card with `id`, `createdAt`, `updatedAt`.
2. Business rule: unique `code` returns 409 Conflict, which is checked in the service via `findByCode`.
3. List filter is `language` (enum) and search is over `code` and `title`, case-insensitive; sortable fields `title`, `credits`, `trimester`, `capacity`.
4. Errors carry a semantic `code`. HTTP status mapping happens only in the error handler middleware, so services stay HTTP-free.
5. Failed form POSTs re-render `courses/form` with typed values and per-field errors. Successful POSTs redirect 303 with `?msg=` (Post/Redirect/Get).
6. A1 calculator uses a GET form. Its data comes in the query string, so the URL is shareable. `lib/calculator.js` and its tests stay unchanged.