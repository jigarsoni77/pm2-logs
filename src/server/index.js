const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const path = require('path');
const pm2 = require('pm2');
const Convert = require('ansi-to-html');
const winston = require('winston');
const fs = require('fs');
const { exec } = require('child_process');
const readline = require('readline');
const { spawn } = require('child_process');
const config = require('./config');

// Initialize logger
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console()
  ]
});

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

const PORT = config.PORT;
const PM2_LOGS_PATH = config.PM2_LOGS_PATH;
const convert = new Convert();
let isPM2Available = false;

logger.info(`Using PM2 logs path: ${PM2_LOGS_PATH}`);

// Safe PM2 connect that catches errors
function safePM2Connect() {
  return new Promise((resolve) => {
    try {
      // Set a timeout to prevent hanging
      const timeout = setTimeout(() => {
        logger.warn('PM2 connection timed out');
        resolve(false);
      }, 2000);
      
      pm2.connect(false, (err) => {
        clearTimeout(timeout);
        if (err) {
          logger.warn('PM2 connection error:', err.message);
          resolve(false);
        } else {
          resolve(true);
        }
      });
    } catch (err) {
      logger.error('Unexpected error connecting to PM2:', err);
      resolve(false);
    }
  });
}

// Check if PM2 is available
async function checkPM2Availability() {
  try {
    const connected = await safePM2Connect();
    
    if (!connected) {
      isPM2Available = false;
      return false;
    }
    
    try {
      const listPromise = new Promise((resolve) => {
        pm2.list((err, list) => {
          if (err) {
            logger.warn('PM2 list failed:', err.message);
            resolve(false);
          } else {
            resolve(true);
          }
        });
      });
      
      const listResult = await Promise.race([
        listPromise,
        new Promise(resolve => setTimeout(() => resolve(false), 2000))
      ]);
      
      if (listResult) {
        logger.info('PM2 daemon is accessible');
        isPM2Available = true;
      } else {
        logger.warn('PM2 list timed out or failed');
        isPM2Available = false;
      }
    } catch (err) {
      logger.error('Error checking PM2 list:', err);
      isPM2Available = false;
    } finally {
      try {
        pm2.disconnect();
      } catch (err) {
        logger.warn('Error disconnecting from PM2:', err.message);
      }
    }
    
    return isPM2Available;
  } catch (err) {
    logger.error('Unexpected error checking PM2 availability:', err);
    isPM2Available = false;
    return false;
  }
}

// Get PM2 processes from log files if PM2 is not available
async function getProcessesFromLogs() {
  try {
    const files = await fs.promises.readdir(PM2_LOGS_PATH);
    const processes = [];
    const processMap = new Map();
    
    // Extract process names from log files (name-out.log and name-error.log)
    for (const file of files) {
      if (file.endsWith('-out.log') || file.endsWith('-error.log')) {
        const processName = file.replace(/-out\.log$/, '').replace(/-error\.log$/, '');
        
        if (!processMap.has(processName)) {
          try {
            const stats = await fs.promises.stat(path.join(PM2_LOGS_PATH, file));
            processMap.set(processName, {
              name: processName,
              pm_id: processName, // Use name as ID when PM2 is not available
              pm2_env: {
                status: 'online', // Assume online if log file exists
                pm_uptime: stats.birthtimeMs
              },
              monit: {
                memory: 0,
                cpu: 0
              }
            });
          } catch (err) {
            logger.warn(`Error getting stats for ${file}:`, err.message);
          }
        }
      }
    }
    
    processMap.forEach(process => {
      processes.push(process);
    });
    
    return processes;
  } catch (err) {
    logger.error('Error reading processes from logs:', err);
    return [];
  }
}

// Middleware
app.use(cors());
app.use(express.json());

// Serve static files from the dist directory
app.use(express.static(path.join(__dirname, '../../dist')));

// API Routes
app.get('/api/processes', async (req, res) => {
  if (isPM2Available) {
    try {
      const connected = await safePM2Connect();
      
      if (!connected) {
        const processes = await getProcessesFromLogs();
        return res.json(processes);
      }
      
      const listPromise = new Promise((resolve) => {
        pm2.list((err, list) => {
          try {
            pm2.disconnect();
          } catch (e) {
            logger.warn('Error disconnecting from PM2:', e.message);
          }
          
          if (err) {
            logger.error('Error getting PM2 process list:', err);
            resolve([]);
          } else {
            resolve(list);
          }
        });
      });
      
      const list = await Promise.race([
        listPromise,
        new Promise(resolve => setTimeout(() => resolve([]), 3000))
      ]);
      
      if (list.length > 0) {
        return res.json(list);
      } else {
        const processes = await getProcessesFromLogs();
        return res.json(processes);
      }
    } catch (err) {
      logger.error('Error in /api/processes:', err);
      const processes = await getProcessesFromLogs();
      return res.json(processes);
    }
  } else {
    // If PM2 is not available, get processes from log files
    const processes = await getProcessesFromLogs();
    res.json(processes);
  }
});

