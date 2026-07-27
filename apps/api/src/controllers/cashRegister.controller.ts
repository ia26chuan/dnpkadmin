import { Request, Response } from 'express';
import prisma from '../config/database';
import { handleSuccess, handleError } from '../utils/helpers';

export const getCashRegisters = async (req: Request, res: Response) => {
  try {
    const registers = await prisma.cashRegister.findMany({
      where: { businessId: req.user!.businessId },
      include: {
        assignments: {
          include: { user: { select: { id: true, name: true } } },
        },
        _count: { select: { movements: true } },
      },
    });

    handleSuccess(res, registers);
  } catch (error) {
    handleError(res, error);
  }
};

export const openCashRegister = async (req: Request, res: Response) => {
  try {
    const { cashRegisterId, openingBalance } = req.body;

    const register = await prisma.cashRegister.findUnique({
      where: { id: cashRegisterId },
    });

    if (!register) {
      return res.status(404).json({ error: 'Cash register not found' });
    }

    if (register.isOpen) {
      return res.status(400).json({ error: 'Cash register is already open' });
    }

    // Open register
    const updated = await prisma.cashRegister.update({
      where: { id: cashRegisterId },
      data: {
        isOpen: true,
        openingBalance,
        currentBalance: openingBalance,
        openedAt: new Date(),
        closedBalance: null,
        closedAt: null,
      },
    });

    // Create opening movement
    await prisma.cashMovement.create({
      data: {
        type: 'OPENING',
        amount: openingBalance,
        description: 'Apertura de caja',
        cashRegisterId,
        userId: req.user!.userId,
      },
    });

    // Create shift
    const shift = await prisma.shift.create({
      data: {
        name: `Turno ${new Date().toLocaleDateString()}`,
        startTime: new Date(),
        businessId: req.user!.businessId,
        cashRegisterId,
      },
    });

    handleSuccess(res, { register: updated, shift });
  } catch (error) {
    handleError(res, error);
  }
};

export const closeCashRegister = async (req: Request, res: Response) => {
  try {
    const { cashRegisterId, closedBalance } = req.body;

    const register = await prisma.cashRegister.findUnique({
      where: { id: cashRegisterId },
      include: { movements: true },
    });

    if (!register) {
      return res.status(404).json({ error: 'Cash register not found' });
    }

    if (!register.isOpen) {
      return res.status(400).json({ error: 'Cash register is not open' });
    }

    // Calculate expected balance from movements
    const expectedBalance = register.movements.reduce((balance, movement) => {
      switch (movement.type) {
        case 'OPENING':
        case 'SALE':
        case 'DEPOSIT':
        case 'ADJUSTMENT':
          return balance + Number(movement.amount);
        case 'EXPENSE':
        case 'WITHDRAWAL':
          return balance - Number(movement.amount);
        default:
          return balance;
      }
    }, 0);

    // Close register
    const updated = await prisma.cashRegister.update({
      where: { id: cashRegisterId },
      data: {
        isOpen: false,
        closedBalance,
        closedAt: new Date(),
      },
    });

    // Create closing movement
    await prisma.cashMovement.create({
      data: {
        type: 'CLOSING',
        amount: closedBalance,
        description: `Cierre de caja. Esperado: $${expectedBalance.toFixed(2)}`,
        cashRegisterId,
        userId: req.user!.userId,
      },
    });

    // Close active shift
    await prisma.shift.updateMany({
      where: { cashRegisterId, status: 'ACTIVE' },
      data: { status: 'CLOSED', endTime: new Date() },
    });

    handleSuccess(res, {
      register: updated,
      expectedBalance,
      difference: closedBalance - expectedBalance,
    });
  } catch (error) {
    handleError(res, error);
  }
};

export const getCashMovements = async (req: Request, res: Response) => {
  try {
    const { cashRegisterId } = req.params;

    const movements = await prisma.cashMovement.findMany({
      where: { cashRegisterId },
      include: {
        user: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    handleSuccess(res, movements);
  } catch (error) {
    handleError(res, error);
  }
};

export const createCashMovement = async (req: Request, res: Response) => {
  try {
    const { businessId, userId } = req.user as any;
    const { cashRegisterId, type, amount, description } = req.body;

    const register = await prisma.cashRegister.findUnique({
      where: { id: cashRegisterId },
    });

    if (!register?.isOpen) {
      return res.status(400).json({ error: 'Cash register is not open' });
    }

    const movement = await prisma.cashMovement.create({
      data: {
        type,
        amount,
        description,
        cashRegisterId,
        userId,
      },
    });

    // Update current balance
    const balanceChange = ['EXPENSE', 'WITHDRAWAL'].includes(type) ? -amount : amount;
    await prisma.cashRegister.update({
      where: { id: cashRegisterId },
      data: {
        currentBalance: { increment: balanceChange },
      },
    });

    handleSuccess(res, movement, 201);
  } catch (error) {
    handleError(res, error);
  }
};
