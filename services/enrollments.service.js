import * as repo from '../models/enrollments.repository.js';

export function listByCourse(courseId) {
  return repo.listByCourse(courseId);
}

export function enroll(courseId, studentId, gradePercent) {
  return repo.enroll(courseId, studentId, gradePercent);
}