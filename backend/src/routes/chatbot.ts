import express, { Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { prisma } from '../database/connection';
import { asyncHandler } from '../middleware/errorHandler';
import { chatbotRateLimiter } from '../middleware/rateLimiter';
import { logger } from '../utils/logger';

const router = express.Router();

// Validation middleware
const validateChatMessage = [
  body('message').isString().notEmpty(),
  body('language').optional().isString(),
  body('sessionId').optional().isString()
];

// Send message to chatbot
router.post('/message', chatbotRateLimiter, validateChatMessage, asyncHandler(async (req: Request, res: Response) => {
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

  const { message, language = 'en', sessionId } = req.body;

  // Create or get session
  let session;
  if (sessionId) {
    session = await prisma.chatbotSession.findUnique({
      where: { id: sessionId }
    });
  }

  if (!session) {
    session = await prisma.chatbotSession.create({
      data: {
        language,
        context: {},
        isActive: true
      }
    });
  }

  // Process message with chatbot engine
  const response = await processChatbotMessage(message, language, session);

  // Update session with new context
  await prisma.chatbotSession.update({
    where: { id: session.id },
    data: {
      context: response.context,
      lastMessageAt: new Date()
    }
  });

  logger.info('Chatbot message processed', { 
    sessionId: session.id, 
    language, 
    messageLength: message.length 
  });

  res.json({
    success: true,
    data: {
      response: response.text,
      sessionId: session.id,
      context: response.context
    }
  });
}));

// Get session history
router.get('/session/:sessionId', asyncHandler(async (req: Request, res: Response) => {
  const { sessionId } = req.params;

  const session = await prisma.chatbotSession.findUnique({
    where: { id: sessionId }
  });

  if (!session) {
    return res.status(404).json({
      success: false,
      error: { message: 'Session not found' }
    });
  }

  res.json({
    success: true,
    data: { session }
  });
}));

// End session
router.post('/session/:sessionId/end', asyncHandler(async (req: Request, res: Response) => {
  const { sessionId } = req.params;

  await prisma.chatbotSession.update({
    where: { id: sessionId },
    data: { isActive: false }
  });

  logger.info('Chatbot session ended', { sessionId });

  res.json({
    success: true,
    message: 'Session ended successfully'
  });
}));

// Get available languages
router.get('/languages', asyncHandler(async (req: Request, res: Response) => {
  const languages = [
    { code: 'en', name: 'English', flag: '🇺🇸' },
    { code: 'es', name: 'Español', flag: '🇪🇸' },
    { code: 'fr', name: 'Français', flag: '🇫🇷' },
    { code: 'de', name: 'Deutsch', flag: '🇩🇪' },
    { code: 'hi', name: 'हिंदी', flag: '🇮🇳' },
    { code: 'zh', name: '中文', flag: '🇨🇳' }
  ];

  res.json({
    success: true,
    data: { languages }
  });
}));

// Process chatbot message (mock implementation)
async function processChatbotMessage(message: string, language: string, session: any) {
  const input = message.toLowerCase();
  
  // Simple response logic - in a real implementation, this would use NLP
  let response = '';
  let context = session.context || {};

  if (input.includes('book') || input.includes('ticket')) {
    response = getLocalizedResponse('booking_help', language);
    context.intent = 'booking';
  } else if (input.includes('exhibit') || input.includes('show')) {
    response = getLocalizedResponse('exhibits_info', language);
    context.intent = 'exhibits';
  } else if (input.includes('price') || input.includes('cost')) {
    response = getLocalizedResponse('pricing_info', language);
    context.intent = 'pricing';
  } else if (input.includes('time') || input.includes('schedule')) {
    response = getLocalizedResponse('schedule_info', language);
    context.intent = 'schedule';
  } else if (input.includes('help') || input.includes('support')) {
    response = getLocalizedResponse('general_help', language);
    context.intent = 'help';
  } else {
    response = getLocalizedResponse('default_response', language);
    context.intent = 'general';
  }

  return {
    text: response,
    context: context
  };
}

// Get localized response
function getLocalizedResponse(key: string, language: string): string {
  const responses: { [key: string]: { [lang: string]: string } } = {
    booking_help: {
      en: 'I can help you book tickets! You can browse our exhibits and book tickets directly through our website.',
      es: '¡Puedo ayudarte a reservar boletos! Puedes explorar nuestras exposiciones y reservar boletos directamente a través de nuestro sitio web.',
      fr: 'Je peux vous aider à réserver des billets ! Vous pouvez parcourir nos expositions et réserver des billets directement via notre site web.',
      de: 'Ich kann Ihnen beim Buchen von Tickets helfen! Sie können unsere Ausstellungen durchsuchen und Tickets direkt über unsere Website buchen.',
      hi: 'मैं आपको टिकट बुक करने में मदद कर सकता हूं! आप हमारी प्रदर्शनियों को देख सकते हैं और सीधे हमारी वेबसाइट से टिकट बुक कर सकते हैं।',
      zh: '我可以帮您预订门票！您可以浏览我们的展览并直接通过我们的网站预订门票。'
    },
    exhibits_info: {
      en: 'We have amazing exhibits including Ancient Egypt, Modern Art Gallery, Science Discovery Center, and more!',
      es: '¡Tenemos exposiciones increíbles que incluyen Antiguo Egipto, Galería de Arte Moderno, Centro de Descubrimiento Científico y más!',
      fr: 'Nous avons des expositions incroyables, notamment l\'Égypte ancienne, la Galerie d\'art moderne, le Centre de découverte scientifique et plus encore !',
      de: 'Wir haben erstaunliche Ausstellungen, darunter das Alte Ägypten, die Moderne Kunstgalerie, das Wissenschafts-Entdeckungszentrum und mehr!',
      hi: 'हमारे पास अद्भुत प्रदर्शनियां हैं जिनमें प्राचीन मिस्र, आधुनिक कला गैलरी, विज्ञान खोज केंद्र और बहुत कुछ शामिल है!',
      zh: '我们有精彩的展览，包括古埃及、现代艺术画廊、科学探索中心等等！'
    },
    pricing_info: {
      en: 'Ticket prices vary by exhibit, ranging from $18 to $30. You can see detailed pricing when you browse our exhibits.',
      es: 'Los precios de los boletos varían según la exposición, desde $18 hasta $30. Puedes ver precios detallados cuando explores nuestras exposiciones.',
      fr: 'Les prix des billets varient selon l\'exposition, de 18 $ à 30 $. Vous pouvez voir les prix détaillés lorsque vous parcourez nos expositions.',
      de: 'Die Ticketpreise variieren je nach Ausstellung zwischen 18 $ und 30 $. Sie können detaillierte Preise sehen, wenn Sie unsere Ausstellungen durchsuchen.',
      hi: 'टिकट की कीमतें प्रदर्शनी के अनुसार भिन्न होती हैं, $18 से $30 तक। आप हमारी प्रदर्शनियों को देखते समय विस्तृत मूल्य देख सकते हैं।',
      zh: '门票价格因展览而异，从18美元到30美元不等。浏览我们的展览时，您可以看到详细的价格。'
    },
    schedule_info: {
      en: 'We\'re open daily from 9 AM to 6 PM. You can book tickets for any available time slot during our operating hours.',
      es: 'Estamos abiertos diariamente de 9 AM a 6 PM. Puedes reservar boletos para cualquier horario disponible durante nuestras horas de operación.',
      fr: 'Nous sommes ouverts quotidiennement de 9h à 18h. Vous pouvez réserver des billets pour n\'importe quel créneau horaire disponible pendant nos heures d\'ouverture.',
      de: 'Wir sind täglich von 9:00 bis 18:00 Uhr geöffnet. Sie können Tickets für jeden verfügbaren Zeitslot während unserer Öffnungszeiten buchen.',
      hi: 'हम सुबह 9 बजे से शाम 6 बजे तक रोजाना खुले रहते हैं। आप हमारे काम के घंटों के दौरान किसी भी उपलब्ध समय स्लॉट के लिए टिकट बुक कर सकते हैं।',
      zh: '我们每天上午9点至下午6点开放。您可以在我们的营业时间内预订任何可用时段的门票。'
    },
    general_help: {
      en: 'I\'m here to help! You can ask me about booking tickets, exhibits, prices, schedules, or any other questions about your museum visit.',
      es: '¡Estoy aquí para ayudar! Puedes preguntarme sobre reservar boletos, exposiciones, precios, horarios o cualquier otra pregunta sobre tu visita al museo.',
      fr: 'Je suis là pour vous aider ! Vous pouvez me poser des questions sur la réservation de billets, les expositions, les prix, les horaires ou toute autre question concernant votre visite au musée.',
      de: 'Ich bin hier, um zu helfen! Sie können mich nach der Buchung von Tickets, Ausstellungen, Preisen, Zeitplänen oder anderen Fragen zu Ihrem Museumsbesuch fragen.',
      hi: 'मैं मदद के लिए यहां हूं! आप मुझसे टिकट बुकिंग, प्रदर्शनियां, कीमतें, शेड्यूल या आपकी संग्रहालय यात्रा के बारे में कोई अन्य प्रश्न पूछ सकते हैं।',
      zh: '我在这里为您提供帮助！您可以询问我关于预订门票、展览、价格、时间表或您博物馆参观的任何其他问题。'
    },
    default_response: {
      en: 'I\'m here to help you with your museum visit! You can ask me about booking tickets, exhibits, prices, or anything else.',
      es: '¡Estoy aquí para ayudarte con tu visita al museo! Puedes preguntarme sobre reservar boletos, exposiciones, precios o cualquier otra cosa.',
      fr: 'Je suis là pour vous aider avec votre visite au musée ! Vous pouvez me poser des questions sur la réservation de billets, les expositions, les prix ou autre chose.',
      de: 'Ich bin hier, um Ihnen bei Ihrem Museumsbesuch zu helfen! Sie können mich nach der Buchung von Tickets, Ausstellungen, Preisen oder anderen Dingen fragen.',
      hi: 'मैं आपकी संग्रहालय यात्रा में मदद करने के लिए यहां हूं! आप मुझसे टिकट बुकिंग, प्रदर्शनियां, कीमतें या कुछ और पूछ सकते हैं।',
      zh: '我在这里帮助您参观博物馆！您可以询问我关于预订门票、展览、价格或其他任何事情。'
    }
  };

  return responses[key]?.[language] || responses[key]?.['en'] || 'I\'m sorry, I didn\'t understand that.';
}

export default router; 