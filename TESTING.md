# Testing the PM2 Logs Monitor

This guide will help you test the PM2 Logs Monitor application locally.

## Prerequisites

- Node.js 14+ installed
- PM2 installed globally (`npm install -g pm2`)
- Git (optional, for cloning the repository)

## Setup

1. Clone or download the repository
2. Run the installation script:
   ```
   ./install.sh
   ```
   
   Or manually install dependencies:
   ```
   npm install
   ```

## Testing with a Sample PM2 Process

### Step 1: Start the PM2 Logs Monitor

**Development mode** (recommended for testing):

```bash
# Terminal 1: Start the server
npm run dev

# Terminal 2: Start the client
npm run client
```

Access the application at http://localhost:3000

**OR Production mode**:

```bash
npm run build
npm start
```

Access the application at http://localhost:4000

### Step 2: Start a Test Process with PM2

The repository includes a `test.js` script that generates various types of logs:

```bash
# Start the test script with PM2
pm2 start test.js --name test
```

This will start a process named "test" that generates:
- Regular logs every 2 seconds
- Warning logs every 10 seconds
- Error logs randomly (30% probability)
- JSON-formatted logs every 20 seconds

### Step 3: Explore the PM2 Logs Monitor Features

1. **View Real-time Logs**:
   - Select the "test" process from the sidebar
   - Watch as logs stream in real-time

2. **Load Historical Logs**:
   - Click the history icon (clock) in the top-right corner
   - Enter the number of lines to load (10-10000)
   - Click "Load"

3. **Filter Logs**:
   - Use the filter input to search for specific text
   - Toggle the "Output" and "Errors" checkboxes to show/hide different log types

4. **Other Features**:
   - Toggle auto-scroll with the scroll icon
   - Clear logs with the trash icon

## Testing with Your Own PM2 Processes

You can also test the PM2 Logs Monitor with your own PM2 processes:

1. Start any application with PM2:
   ```bash
   pm2 start your-app.js --name your-app
   ```

2. The process will appear in the PM2 Logs Monitor sidebar
3. Select it to view its logs

## Testing Docker Deployment

If you want to test the Docker deployment:

```bash
# Build and start the container
docker-compose up -d

# Access the application
# Open http://localhost:4000 in your browser
```

## Troubleshooting

### No processes appear in the sidebar

- Make sure PM2 is running: `pm2 list`
- Check that you have at least one process running with PM2
- Try refreshing the process list with the refresh button

### Cannot see logs

- Check that the PM2 process is generating logs
- Verify that the application has access to the PM2 logs directory (~/.pm2/logs/)
- Try loading historical logs with the history button

### Docker issues

- Make sure the container has access to your PM2 logs directory
- Check container logs: `docker logs pm2-logs` 