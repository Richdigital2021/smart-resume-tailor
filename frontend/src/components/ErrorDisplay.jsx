import React from 'react';
import './ErrorDisplay.css';

const ErrorDisplay = ({ 
  error, 
  onRetry, 
  onDismiss, 
  showRetry = true, 
  showDismiss = true,
  className = '' 
}) => {
  if (!error) return null;

  const {
    message,
    suggestion,
    type,
    retryable,
    icon,
    severity = 'error'
  } = error;

  const handleRetry = () => {
    if (onRetry && retryable) {
      onRetry();
    }
  };

  const handleDismiss = () => {
    if (onDismiss) {
      onDismiss();
    }
  };

  return (
    <div className={`error-display ${severity} ${className}`} role="alert">
      <div className="error-content">
        <div className="error-header">
          <span className="error-icon" aria-hidden="true">
            {icon}
          </span>
          <div className="error-text">
            <div className="error-message">
              {message}
            </div>
            {suggestion && (
              <div className="error-suggestion">
                {suggestion}
              </div>
            )}
          </div>
        </div>
        
        <div className="error-actions">
          {showRetry && retryable && onRetry && (
            <button
              type="button"
              onClick={handleRetry}
              className="error-action-btn retry-btn"
              aria-label="Retry the failed operation"
            >
              🔄 Retry
            </button>
          )}
          
          {showDismiss && onDismiss && (
            <button
              type="button"
              onClick={handleDismiss}
              className="error-action-btn dismiss-btn"
              aria-label="Dismiss this error"
            >
              ✕
            </button>
          )}
        </div>
      </div>
      
      {/* Progress indicator for retryable errors */}
      {retryable && (
        <div className="error-footer">
          <small className="error-hint">
            This error can be retried automatically
          </small>
        </div>
      )}
    </div>
  );
};

export default ErrorDisplay;