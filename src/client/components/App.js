import React, { useState, useEffect, useContext } from 'react';
import Sidebar from './Sidebar';
import LogViewer from './LogViewer';
import io from 'socket.io-client';
import { ThemeContext } from './ThemeContext';

// Create socket connection with reconnection options
const socket = io(window.location.origin, {
  reconnectionAttempts: 5,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 5000,
  timeout: 20000
});

const App = () => {
  const { theme } = useContext(ThemeContext);
  const [processes, setProcesses] = useState([]);
  const [selectedProcess, setSelectedProcess] = useState(null);
  const [logs, setLogs] = useState([]);
  const [isAutoScroll, setIsAutoScroll] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('');
  const [showErrors, setShowErrors] = useState(true);
  const [showOutput, setShowOutput] = useState(true);
  const [connectionStatus, setConnectionStatus] = useState('connecting');
  const [pm2Status, setPm2Status] = useState({ pm2Available: false, logsPath: '' });

  // Fetch PM2 status
  const fetchPM2Status = async () => {
    try {
      const response = await fetch('/api/status');
      if (!response.ok) {
        throw new Error(`Failed to fetch PM2 status: ${response.statusText}`);
      }
      const data = await response.json();
      setPm2Status(data);
      // Don't set error for PM2 unavailability - it's a normal mode of operation
    } catch (err) {
      console.error('Error fetching PM2 status:', err);
    }
  };

  // Fetch PM2 processes
  const fetchProcesses = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch('/api/processes');
      if (!response.ok) {
        throw new Error(`Failed to fetch processes: ${response.statusText}`);
      }
      const data = await response.json();
      setProcesses(data);
      setLoading(false);
    } catch (err) {
      console.error('Error fetching processes:', err);
      setError(err.message);
      setLoading(false);
    }
  };

  // Initialize by fetching processes
  useEffect(() => {
    fetchPM2Status();
    fetchProcesses();

    // Set up socket event listeners
    socket.on('connect', () => {
      console.log('Connected to server');
      setConnectionStatus('connected');
      // Refresh process list when connection is established
      fetchProcesses();
      fetchPM2Status();
    });

    socket.on('disconnect', () => {
      console.log('Disconnected from server');
      setConnectionStatus('disconnected');
      setError('Connection to server lost. Trying to reconnect...');
    });

    socket.on('connect_error', (err) => {
      console.error('Connection error:', err);
      setConnectionStatus('error');
      setError(`Connection error: ${err.message}`);
    });

    socket.on('error', (error) => {
      console.error('Socket error:', error);
      setError(error.message);
    });

    socket.on('log', (logEntry) => {
      setLogs((prevLogs) => [...prevLogs, logEntry]);
    });

    // Listen for historical logs from the LogViewer component
    const handleHistoricalLog = (event) => {
      const logEntry = event.detail;
      setLogs((prevLogs) => [...prevLogs, logEntry]);
    };

    window.addEventListener('historical-log', handleHistoricalLog);

    // Set up periodic refresh of process list
    const refreshInterval = setInterval(() => {
      if (connectionStatus === 'connected') {
        fetchProcesses();
        fetchPM2Status();
      }
    }, 30000); // Refresh every 30 seconds

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.off('connect_error');
      socket.off('error');
      socket.off('log');
      window.removeEventListener('historical-log', handleHistoricalLog);
      clearInterval(refreshInterval);
    };
  }, [connectionStatus]);

  // Handle process selection
  const handleSelectProcess = (process) => {
    if (selectedProcess && selectedProcess.pm_id === process.pm_id) {
      return;
    }

    setSelectedProcess(process);
    setLogs([]);
    
    // Unsubscribe from current process logs
    socket.emit('unsubscribe');
    
    // Subscribe to new process logs
    socket.emit('subscribe', process.name || process.pm_id);
  };

  // Handle log clearing
  const handleClearLogs = () => {
    setLogs([]);
  };

  // Filter logs based on filter text and type
  const filteredLogs = logs.filter(log => {
    const matchesFilter = filter ? log.data.toLowerCase().includes(filter.toLowerCase()) : true;
    const matchesType = 
      (log.type === 'out' && showOutput) || 
      (log.type === 'error' && showErrors);
    
    return matchesFilter && matchesType;
  });

  return (
    <div className="container" data-theme={theme}>
      <Sidebar 
        processes={processes} 
        selectedProcess={selectedProcess}
        onSelectProcess={handleSelectProcess}
        onRefresh={fetchProcesses}
        loading={loading}
        error={error}
        connectionStatus={connectionStatus}
        pm2Status={pm2Status}
      />
      <LogViewer 
        process={selectedProcess}
        logs={filteredLogs}
        isAutoScroll={isAutoScroll}
        onToggleAutoScroll={() => setIsAutoScroll(!isAutoScroll)}
        onClearLogs={handleClearLogs}
        filter={filter}
        onFilterChange={setFilter}
        showErrors={showErrors}
        onToggleErrors={() => setShowErrors(!showErrors)}
        showOutput={showOutput}
        onToggleOutput={() => setShowOutput(!showOutput)}
        connectionStatus={connectionStatus}
        pm2Status={pm2Status}
      />
    </div>
  );
};

export default App; 