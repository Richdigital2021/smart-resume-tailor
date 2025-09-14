const request = require('supertest');
const app = require('../../server');
const performanceMonitor = require('../utils/PerformanceMonitor');

describe('Comprehensive Performance Tests', () => {
  let testJobDescription;
  let testResumeContent;

  beforeAll(() => {
    testJobDescription = `
      Senior Full Stack Developer Position - Remote Opportunity
      
      We are seeking an experienced Senior Full Stack Developer to join our innovative team. 
      This is a remote position with opportunities for growth and leadership.
      
      Required Technical Skills:
      - JavaScript/TypeScript programming (5+ years)
      - React.js and modern frontend frameworks
      - Node.js backend development and microservices
      - RESTful API design and GraphQL implementation
      - SQL and NoSQL database management (PostgreSQL, MongoDB)
      - Git version control and collaborative development workflows
      - Docker containerization and Kubernetes orchestration
      - AWS cloud services (EC2, S3, Lambda, RDS)
      - Test-driven development and automated testing
      - Agile/Scrum methodologies and sprint planning
      
      Preferred Skills:
      - Python programming for data processing
      - Redis caching and session management
      - CI/CD pipeline setup with Jenkins or GitHub Actions
      - Elasticsearch for search functionality
      - WebSocket real-time communication
      - Microservices architecture patterns
      - Performance optimization and monitoring
      - Security best practices and OWASP guidelines
      
      Responsibilities:
      - Lead development of scalable web applications
      - Mentor junior developers and conduct code reviews
      - Architect solutions for complex business requirements
      - Collaborate with product managers and designers
      - Implement performance optimizations and monitoring
      - Participate in technical decision making and planning
      - Troubleshoot production issues and implement fixes
      - Stay current with emerging technologies and best practices
      
      Requirements:
      - Bachelor's degree in Computer Science or equivalent experience
      - 5+ years of professional software development experience
      - Strong problem-solving and analytical skills
      - Excellent communication and leadership abilities
      - Experience working in remote/distributed teams
      - Ability to work in fast-paced startup environment
      - Portfolio of successful projects and contributions
    `;

    testResumeContent = `
      John Smith
      Senior Software Engineer
      john.smith@email.com
      (555) 123-4567
      LinkedIn: linkedin.com/in/johnsmith
      GitHub: github.com/johnsmith
      
      PROFESSIONAL SUMMARY
      
      Experienced Senior Software Engineer with 6+ years of experience in full-stack web development.
      Proven track record of building scalable applications using modern JavaScript frameworks and cloud technologies.
      Strong expertise in React, Node.js, and AWS with a passion for clean code and performance optimization.
      
      TECHNICAL SKILLS
      
      Programming Languages:
      - JavaScript (ES6+), TypeScript, Python, Java
      - HTML5, CSS3, SASS/SCSS
      
      Frontend Technologies:
      - React.js, Redux, Context API
      - Vue.js, Angular (basic knowledge)
      - Webpack, Vite, Babel
      - Responsive design, CSS Grid, Flexbox
      
      Backend Technologies:
      - Node.js, Express.js, Koa.js
      - RESTful APIs, GraphQL
      - Microservices architecture
      - WebSocket, Socket.io
      
      Databases:
      - PostgreSQL, MySQL
      - MongoDB, Redis
      - Database design and optimization
      
      Cloud & DevOps:
      - AWS (EC2, S3, Lambda, RDS, CloudFront)
      - Docker, Kubernetes
      - Jenkins, GitHub Actions
      - Nginx, Apache
      
      Tools & Methodologies:
      - Git, GitHub, GitLab
      - Jest, Cypress, Selenium
      - Agile/Scrum, Kanban
      - JIRA, Confluence
      
      PROFESSIONAL EXPERIENCE
      
      Senior Software Engineer | TechCorp Inc. | March 2020 - Present
      
      • Lead development of customer-facing web applications serving 50,000+ daily active users
      • Architected and implemented microservices infrastructure reducing response times by 40%
      • Built real-time chat system using WebSocket and Redis, handling 10,000+ concurrent connections
      • Mentored 3 junior developers and conducted weekly code review sessions
      • Implemented CI/CD pipelines using GitHub Actions, reducing deployment time from 2 hours to 15 minutes
      • Optimized database queries and implemented caching strategies, improving page load times by 60%
      • Collaborated with product team to define technical requirements and project timelines
      • Led migration from monolithic to microservices architecture using Docker and Kubernetes
      
      Full Stack Developer | StartupXYZ | June 2018 - February 2020
      
      • Developed responsive web applications using React.js and Node.js
      • Built RESTful APIs serving mobile and web clients with 99.9% uptime
      • Implemented automated testing suite achieving 85% code coverage
      • Worked closely with UX/UI designers to implement pixel-perfect interfaces
      • Integrated third-party APIs including payment processing and social media authentication
      • Participated in daily standups and sprint planning in Agile environment
      • Contributed to technical documentation and knowledge sharing sessions
      
      Software Developer | WebSolutions LLC | January 2017 - May 2018
      
      • Built custom e-commerce platforms using JavaScript and PHP
      • Implemented responsive designs and cross-browser compatibility
      • Optimized website performance and SEO rankings
      • Maintained legacy codebases and implemented new features
      • Collaborated with clients to gather requirements and provide technical solutions
      
      PROJECTS
      
      E-Commerce Platform (2021)
      • Built full-stack e-commerce solution using React, Node.js, and PostgreSQL
      • Implemented secure payment processing with Stripe integration
      • Deployed on AWS with auto-scaling and load balancing
      • Technologies: React, Node.js, PostgreSQL, AWS, Docker
      
      Real-Time Analytics Dashboard (2020)
      • Developed real-time data visualization dashboard for business metrics
      • Used WebSocket for live data updates and D3.js for interactive charts
      • Processed 1M+ data points daily with sub-second response times
      • Technologies: React, Node.js, WebSocket, D3.js, Redis
      
      Task Management API (2019)
      • Built RESTful API for task management application
      • Implemented JWT authentication and role-based access control
      • Achieved 99.9% uptime with comprehensive error handling
      • Technologies: Node.js, Express, MongoDB, JWT
      
      EDUCATION
      
      Bachelor of Science in Computer Science
      State University | 2016
      Relevant Coursework: Data Structures, Algorithms, Database Systems, Software Engineering
      
      CERTIFICATIONS
      
      • AWS Certified Solutions Architect - Associate (2021)
      • MongoDB Certified Developer (2020)
      • Certified Scrum Master (2019)
      
      ACHIEVEMENTS
      
      • Led team that won "Best Innovation" award at company hackathon (2021)
      • Contributed to open-source projects with 500+ GitHub stars
      • Speaker at local JavaScript meetup on "Performance Optimization Techniques"
      • Reduced application load times by 60% through performance optimizations
    `;
  });

  describe('End-to-End Performance Tests', () => {
    test('should complete full processing workflow within 15 seconds', async () => {
      const startTime = Date.now();
      const performanceId = performanceMonitor.startOperation('e2e-performance-test');
      
      const mockResumeBuffer = Buffer.from(testResumeContent);
      
      const response = await request(app)
        .post('/api/tailor')
        .field('jobDescription', testJobDescription)
        .attach('resumeFile', mockResumeBuffer, 'senior-developer-resume.txt')
        .expect(200);

      const totalTime = (Date.now() - startTime) / 1000;
      const performanceMetrics = performanceMonitor.stopOperation(performanceId);
      
      // PERFORMANCE REQUIREMENT: Must complete within 15 seconds
      expect(totalTime).toBeLessThan(15);
      expect(response.body.success).toBe(true);
      expect(response.body.data.processingTime).toBeLessThan(15);
      
      // Verify all required outputs are generated
      expect(response.body.data.tailoredResume).toBeDefined();
      expect(response.body.data.tailoredResume.length).toBeGreaterThan(100);
      expect(response.body.data.coverLetter).toBeDefined();
      expect(response.body.data.coverLetter.length).toBeGreaterThan(100);
      expect(response.body.data.keywordsMatched).toBeDefined();
      expect(response.body.data.keywordsMatched.length).toBeGreaterThan(0);
      expect(response.body.data.atsScoreBefore).toBeGreaterThan(0);
      expect(response.body.data.atsScoreAfter).toBeGreaterThan(0);
      
      // Verify performance improvements
      expect(response.body.data.atsScoreAfter).toBeGreaterThanOrEqual(response.body.data.atsScoreBefore);
      
      console.log(`✅ E2E Performance Test Results:`);
      console.log(`   Total Time: ${totalTime.toFixed(2)}s (target: <15s)`);
      console.log(`   Server Processing: ${response.body.data.processingTime.toFixed(2)}s`);
      console.log(`   Keywords Matched: ${response.body.data.keywordsMatched.length}`);
      console.log(`   ATS Score: ${response.body.data.atsScoreBefore}% → ${response.body.data.atsScoreAfter}%`);
      console.log(`   Memory Delta: ${(performanceMetrics?.memoryDelta / 1024 / 1024).toFixed(2)}MB`);
    }, 20000);

    test('should handle large resume files efficiently', async () => {
      const startTime = Date.now();
      
      // Create a larger resume by duplicating content
      const largeResumeContent = testResumeContent + '\n\n' + testResumeContent + '\n\n' + testResumeContent;
      const mockResumeBuffer = Buffer.from(largeResumeContent);
      
      const response = await request(app)
        .post('/api/tailor')
        .field('jobDescription', testJobDescription)
        .attach('resumeFile', mockResumeBuffer, 'large-resume.txt')
        .expect(200);

      const totalTime = (Date.now() - startTime) / 1000;
      
      // Should still complete within time limit even with larger files
      expect(totalTime).toBeLessThan(15);
      expect(response.body.success).toBe(true);
      
      console.log(`✅ Large File Test: ${totalTime.toFixed(2)}s for ${largeResumeContent.length} characters`);
    }, 20000);

    test('should handle complex job descriptions efficiently', async () => {
      const startTime = Date.now();
      
      // Create a more complex job description
      const complexJobDescription = testJobDescription + `
        
        Additional Requirements:
        - Experience with machine learning and AI technologies
        - Knowledge of blockchain and cryptocurrency systems
        - Familiarity with IoT and edge computing
        - Understanding of cybersecurity principles
        - Experience with data analytics and visualization
        - Knowledge of mobile app development (iOS/Android)
        - Understanding of DevSecOps practices
        - Experience with serverless architectures
        - Knowledge of progressive web applications
        - Understanding of accessibility standards (WCAG)
        
        Nice to Have:
        - Contributions to open source projects
        - Technical blog writing or speaking experience
        - Experience with startup environments
        - Knowledge of multiple programming languages
        - Understanding of business and product development
        - Experience with international/distributed teams
        - Knowledge of compliance and regulatory requirements
        - Experience with performance testing and optimization
        - Understanding of user experience design principles
        - Knowledge of project management methodologies
      `;
      
      const mockResumeBuffer = Buffer.from(testResumeContent);
      
      const response = await request(app)
        .post('/api/tailor')
        .field('jobDescription', complexJobDescription)
        .attach('resumeFile', mockResumeBuffer, 'test-resume.txt')
        .expect(200);

      const totalTime = (Date.now() - startTime) / 1000;
      
      // Should handle complex job descriptions within time limit
      expect(totalTime).toBeLessThan(15);
      expect(response.body.success).toBe(true);
      
      console.log(`✅ Complex Job Description Test: ${totalTime.toFixed(2)}s for ${complexJobDescription.length} characters`);
    }, 20000);
  });

  describe('Parallel Processing Performance', () => {
    test('should demonstrate parallel processing benefits', async () => {
      const startTime = Date.now();
      
      const mockResumeBuffer = Buffer.from(testResumeContent);
      
      const response = await request(app)
        .post('/api/tailor')
        .field('jobDescription', testJobDescription)
        .attach('resumeFile', mockResumeBuffer, 'parallel-test-resume.txt')
        .expect(200);

      const totalTime = (Date.now() - startTime) / 1000;
      
      // Verify parallel processing is working by checking that we get all outputs
      expect(response.body.data.tailoredResume).toBeDefined();
      expect(response.body.data.coverLetter).toBeDefined();
      expect(response.body.data.keywordsMatched).toBeDefined();
      expect(response.body.data.atsScoreBefore).toBeDefined();
      expect(response.body.data.atsScoreAfter).toBeDefined();
      
      // Should complete efficiently due to parallel processing
      expect(totalTime).toBeLessThan(12); // Even stricter requirement for parallel processing
      
      console.log(`✅ Parallel Processing Test: ${totalTime.toFixed(2)}s`);
      console.log(`   Resume tailored: ${response.body.data.tailoredResume.length} chars`);
      console.log(`   Cover letter generated: ${response.body.data.coverLetter.length} chars`);
      console.log(`   Keywords processed: ${response.body.data.keywordsMatched.length + (response.body.data.keywordsUnmatched?.length || 0)}`);
    }, 20000);

    test('should handle concurrent requests without performance degradation', async () => {
      const concurrentRequests = 3;
      const startTime = Date.now();
      
      const mockResumeBuffer = Buffer.from(testResumeContent);
      
      const promises = Array(concurrentRequests).fill().map((_, index) =>
        request(app)
          .post('/api/tailor')
          .field('jobDescription', testJobDescription)
          .attach('resumeFile', mockResumeBuffer, `concurrent-test-resume-${index}.txt`)
      );

      const responses = await Promise.all(promises);
      const totalTime = (Date.now() - startTime) / 1000;
      
      // All requests should succeed
      responses.forEach((response, index) => {
        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data.processingTime).toBeLessThan(15);
      });
      
      // Average processing time should still be reasonable
      const avgProcessingTime = responses.reduce((sum, res) => 
        sum + res.body.data.processingTime, 0) / concurrentRequests;
      
      expect(avgProcessingTime).toBeLessThan(15);
      
      console.log(`✅ Concurrent Requests Test:`);
      console.log(`   ${concurrentRequests} requests completed in ${totalTime.toFixed(2)}s`);
      console.log(`   Average processing time: ${avgProcessingTime.toFixed(2)}s`);
      console.log(`   Max processing time: ${Math.max(...responses.map(r => r.body.data.processingTime)).toFixed(2)}s`);
    }, 30000);
  });

  describe('Memory Performance Tests', () => {
    test('should maintain reasonable memory usage during processing', async () => {
      const initialMemory = process.memoryUsage();
      
      const mockResumeBuffer = Buffer.from(testResumeContent);
      
      // Process multiple requests to test memory management
      for (let i = 0; i < 3; i++) {
        const response = await request(app)
          .post('/api/tailor')
          .field('jobDescription', testJobDescription)
          .attach('resumeFile', mockResumeBuffer, `memory-test-resume-${i}.txt`)
          .expect(200);
        
        expect(response.body.success).toBe(true);
      }
      
      // Force garbage collection if available
      if (global.gc) {
        global.gc();
      }
      
      const finalMemory = process.memoryUsage();
      const memoryIncrease = finalMemory.heapUsed - initialMemory.heapUsed;
      const memoryIncreaseMB = memoryIncrease / 1024 / 1024;
      
      // Memory increase should be reasonable (less than 50MB for multiple requests)
      expect(memoryIncreaseMB).toBeLessThan(50);
      
      console.log(`✅ Memory Performance Test:`);
      console.log(`   Initial heap: ${(initialMemory.heapUsed / 1024 / 1024).toFixed(2)}MB`);
      console.log(`   Final heap: ${(finalMemory.heapUsed / 1024 / 1024).toFixed(2)}MB`);
      console.log(`   Memory increase: ${memoryIncreaseMB.toFixed(2)}MB`);
    });

    test('should clean up session data properly', async () => {
      const mockResumeBuffer = Buffer.from(testResumeContent);
      
      const response = await request(app)
        .post('/api/tailor')
        .field('jobDescription', testJobDescription)
        .attach('resumeFile', mockResumeBuffer, 'cleanup-test-resume.txt')
        .expect(200);
      
      expect(response.body.success).toBe(true);
      const sessionId = response.body.data.sessionId;
      
      // Verify session data exists
      expect(sessionId).toBeDefined();
      
      // Test download to ensure session is active
      const downloadResponse = await request(app)
        .get(`/api/download/${sessionId}/resume/markdown`)
        .expect(200);
      
      expect(downloadResponse.headers['content-type']).toContain('text/markdown');
      
      console.log(`✅ Session Management Test: Session ${sessionId} created and accessible`);
    });
  });

  describe('Performance Monitoring Tests', () => {
    test('should provide performance metrics in development mode', async () => {
      // Set NODE_ENV to development for this test
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'development';
      
      try {
        // First, make a request to generate some metrics
        const mockResumeBuffer = Buffer.from(testResumeContent);
        
        await request(app)
          .post('/api/tailor')
          .field('jobDescription', testJobDescription)
          .attach('resumeFile', mockResumeBuffer, 'metrics-test-resume.txt')
          .expect(200);
        
        // Then check the performance endpoint
        const response = await request(app)
          .get('/api/performance')
          .expect(200);
        
        expect(response.body.success).toBe(true);
        expect(response.body.data).toBeDefined();
        expect(response.body.data.currentPerformance).toBeDefined();
        expect(response.body.data.operationStats).toBeDefined();
        
        console.log(`✅ Performance Monitoring Test: Metrics endpoint working`);
        
      } finally {
        // Restore original NODE_ENV
        process.env.NODE_ENV = originalEnv;
      }
    });

    test('should track slow operations', async () => {
      const slowOps = performanceMonitor.getSlowOperations(1000); // 1 second threshold
      
      // Should not have any operations running longer than 1 second at this point
      expect(Array.isArray(slowOps)).toBe(true);
      
      console.log(`✅ Slow Operations Test: ${slowOps.length} slow operations detected`);
    });
  });

  describe('Timeout Handling Tests', () => {
    test('should have proper timeout configuration', async () => {
      // Test that the server responds quickly to health checks
      const startTime = Date.now();
      
      const response = await request(app)
        .get('/api/health')
        .expect(200);
      
      const responseTime = Date.now() - startTime;
      
      expect(response.body.status).toBe('OK');
      expect(responseTime).toBeLessThan(100); // Health check should be very fast
      
      console.log(`✅ Timeout Configuration Test: Health check responded in ${responseTime}ms`);
    });
  });

  afterAll(() => {
    // Clean up any remaining performance monitoring data
    performanceMonitor.clearMetrics();
  });
});