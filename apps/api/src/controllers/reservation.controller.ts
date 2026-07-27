import { Request, Response } from 'express';
import prisma from '../config/database';
import { handleSuccess, handleError } from '../utils/helpers';

export const getReservations = async (req: Request, res: Response) => {
  try {
    const { date, status } = req.query;

    const where: any = {
      businessId: req.user!.businessId,
    };

    if (date) {
      const startDate = new Date(date as string);
      startDate.setHours(0, 0, 0, 0);
      const endDate = new Date(date as string);
      endDate.setHours(23, 59, 59, 999);

      where.date = { gte: startDate, lte: endDate };
    }

    if (status) {
      where.status = status;
    }

    const reservations = await prisma.reservation.findMany({
      where,
      include: {
        table: { select: { id: true, number: true, capacity: true } },
      },
      orderBy: { time: 'asc' },
    });

    handleSuccess(res, reservations);
  } catch (error) {
    handleError(res, error);
  }
};

export const createReservation = async (req: Request, res: Response) => {
  try {
    const { clientName, clientPhone, date, time, partySize, tableId, notes } =
      req.body;

    // Check if table is available
    if (tableId) {
      const existingReservation = await prisma.reservation.findFirst({
        where: {
          tableId,
          date: new Date(date),
          time,
          status: { in: ['PENDING', 'CONFIRMED', 'SEATED'] },
          businessId: req.user!.businessId,
        },
      });

      if (existingReservation) {
        return res.status(400).json({ error: 'La mesa ya está reservada para este horario' });
      }
    }

    const reservation = await prisma.reservation.create({
      data: {
        clientName,
        clientPhone,
        date: new Date(date),
        time,
        partySize: parseInt(partySize),
        tableId: tableId || null,
        notes,
        businessId: req.user!.businessId,
      },
      include: {
        table: { select: { number: true } },
      },
    });

    handleSuccess(res, reservation, 201);
  } catch (error) {
    handleError(res, error);
  }
};

export const updateReservation = async (req: Request, res: Response) => {
  try {
    const { clientName, clientPhone, date, time, partySize, tableId, notes, status } =
      req.body;

    const reservation = await prisma.reservation.update({
      where: { id: req.params.id },
      data: {
        clientName,
        clientPhone,
        date: date ? new Date(date) : undefined,
        time,
        partySize: partySize ? parseInt(partySize) : undefined,
        tableId,
        notes,
        status,
      },
      include: {
        table: { select: { number: true } },
      },
    });

    handleSuccess(res, reservation);
  } catch (error) {
    handleError(res, error);
  }
};

export const deleteReservation = async (req: Request, res: Response) => {
  try {
    await prisma.reservation.delete({ where: { id: req.params.id } });
    handleSuccess(res, { message: 'Reservation deleted' });
  } catch (error) {
    handleError(res, error);
  }
};
