import express, { Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { prisma } from '../database/connection';
import { asyncHandler } from '../middleware/errorHandler';
import { paymentRateLimiter } from '../middleware/rateLimiter';
import { logger } from '../utils/logger';

const router = express.Router();

// Validation middleware
const validatePayment = [
  body('ticketId').isString().notEmpty(),
  body('amount').isFloat({ min: 0.01 }),
  body('currency').optional().isString(),
  body('paymentMethod').optional().isString()
];

// Create payment intent
router.post('/create-intent', paymentRateLimiter, validatePayment, asyncHandler(async (req: Request, res: Response) => {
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

  const { ticketId, amount, currency = 'USD', paymentMethod } = req.body;

  // Verify ticket exists
  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId },
    include: { exhibit: true }
  });

  if (!ticket) {
    return res.status(404).json({
      success: false,
      error: { message: 'Ticket not found' }
    });
  }

  // Create payment record
  const payment = await prisma.payment.create({
    data: {
      ticketId,
      amount,
      currency,
      paymentMethod: paymentMethod || 'card',
      status: 'PENDING'
    }
  });

  // In a real implementation, you would create a Stripe payment intent here
  // For demo purposes, we'll return a mock payment intent
  const paymentIntent = {
    id: `pi_${Date.now()}`,
    client_secret: `pi_${Date.now()}_secret_${Math.random().toString(36).substr(2, 9)}`,
    amount: Math.round(amount * 100), // Stripe expects amounts in cents
    currency: currency.toLowerCase(),
    status: 'requires_payment_method'
  };

  logger.info('Payment intent created', { paymentId: payment.id, ticketId });

  res.json({
    success: true,
    data: {
      paymentIntent,
      paymentId: payment.id
    }
  });
}));

// Confirm payment
router.post('/confirm', paymentRateLimiter, asyncHandler(async (req: Request, res: Response) => {
  const { paymentIntentId, paymentId } = req.body;

  if (!paymentIntentId || !paymentId) {
    return res.status(400).json({
      success: false,
      error: { message: 'Payment intent ID and payment ID are required' }
    });
  }

  // Update payment status
  await prisma.payment.update({
    where: { id: paymentId },
    data: {
      status: 'COMPLETED',
      stripePaymentIntentId: paymentIntentId
    }
  });

  // Update ticket status
  await prisma.ticket.update({
    where: { id: (await prisma.payment.findUnique({ where: { id: paymentId } }))?.ticketId || '' },
    data: { status: 'CONFIRMED' }
  });

  logger.info('Payment confirmed', { paymentId, paymentIntentId });

  res.json({
    success: true,
    message: 'Payment confirmed successfully'
  });
}));

// Get payment status
router.get('/:id', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;

  const payment = await prisma.payment.findUnique({
    where: { id },
    include: {
      ticket: {
        include: {
          exhibit: {
            select: {
              name: true,
              price: true
            }
          }
        }
      }
    }
  });

  if (!payment) {
    return res.status(404).json({
      success: false,
      error: { message: 'Payment not found' }
    });
  }

  res.json({
    success: true,
    data: { payment }
  });
}));

// Refund payment
router.post('/:id/refund', paymentRateLimiter, asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { reason } = req.body;

  const payment = await prisma.payment.findUnique({
    where: { id }
  });

  if (!payment) {
    return res.status(404).json({
      success: false,
      error: { message: 'Payment not found' }
    });
  }

  if (payment.status !== 'COMPLETED') {
    return res.status(400).json({
      success: false,
      error: { message: 'Payment cannot be refunded' }
    });
  }

  // Update payment status
  await prisma.payment.update({
    where: { id },
    data: {
      status: 'REFUNDED',
      refunded: true,
      refundAmount: payment.amount,
      refundReason: reason
    }
  });

  // Update ticket status
  await prisma.ticket.update({
    where: { id: payment.ticketId },
    data: { status: 'CANCELLED' }
  });

  logger.info('Payment refunded', { paymentId: id, reason });

  res.json({
    success: true,
    message: 'Payment refunded successfully'
  });
}));

export default router; 