// Get PM2 status
app.get('/api/status', (req, res) => {
  res.json({ 
    pm2Available: isPM2Available,
    logsPath: PM2_LOGS_PATH,
    defaultTheme: config.DEFAULT_THEME
  });
});

// Get PM2 logs directory path
app.get('/api/logs-path', (req, res) => {
  res.json({ path: PM2_LOGS_PATH });
});

// Get historical logs with configurable line limit
app.get('/api/logs/:processName', async (req, res) => {
  const { processName } = req.params;
  const { lines = 100, type = 'both' } = req.query;
  
  try {
    const logFiles = [];
    
    if (type === 'both' || type === 'out') {
      logFiles.push(path.join(PM2_LOGS_PATH, `${processName}-out.log`));
    }
    
    if (type === 'both' || type === 'error') {
      logFiles.push(path.join(PM2_LOGS_PATH, `${processName}-error.log`));
    }
    
    const results = await Promise.all(logFiles.map(async (file) => {
      try {
        if (!fs.existsSync(file)) {
          return { file, error: 'Log file does not exist', lines: [] };
        }
        
        const logLines = await readLastLines(file, parseInt(lines));
        return { 
          file, 
          lines: logLines.map(line => ({
            data: convert.toHtml(line),
            timestamp: new Date(),
            type: file.includes('-error.log') ? 'error' : 'out'
          }))
        };
      } catch (err) {
        logger.error(`Error reading log file ${file}:`, err);
        return { file, error: err.message, lines: [] };
      }
    }));
    
    // Combine and sort logs by timestamp (most recent first)
    const combinedLogs = results
      .flatMap(result => result.lines || [])
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    
    res.json({
      processName,
      logs: combinedLogs,
      fileInfo: results.map(r => ({ file: r.file, error: r.error || null }))
    });
  } catch (err) {
    logger.error('Error fetching logs:', err);
    res.status(500).json({ error: err.message });
  }
});

// Helper function to read last N lines from a file
function readLastLines(filePath, maxLines) {
  return new Promise((resolve, reject) => {
    exec(`tail -n ${maxLines} "${filePath}"`, (error, stdout) => {
      if (error) {
        reject(error);
        return;
      }
      resolve(stdout.split('\n').filter(line => line.trim() !== ''));
    });
  });
}

// Set up file watchers for real-time logs
const fileWatchers = new Map();

function watchLogFile(processName, type) {
  const logFile = path.join(PM2_LOGS_PATH, `${processName}-${type}.log`);
  const watcherId = `${processName}-${type}`;
  
  if (fileWatchers.has(watcherId)) {
    return;
  }
  
  try {
    if (!fs.existsSync(logFile)) {
      logger.warn(`Log file does not exist: ${logFile}`);
      return;
    }
    
    logger.info(`Setting up file watcher for ${logFile}`);
    
    // Use tail command to watch the file
    const tail = spawn('tail', ['-f', logFile]);
    
    tail.stdout.on('data', (data) => {
      const lines = data.toString().split('\n').filter(line => line.trim() !== '');
      lines.forEach(line => {
        io.to(processName).emit('log', {
          timestamp: new Date(),
          data: convert.toHtml(line),
          process: processName,
          type: type
        });
      });
    });
    
    tail.stderr.on('data', (data) => {
      logger.error(`Tail error for ${logFile}: ${data.toString()}`);
    });
    
    tail.on('close', (code) => {
      logger.info(`Tail process exited for ${logFile} with code ${code}`);
      fileWatchers.delete(watcherId);
    });
    
    fileWatchers.set(watcherId, tail);
  } catch (err) {
    logger.error(`Error setting up file watcher for ${logFile}:`, err);
  }
}

function stopWatchingLogFile(processName) {
  const outWatcherId = `${processName}-out`;
  const errWatcherId = `${processName}-error`;
  
  if (fileWatchers.has(outWatcherId)) {
    fileWatchers.get(outWatcherId).kill();
    fileWatchers.delete(outWatcherId);
  }
  
  if (fileWatchers.has(errWatcherId)) {
    fileWatchers.get(errWatcherId).kill();
    fileWatchers.delete(errWatcherId);
  }
}

