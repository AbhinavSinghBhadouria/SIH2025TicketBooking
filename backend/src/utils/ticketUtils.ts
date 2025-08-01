import crypto from 'crypto';

/**
 * Generate a unique ticket code
 * Format: TKT-YYYY-XXXXX
 */
export const generateTicketCode = (): string => {
  const year = new Date().getFullYear();
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `TKT-${year}-${randomPart}`;
};

/**
 * Generate QR code data URL for ticket
 */
export const generateQRCode = async (ticketCode: string): Promise<string> => {
  // In a real implementation, you would use a QR code library
  // For now, we'll return a placeholder
  const qrData = {
    ticketCode,
    timestamp: new Date().toISOString(),
    type: 'museum_ticket'
  };
  
  // This would normally generate an actual QR code image
  // For demo purposes, return a data URL placeholder
  return `data:image/png;base64,${Buffer.from(JSON.stringify(qrData)).toString('base64')}`;
};

/**
 * Validate ticket code format
 */
export const validateTicketCode = (code: string): boolean => {
  const pattern = /^TKT-\d{4}-[A-F0-9]{6}$/;
  return pattern.test(code);
};

/**
 * Extract year from ticket code
 */
export const extractYearFromTicketCode = (code: string): number | null => {
  const match = code.match(/^TKT-(\d{4})-/);
  return match ? parseInt(match[1]) : null;
};

/**
 * Generate booking reference
 */
export const generateBookingReference = (): string => {
  const timestamp = Date.now().toString(36);
  const random = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `BK-${timestamp}-${random}`;
};

/**
 * Format ticket price
 */
export const formatTicketPrice = (price: number, currency: string = 'USD'): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency
  }).format(price);
};

/**
 * Calculate ticket expiry date
 */
export const calculateTicketExpiry = (visitDate: Date): Date => {
  // Tickets expire 30 minutes after the visit time
  return new Date(visitDate.getTime() + 30 * 60 * 1000);
};

/**
 * Check if ticket is expired
 */
export const isTicketExpired = (visitDate: Date): boolean => {
  const expiryDate = calculateTicketExpiry(visitDate);
  return new Date() > expiryDate;
};

/**
 * Generate time slots for a day
 */
export const generateTimeSlots = (startHour: number = 9, endHour: number = 18, interval: number = 30): string[] => {
  const slots: string[] = [];
  
  for (let hour = startHour; hour < endHour; hour++) {
    for (let minute = 0; minute < 60; minute += interval) {
      const timeString = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
      slots.push(timeString);
    }
  }
  
  return slots;
};

/**
 * Validate time slot format
 */
export const validateTimeSlot = (timeSlot: string): boolean => {
  const pattern = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
  return pattern.test(timeSlot);
};

/**
 * Get available time slots for a specific date and exhibit
 */
export const getAvailableTimeSlots = async (
  exhibitId: string,
  date: Date,
  capacity: number
): Promise<string[]> => {
  // This would query the database to find available slots
  // For now, return all slots
  return generateTimeSlots();
}; 