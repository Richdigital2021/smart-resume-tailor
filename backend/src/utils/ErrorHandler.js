/**
 * Centralized error handling utility for standardized error responses
 */

class ErrorHandler {
  static ERROR_CODES = {
    // File-related errors
    MISSING_FILE: 'MISSING_FILE',
    INVALID_FILE_TYPE: 'INVALID_FILE_TYPE',
    FILE_TOO_LARGE: 'FILE_TOO_LARGE',
    FILE_CORRUPTED: 'FILE_CORRUPTED',
    PARSING_ERROR: 'PARSING_ERROR',
    
    // Input validation errors
    MISSING_JOB_DESCRIPTION: 'MISSING_JOB_DESCRIPTION',
    INVALID_INPUT: 'INVALID_INPUT',
    VALIDATION_ERROR: 'VALIDATION_ERROR',
    
    // Processing errors
    LLM_ERROR: 'LLM_ERROR',
    KEYWORD_EXTRACTION_ERROR: 'KEYWORD_EXTRACTION_ERROR',
    ATS_SCORING_ERROR: 'ATS_SCORING_ERROR',
    PDF_GENERATION_ERROR: 'PDF_GENERATION_ERROR',
    PROCESSING_TIMEOUT: 'PROCESSING_TIMEOUT',
    
    // Session and download errors
    SESSION_NOT_FOUND: 'SESSION_NOT_FOUND',
    SESSION_EXPIRED: 'SESSION_EXPIRED',
    DOWNLOAD_ERROR: 'DOWNLOAD_ERROR',
    INVALID_DOWNLOAD_PARAMS: 'INVALID_DOWNLOAD_PARAMS',
    
    // Network and system errors
    NETWORK_ERROR: 'NETWORK_ERROR',
    RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
    INTERNAL_ERROR: 'INTERNAL_ERROR',
    SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
    
    // Authentication and authorization (for future use)
    UNAUTHORIZED: 'UNAUTHORIZED',
    FORBIDDEN: 'FORBIDDEN',
    
    // General errors
    NOT_FOUND: 'NOT_FOUND',
    METHOD_NOT_ALLOWED: 'METHOD_NOT_ALLOWED',
    UNSUPPORTED_OPERATION: 'UNSUPPORTED_OPERATION'
  };

  static ERROR_MESSAGES = {
    [this.ERROR_CODES.MISSING_FILE]: 'Resume file is required. Please upload a PDF, DOCX, or TXT file.',
    [this.ERROR_CODES.INVALID_FILE_TYPE]: 'Invalid file type. Only PDF, DOCX, and TXT files are supported.',
    [this.ERROR_CODES.FILE_TOO_LARGE]: 'File size exceeds the 5MB limit. Please use a smaller file.',
    [this.ERROR_CODES.FILE_CORRUPTED]: 'The uploaded file appears to be corrupted or unreadable.',
    [this.ERROR_CODES.PARSING_ERROR]: 'Unable to extract text from the uploaded file. Please try a different file.',
    
    [this.ERROR_CODES.MISSING_JOB_DESCRIPTION]: 'Job description is required. Please provide the job posting details.',
    [this.ERROR_CODES.INVALID_INPUT]: 'Invalid input provided. Please check your data and try again.',
    [this.ERROR_CODES.VALIDATION_ERROR]: 'Input validation failed. Please correct the errors and try again.',
    
    [this.ERROR_CODES.LLM_ERROR]: 'Unable to process your request with our AI service. Please try again.',
    [this.ERROR_CODES.KEYWORD_EXTRACTION_ERROR]: 'Failed to extract keywords from job description. Please try again.',
    [this.ERROR_CODES.ATS_SCORING_ERROR]: 'Unable to calculate ATS score. Please try again.',
    [this.ERROR_CODES.PDF_GENERATION_ERROR]: 'Failed to generate PDF document. Please try downloading as Markdown.',
    [this.ERROR_CODES.PROCESSING_TIMEOUT]: 'Processing took too long. Please try with a shorter resume or job description.',
    
    [this.ERROR_CODES.SESSION_NOT_FOUND]: 'Session not found. Please regenerate your documents.',
    [this.ERROR_CODES.SESSION_EXPIRED]: 'Your session has expired. Please regenerate your documents.',
    [this.ERROR_CODES.DOWNLOAD_ERROR]: 'Download failed. Please try again or contact support.',
    [this.ERROR_CODES.INVALID_DOWNLOAD_PARAMS]: 'Invalid download parameters. Please try again.',
    
    [this.ERROR_CODES.NETWORK_ERROR]: 'Network error occurred. Please check your connection and try again.',
    [this.ERROR_CODES.RATE_LIMIT_EXCEEDED]: 'Too many requests. Please wait a moment before trying again.',
    [this.ERROR_CODES.INTERNAL_ERROR]: 'An internal server error occurred. Please try again later.',
    [this.ERROR_CODES.SERVICE_UNAVAILABLE]: 'Service temporarily unavailable. Please try again later.',
    
    [this.ERROR_CODES.UNAUTHORIZED]: 'Authentication required. Please log in and try again.',
    [this.ERROR_CODES.FORBIDDEN]: 'Access denied. You do not have permission to perform this action.',
    
    [this.ERROR_CODES.NOT_FOUND]: 'The requested resource was not found.',
    [this.ERROR_CODES.METHOD_NOT_ALLOWED]: 'HTTP method not allowed for this endpoint.',
    [this.ERROR_CODES.UNSUPPORTED_OPERATION]: 'This operation is not supported.'
  };

