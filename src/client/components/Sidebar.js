import React from 'react';
import ThemeToggle from './ThemeToggle';

const Sidebar = ({ 
  processes, 
  selectedProcess, 
  onSelectProcess, 
  onRefresh, 
  loading, 
  error,
  connectionStatus,
  pm2Status
}) => {
  // Helper function to determine process status class
  const getStatusClass = (status) => {
    switch (status) {
      case 'online':
        return 'status-online';
      case 'stopping':
      case 'launching':
        return 'status-stopping';
      case 'stopped':
      case 'errored':
        return 'status-stopped';
      default:
        return '';
    }
  };

  // Get connection status indicator
  const getConnectionStatusIndicator = () => {
    switch (connectionStatus) {
      case 'connected':
        return <span className="connection-status connected" title="Connected to server">●</span>;
      case 'disconnected':
        return <span className="connection-status disconnected" title="Disconnected from server">●</span>;
      case 'error':
        return <span className="connection-status error" title="Connection error">●</span>;
      default:
        return <span className="connection-status connecting" title="Connecting...">●</span>;
    }
  };

  // Get PM2 status indicator
  const getPM2StatusIndicator = () => {
    if (pm2Status.pm2Available) {
      return <span className="pm2-status available" title="PM2 daemon is accessible">PM2</span>;
    } else {
      return <span className="pm2-status file-mode" title="Using log files directly">FILES</span>;
    }
  };

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <h1>PM2 Logs</h1>
        <div className="status-indicators">
          {getConnectionStatusIndicator()}
          {getPM2StatusIndicator()}
          <ThemeToggle />
        </div>
      </div>
      
      {error && error !== 'PM2 daemon is not accessible. Using log files directly.' && (
        <div className="error-message">
          Error: {error}
        </div>
      )}
      
      <div className="sidebar-actions">
        <span>{processes.length} Processes</span>
        <button 
          onClick={onRefresh} 
          className="refresh-button-small"
          disabled={loading}
        >
          <i className={`fas fa-sync ${loading ? 'fa-spin' : ''}`}></i>
        </button>
      </div>
      
      {loading ? (
        <div className="loading-indicator">
          Loading...
        </div>
      ) : (
        <ul className="process-list">
          {processes.length === 0 ? (
            <li className="no-processes">
              No processes found
            </li>
          ) : (
            processes.map((process) => (
              <li 
                key={process.pm_id} 
                className={`process-item ${selectedProcess && selectedProcess.pm_id === process.pm_id ? 'active' : ''}`}
                onClick={() => onSelectProcess(process)}
              >
                <div className="process-item-content">
                  <span 
                    className={`process-status ${getStatusClass(process.pm2_env?.status || 'unknown')}`}
                  ></span>
                  <span className="process-name">{process.name}</span>
                </div>
                <span className="process-id">
                  {process.pm_id}
                </span>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
};

export default Sidebar; 