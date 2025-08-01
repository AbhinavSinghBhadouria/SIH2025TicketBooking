import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { Server } from 'socket.io';

import { ChatbotEngine } from './engine/ChatbotEngine';
import { MultilingualService } from './services/MultilingualService';
import { IntentRecognition } from './services/IntentRecognition';
import { ContextManager } from './services/ContextManager';
import { logger } from './utils/logger';
import { errorHandler } from './middleware/errorHandler';
import { rateLimiter } from './middleware/rateLimiter';

// Load environment variables
dotenv.config();

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.CORS_ORIGIN || "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.CHATBOT_PORT || 3001;

// Initialize services
const multilingualService = new MultilingualService();
const intentRecognition = new IntentRecognition();
const contextManager = new ContextManager();

// Initialize chatbot engine
const chatbotEngine = new ChatbotEngine(
  multilingualService,
  intentRecognition,
  contextManager
);

// Middleware
app.use(helmet());
app.use(compression());
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('combined', { stream: { write: (message) => logger.info(message.trim()) } }));
app.use(rateLimiter);

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    service: 'Museum Chatbot',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV
  });
});

// Chatbot API endpoints
app.post('/api/chat', async (req, res) => {
  try {
    const { message, sessionId, language = 'en' } = req.body;
    
    if (!message) {
      return res.status(400).json({
        success: false,
        error: 'Message is required'
      });
    }

    const response = await chatbotEngine.processMessage(message, sessionId, language);
    
    res.json({
      success: true,
      data: response
    });
  } catch (error) {
    logger.error('Chat API error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

// Get available languages
app.get('/api/languages', (req, res) => {
  const languages = multilingualService.getSupportedLanguages();
  res.json({
    success: true,
    data: languages
  });
});

// Get chatbot status
app.get('/api/status', (req, res) => {
  res.json({
    success: true,
    data: {
      status: 'active',
      supportedLanguages: multilingualService.getSupportedLanguages(),
      features: [
        'ticket_booking',
        'exhibit_information',
        'payment_processing',
        'multilingual_support',
        'context_awareness'
      ]
    }
  });
});

// Socket.IO connection handling
io.on('connection', (socket) => {
  logger.info('Client connected:', socket.id);

  socket.on('chat_message', async (data) => {
    try {
      const { message, sessionId, language = 'en' } = data;
      
      const response = await chatbotEngine.processMessage(message, sessionId, language);
      
      socket.emit('chat_response', {
        success: true,
        data: response
      });
    } catch (error) {
      logger.error('Socket chat error:', error);
      socket.emit('chat_response', {
        success: false,
        error: 'Internal server error'
      });
    }
  });

  socket.on('disconnect', () => {
    logger.info('Client disconnected:', socket.id);
  });
});

// Error handling middleware
app.use(errorHandler);

// Start server
const startServer = async () => {
  try {
    // Initialize chatbot engine
    await chatbotEngine.initialize();
    logger.info('Chatbot engine initialized successfully');

    // Start server
    server.listen(PORT, () => {
      logger.info(`Chatbot server running on port ${PORT}`);
      logger.info(`Environment: ${process.env.NODE_ENV}`);
      logger.info(`Health check: http://localhost:${PORT}/health`);
      logger.info(`WebSocket endpoint: ws://localhost:${PORT}`);
    });
  } catch (error) {
    logger.error('Failed to start chatbot server:', error);
    process.exit(1);
  }
};

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  server.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  server.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

startServer(); 