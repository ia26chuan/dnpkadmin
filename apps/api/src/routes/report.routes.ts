import { Router } from 'express';
import {
  getSalesReport,
  getProductsReport,
  getExpensesReport,
  getStockReport,
} from '../controllers/report.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/sales', getSalesReport);
router.get('/products', getProductsReport);
router.get('/expenses', getExpensesReport);
router.get('/stock', getStockReport);

export default router;
