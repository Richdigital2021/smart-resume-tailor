const ErrorHandler = require('../utils/ErrorHandler');

describe('ErrorHandler', () => {
  describe('ERROR_CODES', () => {
    test('should have all required error codes', () => {
      expect(ErrorHandler.ERROR_CODES.MISSING_FILE).toBe('MISSING_FILE');
      expect(ErrorHandler.ERROR_CODES.INVALID_FILE_TYPE).toBe('INVALID_FILE_TYPE');
      expect(ErrorHandler.ERROR_CODES.PROCESSING_TIMEOUT).toBe('PROCESSING_TIMEOUT');
      expect(ErrorHandler.ERROR_CODES.INTERNAL_ERROR).toBe('INTERNAL_ERROR');
    });
  });

  describe('createError', () => {
    test('should create standardized error response', () => {
      const error = ErrorHandler.createError(
        ErrorHandler.ERROR_CODES.MISSING_FILE,
        'Custom message',
        { detail: 'test' },
        'Custom suggestion'
      );

      expect(error).toEqual({
        success: false,
        data: null,
        error: {
          code: 'MISSING_FILE',
          message: 'Custom message',
          suggestion: 'Custom suggestion',
          details: { detail: 'test' },
          timestamp: expect.any(String)
        }
      });
    });

    test('should use default message when custom message not provided', () => {
      const error = ErrorHandler.createError(ErrorHandler.ERROR_CODES.MISSING_FILE);
      
      expect(error.error.message).toBe(ErrorHandler.ERROR_MESSAGES.MISSING_FILE);
      expect(error.error.suggestion).toBe(ErrorHandler.RECOVERY_SUGGESTIONS.MISSING_FILE);
    });
  });

  describe('sendError', () => {
    let mockRes;

    beforeEach(() => {
      mockRes = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      };
      console.error = jest.fn(); // Mock console.error
    });

    test('should send error response with correct status code', () => {
      ErrorHandler.sendError(mockRes, ErrorHandler.ERROR_CODES.MISSING_FILE);

      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          data: null,
          error: expect.objectContaining({
            code: 'MISSING_FILE'
          })
        })
      );
    });

    test('should use default status code for unknown error', () => {
      ErrorHandler.sendError(mockRes, 'UNKNOWN_CODE');

      expect(mockRes.status).toHaveBeenCalledWith(500);
    });

    test('should log error', () => {
      ErrorHandler.sendError(mockRes, ErrorHandler.ERROR_CODES.MISSING_FILE);

      expect(console.error).toHaveBeenCalled();
    });
  });

  describe('asyncHandler', () => {
    test('should handle successful async function', async () => {
      const mockFn = jest.fn().mockResolvedValue('success');
      const wrappedFn = ErrorHandler.asyncHandler(mockFn);
      const mockReq = {};
      const mockRes = {};
      const mockNext = jest.fn();

      await wrappedFn(mockReq, mockRes, mockNext);

      expect(mockFn).toHaveBeenCalledWith(mockReq, mockRes, mockNext);
      expect(mockNext).not.toHaveBeenCalled();
    });

    test('should catch and forward errors', async () => {
      const error = new Error('Test error');
      const mockFn = jest.fn().mockRejectedValue(error);
      const wrappedFn = ErrorHandler.asyncHandler(mockFn);
      const mockReq = {};
      const mockRes = {};
      const mockNext = jest.fn();

      await wrappedFn(mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalledWith(error);
    });
  });

  describe('checkTimeout', () => {
    test('should not throw for valid timeout', () => {
      const startTime = Date.now();
      expect(() => {
        ErrorHandler.checkTimeout(startTime, 1000);
      }).not.toThrow();
    });

    test('should throw for exceeded timeout', () => {
      const startTime = Date.now() - 2000; // 2 seconds ago
      expect(() => {
        ErrorHandler.checkTimeout(startTime, 1000); // 1 second timeout
      }).toThrow('Processing timeout');
    });
  });

  describe('withTimeout', () => {
    test('should resolve promise within timeout', async () => {
      const promise = Promise.resolve('success');
      const result = await ErrorHandler.withTimeout(promise, 1000);
      expect(result).toBe('success');
    });

    test('should reject on timeout', async () => {
      const promise = new Promise(resolve => setTimeout(resolve, 2000));
      
      await expect(
        ErrorHandler.withTimeout(promise, 100, 'Test operation')
      ).rejects.toThrow('Test operation timed out after 100ms');
    });

    test('should reject with original error if promise rejects first', async () => {
      const error = new Error('Original error');
      const promise = Promise.reject(error);
      
      await expect(
        ErrorHandler.withTimeout(promise, 1000)
      ).rejects.toThrow('Original error');
    });
  });

  describe('HTTP_STATUS_CODES mapping', () => {
    test('should have correct status codes for common errors', () => {
      expect(ErrorHandler.HTTP_STATUS_CODES[ErrorHandler.ERROR_CODES.MISSING_FILE]).toBe(400);
      expect(ErrorHandler.HTTP_STATUS_CODES[ErrorHandler.ERROR_CODES.FILE_TOO_LARGE]).toBe(413);
      expect(ErrorHandler.HTTP_STATUS_CODES[ErrorHandler.ERROR_CODES.PROCESSING_TIMEOUT]).toBe(408);
      expect(ErrorHandler.HTTP_STATUS_CODES[ErrorHandler.ERROR_CODES.INTERNAL_ERROR]).toBe(500);
      expect(ErrorHandler.HTTP_STATUS_CODES[ErrorHandler.ERROR_CODES.NOT_FOUND]).toBe(404);
    });
  });

  describe('Error messages and suggestions', () => {
    test('should have messages for all error codes', () => {
      Object.values(ErrorHandler.ERROR_CODES).forEach(code => {
        expect(ErrorHandler.ERROR_MESSAGES[code]).toBeDefined();
        expect(typeof ErrorHandler.ERROR_MESSAGES[code]).toBe('string');
        expect(ErrorHandler.ERROR_MESSAGES[code].length).toBeGreaterThan(0);
      });
    });

    test('should have recovery suggestions for all error codes', () => {
      Object.values(ErrorHandler.ERROR_CODES).forEach(code => {
        expect(ErrorHandler.RECOVERY_SUGGESTIONS[code]).toBeDefined();
        expect(typeof ErrorHandler.RECOVERY_SUGGESTIONS[code]).toBe('string');
        expect(ErrorHandler.RECOVERY_SUGGESTIONS[code].length).toBeGreaterThan(0);
      });
    });
  });
});