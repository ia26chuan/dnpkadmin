import { Request, Response } from 'express';
import crypto from 'crypto';
import prisma from '../config/database';
import {
  handleSuccess,
  handleError,
  handlePaginated,
  getPaginationParams,
  getSearchFilter,
} from '../utils/helpers';

export const getEvents = async (req: Request, res: Response) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { search, status } = req.query;

    const where: any = {
      businessId: req.user!.businessId,
      ...getSearchFilter(search as string, ['name', 'description', 'venue']),
    };

    if (status) {
      where.status = status;
    }

    const [events, total] = await Promise.all([
      prisma.event.findMany({
        where,
        skip,
        take: limit,
        orderBy: { date: 'desc' },
        include: {
          _count: { select: { tickets: true, products: true } },
        },
      }),
      prisma.event.count({ where }),
    ]);

    handlePaginated(res, events, total, page, limit);
  } catch (error) {
    handleError(res, error);
  }
};

export const getEvent = async (req: Request, res: Response) => {
  try {
    const event = await prisma.event.findFirst({
      where: {
        id: req.params.id,
        businessId: req.user!.businessId,
      },
      include: {
        tickets: { orderBy: { createdAt: 'desc' } },
        products: {
          include: { product: true },
        },
      },
    });

    if (!event) {
      return res.status(404).json({ error: 'Evento no encontrado' });
    }

    handleSuccess(res, event);
  } catch (error) {
    handleError(res, error);
  }
};

export const createEvent = async (req: Request, res: Response) => {
  try {
    const {
      name,
      description,
      date,
      startTime,
      endTime,
      venue,
      capacity,
      ticketPrice,
      imageUrl,
      isPublic,
    } = req.body;

    const event = await prisma.event.create({
      data: {
        name,
        description,
        date: new Date(date),
        startTime,
        endTime,
        venue,
        capacity,
        ticketPrice,
        imageUrl,
        isPublic: isPublic ?? true,
        businessId: req.user!.businessId,
      },
    });

    handleSuccess(res, event, 201);
  } catch (error) {
    handleError(res, error);
  }
};

export const updateEvent = async (req: Request, res: Response) => {
  try {
    const {
      name,
      description,
      date,
      startTime,
      endTime,
      venue,
      capacity,
      ticketPrice,
      imageUrl,
      isPublic,
      status,
    } = req.body;

    const event = await prisma.event.update({
      where: {
        id: req.params.id,
      },
      data: {
        name,
        description,
        date: date ? new Date(date) : undefined,
        startTime,
        endTime,
        venue,
        capacity,
        ticketPrice,
        imageUrl,
        isPublic,
        status,
      },
    });

    handleSuccess(res, event);
  } catch (error) {
    handleError(res, error);
  }
};

export const deleteEvent = async (req: Request, res: Response) => {
  try {
    const event = await prisma.event.update({
      where: {
        id: req.params.id,
      },
      data: { status: 'CANCELLED' },
    });

    handleSuccess(res, event);
  } catch (error) {
    handleError(res, error);
  }
};

export const publishEvent = async (req: Request, res: Response) => {
  try {
    const event = await prisma.event.update({
      where: { id: req.params.id },
      data: { status: 'PUBLISHED' },
    });

    handleSuccess(res, event);
  } catch (error) {
    handleError(res, error);
  }
};

export const cancelEvent = async (req: Request, res: Response) => {
  try {
    const event = await prisma.event.update({
      where: { id: req.params.id },
      data: { status: 'CANCELLED' },
    });

    handleSuccess(res, event);
  } catch (error) {
    handleError(res, error);
  }
};

export const getEventTickets = async (req: Request, res: Response) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { status } = req.query;

    const where: any = {
      eventId: req.params.id,
    };

    if (status) {
      where.status = status;
    }

    const [tickets, total] = await Promise.all([
      prisma.eventTicket.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { client: true },
      }),
      prisma.eventTicket.count({ where }),
    ]);

    handlePaginated(res, tickets, total, page, limit);
  } catch (error) {
    handleError(res, error);
  }
};

