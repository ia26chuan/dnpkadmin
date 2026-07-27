import { Request, Response } from 'express';
import prisma from '../config/database';
import { handleSuccess, handleError, handlePaginated, getPaginationParams, getSearchFilter } from '../utils/helpers';

export const getProducts = async (req: Request, res: Response) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const search = req.query.search as string;
    const categoryId = req.query.categoryId as string;
    const favorites = req.query.favorites === 'true';
    const isActive = req.query.isActive as string;

    const where: any = {
      businessId: req.user!.businessId,
    };

    if (isActive === 'true') {
      where.isActive = true;
    } else if (isActive === 'false') {
      where.isActive = false;
    }

    if (search) {
      where.OR = getSearchFilter(search, ['name', 'description', 'sku']).OR;
    }

    if (categoryId) {
      where.categoryId = categoryId;
    }

    if (favorites) {
      where.isFavorite = true;
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: {
          category: { select: { id: true, name: true, color: true, tipoEntrega: true } },
          subcategory: { select: { id: true, name: true } },
          modifiers: {
            include: { options: { where: { isActive: true } } },
            orderBy: { sortOrder: 'asc' },
          },
          ingredient: { select: { id: true, imageUrl: true } },
        },
        skip,
        take: limit,
        orderBy: [{ isFavorite: 'desc' }, { sortOrder: 'asc' }, { name: 'asc' }],
      }),
      prisma.product.count({ where }),
    ]);

    handlePaginated(res, products, total, page, limit);
  } catch (error) {
    handleError(res, error);
  }
};

export const getProduct = async (req: Request, res: Response) => {
  try {
    const product = await prisma.product.findFirst({
      where: { id: req.params.id, businessId: req.user!.businessId },
      include: {
        category: true,
        subcategory: true,
        modifiers: {
          include: { options: true },
          orderBy: { sortOrder: 'asc' },
        },
        recipes: {
          include: { ingredient: true },
        },
      },
    });

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    handleSuccess(res, product);
  } catch (error) {
    handleError(res, error);
  }
};

export const createProduct = async (req: Request, res: Response) => {
  try {
    const {
      name,
      description,
      price,
      cost,
      sku,
      barcode,
      imageUrl,
      categoryId,
      subcategoryId,
      isFavorite,
      trackStock,
      stock,
      lowStockAlert,
      modifiers,
    } = req.body;

    const product = await prisma.product.create({
      data: {
        name,
        description,
        price,
        cost,
        sku,
        barcode,
        imageUrl,
        isFavorite,
        trackStock,
        stock,
        lowStockAlert,
        businessId: req.user!.businessId,
        categoryId,
        subcategoryId,
        modifiers: modifiers
          ? {
              create: modifiers.map((mod: any) => ({
                name: mod.name,
                isRequired: mod.isRequired,
                maxSelections: mod.maxSelections,
                options: {
                  create: mod.options?.map((opt: any) => ({
                    name: opt.name,
                    additionalPrice: opt.additionalPrice,
                  })) || [],
                },
              })),
            }
          : undefined,
      },
      include: {
        category: true,
        modifiers: { include: { options: true } },
      },
    });

    handleSuccess(res, product, 201);
  } catch (error) {
    handleError(res, error);
  }
};

export const updateProduct = async (req: Request, res: Response) => {
  try {
    const {
      name,
      description,
      price,
      cost,
      sku,
      barcode,
      imageUrl,
      categoryId,
      subcategoryId,
      isFavorite,
      trackStock,
      stock,
      lowStockAlert,
      sortOrder,
    } = req.body;

    const product = await prisma.product.update({
      where: { id: req.params.id },
      data: {
        name,
        description,
        price,
        cost,
        sku,
        barcode,
        imageUrl,
        isFavorite,
        trackStock,
        stock,
        lowStockAlert,
        sortOrder,
        categoryId,
        subcategoryId,
      },
      include: { category: true },
    });

    handleSuccess(res, product);
  } catch (error) {
    handleError(res, error);
  }
};

export const deleteProduct = async (req: Request, res: Response) => {
  try {
    await prisma.product.update({
      where: { id: req.params.id },
      data: { isActive: false },
    });

    handleSuccess(res, { message: 'Product deleted' });
  } catch (error) {
    handleError(res, error);
  }
};

export const toggleFavorite = async (req: Request, res: Response) => {
  try {
    const product = await prisma.product.findUnique({
      where: { id: req.params.id },
      select: { isFavorite: true },
    });

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const updated = await prisma.product.update({
      where: { id: req.params.id },
      data: { isFavorite: !product.isFavorite },
      select: { id: true, isFavorite: true },
    });

    handleSuccess(res, updated);
  } catch (error) {
    handleError(res, error);
  }
};

export const updateStock = async (req: Request, res: Response) => {
  try {
    const { adjustment, notes } = req.body;

    const product = await prisma.product.findUnique({
      where: { id: req.params.id },
      select: { stock: true, name: true },
    });

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const newStock = product.stock + adjustment;

    if (newStock < 0) {
      return res.status(400).json({ error: 'Stock cannot be negative' });
    }

    const updated = await prisma.product.update({
      where: { id: req.params.id },
      data: { stock: newStock },
      select: { id: true, stock: true },
    });

    handleSuccess(res, updated);
  } catch (error) {
    handleError(res, error);
  }
};
