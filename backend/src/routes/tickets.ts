import express, { Request, Response } from 'express';
import { body, query, validationResult } from 'express-validator';
import { prisma } from '../database/connection';
import { asyncHandler } from '../middleware/errorHandler';
import { logger } from '../utils/logger';
import { generateTicketCode, generateQRCode } from '../utils/ticketUtils';

const router = express.Router();

// Validation middleware
const validateCreateTicket = [
  body('exhibitId').isString().notEmpty(),
  body('quantity').isInt({ min: 1, max: 10 }),
  body('visitDate').isISO8601(),
  body('timeSlot').optional().isString(),
  body('promotionCode').optional().isString()
];

const validateUpdateTicket = [
  body('visitDate').optional().isISO8601(),
  body('timeSlot').optional().isString(),
  body('quantity').optional().isInt({ min: 1, max: 10 })
];

// Get all tickets for user
router.get('/', asyncHandler(async (req: Request, res: Response) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) {
    return res.status(401).json({
      success: false,
      error: { message: 'Authentication required' }
    });
  }

  const { page = 1, limit = 10, status, exhibitId, date } = req.query;
  const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

  // Build where clause
  const where: any = {};
  if (status) where.status = status;
  if (exhibitId) where.exhibitId = exhibitId;
  if (date) {
    where.visitDate = {
      gte: new Date(date as string),
      lt: new Date(new Date(date as string).getTime() + 24 * 60 * 60 * 1000)
    };
  }

  const tickets = await prisma.ticket.findMany({
    where,
    include: {
      exhibit: {
        select: {
          name: true,
          price: true,
          category: true
        }
      },
      payment: {
        select: {
          status: true,
          amount: true
        }
      }
    },
    skip,
    take: parseInt(limit as string),
    orderBy: { createdAt: 'desc' }
  });

  const total = await prisma.ticket.count({ where });

  res.json({
    success: true,
    data: {
      tickets,
      pagination: {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        total,
        pages: Math.ceil(total / parseInt(limit as string))
      }
    }
  });
}));

// Get ticket by ID
router.get('/:id', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;

  const ticket = await prisma.ticket.findUnique({
    where: { id },
    include: {
      exhibit: {
        select: {
          name: true,
          description: true,
          price: true,
          category: true,
          duration: true
        }
      },
      payment: {
        select: {
          status: true,
          amount: true,
          currency: true,
          paymentMethod: true
        }
      },
      user: {
        select: {
          firstName: true,
          lastName: true,
          email: true
        }
      }
    }
  });

  if (!ticket) {
    return res.status(404).json({
      success: false,
      error: { message: 'Ticket not found' }
    });
  }

  res.json({
    success: true,
    data: { ticket }
  });
}));

// Create new ticket
router.post('/', validateCreateTicket, asyncHandler(async (req: Request, res: Response) => {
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

  const { exhibitId, quantity, visitDate, timeSlot, promotionCode } = req.body;

  // Get user from token
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) {
    return res.status(401).json({
      success: false,
      error: { message: 'Authentication required' }
    });
  }

  // Verify exhibit exists and is active
  const exhibit = await prisma.exhibit.findUnique({
    where: { id: exhibitId }
  });

  if (!exhibit || !exhibit.isActive) {
    return res.status(404).json({
      success: false,
      error: { message: 'Exhibit not found or inactive' }
    });
  }

  // Check availability
  const existingBookings = await prisma.ticket.count({
    where: {
      exhibitId,
      visitDate: new Date(visitDate),
      status: { in: ['PENDING', 'CONFIRMED'] }
    }
  });

  if (existingBookings + quantity > exhibit.capacity) {
    return res.status(400).json({
      success: false,
      error: { message: 'Not enough tickets available for this time slot' }
    });
  }

  // Calculate total price
  let totalPrice = exhibit.price * quantity;

  // Apply promotion if provided
  if (promotionCode) {
    const promotion = await prisma.promotion.findUnique({
      where: { code: promotionCode }
    });

    if (promotion && promotion.isActive && 
        new Date() >= promotion.validFrom && 
        new Date() <= promotion.validUntil &&
        (!promotion.maxUses || promotion.usedCount < promotion.maxUses)) {
      totalPrice = totalPrice * (1 - promotion.discount / 100);
    }
  }

  // Generate ticket code
  const ticketCode = generateTicketCode();

  // Create ticket
  const ticket = await prisma.ticket.create({
    data: {
      exhibitId,
      quantity,
      totalPrice,
      visitDate: new Date(visitDate),
      timeSlot,
      ticketCode,
      qrCode: await generateQRCode(ticketCode),
      user: {
        connect: { id: 'user_id_from_token' } // This should be extracted from JWT
      }
    },
    include: {
      exhibit: {
        select: {
          name: true,
          price: true,
          category: true
        }
      }
    }
  });

  logger.info('Ticket created successfully', { 
    ticketId: ticket.id, 
    exhibitId, 
    quantity,
    totalPrice 
  });

  res.status(201).json({
    success: true,
    data: { ticket }
  });
}));

