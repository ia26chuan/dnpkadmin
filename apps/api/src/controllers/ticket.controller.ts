import { Request, Response } from 'express';
import prisma from '../config/database';
import { handleSuccess, handleError } from '../utils/helpers';

// Tickets pendientes de entrega en BARRA (bartender)
export const getBarTickets = async (req: Request, res: Response) => {
  try {
    const orders = await prisma.order.findMany({
      where: {
        businessId: req.user!.businessId,
        qrToken: { not: null },
        items: {
          some: {
            tipoEntrega: 'BARRA',
            status: { in: ['PENDING', 'IN_PROGRESS', 'READY'] },
          },
        },
      },
      include: {
        items: {
          where: { tipoEntrega: 'BARRA' },
          include: {
            product: { select: { id: true, name: true, imageUrl: true } },
            modifiers: true,
          },
        },
        user: { select: { id: true, name: true } },
        cashRegister: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'asc' },
    });

    handleSuccess(res, orders);
  } catch (error) {
    handleError(res, error);
  }
};

// Tickets pendientes de entrega en COCINA (KDS)
export const getKitchenTickets = async (req: Request, res: Response) => {
  try {
    const orders = await prisma.order.findMany({
      where: {
        businessId: req.user!.businessId,
        items: {
          some: {
            tipoEntrega: 'COCINA',
            status: { in: ['PENDING', 'IN_PROGRESS', 'READY'] },
          },
        },
      },
      include: {
        items: {
          where: { tipoEntrega: 'COCINA' },
          include: {
            product: { select: { id: true, name: true, imageUrl: true } },
            modifiers: true,
          },
        },
        user: { select: { id: true, name: true } },
        cashRegister: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'asc' },
    });

    handleSuccess(res, orders);
  } catch (error) {
    handleError(res, error);
  }
};

// Tickets entregables en CAJA (cajero, sin alcohol)
export const getCashTickets = async (req: Request, res: Response) => {
  try {
    const orders = await prisma.order.findMany({
      where: {
        businessId: req.user!.businessId,
        items: {
          some: { tipoEntrega: 'CAJA' },
        },
      },
      include: {
        items: {
          where: { tipoEntrega: 'CAJA' },
          include: {
            product: { select: { id: true, name: true, imageUrl: true } },
            modifiers: true,
          },
        },
        user: { select: { id: true, name: true } },
        cashRegister: { select: { id: true, name: true } },
        payments: { include: { paymentMethod: { select: { name: true } } } },
      },
      orderBy: { createdAt: 'desc' },
    });

    handleSuccess(res, orders);
  } catch (error) {
    handleError(res, error);
  }
};

// Lookup por QR token (bartender escanea)
export const getByQrToken = async (req: Request, res: Response) => {
  try {
    const { token } = req.params;
    const order = await prisma.order.findFirst({
      where: { qrToken: token },
      include: {
        items: {
          where: { tipoEntrega: 'BARRA' },
          include: {
            product: { select: { id: true, name: true } },
            modifiers: true,
          },
        },
        user: { select: { id: true, name: true } },
        cashRegister: { select: { id: true, name: true } },
      },
    });

    if (!order) return res.status(404).json({ error: 'QR no encontrado' });

    // Verificar business
    if (order.businessId !== req.user!.businessId) {
      return res.status(403).json({ error: 'No autorizado' });
    }

    handleSuccess(res, order);
  } catch (error) {
    handleError(res, error);
  }
};

// Marcar item como entregado
export const deliverItem = async (req: Request, res: Response) => {
  try {
    const { itemId } = req.params;
    const item = await prisma.orderItem.update({
      where: { id: itemId },
      data: { status: 'DELIVERED', deliveredAt: new Date() },
    });

    // Emit socket
    req.io?.to(`bar:${req.user!.businessId}`).emit('item:delivered', item);

    // Si todos los items de la orden fueron entregados, marcar orden como DELIVERED
    const remaining = await prisma.orderItem.count({
      where: {
        orderId: item.orderId,
        status: { in: ['PENDING', 'IN_PROGRESS', 'READY'] },
      },
    });

    if (remaining === 0) {
      await prisma.order.update({
        where: { id: item.orderId },
        data: { status: 'CLOSED', closedAt: new Date() },
      });
    }

    handleSuccess(res, item);
  } catch (error) {
    handleError(res, error);
  }
};

// Marcar todos los items BARRA de una orden como entregados (bartender entrega todos juntos)
export const deliverOrderByQr = async (req: Request, res: Response) => {
  try {
    const { token } = req.params;
    const order = await prisma.order.findFirst({
      where: { qrToken: token },
    });

    if (!order) return res.status(404).json({ error: 'QR no encontrado' });
    if (order.businessId !== req.user!.businessId) {
      return res.status(403).json({ error: 'No autorizado' });
    }

    await prisma.orderItem.updateMany({
      where: { orderId: order.id, tipoEntrega: 'BARRA' },
      data: { status: 'DELIVERED', deliveredAt: new Date() },
    });

    // Check if all items delivered
    const remaining = await prisma.orderItem.count({
      where: {
        orderId: order.id,
        status: { in: ['PENDING', 'IN_PROGRESS', 'READY'] },
      },
    });

    if (remaining === 0) {
      await prisma.order.update({
        where: { id: order.id },
        data: { status: 'CLOSED', closedAt: new Date() },
      });
    }

    handleSuccess(res, { delivered: true, orderId: order.id });
  } catch (error) {
    handleError(res, error);
  }
};
