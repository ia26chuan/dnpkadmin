import { Router } from 'express';
import { getDashboard, getSalesChart } from '../controllers/dashboard.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/', getDashboard);
router.get('/chart', getSalesChart);

export default router;
