import { MultilingualService } from '../services/MultilingualService';
import { IntentRecognition } from '../services/IntentRecognition';
import { ContextManager } from '../services/ContextManager';
import { TicketService } from '../services/TicketService';
import { PaymentService } from '../services/PaymentService';
import { ExhibitService } from '../services/ExhibitService';
import { logger } from '../utils/logger';

export interface ChatResponse {
  message: string;
  intent: string;
  confidence: number;
  actions?: any[];
  suggestions?: string[];
  context?: any;
}

export interface ChatContext {
  sessionId: string;
  language: string;
  currentIntent?: string;
  userPreferences?: any;
  bookingData?: any;
  paymentData?: any;
}

export class ChatbotEngine {
  private multilingualService: MultilingualService;
  private intentRecognition: IntentRecognition;
  private contextManager: ContextManager;
  private ticketService: TicketService;
  private paymentService: PaymentService;
  private exhibitService: ExhibitService;

  constructor(
    multilingualService: MultilingualService,
    intentRecognition: IntentRecognition,
    contextManager: ContextManager
  ) {
    this.multilingualService = multilingualService;
    this.intentRecognition = intentRecognition;
    this.contextManager = contextManager;
    this.ticketService = new TicketService();
    this.paymentService = new PaymentService();
    this.exhibitService = new ExhibitService();
  }

  async initialize(): Promise<void> {
    try {
      await this.multilingualService.initialize();
      await this.intentRecognition.initialize();
      await this.contextManager.initialize();
      await this.ticketService.initialize();
      await this.paymentService.initialize();
      await this.exhibitService.initialize();
      
      logger.info('Chatbot engine initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize chatbot engine:', error);
      throw error;
    }
  }

  async processMessage(
    message: string,
    sessionId: string,
    language: string = 'en'
  ): Promise<ChatResponse> {
    try {
      // Get or create context
      const context = await this.contextManager.getContext(sessionId, language);
      
      // Detect language if not provided
      const detectedLanguage = language === 'auto' 
        ? await this.multilingualService.detectLanguage(message)
        : language;

      // Translate message to English for processing if needed
      const translatedMessage = detectedLanguage !== 'en' 
        ? await this.multilingualService.translate(message, detectedLanguage, 'en')
        : message;

      // Recognize intent
      const intentResult = await this.intentRecognition.recognizeIntent(translatedMessage, context);
      
      // Process intent and generate response
      const response = await this.processIntent(intentResult, context, message);
      
      // Update context
      await this.contextManager.updateContext(sessionId, {
        ...context,
        currentIntent: intentResult.intent,
        lastMessage: message,
        lastResponse: response.message
      });

      // Translate response back to user's language
      const translatedResponse = detectedLanguage !== 'en'
        ? await this.multilingualService.translate(response.message, 'en', detectedLanguage)
        : response.message;

      return {
        ...response,
        message: translatedResponse
      };

    } catch (error) {
      logger.error('Error processing message:', error);
      
      const errorMessage = await this.multilingualService.translate(
        'I apologize, but I encountered an error. Please try again.',
        'en',
        language
      );

      return {
        message: errorMessage,
        intent: 'error',
        confidence: 0,
        suggestions: ['Try again', 'Start over', 'Help']
      };
    }
  }

  private async processIntent(
    intentResult: any,
    context: ChatContext,
    originalMessage: string
  ): Promise<ChatResponse> {
    const { intent, confidence, entities } = intentResult;

    switch (intent) {
      case 'greeting':
        return this.handleGreeting(context);
      
      case 'farewell':
        return this.handleFarewell(context);
      
      case 'help':
        return this.handleHelp(context);
      
      case 'book_ticket':
        return await this.handleBookTicket(entities, context);
      
      case 'exhibit_info':
        return await this.handleExhibitInfo(entities, context);
      
      case 'payment':
        return await this.handlePayment(entities, context);
      
      case 'check_booking':
        return await this.handleCheckBooking(entities, context);
      
      case 'cancel_booking':
        return await this.handleCancelBooking(entities, context);
      
      case 'pricing':
        return await this.handlePricing(context);
      
      case 'opening_hours':
        return this.handleOpeningHours(context);
      
      case 'directions':
        return this.handleDirections(context);
      
      case 'accessibility':
        return this.handleAccessibility(context);
      
      case 'promotions':
        return await this.handlePromotions(context);
      
      case 'language_change':
        return this.handleLanguageChange(entities, context);
      
      default:
        return this.handleUnknownIntent(context);
    }
  }

