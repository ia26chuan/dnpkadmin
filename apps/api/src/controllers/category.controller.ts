import { Request, Response } from 'express';
import prisma from '../config/database';
import { handleSuccess, handleError } from '../utils/helpers';

export const getCategories = async (req: Request, res: Response) => {
  try {
    const categories = await prisma.category.findMany({
      where: { businessId: req.user!.businessId, isActive: true },
      include: {
        subcategories: { orderBy: { sortOrder: 'asc' } },
        _count: { select: { products: true } },
      },
      orderBy: { sortOrder: 'asc' },
    });

    handleSuccess(res, categories);
  } catch (error) {
    handleError(res, error);
  }
};

export const getCategory = async (req: Request, res: Response) => {
  try {
    const category = await prisma.category.findFirst({
      where: { id: req.params.id, businessId: req.user!.businessId },
      include: {
        subcategories: { orderBy: { sortOrder: 'asc' } },
        products: { where: { isActive: true }, orderBy: { sortOrder: 'asc' } },
      },
    });

    if (!category) {
      return res.status(404).json({ error: 'Category not found' });
    }

    handleSuccess(res, category);
  } catch (error) {
    handleError(res, error);
  }
};

export const createCategory = async (req: Request, res: Response) => {
  try {
    const { name, description, color } = req.body;

    const category = await prisma.category.create({
      data: {
        name,
        description,
        color,
        businessId: req.user!.businessId,
      },
    });

    handleSuccess(res, category, 201);
  } catch (error) {
    handleError(res, error);
  }
};

export const updateCategory = async (req: Request, res: Response) => {
  try {
    const { name, description, color, sortOrder, isActive, tipoEntrega } = req.body;

    const category = await prisma.category.update({
      where: { id: req.params.id },
      data: { name, description, color, sortOrder, isActive, tipoEntrega },
    });

    handleSuccess(res, category);
  } catch (error) {
    handleError(res, error);
  }
};

export const deleteCategory = async (req: Request, res: Response) => {
  try {
    // Soft delete - set isActive to false
    await prisma.category.update({
      where: { id: req.params.id },
      data: { isActive: false },
    });

    handleSuccess(res, { message: 'Category deleted' });
  } catch (error) {
    handleError(res, error);
  }
};

// Subcategories
export const createSubcategory = async (req: Request, res: Response) => {
  try {
    const { name } = req.body;
    const { categoryId } = req.params;

    const subcategory = await prisma.subcategory.create({
      data: {
        name,
        categoryId,
      },
    });

    handleSuccess(res, subcategory, 201);
  } catch (error) {
    handleError(res, error);
  }
};

export const deleteSubcategory = async (req: Request, res: Response) => {
  try {
    await prisma.subcategory.delete({
      where: { id: req.params.id },
    });

    handleSuccess(res, { message: 'Subcategory deleted' });
  } catch (error) {
    handleError(res, error);
  }
};
