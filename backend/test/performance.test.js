const request = require('supertest');
const app = require('../server');
const fs = require('fs');
const path = require('path');
const performanceMonitor = require('../src/utils/PerformanceMonitor');

describe('Performance Tests', () => {
  let server;
  
  beforeAll(() => {
    // Start server for testing
    server = app.listen(0); // Use random port
  });
  
  afterAll((done) => {
    server.close(done);
  });

  beforeEach(() => {
    // Clear performance metrics before each test
    performanceMonitor.clearMetrics();
  });

  describe('API Performance Requirements', () => {
    test('should process resume tailoring within 15 seconds', async () => {
      const startTime = Date.now();
      
      // Create test resume file
      const testResume = `
John Doe
Software Engineer

EXPERIENCE
Senior Software Engineer at Tech Corp (2020-2023)
• Developed web applications using JavaScript and React
• Implemented REST APIs using Node.js and Express
• Worked with SQL databases and MongoDB
• Collaborated with cross-functional teams

Software Developer at StartupCo (2018-2020)
• Built responsive web interfaces using HTML, CSS, JavaScript
• Integrated third-party APIs and services
• Participated in agile development processes
• Mentored junior developers

SKILLS
• Programming Languages: JavaScript, Python, Java
• Frameworks: React, Node.js, Express, Django
• Databases: MySQL, PostgreSQL, MongoDB
• Tools: Git, Docker, AWS, Jenkins

EDUCATION
Bachelor of Science in Computer Science
University of Technology (2014-2018)
      `;

      const jobDescription = `
We are seeking a Senior Full Stack Developer to join our growing team. 

REQUIREMENTS:
• 5+ years of experience in web development
• Strong proficiency in JavaScript, React, and Node.js
• Experience with SQL and NoSQL databases
• Knowledge of cloud platforms (AWS, Azure, or GCP)
• Familiarity with containerization (Docker, Kubernetes)
• Experience with CI/CD pipelines
• Strong problem-solving skills and attention to detail
• Excellent communication and teamwork abilities

RESPONSIBILITIES:
• Design and develop scalable web applications
• Collaborate with product managers and designers
• Implement automated testing and deployment processes
• Mentor junior developers and conduct code reviews
• Participate in architectural decisions and technical planning

PREFERRED QUALIFICATIONS:
• Experience with microservices architecture
• Knowledge of GraphQL and REST API design
• Familiarity with monitoring and logging tools
• Experience with agile development methodologies
• Bachelor's degree in Computer Science or related field
      `;

      const response = await request(app)
        .post('/api/tailor')
        .field('jobDescription', jobDescription)
        .attach('resumeFile', Buffer.from(testResume), 'test-resume.txt')
        .expect(200);

      const processingTime = (Date.now() - startTime) / 1000;
      
      // PERFORMANCE REQUIREMENT: Must complete within 15 seconds
      expect(processingTime).toBeLessThan(15);
      expect(response.body.success).toBe(true);
      expect(response.body.data.processingTime).toBeLessThan(15);
      
      console.log(`✅ Processing completed in ${processingTime.toFixed(2)} seconds`);
    }, 20000); // 20 second timeout for the test itself

    test('should handle multiple concurrent requests efficiently', async () => {
      const concurrentRequests = 3;
      const testResume = 'John Doe\nSoftware Engineer\n\nExperience with JavaScript, React, Node.js';
      const jobDescription = 'Looking for a JavaScript developer with React and Node.js experience';
      
      const startTime = Date.now();
      
      // Create multiple concurrent requests
      const requests = Array(concurrentRequests).fill().map(() => 
        request(app)
          .post('/api/tailor')
          .field('jobDescription', jobDescription)
          .attach('resumeFile', Buffer.from(testResume), 'test-resume.txt')
      );
      
      const responses = await Promise.all(requests);
      const totalTime = (Date.now() - startTime) / 1000;
      
      // All requests should succeed
      responses.forEach(response => {
        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
      });
      
      // Total time should be reasonable (not much more than single request)
      expect(totalTime).toBeLessThan(25); // Allow some overhead for concurrent processing
      
      console.log(`✅ ${concurrentRequests} concurrent requests completed in ${totalTime.toFixed(2)} seconds`);
    }, 30000);

    test('should handle large resume files efficiently', async () => {
      // Create a larger resume file (around 50KB)
      const largeResume = `
John Doe
Senior Software Engineer
Email: john.doe@email.com
Phone: (555) 123-4567

PROFESSIONAL SUMMARY
Experienced software engineer with 8+ years of expertise in full-stack web development, 
cloud architecture, and team leadership. Proven track record of delivering scalable 
applications and leading cross-functional teams to success.

TECHNICAL SKILLS
Programming Languages: JavaScript, TypeScript, Python, Java, C#, Go, Rust
Frontend Technologies: React, Vue.js, Angular, HTML5, CSS3, SASS, Bootstrap, Tailwind CSS
Backend Technologies: Node.js, Express, Django, Flask, Spring Boot, .NET Core
Databases: PostgreSQL, MySQL, MongoDB, Redis, Elasticsearch, DynamoDB
Cloud Platforms: AWS (EC2, S3, Lambda, RDS, CloudFormation), Azure, Google Cloud Platform
DevOps Tools: Docker, Kubernetes, Jenkins, GitLab CI, GitHub Actions, Terraform
Testing: Jest, Mocha, Cypress, Selenium, JUnit, PyTest
Other Tools: Git, Webpack, Babel, ESLint, Prettier, Jira, Confluence

PROFESSIONAL EXPERIENCE

Senior Software Engineer | TechCorp Inc. | 2020 - Present
• Led development of microservices architecture serving 1M+ daily active users
• Implemented CI/CD pipelines reducing deployment time by 75%
• Mentored team of 5 junior developers and conducted technical interviews
• Designed and built real-time analytics dashboard using React and WebSocket
• Optimized database queries resulting in 40% performance improvement
• Collaborated with product managers to define technical requirements
• Established coding standards and best practices for the engineering team
• Implemented automated testing strategies achieving 90% code coverage

Full Stack Developer | StartupCo | 2018 - 2020
• Developed responsive web applications using React and Node.js
• Built RESTful APIs handling 10,000+ requests per minute
• Integrated payment processing systems (Stripe, PayPal)
• Implemented user authentication and authorization systems
• Worked with AWS services including EC2, S3, and RDS
• Participated in agile development processes and sprint planning
• Collaborated with UX/UI designers to implement pixel-perfect interfaces
• Optimized application performance and reduced load times by 50%

Software Developer | WebSolutions LLC | 2016 - 2018
• Created custom web applications for small to medium businesses
• Developed e-commerce platforms with shopping cart functionality
• Implemented content management systems using PHP and MySQL
• Provided technical support and maintenance for existing applications
• Worked directly with clients to gather requirements and provide solutions
• Built responsive websites compatible with all major browsers
• Integrated third-party APIs and services for enhanced functionality

PROJECTS

E-Commerce Platform (2022)
• Built scalable e-commerce platform handling $1M+ in monthly transactions
• Technologies: React, Node.js, PostgreSQL, Redis, AWS
• Features: Real-time inventory management, payment processing, order tracking
• Achieved 99.9% uptime and sub-200ms response times

Real-Time Chat Application (2021)
• Developed real-time messaging application supporting 10,000+ concurrent users
• Technologies: React, Socket.io, Node.js, MongoDB, Docker
• Features: Group chats, file sharing, message encryption, push notifications
• Implemented horizontal scaling using load balancers and multiple server instances

Task Management System (2020)
• Created project management tool for internal team collaboration
• Technologies: Vue.js, Express, PostgreSQL, JWT authentication
• Features: Kanban boards, time tracking, reporting, team collaboration
• Reduced project delivery time by 30% through improved workflow management

EDUCATION

Bachelor of Science in Computer Science
University of Technology | 2012 - 2016
• Graduated Magna Cum Laude (GPA: 3.8/4.0)
• Relevant Coursework: Data Structures, Algorithms, Database Systems, Software Engineering
• Senior Project: Machine Learning-based Recommendation System

CERTIFICATIONS

• AWS Certified Solutions Architect - Associate (2021)
• Google Cloud Professional Developer (2020)
• Certified Kubernetes Administrator (2019)
• MongoDB Certified Developer (2018)

ACHIEVEMENTS

• Led team that won "Best Innovation" award at company hackathon (2022)
• Contributed to open-source projects with 1000+ GitHub stars
• Speaker at local JavaScript meetup and tech conferences
• Mentored 15+ junior developers throughout career
• Published technical articles with 50,000+ total views

LANGUAGES

• English (Native)
• Spanish (Conversational)
• French (Basic)
      `.repeat(5); // Repeat to make it larger

      const jobDescription = `
Senior Full Stack Developer position requiring expertise in JavaScript, React, Node.js, 
AWS, Docker, and database management. Looking for someone with 5+ years experience 
in web development and team leadership skills.
      `;

      const startTime = Date.now();
      
      const response = await request(app)
        .post('/api/tailor')
        .field('jobDescription', jobDescription)
        .attach('resumeFile', Buffer.from(largeResume), 'large-resume.txt')
        .expect(200);

      const processingTime = (Date.now() - startTime) / 1000;
      
      // Should still complete within 15 seconds even with large file
      expect(processingTime).toBeLessThan(15);
      expect(response.body.success).toBe(true);
      
      console.log(`✅ Large file (${largeResume.length} chars) processed in ${processingTime.toFixed(2)} seconds`);
    }, 20000);

    test('should maintain performance under memory pressure', async () => {
      // Create multiple requests to test memory management
      const requests = [];
      const testResume = 'John Doe\nSoftware Engineer\nJavaScript, React, Node.js experience';
      const jobDescription = 'JavaScript developer position with React and Node.js requirements';
      
      // Monitor memory before test
      const initialMemory = process.memoryUsage();
      
      // Create 5 sequential requests to test memory cleanup
      for (let i = 0; i < 5; i++) {
        const startTime = Date.now();
        
        const response = await request(app)
          .post('/api/tailor')
          .field('jobDescription', jobDescription)
          .attach('resumeFile', Buffer.from(testResume), `test-resume-${i}.txt`)
          .expect(200);
        
        const processingTime = (Date.now() - startTime) / 1000;
        expect(processingTime).toBeLessThan(15);
        expect(response.body.success).toBe(true);
        
        // Check memory usage doesn't grow excessively
        const currentMemory = process.memoryUsage();
        const memoryGrowth = currentMemory.heapUsed - initialMemory.heapUsed;
        
        // Memory growth should be reasonable (less than 200MB total)
        expect(memoryGrowth).toBeLessThan(200 * 1024 * 1024);
        
        console.log(`Request ${i + 1}: ${processingTime.toFixed(2)}s, Memory: ${(memoryGrowth / 1024 / 1024).toFixed(2)}MB`);
      }
      
      console.log('✅ Memory management test completed successfully');
    }, 60000);
  });

  describe('Service Performance Tests', () => {
    test('keyword extraction should be fast', async () => {
      const KeywordMatcherService = require('../src/services/KeywordMatcherService');
      const service = new KeywordMatcherService();
      
      const longJobDescription = `
We are seeking a Senior Full Stack Developer with expertise in JavaScript, React, Node.js, 
Python, Django, PostgreSQL, MongoDB, AWS, Docker, Kubernetes, Jenkins, Git, HTML, CSS, 
TypeScript, Vue.js, Angular, Express, Flask, MySQL, Redis, Elasticsearch, GraphQL, 
REST API, microservices, CI/CD, DevOps, agile, scrum, TDD, unit testing, integration testing,
performance optimization, security, authentication, authorization, OAuth, JWT, HTTPS, SSL,
responsive design, mobile development, cross-browser compatibility, accessibility, SEO,
analytics, monitoring, logging, debugging, troubleshooting, problem solving, communication,
teamwork, leadership, mentoring, code review, documentation, technical writing.
      `.repeat(10);
      
      const startTime = Date.now();
      const keywords = service.extractKeywords(longJobDescription);
      const extractionTime = Date.now() - startTime;
      
      expect(extractionTime).toBeLessThan(1000); // Should complete within 1 second
      expect(keywords.length).toBeGreaterThan(0);
      
      console.log(`✅ Keyword extraction: ${extractionTime}ms for ${keywords.length} keywords`);
    });

    test('keyword matching should be fast', async () => {
      const KeywordMatcherService = require('../src/services/KeywordMatcherService');
      const service = new KeywordMatcherService();
      
      const longResume = `
John Doe, Senior Software Engineer with 8+ years of experience in JavaScript, React, Node.js,
Python, Django, PostgreSQL, MongoDB, AWS, Docker, Kubernetes, Jenkins, Git, HTML, CSS,
TypeScript, Vue.js, Angular, Express, Flask, MySQL, Redis, Elasticsearch, GraphQL,
REST API development, microservices architecture, CI/CD pipelines, DevOps practices.
      `.repeat(20);
      
      const keywords = [
        'JavaScript', 'React', 'Node.js', 'Python', 'Django', 'PostgreSQL', 'MongoDB',
        'AWS', 'Docker', 'Kubernetes', 'Jenkins', 'Git', 'HTML', 'CSS', 'TypeScript',
        'Vue.js', 'Angular', 'Express', 'Flask', 'MySQL', 'Redis', 'Elasticsearch',
        'GraphQL', 'REST API', 'microservices', 'CI/CD', 'DevOps', 'agile', 'scrum'
      ];
      
      const startTime = Date.now();
      const matches = service.findMatches(longResume, keywords);
      const matchingTime = Date.now() - startTime;
      
      expect(matchingTime).toBeLessThan(500); // Should complete within 500ms
      expect(matches.matched.length).toBeGreaterThan(0);
      
      console.log(`✅ Keyword matching: ${matchingTime}ms for ${keywords.length} keywords`);
    });

    test('LLM service should handle parallel operations', async () => {
      const LLMTailorService = require('../src/services/LLMTailorService');
      const service = new LLMTailorService();
      
      const resume = 'John Doe\nSoftware Engineer\nJavaScript, React, Node.js experience';
      const jobDescription = 'Looking for JavaScript developer with React experience';
      const keywords = ['JavaScript', 'React', 'Node.js'];
      
      const startTime = Date.now();
      
      // Test parallel operations
      const [resumeResult, coverLetterResult] = await Promise.all([
        service.tailorResume(resume, jobDescription, keywords),
        service.generateCoverLetter(resume, jobDescription, keywords)
      ]);
      
      const parallelTime = Date.now() - startTime;
      
      expect(parallelTime).toBeLessThan(5000); // Should complete within 5 seconds
      expect(resumeResult.tailoredResume).toBeDefined();
      expect(coverLetterResult.coverLetter).toBeDefined();
      
      console.log(`✅ Parallel LLM operations: ${parallelTime}ms`);
    });
  });

  describe('Performance Monitoring', () => {
    test('should track operation performance', async () => {
      const operationId = performanceMonitor.startOperation('test-operation');
      
      // Simulate some work
      await new Promise(resolve => setTimeout(resolve, 100));
      
      const metrics = performanceMonitor.stopOperation(operationId);
      
      expect(metrics).toBeDefined();
      expect(metrics.operationName).toBe('test-operation');
      expect(metrics.duration).toBeGreaterThan(90); // Should be around 100ms
      expect(metrics.duration).toBeLessThan(200); // But not too much more
      
      console.log(`✅ Performance monitoring: ${metrics.duration.toFixed(2)}ms`);
    });

    test('should detect slow operations', async () => {
      const operationId = performanceMonitor.startOperation('slow-operation');
      
      // Simulate slow work
      await new Promise(resolve => setTimeout(resolve, 100));
      
      const slowOps = performanceMonitor.getSlowOperations(50); // 50ms threshold
      
      expect(slowOps.length).toBeGreaterThan(0);
      expect(slowOps[0].name).toBe('slow-operation');
      expect(slowOps[0].duration).toBeGreaterThan(50);
      
      performanceMonitor.stopOperation(operationId);
      
      console.log(`✅ Slow operation detection: ${slowOps[0].duration.toFixed(2)}ms`);
    });
  });
});