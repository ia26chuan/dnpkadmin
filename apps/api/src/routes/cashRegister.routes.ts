import { Router } from 'express';
import {
  getCashRegisters,
  openCashRegister,
  closeCashRegister,
  getCashMovements,
  createCashMovement,
} from '../controllers/cashRegister.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/', getCashRegisters);
router.post('/open', openCashRegister);
router.post('/close', closeCashRegister);
router.get('/:cashRegisterId/movements', getCashMovements);
router.post('/movements', createCashMovement);

export default router;
