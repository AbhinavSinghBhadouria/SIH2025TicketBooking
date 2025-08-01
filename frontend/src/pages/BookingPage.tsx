import React from 'react';
import {
  Box,
  Container,
  Typography,
  Card,
  CardContent,
  Grid,
  Button,
  Chip,
  useTheme,
} from '@mui/material';
import {
  BookOnline,
  CalendarToday,
  AccessTime,
  AttachMoney,
  QrCode,
  Download,
  Cancel,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { Helmet } from 'react-helmet-async';
import { useNavigate } from 'react-router-dom';

const BookingPage: React.FC = () => {
  const theme = useTheme();
  const navigate = useNavigate();

  // Mock booking data
  const bookings = [
    {
      id: '1',
      exhibitName: 'Ancient Egypt',
      visitDate: '2024-01-15',
      timeSlot: '10:00',
      quantity: 2,
      totalPrice: 50.00,
      status: 'CONFIRMED',
      ticketCode: 'TKT-2024-001',
    },
    {
      id: '2',
      exhibitName: 'Modern Art Gallery',
      visitDate: '2024-01-20',
      timeSlot: '14:30',
      quantity: 1,
      totalPrice: 30.00,
      status: 'PENDING',
      ticketCode: 'TKT-2024-002',
    },
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'CONFIRMED':
        return 'success';
      case 'PENDING':
        return 'warning';
      case 'CANCELLED':
        return 'error';
      default:
        return 'default';
    }
  };

  return (
    <>
      <Helmet>
        <title>My Bookings - Museum Ticketing System</title>
        <meta name="description" content="View and manage your museum ticket bookings." />
      </Helmet>

      <Container maxWidth="lg" sx={{ py: 4 }}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <Typography
            variant="h2"
            align="center"
            sx={{ mb: 2, fontWeight: 600 }}
          >
            My Bookings
          </Typography>
          <Typography
            variant="h6"
            align="center"
            color="text.secondary"
            sx={{ mb: 4 }}
          >
            Manage your ticket bookings and download tickets
          </Typography>

          {bookings.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 8 }}>
              <Typography variant="h6" color="text.secondary" sx={{ mb: 2 }}>
                No bookings found
              </Typography>
              <Button
                variant="contained"
                onClick={() => navigate('/exhibits')}
                startIcon={<BookOnline />}
              >
                Book Tickets
              </Button>
            </Box>
          ) : (
            <Grid container spacing={3}>
              {bookings.map((booking, index) => (
                <Grid item xs={12} md={6} key={booking.id}>
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: index * 0.1 }}
                  >
                    <Card
                      sx={{
                        height: '100%',
                        transition: 'transform 0.3s ease-in-out',
                        '&:hover': {
                          transform: 'translateY(-4px)',
                        },
                      }}
                    >
                      <CardContent>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                          <Typography variant="h6" sx={{ fontWeight: 600 }}>
                            {booking.exhibitName}
                          </Typography>
                          <Chip
                            label={booking.status}
                            color={getStatusColor(booking.status) as any}
                            size="small"
                          />
                        </Box>

                        <Box sx={{ mb: 2 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                            <CalendarToday sx={{ fontSize: 16, mr: 1, color: 'text.secondary' }} />
                            <Typography variant="body2">
                              {new Date(booking.visitDate).toLocaleDateString()}
                            </Typography>
                          </Box>
                          <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                            <AccessTime sx={{ fontSize: 16, mr: 1, color: 'text.secondary' }} />
                            <Typography variant="body2">
                              {booking.timeSlot}
                            </Typography>
                          </Box>
                          <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                            <AttachMoney sx={{ fontSize: 16, mr: 1, color: 'text.secondary' }} />
                            <Typography variant="body2">
                              {booking.quantity} ticket{booking.quantity > 1 ? 's' : ''} - ${booking.totalPrice}
                            </Typography>
                          </Box>
                          <Box sx={{ display: 'flex', alignItems: 'center' }}>
                            <QrCode sx={{ fontSize: 16, mr: 1, color: 'text.secondary' }} />
                            <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
                              {booking.ticketCode}
                            </Typography>
                          </Box>
                        </Box>

                        <Box sx={{ display: 'flex', gap: 1 }}>
                          <Button
                            variant="outlined"
                            size="small"
                            startIcon={<Download />}
                            fullWidth
                          >
                            Download Ticket
                          </Button>
                          {booking.status === 'PENDING' && (
                            <Button
                              variant="outlined"
                              color="error"
                              size="small"
                              startIcon={<Cancel />}
                              fullWidth
                            >
                              Cancel
                            </Button>
                          )}
                        </Box>
                      </CardContent>
                    </Card>
                  </motion.div>
                </Grid>
              ))}
            </Grid>
          )}
        </motion.div>
      </Container>
    </>
  );
};

export default BookingPage; 