  private handleGreeting(context: ChatContext): ChatResponse {
    return {
      message: "Hello! Welcome to our museum. I'm here to help you with ticket booking, exhibit information, and more. How can I assist you today?",
      intent: 'greeting',
      confidence: 1.0,
      suggestions: [
        'Book tickets',
        'Exhibit information',
        'Pricing',
        'Opening hours',
        'Help'
      ]
    };
  }

  private handleFarewell(context: ChatContext): ChatResponse {
    return {
      message: "Thank you for visiting our museum! Have a wonderful day and enjoy your visit!",
      intent: 'farewell',
      confidence: 1.0
    };
  }

  private handleHelp(context: ChatContext): ChatResponse {
    return {
      message: "I can help you with:\n• Booking tickets for exhibits\n• Information about exhibits\n• Payment processing\n• Checking your bookings\n• Opening hours and directions\n• Accessibility information\n• Promotions and offers\n\nWhat would you like to do?",
      intent: 'help',
      confidence: 1.0,
      suggestions: [
        'Book tickets',
        'Exhibit info',
        'Check booking',
        'Pricing',
        'Opening hours'
      ]
    };
  }

  private async handleBookTicket(entities: any, context: ChatContext): Promise<ChatResponse> {
    try {
      const { exhibit, date, quantity, time } = entities;
      
      if (!exhibit) {
        return {
          message: "Which exhibit would you like to book tickets for? I can show you our available exhibits.",
          intent: 'book_ticket',
          confidence: 0.8,
          actions: [{ type: 'show_exhibits' }],
          suggestions: ['Ancient Egypt', 'Modern Art', 'Science Gallery', 'Natural History']
        };
      }

      const exhibitInfo = await this.exhibitService.getExhibitByName(exhibit);
      if (!exhibitInfo) {
        return {
          message: `I'm sorry, I couldn't find the exhibit "${exhibit}". Let me show you our available exhibits.`,
          intent: 'book_ticket',
          confidence: 0.7,
          actions: [{ type: 'show_exhibits' }]
        };
      }

      // Store booking data in context
      const bookingData = {
        exhibit: exhibitInfo,
        date: date || new Date(),
        quantity: quantity || 1,
        time: time
      };

      await this.contextManager.updateContext(context.sessionId, {
        ...context,
        bookingData
      });

      const totalPrice = exhibitInfo.price * (quantity || 1);

      return {
        message: `Great! I found the "${exhibitInfo.name}" exhibit. It costs $${exhibitInfo.price} per ticket. For ${quantity || 1} ticket(s), the total would be $${totalPrice}. Would you like to proceed with the booking?`,
        intent: 'book_ticket',
        confidence: 0.9,
        actions: [
          { type: 'confirm_booking', data: bookingData }
        ],
        suggestions: ['Yes, proceed', 'No, cancel', 'Change quantity', 'Show other exhibits']
      };

    } catch (error) {
      logger.error('Error handling book ticket:', error);
      return {
        message: "I'm sorry, there was an error processing your booking request. Please try again.",
        intent: 'book_ticket',
        confidence: 0.5
      };
    }
  }

  private async handleExhibitInfo(entities: any, context: ChatContext): Promise<ChatResponse> {
    try {
      const { exhibit } = entities;
      
      if (!exhibit) {
        return {
          message: "Which exhibit would you like information about? I can show you all our exhibits.",
          intent: 'exhibit_info',
          confidence: 0.8,
          actions: [{ type: 'show_exhibits' }]
        };
      }

      const exhibitInfo = await this.exhibitService.getExhibitByName(exhibit);
      if (!exhibitInfo) {
        return {
          message: `I'm sorry, I couldn't find information about "${exhibit}". Let me show you our available exhibits.`,
          intent: 'exhibit_info',
          confidence: 0.7,
          actions: [{ type: 'show_exhibits' }]
        };
      }

      return {
        message: `${exhibitInfo.name}: ${exhibitInfo.description}\n\nPrice: $${exhibitInfo.price}\nDuration: ${exhibitInfo.duration} minutes\nCategory: ${exhibitInfo.category}`,
        intent: 'exhibit_info',
        confidence: 0.9,
        actions: [
          { type: 'exhibit_details', data: exhibitInfo }
        ],
        suggestions: ['Book tickets', 'Show other exhibits', 'Pricing info', 'Back to main menu']
      };

    } catch (error) {
      logger.error('Error handling exhibit info:', error);
      return {
        message: "I'm sorry, there was an error getting exhibit information. Please try again.",
        intent: 'exhibit_info',
        confidence: 0.5
      };
    }
  }

