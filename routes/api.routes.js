import { Router } from 'express';
import * as controller from '../controllers/courses.controller.js';
import { loadCourse } from '../middlewares/load-course.js';

const router = Router();

router.get('/courses', controller.listApi);
router.get('/courses/:id', loadCourse, controller.showApi);

export default router;