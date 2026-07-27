import { Request, Response } from 'express';
import prisma from '../config/database';
import { handleSuccess, handleError } from '../utils/helpers';

export const getSalesReport = async (req: Request, res: Response) => {
  try {
    const { startDate, endDate, eventId } = req.query;
    
    const where: any = {
      businessId: req.user!.businessId,
      status: 'CLOSED',
    };

    if (startDate && endDate) {
      where.createdAt = {
        gte: new Date(startDate as string),
        lte: new Date(endDate as string),
      };
    }

    if (eventId) {
      where.eventId = eventId as string;
    }

    const orders = await prisma.order.findMany({
      where,
      include: {
        items: {
          include: { product: { select: { name: true, categoryId: true } } },
        },
        payments: {
          include: { paymentMethod: { select: { name: true } } },
        },
        user: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Calculate metrics
    const totalSales = orders.reduce((sum, o) => sum + Number(o.total), 0);
    const totalOrders = orders.length;
    const averageTicket = totalOrders > 0 ? totalSales / totalOrders : 0;

    // Sales by hour
    const salesByHour = Array.from({ length: 24 }, (_, i) => ({
      hour: i,
      total: 0,
      count: 0,
    }));

    orders.forEach((order) => {
      const hour = order.createdAt.getHours();
      salesByHour[hour].total += Number(order.total);
      salesByHour[hour].count += 1;
    });

    // Sales by payment method
    const paymentMethodMap = new Map<string, { total: number; count: number }>();
    orders.forEach((order) => {
      order.payments.forEach((payment) => {
        const name = payment.paymentMethod.name;
        const existing = paymentMethodMap.get(name) || { total: 0, count: 0 };
        paymentMethodMap.set(name, {
          total: existing.total + Number(payment.amount),
          count: existing.count + 1,
        });
      });
    });

    const paymentMethods = Array.from(paymentMethodMap.entries()).map(([name, data]) => ({
      name,
      ...data,
    }));

    // Top products
    const productMap = new Map<string, { name: string; quantity: number; total: number }>();
    orders.forEach((order) => {
      order.items.forEach((item) => {
        const existing = productMap.get(item.productId) || {
          name: item.product.name,
          quantity: 0,
          total: 0,
        };
        productMap.set(item.productId, {
          ...existing,
          quantity: existing.quantity + item.quantity,
          total: existing.total + Number(item.subtotal),
        });
      });
    });

    const topProducts = Array.from(productMap.values())
      .sort((a, b) => b.total - a.total)
      .slice(0, 10);

    // Sales by user
    const userMap = new Map<string, { name: string; total: number; count: number }>();
    orders.forEach((order) => {
      const name = order.user.name;
      const existing = userMap.get(order.userId) || { name, total: 0, count: 0 };
      userMap.set(order.userId, {
        ...existing,
        total: existing.total + Number(order.total),
        count: existing.count + 1,
      });
    });

    const salesByUser = Array.from(userMap.values());

    handleSuccess(res, {
      totalSales,
      totalOrders,
      averageTicket,
      salesByHour,
      paymentMethods,
      topProducts,
      salesByUser,
      period: {
        start: orders[orders.length - 1]?.createdAt || new Date(),
        end: orders[0]?.createdAt || new Date(),
      },
    });
  } catch (error) {
    handleError(res, error);
  }
};

export const getProductsReport = async (req: Request, res: Response) => {
  try {
    const { eventId } = req.query;

    const where: any = {
      businessId: req.user!.businessId,
      isActive: true,
    };

    const orderItemsWhere: any = {
      order: { status: 'CLOSED' },
    };

    if (eventId) {
      orderItemsWhere.order.eventId = eventId as string;
    }

    const products = await prisma.product.findMany({
      where,
      include: {
        category: { select: { name: true } },
        orderItems: {
          where: orderItemsWhere,
          select: { quantity: true, subtotal: true },
        },
      },
    });

    const report = products.map((product) => {
      const totalSold = product.orderItems.reduce((sum, item) => sum + item.quantity, 0);
      const totalRevenue = product.orderItems.reduce((sum, item) => sum + Number(item.subtotal), 0);
      const cost = product.cost ? Number(product.cost) * totalSold : 0;
      const margin = totalRevenue - cost;

      return {
        id: product.id,
        name: product.name,
        category: product.category?.name || 'Sin categoría',
        price: Number(product.price),
        cost: product.cost ? Number(product.cost) : 0,
        stock: product.stock,
        totalSold,
        totalRevenue,
        margin,
        marginPercentage: totalRevenue > 0 ? (margin / totalRevenue) * 100 : 0,
      };
    });

    // Sort by revenue
    report.sort((a, b) => b.totalRevenue - a.totalRevenue);

    handleSuccess(res, report);
  } catch (error) {
    handleError(res, error);
  }
};

export const getExpensesReport = async (req: Request, res: Response) => {
  try {
    const { startDate, endDate } = req.query;

    const where: any = {
      businessId: req.user!.businessId,
    };

    if (startDate && endDate) {
      where.date = {
        gte: new Date(startDate as string),
        lte: new Date(endDate as string),
      };
    }

    const expenses = await prisma.expense.findMany({
      where,
      include: {
        category: { select: { name: true } },
        supplier: { select: { name: true } },
      },
      orderBy: { date: 'desc' },
    });

    const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount), 0);

    // By category
    const categoryMap = new Map<string, { name: string; total: number; count: number }>();
    expenses.forEach((expense) => {
      const name = expense.category.name;
      const existing = categoryMap.get(expense.categoryId) || { name, total: 0, count: 0 };
      categoryMap.set(expense.categoryId, {
        ...existing,
        total: existing.total + Number(expense.amount),
        count: existing.count + 1,
      });
    });

    const byCategory = Array.from(categoryMap.values());

    // By month
    const monthMap = new Map<string, number>();
    expenses.forEach((expense) => {
      const month = expense.date.toISOString().slice(0, 7); // YYYY-MM
      const existing = monthMap.get(month) || 0;
      monthMap.set(month, existing + Number(expense.amount));
    });

    const byMonth = Array.from(monthMap.entries()).map(([month, total]) => ({
      month,
      total,
    }));

    handleSuccess(res, {
      totalExpenses,
      byCategory,
      byMonth,
      expenses: expenses.slice(0, 50), // Last 50 expenses
    });
  } catch (error) {
    handleError(res, error);
  }
};

export const getStockReport = async (req: Request, res: Response) => {
  try {
    const products = await prisma.product.findMany({
      where: {
        businessId: req.user!.businessId,
        isActive: true,
        trackStock: true,
      },
      select: {
        id: true,
        name: true,
        stock: true,
        lowStockAlert: true,
        category: { select: { name: true } },
      },
      orderBy: { stock: 'asc' },
    });

    const lowStock = products.filter((p) => p.stock <= p.lowStockAlert);
    const outOfStock = products.filter((p) => p.stock === 0);

    handleSuccess(res, {
      products,
      lowStock,
      outOfStock,
      totalProducts: products.length,
    });
  } catch (error) {
    handleError(res, error);
  }
};
