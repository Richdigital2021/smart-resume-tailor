/**
 * Frontend error handling utilities
 */

export class ErrorHandler {
  static ERROR_TYPES = {
    NETWORK: 'NETWORK',
    TIMEOUT: 'TIMEOUT',
    VALIDATION: 'VALIDATION',
    FILE: 'FILE',
    PROCESSING: 'PROCESSING',
    DOWNLOAD: 'DOWNLOAD',
    SESSION: 'SESSION',
    UNKNOWN: 'UNKNOWN'
  };

  static RETRY_CODES = [
    'NETWORK_ERROR',
    'INTERNAL_ERROR',
    'SERVICE_UNAVAILABLE',
    'PROCESSING_TIMEOUT'
  ];

  /**
   * Parse error from API response or network error
   * @param {Error|Object} error - Error object or API response
   * @returns {Object} Parsed error information
   */
  static parseError(error) {
    // Handle Axios errors
    if (error.response) {
      // Server responded with error status
      const { status, data } = error.response;
      
      if (data && data.error) {
        return {
          type: this.getErrorType(data.error.code, status),
          code: data.error.code,
          message: data.error.message,
          suggestion: data.error.suggestion,
          details: data.error.details,
          status,
          retryable: this.isRetryable(data.error.code, status)
        };
      }
      
      return {
        type: this.getErrorTypeFromStatus(status),
        code: `HTTP_${status}`,
        message: this.getStatusMessage(status),
        suggestion: this.getStatusSuggestion(status),
        details: { status },
        status,
        retryable: this.isRetryableStatus(status)
      };
    }
    
    // Handle network errors
    if (error.request) {
      return {
        type: this.ERROR_TYPES.NETWORK,
        code: 'NETWORK_ERROR',
        message: 'Unable to connect to the server. Please check your internet connection.',
        suggestion: 'Check your internet connection and try again.',
        details: { request: true },
        status: 0,
        retryable: true
      };
    }
    
    // Handle timeout errors
    if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
      return {
        type: this.ERROR_TYPES.TIMEOUT,
        code: 'REQUEST_TIMEOUT',
        message: 'The request took too long to complete.',
        suggestion: 'Try again with a smaller file or simpler job description.',
        details: { timeout: true },
        status: 408,
        retryable: true
      };
    }
    
    // Handle canceled requests
    if (error.name === 'CanceledError' || error.message?.includes('canceled')) {
      return {
        type: this.ERROR_TYPES.PROCESSING,
        code: 'REQUEST_CANCELED',
        message: 'Request was canceled.',
        suggestion: 'Try submitting your request again.',
        details: { canceled: true },
        status: 0,
        retryable: false
      };
    }
    
