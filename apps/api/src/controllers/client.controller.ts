import { Request, Response } from 'express';
import prisma from '../config/database';
import { handleSuccess, handleError, handlePaginated, getPaginationParams, getSearchFilter } from '../utils/helpers';

export const getClients = async (req: Request, res: Response) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const search = req.query.search as string;

    const where: any = {
      businessId: req.user!.businessId,
    };

    if (search) {
      where.OR = getSearchFilter(search, ['name', 'email', 'phone', 'taxId']).OR;
    }

    const [clients, total] = await Promise.all([
      prisma.client.findMany({
        where,
        include: {
          _count: { select: { orders: true, accounts: true } },
          loyaltyTier: { select: { id: true, name: true, type: true, color: true } },
        },
        skip,
        take: limit,
        orderBy: { name: 'asc' },
      }),
      prisma.client.count({ where }),
    ]);

    handlePaginated(res, clients, total, page, limit);
  } catch (error) {
    handleError(res, error);
  }
};

export const getClient = async (req: Request, res: Response) => {
  try {
    const client = await prisma.client.findFirst({
      where: { id: req.params.id, businessId: req.user!.businessId },
      include: {
        orders: {
          include: {
            items: { include: { product: { select: { name: true } } } },
          },
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
        accounts: {
          orderBy: { date: 'desc' },
        },
      },
    });

    if (!client) {
      return res.status(404).json({ error: 'Client not found' });
    }

    // Calculate balance
    const balance = client.accounts.reduce((acc, account) => {
      return account.type === 'CHARGE'
        ? acc + Number(account.amount)
        : acc - Number(account.amount);
    }, 0);

    handleSuccess(res, { ...client, balance });
  } catch (error) {
    handleError(res, error);
  }
};

export const createClient = async (req: Request, res: Response) => {
  try {
    const { name, email, phone, address, notes, taxId } = req.body;

    const client = await prisma.client.create({
      data: {
        name,
        email,
        phone,
        address,
        notes,
        taxId,
        businessId: req.user!.businessId,
      },
    });

    handleSuccess(res, client, 201);
  } catch (error) {
    handleError(res, error);
  }
};

export const updateClient = async (req: Request, res: Response) => {
  try {
    const { name, email, phone, address, notes, taxId } = req.body;

    const client = await prisma.client.update({
      where: { id: req.params.id },
      data: { name, email, phone, address, notes, taxId },
    });

    handleSuccess(res, client);
  } catch (error) {
    handleError(res, error);
  }
};

export const deleteClient = async (req: Request, res: Response) => {
  try {
    await prisma.client.delete({ where: { id: req.params.id } });
    handleSuccess(res, { message: 'Client deleted' });
  } catch (error) {
    handleError(res, error);
  }
};

export const createClientAccountEntry = async (req: Request, res: Response) => {
  try {
    const { clientId } = req.params;
    const { type, amount, description } = req.body;

    const entry = await prisma.clientAccount.create({
      data: {
        type,
        amount,
        description,
        clientId,
      },
    });

    handleSuccess(res, entry, 201);
  } catch (error) {
    handleError(res, error);
  }
};
