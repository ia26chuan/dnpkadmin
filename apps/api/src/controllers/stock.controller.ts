import { Request, Response } from 'express';
import prisma from '../config/database';
import { handleSuccess, handleError } from '../utils/helpers';

// Get all products with stock info
export const getStockProducts = async (req: Request, res: Response) => {
  try {
    const { businessId } = req.user as any;
    const { search, lowStock, category } = req.query;

    const where: any = {
      businessId,
      trackStock: true,
    };

    if (search) {
      where.OR = [
        { name: { contains: search as string, mode: 'insensitive' } },
        { sku: { contains: search as string, mode: 'insensitive' } },
        { barcode: { contains: search as string, mode: 'insensitive' } },
      ];
    }

    // Note: lowStock filter is applied after fetch since Prisma can't compare fields dynamically

    if (category) {
      where.categoryId = category;
    }

    let products = await prisma.product.findMany({
      where,
      include: {
        category: true,
        stockMovements: {
          take: 5,
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: { name: 'asc' },
    });

    // Apply lowStock filter in code (can't compare fields in Prisma)
    if (lowStock === 'true') {
      products = products.filter(p => p.stock <= p.lowStockAlert);
    }

    // Calculate low stock products
    const lowStockCount = products.filter(p => p.stock <= p.lowStockAlert).length;
    const totalValue = products.reduce((sum, p) => sum + (Number(p.cost) || 0) * p.stock, 0);

    handleSuccess(res, {
      products,
      metrics: {
        totalProducts: products.length,
        lowStockCount,
        totalValue,
      },
    });
  } catch (error) {
    handleError(res, error);
  }
};

// Update product stock
export const updateStock = async (req: Request, res: Response) => {
  try {
    const { businessId, userId } = req.user as any;
    const { productId, quantity, type, notes, unitCost, supplierId, reference } = req.body;

    const product = await prisma.product.findFirst({
      where: { id: productId, businessId },
    });

    if (!product) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }

    // Calculate new stock
    let newStock = product.stock;
    switch (type) {
      case 'PURCHASE':
      case 'ADJUSTMENT':
      case 'RETURN':
        newStock += quantity;
        break;
      case 'CONSUMPTION':
      case 'WASTE':
      case 'TRANSFER':
        newStock -= quantity;
        break;
    }

    if (newStock < 0) {
      return res.status(400).json({ error: 'Stock no puede ser negativo' });
    }

    // Create stock movement and update product
    const [movement] = await prisma.$transaction([
      prisma.stockMovement.create({
        data: {
          type,
          quantity,
          unitCost,
          notes,
          reference,
          productId,
          supplierId,
          userId,
          businessId,
        },
      }),
      prisma.product.update({
        where: { id: productId },
        data: { stock: newStock },
      }),
    ]);

    handleSuccess(res, { movement, newStock });
  } catch (error) {
    handleError(res, error);
  }
};

// Get stock movements
export const getStockMovements = async (req: Request, res: Response) => {
  try {
    const { businessId } = req.user as any;
    const { productId, type, startDate, endDate, page = '1', limit = '50' } = req.query;

    const where: any = { businessId };

    if (productId) where.productId = productId;
    if (type) where.type = type;
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate as string);
      if (endDate) where.createdAt.lte = new Date(endDate as string);
    }

    const [movements, total] = await Promise.all([
      prisma.stockMovement.findMany({
        where,
        include: {
          product: { select: { name: true } },
          ingredient: { select: { name: true } },
          supplier: { select: { name: true } },
          invoice: { select: { invoiceNumber: true, invoiceType: true } },
          user: { select: { name: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (parseInt(page as string) - 1) * parseInt(limit as string),
        take: parseInt(limit as string),
      }),
      prisma.stockMovement.count({ where }),
    ]);

    handleSuccess(res, { movements, total, page: parseInt(page as string), limit: parseInt(limit as string) });
  } catch (error) {
    handleError(res, error);
  }
};

// Get stock metrics/analytics
export const getStockMetrics = async (req: Request, res: Response) => {
  try {
    const { businessId } = req.user as any;
    const { period = '30' } = req.query;

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(period as string));

    const [products, movements, allTrackedProducts] = await Promise.all([
      prisma.product.findMany({
        where: { businessId, trackStock: true },
        select: { id: true, name: true, stock: true, cost: true, lowStockAlert: true },
      }),
      prisma.stockMovement.findMany({
        where: {
          businessId,
          createdAt: { gte: startDate },
        },
        include: {
          product: { select: { name: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.product.findMany({
        where: {
          businessId,
          trackStock: true,
        },
        select: { id: true, name: true, stock: true, lowStockAlert: true },
      }),
    ]);

    // Filter low stock in code
    const lowStockProducts = allTrackedProducts.filter(p => p.stock <= p.lowStockAlert);

    // Calculate metrics
    const totalInventoryValue = products.reduce((sum, p) => sum + (Number(p.cost) || 0) * p.stock, 0);
    const purchases = movements.filter(m => m.type === 'PURCHASE');
    const totalPurchases = purchases.reduce((sum, m) => sum + (Number(m.unitCost) || 0) * Number(m.quantity), 0);
    const totalMovements = movements.length;
    const movementsByType = movements.reduce((acc, m) => {
      acc[m.type] = (acc[m.type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Top products by movement frequency
    const productMovements = movements.reduce((acc, m) => {
      if (m.product) {
        const name = m.product.name;
        acc[name] = (acc[name] || 0) + Number(m.quantity);
      }
      return acc;
    }, {} as Record<string, number>);

    const topProducts = Object.entries(productMovements)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10)
      .map(([name, quantity]) => ({ name, quantity }));

    handleSuccess(res, {
      metrics: {
        totalProducts: products.length,
        totalInventoryValue,
        totalPurchases,
        totalMovements,
        movementsByType,
        lowStockCount: lowStockProducts.length,
        lowStockProducts,
        topProducts,
      },
      movements: movements.slice(0, 20),
    });
  } catch (error) {
    handleError(res, error);
  }
};

// Get invoices
export const getInvoices = async (req: Request, res: Response) => {
  try {
    const { businessId } = req.user as any;
    const { status, supplierId } = req.query;

    const where: any = { businessId };
    if (status) where.status = status;
    if (supplierId) where.supplierId = supplierId;

    const invoices = await prisma.invoice.findMany({
      where,
      include: {
        supplier: { select: { name: true } },
        user: { select: { id: true, name: true } },
        requestedBy: { select: { id: true, name: true } },
        items: true,
        _count: { select: { stockMovements: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    handleSuccess(res, invoices);
  } catch (error) {
    handleError(res, error);
  }
};

// Create invoice (from upload/scan)
export const createInvoice = async (req: Request, res: Response) => {
  try {
    const { businessId, userId } = req.user as any;
    const { invoiceNumber, invoiceType, supplierName, supplierId, date, totalAmount, taxAmount, imageUrl, rawText, items, notes, requestedById } = req.body;

    const invoice = await prisma.invoice.create({
      data: {
        invoiceNumber,
        invoiceType,
        supplierName,
        supplierId,
        date: date ? new Date(date) : new Date(),
        totalAmount,
        taxAmount,
        imageUrl,
        rawText,
        notes,
        businessId,
        userId,
        requestedById: requestedById || null,
        items: items ? {
          create: items.map((item: any) => ({
            description: item.description,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            total: item.total,
            productId: item.productId,
          })),
        } : undefined,
      },
      include: {
        items: true,
        supplier: { select: { name: true } },
        user: { select: { id: true, name: true } },
        requestedBy: { select: { id: true, name: true } },
      },
    });

    handleSuccess(res, invoice);
  } catch (error) {
    handleError(res, error);
  }
};

// Process invoice - apply to stock
export const processInvoice = async (req: Request, res: Response) => {
  try {
    const { businessId, userId } = req.user as any;
    const { invoiceId } = req.params;

    const invoice = await prisma.invoice.findFirst({
      where: { id: invoiceId, businessId },
      include: { items: true },
    });

    if (!invoice) {
      return res.status(404).json({ error: 'Factura no encontrada' });
    }

    if (invoice.status === 'PROCESSED') {
      return res.status(400).json({ error: 'Factura ya procesada' });
    }

    // Create stock movements for each item
    const movements = [];
    for (const item of invoice.items) {
      if (item.productId) {
        const movement = await prisma.stockMovement.create({
          data: {
            type: 'PURCHASE',
            quantity: item.quantity,
            unitCost: item.unitPrice,
            reference: `Factura ${invoice.invoiceNumber}`,
            productId: item.productId,
            supplierId: invoice.supplierId,
            invoiceId: invoice.id,
            userId,
            businessId,
          },
        });
        movements.push(movement);

        // Update product stock
        await prisma.product.update({
          where: { id: item.productId },
          data: {
            stock: {
              increment: Number(item.quantity),
            },
          },
        });
      }
    }

    // Update invoice status
    await prisma.invoice.update({
      where: { id: invoiceId },
      data: { status: 'PROCESSED' },
    });

    handleSuccess(res, { message: 'Factura procesada', movementsCount: movements.length });
  } catch (error) {
    handleError(res, error);
  }
};

// Delete invoice
export const deleteInvoice = async (req: Request, res: Response) => {
  try {
    const { businessId } = req.user as any;
    const { id } = req.params;

    const invoice = await prisma.invoice.findFirst({
      where: { id, businessId },
    });

    if (!invoice) {
      return res.status(404).json({ error: 'Factura no encontrada' });
    }

    if (invoice.status === 'PROCESSED') {
      return res.status(400).json({ error: 'No se puede eliminar una factura procesada' });
    }

    await prisma.invoice.delete({ where: { id } });
    handleSuccess(res, { message: 'Factura eliminada' });
  } catch (error) {
    handleError(res, error);
  }
};

// ==================== INGREDIENTS ====================

// Update ingredient
export const updateIngredient = async (req: Request, res: Response) => {
  try {
    const { businessId } = req.user as any;
    const { id } = req.params;
    const { name, unit, costPerUnit, currentStock, lowStockAlert, categoryId, imageUrl } = req.body;

    const ingredient = await prisma.ingredient.findFirst({
      where: { id, businessId },
    });

    if (!ingredient) {
      return res.status(404).json({ error: 'Ingrediente no encontrado' });
    }

    const updated = await prisma.ingredient.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(unit !== undefined && { unit }),
        ...(costPerUnit !== undefined && { costPerUnit }),
        ...(currentStock !== undefined && { currentStock }),
        ...(lowStockAlert !== undefined && { lowStockAlert }),
        ...(categoryId !== undefined && { categoryId }),
        ...(imageUrl !== undefined && { imageUrl }),
      },
      include: { category: true },
    });

    handleSuccess(res, updated);
  } catch (error) {
    handleError(res, error);
  }
};

// Get all ingredients
export const getIngredients = async (req: Request, res: Response) => {
  try {
    const { businessId } = req.user as any;
    const { search, lowStock, categoryId } = req.query;

    const where: any = { businessId };

    if (search) {
      where.name = { contains: search as string, mode: 'insensitive' };
    }
    if (categoryId) where.categoryId = categoryId;

    const ingredients = await prisma.ingredient.findMany({
      where,
      include: {
        category: true,
        _count: { select: { recipes: true } },
      },
      orderBy: { name: 'asc' },
    });

    const filtered = lowStock === 'true'
      ? ingredients.filter(i => Number(i.currentStock) <= Number(i.lowStockAlert))
      : ingredients;

    handleSuccess(res, filtered);
  } catch (error) {
    handleError(res, error);
  }
};

// Create ingredient
export const createIngredient = async (req: Request, res: Response) => {
  try {
    const { businessId } = req.user as any;
    const { name, unit, costPerUnit, currentStock, lowStockAlert, categoryId, imageUrl } = req.body;

    const ingredient = await prisma.ingredient.create({
      data: { name, unit, costPerUnit, currentStock: currentStock || 0, lowStockAlert: lowStockAlert || 5, categoryId, businessId, imageUrl },
      include: { category: true },
    });

    handleSuccess(res, ingredient);
  } catch (error) {
    handleError(res, error);
  }
};

// Update ingredient stock
export const updateIngredientStock = async (req: Request, res: Response) => {
  try {
    const { businessId, userId } = req.user as any;
    const { ingredientId, quantity, type, notes, unitCost, supplierId } = req.body;

    const ingredient = await prisma.ingredient.findFirst({
      where: { id: ingredientId, businessId },
    });

    if (!ingredient) {
      return res.status(404).json({ error: 'Ingrediente no encontrado' });
    }

    let newStock = Number(ingredient.currentStock);
    switch (type) {
      case 'PURCHASE':
      case 'ADJUSTMENT':
      case 'RETURN':
        newStock += Number(quantity);
        break;
      case 'CONSUMPTION':
      case 'WASTE':
      case 'TRANSFER':
        newStock -= Number(quantity);
        break;
    }

    if (newStock < 0) {
      return res.status(400).json({ error: 'Stock no puede ser negativo' });
    }

    const [movement] = await prisma.$transaction([
      prisma.stockMovement.create({
        data: {
          type,
          quantity: Number(quantity),
          unitCost: unitCost || null,
          notes,
          ingredientId,
          supplierId: supplierId || null,
          userId,
          businessId,
        },
      }),
      prisma.ingredient.update({
        where: { id: ingredientId },
        data: {
          currentStock: newStock,
          isActive: newStock > 0,
        },
      }),
    ]);

    handleSuccess(res, { movement, newStock });

    // Auto-deactivate products if ingredient stock reaches 0
    if (newStock <= 0) {
      await autoDeactivateProductsByIngredient(ingredientId, businessId);
    }

    // Auto-reactivate ingredient and products if stock is back above 0
    if (newStock > 0) {
      await autoReactivateIngredientAndProducts(ingredientId, businessId);
    }
  } catch (error) {
    handleError(res, error);
  }
};

export const getIngredientCategories = async (req: Request, res: Response) => {
  try {
    const categories = await prisma.ingredientCategory.findMany({
      include: { _count: { select: { ingredients: true } } },
      orderBy: { sortOrder: 'asc' },
    });
    handleSuccess(res, categories);
  } catch (error) {
    handleError(res, error);
  }
};

export const createIngredientCategory = async (req: Request, res: Response) => {
  try {
    const { name, sortOrder } = req.body;
    const category = await prisma.ingredientCategory.create({
      data: { name, sortOrder: sortOrder || 0 },
    });
    handleSuccess(res, category);
  } catch (error) {
    handleError(res, error);
  }
};

// ==================== RECIPES ====================

// Get recipes for a product
export const getProductRecipes = async (req: Request, res: Response) => {
  try {
    const { productId } = req.params;

    const recipes = await prisma.recipe.findMany({
      where: { productId },
      include: {
        ingredient: {
          include: { category: true },
        },
      },
    });

    handleSuccess(res, recipes);
  } catch (error) {
    handleError(res, error);
  }
};

// Add or update recipe ingredient
export const upsertRecipe = async (req: Request, res: Response) => {
  try {
    const { productId, ingredientId, quantity } = req.body;

    const recipe = await prisma.recipe.upsert({
      where: { productId_ingredientId: { productId, ingredientId } },
      update: { quantity: Number(quantity) },
      create: { productId, ingredientId, quantity: Number(quantity) },
      include: { ingredient: true },
    });

    handleSuccess(res, recipe);
  } catch (error) {
    handleError(res, error);
  }
};

// Delete recipe ingredient
export const deleteRecipeIngredient = async (req: Request, res: Response) => {
  try {
    const { productId, ingredientId } = req.params;

    await prisma.recipe.delete({
      where: { productId_ingredientId: { productId, ingredientId } },
    });

    handleSuccess(res, { message: 'Ingrediente eliminado de la receta' });
  } catch (error) {
    handleError(res, error);
  }
};

// ==================== TOGGLE ACTIVE STATUS ====================

// Helper: auto-deactivate products that use an ingredient with 0 stock or inactive
export const autoDeactivateProductsByIngredient = async (ingredientId: string, businessId: string) => {
  // 1. Find products that have this ingredient linked directly (ingredientId field)
  const directProducts = await prisma.product.findMany({
    where: { ingredientId, businessId },
    select: { id: true },
  });

  // 2. Find products that use this ingredient via recipes
  const recipes = await prisma.recipe.findMany({
    where: { ingredientId },
    select: { productId: true },
  });

  // Combine all product IDs
  const allProductIds = [
    ...directProducts.map(p => p.id),
    ...recipes.map(r => r.productId),
  ];

  // Remove duplicates
  const uniqueProductIds = [...new Set(allProductIds)];

  if (uniqueProductIds.length === 0) return;

  // Check each product: deactivate if ANY of its ingredients is inactive or has 0 stock
  for (const productId of uniqueProductIds) {
    // Get the product to check if it has a direct ingredient link
    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { ingredientId: true },
    });

    // If product has a direct ingredient link, check only that ingredient
    if (product?.ingredientId) {
      const linkedIngredient = await prisma.ingredient.findUnique({
        where: { id: product.ingredientId },
        select: { isActive: true, currentStock: true },
      });

      if (linkedIngredient && (!linkedIngredient.isActive || Number(linkedIngredient.currentStock) <= 0)) {
        await prisma.product.update({
          where: { id: productId },
          data: { isActive: false },
        });
      }
    } else {
      // Check via recipes
      const productRecipes = await prisma.recipe.findMany({
        where: { productId },
        include: { ingredient: { select: { id: true, isActive: true, currentStock: true } } },
      });

      const hasInactiveOrEmpty = productRecipes.some(
        r => !r.ingredient.isActive || Number(r.ingredient.currentStock) <= 0
      );

      if (hasInactiveOrEmpty) {
        await prisma.product.update({
          where: { id: productId },
          data: { isActive: false },
        });
      }
    }
  }
};

export const autoActivateProductsByIngredient = async (ingredientId: string, businessId: string) => {
  // 1. Find products that have this ingredient linked directly (ingredientId field)
  const directProducts = await prisma.product.findMany({
    where: { ingredientId, businessId },
    select: { id: true },
  });

  // 2. Find products that use this ingredient via recipes
  const recipes = await prisma.recipe.findMany({
    where: { ingredientId },
    select: { productId: true },
  });

  const allProductIds = [
    ...directProducts.map(p => p.id),
    ...recipes.map(r => r.productId),
  ];

  const uniqueProductIds = [...new Set(allProductIds)];
  if (uniqueProductIds.length === 0) return;

  for (const productId of uniqueProductIds) {
    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { ingredientId: true, isActive: true },
    });

    // Skip if already active
    if (product?.isActive) continue;

    if (product?.ingredientId) {
      // Direct link: activate only if that ingredient is active and has stock
      const linkedIngredient = await prisma.ingredient.findUnique({
        where: { id: product.ingredientId },
        select: { isActive: true, currentStock: true },
      });

      if (linkedIngredient && linkedIngredient.isActive && Number(linkedIngredient.currentStock) > 0) {
        await prisma.product.update({
          where: { id: productId },
          data: { isActive: true },
        });
      }
    } else {
      // Recipe-based: activate only if ALL ingredients are active and have stock
      const productRecipes = await prisma.recipe.findMany({
        where: { productId },
        include: { ingredient: { select: { id: true, isActive: true, currentStock: true } } },
      });

      const allOk = productRecipes.every(
        r => r.ingredient.isActive && Number(r.ingredient.currentStock) > 0
      );

      if (allOk && productRecipes.length > 0) {
        await prisma.product.update({
          where: { id: productId },
          data: { isActive: true },
        });
      }
    }
  }
};

export const autoReactivateIngredientAndProducts = async (ingredientId: string, businessId: string) => {
  // Reactivate the ingredient
  const ingredient = await prisma.ingredient.findUnique({
    where: { id: ingredientId },
    select: { isActive: true, currentStock: true },
  });

  if (ingredient && !ingredient.isActive && Number(ingredient.currentStock) > 0) {
    await prisma.ingredient.update({
      where: { id: ingredientId },
      data: { isActive: true },
    });
  }

  // Reactivate linked products
  await autoActivateProductsByIngredient(ingredientId, businessId);
};

// Toggle ingredient active status
export const toggleIngredientActive = async (req: Request, res: Response) => {
  try {
    const { businessId } = req.user as any;
    const { id } = req.params;

    const ingredient = await prisma.ingredient.findFirst({
      where: { id, businessId },
      select: { id: true, isActive: true },
    });

    if (!ingredient) {
      return res.status(404).json({ error: 'Ingrediente no encontrado' });
    }

    const newActiveState = !ingredient.isActive;
    await prisma.ingredient.update({
      where: { id },
      data: { isActive: newActiveState },
    });

    // If deactivating, auto-deactivate products that use this ingredient
    if (!newActiveState) {
      await autoDeactivateProductsByIngredient(id, businessId);
    } else {
      // If activating, auto-activate products that use this ingredient
      await autoActivateProductsByIngredient(id, businessId);
    }

    handleSuccess(res, { id, isActive: newActiveState });
  } catch (error) {
    handleError(res, error);
  }
};

// Toggle product active status
export const toggleProductActive = async (req: Request, res: Response) => {
  try {
    const { businessId } = req.user as any;
    const { id } = req.params;

    const product = await prisma.product.findFirst({
      where: { id, businessId },
      select: { id: true, isActive: true },
    });

    if (!product) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }

    const updated = await prisma.product.update({
      where: { id },
      data: { isActive: !product.isActive },
      select: { id: true, isActive: true },
    });

    handleSuccess(res, updated);
  } catch (error) {
    handleError(res, error);
  }
};