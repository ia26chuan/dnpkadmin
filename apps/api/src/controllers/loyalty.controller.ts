import { Request, Response } from 'express';
import prisma from '../config/database';
import { handleSuccess, handleError } from '../utils/helpers';

// ==================== CONFIG ====================

export const getConfig = async (req: Request, res: Response) => {
  try {
    const businessId = req.user!.businessId;

    const config = await prisma.loyaltyConfig.findUnique({
      where: { businessId },
      include: {
        tiers: { orderBy: { minPoints: 'asc' } },
        rewards: { where: { isActive: true } },
      },
    });

    handleSuccess(res, config);
  } catch (error) {
    handleError(res, error);
  }
};

export const createOrUpdateConfig = async (req: Request, res: Response) => {
  try {
    const businessId = req.user!.businessId;
    const { pointsPerDollar } = req.body;

    const config = await prisma.loyaltyConfig.upsert({
      where: { businessId },
      update: { pointsPerDollar },
      create: { businessId, pointsPerDollar },
    });

    handleSuccess(res, config);
  } catch (error) {
    handleError(res, error);
  }
};

// ==================== TIERS ====================

export const getTiers = async (req: Request, res: Response) => {
  try {
    const businessId = req.user!.businessId;

    const config = await prisma.loyaltyConfig.findUnique({
      where: { businessId },
      select: { id: true },
    });

    if (!config) {
      return handleSuccess(res, []);
    }

    const tiers = await prisma.loyaltyTier.findMany({
      where: { configId: config.id },
      orderBy: { minPoints: 'asc' },
      include: {
        _count: { select: { clients: true } },
      },
    });

    handleSuccess(res, tiers);
  } catch (error) {
    handleError(res, error);
  }
};

export const createTier = async (req: Request, res: Response) => {
  try {
    const businessId = req.user!.businessId;
    const { name, type, minPoints, discountPercent, pointsMultiplier, color, icon } = req.body;

    const config = await prisma.loyaltyConfig.findUnique({
      where: { businessId },
    });

    if (!config) {
      return res.status(400).json({ success: false, error: 'Configura el sistema de fidelización primero' });
    }

    const tier = await prisma.loyaltyTier.create({
      data: {
        name,
        type,
        minPoints: minPoints ?? 0,
        discountPercent: discountPercent ?? 0,
        pointsMultiplier: pointsMultiplier ?? 1,
        color,
        icon,
        businessId,
        configId: config.id,
      },
    });

    handleSuccess(res, tier, 201);
  } catch (error) {
    handleError(res, error);
  }
};

export const updateTier = async (req: Request, res: Response) => {
  try {
    const { name, type, minPoints, discountPercent, pointsMultiplier, color, icon, isActive } = req.body;

    const tier = await prisma.loyaltyTier.update({
      where: { id: req.params.id },
      data: {
        ...(name !== undefined && { name }),
        ...(type !== undefined && { type }),
        ...(minPoints !== undefined && { minPoints }),
        ...(discountPercent !== undefined && { discountPercent }),
        ...(pointsMultiplier !== undefined && { pointsMultiplier }),
        ...(color !== undefined && { color }),
        ...(icon !== undefined && { icon }),
        ...(isActive !== undefined && { isActive }),
      },
    });

    handleSuccess(res, tier);
  } catch (error) {
    handleError(res, error);
  }
};

export const deleteTier = async (req: Request, res: Response) => {
  try {
    await prisma.loyaltyTier.delete({
      where: { id: req.params.id },
    });

    handleSuccess(res, { deleted: true });
  } catch (error) {
    handleError(res, error);
  }
};

// ==================== REWARDS ====================

export const getRewards = async (req: Request, res: Response) => {
  try {
    const businessId = req.user!.businessId;

    const config = await prisma.loyaltyConfig.findUnique({
      where: { businessId },
      select: { id: true },
    });

    if (!config) {
      return handleSuccess(res, []);
    }

    const rewards = await prisma.loyaltyReward.findMany({
      where: { configId: config.id },
      include: {
        _count: { select: { redemptions: true } },
      },
    });

    handleSuccess(res, rewards);
  } catch (error) {
    handleError(res, error);
  }
};

export const createReward = async (req: Request, res: Response) => {
  try {
    const businessId = req.user!.businessId;
    const { name, description, pointsCost, discountAmount, discountPercent } = req.body;

    const config = await prisma.loyaltyConfig.findUnique({
      where: { businessId },
    });

    if (!config) {
      return res.status(400).json({ success: false, error: 'Configura el sistema de fidelización primero' });
    }

    const reward = await prisma.loyaltyReward.create({
      data: {
        name,
        description,
        pointsCost: pointsCost ?? 0,
        discountAmount,
        discountPercent,
        businessId,
        configId: config.id,
      },
    });

    handleSuccess(res, reward, 201);
  } catch (error) {
    handleError(res, error);
  }
};

export const updateReward = async (req: Request, res: Response) => {
  try {
    const { name, description, pointsCost, discountAmount, discountPercent, isActive } = req.body;

    const reward = await prisma.loyaltyReward.update({
      where: { id: req.params.id },
      data: {
        ...(name !== undefined && { name }),
        ...(description !== undefined && { description }),
        ...(pointsCost !== undefined && { pointsCost }),
        ...(discountAmount !== undefined && { discountAmount }),
        ...(discountPercent !== undefined && { discountPercent }),
        ...(isActive !== undefined && { isActive }),
      },
    });

    handleSuccess(res, reward);
  } catch (error) {
    handleError(res, error);
  }
};

export const deleteReward = async (req: Request, res: Response) => {
  try {
    await prisma.loyaltyReward.delete({
      where: { id: req.params.id },
    });

    handleSuccess(res, { deleted: true });
  } catch (error) {
    handleError(res, error);
  }
};