  static RECOVERY_SUGGESTIONS = {
    [this.ERROR_CODES.MISSING_FILE]: 'Please select a resume file and try again.',
    [this.ERROR_CODES.INVALID_FILE_TYPE]: 'Convert your resume to PDF, DOCX, or TXT format and try again.',
    [this.ERROR_CODES.FILE_TOO_LARGE]: 'Reduce the file size or convert to a more compressed format.',
    [this.ERROR_CODES.FILE_CORRUPTED]: 'Try re-saving your resume or using a different file.',
    [this.ERROR_CODES.PARSING_ERROR]: 'Ensure your file is not password-protected and try a different format.',
    
    [this.ERROR_CODES.MISSING_JOB_DESCRIPTION]: 'Copy and paste the job description from the job posting.',
    [this.ERROR_CODES.INVALID_INPUT]: 'Review your inputs and ensure all required fields are filled.',
    [this.ERROR_CODES.VALIDATION_ERROR]: 'Check that your resume and job description contain valid text.',
    
    [this.ERROR_CODES.LLM_ERROR]: 'Try again in a few moments or simplify your job description.',
    [this.ERROR_CODES.KEYWORD_EXTRACTION_ERROR]: 'Ensure your job description contains clear requirements and skills.',
    [this.ERROR_CODES.ATS_SCORING_ERROR]: 'Try again or contact support if the problem persists.',
    [this.ERROR_CODES.PDF_GENERATION_ERROR]: 'Download as Markdown format or try again later.',
    [this.ERROR_CODES.PROCESSING_TIMEOUT]: 'Try with a shorter resume or more concise job description.',
    
    [this.ERROR_CODES.SESSION_NOT_FOUND]: 'Upload your resume again to generate new documents.',
    [this.ERROR_CODES.SESSION_EXPIRED]: 'Your session expired after 30 minutes. Please start over.',
    [this.ERROR_CODES.DOWNLOAD_ERROR]: 'Refresh the page and try downloading again.',
    [this.ERROR_CODES.INVALID_DOWNLOAD_PARAMS]: 'Try downloading from the results page again.',
    
    [this.ERROR_CODES.NETWORK_ERROR]: 'Check your internet connection and try again.',
    [this.ERROR_CODES.RATE_LIMIT_EXCEEDED]: 'Wait 1-2 minutes before making another request.',
    [this.ERROR_CODES.INTERNAL_ERROR]: 'Try again in a few minutes or contact support.',
    [this.ERROR_CODES.SERVICE_UNAVAILABLE]: 'Our service is temporarily down. Please try again later.',
    
    [this.ERROR_CODES.UNAUTHORIZED]: 'Please log in to your account and try again.',
    [this.ERROR_CODES.FORBIDDEN]: 'Contact support if you believe this is an error.',
    
    [this.ERROR_CODES.NOT_FOUND]: 'Check the URL and try again.',
    [this.ERROR_CODES.METHOD_NOT_ALLOWED]: 'Use the correct HTTP method for this endpoint.',
    [this.ERROR_CODES.UNSUPPORTED_OPERATION]: 'Try a different approach or contact support.'
  };

