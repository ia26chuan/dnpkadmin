import { Request, Response } from 'express';
import prisma from '../config/database';
import { handleSuccess, handleError } from '../utils/helpers';

export const getCoupons = async (req: Request, res: Response) => {
  try {
    const coupons = await prisma.coupon.findMany({
      where: { businessId: req.user!.businessId },
      orderBy: { createdAt: 'desc' },
    });

    handleSuccess(res, coupons);
  } catch (error) {
    handleError(res, error);
  }
};

export const createCoupon = async (req: Request, res: Response) => {
  try {
    const {
      code,
      description,
      type,
      value,
      minPurchase,
      maxUses,
      startDate,
      endDate,
      applicableTo,
      applicableIds,
    } = req.body;

    const existing = await prisma.coupon.findFirst({
      where: {
        code: code.toUpperCase(),
        businessId: req.user!.businessId,
      },
    });

    if (existing) {
      return res.status(400).json({ error: 'El código de cupón ya existe' });
    }

    const coupon = await prisma.coupon.create({
      data: {
        code: code.toUpperCase(),
        description,
        type,
        value,
        minPurchase: minPurchase || 0,
        maxUses,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        applicableTo: applicableTo || 'ALL',
        applicableIds: applicableIds || [],
        businessId: req.user!.businessId,
      },
    });

    handleSuccess(res, coupon, 201);
  } catch (error) {
    handleError(res, error);
  }
};

export const updateCoupon = async (req: Request, res: Response) => {
  try {
    const {
      code,
      description,
      type,
      value,
      minPurchase,
      maxUses,
      startDate,
      endDate,
      isActive,
      applicableTo,
      applicableIds,
    } = req.body;

    const coupon = await prisma.coupon.update({
      where: { id: req.params.id },
      data: {
        code: code?.toUpperCase(),
        description,
        type,
        value,
        minPurchase,
        maxUses,
        startDate: startDate ? new Date(startDate) : undefined,
        endDate: endDate ? new Date(endDate) : undefined,
        isActive,
        applicableTo,
        applicableIds,
      },
    });

    handleSuccess(res, coupon);
  } catch (error) {
    handleError(res, error);
  }
};

export const deleteCoupon = async (req: Request, res: Response) => {
  try {
    await prisma.coupon.delete({ where: { id: req.params.id } });
    handleSuccess(res, { message: 'Coupon deleted' });
  } catch (error) {
    handleError(res, error);
  }
};

export const validateCoupon = async (req: Request, res: Response) => {
  try {
    const { code, orderTotal } = req.body;

    const coupon = await prisma.coupon.findFirst({
      where: {
        code: code.toUpperCase(),
        businessId: req.user!.businessId,
        isActive: true,
      },
    });

    if (!coupon) {
      return res.status(404).json({ error: 'Cupón no encontrado' });
    }

    const now = new Date();
    if (now < coupon.startDate || now > coupon.endDate) {
      return res.status(400).json({ error: 'Cupón fuera de vigencia' });
    }

    if (coupon.maxUses && coupon.usedCount >= coupon.maxUses) {
      return res.status(400).json({ error: 'Cupón agotado' });
    }

    if (orderTotal < Number(coupon.minPurchase)) {
      return res.status(400).json({
        error: `Compra mínima: $${coupon.minPurchase}`,
      });
    }

    let discount = 0;
    if (coupon.type === 'PERCENTAGE') {
      discount = orderTotal * (Number(coupon.value) / 100);
    } else {
      discount = Math.min(Number(coupon.value), orderTotal);
    }

    handleSuccess(res, {
      coupon: {
        id: coupon.id,
        code: coupon.code,
        type: coupon.type,
        value: coupon.value,
      },
      discount,
    });
  } catch (error) {
    handleError(res, error);
  }
};
