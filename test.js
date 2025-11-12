/**
 * Test script for PM2 Logs Monitor
 * 
 * This script generates regular console.log and occasional console.error
 * messages to test the PM2 Logs Monitor functionality.
 * 
 * Usage:
 *   pm2 start test.js --name test
 */

const LOG_INTERVAL = 2000; // 2 seconds
const ERROR_PROBABILITY = 0.3; // 30% chance of error
let counter = 0;

console.log('===================================');
console.log('PM2 Logs Monitor Test Script Started');
console.log('===================================');

// Generate logs at regular intervals
setInterval(() => {
  counter++;
  
  // Regular log
  console.log(`[INFO] Regular log #${counter}: ${new Date().toISOString()}`);
  
  // Sometimes generate a warning
  if (counter % 5 === 0) {
    console.log(`[WARN] Warning log #${counter}: This is a warning message at ${new Date().toISOString()}`);
  }
  
  // Randomly generate an error
  if (Math.random() < ERROR_PROBABILITY) {
    console.error(`[ERROR] Error log #${counter}: Something went wrong at ${new Date().toISOString()}`);
  }
  
  // Occasionally generate a JSON log
  if (counter % 10 === 0) {
    console.log(JSON.stringify({
      timestamp: new Date().toISOString(),
      level: 'info',
      message: `This is log entry #${counter} in JSON format`,
      metadata: {
        counter,
        randomValue: Math.random()
      }
    }, null, 2));
  }
}, LOG_INTERVAL); 