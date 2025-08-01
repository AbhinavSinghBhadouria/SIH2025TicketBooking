#!/bin/bash

# Museum Ticketing System Setup Script
# This script sets up the complete museum ticketing system with all components

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Function to check system requirements
check_requirements() {
    print_status "Checking system requirements..."
    
    # Check Node.js
    if ! command_exists node; then
        print_error "Node.js is not installed. Please install Node.js 18+ first."
        exit 1
    fi
    
    NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
    if [ "$NODE_VERSION" -lt 18 ]; then
        print_error "Node.js version 18+ is required. Current version: $(node -v)"
        exit 1
    fi
    
    # Check npm
    if ! command_exists npm; then
        print_error "npm is not installed."
        exit 1
    fi
    
    # Check Docker (optional)
    if command_exists docker; then
        print_success "Docker is available"
    else
        print_warning "Docker is not installed. You can still run the system locally."
    fi
    
    # Check Docker Compose (optional)
    if command_exists docker-compose; then
        print_success "Docker Compose is available"
    else
        print_warning "Docker Compose is not installed. You can still run the system locally."
    fi
    
    print_success "System requirements check completed"
}

# Function to create environment file
create_env_file() {
    print_status "Creating environment configuration..."
    
    if [ ! -f .env ]; then
        cp env.example .env
        print_success "Environment file created from template"
    else
        print_warning "Environment file already exists, skipping..."
    fi
}

# Function to install dependencies
install_dependencies() {
    print_status "Installing project dependencies..."
    
    # Install root dependencies
    npm install
    
    # Install backend dependencies
    if [ -d "backend" ]; then
        print_status "Installing backend dependencies..."
        cd backend
        npm install
        cd ..
    fi
    
    # Install frontend dependencies
    if [ -d "frontend" ]; then
        print_status "Installing frontend dependencies..."
        cd frontend
        npm install
        cd ..
    fi
    
    # Install chatbot dependencies
    if [ -d "chatbot" ]; then
        print_status "Installing chatbot dependencies..."
        cd chatbot
        npm install
        cd ..
    fi
    
    print_success "All dependencies installed successfully"
}

# Function to setup database
setup_database() {
    print_status "Setting up database..."
    
    # Check if PostgreSQL is running
    if command_exists psql; then
        print_status "PostgreSQL detected, checking connection..."
        if psql -h localhost -U postgres -c "SELECT 1;" >/dev/null 2>&1; then
            print_success "PostgreSQL is running"
        else
            print_warning "PostgreSQL is not running or not accessible"
        fi
    else
        print_warning "PostgreSQL client not found. Please install PostgreSQL or use Docker."
    fi
    
    # Check if Redis is running
    if command_exists redis-cli; then
        print_status "Redis detected, checking connection..."
        if redis-cli ping >/dev/null 2>&1; then
            print_success "Redis is running"
        else
            print_warning "Redis is not running or not accessible"
        fi
    else
        print_warning "Redis client not found. Please install Redis or use Docker."
    fi
}

# Function to build the application
build_application() {
    print_status "Building the application..."
    
    # Build backend
    if [ -d "backend" ]; then
        print_status "Building backend..."
        cd backend
        npm run build
        cd ..
    fi
    
    # Build frontend
    if [ -d "frontend" ]; then
        print_status "Building frontend..."
        cd frontend
        npm run build
        cd ..
    fi
    
    print_success "Application built successfully"
}

# Function to run database migrations
run_migrations() {
    print_status "Running database migrations..."
    
    if [ -d "backend" ]; then
        cd backend
        
        # Generate Prisma client
        print_status "Generating Prisma client..."
        npx prisma generate
        
        # Run migrations
        print_status "Running database migrations..."
        npx prisma migrate dev --name init
        
        cd ..
        print_success "Database migrations completed"
    else
        print_warning "Backend directory not found, skipping migrations"
    fi
}

# Function to seed database
seed_database() {
    print_status "Seeding database with sample data..."
    
    if [ -d "backend" ]; then
        cd backend
        
        # Check if seed script exists
        if [ -f "src/database/seed.ts" ]; then
            npm run db:seed
            print_success "Database seeded successfully"
        else
            print_warning "Seed script not found, skipping database seeding"
        fi
        
        cd ..
    else
        print_warning "Backend directory not found, skipping database seeding"
    fi
}

