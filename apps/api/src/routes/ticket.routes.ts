import { Router } from 'express';
import {
  getBarTickets,
  getKitchenTickets,
  getCashTickets,
  getByQrToken,
  deliverItem,
  deliverOrderByQr,
} from '../controllers/ticket.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

// Tickets por zona de entrega
router.get('/barra', getBarTickets);
router.get('/cocina', getKitchenTickets);
router.get('/caja', getCashTickets);

// QR lookup y entrega
router.get('/qr/:token', getByQrToken);
router.patch('/item/:itemId/entregar', deliverItem);
router.patch('/qr/:token/entregar', deliverOrderByQr);

export default router;
