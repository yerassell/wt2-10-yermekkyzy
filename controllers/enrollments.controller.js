import * as enrollmentsService from '../services/enrollments.service.js';

export async function listByCourse(req, res) {
  const enrollments = await enrollmentsService.listByCourse(req.course.id);
  res.json(enrollments);
}

export async function create(req, res) {
  const enrollment = await enrollmentsService.enroll(
    req.course.id,
    req.validated.student_id,
    req.validated.grade_percent ?? null,
  );
  res.status(201).json(enrollment);
}