FROM node:18-alpine

# Install required packages
RUN apk add --no-cache bash curl

# Create app directory
WORKDIR /app

# Install PM2 globally
RUN npm install pm2 -g

# Copy package.json and package-lock.json
COPY package*.json ./

# Install app dependencies
RUN npm install

# Copy app source
COPY . .

# Create default .env file if not exists
RUN echo "# Server Configuration\nPORT=4000\n\n# PM2 Logs Configuration\nPM2_LOGS_PATH=/root/.pm2/logs\n\n# UI Configuration\nDEFAULT_THEME=light" > .env.default \
    && if [ ! -f .env ]; then cp .env.default .env; fi

# Build the React app
RUN npm run build

# Create necessary directories for PM2
RUN mkdir -p /root/.pm2/logs /var/log/pm2

# Expose the port the app runs on
EXPOSE 4000

# Start the application
CMD ["npm", "start"]
