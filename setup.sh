#!/bin/bash

# Check if npm is installed
if ! command -v npm &> /dev/null; then
  echo "npm is not installed. Please install Node.js and npm first."
  exit 1
fi

# Check if PM2 is installed
if ! command -v pm2 &> /dev/null; then
  echo "PM2 is not installed. Installing PM2 globally..."
  npm install -g pm2
fi

# Install dependencies
echo "Installing dependencies..."
npm install

# Build the client
echo "Building client..."
npm run build

# Start the application
echo "Starting PM2 Logs Monitor..."
npm start

echo "PM2 Logs Monitor is running at http://localhost:4000" 