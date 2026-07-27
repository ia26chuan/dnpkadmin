import { Router } from 'express';
import { register, login, me, loginWithPin, getUsersForPinLogin } from '../controllers/auth.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.post('/login-pin', loginWithPin);
router.get('/pin-users', getUsersForPinLogin);
router.get('/me', authenticate, me);

export default router;
