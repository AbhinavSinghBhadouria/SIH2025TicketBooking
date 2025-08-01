import express, { Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { prisma } from '../database/connection';
import { asyncHandler } from '../middleware/errorHandler';
import { logger } from '../utils/logger';

const router = express.Router();

// Validation middleware
const validateUpdateUser = [
  body('firstName').optional().trim().isLength({ min: 1 }),
  body('lastName').optional().trim().isLength({ min: 1 }),
  body('phone').optional().isMobilePhone('any')
];

// Get user profile
router.get('/profile', asyncHandler(async (req: Request, res: Response) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({
      success: false,
      error: { message: 'Authentication required' }
    });
  }

  // In a real implementation, you would verify the JWT token
  // For demo purposes, we'll return mock user data
  const user = {
    id: '1',
    email: 'demo@museum.com',
    firstName: 'Demo',
    lastName: 'User',
    phone: '+1234567890',
    role: 'VISITOR',
    createdAt: new Date()
  };

  res.json({
    success: true,
    data: { user }
  });
}));

// Update user profile
router.put('/profile', validateUpdateUser, asyncHandler(async (req: Request, res: Response) => {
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

  const { firstName, lastName, phone } = req.body;
  const token = req.headers.authorization?.replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({
      success: false,
      error: { message: 'Authentication required' }
    });
  }

  // In a real implementation, you would update the user in the database
  // For demo purposes, we'll return success
  logger.info('User profile updated', { userId: '1', updates: { firstName, lastName, phone } });

  res.json({
    success: true,
    message: 'Profile updated successfully'
  });
}));

// Get user bookings
router.get('/bookings', asyncHandler(async (req: Request, res: Response) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({
      success: false,
      error: { message: 'Authentication required' }
    });
  }

  const { page = 1, limit = 10 } = req.query;
  const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

  // Mock bookings data
  const bookings = [
    {
      id: '1',
      exhibitName: 'Ancient Egypt',
      visitDate: '2024-01-15',
      timeSlot: '10:00',
      quantity: 2,
      totalPrice: 50.00,
      status: 'CONFIRMED',
      ticketCode: 'TKT-2024-001'
    },
    {
      id: '2',
      exhibitName: 'Modern Art Gallery',
      visitDate: '2024-01-20',
      timeSlot: '14:30',
      quantity: 1,
      totalPrice: 30.00,
      status: 'PENDING',
      ticketCode: 'TKT-2024-002'
    }
  ];

  res.json({
    success: true,
    data: {
      bookings,
      pagination: {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        total: bookings.length,
        pages: 1
      }
    }
  });
}));

// Change password
router.post('/change-password', asyncHandler(async (req: Request, res: Response) => {
  const { currentPassword, newPassword } = req.body;
  const token = req.headers.authorization?.replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({
      success: false,
      error: { message: 'Authentication required' }
    });
  }

  if (!currentPassword || !newPassword) {
    return res.status(400).json({
      success: false,
      error: { message: 'Current password and new password are required' }
    });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({
      success: false,
      error: { message: 'New password must be at least 6 characters' }
    });
  }

  // In a real implementation, you would verify the current password and update
  logger.info('Password changed', { userId: '1' });

  res.json({
    success: true,
    message: 'Password changed successfully'
  });
}));

// Delete account
router.delete('/account', asyncHandler(async (req: Request, res: Response) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({
      success: false,
      error: { message: 'Authentication required' }
    });
  }

  // In a real implementation, you would delete the user account
  logger.info('Account deleted', { userId: '1' });

  res.json({
    success: true,
    message: 'Account deleted successfully'
  });
}));

export default router; 