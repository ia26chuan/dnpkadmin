import { Request, Response } from 'express';
import crypto from 'crypto';
import prisma from '../config/database';
import { handleSuccess, handleError } from '../utils/helpers';

export const createSale = async (req: Request, res: Response) => {
  try {
    const data = req.body;
    const { businessId, userId } = req.user as any;

    // 1. Crear la orden/venta
    let subtotal = 0;
    const itemsData = [];
    let hasBarra = false;
    let hasCocina = false;

    for (const item of data.items) {
      const product = await prisma.product.findUnique({
        where: { id: item.productId },
        select: { price: true, cost: true, name: true, category: { select: { tipoEntrega: true } } },
      });
      if (!product) return res.status(400).json({ error: `Producto ${item.productId} no encontrado` });

      const tipoEntrega = product.category?.tipoEntrega || 'CAJA';
      if (tipoEntrega === 'BARRA') hasBarra = true;
      if (tipoEntrega === 'COCINA') hasCocina = true;

      let modifierTotal = 0;
      const modifierOptionsData: any[] = [];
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

      const isCajaItem = tipoEntrega === 'CAJA';
      itemsData.push({
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: product.price,
        costPrice: product.cost,
        subtotal: itemSubtotal,
        notes: item.notes,
        tipoEntrega,
        status: isCajaItem ? ('DELIVERED' as const) : ('PENDING' as const),
        deliveredAt: isCajaItem ? new Date() : null,
        modifiers: { create: modifierOptionsData },
      });
    }

    const total = subtotal;
    const hasPendingItems = hasBarra || hasCocina;

    // QR token si hay items BARRA
    const qrToken = hasBarra ? crypto.randomUUID() : null;

    const order = await prisma.order.create({
      data: {
        subtotal,
        total,
        notes: data.notes,
        customerCount: data.customerCount || 1,
        biperNumber: data.biperNumber ?? null,
        qrToken,
        businessId,
        userId,
        tableId: data.tableId || null,
        clientId: data.clientId || null,
        eventId: data.eventId || null,
        cashRegisterId: data.cashRegisterId || null,
        status: hasPendingItems ? 'PENDING' : 'CLOSED',
        closedAt: hasPendingItems ? null : new Date(),
        items: { create: itemsData },
      },
      include: {
        items: {
          include: {
            product: { select: { id: true, name: true } },
            modifiers: true,
          },
        },
        cashRegister: { select: { id: true, name: true } },
        user: { select: { id: true, name: true } },
        table: { select: { id: true, number: true } },
      },
    });

    // 2. Registrar pago
    if (data.payment) {
      await prisma.payment.create({
        data: {
          amount: data.payment.amount,
          paymentMethodId: data.payment.paymentMethodId,
          orderId: order.id,
        },
      });
    }

    // 2b. Registrar movimiento en caja
    if (data.cashRegisterId) {
      await prisma.cashMovement.create({
        data: {
          type: 'SALE',
          amount: total,
          description: `Venta #${order.orderNumber}`,
          cashRegisterId: data.cashRegisterId,
          userId,
        },
      });
      await prisma.cashRegister.update({
        where: { id: data.cashRegisterId },
        data: { currentBalance: { increment: total } },
      });
    }

    // 3. Descontar stock
    for (const item of data.items) {
      const recipes = await prisma.recipe.findMany({
        where: { productId: item.productId },
        include: { ingredient: true },
      });
      for (const recipe of recipes) {
        const totalNeeded = Number(recipe.quantity) * item.quantity;
        const newStock = Number(recipe.ingredient.currentStock) - totalNeeded;
        const finalStock = Math.max(0, newStock);
        await prisma.ingredient.update({
          where: { id: recipe.ingredientId },
          data: {
            currentStock: finalStock,
            isActive: finalStock > 0,
          },
        });
        await prisma.stockMovement.create({
          data: {
            type: 'CONSUMPTION',
            quantity: totalNeeded,
            notes: `Venta #${order.orderNumber} - ${item.quantity}x ${item.productId}`,
            ingredientId: recipe.ingredientId,
            businessId,
          },
        });
        // Auto-deactivate products if ingredient stock reaches 0
        if (finalStock <= 0) {
          const { autoDeactivateProductsByIngredient } = await import('./stock.controller');
          await autoDeactivateProductsByIngredient(recipe.ingredientId, businessId);
        }
      }
    }

    // 4. Actualizar mesa si aplica
    if (data.tableId) {
      await prisma.table.update({
        where: { id: data.tableId },
        data: { status: 'OCCUPIED' },
      });
    }

    // 5. Acumular puntos de fidelización si hay cliente
    if (data.clientId) {
      try {
        const loyaltyConfig = await prisma.loyaltyConfig.findUnique({
          where: { businessId },
        });

        if (loyaltyConfig) {
          const client = await prisma.client.findUnique({
            where: { id: data.clientId },
            select: { loyaltyTier: true },
          });

          const pointsPerDollar = Number(loyaltyConfig.pointsPerDollar);
          const multiplier = client?.loyaltyTier?.pointsMultiplier
            ? Number(client.loyaltyTier.pointsMultiplier)
            : 1;
          const earnedPoints = Math.floor(Number(order.total) * pointsPerDollar * multiplier);

          if (earnedPoints > 0) {
            await prisma.loyaltyPoints.create({
              data: {
                clientId: data.clientId,
                points: earnedPoints,
                type: 'EARNED',
                description: `Venta #${order.orderNumber}`,
                reference: order.id,
              },
            });

            // Actualizar tier del cliente
            const allPoints = await prisma.loyaltyPoints.findMany({
              where: { clientId: data.clientId },
            });
            const totalPoints = allPoints.reduce((acc, p) => {
              if (p.type === 'EARNED' || p.type === 'ADJUSTED') return acc + p.points;
              if (p.type === 'REDEEMED' || p.type === 'EXPIRED') return acc - p.points;
              return acc;
            }, 0);

            const tiers = await prisma.loyaltyTier.findMany({
              where: { configId: loyaltyConfig.id },
              orderBy: { minPoints: 'desc' },
            });
            const applicableTier = tiers.find((t) => totalPoints >= t.minPoints) ?? null;

            await prisma.client.update({
              where: { id: data.clientId },
              data: { loyaltyTierId: applicableTier?.id ?? null },
            });
          }
        }
      } catch (e) {
        console.error('Error acumulando puntos de fidelización:', e);
      }
    }

    // 6. Emitir socket
    req.io?.to(`kitchen:${businessId}`).emit('new:sale', order);
    if (hasBarra) req.io?.to(`bar:${businessId}`).emit('new:sale', order);

    handleSuccess(res, order, 201);
  } catch (error) {
    handleError(res, error);
  }
};

export const getSaleTickets = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const order = await prisma.order.findFirst({
      where: { id, businessId: (req.user as any).businessId },
      include: {
        items: {
          include: {
            product: { select: { id: true, name: true } },
            modifiers: true,
          },
        },
        cashRegister: { select: { id: true, name: true } },
        user: { select: { id: true, name: true } },
        table: { select: { id: true, number: true } },
      },
    });
    if (!order) return res.status(404).json({ error: 'Venta no encontrada' });

    // Agrupar items por tipoEntrega
    const cajaItems = order.items.filter((i) => i.tipoEntrega === 'CAJA');
    const barraItems = order.items.filter((i) => i.tipoEntrega === 'BARRA');
    const cocinaItems = order.items.filter((i) => i.tipoEntrega === 'COCINA');

    handleSuccess(res, {
      order,
      tickets: {
        caja: cajaItems.length > 0 ? { items: cajaItems, type: 'CAJA' } : null,
        barra: barraItems.length > 0 ? { items: barraItems, type: 'BARRA', qrToken: order.qrToken } : null,
        cocina: cocinaItems.length > 0 ? { items: cocinaItems, type: 'COCINA', biperNumber: order.biperNumber } : null,
      },
    });
  } catch (error) {
    handleError(res, error);
  }
};