// Update ticket
router.put('/:id', validateUpdateTicket, asyncHandler(async (req: Request, res: Response) => {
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

  const { id } = req.params;
  const { visitDate, timeSlot, quantity } = req.body;

  const ticket = await prisma.ticket.findUnique({
    where: { id },
    include: { exhibit: true }
  });

  if (!ticket) {
    return res.status(404).json({
      success: false,
      error: { message: 'Ticket not found' }
    });
  }

  // Check if ticket can be modified
  if (ticket.status !== 'PENDING' && ticket.status !== 'CONFIRMED') {
    return res.status(400).json({
      success: false,
      error: { message: 'Ticket cannot be modified in current status' }
    });
  }

  // Update ticket
  const updatedTicket = await prisma.ticket.update({
    where: { id },
    data: {
      ...(visitDate && { visitDate: new Date(visitDate) }),
      ...(timeSlot && { timeSlot }),
      ...(quantity && { 
        quantity,
        totalPrice: ticket.exhibit.price * quantity
      })
    },
    include: {
      exhibit: {
        select: {
          name: true,
          price: true,
          category: true
        }
      }
    }
  });

  logger.info('Ticket updated successfully', { ticketId: id });

  res.json({
    success: true,
    data: { ticket: updatedTicket }
  });
}));

// Cancel ticket
router.delete('/:id', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;

  const ticket = await prisma.ticket.findUnique({
    where: { id },
    include: { payment: true }
  });

  if (!ticket) {
    return res.status(404).json({
      success: false,
      error: { message: 'Ticket not found' }
    });
  }

  // Check if ticket can be cancelled
  if (ticket.status === 'USED' || ticket.status === 'EXPIRED') {
    return res.status(400).json({
      success: false,
      error: { message: 'Ticket cannot be cancelled in current status' }
    });
  }

  // Update ticket status
  await prisma.ticket.update({
    where: { id },
    data: { status: 'CANCELLED' }
  });

  // If payment exists and is completed, create refund
  if (ticket.payment && ticket.payment.status === 'COMPLETED') {
    await prisma.payment.update({
      where: { id: ticket.payment.id },
      data: {
        refunded: true,
        refundAmount: ticket.payment.amount,
        status: 'REFUNDED'
      }
    });
  }

  logger.info('Ticket cancelled successfully', { ticketId: id });

  res.json({
    success: true,
    message: 'Ticket cancelled successfully'
  });
}));

// Download ticket PDF
router.get('/:id/download', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;

  const ticket = await prisma.ticket.findUnique({
    where: { id },
    include: {
      exhibit: {
        select: {
          name: true,
          price: true,
          category: true
        }
      },
      user: {
        select: {
          firstName: true,
          lastName: true,
          email: true
        }
      }
    }
  });

  if (!ticket) {
    return res.status(404).json({
      success: false,
      error: { message: 'Ticket not found' }
    });
  }

  // Generate PDF (this would require a PDF generation library)
  // For now, return ticket data
  res.json({
    success: true,
    data: { ticket }
  });
}));

export default router; 