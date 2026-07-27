import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth';
import {
  getConfig,
  createOrUpdateConfig,
  getTiers,
  createTier,
  updateTier,
  deleteTier,
  getRewards,
  createReward,
  updateReward,
  deleteReward,
  getClientPoints,
  addPoints,
  redeemPoints,
  adjustPoints,
  getStats,
} from '../controllers/loyalty.controller';

const router = Router();
router.use(authenticate);

// Config
router.get('/config', getConfig);
router.post('/config', requireRole('admin', 'gerente'), createOrUpdateConfig);

// Stats
router.get('/stats', requireRole('admin', 'gerente'), getStats);

// Tiers
router.get('/tiers', getTiers);
router.post('/tiers', requireRole('admin', 'gerente'), createTier);
router.put('/tiers/:id', requireRole('admin', 'gerente'), updateTier);
router.delete('/tiers/:id', requireRole('admin', 'gerente'), deleteTier);

// Rewards
router.get('/rewards', getRewards);
router.post('/rewards', requireRole('admin', 'gerente'), createReward);
router.put('/rewards/:id', requireRole('admin', 'gerente'), updateReward);
router.delete('/rewards/:id', requireRole('admin', 'gerente'), deleteReward);

// Client Points
router.get('/clients/:clientId/points', getClientPoints);
router.post('/clients/:clientId/points', requireRole('admin', 'gerente', 'cajero'), addPoints);
router.post('/clients/:clientId/redeem', requireRole('admin', 'gerente', 'cajero'), redeemPoints);
router.post('/clients/:clientId/adjust', requireRole('admin', 'gerente'), adjustPoints);

export default router;
