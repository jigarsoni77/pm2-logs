# Environment Variables Configuration

PM2 Logs Monitor supports configuration through environment variables. You can set these variables in a `.env` file in the project root or pass them directly when running the application.

## Available Environment Variables

### Server Configuration

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | The port the server will listen on | `4000` |

### PM2 Logs Configuration

| Variable | Description | Default |
|----------|-------------|---------|
| `PM2_LOGS_PATH` | Path to PM2 log files | Auto-detected |
| `PM2_HOME` | Path to PM2 home directory | Auto-detected |

### UI Configuration

| Variable | Description | Default |
|----------|-------------|---------|
| `DEFAULT_THEME` | Default theme for new users | `light` |

## Example .env File

```
# Server Configuration
PORT=4000

# PM2 Logs Configuration
PM2_LOGS_PATH=/root/.pm2/logs

# UI Configuration
DEFAULT_THEME=light  # light or dark
```

## Using Environment Variables with Docker

You can pass environment variables to the Docker container in several ways:

### Using docker-compose.yml

```yaml
services:
  pm2-logs:
    environment:
      - PORT=4000
      - PM2_LOGS_PATH=/path/to/logs
      - DEFAULT_THEME=dark
```

### Using .env file with Docker Compose

Create a `.env` file in the same directory as your `docker-compose.yml`, then run:

```bash
docker-compose up -d
```

### Using command line with Docker

```bash
docker run -p 4000:4000 \
  -e PORT=4000 \
  -e PM2_LOGS_PATH=/path/to/logs \
  -e DEFAULT_THEME=dark \
  -v ~/.pm2:/root/.pm2 \
  --name pm2-logs pm2-logs
``` 