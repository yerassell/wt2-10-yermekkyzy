import { Router } from 'express';
import * as controller from '../controllers/calculator.controller.js';

const router = Router();

router.get('/calculator', controller.show);
router.get('/api/calculate', controller.apiCalculate);

export default router;