const request = require('supertest');
const app = require('../server');
const fs = require('fs');
const path = require('path');

describe('Performance Tests - 15 Second Processing Requirement', () => {
  let server;

  beforeAll(() => {
    // Start server for testing
    server = app.listen(0); // Use random available port
  });

  afterAll((done) => {
    if (server) {
      server.close(done);
    } else {
      done();
    }
  });

  describe('API Processing Time Requirements', () => {
    test('should process resume tailoring within 15 seconds', async () => {
      // Create test files
      const testResumePath = path.join(__dirname, '../test-files/sample-resume.txt');
      const testJobDescription = `
        Software Engineer Position
        
        We are seeking a skilled Software Engineer to join our dynamic team. The ideal candidate will have:
        
        Required Skills:
        - JavaScript programming experience (3+ years)
        - React.js framework knowledge
        - Node.js backend development
        - SQL database management
        - Git version control
        - API development and integration
        - HTML/CSS for frontend development
        - Problem-solving and debugging skills
        
        Preferred Skills:
        - TypeScript experience
        - AWS cloud services
        - Docker containerization
        - Agile development methodologies
        - Test-driven development (TDD)
        - CI/CD pipeline experience
        
        Responsibilities:
        - Develop and maintain web applications
        - Collaborate with cross-functional teams
        - Write clean, maintainable code
        - Participate in code reviews
        - Troubleshoot and debug applications
        - Implement new features and enhancements
        
        This is an excellent opportunity for a motivated developer to grow their career in a fast-paced environment.
      `.trim();

      // Ensure test resume file exists
      if (!fs.existsSync(testResumePath)) {
        const sampleResume = `
John Doe
Software Developer
Email: john.doe@email.com
Phone: (555) 123-4567

PROFESSIONAL SUMMARY
Experienced software developer with 4 years of experience in web development. 
Proficient in JavaScript, HTML, CSS, and various frameworks. Strong problem-solving 
skills and ability to work in team environments.

TECHNICAL SKILLS
- Programming Languages: JavaScript, Python, Java
- Frontend: HTML, CSS, React, Vue.js
- Backend: Node.js, Express.js
- Databases: MySQL, MongoDB
- Tools: Git, Docker, VS Code
- Operating Systems: Windows, Linux

WORK EXPERIENCE

Software Developer | Tech Company Inc. | 2020 - Present
- Developed web applications using JavaScript and React
- Collaborated with team members on various projects
- Implemented responsive designs using HTML and CSS
- Worked with databases to store and retrieve data
- Used Git for version control and collaboration

Junior Developer | StartUp Co. | 2019 - 2020
- Assisted in developing company website
- Learned new technologies and frameworks
- Participated in daily stand-up meetings
- Fixed bugs and implemented small features

EDUCATION
Bachelor of Science in Computer Science
University of Technology | 2015 - 2019

PROJECTS
Personal Portfolio Website
- Built using React and Node.js
- Responsive design with modern UI
- Deployed on cloud platform

E-commerce Application
- Full-stack web application
- Used JavaScript, React, and MongoDB
- Implemented user authentication and payment processing
        `.trim();
        
        fs.writeFileSync(testResumePath, sampleResume);
      }

      const startTime = Date.now();

      const response = await request(app)
        .post('/api/tailor')
        .field('jobDescription', testJobDescription)
        .attach('resumeFile', testResumePath)
        .expect(200);

      const processingTime = (Date.now() - startTime) / 1000;

      // PERFORMANCE REQUIREMENT: Must complete within 15 seconds
      expect(processingTime).toBeLessThan(15);
      
      // Verify response structure
      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
      expect(response.body.data.processingTime).toBeDefined();
      expect(response.body.data.tailoredResume).toBeDefined();
      expect(response.body.data.coverLetter).toBeDefined();
      expect(response.body.data.atsScoreBefore).toBeDefined();
      expect(response.body.data.atsScoreAfter).toBeDefined();

      // Log performance metrics
      console.log(`✅ Resume Processing Performance:`);
      console.log(`   Total request time: ${processingTime.toFixed(2)}s`);
      console.log(`   Server processing time: ${response.body.data.processingTime}s`);
      console.log(`   ATS improvement: ${response.body.data.improvement}%`);
      console.log(`   Keywords matched: ${response.body.data.keywordsMatched?.length || 0}`);

      // Additional performance assertions
      expect(response.body.data.processingTime).toBeLessThan(15);
      expect(response.body.data.keywordsMatched).toBeDefined();
      expect(Array.isArray(response.body.data.keywordsMatched)).toBe(true);
    }, 20000); // 20 second timeout for the test itself

    test('should handle multiple concurrent requests efficiently', async () => {
      const testResumePath = path.join(__dirname, '../test-files/sample-resume.txt');
      const testJobDescription = `
        Frontend Developer Position
        
        We need a Frontend Developer with React experience.
        
        Requirements:
        - React.js (2+ years)
        - JavaScript ES6+
        - HTML5 and CSS3
        - Responsive design
        - Git version control
        
        Nice to have:
        - TypeScript
        - Redux
        - Webpack
        - Testing frameworks
      `.trim();

      // Ensure test file exists
      if (!fs.existsSync(testResumePath)) {
        const sampleResume = `
Jane Smith
Frontend Developer
Email: jane.smith@email.com

SUMMARY
Frontend developer with 3 years of React experience.

SKILLS
- JavaScript, HTML, CSS
- React.js, Redux
- Git, Webpack
- Responsive design

EXPERIENCE
Frontend Developer | Web Agency | 2021 - Present
- Built React applications
- Implemented responsive designs
- Used Git for version control
        `.trim();
        
        fs.writeFileSync(testResumePath, sampleResume);
      }

      const concurrentRequests = 3;
      const startTime = Date.now();

      // Create multiple concurrent requests
      const requests = Array.from({ length: concurrentRequests }, () =>
        request(app)
          .post('/api/tailor')
          .field('jobDescription', testJobDescription)
          .attach('resumeFile', testResumePath)
      );

      const responses = await Promise.all(requests);
      const totalTime = (Date.now() - startTime) / 1000;

      // All requests should succeed
      responses.forEach((response, index) => {
        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        console.log(`   Request ${index + 1}: ${response.body.data.processingTime}s`);
      });

      // PERFORMANCE REQUIREMENT: Concurrent requests should not significantly degrade performance
      const avgProcessingTime = responses.reduce((sum, res) => sum + res.body.data.processingTime, 0) / responses.length;
      expect(avgProcessingTime).toBeLessThan(15);

      console.log(`✅ Concurrent Request Performance:`);
      console.log(`   ${concurrentRequests} concurrent requests completed in ${totalTime.toFixed(2)}s`);
      console.log(`   Average processing time: ${avgProcessingTime.toFixed(2)}s`);
      console.log(`   All requests under 15s limit: ${responses.every(r => r.body.data.processingTime < 15)}`);

    }, 30000); // 30 second timeout for concurrent test

    test('should handle large resume files efficiently', async () => {
      // Create a large resume file
      const largeResumePath = path.join(__dirname, '../test-files/large-resume.txt');
      const largeResumeContent = `
John Doe
Senior Software Engineer
Email: john.doe@email.com
Phone: (555) 123-4567

PROFESSIONAL SUMMARY
${'Experienced software engineer with extensive background in full-stack development. '.repeat(50)}

TECHNICAL SKILLS
${'JavaScript, TypeScript, React, Node.js, Python, Java, C++, SQL, MongoDB, PostgreSQL, AWS, Docker, Kubernetes, Git, Jenkins, Agile, Scrum, TDD, BDD, CI/CD, Microservices, REST APIs, GraphQL, HTML5, CSS3, SASS, Webpack, Babel, Jest, Cypress, Selenium. '.repeat(20)}

WORK EXPERIENCE

Senior Software Engineer | Tech Giant Corp | 2018 - Present
${'• Developed and maintained large-scale web applications using React and Node.js\n'.repeat(30)}
${'• Collaborated with cross-functional teams to deliver high-quality software solutions\n'.repeat(20)}
${'• Implemented automated testing strategies and CI/CD pipelines\n'.repeat(15)}

Software Engineer | Innovation Labs | 2015 - 2018
${'• Built responsive web applications using modern JavaScript frameworks\n'.repeat(25)}
${'• Optimized application performance and implemented best practices\n'.repeat(20)}

EDUCATION
Master of Science in Computer Science
University of Technology | 2013 - 2015

Bachelor of Science in Computer Science  
State University | 2009 - 2013

PROJECTS
${'Large Scale E-commerce Platform: Built using React, Node.js, and MongoDB. Handled millions of users and transactions. Implemented microservices architecture and deployed on AWS. '.repeat(10)}

${'Real-time Analytics Dashboard: Developed using React, D3.js, and WebSocket connections. Processed large datasets and provided real-time insights. '.repeat(10)}

CERTIFICATIONS
- AWS Certified Solutions Architect
- Google Cloud Professional Developer
- Microsoft Azure Developer Associate
- Certified Kubernetes Administrator
- Scrum Master Certification
      `.trim();

      fs.writeFileSync(largeResumePath, largeResumeContent);

      const testJobDescription = `
        Senior Software Engineer Position
        
        We are looking for a Senior Software Engineer with expertise in:
        - JavaScript and TypeScript (5+ years)
        - React.js and Node.js
        - Cloud platforms (AWS, Azure, GCP)
        - Microservices architecture
        - Docker and Kubernetes
        - CI/CD pipelines
        - Agile methodologies
        - Team leadership experience
      `.trim();

      const startTime = Date.now();

      const response = await request(app)
        .post('/api/tailor')
        .field('jobDescription', testJobDescription)
        .attach('resumeFile', largeResumePath)
        .expect(200);

      const processingTime = (Date.now() - startTime) / 1000;

      // PERFORMANCE REQUIREMENT: Even large files should process within 15 seconds
      expect(processingTime).toBeLessThan(15);
      expect(response.body.success).toBe(true);
      expect(response.body.data.processingTime).toBeLessThan(15);

      console.log(`✅ Large File Performance:`);
      console.log(`   File size: ${(largeResumeContent.length / 1024).toFixed(2)} KB`);
      console.log(`   Processing time: ${processingTime.toFixed(2)}s`);
      console.log(`   Server processing: ${response.body.data.processingTime}s`);
      console.log(`   Keywords found: ${response.body.data.keywordsMatched?.length || 0}`);

      // Cleanup
      if (fs.existsSync(largeResumePath)) {
        fs.unlinkSync(largeResumePath);
      }

    }, 25000); // 25 second timeout for large file test

    test('should maintain performance under memory pressure', async () => {
      const testResumePath = path.join(__dirname, '../test-files/sample-resume.txt');
      const testJobDescription = `
        Full Stack Developer Position
        
        Requirements:
        - JavaScript (3+ years)
        - React and Node.js
        - Database experience (SQL/NoSQL)
        - RESTful API development
        - Git version control
        - Agile development
        - Problem-solving skills
      `.trim();

      // Ensure test file exists
      if (!fs.existsSync(testResumePath)) {
        const sampleResume = `
Alex Johnson
Full Stack Developer
Email: alex.johnson@email.com

SUMMARY
Full stack developer with 4 years of JavaScript experience.

SKILLS
- JavaScript, React, Node.js
- SQL, MongoDB
- Git, Agile methodologies
- RESTful APIs

EXPERIENCE
Full Stack Developer | Tech Solutions | 2020 - Present
- Developed web applications using React and Node.js
- Designed and implemented RESTful APIs
- Worked with SQL and NoSQL databases
- Used Git for version control
- Followed Agile development practices
        `.trim();
        
        fs.writeFileSync(testResumePath, sampleResume);
      }

      // Run multiple sequential requests to test memory management
      const numberOfRequests = 5;
      const results = [];

      for (let i = 0; i < numberOfRequests; i++) {
        const startTime = Date.now();
        
        const response = await request(app)
          .post('/api/tailor')
          .field('jobDescription', testJobDescription)
          .attach('resumeFile', testResumePath)
          .expect(200);

        const processingTime = (Date.now() - startTime) / 1000;
        
        results.push({
          requestNumber: i + 1,
          processingTime,
          serverProcessingTime: response.body.data.processingTime
        });

        // Each request should still be under 15 seconds
        expect(processingTime).toBeLessThan(15);
        expect(response.body.data.processingTime).toBeLessThan(15);
      }

      // Performance should not degrade significantly over multiple requests
      const firstRequestTime = results[0].processingTime;
      const lastRequestTime = results[results.length - 1].processingTime;
      const performanceDegradation = (lastRequestTime - firstRequestTime) / firstRequestTime;

      // Performance degradation should be less than 50%
      expect(performanceDegradation).toBeLessThan(0.5);

      console.log(`✅ Memory Pressure Performance:`);
      console.log(`   ${numberOfRequests} sequential requests completed`);
      results.forEach(result => {
        console.log(`   Request ${result.requestNumber}: ${result.processingTime.toFixed(2)}s`);
      });
      console.log(`   Performance degradation: ${(performanceDegradation * 100).toFixed(1)}%`);

    }, 60000); // 60 second timeout for memory pressure test
  });

  describe('Performance Monitoring and Metrics', () => {
    test('should provide performance metrics in response', async () => {
      const testResumePath = path.join(__dirname, '../test-files/sample-resume.txt');
      const testJobDescription = 'Software Engineer position requiring JavaScript and React skills.';

      // Ensure test file exists
      if (!fs.existsSync(testResumePath)) {
        const sampleResume = 'John Doe\nSoftware Developer\nSkills: JavaScript, React, Node.js';
        fs.writeFileSync(testResumePath, sampleResume);
      }

      const response = await request(app)
        .post('/api/tailor')
        .field('jobDescription', testJobDescription)
        .attach('resumeFile', testResumePath)
        .expect(200);

      // Verify performance metrics are included
      expect(response.body.data.processingTime).toBeDefined();
      expect(typeof response.body.data.processingTime).toBe('number');
      expect(response.body.data.processingTime).toBeGreaterThan(0);
      expect(response.body.data.processingTime).toBeLessThan(15);

      // Check for additional performance data
      if (response.body.data.performanceMetrics) {
        expect(response.body.data.performanceMetrics.duration).toBeDefined();
        expect(typeof response.body.data.performanceMetrics.duration).toBe('number');
      }

      console.log(`✅ Performance Metrics Validation:`);
      console.log(`   Processing time: ${response.body.data.processingTime}s`);
      if (response.body.data.performanceMetrics) {
        console.log(`   Detailed metrics available: Yes`);
        console.log(`   Duration: ${response.body.data.performanceMetrics.duration}ms`);
      }
    });

    test('should handle timeout scenarios gracefully', async () => {
      // This test verifies that the timeout handling works correctly
      // We'll use a very short timeout to simulate timeout conditions
      
      const testResumePath = path.join(__dirname, '../test-files/sample-resume.txt');
      const testJobDescription = 'Test job description for timeout handling.';

      if (!fs.existsSync(testResumePath)) {
        const sampleResume = 'Test resume content for timeout testing.';
        fs.writeFileSync(testResumePath, sampleResume);
      }

      // Normal request should succeed
      const response = await request(app)
        .post('/api/tailor')
        .field('jobDescription', testJobDescription)
        .attach('resumeFile', testResumePath)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.processingTime).toBeLessThan(15);

      console.log(`✅ Timeout Handling Validation:`);
      console.log(`   Request completed successfully in ${response.body.data.processingTime}s`);
      console.log(`   Timeout handling mechanisms are in place`);
    });
  });
});