// ==================== CLIENT POINTS ====================

export const getClientPoints = async (req: Request, res: Response) => {
  try {
    const clientId = req.params.clientId;

    const points = await prisma.loyaltyPoints.findMany({
      where: { clientId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    const total = points.reduce((acc, p) => {
      if (p.type === 'EARNED' || p.type === 'ADJUSTED') return acc + p.points;
      if (p.type === 'REDEEMED' || p.type === 'EXPIRED') return acc - p.points;
      return acc;
    }, 0);

    const client = await prisma.client.findUnique({
      where: { id: clientId },
      select: {
        id: true,
        name: true,
        loyaltyTierId: true,
        loyaltyTier: { select: { id: true, name: true, type: true, color: true, discountPercent: true, pointsMultiplier: true } },
      },
    });

    handleSuccess(res, {
      clientId,
      totalPoints: Math.max(0, total),
      tier: client?.loyaltyTier ?? null,
      history: points,
    });
  } catch (error) {
    handleError(res, error);
  }
};

export const addPoints = async (req: Request, res: Response) => {
  try {
    const { clientId } = req.params;
    const { points, description, reference } = req.body;

    const pointEntry = await prisma.loyaltyPoints.create({
      data: {
        clientId,
        points,
        type: 'EARNED',
        description,
        reference,
      },
    });

    await updateClientTier(clientId);

    handleSuccess(res, pointEntry, 201);
  } catch (error) {
    handleError(res, error);
  }
};

export const redeemPoints = async (req: Request, res: Response) => {
  try {
    const { clientId } = req.params;
    const { rewardId } = req.body;

    const reward = await prisma.loyaltyReward.findUnique({
      where: { id: rewardId },
    });

    if (!reward) {
      return res.status(404).json({ success: false, error: 'Recompensa no encontrada' });
    }

    const clientPoints = await prisma.loyaltyPoints.findMany({
      where: { clientId },
    });

    const totalPoints = clientPoints.reduce((acc, p) => {
      if (p.type === 'EARNED' || p.type === 'ADJUSTED') return acc + p.points;
      if (p.type === 'REDEEMED' || p.type === 'EXPIRED') return acc - p.points;
      return acc;
    }, 0);

    if (totalPoints < reward.pointsCost) {
      return res.status(400).json({ success: false, error: 'Puntos insuficientes' });
    }

    const redemption = await prisma.$transaction([
      prisma.loyaltyPoints.create({
        data: {
          clientId,
          points: reward.pointsCost,
          type: 'REDEEMED',
          description: `Canje: ${reward.name}`,
          reference: rewardId,
        },
      }),
      prisma.loyaltyRedemption.create({
        data: {
          clientId,
          rewardId,
          pointsUsed: reward.pointsCost,
        },
      }),
    ]);

    await updateClientTier(clientId);

    handleSuccess(res, redemption[1], 201);
  } catch (error) {
    handleError(res, error);
  }
};

export const adjustPoints = async (req: Request, res: Response) => {
  try {
    const { clientId } = req.params;
    const { points, description } = req.body;

    const pointEntry = await prisma.loyaltyPoints.create({
      data: {
        clientId,
        points: Math.abs(points),
        type: points >= 0 ? 'ADJUSTED' : 'EXPIRED',
        description: description || 'Ajuste manual',
      },
    });

    await updateClientTier(clientId);

    handleSuccess(res, pointEntry, 201);
  } catch (error) {
    handleError(res, error);
  }
};

// ==================== STATS ====================

export const getStats = async (req: Request, res: Response) => {
  try {
    const businessId = req.user!.businessId;

    const config = await prisma.loyaltyConfig.findUnique({
      where: { businessId },
      include: { tiers: true },
    });

    const clientsWithTier = await prisma.client.groupBy({
      by: ['loyaltyTierId'],
      where: { businessId },
      _count: true,
    });

    const totalClients = await prisma.client.count({ where: { businessId } });

    const tierStats = (config?.tiers ?? []).map((tier) => {
      const found = clientsWithTier.find((c) => c.loyaltyTierId === tier.id);
      return {
        tier,
        clientCount: found?._count ?? 0,
      };
    });

    const noTierCount = clientsWithTier.find((c) => c.loyaltyTierId === null)?._count ?? 0;

    const recentRedemptions = await prisma.loyaltyRedemption.findMany({
      where: { client: { businessId } },
      include: {
        client: { select: { name: true } },
        reward: { select: { name: true, pointsCost: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });

    handleSuccess(res, {
      config,
      totalClients,
      tierStats,
      noTierCount,
      recentRedemptions,
    });
  } catch (error) {
    handleError(res, error);
  }
};

// ==================== HELPERS ====================

async function updateClientTier(clientId: string) {
  const client = await prisma.client.findUnique({
    where: { id: clientId },
    select: { businessId: true },
  });

  if (!client) return;

  const points = await prisma.loyaltyPoints.findMany({
    where: { clientId },
  });

  const totalPoints = points.reduce((acc, p) => {
    if (p.type === 'EARNED' || p.type === 'ADJUSTED') return acc + p.points;
    if (p.type === 'REDEEMED' || p.type === 'EXPIRED') return acc - p.points;
    return acc;
  }, 0);

  const config = await prisma.loyaltyConfig.findUnique({
    where: { businessId: client.businessId },
    include: { tiers: { orderBy: { minPoints: 'desc' } } },
  });

  if (!config) return;

  const applicableTier = config.tiers.find((t) => totalPoints >= t.minPoints) ?? null;

  await prisma.client.update({
    where: { id: clientId },
    data: { loyaltyTierId: applicableTier?.id ?? null },
  });
}