    // Handle generic errors
    return {
      type: this.ERROR_TYPES.UNKNOWN,
      code: 'UNKNOWN_ERROR',
      message: error.message || 'An unexpected error occurred.',
      suggestion: 'Please try again or contact support if the problem persists.',
      details: { originalError: error.toString() },
      status: 500,
      retryable: false
    };
  }

  /**
   * Get error type from error code and status
   * @param {string} code - Error code
   * @param {number} status - HTTP status
   * @returns {string} Error type
   */
  static getErrorType(code, status) {
    if (code?.includes('FILE') || code?.includes('PARSING')) {
      return this.ERROR_TYPES.FILE;
    }
    if (code?.includes('VALIDATION') || code?.includes('INVALID')) {
      return this.ERROR_TYPES.VALIDATION;
    }
    if (code?.includes('TIMEOUT')) {
      return this.ERROR_TYPES.TIMEOUT;
    }
    if (code?.includes('DOWNLOAD')) {
      return this.ERROR_TYPES.DOWNLOAD;
    }
    if (code?.includes('SESSION')) {
      return this.ERROR_TYPES.SESSION;
    }
    if (code?.includes('NETWORK') || status >= 500) {
      return this.ERROR_TYPES.NETWORK;
    }
    if (code?.includes('PROCESSING') || code?.includes('LLM')) {
      return this.ERROR_TYPES.PROCESSING;
    }
    
    return this.ERROR_TYPES.UNKNOWN;
  }

  /**
   * Get error type from HTTP status code
   * @param {number} status - HTTP status code
   * @returns {string} Error type
   */
  static getErrorTypeFromStatus(status) {
    if (status >= 500) return this.ERROR_TYPES.NETWORK;
    if (status === 408) return this.ERROR_TYPES.TIMEOUT;
    if (status === 413) return this.ERROR_TYPES.FILE;
    if (status >= 400 && status < 500) return this.ERROR_TYPES.VALIDATION;
    return this.ERROR_TYPES.UNKNOWN;
  }

  /**
   * Check if error is retryable
   * @param {string} code - Error code
   * @param {number} status - HTTP status
   * @returns {boolean} Whether error is retryable
   */
  static isRetryable(code, status) {
    if (this.RETRY_CODES.includes(code)) return true;
    if (status >= 500 && status !== 501) return true;
    if (status === 408 || status === 429) return true;
    return false;
  }

  /**
   * Check if HTTP status is retryable
   * @param {number} status - HTTP status code
   * @returns {boolean} Whether status is retryable
   */
  static isRetryableStatus(status) {
    return status >= 500 || status === 408 || status === 429;
  }

  /**
   * Get user-friendly message for HTTP status
   * @param {number} status - HTTP status code
   * @returns {string} Status message
   */
  static getStatusMessage(status) {
    const messages = {
      400: 'Invalid request. Please check your input.',
      401: 'Authentication required.',
      403: 'Access denied.',
      404: 'Resource not found.',
      408: 'Request timeout.',
      413: 'File too large.',
      422: 'Unable to process your request.',
      429: 'Too many requests. Please wait.',
      500: 'Internal server error.',
      502: 'Server temporarily unavailable.',
      503: 'Service unavailable.',
      504: 'Server timeout.'
    };
    
    return messages[status] || `HTTP error ${status}`;
  }

  /**
   * Get recovery suggestion for HTTP status
   * @param {number} status - HTTP status code
   * @returns {string} Recovery suggestion
   */
  static getStatusSuggestion(status) {
    const suggestions = {
      400: 'Check your resume file and job description, then try again.',
      401: 'Please log in and try again.',
      403: 'Contact support if you believe this is an error.',
      404: 'The requested resource was not found. Please try again.',
      408: 'Try again with a smaller file or shorter job description.',
      413: 'Use a smaller file (under 5MB) and try again.',
      422: 'Ensure your file is readable and job description is complete.',
      429: 'Wait a moment before trying again.',
      500: 'Try again in a few minutes.',
      502: 'Our service is temporarily down. Please try again later.',
      503: 'Service is temporarily unavailable. Please try again later.',
      504: 'Server took too long to respond. Please try again.'
    };
    
    return suggestions[status] || 'Please try again or contact support.';
  }

  /**
   * Format error for display to user
   * @param {Object} parsedError - Parsed error object
   * @returns {Object} Formatted error for UI
   */
  static formatForDisplay(parsedError) {
    const { type, message, suggestion, retryable } = parsedError;
    
    return {
      message,
      suggestion,
      type,
      retryable,
      icon: this.getErrorIcon(type),
      severity: this.getErrorSeverity(type)
    };
  }

  /**
   * Get icon for error type
   * @param {string} type - Error type
   * @returns {string} Error icon
   */
  static getErrorIcon(type) {
    const icons = {
      [this.ERROR_TYPES.NETWORK]: '🌐',
      [this.ERROR_TYPES.TIMEOUT]: '⏱️',
      [this.ERROR_TYPES.VALIDATION]: '⚠️',
      [this.ERROR_TYPES.FILE]: '📄',
      [this.ERROR_TYPES.PROCESSING]: '⚙️',
      [this.ERROR_TYPES.DOWNLOAD]: '⬇️',
      [this.ERROR_TYPES.SESSION]: '🔄',
      [this.ERROR_TYPES.UNKNOWN]: '❌'
    };
    
    return icons[type] || '❌';
  }

  /**
   * Get severity level for error type
   * @param {string} type - Error type
   * @returns {string} Severity level
   */
  static getErrorSeverity(type) {
    const severities = {
      [this.ERROR_TYPES.NETWORK]: 'warning',
      [this.ERROR_TYPES.TIMEOUT]: 'warning',
      [this.ERROR_TYPES.VALIDATION]: 'error',
      [this.ERROR_TYPES.FILE]: 'error',
      [this.ERROR_TYPES.PROCESSING]: 'warning',
      [this.ERROR_TYPES.DOWNLOAD]: 'warning',
      [this.ERROR_TYPES.SESSION]: 'info',
      [this.ERROR_TYPES.UNKNOWN]: 'error'
    };
    
    return severities[type] || 'error';
  }

  /**
   * Create retry function with exponential backoff
   * @param {Function} fn - Function to retry
   * @param {number} maxRetries - Maximum retry attempts
   * @param {number} baseDelay - Base delay in milliseconds
   * @returns {Function} Retry function
   */
  static createRetryFunction(fn, maxRetries = 3, baseDelay = 1000) {
    return async (...args) => {
      let lastError;
      
      for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
          return await fn(...args);
        } catch (error) {
          lastError = error;
          const parsedError = this.parseError(error);
          
          // Don't retry if error is not retryable or max attempts reached
          if (!parsedError.retryable || attempt === maxRetries) {
            throw error;
          }
          
          // Exponential backoff with jitter
          const delay = baseDelay * Math.pow(2, attempt) + Math.random() * 1000;
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
      
      throw lastError;
    };
  }

  /**
   * Log error for debugging
   * @param {Object} parsedError - Parsed error object
   * @param {Object} context - Additional context
   */
  static logError(parsedError, context = {}) {
    console.error('[ErrorHandler]', {
      ...parsedError,
      context,
      timestamp: new Date().toISOString()
    });
  }
}

export default ErrorHandler;