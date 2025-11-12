#!/bin/bash

echo "====================================="
echo "PM2 Logs Monitor - Installation Script"
echo "====================================="
echo

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "Node.js is not installed. Please install Node.js before continuing."
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node -v | cut -d 'v' -f 2)
NODE_MAJOR=$(echo $NODE_VERSION | cut -d '.' -f 1)
if [ $NODE_MAJOR -lt 14 ]; then
    echo "Node.js version $NODE_VERSION detected. Version 14 or higher is required."
    echo "Please upgrade Node.js before continuing."
    exit 1
fi

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "npm is not installed. Please install npm before continuing."
    exit 1
fi

# Check if PM2 is installed
if ! command -v pm2 &> /dev/null; then
    echo "PM2 is not installed. Installing PM2 globally..."
    npm install -g pm2
    
    if [ $? -ne 0 ]; then
        echo "Failed to install PM2. Please try installing it manually: npm install -g pm2"
        exit 1
    fi
    
    echo "PM2 installed successfully."
else
    echo "PM2 is already installed."
fi

# Install dependencies
echo "Installing application dependencies..."
npm install

if [ $? -ne 0 ]; then
    echo "Failed to install dependencies. Please check the error messages above."
    exit 1
fi

# Build the client
echo "Building the client application..."
npm run build

if [ $? -ne 0 ]; then
    echo "Failed to build the client application. Please check the error messages above."
    exit 1
fi

echo
echo "====================================="
echo "Installation completed successfully!"
echo "====================================="
echo
echo "You can now run the application using one of the following methods:"
echo
echo "1. Development mode:"
echo "   - In one terminal: npm run dev"
echo "   - In another terminal: npm run client"
echo "   - Access at http://localhost:3000"
echo
echo "2. Production mode:"
echo "   - npm start"
echo "   - Access at http://localhost:4000"
echo
echo "3. Docker mode:"
echo "   - docker-compose up -d"
echo "   - Access at http://localhost:4000"
echo
echo "To test the application with a sample PM2 process:"
echo "   - pm2 start test.js --name test"
echo
echo "Thank you for installing PM2 Logs Monitor!" 