export const createTicket = async (req: Request, res: Response) => {
  try {
    const { buyerName, buyerEmail, buyerPhone, quantity, totalPaid, clientId, notes } =
      req.body;

    const event = await prisma.event.findUnique({
      where: { id: req.params.id },
      include: { tickets: { where: { status: { not: 'CANCELLED' } } } },
    });

    if (!event) {
      return res.status(404).json({ error: 'Evento no encontrado' });
    }

    const ticketsSold = event.tickets.reduce((sum, t) => sum + t.quantity, 0);
    if (ticketsSold + quantity > event.capacity) {
      return res.status(400).json({ error: 'No hay suficiente capacidad para esta cantidad de tickets' });
    }

    const ticketCode = `EVT-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

    const ticket = await prisma.eventTicket.create({
      data: {
        ticketCode,
        buyerName,
        buyerEmail,
        buyerPhone,
        quantity: quantity ?? 1,
        totalPaid,
        notes,
        eventId: event.id,
        clientId: clientId || null,
      },
    });

    if (ticketsSold + quantity >= event.capacity) {
      await prisma.event.update({
        where: { id: event.id },
        data: { status: 'SOLD_OUT' },
      });
    }

    handleSuccess(res, ticket, 201);
  } catch (error) {
    handleError(res, error);
  }
};

export const checkInTicket = async (req: Request, res: Response) => {
  try {
    const ticket = await prisma.eventTicket.update({
      where: { id: req.params.id },
      data: {
        status: 'USED',
        checkedInAt: new Date(),
      },
    });

    handleSuccess(res, ticket);
  } catch (error) {
    handleError(res, error);
  }
};

export const cancelTicket = async (req: Request, res: Response) => {
  try {
    const ticket = await prisma.eventTicket.update({
      where: { id: req.params.id },
      data: { status: 'CANCELLED' },
    });

    handleSuccess(res, ticket);
  } catch (error) {
    handleError(res, error);
  }
};

export const getEventMetrics = async (req: Request, res: Response) => {
  try {
    const event = await prisma.event.findUnique({
      where: { id: req.params.id },
      include: {
        tickets: true,
      },
    });

    if (!event) {
      return res.status(404).json({ error: 'Evento no encontrado' });
    }

    const tickets = event.tickets;
    const activeTickets = tickets.filter((t) => t.status !== 'CANCELLED');

    const totalTicketsSold = activeTickets.reduce((sum, t) => sum + t.quantity, 0);
    const ticketsCheckedIn = activeTickets.filter((t) => t.status === 'USED').length;
    const totalRevenue = activeTickets.reduce(
      (sum, t) => sum + Number(t.totalPaid),
      0
    );

    const ticketsByStatus: Record<string, number> = {};
    for (const ticket of activeTickets) {
      ticketsByStatus[ticket.status] = (ticketsByStatus[ticket.status] || 0) + ticket.quantity;
    }

    const hourlyCheckIns: { hour: string; count: number }[] = [];
    const checkedIn = tickets.filter((t) => t.checkedInAt);
    const hourMap: Record<string, number> = {};
    for (const ticket of checkedIn) {
      if (ticket.checkedInAt) {
        const hour = ticket.checkedInAt.getHours().toString().padStart(2, '0') + ':00';
        hourMap[hour] = (hourMap[hour] || 0) + ticket.quantity;
      }
    }
    for (const [hour, count] of Object.entries(hourMap)) {
      hourlyCheckIns.push({ hour, count });
    }
    hourlyCheckIns.sort((a, b) => a.hour.localeCompare(b.hour));

    handleSuccess(res, {
      totalTicketsSold,
      ticketsCheckedIn,
      totalRevenue,
      ticketsByStatus,
      hourlyCheckIns,
    });
  } catch (error) {
    handleError(res, error);
  }
};

export const getEventProducts = async (req: Request, res: Response) => {
  try {
    const products = await prisma.eventProduct.findMany({
      where: { eventId: req.params.id },
      include: { product: true },
    });

    handleSuccess(res, products);
  } catch (error) {
    handleError(res, error);
  }
};

export const addEventProduct = async (req: Request, res: Response) => {
  try {
    const { productId, specialPrice } = req.body;

    const eventProduct = await prisma.eventProduct.create({
      data: {
        eventId: req.params.id,
        productId,
        specialPrice: specialPrice ?? null,
      },
      include: { product: true },
    });

    handleSuccess(res, eventProduct, 201);
  } catch (error) {
    handleError(res, error);
  }
};

export const removeEventProduct = async (req: Request, res: Response) => {
  try {
    await prisma.eventProduct.delete({
      where: {
        eventId_productId: {
          eventId: req.params.id,
          productId: req.params.productId,
        },
      },
    });

    handleSuccess(res, { message: 'Producto removido del evento' });
  } catch (error) {
    handleError(res, error);
  }
};
