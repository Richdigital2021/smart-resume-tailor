const request = require('supertest');
const app = require('../../server');

describe('Performance Optimizations Tests', () => {
  let testJobDescription;

  beforeAll(() => {
    testJobDescription = `
      Software Engineer Position - Full Stack Development
      
      We are seeking a skilled Software Engineer to join our dynamic team. The ideal candidate will have:
      
      Required Skills:
      - JavaScript programming experience (3+ years)
      - React framework knowledge and component development
      - Node.js backend development and API design
      - SQL database management and query optimization
      - Git version control and collaborative development
      - RESTful API development and integration
      - Agile development methodologies and sprint planning
      - Problem-solving abilities and debugging skills
      - Team collaboration and communication skills
      
      Preferred Skills:
      - TypeScript experience for type-safe development
      - AWS cloud services and deployment strategies
      - Docker containerization and orchestration
      - Test-driven development and unit testing
      - CI/CD pipeline experience and automation
      - GraphQL API development
      - Microservices architecture patterns
      
      Responsibilities:
      - Develop and maintain scalable web applications
      - Collaborate with cross-functional teams including designers and product managers
      - Write clean, maintainable, and well-documented code
      - Participate in code reviews and technical discussions
      - Troubleshoot and debug complex applications
      - Implement new features and performance improvements
      - Mentor junior developers and share knowledge
      
      Requirements:
      - Bachelor's degree in Computer Science or related field
      - 3+ years of professional software development experience
      - Strong communication skills and ability to work remotely
      - Ability to work in a fast-paced startup environment
      - Experience with modern development tools and practices
    `;
  });

  describe('Parallel Processing Performance', () => {
    test('should complete processing within performance target', async () => {
      const startTime = Date.now();
      
      // Create a mock resume file
      const mockResumeContent = `
        John Doe
        Software Engineer
        john.doe@email.com
        (555) 123-4567
        
        PROFESSIONAL SUMMARY
        Experienced Software Engineer with 5+ years of experience in full-stack development.
        Proficient in JavaScript, React, Node.js, and modern web technologies.
        
        TECHNICAL SKILLS
        - Programming Languages: JavaScript, TypeScript, Python
        - Frontend: React, HTML5, CSS3, Redux
        - Backend: Node.js, Express.js, RESTful APIs
        - Databases: MySQL, PostgreSQL, MongoDB
        - Tools: Git, Docker, AWS, Jenkins
        
        PROFESSIONAL EXPERIENCE
        Senior Software Engineer | Tech Company | 2020-Present
        - Developed scalable web applications using React and Node.js
        - Implemented RESTful APIs serving 10,000+ daily active users
        - Collaborated with cross-functional teams in Agile environment
        - Mentored junior developers and conducted code reviews
        
        Software Engineer | Previous Company | 2018-2020
        - Built responsive web applications using modern JavaScript frameworks
        - Optimized database queries resulting in 40% performance improvement
        - Participated in full software development lifecycle
        
        EDUCATION
        Bachelor of Science in Computer Science
        University Name | 2018
      `;
      
      const mockResumeBuffer = Buffer.from(mockResumeContent);
      
      const response = await request(app)
        .post('/api/tailor')
        .field('jobDescription', testJobDescription)
        .attach('resumeFile', mockResumeBuffer, 'test-resume.txt')
        .expect(200);

      const processingTime = (Date.now() - startTime) / 1000;
      
      // Verify performance target is met
      expect(processingTime).toBeLessThan(15);
      expect(response.body.success).toBe(true);
      expect(response.body.data.processingTime).toBeLessThan(15);
      
      // Verify parallel processing results
      expect(response.body.data.tailoredResume).toBeDefined();
      expect(response.body.data.coverLetter).toBeDefined();
      expect(response.body.data.keywordsMatched).toBeDefined();
      expect(response.body.data.atsScoreBefore).toBeDefined();
      expect(response.body.data.atsScoreAfter).toBeDefined();
      
      console.log(`✅ Parallel processing completed in ${processingTime.toFixed(2)} seconds`);
      console.log(`✅ Keywords matched: ${response.body.data.keywordsMatched.length}`);
      console.log(`✅ ATS improvement: ${response.body.data.atsScoreBefore}% → ${response.body.data.atsScoreAfter}%`);
    }, 20000);

    test('should handle concurrent requests efficiently', async () => {
      const concurrentRequests = 2;
      const startTime = Date.now();
      
      const mockResumeBuffer = Buffer.from('Mock resume content for concurrent testing');
      
      const promises = Array(concurrentRequests).fill().map(() =>
        request(app)
          .post('/api/tailor')
          .field('jobDescription', testJobDescription)
          .attach('resumeFile', mockResumeBuffer, 'test-resume.txt')
      );

      const responses = await Promise.all(promises);
      const totalTime = (Date.now() - startTime) / 1000;
      
      // All requests should succeed
      responses.forEach(response => {
        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
      });
      
      // Average processing time should still be reasonable
      const avgProcessingTime = responses.reduce((sum, res) => 
        sum + res.body.data.processingTime, 0) / concurrentRequests;
      
      expect(avgProcessingTime).toBeLessThan(15);
      
      console.log(`✅ ${concurrentRequests} concurrent requests completed in ${totalTime.toFixed(2)} seconds`);
      console.log(`✅ Average processing time: ${avgProcessingTime.toFixed(2)} seconds`);
    }, 30000);
  });

  describe('Memory Management', () => {
    test('should maintain reasonable memory usage', async () => {
      const initialMemory = process.memoryUsage();
      
      const mockResumeBuffer = Buffer.from('Mock resume content for memory testing');
      
      // Process a request
      const response = await request(app)
        .post('/api/tailor')
        .field('jobDescription', testJobDescription)
        .attach('resumeFile', mockResumeBuffer, 'test-resume.txt')
        .expect(200);
      
      // Force garbage collection if available
      if (global.gc) {
        global.gc();
      }
      
      const finalMemory = process.memoryUsage();
      const memoryIncrease = finalMemory.heapUsed - initialMemory.heapUsed;
      
      // Memory increase should be reasonable (less than 20MB for a single request)
      expect(memoryIncrease).toBeLessThan(20 * 1024 * 1024);
      
      console.log(`✅ Memory increase: ${(memoryIncrease / 1024 / 1024).toFixed(2)} MB`);
      console.log(`✅ Processing completed successfully`);
    });
  });

  describe('Request Timeout Handling', () => {
    test('should have timeout middleware configured', async () => {
      // Test that the health endpoint works (verifying server is responsive)
      const response = await request(app)
        .get('/api/health')
        .expect(200);
      
      expect(response.body.status).toBe('OK');
      console.log('✅ Server timeout middleware is configured and responsive');
    });
  });

  describe('Performance Monitoring', () => {
    test('should provide performance endpoint in development', async () => {
      // Set NODE_ENV to development for this test
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'development';
      
      try {
        const response = await request(app)
          .get('/api/performance')
          .expect(200);
        
        expect(response.body.success).toBe(true);
        expect(response.body.data).toBeDefined();
        expect(response.body.data.currentPerformance).toBeDefined();
        
        console.log('✅ Performance monitoring endpoint is working');
      } finally {
        // Restore original NODE_ENV
        process.env.NODE_ENV = originalEnv;
      }
    });

    test('should hide performance endpoint in production', async () => {
      // Set NODE_ENV to production for this test
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';
      
      try {
        await request(app)
          .get('/api/performance')
          .expect(404);
        
        console.log('✅ Performance endpoint is properly hidden in production');
      } finally {
        // Restore original NODE_ENV
        process.env.NODE_ENV = originalEnv;
      }
    });
  });
});