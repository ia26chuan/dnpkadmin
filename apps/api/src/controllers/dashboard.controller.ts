import { Request, Response } from 'express';
import prisma from '../config/database';
import { handleSuccess, handleError } from '../utils/helpers';

export const getDashboard = async (req: Request, res: Response) => {
  try {
    const businessId = req.user!.businessId;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Today's stats
    const todayOrders = await prisma.order.findMany({
      where: {
        businessId,
        status: 'CLOSED',
        closedAt: { gte: today },
      },
      include: {
        items: {
          include: { product: { select: { name: true } } },
        },
        payments: {
          include: { paymentMethod: { select: { name: true } } },
        },
      },
    });

    const totalSalesToday = todayOrders.reduce((sum, o) => sum + Number(o.total), 0);
    const totalOrdersToday = todayOrders.length;
    const averageTicketToday = totalOrdersToday > 0 ? totalSalesToday / totalOrdersToday : 0;

    // Active tables
    const activeTables = await prisma.table.count({
      where: {
        room: { businessId },
        status: { not: 'FREE' },
      },
    });

    // Pending orders
    const pendingOrders = await prisma.order.count({
      where: {
        businessId,
        status: { in: ['PENDING', 'IN_PROGRESS', 'READY'] },
      },
    });

    // Low stock alerts - fetch all tracked products and filter in code
    const trackedProducts = await prisma.product.findMany({
      where: {
        businessId,
        isActive: true,
        trackStock: true,
      },
      select: { stock: true, lowStockAlert: true },
    });
    const lowStockProducts = trackedProducts.filter(p => p.stock <= p.lowStockAlert).length;

    // Sales by hour today
    const salesByHour = Array.from({ length: 24 }, (_, i) => ({
      hour: i,
      total: 0,
      count: 0,
    }));

    todayOrders.forEach((order) => {
      if (order.closedAt) {
        const hour = order.closedAt.getHours();
        salesByHour[hour].total += Number(order.total);
        salesByHour[hour].count += 1;
      }
    });

    // Top products today
    const productMap = new Map<string, { name: string; quantity: number; total: number }>();
    todayOrders.forEach((order) => {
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

    const topProductsToday = Array.from(productMap.values())
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);

    // Payment methods today
    const paymentMethodMap = new Map<string, { name: string; total: number; count: number }>();
    todayOrders.forEach((order) => {
      order.payments.forEach((payment) => {
        const name = payment.paymentMethod.name;
        const existing = paymentMethodMap.get(name) || { name, total: 0, count: 0 };
        paymentMethodMap.set(name, {
          ...existing,
          total: existing.total + Number(payment.amount),
          count: existing.count + 1,
        });
      });
    });

    const paymentMethodsToday = Array.from(paymentMethodMap.values());

    // Weekly comparison
    const weekAgo = new Date(today);
    weekAgo.setDate(weekAgo.getDate() - 7);

    const lastWeekOrders = await prisma.order.aggregate({
      where: {
        businessId,
        status: 'CLOSED',
        closedAt: { gte: weekAgo, lt: today },
      },
      _sum: { total: true },
      _count: true,
    });

    // Monthly comparison
    const monthAgo = new Date(today);
    monthAgo.setMonth(monthAgo.getMonth() - 1);

    const lastMonthOrders = await prisma.order.aggregate({
      where: {
        businessId,
        status: 'CLOSED',
        closedAt: { gte: monthAgo, lt: today },
      },
      _sum: { total: true },
      _count: true,
    });

    handleSuccess(res, {
      today: {
        totalSales: totalSalesToday,
        totalOrders: totalOrdersToday,
        averageTicket: averageTicketToday,
        salesByHour,
        topProducts: topProductsToday,
        paymentMethods: paymentMethodsToday,
      },
      activeTables,
      pendingOrders,
      lowStockProducts,
      comparison: {
        lastWeek: {
          totalSales: Number(lastWeekOrders._sum.total || 0),
          totalOrders: lastWeekOrders._count,
        },
        lastMonth: {
          totalSales: Number(lastMonthOrders._sum.total || 0),
          totalOrders: lastMonthOrders._count,
        },
      },
    });
  } catch (error) {
    handleError(res, error);
  }
};

export const getSalesChart = async (req: Request, res: Response) => {
  try {
    const businessId = req.user!.businessId;
    const { period = 'week' } = req.query;

    let startDate = new Date();
    let groupBy: 'hour' | 'day' | 'month' = 'day';

    switch (period) {
      case 'today':
        startDate.setHours(0, 0, 0, 0);
        groupBy = 'hour';
        break;
      case 'week':
        startDate.setDate(startDate.getDate() - 7);
        groupBy = 'day';
        break;
      case 'month':
        startDate.setMonth(startDate.getMonth() - 1);
        groupBy = 'day';
        break;
      case 'year':
        startDate.setFullYear(startDate.getFullYear() - 1);
        groupBy = 'month';
        break;
    }

    const orders = await prisma.order.findMany({
      where: {
        businessId,
        status: 'CLOSED',
        closedAt: { gte: startDate },
      },
      select: {
        total: true,
        closedAt: true,
      },
    });

    // Group data
    const chartData = new Map<string, { label: string; total: number; count: number }>();

    orders.forEach((order) => {
      if (!order.closedAt) return;

      let label: string;
      if (groupBy === 'hour') {
        label = `${order.closedAt.getHours()}:00`;
      } else if (groupBy === 'month') {
        label = `${order.closedAt.getFullYear()}-${String(order.closedAt.getMonth() + 1).padStart(2, '0')}`;
      } else {
        label = order.closedAt.toISOString().slice(0, 10);
      }

      const existing = chartData.get(label) || { label, total: 0, count: 0 };
      chartData.set(label, {
        ...existing,
        total: existing.total + Number(order.total),
        count: existing.count + 1,
      });
    });

    const data = Array.from(chartData.values()).sort((a, b) =>
      a.label.localeCompare(b.label)
    );

    handleSuccess(res, { data, period });
  } catch (error) {
    handleError(res, error);
  }
};
