import { Request, Response } from 'express';
import prisma from '../config/database';
import { handleSuccess, handleError } from '../utils/helpers';

// Rooms
export const getRooms = async (req: Request, res: Response) => {
  try {
    const rooms = await prisma.room.findMany({
      where: { businessId: req.user!.businessId },
      include: {
        tables: {
          include: {
            orders: {
              where: { status: { in: ['PENDING', 'IN_PROGRESS', 'READY'] } },
              select: { id: true, total: true, status: true },
            },
          },
          orderBy: { number: 'asc' },
        },
      },
      orderBy: { sortOrder: 'asc' },
    });

    handleSuccess(res, rooms);
  } catch (error) {
    handleError(res, error);
  }
};

export const createRoom = async (req: Request, res: Response) => {
  try {
    const { name, description, color } = req.body;

    const room = await prisma.room.create({
      data: {
        name,
        description,
        color,
        businessId: req.user!.businessId,
      },
    });

    handleSuccess(res, room, 201);
  } catch (error) {
    handleError(res, error);
  }
};

export const updateRoom = async (req: Request, res: Response) => {
  try {
    const { name, description, color, sortOrder } = req.body;

    const room = await prisma.room.update({
      where: { id: req.params.id },
      data: { name, description, color, sortOrder },
    });

    handleSuccess(res, room);
  } catch (error) {
    handleError(res, error);
  }
};

export const deleteRoom = async (req: Request, res: Response) => {
  try {
    await prisma.room.delete({ where: { id: req.params.id } });
    handleSuccess(res, { message: 'Room deleted' });
  } catch (error) {
    handleError(res, error);
  }
};

// Tables
export const getTables = async (req: Request, res: Response) => {
  try {
    const tables = await prisma.table.findMany({
      where: {
        room: { businessId: req.user!.businessId },
      },
      include: {
        room: { select: { id: true, name: true } },
        orders: {
          where: { status: { in: ['PENDING', 'IN_PROGRESS', 'READY'] } },
          include: {
            items: {
              include: { product: { select: { name: true } } },
            },
            user: { select: { name: true } },
          },
        },
      },
      orderBy: { number: 'asc' },
    });

    handleSuccess(res, tables);
  } catch (error) {
    handleError(res, error);
  }
};

export const getTable = async (req: Request, res: Response) => {
  try {
    const table = await prisma.table.findFirst({
      where: {
        id: req.params.id,
        room: { businessId: req.user!.businessId },
      },
      include: {
        room: true,
        orders: {
          where: { status: { in: ['PENDING', 'IN_PROGRESS', 'READY'] } },
          include: {
            items: {
              include: {
                product: true,
                modifiers: true,
              },
            },
            user: { select: { name: true } },
            payments: true,
          },
        },
      },
    });

    if (!table) {
      return res.status(404).json({ error: 'Table not found' });
    }

    handleSuccess(res, table);
  } catch (error) {
    handleError(res, error);
  }
};

export const createTable = async (req: Request, res: Response) => {
  try {
    const { number, name, capacity, roomId, positionX, positionY } = req.body;

    const table = await prisma.table.create({
      data: {
        number,
        name,
        capacity: capacity || 4,
        roomId,
        positionX: positionX || 0,
        positionY: positionY || 0,
      },
      include: { room: { select: { name: true } } },
    });

    handleSuccess(res, table, 201);
  } catch (error) {
    handleError(res, error);
  }
};

export const updateTable = async (req: Request, res: Response) => {
  try {
    const { number, name, capacity, status, positionX, positionY, roomId } = req.body;

    const table = await prisma.table.update({
      where: { id: req.params.id },
      data: { number, name, capacity, status, positionX, positionY, roomId },
      include: { room: { select: { name: true } } },
    });

    handleSuccess(res, table);
  } catch (error) {
    handleError(res, error);
  }
};

export const deleteTable = async (req: Request, res: Response) => {
  try {
    await prisma.table.delete({ where: { id: req.params.id } });
    handleSuccess(res, { message: 'Table deleted' });
  } catch (error) {
    handleError(res, error);
  }
};

export const updateTableStatus = async (req: Request, res: Response) => {
  try {
    const { status } = req.body;

    const table = await prisma.table.update({
      where: { id: req.params.id },
      data: { status },
    });

    handleSuccess(res, table);
  } catch (error) {
    handleError(res, error);
  }
};

export const transferTableOrder = async (req: Request, res: Response) => {
  try {
    const { fromTableId, toTableId } = req.body;

    // Get active order from source table
    const activeOrder = await prisma.order.findFirst({
      where: {
        tableId: fromTableId,
        status: { in: ['PENDING', 'IN_PROGRESS'] },
      },
    });

    if (!activeOrder) {
      return res.status(400).json({ error: 'No active order found on source table' });
    }

    // Transfer order
    await prisma.order.update({
      where: { id: activeOrder.id },
      data: { tableId: toTableId },
    });

    // Update table statuses
    await prisma.table.update({
      where: { id: fromTableId },
      data: { status: 'FREE' },
    });

    await prisma.table.update({
      where: { id: toTableId },
      data: { status: 'OCCUPIED' },
    });

    handleSuccess(res, { message: 'Order transferred' });
  } catch (error) {
    handleError(res, error);
  }
};
