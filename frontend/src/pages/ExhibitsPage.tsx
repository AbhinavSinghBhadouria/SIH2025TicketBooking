import React, { useState, useEffect } from 'react';
import {
  Box,
  Container,
  Typography,
  Grid,
  Card,
  CardContent,
  CardMedia,
  Button,
  Chip,
  TextField,
  InputAdornment,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  useTheme,
  useMediaQuery,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Stepper,
  Step,
  StepLabel,
  FormControlLabel,
  Radio,
  RadioGroup,
} from '@mui/material';
import {
  Search,
  AccessTime,
  AttachMoney,
  Category,
  BookOnline,
  CalendarToday,
  Schedule,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { Helmet } from 'react-helmet-async';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

interface Exhibit {
  id: string;
  name: string;
  description: string;
  imageUrl?: string;
  price: number;
  capacity: number;
  duration: number;
  category: string;
  tags: string[];
  isActive: boolean;
}

const ExhibitsPage: React.FC = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const navigate = useNavigate();
  const [exhibits, setExhibits] = useState<Exhibit[]>([]);
  const [filteredExhibits, setFilteredExhibits] = useState<Exhibit[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedExhibit, setSelectedExhibit] = useState<Exhibit | null>(null);
  const [bookingDialogOpen, setBookingDialogOpen] = useState(false);
  const [bookingStep, setBookingStep] = useState(0);
  const [bookingData, setBookingData] = useState({
    quantity: 1,
    visitDate: '',
    timeSlot: '',
  });

  // Mock exhibits data
  const mockExhibits: Exhibit[] = [
    {
      id: '1',
      name: 'Ancient Egypt',
      description: 'Explore the mysteries of ancient Egypt with artifacts from the pharaohs, mummies, and the pyramids. Discover the rich history and culture of one of the world\'s oldest civilizations.',
      imageUrl: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&h=300&fit=crop',
      price: 25.00,
      capacity: 100,
      duration: 120,
      category: 'History',
      tags: ['ancient', 'egypt', 'history', 'mummies'],
      isActive: true,
    },
    {
      id: '2',
      name: 'Modern Art Gallery',
      description: 'Experience contemporary art from the 20th and 21st centuries. Features works from renowned artists including Picasso, Warhol, and contemporary masters.',
      imageUrl: 'https://images.unsplash.com/photo-1541961017774-22349e4a1262?w=400&h=300&fit=crop',
      price: 30.00,
      capacity: 80,
      duration: 90,
      category: 'Art',
      tags: ['modern', 'art', 'contemporary', 'gallery'],
      isActive: true,
    },
    {
      id: '3',
      name: 'Science Discovery Center',
      description: 'Interactive exhibits showcasing scientific discoveries, technology, and innovation. Perfect for families and science enthusiasts.',
      imageUrl: 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=400&h=300&fit=crop',
      price: 20.00,
      capacity: 120,
      duration: 150,
      category: 'Science',
      tags: ['science', 'technology', 'interactive', 'discovery'],
      isActive: true,
    },
    {
      id: '4',
      name: 'Natural History',
      description: 'Journey through the natural world with exhibits on dinosaurs, fossils, wildlife, and the evolution of life on Earth.',
      imageUrl: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&h=300&fit=crop',
      price: 22.00,
      capacity: 150,
      duration: 180,
      category: 'Nature',
      tags: ['natural', 'history', 'dinosaurs', 'fossils'],
      isActive: true,
    },
    {
      id: '5',
      name: 'Space Exploration',
      description: 'Discover the wonders of space with interactive exhibits, planetarium shows, and real space artifacts.',
      imageUrl: 'https://images.unsplash.com/photo-1446776877081-d282a0f896e2?w=400&h=300&fit=crop',
      price: 28.00,
      capacity: 90,
      duration: 120,
      category: 'Science',
      tags: ['space', 'exploration', 'planetarium', 'astronomy'],
      isActive: true,
    },
    {
      id: '6',
      name: 'Cultural Heritage',
      description: 'Celebrate diverse cultures from around the world with traditional artifacts, costumes, and cultural exhibits.',
      imageUrl: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&h=300&fit=crop',
      price: 18.00,
      capacity: 110,
      duration: 100,
      category: 'Culture',
      tags: ['cultural', 'heritage', 'traditional', 'global'],
      isActive: true,
    },
  ];

  useEffect(() => {
    setExhibits(mockExhibits);
    setFilteredExhibits(mockExhibits);
  }, []);

  useEffect(() => {
    let filtered = exhibits;

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(exhibit =>
        exhibit.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        exhibit.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        exhibit.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    // Filter by category
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(exhibit => exhibit.category === selectedCategory);
    }

    setFilteredExhibits(filtered);
  }, [exhibits, searchTerm, selectedCategory]);

  const categories = ['all', ...Array.from(new Set(exhibits.map(exhibit => exhibit.category)))];

  const handleBookTicket = (exhibit: Exhibit) => {
    setSelectedExhibit(exhibit);
    setBookingDialogOpen(true);
    setBookingStep(0);
    setBookingData({
      quantity: 1,
      visitDate: '',
      timeSlot: '',
    });
  };

  const handleBookingNext = () => {
    if (bookingStep < 2) {
      setBookingStep(bookingStep + 1);
    } else {
      // Complete booking
      handleCompleteBooking();
    }
  };

  const handleBookingBack = () => {
    setBookingStep(bookingStep - 1);
  };

  const handleCompleteBooking = () => {
    // In a real app, this would make an API call
    toast.success('Booking completed successfully!');
    setBookingDialogOpen(false);
    navigate('/chatbot'); // Redirect to chatbot for more options
  };

  const timeSlots = [
    '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
    '12:00', '12:30', '13:00', '13:30', '14:00', '14:30',
    '15:00', '15:30', '16:00', '16:30', '17:00', '17:30'
  ];

  const getMinDate = () => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  };

  const getMaxDate = () => {
    const maxDate = new Date();
    maxDate.setDate(maxDate.getDate() + 30); // 30 days from now
    return maxDate.toISOString().split('T')[0];
  };

  return (
    <>
      <Helmet>
        <title>Exhibits - Museum Ticketing System</title>
        <meta name="description" content="Explore our amazing museum exhibits and book your tickets online." />
      </Helmet>

      <Container maxWidth="lg" sx={{ py: 4 }}>
        {/* Header */}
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
            Explore Our Exhibits
          </Typography>
          <Typography
            variant="h6"
            align="center"
            color="text.secondary"
            sx={{ mb: 4 }}
          >
            Discover amazing collections and book your tickets instantly
          </Typography>
        </motion.div>

        {/* Filters */}
        <Box sx={{ mb: 4 }}>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                placeholder="Search exhibits..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Search />
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>
            <Grid item xs={12} md={3}>
              <FormControl fullWidth>
                <InputLabel>Category</InputLabel>
                <Select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  label="Category"
                >
                  {categories.map((category) => (
                    <MenuItem key={category} value={category}>
                      {category === 'all' ? 'All Categories' : category}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={3}>
              <Typography variant="body2" color="text.secondary">
                {filteredExhibits.length} exhibits found
              </Typography>
            </Grid>
          </Grid>
        </Box>

        {/* Exhibits Grid */}
        <Grid container spacing={3}>
          {filteredExhibits.map((exhibit, index) => (
            <Grid item xs={12} sm={6} md={4} key={exhibit.id}>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
              >
                <Card
                  sx={{
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    transition: 'transform 0.3s ease-in-out, box-shadow 0.3s ease-in-out',
                    '&:hover': {
                      transform: 'translateY(-8px)',
                      boxShadow: theme.shadows[8],
                    },
                  }}
                >
                  <CardMedia
                    component="img"
                    height="200"
                    image={exhibit.imageUrl || 'https://via.placeholder.com/400x200'}
                    alt={exhibit.name}
                    sx={{ objectFit: 'cover' }}
                  />
                  <CardContent sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                    <Typography variant="h5" sx={{ mb: 1, fontWeight: 600 }}>
                      {exhibit.name}
                    </Typography>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{ mb: 2, flexGrow: 1 }}
                    >
                      {exhibit.description}
                    </Typography>

                    {/* Tags */}
                    <Box sx={{ mb: 2 }}>
                      {exhibit.tags.slice(0, 3).map((tag) => (
                        <Chip
                          key={tag}
                          label={tag}
                          size="small"
                          sx={{ mr: 0.5, mb: 0.5 }}
                        />
                      ))}
                    </Box>

                    {/* Details */}
                    <Box sx={{ mb: 2 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                        <AttachMoney sx={{ fontSize: 16, mr: 0.5 }} />
                        <Typography variant="body2">
                          ${exhibit.price.toFixed(2)}
                        </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                        <AccessTime sx={{ fontSize: 16, mr: 0.5 }} />
                        <Typography variant="body2">
                          {exhibit.duration} minutes
                        </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        <Category sx={{ fontSize: 16, mr: 0.5 }} />
                        <Typography variant="body2">
                          {exhibit.category}
                        </Typography>
                      </Box>
                    </Box>

                    {/* Book Button */}
                    <Button
                      variant="contained"
                      fullWidth
                      startIcon={<BookOnline />}
                      onClick={() => handleBookTicket(exhibit)}
                      sx={{ mt: 'auto' }}
                    >
                      Book Tickets
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            </Grid>
          ))}
        </Grid>

        {/* No Results */}
        {filteredExhibits.length === 0 && (
          <Box sx={{ textAlign: 'center', py: 8 }}>
            <Typography variant="h6" color="text.secondary">
              No exhibits found matching your criteria
            </Typography>
            <Button
              variant="outlined"
              onClick={() => {
                setSearchTerm('');
                setSelectedCategory('all');
              }}
              sx={{ mt: 2 }}
            >
              Clear Filters
            </Button>
          </Box>
        )}
      </Container>

      {/* Booking Dialog */}
      <Dialog
        open={bookingDialogOpen}
        onClose={() => setBookingDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          Book Tickets - {selectedExhibit?.name}
        </DialogTitle>
        <DialogContent>
          <Stepper activeStep={bookingStep} sx={{ mb: 3 }}>
            <Step>
              <StepLabel>Details</StepLabel>
            </Step>
            <Step>
              <StepLabel>Date & Time</StepLabel>
            </Step>
            <Step>
              <StepLabel>Confirm</StepLabel>
            </Step>
          </Stepper>

          {bookingStep === 0 && (
            <Box>
              <Typography variant="h6" sx={{ mb: 2 }}>
                Select Quantity
              </Typography>
              <RadioGroup
                value={bookingData.quantity}
                onChange={(e) => setBookingData({ ...bookingData, quantity: parseInt(e.target.value) })}
              >
                {[1, 2, 3, 4, 5].map((num) => (
                  <FormControlLabel
                    key={num}
                    value={num}
                    control={<Radio />}
                    label={`${num} ticket${num > 1 ? 's' : ''} - $${(selectedExhibit?.price || 0) * num}`}
                  />
                ))}
              </RadioGroup>
            </Box>
          )}

          {bookingStep === 1 && (
            <Box>
              <Typography variant="h6" sx={{ mb: 2 }}>
                Select Date & Time
              </Typography>
              <TextField
                fullWidth
                type="date"
                label="Visit Date"
                value={bookingData.visitDate}
                onChange={(e) => setBookingData({ ...bookingData, visitDate: e.target.value })}
                inputProps={{
                  min: getMinDate(),
                  max: getMaxDate(),
                }}
                sx={{ mb: 2 }}
              />
              <FormControl fullWidth>
                <InputLabel>Time Slot</InputLabel>
                <Select
                  value={bookingData.timeSlot}
                  onChange={(e) => setBookingData({ ...bookingData, timeSlot: e.target.value })}
                  label="Time Slot"
                >
                  {timeSlots.map((slot) => (
                    <MenuItem key={slot} value={slot}>
                      {slot}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>
          )}

          {bookingStep === 2 && (
            <Box>
              <Typography variant="h6" sx={{ mb: 2 }}>
                Confirm Booking
              </Typography>
              <Box sx={{ p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
                <Typography variant="body1" sx={{ mb: 1 }}>
                  <strong>Exhibit:</strong> {selectedExhibit?.name}
                </Typography>
                <Typography variant="body1" sx={{ mb: 1 }}>
                  <strong>Quantity:</strong> {bookingData.quantity} ticket{bookingData.quantity > 1 ? 's' : ''}
                </Typography>
                <Typography variant="body1" sx={{ mb: 1 }}>
                  <strong>Date:</strong> {bookingData.visitDate}
                </Typography>
                <Typography variant="body1" sx={{ mb: 1 }}>
                  <strong>Time:</strong> {bookingData.timeSlot}
                </Typography>
                <Typography variant="h6" sx={{ mt: 2, color: 'primary.main' }}>
                  <strong>Total:</strong> ${((selectedExhibit?.price || 0) * bookingData.quantity).toFixed(2)}
                </Typography>
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setBookingDialogOpen(false)}>
            Cancel
          </Button>
          {bookingStep > 0 && (
            <Button onClick={handleBookingBack}>
              Back
            </Button>
          )}
          <Button
            variant="contained"
            onClick={handleBookingNext}
            disabled={
              (bookingStep === 0 && bookingData.quantity === 0) ||
              (bookingStep === 1 && (!bookingData.visitDate || !bookingData.timeSlot))
            }
          >
            {bookingStep === 2 ? 'Confirm Booking' : 'Next'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default ExhibitsPage; 