  private async handlePayment(entities: any, context: ChatContext): Promise<ChatResponse> {
    try {
      const { bookingData } = context;
      
      if (!bookingData) {
        return {
          message: "I don't see any active booking. Would you like to book tickets first?",
          intent: 'payment',
          confidence: 0.7,
          suggestions: ['Book tickets', 'Check existing bookings', 'Help']
        };
      }

      return {
        message: `I'll help you process the payment for your booking. The total amount is $${bookingData.exhibit.price * bookingData.quantity}. You can pay using credit card, debit card, or digital wallet. Would you like to proceed?`,
        intent: 'payment',
        confidence: 0.9,
        actions: [
          { type: 'process_payment', data: bookingData }
        ],
        suggestions: ['Proceed with payment', 'Cancel booking', 'Change booking details']
      };

    } catch (error) {
      logger.error('Error handling payment:', error);
      return {
        message: "I'm sorry, there was an error processing your payment. Please try again.",
        intent: 'payment',
        confidence: 0.5
      };
    }
  }

  private async handleCheckBooking(entities: any, context: ChatContext): Promise<ChatResponse> {
    try {
      const { bookingId, email } = entities;
      
      if (!bookingId && !email) {
        return {
          message: "I can help you check your booking. Please provide your booking ID or email address.",
          intent: 'check_booking',
          confidence: 0.8
        };
      }

      const booking = await this.ticketService.getBooking(bookingId || email);
      if (!booking) {
        return {
          message: "I couldn't find any booking with the provided information. Please check your details and try again.",
          intent: 'check_booking',
          confidence: 0.7
        };
      }

      return {
        message: `Found your booking!\n\nExhibit: ${booking.exhibit.name}\nDate: ${booking.visitDate}\nStatus: ${booking.status}\nTicket Code: ${booking.ticketCode}`,
        intent: 'check_booking',
        confidence: 0.9,
        actions: [
          { type: 'booking_details', data: booking }
        ],
        suggestions: ['Download ticket', 'Cancel booking', 'Modify booking', 'Help']
      };

    } catch (error) {
      logger.error('Error handling check booking:', error);
      return {
        message: "I'm sorry, there was an error checking your booking. Please try again.",
        intent: 'check_booking',
        confidence: 0.5
      };
    }
  }

  private async handleCancelBooking(entities: any, context: ChatContext): Promise<ChatResponse> {
    try {
      const { bookingId } = entities;
      
      if (!bookingId) {
        return {
          message: "I can help you cancel your booking. Please provide your booking ID.",
          intent: 'cancel_booking',
          confidence: 0.8
        };
      }

      const cancelled = await this.ticketService.cancelBooking(bookingId);
      if (!cancelled) {
        return {
          message: "I couldn't find the booking to cancel, or it may have already been cancelled.",
          intent: 'cancel_booking',
          confidence: 0.7
        };
      }

      return {
        message: "Your booking has been successfully cancelled. If you paid for the tickets, a refund will be processed within 5-7 business days.",
        intent: 'cancel_booking',
        confidence: 0.9,
        actions: [
          { type: 'booking_cancelled', data: { bookingId } }
        ]
      };

    } catch (error) {
      logger.error('Error handling cancel booking:', error);
      return {
        message: "I'm sorry, there was an error cancelling your booking. Please try again.",
        intent: 'cancel_booking',
        confidence: 0.5
      };
    }
  }

