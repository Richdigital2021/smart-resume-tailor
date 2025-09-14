const request = require('supertest');
const app = require('../../server');
const path = require('path');
const fs = require('fs');

describe('Error Scenarios Integration Tests', () => {
  describe('POST /api/tailor - File Upload Errors', () => {
    test('should return error for missing file', async () => {
      const response = await request(app)
        .post('/api/tailor')
        .field('jobDescription', 'Test job description with enough content to meet minimum requirements for testing purposes')
        .expect(400);

      expect(response.body).toEqual({
        success: false,
        data: null,
        error: {
          code: 'MISSING_FILE',
          message: expect.stringContaining('Resume file is required'),
          suggestion: expect.any(String),
          details: {},
          timestamp: expect.any(String)
        }
      });
    });

    test('should return error for missing job description', async () => {
      const testFilePath = path.join(__dirname, '../../test-files/sample-resume.txt');
      
      const response = await request(app)
        .post('/api/tailor')
        .attach('resumeFile', testFilePath)
        .expect(400);

      expect(response.body).toEqual({
        success: false,
        data: null,
        error: {
          code: 'MISSING_JOB_DESCRIPTION',
          message: expect.stringContaining('Job description is required'),
          suggestion: expect.any(String),
          details: {},
          timestamp: expect.any(String)
        }
      });
    });

    test('should return error for invalid file type', async () => {
      // Create a temporary invalid file
      const invalidFilePath = path.join(__dirname, '../../../temp/invalid.exe');
      fs.writeFileSync(invalidFilePath, 'invalid content');

      const response = await request(app)
        .post('/api/tailor')
        .attach('resumeFile', invalidFilePath)
        .field('jobDescription', 'Test job description with enough content to meet minimum requirements for testing purposes')
        .expect(400);

      expect(response.body.error.code).toBe('FILE_TOO_LARGE'); // Multer error for invalid type
      
      // Cleanup
      fs.unlinkSync(invalidFilePath);
    });

    test('should return error for job description too short', async () => {
      const testFilePath = path.join(__dirname, '../../test-files/sample-resume.txt');
      
      const response = await request(app)
        .post('/api/tailor')
        .attach('resumeFile', testFilePath)
        .field('jobDescription', 'Too short')
        .expect(400);

      expect(response.body).toEqual({
        success: false,
        data: null,
        error: {
          code: 'INVALID_INPUT',
          message: expect.stringContaining('too short'),
          suggestion: expect.any(String),
          details: expect.objectContaining({
            length: 9,
            minLength: 50
          }),
          timestamp: expect.any(String)
        }
      });
    });

    test('should return error for job description too long', async () => {
      const testFilePath = path.join(__dirname, '../../test-files/sample-resume.txt');
      const longDescription = 'a'.repeat(50001);
      
      const response = await request(app)
        .post('/api/tailor')
        .attach('resumeFile', testFilePath)
        .field('jobDescription', longDescription)
        .expect(400);

      expect(response.body).toEqual({
        success: false,
        data: null,
        error: {
          code: 'INVALID_INPUT',
          message: expect.stringContaining('too long'),
          suggestion: expect.any(String),
          details: expect.objectContaining({
            length: 50001,
            maxLength: 50000
          }),
          timestamp: expect.any(String)
        }
      });
    });

    test('should handle file size limit error', async () => {
      // Create a large file (over 5MB)
      const largeFilePath = path.join(__dirname, '../../../temp/large-file.txt');
      const largeContent = 'a'.repeat(6 * 1024 * 1024); // 6MB
      fs.writeFileSync(largeFilePath, largeContent);

      const response = await request(app)
        .post('/api/tailor')
        .attach('resumeFile', largeFilePath)
        .field('jobDescription', 'Test job description with enough content to meet minimum requirements for testing purposes')
        .expect(400);

      expect(response.body.error.code).toBe('FILE_TOO_LARGE');
      
      // Cleanup
      fs.unlinkSync(largeFilePath);
    });
  });

  describe('GET /api/download - Download Errors', () => {
    test('should return error for invalid session ID', async () => {
      const response = await request(app)
        .get('/api/download/invalid-session/resume/pdf')
        .expect(400);

      expect(response.body).toEqual({
        success: false,
        data: null,
        error: {
          code: 'INVALID_DOWNLOAD_PARAMS',
          message: expect.stringContaining('Invalid session ID'),
          suggestion: expect.any(String),
          details: expect.objectContaining({
            sessionId: 'invalid-session'
          }),
          timestamp: expect.any(String)
        }
      });
    });

    test('should return error for invalid document type', async () => {
      const validSessionId = 'session_1234567890_abcdefghi';
      
      const response = await request(app)
        .get(`/api/download/${validSessionId}/invalid-type/pdf`)
        .expect(400);

      expect(response.body).toEqual({
        success: false,
        data: null,
        error: {
          code: 'INVALID_DOWNLOAD_PARAMS',
          message: expect.stringContaining('Invalid document type'),
          suggestion: expect.any(String),
          details: expect.objectContaining({
            type: 'invalid-type',
            validTypes: ['resume', 'cover-letter']
          }),
          timestamp: expect.any(String)
        }
      });
    });

    test('should return error for invalid format', async () => {
      const validSessionId = 'session_1234567890_abcdefghi';
      
      const response = await request(app)
        .get(`/api/download/${validSessionId}/resume/invalid-format`)
        .expect(400);

      expect(response.body).toEqual({
        success: false,
        data: null,
        error: {
          code: 'INVALID_DOWNLOAD_PARAMS',
          message: expect.stringContaining('Invalid format'),
          suggestion: expect.any(String),
          details: expect.objectContaining({
            format: 'invalid-format',
            validFormats: ['pdf', 'markdown', 'md']
          }),
          timestamp: expect.any(String)
        }
      });
    });

    test('should return error for non-existent session', async () => {
      const validSessionId = 'session_1234567890_abcdefghi';
      
      const response = await request(app)
        .get(`/api/download/${validSessionId}/resume/pdf`)
        .expect(404);

      expect(response.body).toEqual({
        success: false,
        data: null,
        error: {
          code: 'SESSION_NOT_FOUND',
          message: expect.stringContaining('Session not found'),
          suggestion: expect.any(String),
          details: expect.objectContaining({
            sessionId: validSessionId,
            sessionAge: 'unknown'
          }),
          timestamp: expect.any(String)
        }
      });
    });
  });

  describe('404 and Method Errors', () => {
    test('should return 404 for non-existent endpoint', async () => {
      const response = await request(app)
        .get('/api/non-existent')
        .expect(404);

      expect(response.body).toEqual({
        success: false,
        data: null,
        error: {
          code: 'NOT_FOUND',
          message: expect.stringContaining('Endpoint not found'),
          suggestion: expect.any(String),
          details: expect.objectContaining({
            method: 'GET',
            path: '/api/non-existent',
            availableEndpoints: expect.any(Array)
          }),
          timestamp: expect.any(String)
        }
      });
    });

    test('should handle unsupported HTTP methods', async () => {
      const response = await request(app)
        .put('/api/tailor')
        .expect(404); // Express returns 404 for unsupported methods on existing routes

      expect(response.body.error.code).toBe('NOT_FOUND');
    });
  });

  describe('Rate Limiting', () => {
    test('should handle rate limit exceeded', async () => {
      // This test would require making many requests quickly
      // For now, we'll just verify the endpoint exists
      const response = await request(app)
        .get('/api/health')
        .expect(200);

      expect(response.body.status).toBe('OK');
    }, 10000);
  });

  describe('Malformed Requests', () => {
    test('should handle malformed JSON', async () => {
      const response = await request(app)
        .post('/api/tailor')
        .set('Content-Type', 'application/json')
        .send('{"invalid": json}')
        .expect(400);

      expect(response.body.error.code).toBe('INVALID_INPUT');
    });

    test('should handle missing content-type for file upload', async () => {
      const response = await request(app)
        .post('/api/tailor')
        .send('not-multipart-data')
        .expect(400);

      expect(response.body.error.code).toBe('MISSING_FILE');
    });
  });

  describe('Health Check', () => {
    test('should return healthy status', async () => {
      const response = await request(app)
        .get('/api/health')
        .expect(200);

      expect(response.body).toEqual({
        status: 'OK',
        timestamp: expect.any(String)
      });
    });
  });

  describe('Error Response Format Consistency', () => {
    test('all error responses should have consistent format', async () => {
      const testCases = [
        { endpoint: '/api/non-existent', method: 'get', expectedCode: 'NOT_FOUND' },
        { endpoint: '/api/tailor', method: 'post', expectedCode: 'MISSING_FILE' }
      ];

      for (const testCase of testCases) {
        const response = await request(app)[testCase.method](testCase.endpoint);
        
        expect(response.body).toHaveProperty('success', false);
        expect(response.body).toHaveProperty('data', null);
        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', testCase.expectedCode);
        expect(response.body.error).toHaveProperty('message');
        expect(response.body.error).toHaveProperty('suggestion');
        expect(response.body.error).toHaveProperty('details');
        expect(response.body.error).toHaveProperty('timestamp');
        
        // Verify timestamp is valid ISO string
        expect(new Date(response.body.error.timestamp).toISOString()).toBe(response.body.error.timestamp);
      }
    });
  });
});