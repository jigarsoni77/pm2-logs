# PM2 Logs Monitor

A web-based log monitoring tool for PM2 services, similar to Dozzle for Docker logs.

## Features

- Real-time log streaming from PM2 processes
- Process list with status indicators
- Filter logs by content and type (output/error)
- Load historical logs with configurable line limits (10-10000 lines)
- Auto-scroll option
- Clear logs functionality
- Containerized with Docker
- Automatic detection of PM2 logs directory
- Connection status indicators
- Fallback to direct log file reading when PM2 daemon is not accessible

## Requirements

- Node.js 14+ (for development)
- PM2 installed globally (optional - the tool can work with just log files)
- Docker and Docker Compose (for containerized deployment)

## Development Setup

1. Clone the repository
2. Install dependencies:
   ```
   npm install
   ```
3. Start the development server:
   ```
   npm run dev
   ```
4. In a separate terminal, start the client:
   ```
   npm run client
   ```
5. Access the application at http://localhost:3000

## Testing with a PM2 Process

1. Install PM2 globally if you haven't already:
   ```
   npm install -g pm2
   ```

2. Create a simple test script (test.js):
   ```javascript
   // test.js
   setInterval(() => {
     console.log('Regular log output: ' + new Date().toISOString());
     if (Math.random() > 0.7) {
       console.error('Error log output: ' + new Date().toISOString());
     }
   }, 2000);
   ```

3. Start the test script with PM2:
   ```
   pm2 start test.js --name test
   ```

4. Open the PM2 Logs Monitor and select the "test" process from the sidebar.

5. You should see logs streaming in real-time. You can also:
   - Click the history icon to load historical logs
   - Specify how many lines to load (10-10000)
   - Filter logs by content
   - Toggle between showing errors, output, or both

## Docker Deployment

### Using Docker Compose (Recommended)

1. Build and start the container:
   ```
   docker-compose up -d
   ```
2. Access the application at http://localhost:4000

### Docker Mode Operation

When running in Docker, the application operates in one of two modes:

1. **Connected to PM2 Daemon**: If the PM2 daemon is accessible (rare in Docker), the application will connect to it and use its API for real-time logs.

2. **Log File Reading Mode**: If the PM2 daemon is not accessible (common in Docker), the application will:
   - Scan the mounted log directories to find PM2 log files
   - Display processes based on the log files found
   - Use file watching to stream logs in real-time
   - Allow loading historical logs from the files

The application will automatically detect which mode to use and display the appropriate status indicators.

### Custom PM2 Log Paths

The application automatically detects PM2 log directories in the following locations:
- `~/.pm2/logs` (default for most users)
- `/root/.pm2/logs` (for root user)
- `/var/log/pm2` (alternative location)

If your PM2 logs are in a different location, you can customize the Docker Compose configuration:

1. Edit `docker-compose.yml`:
   ```yaml
   volumes:
     # Add your custom PM2 logs path
     - /path/to/your/pm2/logs:/custom/path/to/pm2/logs
   environment:
     # Set the PM2_HOME environment variable
     - PM2_HOME=/custom/path/to/pm2
   ```

2. Restart the container:
   ```
   docker-compose down
   docker-compose up -d
   ```

### Using Docker directly

1. Build the Docker image:
   ```
   docker build -t pm2-logs .
   ```
2. Run the container with the appropriate volume mounts:
   ```
   docker run -p 4000:4000 \
     -v ~/.pm2:/root/.pm2 \
     -v /var/log/pm2:/var/log/pm2 \
     --name pm2-logs pm2-logs
   ```
3. Access the application at http://localhost:4000

## Troubleshooting

### No processes appear in the sidebar

- Check the connection status indicator in the top-right corner of the sidebar
- Check the PM2 status indicator (shows if PM2 daemon is accessible)
- Make sure PM2 is running: `pm2 list`
- Check that you have at least one process running with PM2
- Verify that the log files exist in one of the supported directories
- Try refreshing the process list with the refresh button

### Cannot see logs

- Check that the PM2 process is generating logs
- Verify that the application has access to the PM2 logs directory
- Check the connection status indicator
- Try loading historical logs with the history button

### Docker issues

- Make sure the container has access to your PM2 logs directory
- Check container logs: `docker logs pm2-logs`
- If using a custom PM2 logs path, make sure it's correctly mounted in the container
- Try running with the `--add-host=host.docker.internal:host-gateway` flag to allow the container to access the host's network

## How It Works

The application can operate in two modes:

1. **PM2 API Mode**: Connects to the PM2 daemon through the PM2 API and streams logs in real-time using Socket.IO.

2. **Log File Mode**: Reads PM2 log files directly and uses file watching to stream logs in real-time.

The tool can:
- Show real-time logs as they are generated
- Load historical logs from the PM2 log files
- Configure how many lines of historical logs to load (10-10000)
- Filter logs by content and type (output/error)
- Show connection status to help with troubleshooting

## Notes

- The Docker container needs access to the host's PM2 directory to read logs.
- For security reasons, it's recommended to use this tool in development or internal environments only.

## License

MIT 