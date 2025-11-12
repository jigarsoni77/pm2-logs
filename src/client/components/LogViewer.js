import React, { useRef, useEffect, useState } from 'react';

const LogViewer = ({ 
  process, 
  logs, 
  isAutoScroll, 
  onToggleAutoScroll, 
  onClearLogs,
  filter,
  onFilterChange,
  showErrors,
  onToggleErrors,
  showOutput,
  onToggleOutput,
  connectionStatus,
  pm2Status
}) => {
  const logContainerRef = useRef(null);
  const [lineLimit, setLineLimit] = useState(100);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [showLineSelector, setShowLineSelector] = useState(false);
  const [historyError, setHistoryError] = useState(null);

  // Auto-scroll to bottom when new logs come in
  useEffect(() => {
    if (isAutoScroll && logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [logs, isAutoScroll]);

  // Format timestamp
  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString();
  };

  // Load historical logs
  const loadHistoricalLogs = async () => {
    if (!process) return;
    
    try {
      setIsLoadingHistory(true);
      setHistoryError(null);
      const type = showErrors && showOutput ? 'both' : (showErrors ? 'error' : 'out');
      const response = await fetch(`/api/logs/${process.name}?lines=${lineLimit}&type=${type}`);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch logs: ${response.statusText}`);
      }
      
      const data = await response.json();
      onClearLogs(); // Clear current logs
      
      // Add historical logs to the state
      data.logs.forEach(log => {
        // We're using the App component's log handler, so we need to call it for each log
        window.dispatchEvent(new CustomEvent('historical-log', { detail: log }));
      });

      // Check if we have any file errors
      const fileErrors = data.fileInfo.filter(info => info.error);
      if (fileErrors.length > 0) {
        setHistoryError(`Some log files could not be read: ${fileErrors.map(f => f.error).join(', ')}`);
      }
    } catch (error) {
      console.error('Error loading historical logs:', error);
      setHistoryError(`Failed to load logs: ${error.message}`);
    } finally {
      setIsLoadingHistory(false);
      setShowLineSelector(false);
    }
  };

  // If no process is selected, show empty state
  if (!process) {
    return (
      <div className="main-content">
        <div className="empty-state">
          <i className="fas fa-terminal"></i>
          <h2>Select a process to view logs</h2>
          <p>Choose a PM2 process from the sidebar to start monitoring logs</p>
          {connectionStatus !== 'connected' && (
            <div className="connection-warning">
              <i className="fas fa-exclamation-triangle"></i>
              <p>Connection status: {connectionStatus}</p>
              <p>Check that the server is running and accessible</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="main-content">
      <div className="log-header">
        <div className="log-title">
          <strong>{process.name}</strong> (ID: {process.pm_id})
          {connectionStatus !== 'connected' && (
            <span className="connection-badge" title={`Connection status: ${connectionStatus}`}>
              <i className="fas fa-exclamation-circle"></i>
            </span>
          )}
        </div>
        <div className="log-actions">
          {showLineSelector ? (
            <div className="line-selector">
              <input 
                type="number" 
                min="10" 
                max="10000" 
                value={lineLimit} 
                onChange={(e) => setLineLimit(Math.max(10, parseInt(e.target.value) || 100))}
                style={{ width: '80px', marginRight: '5px' }}
              />
              <button 
                onClick={loadHistoricalLogs} 
                disabled={isLoadingHistory || connectionStatus !== 'connected'}
                title="Load historical logs"
                style={{ marginRight: '5px' }}
              >
                {isLoadingHistory ? 'Loading...' : 'Load'}
              </button>
              <button 
                onClick={() => setShowLineSelector(false)}
                title="Cancel"
              >
                <i className="fas fa-times"></i>
              </button>
            </div>
          ) : (
            <>
              <button 
                onClick={() => setShowLineSelector(true)} 
                title="Load historical logs"
                disabled={connectionStatus !== 'connected'}
              >
                <i className="fas fa-history"></i>
              </button>
              <button 
                onClick={onToggleAutoScroll} 
                title={isAutoScroll ? 'Disable auto-scroll' : 'Enable auto-scroll'}
              >
                <i className={`fas fa-scroll ${isAutoScroll ? 'fa-bounce' : ''}`}></i>
              </button>
              <button onClick={onClearLogs} title="Clear logs">
                <i className="fas fa-trash"></i>
              </button>
            </>
          )}
        </div>
      </div>

      <div className="log-filter">
        <input 
          type="text" 
          placeholder="Filter logs..." 
          value={filter}
          onChange={(e) => onFilterChange(e.target.value)}
        />
        <label>
          <input 
            type="checkbox" 
            checked={showOutput} 
            onChange={onToggleOutput} 
          />
          Output
        </label>
        <label>
          <input 
            type="checkbox" 
            checked={showErrors} 
            onChange={onToggleErrors} 
          />
          Errors
        </label>
      </div>

      {historyError && (
        <div className="history-error">
          <i className="fas fa-exclamation-circle"></i> {historyError}
          <button onClick={() => setHistoryError(null)} className="close-button">
            <i className="fas fa-times"></i>
          </button>
        </div>
      )}

      <div className="log-container" ref={logContainerRef}>
        {logs.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2rem', color: '#888' }}>
            {isLoadingHistory ? (
              <div>Loading historical logs...</div>
            ) : (
              <div>
                No logs yet. Waiting for new logs...<br />
                <button 
                  className="refresh-button" 
                  onClick={() => setShowLineSelector(true)}
                  style={{ marginTop: '10px' }}
                  disabled={connectionStatus !== 'connected'}
                >
                  Load Historical Logs
                </button>
                {connectionStatus !== 'connected' && (
                  <p style={{ marginTop: '10px', color: '#e74c3c' }}>
                    Connection status: {connectionStatus}. Real-time logs may not be available.
                  </p>
                )}
              </div>
            )}
          </div>
        ) : (
          logs.map((log, index) => (
            <div 
              key={index} 
              className={`log-entry log-type-${log.type}`}
            >
              <span className="log-timestamp">[{formatTimestamp(log.timestamp)}]</span>
              <span dangerouslySetInnerHTML={{ __html: log.data }}></span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default LogViewer; 