# Function to start the application
start_application() {
    print_status "Starting the application..."
    
    # Check if user wants to use Docker
    if command_exists docker && command_exists docker-compose; then
        read -p "Do you want to start the application using Docker? (y/n): " -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            print_status "Starting application with Docker Compose..."
            docker-compose up -d
            print_success "Application started with Docker Compose"
            print_status "Access the application at: http://localhost"
            return
        fi
    fi
    
    # Start application locally
    print_status "Starting application locally..."
    
    # Start backend
    if [ -d "backend" ]; then
        print_status "Starting backend server..."
        cd backend
        npm run dev &
        BACKEND_PID=$!
        cd ..
    fi
    
    # Start frontend
    if [ -d "frontend" ]; then
        print_status "Starting frontend server..."
        cd frontend
        npm start &
        FRONTEND_PID=$!
        cd ..
    fi
    
    # Start chatbot
    if [ -d "chatbot" ]; then
        print_status "Starting chatbot server..."
        cd chatbot
        npm run dev &
        CHATBOT_PID=$!
        cd ..
    fi
    
    print_success "Application started locally"
    print_status "Backend: http://localhost:3000"
    print_status "Frontend: http://localhost:3000"
    print_status "Chatbot: http://localhost:3001"
    
    # Save PIDs for cleanup
    echo $BACKEND_PID > .backend.pid
    echo $FRONTEND_PID > .frontend.pid
    echo $CHATBOT_PID > .chatbot.pid
    
    print_status "Press Ctrl+C to stop the application"
    
    # Wait for user to stop
    trap cleanup EXIT
    wait
}

# Function to cleanup processes
cleanup() {
    print_status "Stopping application..."
    
    if [ -f ".backend.pid" ]; then
        kill $(cat .backend.pid) 2>/dev/null || true
        rm .backend.pid
    fi
    
    if [ -f ".frontend.pid" ]; then
        kill $(cat .frontend.pid) 2>/dev/null || true
        rm .frontend.pid
    fi
    
    if [ -f ".chatbot.pid" ]; then
        kill $(cat .chatbot.pid) 2>/dev/null || true
        rm .chatbot.pid
    fi
    
    print_success "Application stopped"
}

# Function to show help
show_help() {
    echo "Museum Ticketing System Setup Script"
    echo ""
    echo "Usage: $0 [OPTION]"
    echo ""
    echo "Options:"
    echo "  setup     - Complete setup (check requirements, install dependencies, setup database)"
    echo "  install   - Install dependencies only"
    echo "  build     - Build the application"
    echo "  migrate   - Run database migrations"
    echo "  seed      - Seed database with sample data"
    echo "  start     - Start the application"
    echo "  docker    - Start with Docker Compose"
    echo "  stop      - Stop the application"
    echo "  clean     - Clean up temporary files"
    echo "  help      - Show this help message"
    echo ""
    echo "Examples:"
    echo "  $0 setup     # Complete setup"
    echo "  $0 start     # Start the application"
    echo "  $0 docker    # Start with Docker"
}

# Main script logic
case "${1:-setup}" in
    "setup")
        print_status "Starting complete setup..."
        check_requirements
        create_env_file
        install_dependencies
        setup_database
        build_application
        run_migrations
        seed_database
        print_success "Setup completed successfully!"
        print_status "You can now start the application with: $0 start"
        ;;
    "install")
        install_dependencies
        ;;
    "build")
        build_application
        ;;
    "migrate")
        run_migrations
        ;;
    "seed")
        seed_database
        ;;
    "start")
        start_application
        ;;
    "docker")
        if command_exists docker && command_exists docker-compose; then
            print_status "Starting application with Docker Compose..."
            docker-compose up -d
            print_success "Application started with Docker Compose"
            print_status "Access the application at: http://localhost"
        else
            print_error "Docker and Docker Compose are required for this option"
            exit 1
        fi
        ;;
    "stop")
        if command_exists docker && command_exists docker-compose; then
            print_status "Stopping Docker containers..."
            docker-compose down
            print_success "Docker containers stopped"
        else
            cleanup
        fi
        ;;
    "clean")
        print_status "Cleaning up temporary files..."
        rm -f .backend.pid .frontend.pid .chatbot.pid
        print_success "Cleanup completed"
        ;;
    "help")
        show_help
        ;;
    *)
        print_error "Unknown option: $1"
        show_help
        exit 1
        ;;
esac 