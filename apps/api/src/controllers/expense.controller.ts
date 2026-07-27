import { Request, Response } from 'express';
import prisma from '../config/database';
import { handleSuccess, handleError, handlePaginated, getPaginationParams, getSearchFilter } from '../utils/helpers';

export const getExpenses = async (req: Request, res: Response) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const search = req.query.search as string;
    const categoryId = req.query.categoryId as string;

    const where: any = {
      businessId: req.user!.businessId,
    };

    if (search) {
      where.OR = getSearchFilter(search, ['description', 'notes']).OR;
    }

    if (categoryId) {
      where.categoryId = categoryId;
    }

    const [expenses, total] = await Promise.all([
      prisma.expense.findMany({
        where,
        include: {
          category: { select: { id: true, name: true } },
          supplier: { select: { id: true, name: true } },
        },
        skip,
        take: limit,
        orderBy: { date: 'desc' },
      }),
      prisma.expense.count({ where }),
    ]);

    handlePaginated(res, expenses, total, page, limit);
  } catch (error) {
    handleError(res, error);
  }
};

export const createExpense = async (req: Request, res: Response) => {
  try {
    const { description, amount, categoryId, supplierId, date, dueDate, notes } = req.body;

    const expense = await prisma.expense.create({
      data: {
        description,
        amount,
        categoryId,
        supplierId,
        date: date ? new Date(date) : new Date(),
        dueDate: dueDate ? new Date(dueDate) : null,
        notes,
        businessId: req.user!.businessId,
      },
      include: {
        category: { select: { name: true } },
        supplier: { select: { name: true } },
      },
    });

    handleSuccess(res, expense, 201);
  } catch (error) {
    handleError(res, error);
  }
};

export const updateExpense = async (req: Request, res: Response) => {
  try {
    const { description, amount, categoryId, supplierId, date, dueDate, isPaid, notes } = req.body;

    const expense = await prisma.expense.update({
      where: { id: req.params.id },
      data: {
        description,
        amount,
        categoryId,
        supplierId,
        date: date ? new Date(date) : undefined,
        dueDate: dueDate ? new Date(dueDate) : undefined,
        isPaid,
        notes,
      },
      include: {
        category: { select: { name: true } },
        supplier: { select: { name: true } },
      },
    });

    handleSuccess(res, expense);
  } catch (error) {
    handleError(res, error);
  }
};

export const deleteExpense = async (req: Request, res: Response) => {
  try {
    await prisma.expense.delete({ where: { id: req.params.id } });
    handleSuccess(res, { message: 'Expense deleted' });
  } catch (error) {
    handleError(res, error);
  }
};

export const getExpenseCategories = async (req: Request, res: Response) => {
  try {
    const categories = await prisma.expenseCategory.findMany({
      where: { businessId: req.user!.businessId },
      include: { _count: { select: { expenses: true } } },
      orderBy: { name: 'asc' },
    });

    handleSuccess(res, categories);
  } catch (error) {
    handleError(res, error);
  }
};

export const createExpenseCategory = async (req: Request, res: Response) => {
  try {
    const { name, description } = req.body;

    const category = await prisma.expenseCategory.create({
      data: {
        name,
        description,
        businessId: req.user!.businessId,
      },
    });

    handleSuccess(res, category, 201);
  } catch (error) {
    handleError(res, error);
  }
};
