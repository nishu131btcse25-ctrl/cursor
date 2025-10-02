#!/bin/bash

# SignEdge Platform Setup Script
set -e

echo "🚀 Setting up SignEdge Platform..."

# Check if required tools are installed
check_command() {
    if ! command -v $1 &> /dev/null; then
        echo "❌ $1 is not installed. Please install it first."
        exit 1
    fi
}

echo "📋 Checking prerequisites..."
check_command "node"
check_command "pnpm"
check_command "docker"
check_command "docker-compose"

# Check Node.js version
NODE_VERSION=$(node -v | cut -d'v' -f2)
REQUIRED_NODE_VERSION="18.0.0"

if [ "$(printf '%s\n' "$REQUIRED_NODE_VERSION" "$NODE_VERSION" | sort -V | head -n1)" != "$REQUIRED_NODE_VERSION" ]; then
    echo "❌ Node.js version $NODE_VERSION is not supported. Please install Node.js 18 or higher."
    exit 1
fi

echo "✅ Prerequisites check passed"

# Install dependencies
echo "📦 Installing dependencies..."
pnpm install

# Set up environment files
echo "⚙️ Setting up environment files..."
if [ ! -f "apps/backend/.env" ]; then
    cp apps/backend/.env.example apps/backend/.env
    echo "📝 Created apps/backend/.env from example"
fi

# Start infrastructure services
echo "🐳 Starting infrastructure services..."
docker-compose up -d postgres redis

# Wait for services to be ready
echo "⏳ Waiting for services to be ready..."
sleep 10

# Run database migrations
echo "🗄️ Running database migrations..."
cd apps/backend
pnpm db:migrate
cd ../..

echo "✅ Setup completed successfully!"
echo ""
echo "🎉 You can now start the development servers:"
echo "   Backend API:      cd apps/backend && pnpm dev"
echo "   CMS Frontend:     cd apps/cms && pnpm dev"
echo "   Asset Processor:  cd apps/asset-processor && pnpm dev"
echo ""
echo "🌐 Access URLs:"
echo "   CMS:              http://localhost:3000"
echo "   API:              http://localhost:3001"
echo "   API Docs:         http://localhost:3001/api/docs"
echo ""
echo "📚 For more information, see the README.md file"