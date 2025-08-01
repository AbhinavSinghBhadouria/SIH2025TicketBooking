import express, { Request, Response } from 'express';
import { query, validationResult } from 'express-validator';
import { prisma } from '../database/connection';
import { asyncHandler } from '../middleware/errorHandler';
import { logger } from '../utils/logger';

const router = express.Router();

// Validation middleware
const validateExhibitQuery = [
  query('category').optional().isString(),
  query('search').optional().isString(),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 })
];

// Get all exhibits
router.get('/', validateExhibitQuery, asyncHandler(async (req: Request, res: Response) => {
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

  const { category, search, page = 1, limit = 10 } = req.query;
  const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

  // Build where clause
  const where: any = { isActive: true };
  if (category) {
    where.category = category;
  }
  if (search) {
    where.OR = [
      { name: { contains: search as string, mode: 'insensitive' } },
      { description: { contains: search as string, mode: 'insensitive' } },
      { tags: { has: search as string } }
    ];
  }

  const exhibits = await prisma.exhibit.findMany({
    where,
    skip,
    take: parseInt(limit as string),
    orderBy: { createdAt: 'desc' }
  });

  const total = await prisma.exhibit.count({ where });

  res.json({
    success: true,
    data: {
      exhibits,
      pagination: {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        total,
        pages: Math.ceil(total / parseInt(limit as string))
      }
    }
  });
}));

// Get exhibit by ID
router.get('/:id', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;

  const exhibit = await prisma.exhibit.findUnique({
    where: { id }
  });

  if (!exhibit) {
    return res.status(404).json({
      success: false,
      error: { message: 'Exhibit not found' }
    });
  }

  res.json({
    success: true,
    data: { exhibit }
  });
}));

// Get exhibit categories
router.get('/categories/list', asyncHandler(async (req: Request, res: Response) => {
  const categories = await prisma.exhibit.groupBy({
    by: ['category'],
    where: { isActive: true },
    _count: { id: true }
  });

  res.json({
    success: true,
    data: { categories }
  });
}));

// Get popular exhibits
router.get('/popular/list', asyncHandler(async (req: Request, res: Response) => {
  const popularExhibits = await prisma.ticket.groupBy({
    by: ['exhibitId'],
    _count: { id: true },
    orderBy: { _count: { id: 'desc' } },
    take: 5
  });

  // Get exhibit details for popular exhibits
  const exhibitIds = popularExhibits.map(item => item.exhibitId);
  const exhibits = await prisma.exhibit.findMany({
    where: { id: { in: exhibitIds } }
  });

  res.json({
    success: true,
    data: { exhibits }
  });
}));

export default router; 