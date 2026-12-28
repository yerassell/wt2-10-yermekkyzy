# WT2-10 — University Course Platform 

**Variant 10 — University Course Platform.** 
Assignment 3: Express 5 + EJS app for managing university courses with PostgreSQL storage, JSON API, transaction, report, and Nager.Date holidays integration.

Author: Assel Yermekkyzy, 250577


## Run

```bash
npm install
cp .env.example .env
npm run db:setup      
npm start       
npm run dev
```
Three env variables are used:

- `PORT` — HTTP port, default 3000
- `DATABASE_URL` — PostgreSQL connection string (I used Neon)
- `EXTERNAL_BASE_URL` — Nager.Date base URL, default `https://date.nager.at`

## Database

```mermaid
erDiagram
    STUDENTS ||--o{ ENROLLMENTS : "enrolls in"
    COURSES  ||--o{ ENROLLMENTS : "has"
    STUDENTS }o--o{ COURSES : "M:N via enrollments"

    STUDENTS {
        uuid id PK
        varchar student_code UK "unique, >= 3 chars"
        varchar full_name ">= 2 chars"
        varchar email
        timestamptz created_at "default now()"
    }

    COURSES {
        uuid id PK
        varchar code UK "pattern ^[A-Z]{2}[0-9]{4}$"
        varchar title "search column, indexed"
        int credits "1..10"
        int trimester "1..12"
        varchar language "enum en/ru/kz"
        int capacity "1..500"
        int seats_taken "0..capacity"
        timestamptz created_at "default now()"
        timestamptz updated_at "default now()"
    }

    ENROLLMENTS {
        uuid id PK
        uuid student_id FK "ON DELETE RESTRICT"
        uuid course_id FK "ON DELETE RESTRICT"
        numeric grade_percent "0..100 or NULL"
        timestamptz created_at "default now()"
        timestamptz updated_at "default now()"
    }
```

### Relationships

- students 1:N enrollments, courses 1:N enrollments, students M:N courses via enrollments
- `UNIQUE(student_id, course_id)` — one enrollment per pair
- **ON DELETE RESTRICT** on both FKs — deleting a student/course with enrollments is blocked (PostgreSQL error 23001 → 409). It is because enrollment is historical data, so CASCADE would silently delete it.


## Schema

- `db/schema.sql` — `uuid` PKs (`gen_random_uuid()`), FKs RESTRICT, CHECKs for credits 1–10, trimester 1–12, language en/ru/kz, capacity 1–500, seats_taken ≤ capacity, grade 0–100, code pattern; UNIQUE on `code` and `(student_id, course_id)`; indexes on FK columns, `courses.title`, `courses.language`; `created_at timestamptz DEFAULT now()`.
- `db/seed.sql` — 5 students, 10 courses, 7 enrollments, and student `AS250577` is the author.
- `npm run db:setup` executes both files against `DATABASE_URL`.

## Why pg
I used `node-postgres` (`pg`) with parameterized `$1, $2` queries. For this many simple queries an ORM adds layers I would need to justify. SQL is visible, so at defense I can show the exact query and the parameters. Column names for `ORDER BY` come from a small whitelist map, because identifiers cannot be parameterized in SQL.

## Endpoints

| Method | Path | Success | Errors |
|---|---|---|---|
| GET | `/api/courses` | 200 `{ data, meta }` | 400 |
| GET | `/api/courses/:id` | 200 with `enrollments` | 400, 404 |
| GET | `/api/courses/:id?include=external` | 200 with `external` block | 400, 404, 502, 504 |
| POST | `/api/courses` | 201 + `Location` | 400, 409 |
| PUT | `/api/courses/:id` | 200 | 400, 404, 409 |
| DELETE | `/api/courses/:id` | 204 | 404, 409 |
| GET | `/api/courses/:id/enrollments` | 200 array | 404 |
| POST | `/api/courses/:id/enrollments` | 201 | 400, 404, 409 |
| GET | `/api/reports/course-enrollment-stats` | 200 | 400 |
| GET | `/api/external/holidays` | 200 | 400, 404, 502, 504 |

## Enrollment transaction

`POST /api/courses/:id/enrollments` in `models/enrollments.repository.js`:

1. `BEGIN`
2. `SELECT capacity, seats_taken FROM courses WHERE id = $1 FOR UPDATE` — locks the course row so no other request can read-modify-write it at the same time
3. If `seats_taken >= capacity` → `ROLLBACK` → 409 "Course is full"
4. `INSERT INTO enrollments ... RETURNING ...`
5. `UPDATE courses SET seats_taken = seats_taken + 1, updated_at = now() WHERE id = $1`
6. `COMMIT`

## Report 

`GET /api/reports/course-enrollment-stats` uses a LEFT JOIN so courses with zero enrollments still show up:

```sql
SELECT
  c.id, c.code, c.title, c.capacity,
  c.seats_taken AS "seatsTaken",
  COUNT(e.id)::int AS "enrollmentsCount",
  ROUND(AVG(e.grade_percent), 2)::float AS "avgGradePercent",
  MIN(e.grade_percent)::float AS "minGradePercent",
  MAX(e.grade_percent)::float AS "maxGradePercent"
FROM courses c
LEFT JOIN enrollments e ON e.course_id = c.id
  AND ($1::timestamptz IS NULL OR e.created_at >= $1)
  AND ($2::timestamptz IS NULL OR e.created_at <= $2)
GROUP BY c.id
ORDER BY "enrollmentsCount" DESC, c.code ASC
```

## External API — Nager.Date

`services/nager.client.js` uses global `fetch`:

- `AbortSignal.timeout(5000)` — if the API doesn't answer in 5 seconds, we return 504
- `response.ok` checked: 5xx or invalid JSON returns 502; 404 or empty result returns 404; invalid input 400 before calling the API
- Base URL from `EXTERNAL_BASE_URL` in `.env`
- In-memory `Map` cache with a 10-minute TTL — the second call for the same key is served from memory
- Returns only 7 fields per holiday: `date`, `localName`, `name`, `countryCode`, `global`, `types`, `daysUntil`

Enrichment on read: `GET /api/courses/:id?include=external` maps course `language` to a country (en → US, ru → RU, kz → KZ), fetches the current year's holidays, and adds `external: { source, year, country, count, nextHoliday }` to the response.

## Postman

`postman/course-platform.postman_collection.json` and `postman/course-platform.postman_environment.json`:

1. Import both files
2. Select environment "Course Platform - Local"
3. Run collection
4. For 502/504 test: set `EXTERNAL_BASE_URL` in `.env` to wrong host, restart server, set Postman env var `externalUpstreamBroken=true`, run request 10, and then revert.


## Decisions

1. Data layer: `pg` with parameterized queries; column names for `ORDER BY` come from a whitelist (`SORT_COLUMNS`) because identifiers cannot be parameterized.
2. `ON DELETE RESTRICT` — enrollment history must not be silently lost; `CASCADE` would be wrong. Delete of a referenced course returns 409 (`23001` mapped in the error handler).
3. Enrollment is a transaction (`SELECT … FOR UPDATE` on the course row) — prevents overselling when concurrent requests arrive; the capacity check + insert + seats_taken increment are atomic.
4. External API (Nager.Date) is called server-side; the browser never contacts Nager. 10-minute in-memory cache; timeout 5 s; error mapping 400/404/502/504.