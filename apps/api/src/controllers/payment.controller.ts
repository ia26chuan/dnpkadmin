import { Request, Response } from 'express';
import prisma from '../config/database';
import { handleSuccess, handleError } from '../utils/helpers';

export const getPaymentMethods = async (req: Request, res: Response) => {
  try {
    const methods = await prisma.paymentMethod.findMany({
      where: { businessId: req.user!.businessId, isActive: true },
      orderBy: { sortOrder: 'asc' },
    });

    handleSuccess(res, methods);
  } catch (error) {
    handleError(res, error);
  }
};

export const createPaymentMethod = async (req: Request, res: Response) => {
  try {
    const { name, icon } = req.body;

    const method = await prisma.paymentMethod.create({
      data: {
        name,
        icon,
        businessId: req.user!.businessId,
      },
    });

    handleSuccess(res, method, 201);
  } catch (error) {
    handleError(res, error);
  }
};

export const createPayment = async (req: Request, res: Response) => {
  try {
    const { orderId, amount, paymentMethodId, reference, notes } = req.body;

    // Verify order exists
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: { id: true, total: true, status: true },
    });

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (order.status === 'CLOSED') {
      return res.status(400).json({ error: 'Order is already closed' });
    }

    // Calculate total payments
    const existingPayments = await prisma.payment.aggregate({
      where: { orderId },
      _sum: { amount: true },
    });

    const totalPaid = Number(existingPayments._sum.amount || 0);
    const remaining = Number(order.total) - totalPaid;

    if (amount > remaining) {
      return res.status(400).json({ error: `Maximum payment amount is ${remaining}` });
    }

    const payment = await prisma.payment.create({
      data: {
        amount,
        reference,
        notes,
        orderId,
        paymentMethodId,
      },
      include: { paymentMethod: { select: { name: true } } },
    });

    // Check if order is fully paid
    const newTotalPaid = totalPaid + amount;
    if (newTotalPaid >= Number(order.total)) {
      await prisma.order.update({
        where: { id: orderId },
        data: { status: 'CLOSED', closedAt: new Date() },
      });

      // Get order to free table
      const fullOrder = await prisma.order.findUnique({
        where: { id: orderId },
        select: { tableId: true },
      });

      if (fullOrder?.tableId) {
        await prisma.table.update({
          where: { id: fullOrder.tableId },
          data: { status: 'FREE' },
        });
      }
    }

    handleSuccess(res, payment, 201);
  } catch (error) {
    handleError(res, error);
  }
};

export const getOrderPayments = async (req: Request, res: Response) => {
  try {
    const payments = await prisma.payment.findMany({
      where: { orderId: req.params.orderId },
      include: { paymentMethod: true },
      orderBy: { createdAt: 'desc' },
    });

    const totalPaid = payments.reduce((sum, p) => sum + Number(p.amount), 0);

    handleSuccess(res, { payments, totalPaid });
  } catch (error) {
    handleError(res, error);
  }
};

export const refundPayment = async (req: Request, res: Response) => {
  try {
    const payment = await prisma.payment.findUnique({
      where: { id: req.params.id },
      include: { order: true },
    });

    if (!payment) {
      return res.status(404).json({ error: 'Payment not found' });
    }

    // Delete payment
    await prisma.payment.delete({ where: { id: req.params.id } });

    // Reopen order if it was closed
    if (payment.order.status === 'CLOSED') {
      await prisma.order.update({
        where: { id: payment.orderId },
        data: { status: 'PENDING', closedAt: null },
      });

      if (payment.order.tableId) {
        await prisma.table.update({
          where: { id: payment.order.tableId },
          data: { status: 'WAITING_PAYMENT' },
        });
      }
    }

    handleSuccess(res, { message: 'Payment refunded' });
  } catch (error) {
    handleError(res, error);
  }
};