  private async handlePricing(context: ChatContext): Promise<ChatResponse> {
    try {
      const exhibits = await this.exhibitService.getAllExhibits();
      const pricingInfo = exhibits.map(exhibit => 
        `${exhibit.name}: $${exhibit.price}`
      ).join('\n');

      return {
        message: `Here are our current ticket prices:\n\n${pricingInfo}\n\nWe also offer group discounts and special promotions. Would you like to know more about our offers?`,
        intent: 'pricing',
        confidence: 0.9,
        suggestions: ['Book tickets', 'Group discounts', 'Promotions', 'Help']
      };

    } catch (error) {
      logger.error('Error handling pricing:', error);
      return {
        message: "I'm sorry, there was an error getting pricing information. Please try again.",
        intent: 'pricing',
        confidence: 0.5
      };
    }
  }

  private handleOpeningHours(context: ChatContext): ChatResponse {
    return {
      message: "Our museum is open:\n\nMonday - Friday: 9:00 AM - 6:00 PM\nSaturday - Sunday: 10:00 AM - 8:00 PM\n\nWe are closed on major holidays. Last entry is 30 minutes before closing.",
      intent: 'opening_hours',
      confidence: 1.0,
      suggestions: ['Book tickets', 'Directions', 'Accessibility info', 'Help']
    };
  }

  private handleDirections(context: ChatContext): ChatResponse {
    return {
      message: "We are located at 123 Museum Street, Downtown City. You can reach us by:\n\n• Public Transport: Take bus routes 101, 102, or subway line A\n• Car: Parking available on-site for $5/hour\n• Walking: 10 minutes from Central Station\n\nWould you like me to send you directions to your phone?",
      intent: 'directions',
      confidence: 1.0,
      suggestions: ['Send directions', 'Parking info', 'Book tickets', 'Help']
    };
  }

  private handleAccessibility(context: ChatContext): ChatResponse {
    return {
      message: "We are committed to making our museum accessible to everyone:\n\n• Wheelchair accessible throughout\n• Audio guides available\n• Sign language interpreters (request 24h in advance)\n• Service animals welcome\n• Accessible restrooms\n• Large print materials available\n\nPlease let us know if you need any special accommodations.",
      intent: 'accessibility',
      confidence: 1.0,
      suggestions: ['Book tickets', 'Request accommodations', 'Opening hours', 'Help']
    };
  }

  private async handlePromotions(context: ChatContext): Promise<ChatResponse> {
    try {
      const promotions = await this.ticketService.getActivePromotions();
      
      if (promotions.length === 0) {
        return {
          message: "We don't have any active promotions at the moment, but we do offer group discounts and student rates. Would you like to know more?",
          intent: 'promotions',
          confidence: 0.8,
          suggestions: ['Group discounts', 'Student rates', 'Book tickets', 'Help']
        };
      }

      const promotionList = promotions.map(promo => 
        `${promo.name}: ${promo.description} (Use code: ${promo.code})`
      ).join('\n\n');

      return {
        message: `Here are our current promotions:\n\n${promotionList}`,
        intent: 'promotions',
        confidence: 0.9,
        suggestions: ['Book with promotion', 'More info', 'Help']
      };

    } catch (error) {
      logger.error('Error handling promotions:', error);
      return {
        message: "I'm sorry, there was an error getting promotion information. Please try again.",
        intent: 'promotions',
        confidence: 0.5
      };
    }
  }

  private handleLanguageChange(entities: any, context: ChatContext): ChatResponse {
    const { language } = entities;
    
    if (!language) {
      return {
        message: "I can help you change the language. What language would you prefer? I support English, Spanish, French, German, Hindi, and Chinese.",
        intent: 'language_change',
        confidence: 0.8,
        suggestions: ['English', 'Spanish', 'French', 'German', 'Hindi', 'Chinese']
      };
    }

    return {
      message: `Language changed to ${language}. How can I help you today?`,
      intent: 'language_change',
      confidence: 0.9,
      actions: [
        { type: 'language_changed', data: { language } }
      ]
    };
  }

  private handleUnknownIntent(context: ChatContext): ChatResponse {
    return {
      message: "I'm sorry, I didn't understand that. I can help you with ticket booking, exhibit information, payments, and more. What would you like to do?",
      intent: 'unknown',
      confidence: 0.1,
      suggestions: [
        'Book tickets',
        'Exhibit information',
        'Help',
        'Pricing',
        'Opening hours'
      ]
    };
  }
} 