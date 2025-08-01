import express, { Request, Response } from 'express';
import { query, validationResult } from 'express-validator';
import { prisma } from '../database/connection';
import { asyncHandler } from '../middleware/errorHandler';
import { logger } from '../utils/logger';

const router = express.Router();

// Validation middleware
const validateDateRange = [
  query('startDate').optional().isISO8601(),
  query('endDate').optional().isISO8601(),
  query('exhibitId').optional().isString()
];

// Get booking analytics
router.get('/bookings', validateDateRange, asyncHandler(async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: {
        message: 'Validation failed',
        details: errors.array()
      }
    });
  }

  const { startDate, endDate, exhibitId } = req.query;

  // Build where clause
  const where: any = {};
  if (startDate && endDate) {
    where.createdAt = {
      gte: new Date(startDate as string),
      lte: new Date(endDate as string)
    };
  }
  if (exhibitId) {
    where.exhibitId = exhibitId;
  }

  // Get booking statistics
  const totalBookings = await prisma.ticket.count({ where });
  const confirmedBookings = await prisma.ticket.count({
    where: { ...where, status: 'CONFIRMED' }
  });
  const cancelledBookings = await prisma.ticket.count({
    where: { ...where, status: 'CANCELLED' }
  });

  // Get revenue data
  const revenueData = await prisma.ticket.aggregate({
    where: { ...where, status: 'CONFIRMED' },
    _sum: { totalPrice: true },
    _avg: { totalPrice: true }
  });

  // Get popular exhibits
  const popularExhibits = await prisma.ticket.groupBy({
    by: ['exhibitId'],
    where,
    _count: { id: true },
    _sum: { totalPrice: true },
    orderBy: { _count: { id: 'desc' } },
    take: 5
  });

  // Get daily booking trends
  const dailyTrends = await prisma.ticket.groupBy({
    by: ['visitDate'],
    where,
    _count: { id: true },
    _sum: { totalPrice: true },
    orderBy: { visitDate: 'asc' }
  });

  res.json({
    success: true,
    data: {
      summary: {
        totalBookings,
        confirmedBookings,
        cancelledBookings,
        totalRevenue: revenueData._sum.totalPrice || 0,
        averageTicketPrice: revenueData._avg.totalPrice || 0
      },
      popularExhibits,
      dailyTrends
    }
  });
}));

// Get revenue analytics
router.get('/revenue', validateDateRange, asyncHandler(async (req: Request, res: Response) => {
  const { startDate, endDate } = req.query;

  const where: any = { status: 'COMPLETED' };
  if (startDate && endDate) {
    where.createdAt = {
      gte: new Date(startDate as string),
      lte: new Date(endDate as string)
    };
  }

  // Get payment statistics
  const totalRevenue = await prisma.payment.aggregate({
    where,
    _sum: { amount: true },
    _avg: { amount: true }
  });

  // Get revenue by payment method
  const revenueByMethod = await prisma.payment.groupBy({
    by: ['paymentMethod'],
    where,
    _sum: { amount: true },
    _count: { id: true }
  });

  // Get monthly revenue
  const monthlyRevenue = await prisma.payment.groupBy({
    by: ['createdAt'],
    where,
    _sum: { amount: true },
    orderBy: { createdAt: 'asc' }
  });

  res.json({
    success: true,
    data: {
      totalRevenue: totalRevenue._sum.amount || 0,
      averagePayment: totalRevenue._avg.amount || 0,
      revenueByMethod,
      monthlyRevenue
    }
  });
}));

// Get visitor analytics
router.get('/visitors', validateDateRange, asyncHandler(async (req: Request, res: Response) => {
  const { startDate, endDate } = req.query;

  const where: any = {};
  if (startDate && endDate) {
    where.createdAt = {
      gte: new Date(startDate as string),
      lte: new Date(endDate as string)
    };
  }

  // Get unique visitors
  const uniqueVisitors = await prisma.user.count({
    where: { ...where, role: 'VISITOR' }
  });

  // Get new registrations
  const newRegistrations = await prisma.user.count({
    where: { ...where, role: 'VISITOR' }
  });

  // Get visitor demographics (mock data for demo)
  const demographics = {
    ageGroups: {
      '18-25': 25,
      '26-35': 35,
      '36-45': 20,
      '46-55': 15,
      '55+': 5
    },
    countries: {
      'United States': 60,
      'Canada': 15,
      'United Kingdom': 10,
      'Germany': 8,
      'Others': 7
    }
  };

  res.json({
    success: true,
    data: {
      uniqueVisitors,
      newRegistrations,
      demographics
    }
  });
}));

// Get chatbot analytics
router.get('/chatbot', validateDateRange, asyncHandler(async (req: Request, res: Response) => {
  const { startDate, endDate } = req.query;

  const where: any = {};
  if (startDate && endDate) {
    where.createdAt = {
      gte: new Date(startDate as string),
      lte: new Date(endDate as string)
    };
  }

  // Get session statistics
  const totalSessions = await prisma.chatbotSession.count({ where });
  const activeSessions = await prisma.chatbotSession.count({
    where: { ...where, isActive: true }
  });

  // Get language distribution
  const languageStats = await prisma.chatbotSession.groupBy({
    by: ['language'],
    where,
    _count: { id: true }
  });

  // Get popular intents (mock data for demo)
  const popularIntents = [
    { intent: 'booking', count: 45 },
    { intent: 'exhibits', count: 30 },
    { intent: 'pricing', count: 15 },
    { intent: 'schedule', count: 10 }
  ];

  res.json({
    success: true,
    data: {
      totalSessions,
      activeSessions,
      languageStats,
      popularIntents
    }
  });
}));

// Get system performance metrics
router.get('/performance', asyncHandler(async (req: Request, res: Response) => {
  // Mock performance data
  const performance = {
    uptime: 99.9,
    responseTime: 150,
    errorRate: 0.1,
    activeUsers: 1250,
    systemLoad: 45
  };

  res.json({
    success: true,
    data: performance
  });
}));

export default router; 