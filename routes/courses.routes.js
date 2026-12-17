import { Router } from 'express';
import * as controller from '../controllers/courses.controller.js';
import { loadCourse } from '../middlewares/load-course.js';
import { validate } from '../middlewares/validate.js';
import { courseSchema } from '../lib/schemas.js';

const router = Router();

router.get('/', controller.list);
router.get('/new', controller.newForm);
router.post('/', validate(courseSchema), controller.create);
router.get('/:id', loadCourse, controller.show);
router.get('/:id/edit', loadCourse, controller.editForm);
router.post('/:id', loadCourse, validate(courseSchema), controller.update);
router.post('/:id/delete', loadCourse, controller.remove);

export default router;