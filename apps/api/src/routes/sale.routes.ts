import { Router } from 'express';
import { createSale, getSaleTickets } from '../controllers/sale.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.post('/', createSale);
router.get('/:id/tickets', getSaleTickets);

export default router;
