import { Router } from 'express';
import * as controller from '../controllers/courses.controller.js';
import * as enrollmentsController from '../controllers/enrollments.controller.js';
import { loadCourse } from '../middlewares/load-course.js';
import { validate } from '../middlewares/validate.js';
import { courseSchema, enrollmentSchema } from '../lib/schemas.js';
import * as reportsController from '../controllers/reports.controller.js';
import * as externalController from '../controllers/external.controller.js';

const router = Router();

router.get('/courses', controller.listApi);
router.post('/courses', validate(courseSchema), controller.createApi);

router.get('/courses/:id', loadCourse, controller.showApi);
router.put('/courses/:id', loadCourse, validate(courseSchema), controller.updateApi);
router.delete('/courses/:id', loadCourse, controller.removeApi);

router.get('/courses/:id/enrollments', loadCourse, enrollmentsController.listByCourse);
router.post(
  '/courses/:id/enrollments',
  loadCourse,
  validate(enrollmentSchema),
  enrollmentsController.create,
);
router.get('/reports/course-enrollment-stats', reportsController.courseEnrollmentStats);
router.get('/external/holidays', externalController.publicHolidays);

export default router;