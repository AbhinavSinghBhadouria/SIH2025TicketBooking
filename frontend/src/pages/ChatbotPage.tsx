import React, { useState, useRef, useEffect } from 'react';
import {
  Box,
  Container,
  Paper,
  TextField,
  IconButton,
  Typography,
  Avatar,
  Chip,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Button,
  Card,
  CardContent,
  Grid,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import {
  Send,
  Language,
  Mic,
  MicOff,
  Settings,
  Help,
  Clear,
  Download,
  Share,
} from '@mui/icons-material';
import { motion, AnimatePresence } from 'framer-motion';
import { Helmet } from 'react-helmet-async';
import { io, Socket } from 'socket.io-client';
import toast from 'react-hot-toast';

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'bot';
  timestamp: Date;
  intent?: string;
  confidence?: number;
  suggestions?: string[];
  actions?: any[];
}

const ChatbotPage: React.FC = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [language, setLanguage] = useState('en');
  const [isListening, setIsListening] = useState(false);
  const [sessionId, setSessionId] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const socketRef = useRef<Socket | null>(null);

  const languages = [
    { code: 'en', name: 'English', flag: '🇺🇸' },
    { code: 'es', name: 'Español', flag: '🇪🇸' },
    { code: 'fr', name: 'Français', flag: '🇫🇷' },
    { code: 'de', name: 'Deutsch', flag: '🇩🇪' },
    { code: 'hi', name: 'हिंदी', flag: '🇮🇳' },
    { code: 'zh', name: '中文', flag: '🇨🇳' },
  ];

  useEffect(() => {
    // Initialize session
    setSessionId(`session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`);
    
    // Connect to WebSocket
    socketRef.current = io('http://localhost:3001');
    
    socketRef.current.on('connect', () => {
      console.log('Connected to chatbot server');
      addBotMessage('Hello! I\'m your museum assistant. I can help you with ticket booking, exhibit information, and more. How can I assist you today?', {
        suggestions: ['Book tickets', 'Exhibit information', 'Pricing', 'Opening hours', 'Help']
      });
    });

    socketRef.current.on('chat_response', (data) => {
      if (data.success) {
        const response = data.data;
        addBotMessage(response.message, {
          intent: response.intent,
          confidence: response.confidence,
          suggestions: response.suggestions,
          actions: response.actions
        });
      } else {
        addBotMessage('I apologize, but I encountered an error. Please try again.');
      }
      setIsTyping(false);
    });

    socketRef.current.on('disconnect', () => {
      console.log('Disconnected from chatbot server');
    });

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const addMessage = (text: string, sender: 'user' | 'bot', metadata?: any) => {
    const newMessage: Message = {
      id: Date.now().toString(),
      text,
      sender,
      timestamp: new Date(),
      ...metadata
    };
    setMessages(prev => [...prev, newMessage]);
  };

  const addBotMessage = (text: string, metadata?: any) => {
    addMessage(text, 'bot', metadata);
  };

  const addUserMessage = (text: string) => {
    addMessage(text, 'user');
  };

  const handleSendMessage = async () => {
    if (!inputText.trim() || isTyping) return;

    const message = inputText.trim();
    addUserMessage(message);
    setInputText('');
    setIsTyping(true);

    // Send message via WebSocket
    if (socketRef.current) {
      socketRef.current.emit('chat_message', {
        message,
        sessionId,
        language
      });
    } else {
      // Fallback to HTTP API
      try {
        const response = await fetch('http://localhost:3001/api/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            message,
            sessionId,
            language
          }),
        });

        const data = await response.json();
        if (data.success) {
          const responseData = data.data;
          addBotMessage(responseData.message, {
            intent: responseData.intent,
            confidence: responseData.confidence,
            suggestions: responseData.suggestions,
            actions: responseData.actions
          });
        } else {
          addBotMessage('I apologize, but I encountered an error. Please try again.');
        }
      } catch (error) {
        console.error('Error sending message:', error);
        addBotMessage('I apologize, but I encountered an error. Please try again.');
      }
      setIsTyping(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleSuggestionClick = (suggestion: string) => {
    setInputText(suggestion);
  };

  const handleLanguageChange = (newLanguage: string) => {
    setLanguage(newLanguage);
    addBotMessage(`Language changed to ${languages.find(l => l.code === newLanguage)?.name}. How can I help you?`);
  };

  const handleClearChat = () => {
    setMessages([]);
    toast.success('Chat history cleared');
  };

  const handleDownloadChat = () => {
    const chatText = messages.map(msg => 
      `${msg.sender === 'user' ? 'You' : 'Bot'}: ${msg.text}`
    ).join('\n\n');
    
    const blob = new Blob([chatText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `museum-chat-${new Date().toISOString().split('T')[0]}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Chat downloaded');
  };

  const handleVoiceInput = () => {
    if ('webkitSpeechRecognition' in window) {
      const recognition = new (window as any).webkitSpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = language;

      recognition.onstart = () => {
        setIsListening(true);
        toast.success('Listening...');
      };

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInputText(transcript);
        setIsListening(false);
        toast.success('Voice input received');
      };

      recognition.onerror = () => {
        setIsListening(false);
        toast.error('Voice input failed');
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.start();
    } else {
      toast.error('Voice input not supported in this browser');
    }
  };

  return (
    <>
      <Helmet>
        <title>Museum Chatbot - AI-Powered Ticket Booking Assistant</title>
        <meta name="description" content="Chat with our AI assistant to book museum tickets, get exhibit information, and more." />
      </Helmet>

      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Grid container spacing={3}>
          {/* Chat Interface */}
          <Grid item xs={12} md={8}>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <Paper
                elevation={3}
                sx={{
                  height: '70vh',
                  display: 'flex',
                  flexDirection: 'column',
                  borderRadius: 3,
                  overflow: 'hidden',
                }}
              >
                {/* Chat Header */}
                <Box
                  sx={{
                    bgcolor: theme.palette.primary.main,
                    color: 'white',
                    p: 2,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Avatar sx={{ bgcolor: 'white', color: theme.palette.primary.main }}>
                      🤖
                    </Avatar>
                    <Box>
                      <Typography variant="h6" sx={{ fontWeight: 600 }}>
                        Museum Assistant
                      </Typography>
                      <Typography variant="body2" sx={{ opacity: 0.8 }}>
                        AI-Powered Ticket Booking
                      </Typography>
                    </Box>
                  </Box>
                  <Box sx={{ display: 'flex', gap: 1 }}>
                    <IconButton
                      size="small"
                      onClick={handleClearChat}
                      sx={{ color: 'white' }}
                    >
                      <Clear />
                    </IconButton>
                    <IconButton
                      size="small"
                      onClick={handleDownloadChat}
                      sx={{ color: 'white' }}
                    >
                      <Download />
                    </IconButton>
                    <IconButton
                      size="small"
                      onClick={handleVoiceInput}
                      sx={{ 
                        color: 'white',
                        bgcolor: isListening ? 'rgba(255,255,255,0.2)' : 'transparent'
                      }}
                    >
                      {isListening ? <MicOff /> : <Mic />}
                    </IconButton>
                  </Box>
                </Box>

                {/* Messages Area */}
                <Box
                  sx={{
                    flex: 1,
                    overflow: 'auto',
                    p: 2,
                    bgcolor: 'grey.50',
                  }}
                >
                  <AnimatePresence>
                    {messages.map((message, index) => (
                      <motion.div
                        key={message.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        transition={{ duration: 0.3 }}
                      >
                        <Box
                          sx={{
                            display: 'flex',
                            justifyContent: message.sender === 'user' ? 'flex-end' : 'flex-start',
                            mb: 2,
                          }}
                        >
                          <Box
                            sx={{
                              maxWidth: '70%',
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: message.sender === 'user' ? 'flex-end' : 'flex-start',
                            }}
                          >
                            <Paper
                              elevation={1}
                              sx={{
                                p: 2,
                                bgcolor: message.sender === 'user' ? theme.palette.primary.main : 'white',
                                color: message.sender === 'user' ? 'white' : 'text.primary',
                                borderRadius: 2,
                                position: 'relative',
                              }}
                            >
                              <Typography variant="body1">
                                {message.text}
                              </Typography>
                              {message.confidence && (
                                <Typography variant="caption" sx={{ opacity: 0.7, mt: 1, display: 'block' }}>
                                  Confidence: {(message.confidence * 100).toFixed(1)}%
                                </Typography>
                              )}
                            </Paper>
                            
                            {/* Suggestions */}
                            {message.suggestions && message.suggestions.length > 0 && (
                              <Box sx={{ mt: 1, display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                                {message.suggestions.map((suggestion, idx) => (
                                  <Chip
                                    key={idx}
                                    label={suggestion}
                                    size="small"
                                    onClick={() => handleSuggestionClick(suggestion)}
                                    sx={{
                                      cursor: 'pointer',
                                      '&:hover': {
                                        bgcolor: theme.palette.primary.light,
                                        color: 'white',
                                      },
                                    }}
                                  />
                                ))}
                              </Box>
                            )}
                          </Box>
                        </Box>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                  
                  {/* Typing Indicator */}
                  {isTyping && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                    >
                      <Box sx={{ display: 'flex', justifyContent: 'flex-start', mb: 2 }}>
                        <Paper
                          elevation={1}
                          sx={{
                            p: 2,
                            bgcolor: 'white',
                            borderRadius: 2,
                          }}
                        >
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Box
                              sx={{
                                width: 8,
                                height: 8,
                                borderRadius: '50%',
                                bgcolor: theme.palette.primary.main,
                                animation: 'pulse 1.5s infinite',
                                '@keyframes pulse': {
                                  '0%': { opacity: 1 },
                                  '50%': { opacity: 0.3 },
                                  '100%': { opacity: 1 },
                                },
                              }}
                            />
                            <Box
                              sx={{
                                width: 8,
                                height: 8,
                                borderRadius: '50%',
                                bgcolor: theme.palette.primary.main,
                                animation: 'pulse 1.5s infinite 0.2s',
                              }}
                            />
                            <Box
                              sx={{
                                width: 8,
                                height: 8,
                                borderRadius: '50%',
                                bgcolor: theme.palette.primary.main,
                                animation: 'pulse 1.5s infinite 0.4s',
                              }}
                            />
                          </Box>
                        </Paper>
                      </Box>
                    </motion.div>
                  )}
                  
                  <div ref={messagesEndRef} />
                </Box>

                {/* Input Area */}
                <Box sx={{ p: 2, bgcolor: 'white', borderTop: 1, borderColor: 'grey.200' }}>
                  <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-end' }}>
                    <TextField
                      fullWidth
                      multiline
                      maxRows={4}
                      value={inputText}
                      onChange={(e) => setInputText(e.target.value)}
                      onKeyPress={handleKeyPress}
                      placeholder="Type your message here..."
                      variant="outlined"
                      size="small"
                      disabled={isTyping}
                    />
                    <IconButton
                      color="primary"
                      onClick={handleSendMessage}
                      disabled={!inputText.trim() || isTyping}
                      sx={{ mb: 0.5 }}
                    >
                      <Send />
                    </IconButton>
                  </Box>
                </Box>
              </Paper>
            </motion.div>
          </Grid>

          {/* Sidebar */}
          <Grid item xs={12} md={4}>
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <Stack spacing={3}>
                {/* Language Selector */}
                <Card>
                  <CardContent>
                    <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Language />
                      Language
                    </Typography>
                    <FormControl fullWidth size="small">
                      <InputLabel>Select Language</InputLabel>
                      <Select
                        value={language}
                        onChange={(e) => handleLanguageChange(e.target.value)}
                        label="Select Language"
                      >
                        {languages.map((lang) => (
                          <MenuItem key={lang.code} value={lang.code}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <span>{lang.flag}</span>
                              {lang.name}
                            </Box>
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </CardContent>
                </Card>

                {/* Quick Actions */}
                <Card>
                  <CardContent>
                    <Typography variant="h6" sx={{ mb: 2 }}>
                      Quick Actions
                    </Typography>
                    <Stack spacing={1}>
                      {[
                        'Book tickets',
                        'Exhibit information',
                        'Pricing',
                        'Opening hours',
                        'Help'
                      ].map((action) => (
                        <Button
                          key={action}
                          variant="outlined"
                          size="small"
                          onClick={() => handleSuggestionClick(action)}
                          fullWidth
                        >
                          {action}
                        </Button>
                      ))}
                    </Stack>
                  </CardContent>
                </Card>

                {/* Chat Info */}
                <Card>
                  <CardContent>
                    <Typography variant="h6" sx={{ mb: 2 }}>
                      Chat Information
                    </Typography>
                    <Stack spacing={1}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="body2" color="text.secondary">
                          Session ID:
                        </Typography>
                        <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
                          {sessionId.slice(-8)}
                        </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="body2" color="text.secondary">
                          Messages:
                        </Typography>
                        <Typography variant="body2">
                          {messages.length}
                        </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="body2" color="text.secondary">
                          Language:
                        </Typography>
                        <Typography variant="body2">
                          {languages.find(l => l.code === language)?.name}
                        </Typography>
                      </Box>
                    </Stack>
                  </CardContent>
                </Card>
              </Stack>
            </motion.div>
          </Grid>
        </Grid>
      </Container>
    </>
  );
};

export default ChatbotPage; 