// Socket.io connection
io.on('connection', (socket) => {
  logger.info('Client connected');
  let currentProcess = null;

  socket.on('subscribe', (processId) => {
    logger.info(`Client subscribed to logs for process: ${processId}`);
    
    // Unsubscribe from previous process if exists
    if (currentProcess) {
      socket.leave(currentProcess);
      
      // If no more clients are watching this process, stop the file watchers
      const room = io.sockets.adapter.rooms.get(currentProcess);
      if (!room || room.size === 0) {
        stopWatchingLogFile(currentProcess);
      }
    }
    
    currentProcess = processId;
    socket.join(processId);
    
    if (isPM2Available) {
      // Try PM2 bus first if available
      safePM2Connect().then(connected => {
        if (!connected) {
          logger.warn('PM2 connection failed, falling back to file watching');
          watchLogFile(processId, 'out');
          watchLogFile(processId, 'error');
          return;
        }
        
        try {
          pm2.describe(processId, (err, processDescription) => {
            if (err || !processDescription || processDescription.length === 0) {
              logger.warn(`PM2 describe failed for ${processId}, falling back to file watching`);
              watchLogFile(processId, 'out');
              watchLogFile(processId, 'error');
              return;
            }
            
            try {
              pm2.launchBus((err, bus) => {
                if (err) {
                  logger.warn('PM2 bus error, falling back to file watching:', err.message);
                  watchLogFile(processId, 'out');
                  watchLogFile(processId, 'error');
                  return;
                }

                // Listen for log events
                bus.on('log:out', (packet) => {
                  if (packet.process.name === processId || packet.process.pm_id.toString() === processId.toString()) {
                    socket.emit('log', {
                      timestamp: new Date(),
                      data: convert.toHtml(packet.data),
                      process: packet.process.name,
                      type: 'out'
                    });
                  }
                });

                // Listen for error events
                bus.on('log:err', (packet) => {
                  if (packet.process.name === processId || packet.process.pm_id.toString() === processId.toString()) {
                    socket.emit('log', {
                      timestamp: new Date(),
                      data: convert.toHtml(packet.data),
                      process: packet.process.name,
                      type: 'error'
                    });
                  }
                });
              });
            } catch (err) {
              logger.error('Error launching PM2 bus:', err);
              watchLogFile(processId, 'out');
              watchLogFile(processId, 'error');
            }
          });
        } catch (err) {
          logger.error('Error describing PM2 process:', err);
          watchLogFile(processId, 'out');
          watchLogFile(processId, 'error');
        }
      }).catch(err => {
        logger.error('Error in PM2 connection promise:', err);
        watchLogFile(processId, 'out');
        watchLogFile(processId, 'error');
      });
    } else {
      // If PM2 is not available, use file watching
      watchLogFile(processId, 'out');
      watchLogFile(processId, 'error');
    }
  });

  socket.on('unsubscribe', () => {
    logger.info('Client unsubscribed from logs');
    if (currentProcess) {
      socket.leave(currentProcess);
      
      // If no more clients are watching this process, stop the file watchers
      const room = io.sockets.adapter.rooms.get(currentProcess);
      if (!room || room.size === 0) {
        stopWatchingLogFile(currentProcess);
      }
      
      currentProcess = null;
    }
  });

  socket.on('disconnect', () => {
    logger.info('Client disconnected');
    if (currentProcess) {
      socket.leave(currentProcess);
      
      // If no more clients are watching this process, stop the file watchers
      const room = io.sockets.adapter.rooms.get(currentProcess);
      if (!room || room.size === 0) {
        stopWatchingLogFile(currentProcess);
      }
    }
  });
});

// Serve the React app for any other routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../../dist/index.html'));
});

// Start the server
async function startServer() {
  // Check PM2 availability first but don't let it crash the app
  try {
    await checkPM2Availability();
  } catch (err) {
    logger.error('Error checking PM2 availability:', err);
    isPM2Available = false;
  }
  
  server.listen(PORT, () => {
    logger.info(`Server running on port ${PORT}`);
  });
  
  // Periodically check PM2 availability
  setInterval(async () => {
    try {
      await checkPM2Availability();
    } catch (err) {
      logger.error('Error in periodic PM2 availability check:', err);
      isPM2Available = false;
    }
  }, 60000); // Check every minute
}

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  logger.error('Uncaught exception:', err);
  // Don't exit the process, just log the error
});

// Handle unhandled rejections
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled rejection at:', promise, 'reason:', reason);
  // Don't exit the process, just log the error
});

startServer(); 