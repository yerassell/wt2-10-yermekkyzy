import { pool } from '../lib/db.js';

export async function courseEnrollmentStats({ from = null, to = null } = {}) {
  const result = await pool.query(
    `SELECT
       c.id,
       c.code,
       c.title,
       c.capacity,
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
     ORDER BY "enrollmentsCount" DESC, c.code ASC`,
    [from, to],
  );
  return result.rows;
}