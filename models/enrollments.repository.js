import { pool } from '../lib/db.js';
import { conflictError, notFoundError } from '../lib/errors.js';

const ENROLLMENT_COLUMNS = `
  id,
  student_id AS "studentId",
  course_id AS "courseId",
  grade_percent AS "gradePercent",
  created_at AS "createdAt",
  updated_at AS "updatedAt"
`;

export async function listByCourse(courseId) {
  const result = await pool.query(
    `SELECT ${ENROLLMENT_COLUMNS}
     FROM enrollments
     WHERE course_id = $1
     ORDER BY created_at DESC`,
    [courseId],
  );
  return result.rows;
}

export async function enroll(courseId, studentId, gradePercent) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const courseResult = await client.query(
      `SELECT id, capacity, seats_taken
       FROM courses
       WHERE id = $1
       FOR UPDATE`,
      [courseId],
    );
    const course = courseResult.rows[0];
    if (!course) {
      throw notFoundError('Course not found');
    }
    if (course.seats_taken >= course.capacity) {
      throw conflictError('Course is full', { _form: 'Course is full' });
    }

    const enrollmentResult = await client.query(
      `INSERT INTO enrollments (student_id, course_id, grade_percent)
       VALUES ($1, $2, $3)
       RETURNING ${ENROLLMENT_COLUMNS}`,
      [studentId, courseId, gradePercent ?? null],
    );

    await client.query(
      `UPDATE courses
       SET seats_taken = seats_taken + 1, updated_at = now()
       WHERE id = $1`,
      [courseId],
    );

    await client.query('COMMIT');
    return enrollmentResult.rows[0];
  } catch (err) {
    try {
      await client.query('ROLLBACK');
    } catch {

    }
    throw err;
  } finally {
    client.release();
  }
}