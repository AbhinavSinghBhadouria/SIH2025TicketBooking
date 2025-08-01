# 🏛️ Museum Ticketing System - API Documentation

Complete API documentation for the Museum Ticketing System with authentication, endpoints, and examples.

## 📋 Table of Contents

1. [Authentication](#authentication)
2. [Base URL](#base-url)
3. [Error Handling](#error-handling)
4. [Authentication Endpoints](#authentication-endpoints)
5. [Ticket Endpoints](#ticket-endpoints)
6. [Payment Endpoints](#payment-endpoints)
7. [Chatbot Endpoints](#chatbot-endpoints)
8. [Analytics Endpoints](#analytics-endpoints)
9. [User Endpoints](#user-endpoints)
10. [Exhibit Endpoints](#exhibit-endpoints)

## 🔐 Authentication

The API uses JWT (JSON Web Tokens) for authentication. Include the token in the Authorization header:

```http
Authorization: Bearer <your-jwt-token>
```

### Getting a Token

```bash
# Login to get token
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "password123"
  }'
```

### Response Format

```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "user_id",
      "email": "user@example.com",
      "firstName": "John",
      "lastName": "Doe",
      "role": "VISITOR"
    }
  }
}
```

## 🌐 Base URL

- **Development**: `http://localhost:3000/api`
- **Production**: `https://your-domain.com/api`

## ⚠️ Error Handling

All endpoints return consistent error responses:

```json
{
  "success": false,
  "error": {
    "message": "Error description",
    "code": "ERROR_CODE",
    "details": {}
  }
}
```

### Common HTTP Status Codes

- `200` - Success
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `422` - Validation Error
- `429` - Rate Limited
- `500` - Internal Server Error

## 🔑 Authentication Endpoints

### Register User

```http
POST /auth/register
```

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123",
  "firstName": "John",
  "lastName": "Doe",
  "phone": "+1234567890"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "user_id",
      "email": "user@example.com",
      "firstName": "John",
      "lastName": "Doe",
      "role": "VISITOR"
    },
    "token": "jwt_token_here"
  }
}
```

### Login User

```http
POST /auth/login
```

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "user_id",
      "email": "user@example.com",
      "firstName": "John",
      "lastName": "Doe",
      "role": "VISITOR"
    },
    "token": "jwt_token_here"
  }
}
```

### Refresh Token

```http
POST /auth/refresh
Authorization: Bearer <refresh_token>
```

### Logout

```http
POST /auth/logout
Authorization: Bearer <token>
```

### Get Current User

```http
GET /auth/me
Authorization: Bearer <token>
```

## 🎫 Ticket Endpoints

### Get All Tickets

```http
GET /tickets
Authorization: Bearer <token>
```

**Query Parameters:**
- `page` (number): Page number (default: 1)
- `limit` (number): Items per page (default: 10)
- `status` (string): Filter by status (PENDING, CONFIRMED, CANCELLED, USED, EXPIRED)
- `exhibitId` (string): Filter by exhibit
- `date` (string): Filter by visit date (YYYY-MM-DD)

**Response:**
```json
{
  "success": true,
  "data": {
    "tickets": [
      {
        "id": "ticket_id",
        "exhibitId": "exhibit_id",
        "exhibit": {
          "name": "Ancient Egypt",
          "price": 25.00
        },
        "quantity": 2,
        "totalPrice": 50.00,
        "status": "CONFIRMED",
        "visitDate": "2024-01-15T10:00:00Z",
        "timeSlot": "10:00",
        "ticketCode": "TKT-2024-001",
        "qrCode": "data:image/png;base64,...",
        "createdAt": "2024-01-10T09:00:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 25,
      "pages": 3
    }
  }
}
```

### Get Ticket by ID

```http
GET /tickets/:id
Authorization: Bearer <token>
```

### Create Ticket

```http
POST /tickets
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "exhibitId": "exhibit_id",
  "quantity": 2,
  "visitDate": "2024-01-15",
  "timeSlot": "10:00",
  "promotionCode": "SUMMER20"
}
```

### Update Ticket

```http
PUT /tickets/:id
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "visitDate": "2024-01-16",
  "timeSlot": "14:00"
}
```

### Cancel Ticket

```http
DELETE /tickets/:id
Authorization: Bearer <token>
```

### Download Ticket PDF

```http
GET /tickets/:id/download
Authorization: Bearer <token>
```

## 💳 Payment Endpoints

### Create Payment Intent

```http
POST /payments/create-intent
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "ticketId": "ticket_id",
  "paymentMethod": "card",
  "currency": "USD"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "clientSecret": "pi_xxx_secret_xxx",
    "paymentIntentId": "pi_xxx",
    "amount": 5000,
    "currency": "USD"
  }
}
```

### Confirm Payment

```http
POST /payments/confirm
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "paymentIntentId": "pi_xxx",
  "ticketId": "ticket_id"
}
```

### Get Payment Status

```http
GET /payments/:id
Authorization: Bearer <token>
```

### Refund Payment

```http
POST /payments/:id/refund
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "amount": 2500,
  "reason": "Customer request"
}
```

## 🤖 Chatbot Endpoints

### Send Message

```http
POST /chatbot/chat
```

**Request Body:**
```json
{
  "message": "I want to book tickets for Ancient Egypt exhibit",
  "sessionId": "session_123",
  "language": "en"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "message": "I can help you book tickets for the Ancient Egypt exhibit. How many tickets would you like?",
    "intent": "book_ticket",
    "confidence": 0.95,
    "suggestions": [
      "1 ticket",
      "2 tickets",
      "3 tickets"
    ],
    "actions": [
      {
        "type": "show_exhibits",
        "data": {}
      }
    ]
  }
}
```

### Get Chatbot Status

```http
GET /chatbot/status
```

### Get Supported Languages

```http
GET /chatbot/languages
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "code": "en",
      "name": "English",
      "flag": "🇺🇸"
    },
    {
      "code": "es",
      "name": "Español",
      "flag": "🇪🇸"
    }
  ]
}
```

## 📊 Analytics Endpoints

### Get Booking Analytics

```http
GET /analytics/bookings
Authorization: Bearer <token>
```

**Query Parameters:**
- `startDate` (string): Start date (YYYY-MM-DD)
- `endDate` (string): End date (YYYY-MM-DD)
- `groupBy` (string): Group by (day, week, month)

**Response:**
```json
{
  "success": true,
  "data": {
    "totalBookings": 150,
    "totalRevenue": 7500.00,
    "averageTicketPrice": 50.00,
    "bookingsByDate": [
      {
        "date": "2024-01-01",
        "bookings": 10,
        "revenue": 500.00
      }
    ],
    "popularExhibits": [
      {
        "exhibitId": "exhibit_1",
        "name": "Ancient Egypt",
        "bookings": 45,
        "revenue": 2250.00
      }
    ]
  }
}
```

### Get Revenue Analytics

```http
GET /analytics/revenue
Authorization: Bearer <token>
```

### Get Visitor Analytics

```http
GET /analytics/visitors
Authorization: Bearer <token>
```

### Get Chatbot Analytics

```http
GET /analytics/chatbot
Authorization: Bearer <token>
```

## 👤 User Endpoints

### Get User Profile

```http
GET /users/profile
Authorization: Bearer <token>
```

### Update User Profile

```http
PUT /users/profile
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "firstName": "John",
  "lastName": "Doe",
  "phone": "+1234567890"
}
```

### Change Password

```http
PUT /users/password
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "currentPassword": "oldpassword",
  "newPassword": "newpassword"
}
```

### Get User Bookings

```http
GET /users/bookings
Authorization: Bearer <token>
```

## 🏛️ Exhibit Endpoints

### Get All Exhibits

```http
GET /exhibits
```

**Query Parameters:**
- `category` (string): Filter by category
- `active` (boolean): Filter by active status
- `search` (string): Search by name or description

**Response:**
```json
{
  "success": true,
  "data": {
    "exhibits": [
      {
        "id": "exhibit_id",
        "name": "Ancient Egypt",
        "description": "Explore the mysteries of ancient Egypt...",
        "imageUrl": "https://example.com/image.jpg",
        "price": 25.00,
        "capacity": 100,
        "duration": 120,
        "category": "History",
        "tags": ["ancient", "egypt", "history"],
        "isActive": true
      }
    ]
  }
}
```

### Get Exhibit by ID

```http
GET /exhibits/:id
```

### Get Exhibit Availability

```http
GET /exhibits/:id/availability
```

**Query Parameters:**
- `date` (string): Check availability for date (YYYY-MM-DD)

**Response:**
```json
{
  "success": true,
  "data": {
    "date": "2024-01-15",
    "availableSlots": [
      {
        "time": "09:00",
        "availableTickets": 50
      },
      {
        "time": "10:00",
        "availableTickets": 45
      }
    ],
    "totalCapacity": 100,
    "bookedTickets": 55
  }
}
```

## 🔧 WebSocket Events

### Chatbot WebSocket

Connect to: `ws://localhost:3001`

**Events:**

#### Send Message
```javascript
socket.emit('chat_message', {
  message: 'Hello',
  sessionId: 'session_123',
  language: 'en'
});
```

#### Receive Response
```javascript
socket.on('chat_response', (data) => {
  console.log('Bot response:', data);
});
```

## 📝 Rate Limiting

The API implements rate limiting to prevent abuse:

- **General API**: 100 requests per 15 minutes
- **Authentication**: 5 requests per 15 minutes
- **Payment**: 10 requests per minute
- **Chatbot**: 30 requests per minute

Rate limit headers are included in responses:
```http
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1640995200
```

## 🔒 Security

### CORS Configuration
```javascript
// Allowed origins
CORS_ORIGIN: "https://your-domain.com"

// Allowed methods
GET, POST, PUT, DELETE, OPTIONS

// Allowed headers
Content-Type, Authorization, X-Requested-With
```

### Input Validation
All endpoints validate input using Joi schemas:

```javascript
// Example validation schema
const ticketSchema = Joi.object({
  exhibitId: Joi.string().required(),
  quantity: Joi.number().min(1).max(10).required(),
  visitDate: Joi.date().min('now').required(),
  timeSlot: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).required()
});
```

### SQL Injection Prevention
- Parameterized queries with Prisma ORM
- Input sanitization
- Prepared statements

### XSS Protection
- Content Security Policy headers
- Input encoding
- Output sanitization

## 📞 Support

### API Support
- 📧 Email: api-support@museum-ticketing.com
- 📖 Documentation: https://docs.museum-ticketing.com/api
- 🐛 Issues: https://github.com/museum-ticketing/api-issues

### Emergency Contacts
- 🚨 API Admin: api-admin@museum-ticketing.com
- 🔧 DevOps: devops@museum-ticketing.com

---

**API Version**: 1.0.0  
**Last Updated**: December 2024  
**Maintainer**: Museum Ticketing API Team 