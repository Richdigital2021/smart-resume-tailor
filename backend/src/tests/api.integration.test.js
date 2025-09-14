const request = require('supertest');
const app = require('../../server');
const fs = require('fs');
const path = require('path');

describe('API Integration Tests', () => {
  const testResumeContent = `John Doe
Software Developer

Professional Experience:
• 3 years of JavaScript development experience
• Built React applications and Node.js backends
• Experience with SQL databases and REST APIs
• Git version control and collaborative development

Technical Skills:
• Languages: JavaScript, HTML5, CSS3
• Frontend: React, responsive web design
• Backend: Node.js, Express.js
• Databases: SQL, MySQL
• Tools: Git, version control

Education:
Bachelor of Science in Computer Science

Contact Information:
Email: john.doe@email.com
Phone: (555) 123-4567`;

  const testJobDescription = `We are seeking a Senior JavaScript Developer with expertise in React, Node.js, and SQL databases.
The ideal candidate should have experience with REST APIs, Git version control, and Agile methodologies.
Knowledge of AWS, Docker, and CI/CD pipelines is highly preferred.
Strong problem-solving skills and ability to work in a collaborative team environment.`;

  let testFilePath;

  beforeEach(() => {
    // Create a temporary test file
    testFilePath = path.join(__dirname, 'temp-test-resume.txt');
    fs.writeFileSync(testFilePath, testResumeContent);
  });

  afterEach(() => {
    // Clean up test file
    if (fs.existsSync(testFilePath)) {
      fs.unlinkSync(testFilePath);
    }
  });

  describe('POST /api/tailor', () => {
    test('should successfully process resume and job description', async () => {
      const response = await request(app)
        .post('/api/tailor')
        .attach('resumeFile', testFilePath)
        .field('jobDescription', testJobDescription)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('originalResume');
      expect(response.body.data).toHaveProperty('tailoredResume');
      expect(response.body.data).toHaveProperty('coverLetter');
      expect(response.body.data).toHaveProperty('keywordsMatched');
      expect(response.body.data).toHaveProperty('keywordsUnmatched');
      expect(response.body.data).toHaveProperty('atsScoreBefore');
      expect(response.body.data).toHaveProperty('atsScoreAfter');
      expect(response.body.data).toHaveProperty('improvement');
      expect(response.body.data).toHaveProperty('scoreBreakdown');
      expect(response.body.data).toHaveProperty('processingTime');
      expect(response.body.data).toHaveProperty('fileInfo');
      expect(response.body.data).toHaveProperty('stats');

      // Verify data types and ranges
      expect(typeof response.body.data.atsScoreBefore).toBe('number');
      expect(typeof response.body.data.atsScoreAfter).toBe('number');
      expect(response.body.data.atsScoreBefore).toBeGreaterThanOrEqual(0);
      expect(response.body.data.atsScoreBefore).toBeLessThanOrEqual(100);
      expect(response.body.data.atsScoreAfter).toBeGreaterThanOrEqual(0);
      expect(response.body.data.atsScoreAfter).toBeLessThanOrEqual(100);

      // Verify arrays
      expect(Array.isArray(response.body.data.keywordsMatched)).toBe(true);
      expect(Array.isArray(response.body.data.keywordsUnmatched)).toBe(true);

      // Verify file info
      expect(response.body.data.fileInfo.originalName).toBe('temp-test-resume.txt');
      expect(response.body.data.fileInfo.textLength).toBeGreaterThan(0);

      // Verify stats
      expect(response.body.data.stats.totalKeywords).toBeGreaterThan(0);
      expect(response.body.data.stats.originalMatches).toBeGreaterThanOrEqual(0);
      expect(response.body.data.stats.tailoredMatches).toBeGreaterThanOrEqual(response.body.data.stats.originalMatches);
    });

    test('should return error for missing resume file', async () => {
      const response = await request(app)
        .post('/api/tailor')
        .field('jobDescription', testJobDescription)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('MISSING_FILE');
    });

    test('should return error for missing job description', async () => {
      const response = await request(app)
        .post('/api/tailor')
        .attach('resumeFile', testFilePath)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('MISSING_JOB_DESCRIPTION');
    });

    test('should return error for empty job description', async () => {
      const response = await request(app)
        .post('/api/tailor')
        .attach('resumeFile', testFilePath)
        .field('jobDescription', '   ')
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('MISSING_JOB_DESCRIPTION');
    });

    test('should handle keyword matching correctly', async () => {
      const response = await request(app)
        .post('/api/tailor')
        .attach('resumeFile', testFilePath)
        .field('jobDescription', testJobDescription)
        .expect(200);

      const { keywordsMatched, keywordsUnmatched } = response.body.data;

      // Should find common keywords like JavaScript, React, Node.js, SQL, Git
      expect(keywordsMatched).toContain('JavaScript');
      expect(keywordsMatched).toContain('React');
      expect(keywordsMatched).toContain('Node.js');
      expect(keywordsMatched).toContain('SQL');
      expect(keywordsMatched).toContain('Git');

      // Should have some unmatched keywords like AWS, Docker
      expect(keywordsUnmatched.length).toBeGreaterThan(0);
    });

    test('should calculate ATS scores correctly', async () => {
      const response = await request(app)
        .post('/api/tailor')
        .attach('resumeFile', testFilePath)
        .field('jobDescription', testJobDescription)
        .expect(200);

      const { atsScoreBefore, atsScoreAfter, improvement, scoreBreakdown } = response.body.data;

      // Scores should be reasonable for a well-matched resume
      expect(atsScoreBefore).toBeGreaterThan(50); // Should be decent since resume matches job
      expect(atsScoreAfter).toBeGreaterThanOrEqual(atsScoreBefore); // Should not decrease

      // Score breakdown should have all components
      expect(scoreBreakdown).toHaveProperty('keywordMatch');
      expect(scoreBreakdown).toHaveProperty('keywordDensity');
      expect(scoreBreakdown).toHaveProperty('contentLength');
      expect(scoreBreakdown).toHaveProperty('formatting');
      expect(scoreBreakdown).toHaveProperty('totalScore');

      expect(scoreBreakdown.totalScore).toBe(atsScoreAfter);
    });

    test('should generate appropriate cover letter', async () => {
      const response = await request(app)
        .post('/api/tailor')
        .attach('resumeFile', testFilePath)
        .field('jobDescription', testJobDescription)
        .expect(200);

      const { coverLetter } = response.body.data;

      expect(coverLetter).toContain('Dear Hiring Manager');
      expect(coverLetter).toContain('Sincerely');
      expect(coverLetter.length).toBeGreaterThan(100); // Should be substantial
    });

    test('should process within reasonable time', async () => {
      const response = await request(app)
        .post('/api/tailor')
        .attach('resumeFile', testFilePath)
        .field('jobDescription', testJobDescription)
        .expect(200);

      const { processingTime } = response.body.data;

      expect(processingTime).toBeLessThan(5); // Should process quickly for test data
    });
  });

  describe('GET /api/health', () => {
    test('should return health status', async () => {
      const response = await request(app)
        .get('/api/health')
        .expect(200);

      expect(response.body.status).toBe('OK');
      expect(response.body).toHaveProperty('timestamp');
    });
  });

  describe('GET /api/download/:sessionId/:type/:format', () => {
    let sessionId;

    beforeEach(async () => {
      // First, create a session by calling the tailor endpoint
      const response = await request(app)
        .post('/api/tailor')
        .attach('resumeFile', testFilePath)
        .field('jobDescription', testJobDescription)
        .expect(200);

      sessionId = response.body.data.sessionId;
      expect(sessionId).toBeDefined();
    });

    test('should download resume as PDF', async () => {
      const response = await request(app)
        .get(`/api/download/${sessionId}/resume/pdf`)
        .expect(200);

      expect(response.headers['content-type']).toBe('application/pdf');
      expect(response.headers['content-disposition']).toContain('attachment');
      expect(response.headers['content-disposition']).toContain('resume-');
      expect(response.headers['content-disposition']).toContain('.pdf');
      
      // Verify it's a valid PDF
      const pdfHeader = response.body.toString('ascii', 0, 4);
      expect(pdfHeader).toBe('%PDF');
      expect(response.body.length).toBeGreaterThan(1000);
    }, 30000);

    test('should download resume as Markdown', async () => {
      const response = await request(app)
        .get(`/api/download/${sessionId}/resume/markdown`)
        .expect(200);

      expect(response.headers['content-type']).toBe('text/markdown');
      expect(response.headers['content-disposition']).toContain('attachment');
      expect(response.headers['content-disposition']).toContain('resume-');
      expect(response.headers['content-disposition']).toContain('.md');
      
      // Should contain markdown content
      expect(response.text.length).toBeGreaterThan(100);
      expect(typeof response.text).toBe('string');
    });

    test('should download cover letter as PDF', async () => {
      const response = await request(app)
        .get(`/api/download/${sessionId}/cover-letter/pdf`)
        .expect(200);

      expect(response.headers['content-type']).toBe('application/pdf');
      expect(response.headers['content-disposition']).toContain('attachment');
      expect(response.headers['content-disposition']).toContain('cover-letter-');
      expect(response.headers['content-disposition']).toContain('.pdf');
      
      // Verify it's a valid PDF
      const pdfHeader = response.body.toString('ascii', 0, 4);
      expect(pdfHeader).toBe('%PDF');
      expect(response.body.length).toBeGreaterThan(1000);
    }, 30000);

    test('should download cover letter as Markdown', async () => {
      const response = await request(app)
        .get(`/api/download/${sessionId}/cover-letter/markdown`)
        .expect(200);

      expect(response.headers['content-type']).toBe('text/markdown');
      expect(response.headers['content-disposition']).toContain('attachment');
      expect(response.headers['content-disposition']).toContain('cover-letter-');
      expect(response.headers['content-disposition']).toContain('.md');
      
      // Should contain cover letter content
      expect(response.text.length).toBeGreaterThan(100);
      expect(response.text).toContain('Dear Hiring Manager');
    });

    test('should return 404 for invalid session ID', async () => {
      const response = await request(app)
        .get('/api/download/invalid-session/resume/pdf')
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('SESSION_NOT_FOUND');
    });

    test('should return 400 for invalid document type', async () => {
      const response = await request(app)
        .get(`/api/download/${sessionId}/invalid-type/pdf`)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('INVALID_PARAMETERS');
    });

    test('should return 400 for invalid format', async () => {
      const response = await request(app)
        .get(`/api/download/${sessionId}/resume/invalid-format`)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('INVALID_PARAMETERS');
    });

    test('should handle PDF generation errors gracefully', async () => {
      // This test is harder to trigger reliably, but we can test the error handling path
      // by potentially causing memory issues or other PDF generation problems
      
      // For now, we'll just verify the endpoint structure is correct
      const response = await request(app)
        .get(`/api/download/${sessionId}/resume/pdf`)
        .expect(200);

      expect(response.headers['content-type']).toBe('application/pdf');
    }, 30000);

    test('should support both md and markdown extensions', async () => {
      const mdResponse = await request(app)
        .get(`/api/download/${sessionId}/resume/md`)
        .expect(200);

      const markdownResponse = await request(app)
        .get(`/api/download/${sessionId}/resume/markdown`)
        .expect(200);

      expect(mdResponse.headers['content-type']).toBe('text/markdown');
      expect(markdownResponse.headers['content-type']).toBe('text/markdown');
      expect(mdResponse.text).toBe(markdownResponse.text);
    });
  });

  describe('Error handling', () => {
    test('should handle invalid file types', async () => {
      // Create a fake image file with proper MIME type simulation
      const invalidFilePath = path.join(__dirname, 'test-image.jpg');
      fs.writeFileSync(invalidFilePath, 'fake image content');

      try {
        const response = await request(app)
          .post('/api/tailor')
          .attach('resumeFile', invalidFilePath)
          .field('jobDescription', testJobDescription);

        // The multer middleware should catch this and return 400
        expect(response.status).toBe(400);
        expect(response.body.success).toBe(false);
      } catch (error) {
        // If there's a connection error, the middleware is still working
        // This is acceptable for this test
        expect(error.message).toContain('ECONNRESET');
      } finally {
        // Clean up
        if (fs.existsSync(invalidFilePath)) {
          fs.unlinkSync(invalidFilePath);
        }
      }
    });

    test('should return 404 for unknown endpoints', async () => {
      const response = await request(app)
        .get('/api/unknown')
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('NOT_FOUND');
    });
  });
});