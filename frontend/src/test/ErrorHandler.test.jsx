import { describe, test, expect } from 'vitest';
import ErrorHandler from '../utils/ErrorHandler';

describe('ErrorHandler', () => {
  describe('parseError', () => {
    test('should parse Axios response error', () => {
      const axiosError = {
        response: {
          status: 400,
          data: {
            error: {
              code: 'MISSING_FILE',
              message: 'Resume file is required',
              suggestion: 'Please upload a file'
            }
          }
        }
      };

      const parsed = ErrorHandler.parseError(axiosError);

      expect(parsed).toEqual({
        type: 'VALIDATION',
        code: 'MISSING_FILE',
        message: 'Resume file is required',
        suggestion: 'Please upload a file',
        details: undefined,
        status: 400,
        retryable: false
      });
    });

    test('should parse network error', () => {
      const networkError = {
        request: {},
        message: 'Network Error'
      };

      const parsed = ErrorHandler.parseError(networkError);

      expect(parsed).toEqual({
        type: 'NETWORK',
        code: 'NETWORK_ERROR',
        message: 'Unable to connect to the server. Please check your internet connection.',
        suggestion: 'Check your internet connection and try again.',
        details: { request: true },
        status: 0,
        retryable: true
      });
    });

    test('should parse timeout error', () => {
      const timeoutError = {
        code: 'ECONNABORTED',
        message: 'timeout of 15000ms exceeded'
      };

      const parsed = ErrorHandler.parseError(timeoutError);

      expect(parsed).toEqual({
        type: 'TIMEOUT',
        code: 'REQUEST_TIMEOUT',
        message: 'The request took too long to complete.',
        suggestion: 'Try again with a smaller file or simpler job description.',
        details: { timeout: true },
        status: 408,
        retryable: true
      });
    });

    test('should parse canceled error', () => {
      const canceledError = {
        name: 'CanceledError',
        message: 'Request canceled'
      };

      const parsed = ErrorHandler.parseError(canceledError);

      expect(parsed).toEqual({
        type: 'PROCESSING',
        code: 'REQUEST_CANCELED',
        message: 'Request was canceled.',
        suggestion: 'Try submitting your request again.',
        details: { canceled: true },
        status: 0,
        retryable: false
      });
    });

    test('should parse HTTP status error without data', () => {
      const httpError = {
        response: {
          status: 500
        }
      };

      const parsed = ErrorHandler.parseError(httpError);

      expect(parsed.type).toBe('NETWORK');
      expect(parsed.status).toBe(500);
      expect(parsed.retryable).toBe(true);
    });

    test('should parse unknown error', () => {
      const unknownError = new Error('Something went wrong');

      const parsed = ErrorHandler.parseError(unknownError);

      expect(parsed).toEqual({
        type: 'UNKNOWN',
        code: 'UNKNOWN_ERROR',
        message: 'Something went wrong',
        suggestion: 'Please try again or contact support if the problem persists.',
        details: { originalError: 'Error: Something went wrong' },
        status: 500,
        retryable: false
      });
    });
  });

  describe('getErrorType', () => {
    test('should identify file errors', () => {
      expect(ErrorHandler.getErrorType('FILE_TOO_LARGE', 413)).toBe('FILE');
      expect(ErrorHandler.getErrorType('PARSING_ERROR', 422)).toBe('FILE');
    });

    test('should identify validation errors', () => {
      expect(ErrorHandler.getErrorType('INVALID_INPUT', 400)).toBe('VALIDATION');
      expect(ErrorHandler.getErrorType('VALIDATION_ERROR', 422)).toBe('VALIDATION');
    });

    test('should identify timeout errors', () => {
      expect(ErrorHandler.getErrorType('PROCESSING_TIMEOUT', 408)).toBe('TIMEOUT');
    });

    test('should identify network errors', () => {
      expect(ErrorHandler.getErrorType('NETWORK_ERROR', 503)).toBe('NETWORK');
      expect(ErrorHandler.getErrorType('UNKNOWN_CODE', 500)).toBe('NETWORK');
    });

    test('should identify download errors', () => {
      expect(ErrorHandler.getErrorType('DOWNLOAD_ERROR', 500)).toBe('DOWNLOAD');
    });

    test('should identify session errors', () => {
      expect(ErrorHandler.getErrorType('SESSION_NOT_FOUND', 404)).toBe('SESSION');
      expect(ErrorHandler.getErrorType('SESSION_EXPIRED', 410)).toBe('SESSION');
    });

    test('should identify processing errors', () => {
      expect(ErrorHandler.getErrorType('LLM_ERROR', 503)).toBe('PROCESSING');
      expect(ErrorHandler.getErrorType('PROCESSING_FAILED', 500)).toBe('PROCESSING');
    });
  });

  describe('isRetryable', () => {
    test('should identify retryable errors', () => {
      expect(ErrorHandler.isRetryable('NETWORK_ERROR', 503)).toBe(true);
      expect(ErrorHandler.isRetryable('INTERNAL_ERROR', 500)).toBe(true);
      expect(ErrorHandler.isRetryable('PROCESSING_TIMEOUT', 408)).toBe(true);
      expect(ErrorHandler.isRetryable('UNKNOWN_CODE', 502)).toBe(true);
      expect(ErrorHandler.isRetryable('UNKNOWN_CODE', 429)).toBe(true);
    });

    test('should identify non-retryable errors', () => {
      expect(ErrorHandler.isRetryable('MISSING_FILE', 400)).toBe(false);
      expect(ErrorHandler.isRetryable('INVALID_INPUT', 422)).toBe(false);
      expect(ErrorHandler.isRetryable('NOT_FOUND', 404)).toBe(false);
      expect(ErrorHandler.isRetryable('UNKNOWN_CODE', 501)).toBe(false);
    });
  });

  describe('formatForDisplay', () => {
    test('should format error for UI display', () => {
      const parsedError = {
        type: 'FILE',
        message: 'File too large',
        suggestion: 'Use a smaller file',
        retryable: false
      };

      const formatted = ErrorHandler.formatForDisplay(parsedError);

      expect(formatted).toEqual({
        message: 'File too large',
        suggestion: 'Use a smaller file',
        type: 'FILE',
        retryable: false,
        icon: '📄',
        severity: 'error'
      });
    });
  });

  describe('getErrorIcon', () => {
    test('should return correct icons for error types', () => {
      expect(ErrorHandler.getErrorIcon('NETWORK')).toBe('🌐');
      expect(ErrorHandler.getErrorIcon('TIMEOUT')).toBe('⏱️');
      expect(ErrorHandler.getErrorIcon('VALIDATION')).toBe('⚠️');
      expect(ErrorHandler.getErrorIcon('FILE')).toBe('📄');
      expect(ErrorHandler.getErrorIcon('PROCESSING')).toBe('⚙️');
      expect(ErrorHandler.getErrorIcon('DOWNLOAD')).toBe('⬇️');
      expect(ErrorHandler.getErrorIcon('SESSION')).toBe('🔄');
      expect(ErrorHandler.getErrorIcon('UNKNOWN')).toBe('❌');
    });
  });

  describe('getErrorSeverity', () => {
    test('should return correct severity for error types', () => {
      expect(ErrorHandler.getErrorSeverity('NETWORK')).toBe('warning');
      expect(ErrorHandler.getErrorSeverity('TIMEOUT')).toBe('warning');
      expect(ErrorHandler.getErrorSeverity('VALIDATION')).toBe('error');
      expect(ErrorHandler.getErrorSeverity('FILE')).toBe('error');
      expect(ErrorHandler.getErrorSeverity('PROCESSING')).toBe('warning');
      expect(ErrorHandler.getErrorSeverity('DOWNLOAD')).toBe('warning');
      expect(ErrorHandler.getErrorSeverity('SESSION')).toBe('info');
      expect(ErrorHandler.getErrorSeverity('UNKNOWN')).toBe('error');
    });
  });

  describe('createRetryFunction', () => {
    test('should retry function on retryable errors', async () => {
      let attempts = 0;
      const mockFn = jest.fn().mockImplementation(() => {
        attempts++;
        if (attempts < 3) {
          const error = new Error('Network error');
          error.response = { status: 503 };
          throw error;
        }
        return 'success';
      });

      const retryFn = ErrorHandler.createRetryFunction(mockFn, 3, 10);
      const result = await retryFn();

      expect(result).toBe('success');
      expect(mockFn).toHaveBeenCalledTimes(3);
    });

    test('should not retry non-retryable errors', async () => {
      const mockFn = jest.fn().mockImplementation(() => {
        const error = new Error('Validation error');
        error.response = { status: 400 };
        throw error;
      });

      const retryFn = ErrorHandler.createRetryFunction(mockFn, 3, 10);

      await expect(retryFn()).rejects.toThrow('Validation error');
      expect(mockFn).toHaveBeenCalledTimes(1);
    });

    test('should throw after max retries', async () => {
      const mockFn = jest.fn().mockImplementation(() => {
        const error = new Error('Network error');
        error.response = { status: 503 };
        throw error;
      });

      const retryFn = ErrorHandler.createRetryFunction(mockFn, 2, 10);

      await expect(retryFn()).rejects.toThrow('Network error');
      expect(mockFn).toHaveBeenCalledTimes(3); // Initial + 2 retries
    });
  });

  describe('getStatusMessage', () => {
    test('should return correct messages for HTTP status codes', () => {
      expect(ErrorHandler.getStatusMessage(400)).toBe('Invalid request. Please check your input.');
      expect(ErrorHandler.getStatusMessage(404)).toBe('Resource not found.');
      expect(ErrorHandler.getStatusMessage(500)).toBe('Internal server error.');
      expect(ErrorHandler.getStatusMessage(999)).toBe('HTTP error 999');
    });
  });

  describe('getStatusSuggestion', () => {
    test('should return correct suggestions for HTTP status codes', () => {
      expect(ErrorHandler.getStatusSuggestion(400)).toBe('Check your resume file and job description, then try again.');
      expect(ErrorHandler.getStatusSuggestion(404)).toBe('The requested resource was not found. Please try again.');
      expect(ErrorHandler.getStatusSuggestion(500)).toBe('Try again in a few minutes.');
      expect(ErrorHandler.getStatusSuggestion(999)).toBe('Please try again or contact support.');
    });
  });

  describe('logError', () => {
    test('should log error with context', () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      
      const parsedError = {
        type: 'NETWORK',
        code: 'NETWORK_ERROR',
        message: 'Network error'
      };
      
      const context = { userId: '123', action: 'upload' };
      
      ErrorHandler.logError(parsedError, context);
      
      expect(consoleSpy).toHaveBeenCalledWith('[ErrorHandler]', {
        ...parsedError,
        context,
        timestamp: expect.any(String)
      });
      
      consoleSpy.mockRestore();
    });
  });
});