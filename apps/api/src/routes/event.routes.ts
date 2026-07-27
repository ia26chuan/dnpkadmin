import { Router } from 'express';
import {
  getEvents,
  getEvent,
  createEvent,
  updateEvent,
  deleteEvent,
  publishEvent,
  cancelEvent,
  getEventTickets,
  createTicket,
  checkInTicket,
  cancelTicket,
  getEventMetrics,
  getEventProducts,
  addEventProduct,
  removeEventProduct,
} from '../controllers/event.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/', getEvents);
router.get('/:id', getEvent);
router.post('/', createEvent);
router.put('/:id', updateEvent);
router.delete('/:id', deleteEvent);
router.patch('/:id/publish', publishEvent);
router.patch('/:id/cancel', cancelEvent);

router.get('/:id/tickets', getEventTickets);
router.post('/:id/tickets', createTicket);
router.patch('/tickets/:id/checkin', checkInTicket);
router.patch('/tickets/:id/cancel', cancelTicket);

router.get('/:id/metrics', getEventMetrics);

router.get('/:id/products', getEventProducts);
router.post('/:id/products', addEventProduct);
router.delete('/:id/products/:productId', removeEventProduct);

export default router;
