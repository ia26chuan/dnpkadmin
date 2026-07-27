import { Request, Response } from 'express';
import crypto from 'crypto';
import prisma from '../config/database';
import { handleSuccess, handleError, handlePaginated, getPaginationParams } from '../utils/helpers';

export const getOrders = async (req: Request, res: Response) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const status = req.query.status as string;
    const tipoEntrega = req.query.tipoEntrega as string;
    const tableId = req.query.tableId as string;
    const eventId = req.query.eventId as string;

    const where: any = {
      businessId: req.user!.businessId,
    };

    if (status) {
      const statuses = status.split(',');
      where.status = statuses.length > 1 ? { in: statuses } : status;
    }
    if (tableId) where.tableId = tableId;
    if (eventId) where.eventId = eventId;

    // Filtro por tipoEntrega de items
    let extraWhere: any = {};
    if (tipoEntrega) {
      extraWhere = { items: { some: { tipoEntrega: tipoEntrega } } };
    }

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where: { ...where, ...extraWhere },
        include: {
          table: { select: { id: true, number: true, name: true } },
          user: { select: { id: true, name: true } },
          client: { select: { id: true, name: true } },
          event: { select: { id: true, name: true, date: true } },
          cashRegister: { select: { id: true, name: true } },
          items: {
            include: {
              product: { select: { id: true, name: true } },
              modifiers: true,
            },
          },
          payments: {
            include: { paymentMethod: { select: { name: true } } },
          },
        },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.order.count({ where: { ...where, ...extraWhere } }),
    ]);

    handlePaginated(res, orders, total, page, limit);
  } catch (error) {
    handleError(res, error);
  }
};

export const getOrder = async (req: Request, res: Response) => {
  try {
    const order = await prisma.order.findFirst({
      where: { id: req.params.id, businessId: req.user!.businessId },
      include: {
        table: true,
        user: { select: { id: true, name: true } },
        client: true,
        items: {
          include: {
            product: true,
            modifiers: { include: { modifierOption: true } },
          },
        },
        payments: {
          include: { paymentMethod: true },
        },
      },
    });

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    handleSuccess(res, order);
  } catch (error) {
    handleError(res, error);
  }
};

