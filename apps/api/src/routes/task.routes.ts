import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth';
import {
  getMyTasks,
  toggleTask,
  getMyHistory,
  getTaskGroups,
  createTaskGroup,
  updateTaskGroup,
  deleteTaskGroup,
  getGroupTasks,
  createTask,
  updateTask,
  deleteTask,
  getMonitor,
  getMonitorByDate,
  getEmployees,
  resetUserTasks,
  assignGroup,
} from '../controllers/task.controller';

const router = Router();
router.use(authenticate);

// Employee routes
router.get('/today', getMyTasks);
router.post('/:id/toggle', toggleTask);
router.get('/history', getMyHistory);

// Admin/Gerente routes - groups
router.get('/groups', requireRole('admin', 'gerente'), getTaskGroups);
router.post('/groups', requireRole('admin', 'gerente'), createTaskGroup);
router.put('/groups/:id', requireRole('admin', 'gerente'), updateTaskGroup);
router.delete('/groups/:id', requireRole('admin', 'gerente'), deleteTaskGroup);

// Admin/Gerente routes - tasks within groups
router.get('/groups/:groupId/tasks', requireRole('admin', 'gerente'), getGroupTasks);
router.post('/groups/:groupId/tasks', requireRole('admin', 'gerente'), createTask);

// Admin/Gerente routes - individual tasks
router.put('/:id', requireRole('admin', 'gerente'), updateTask);
router.delete('/:id', requireRole('admin', 'gerente'), deleteTask);

// Admin/Gerente routes - monitor
router.get('/monitor', requireRole('admin', 'gerente'), getMonitor);
router.get('/monitor/:date', requireRole('admin', 'gerente'), getMonitorByDate);
router.get('/employees', requireRole('admin', 'gerente'), getEmployees);
router.post('/reset/:userId', requireRole('admin', 'gerente'), resetUserTasks);
router.put('/assign/:userId', requireRole('admin', 'gerente'), assignGroup);

export default router;
