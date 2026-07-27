import { Router } from 'express';
import {
  getPaymentMethods,
  createPaymentMethod,
  createPayment,
  getOrderPayments,
  refundPayment,
} from '../controllers/payment.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/methods', getPaymentMethods);
router.post('/methods', createPaymentMethod);
router.post('/', createPayment);
router.get('/order/:orderId', getOrderPayments);
router.post('/:id/refund', refundPayment);

export default router;
