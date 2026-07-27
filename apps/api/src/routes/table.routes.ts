import { Router } from 'express';
import {
  getRooms,
  createRoom,
  updateRoom,
  deleteRoom,
  getTables,
  getTable,
  createTable,
  updateTable,
  deleteTable,
  updateTableStatus,
  transferTableOrder,
} from '../controllers/table.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

// Rooms
router.get('/rooms', getRooms);
router.post('/rooms', createRoom);
router.put('/rooms/:id', updateRoom);
router.delete('/rooms/:id', deleteRoom);

// Tables
router.get('/', getTables);
router.get('/:id', getTable);
router.post('/', createTable);
router.put('/:id', updateTable);
router.delete('/:id', deleteTable);
router.patch('/:id/status', updateTableStatus);

// Transfer
router.post('/transfer', transferTableOrder);

export default router;
