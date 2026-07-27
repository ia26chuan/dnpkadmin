import { Request, Response } from 'express';
import prisma from '../config/database';
import { handleSuccess, handleError, handlePaginated, getPaginationParams, getSearchFilter } from '../utils/helpers';

export const getSuppliers = async (req: Request, res: Response) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const search = req.query.search as string;

    const where: any = {
      businessId: req.user!.businessId,
    };

    if (search) {
      where.OR = getSearchFilter(search, ['name', 'contactName', 'email', 'phone']).OR;
    }

    const [suppliers, total] = await Promise.all([
      prisma.supplier.findMany({
        where,
        include: {
          _count: { select: { expenses: true, accounts: true } },
        },
        skip,
        take: limit,
        orderBy: { name: 'asc' },
      }),
      prisma.supplier.count({ where }),
    ]);

    handlePaginated(res, suppliers, total, page, limit);
  } catch (error) {
    handleError(res, error);
  }
};

export const getSupplier = async (req: Request, res: Response) => {
  try {
    const supplier = await prisma.supplier.findFirst({
      where: { id: req.params.id, businessId: req.user!.businessId },
      include: {
        expenses: {
          include: { category: { select: { name: true } } },
          orderBy: { date: 'desc' },
          take: 10,
        },
        accounts: {
          orderBy: { date: 'desc' },
        },
      },
    });

    if (!supplier) {
      return res.status(404).json({ error: 'Supplier not found' });
    }

    // Calculate balance
    const balance = supplier.accounts.reduce((acc, account) => {
      return account.type === 'CHARGE'
        ? acc + Number(account.amount)
        : acc - Number(account.amount);
    }, 0);

    handleSuccess(res, { ...supplier, balance });
  } catch (error) {
    handleError(res, error);
  }
};

export const createSupplier = async (req: Request, res: Response) => {
  try {
    const { name, contactName, email, phone, address, notes } = req.body;

    const supplier = await prisma.supplier.create({
      data: {
        name,
        contactName,
        email,
        phone,
        address,
        notes,
        businessId: req.user!.businessId,
      },
    });

    handleSuccess(res, supplier, 201);
  } catch (error) {
    handleError(res, error);
  }
};

export const updateSupplier = async (req: Request, res: Response) => {
  try {
    const { name, contactName, email, phone, address, notes } = req.body;

    const supplier = await prisma.supplier.update({
      where: { id: req.params.id },
      data: { name, contactName, email, phone, address, notes },
    });

    handleSuccess(res, supplier);
  } catch (error) {
    handleError(res, error);
  }
};

export const deleteSupplier = async (req: Request, res: Response) => {
  try {
    await prisma.supplier.delete({ where: { id: req.params.id } });
    handleSuccess(res, { message: 'Supplier deleted' });
  } catch (error) {
    handleError(res, error);
  }
};

export const createSupplierAccountEntry = async (req: Request, res: Response) => {
  try {
    const { supplierId } = req.params;
    const { type, amount, description } = req.body;

    const entry = await prisma.supplierAccount.create({
      data: {
        type,
        amount,
        description,
        supplierId,
      },
    });

    handleSuccess(res, entry, 201);
  } catch (error) {
    handleError(res, error);
  }
};
