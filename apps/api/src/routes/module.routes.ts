import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth';
import {
  getModules,
  getRoleModules,
  assignRoleModules,
  getMyActiveModules,
  toggleModule,
} from '../controllers/module.controller';

const router = Router();
router.use(authenticate);

router.get('/my-active', getMyActiveModules);
router.get('/', requireRole('admin', 'gerente'), getModules);
router.get('/role/:roleId', requireRole('admin', 'gerente'), getRoleModules);
router.post('/role/:roleId', requireRole('admin', 'gerente'), assignRoleModules);
router.post('/:code/toggle', requireRole('admin', 'gerente'), toggleModule);

export default router;
