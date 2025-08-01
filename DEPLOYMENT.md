# 🚀 Museum Ticketing System - Deployment Guide

This guide provides comprehensive instructions for deploying the Museum Ticketing System in various environments.

## 📋 Table of Contents

1. [Prerequisites](#prerequisites)
2. [Quick Start](#quick-start)
3. [Local Development Setup](#local-development-setup)
4. [Docker Deployment](#docker-deployment)
5. [Production Deployment](#production-deployment)
6. [Environment Configuration](#environment-configuration)
7. [Database Setup](#database-setup)
8. [Monitoring & Analytics](#monitoring--analytics)
9. [Troubleshooting](#troubleshooting)

## 🔧 Prerequisites

### System Requirements
- **Node.js**: 18.0.0 or higher
- **npm**: 8.0.0 or higher
- **PostgreSQL**: 14.0 or higher
- **Redis**: 6.0 or higher
- **Docker**: 20.10 or higher (optional)
- **Docker Compose**: 2.0 or higher (optional)

### Operating Systems
- ✅ macOS 10.15+
- ✅ Ubuntu 20.04+
- ✅ CentOS 8+
- ✅ Windows 10+ (with WSL2 recommended)

## ⚡ Quick Start

### Option 1: Automated Setup (Recommended)
```bash
# Clone the repository
git clone <repository-url>
cd museum-ticketing-system

# Run the automated setup script
./setup.sh setup

# Start the application
./setup.sh start
```

### Option 2: Docker Deployment
```bash
# Clone the repository
git clone <repository-url>
cd museum-ticketing-system

# Start with Docker Compose
docker-compose up -d

# Access the application
open http://localhost
```

## 🛠️ Local Development Setup

### Step 1: Install Dependencies
```bash
# Install root dependencies
npm install

# Install backend dependencies
cd backend && npm install && cd ..

# Install frontend dependencies
cd frontend && npm install && cd ..

# Install chatbot dependencies
cd chatbot && npm install && cd ..
```

### Step 2: Configure Environment
```bash
# Copy environment template
cp env.example .env

# Edit environment variables
nano .env
```

### Step 3: Setup Database
```bash
# Start PostgreSQL and Redis (if not running)
# macOS with Homebrew:
brew services start postgresql
brew services start redis

# Ubuntu:
sudo systemctl start postgresql
sudo systemctl start redis

# Run database migrations
cd backend
npx prisma migrate dev --name init
npx prisma generate
cd ..
```

### Step 4: Start Development Servers
```bash
# Start all services
npm run dev

# Or start individually:
# Backend
cd backend && npm run dev

# Frontend
cd frontend && npm start

# Chatbot
cd chatbot && npm run dev
```

## 🐳 Docker Deployment

### Prerequisites
- Docker 20.10+
- Docker Compose 2.0+

### Quick Docker Setup
```bash
# Build and start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

### Docker Services
- **Frontend**: http://localhost:3002
- **Backend API**: http://localhost:3000
- **Chatbot**: http://localhost:3001
- **PostgreSQL**: localhost:5432
- **Redis**: localhost:6379
- **Analytics**: http://localhost:3003
- **Grafana**: http://localhost:3004

### Docker Commands
```bash
# Build images
docker-compose build

# Start specific service
docker-compose up -d backend

# View service logs
docker-compose logs backend

# Scale services
docker-compose up -d --scale backend=3

# Update and restart
docker-compose pull && docker-compose up -d
```

## 🚀 Production Deployment

### Option 1: Docker Production
```bash
# Set production environment
export NODE_ENV=production

# Build production images
docker-compose -f docker-compose.prod.yml build

# Start production services
docker-compose -f docker-compose.prod.yml up -d
```

### Option 2: Manual Production Setup

#### Backend Deployment
```bash
# Build backend
cd backend
npm run build

# Set environment variables
export NODE_ENV=production
export DATABASE_URL="postgresql://user:pass@host:5432/db"
export REDIS_URL="redis://host:6379"

# Start backend
npm start
```

#### Frontend Deployment
```bash
# Build frontend
cd frontend
npm run build

# Serve with nginx
sudo cp -r build/* /var/www/html/
sudo systemctl restart nginx
```

#### Chatbot Deployment
```bash
# Build chatbot
cd chatbot
npm run build

# Start chatbot
npm start
```

### Production Considerations
- ✅ Use HTTPS with SSL certificates
- ✅ Set up proper firewall rules
- ✅ Configure database backups
- ✅ Set up monitoring and logging
- ✅ Use load balancers for high availability
- ✅ Implement rate limiting
- ✅ Set up automated deployments

## ⚙️ Environment Configuration

### Required Environment Variables
```bash
# Database
DATABASE_URL="postgresql://username:password@localhost:5432/museum_ticketing"
REDIS_URL="redis://localhost:6379"

# JWT Configuration
JWT_SECRET="your-super-secret-jwt-key-here"
JWT_EXPIRES_IN="7d"

# Server Configuration
PORT=3000
NODE_ENV="production"
CORS_ORIGIN="https://your-domain.com"

# Payment Configuration
STRIPE_SECRET_KEY="sk_live_your_stripe_secret_key"
STRIPE_PUBLISHABLE_KEY="pk_live_your_stripe_publishable_key"

# Email Configuration
SMTP_HOST="smtp.gmail.com"
SMTP_PORT=587
SMTP_USER="your-email@gmail.com"
SMTP_PASS="your-app-password"

# Chatbot Configuration
CHATBOT_API_KEY="your-chatbot-api-key"
CHATBOT_WEBHOOK_URL="https://your-domain.com/api/chatbot/webhook"
```

### Environment-Specific Configurations

#### Development
```bash
NODE_ENV=development
LOG_LEVEL=debug
CORS_ORIGIN=http://localhost:3000
```

#### Staging
```bash
NODE_ENV=staging
LOG_LEVEL=info
CORS_ORIGIN=https://staging.your-domain.com
```

#### Production
```bash
NODE_ENV=production
LOG_LEVEL=warn
CORS_ORIGIN=https://your-domain.com
```

## 🗄️ Database Setup

### PostgreSQL Setup
```bash
# Create database
createdb museum_ticketing

# Run migrations
cd backend
npx prisma migrate deploy

# Seed database (optional)
npm run db:seed
```

### Redis Setup
```bash
# Start Redis
redis-server

# Test connection
redis-cli ping
```

### Database Backup
```bash
# Backup PostgreSQL
pg_dump museum_ticketing > backup.sql

# Restore PostgreSQL
psql museum_ticketing < backup.sql

# Backup Redis
redis-cli BGSAVE
```

## 📊 Monitoring & Analytics

### Prometheus Monitoring
```bash
# Access Prometheus
open http://localhost:9090

# View metrics
curl http://localhost:3000/metrics
```

### Grafana Dashboards
```bash
# Access Grafana
open http://localhost:3004

# Default credentials
Username: admin
Password: admin
```

### Application Logs
```bash
# View application logs
tail -f logs/app.log

# View error logs
tail -f logs/error.log

# Docker logs
docker-compose logs -f backend
```

### Health Checks
```bash
# Backend health
curl http://localhost:3000/health

# Chatbot health
curl http://localhost:3001/health

# Frontend health
curl http://localhost:3002/health
```

## 🔧 Troubleshooting

### Common Issues

#### Database Connection Issues
```bash
# Check PostgreSQL status
sudo systemctl status postgresql

# Check Redis status
sudo systemctl status redis

# Test database connection
psql -h localhost -U postgres -d museum_ticketing
```

#### Port Conflicts
```bash
# Check port usage
lsof -i :3000
lsof -i :3001
lsof -i :3002

# Kill process using port
kill -9 <PID>
```

#### Docker Issues
```bash
# Clean Docker
docker system prune -a

# Rebuild containers
docker-compose down
docker-compose build --no-cache
docker-compose up -d
```

#### Memory Issues
```bash
# Check memory usage
free -h

# Increase Node.js memory
export NODE_OPTIONS="--max-old-space-size=4096"
```

### Performance Optimization

#### Backend Optimization
```bash
# Enable compression
npm install compression

# Use PM2 for process management
npm install -g pm2
pm2 start dist/index.js --name museum-backend
```

#### Frontend Optimization
```bash
# Build with optimization
npm run build

# Serve with CDN
# Configure nginx caching
```

#### Database Optimization
```bash
# PostgreSQL optimization
# Edit postgresql.conf
shared_buffers = 256MB
effective_cache_size = 1GB
work_mem = 4MB

# Redis optimization
# Edit redis.conf
maxmemory 256mb
maxmemory-policy allkeys-lru
```

## 📞 Support

### Getting Help
- 📧 Email: support@museum-ticketing.com
- 📖 Documentation: https://docs.museum-ticketing.com
- 🐛 Issues: https://github.com/museum-ticketing/issues
- 💬 Discord: https://discord.gg/museum-ticketing

### Emergency Contacts
- 🚨 System Admin: admin@museum-ticketing.com
- 🔧 DevOps: devops@museum-ticketing.com
- 💳 Payment Issues: payments@museum-ticketing.com

---

**Last Updated**: December 2024  
**Version**: 1.0.0  
**Maintainer**: Museum Ticketing Team 