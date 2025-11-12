const path = require('path');
const fs = require('fs');
const os = require('os');

// Load environment variables from .env file if present
try {
  const dotenvPath = path.resolve(process.cwd(), '.env');
  if (fs.existsSync(dotenvPath)) {
    require('dotenv').config({ path: dotenvPath });
  }
} catch (err) {
  console.warn('Error loading .env file:', err.message);
}

// Determine PM2 logs directory
function getPM2LogsPath() {
  // First check if specified in environment variable
  if (process.env.PM2_LOGS_PATH) {
    return process.env.PM2_LOGS_PATH;
  }
  
  // Check if PM2_HOME environment variable is set
  if (process.env.PM2_HOME) {
    return path.join(process.env.PM2_HOME, 'logs');
  }
  
  // Check common locations based on OS
  const homeDir = os.homedir();
  const possiblePaths = [
    path.join(homeDir, '.pm2', 'logs'),     // Default for most users
    path.join('/root', '.pm2', 'logs'),     // For root user
    path.join('/var', 'log', 'pm2'),        // Alternative location
    '/var/log/pm2'                          // Another common location
  ];
  
  for (const testPath of possiblePaths) {
    try {
      if (fs.existsSync(testPath)) {
        return testPath;
      }
    } catch (err) {
      // Continue to next path
    }
  }
  
  // Default to home directory if no valid path found
  return path.join(homeDir, '.pm2', 'logs');
}

module.exports = {
  // Server configuration
  PORT: process.env.PORT || 4000,
  
  // PM2 logs configuration
  PM2_LOGS_PATH: getPM2LogsPath(),
  
  // UI configuration
  DEFAULT_THEME: process.env.DEFAULT_THEME || 'light'
}; 