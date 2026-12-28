import { pool } from '../lib/db.js';

const COURSE_COLUMNS = `
  id,
  code,
  title,
  credits,
  trimester,
  language,
  capacity,
  seats_taken AS "seatsTaken",
  created_at AS "createdAt",
  updated_at AS "updatedAt"
`;

const SORT_COLUMNS = {
  title: 'title',
  credits: 'credits',
  trimester: 'trimester',
  capacity: 'capacity',
};

export async function list({ q, language, sort, order, page = null, limit = null } = {}) {
  const column = SORT_COLUMNS[sort] ?? 'title';
  const direction = order === 'desc' ? 'DESC' : 'ASC';

  const where = [];
  const params = [];

  if (q !== undefined && q !== null && String(q).trim() !== '') {
    params.push(`%${String(q).trim()}%`);
    where.push(`(code ILIKE $${params.length} OR title ILIKE $${params.length})`);
  }
  if (language !== undefined && language !== null && language !== '') {
    params.push(language);
    where.push(`language = $${params.length}`);
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';

  const countResult = await pool.query(
    `SELECT COUNT(*)::int AS total FROM courses ${whereSql}`,
    params,
  );
  const total = countResult.rows[0].total;

  const rowParams = [...params];
  let sql = `SELECT ${COURSE_COLUMNS} FROM courses ${whereSql} ORDER BY ${column} ${direction}, id ASC`;

  if (page !== null && limit !== null) {
    rowParams.push(limit);
    sql += ` LIMIT $${rowParams.length}`;
    rowParams.push((page - 1) * limit);
    sql += ` OFFSET $${rowParams.length}`;
  }

  const rowsResult = await pool.query(sql, rowParams);
  return { rows: rowsResult.rows, total };
}

export async function findAll() {
  const { rows } = await list({});
  return rows;
}

export async function findById(id) {
  const result = await pool.query(
    `SELECT ${COURSE_COLUMNS} FROM courses WHERE id = $1`,
    [id],
  );
  return result.rows[0] ?? null;
}

export async function findByCode(code) {
  const result = await pool.query(
    `SELECT ${COURSE_COLUMNS} FROM courses WHERE code = $1`,
    [code],
  );
  return result.rows[0] ?? null;
}

export async function create(record) {
  const result = await pool.query(
    `INSERT INTO courses (code, title, credits, trimester, language, capacity)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING ${COURSE_COLUMNS}`,
    [
      record.code,
      record.title,
      record.credits,
      record.trimester,
      record.language,
      record.capacity,
    ],
  );
  return result.rows[0];
}

export async function update(id, patch) {
  const result = await pool.query(
    `UPDATE courses
     SET code = $2,
         title = $3,
         credits = $4,
         trimester = $5,
         language = $6,
         capacity = $7,
         updated_at = now()
     WHERE id = $1
     RETURNING ${COURSE_COLUMNS}`,
    [id, patch.code, patch.title, patch.credits, patch.trimester, patch.language, patch.capacity],
  );
  return result.rows[0] ?? null;
}

export async function remove(id) {
  const result = await pool.query(
    `DELETE FROM courses WHERE id = $1 RETURNING id`,
    [id],
  );
  return result.rowCount > 0;
}

export async function findWithEnrollments(id) {
  const result = await pool.query(
    `SELECT
       c.id,
       c.code,
       c.title,
       c.credits,
       c.trimester,
       c.language,
       c.capacity,
       c.seats_taken AS "seatsTaken",
       c.created_at AS "createdAt",
       c.updated_at AS "updatedAt",
       COALESCE(
         json_agg(
           json_build_object(
             'id', e.id,
             'studentId', e.student_id,
             'studentName', s.full_name,
             'gradePercent', e.grade_percent,
             'createdAt', e.created_at,
             'updatedAt', e.updated_at
           )
           ORDER BY e.created_at
         ) FILTER (WHERE e.id IS NOT NULL),
         '[]'::json
       ) AS enrollments
     FROM courses c
     LEFT JOIN enrollments e ON e.course_id = c.id
     LEFT JOIN students s ON s.id = e.student_id
     WHERE c.id = $1
     GROUP BY c.id`,
    [id],
  );
  return result.rows[0] ?? null;
}