  static HTTP_STATUS_CODES = {
    [this.ERROR_CODES.MISSING_FILE]: 400,
    [this.ERROR_CODES.INVALID_FILE_TYPE]: 400,
    [this.ERROR_CODES.FILE_TOO_LARGE]: 413,
    [this.ERROR_CODES.FILE_CORRUPTED]: 400,
    [this.ERROR_CODES.PARSING_ERROR]: 422,
    
    [this.ERROR_CODES.MISSING_JOB_DESCRIPTION]: 400,
    [this.ERROR_CODES.INVALID_INPUT]: 400,
    [this.ERROR_CODES.VALIDATION_ERROR]: 422,
    
    [this.ERROR_CODES.LLM_ERROR]: 503,
    [this.ERROR_CODES.KEYWORD_EXTRACTION_ERROR]: 422,
    [this.ERROR_CODES.ATS_SCORING_ERROR]: 500,
    [this.ERROR_CODES.PDF_GENERATION_ERROR]: 500,
    [this.ERROR_CODES.PROCESSING_TIMEOUT]: 408,
    
    [this.ERROR_CODES.SESSION_NOT_FOUND]: 404,
    [this.ERROR_CODES.SESSION_EXPIRED]: 410,
    [this.ERROR_CODES.DOWNLOAD_ERROR]: 500,
    [this.ERROR_CODES.INVALID_DOWNLOAD_PARAMS]: 400,
    
    [this.ERROR_CODES.NETWORK_ERROR]: 503,
    [this.ERROR_CODES.RATE_LIMIT_EXCEEDED]: 429,
    [this.ERROR_CODES.INTERNAL_ERROR]: 500,
    [this.ERROR_CODES.SERVICE_UNAVAILABLE]: 503,
    
    [this.ERROR_CODES.UNAUTHORIZED]: 401,
    [this.ERROR_CODES.FORBIDDEN]: 403,
    
    [this.ERROR_CODES.NOT_FOUND]: 404,
    [this.ERROR_CODES.METHOD_NOT_ALLOWED]: 405,
    [this.ERROR_CODES.UNSUPPORTED_OPERATION]: 501
  };

  /**
   * Create a standardized error response
   * @param {string} code - Error code from ERROR_CODES
   * @param {string} customMessage - Optional custom message
   * @param {Object} details - Additional error details
   * @param {string} suggestion - Optional recovery suggestion
   * @returns {Object} Standardized error response
   */
  static createError(code, customMessage = null, details = {}, suggestion = null) {
    const message = customMessage || this.ERROR_MESSAGES[code] || 'An unknown error occurred';
    const recoverySuggestion = suggestion || this.RECOVERY_SUGGESTIONS[code] || 'Please try again or contact support';
    
    return {
      success: false,
      data: null,
      error: {
        code,
        message,
        suggestion: recoverySuggestion,
        details,
        timestamp: new Date().toISOString()
      }
    };
  }

  /**
   * Send a standardized error response
   * @param {Object} res - Express response object
   * @param {string} code - Error code from ERROR_CODES
   * @param {string} customMessage - Optional custom message
   * @param {Object} details - Additional error details
   * @param {string} suggestion - Optional recovery suggestion
   */
  static sendError(res, code, customMessage = null, details = {}, suggestion = null) {
    const statusCode = this.HTTP_STATUS_CODES[code] || 500;
    const errorResponse = this.createError(code, customMessage, details, suggestion);
    
    // Log error for monitoring
    console.error(`[${code}] ${errorResponse.error.message}`, details);
    
    res.status(statusCode).json(errorResponse);
  }

  /**
   * Handle async errors in Express routes
   * @param {Function} fn - Async route handler
   * @returns {Function} Wrapped route handler with error catching
   */
  static asyncHandler(fn) {
    return (req, res, next) => {
      Promise.resolve(fn(req, res, next)).catch(next);
    };
  }

  /**
   * Validate request timeout
   * @param {number} startTime - Request start timestamp
   * @param {number} timeoutMs - Timeout in milliseconds
   * @throws {Error} If timeout exceeded
   */
  static checkTimeout(startTime, timeoutMs = 15000) {
    const elapsed = Date.now() - startTime;
    if (elapsed > timeoutMs) {
      throw new Error(`Processing timeout: ${elapsed}ms > ${timeoutMs}ms`);
    }
  }

  /**
   * Create a timeout wrapper for async operations
   * @param {Promise} promise - Promise to wrap
   * @param {number} timeoutMs - Timeout in milliseconds
   * @param {string} operation - Operation name for error message
   * @returns {Promise} Promise that rejects on timeout
   */
  static withTimeout(promise, timeoutMs = 15000, operation = 'Operation') {
    return Promise.race([
      promise,
      new Promise((_, reject) => {
        setTimeout(() => {
          reject(new Error(`${operation} timed out after ${timeoutMs}ms`));
        }, timeoutMs);
      })
    ]);
  }
}

module.exports = ErrorHandler;