export const createOrder = async (req: Request, res: Response) => {
  try {
    const data: any = req.body;

    // Calculate order totals
    let subtotal = 0;
    const itemsData = [];

    let hasBarra = false;
    let hasCocina = false;

    for (const item of data.items) {
      const product = await prisma.product.findUnique({
        where: { id: item.productId },
        select: { price: true, cost: true, category: { select: { tipoEntrega: true } } },
      });

      if (!product) {
        return res.status(400).json({ error: `Product ${item.productId} not found` });
      }

      const tipoEntrega = product.category?.tipoEntrega || 'CAJA';
      if (tipoEntrega === 'BARRA') hasBarra = true;
      else if (tipoEntrega === 'COCINA') hasCocina = true;

      // Calculate modifier prices
      let modifierTotal = 0;
      const modifierOptionsData = [];

      if (item.modifierOptionIds?.length) {
        for (const optionId of item.modifierOptionIds) {
          const option = await prisma.modifierOption.findUnique({
            where: { id: optionId },
            select: { additionalPrice: true, name: true, modifier: { select: { name: true } } },
          });

          if (option) {
            modifierTotal += Number(option.additionalPrice);
            modifierOptionsData.push({
              modifierOptionId: optionId,
              name: `${option.modifier.name}: ${option.name}`,
              additionalPrice: option.additionalPrice,
            });
          }
        }
      }

      const itemSubtotal = (Number(product.price) + modifierTotal) * item.quantity;
      subtotal += itemSubtotal;

      itemsData.push({
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: product.price,
        costPrice: product.cost,
        subtotal: itemSubtotal,
        notes: item.notes,
        tipoEntrega,
        modifiers: {
          create: modifierOptionsData,
        },
      });
    }

    // Calculate discount
    let discountAmount = 0;
    if (data.discountType && data.discountValue) {
      if (data.discountType === 'PERCENTAGE') {
        discountAmount = subtotal * (data.discountValue / 100);
      } else {
        discountAmount = data.discountValue;
      }
    }

    // Get business tax rate (default 0)
    const total = subtotal - discountAmount;

    // Generar QR token si hay items BARRA
    const qrToken = hasBarra ? crypto.randomUUID() : null;

    // Create order
    const order = await prisma.order.create({
      data: {
        subtotal,
        discountType: data.discountType,
        discountValue: data.discountValue,
        discountAmount,
        total,
        notes: data.notes,
        customerCount: data.customerCount || 1,
        label: data.label,
        biperNumber: data.biperNumber ?? null,
        qrToken,
        businessId: req.user!.businessId,
        userId: req.user!.userId,
        tableId: data.tableId,
        clientId: data.clientId,
        eventId: data.eventId || null,
        cashRegisterId: data.cashRegisterId || null,
        items: {
          create: itemsData,
        },
      },
      include: {
        table: true,
        items: {
          include: {
            product: { select: { name: true } },
            modifiers: true,
          },
        },
      },
    });

    // Deduct stock based on recipes
    for (const item of data.items) {
      const recipes = await prisma.recipe.findMany({
        where: { productId: item.productId },
        include: { ingredient: true },
      });

      for (const recipe of recipes) {
        const totalNeeded = Number(recipe.quantity) * item.quantity;
        const newStock = Number(recipe.ingredient.currentStock) - totalNeeded;
        const finalStock = Math.max(0, newStock);

        // Update ingredient stock + auto-deactivate if 0
        await prisma.ingredient.update({
          where: { id: recipe.ingredientId },
          data: {
            currentStock: finalStock,
            isActive: finalStock > 0,
          },
        });

        // Create stock movement
        await prisma.stockMovement.create({
          data: {
            type: 'CONSUMPTION',
            quantity: totalNeeded,
            notes: `Pedido #${order.orderNumber} - ${item.quantity}x ${order.items.find(i => i.productId === item.productId)?.product?.name || 'producto'}`,
            ingredientId: recipe.ingredientId,
            businessId: req.user!.businessId,
          },
        });

        // Auto-deactivate products if ingredient stock reaches 0
        if (finalStock <= 0) {
          const { autoDeactivateProductsByIngredient } = await import('./stock.controller');
          await autoDeactivateProductsByIngredient(recipe.ingredientId, req.user!.businessId);
        }
      }
    }

    // Update table status if applicable
    if (data.tableId) {
      await prisma.table.update({
        where: { id: data.tableId },
        data: { status: 'OCCUPIED' },
      });
    }

    // Emit socket event for kitchen display
    req.io?.to(`kitchen:${req.user!.businessId}`).emit('new:order', order);

    handleSuccess(res, order, 201);
  } catch (error) {
    handleError(res, error);
  }
};

export const updateOrderStatus = async (req: Request, res: Response) => {
  try {
    const { status } = req.body;

    const order = await prisma.order.update({
      where: { id: req.params.id },
      data: {
        status,
        closedAt: status === 'CLOSED' ? new Date() : undefined,
      },
      include: { table: true },
    });

    // If order is closed, free the table
    if (status === 'CLOSED' && order.tableId) {
      await prisma.table.update({
        where: { id: order.tableId },
        data: { status: 'FREE' },
      });
    }

    handleSuccess(res, order);
  } catch (error) {
    handleError(res, error);
  }
};

export const updateOrderItemStatus = async (req: Request, res: Response) => {
  try {
    const { status } = req.body;

    const item = await prisma.orderItem.update({
      where: { id: req.params.itemId },
      data: { status },
    });

    // Emit socket event
    req.io?.to(`order:${req.params.id}`).emit('item:updated', item);

    handleSuccess(res, item);
  } catch (error) {
    handleError(res, error);
  }
};

export const cancelOrder = async (req: Request, res: Response) => {
  try {
    const order = await prisma.order.update({
      where: { id: req.params.id },
      data: { status: 'CANCELLED' },
      include: { table: true },
    });

    // Free table if applicable
    if (order.tableId) {
      await prisma.table.update({
        where: { id: order.tableId },
        data: { status: 'FREE' },
      });
    }

    handleSuccess(res, order);
  } catch (error) {
    handleError(res, error);
  }
};
