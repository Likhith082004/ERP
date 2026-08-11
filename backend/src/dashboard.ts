import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateToken, AuthenticatedRequest } from './middleware.js';

const prisma = new PrismaClient();
export const dashboardRouter = Router();

dashboardRouter.use(authenticateToken);

// Dashboard Summary API
dashboardRouter.get('/summary', async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [
      totalCustomers,
      totalProducts,
      allProducts,
      todayChallans,
      confirmedTodayChallans,
      recentChallans,
    ] = await Promise.all([
      prisma.customer.count(),
      prisma.product.count(),
      prisma.product.findMany({
        select: { id: true, sku: true, name: true, stockQuantity: true, minStockLevel: true, price: true },
      }),
      prisma.challan.count({
        where: { createdAt: { gte: startOfToday } },
      }),
      prisma.challan.findMany({
        where: {
          status: 'CONFIRMED',
          confirmedAt: { gte: startOfToday },
        },
        select: { totalAmount: true },
      }),
      prisma.challan.findMany({
        take: 6,
        orderBy: { createdAt: 'desc' },
        include: {
          customer: { select: { name: true, company: true } },
          _count: { select: { items: true } },
        },
      }),
    ]);

    const lowStockProducts = allProducts.filter((p) => p.stockQuantity <= p.minStockLevel);
    const todayRevenue = confirmedTodayChallans.reduce((sum, c) => sum + c.totalAmount, 0);

    return res.json({
      summary: {
        totalCustomers,
        totalProducts,
        lowStockCount: lowStockProducts.length,
        todayChallansCount: todayChallans,
        todayRevenue,
      },
      lowStockProducts,
      recentChallans,
    });
  } catch (error) {
    console.error('Dashboard summary error:', error);
    return res.status(500).json({ error: 'Failed to generate dashboard summary' });
  }
});
