import { Router } from 'express';
import { getUsers, getUser, createUser, updateUser, deleteUser, getRoles, createRole, updateRole, deleteRole } from '../controllers/user.controller';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/roles', requireRole('admin', 'gerente'), getRoles);
router.post('/roles', requireRole('admin'), createRole);
router.put('/roles/:id', requireRole('admin'), updateRole);
router.delete('/roles/:id', requireRole('admin'), deleteRole);

router.get('/', requireRole('admin', 'gerente'), getUsers);
router.get('/:id', requireRole('admin', 'gerente'), getUser);
router.post('/', requireRole('admin'), createUser);
router.put('/:id', requireRole('admin'), updateUser);
router.delete('/:id', requireRole('admin'), deleteUser);

export default router;
