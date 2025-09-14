const ATSScorerService = require('../services/ATSScorerService');

describe('ATSScorerService', () => {
  let atsScorer;

  beforeEach(() => {
    atsScorer = new ATSScorerService();
  });

  describe('calculateScore', () => {
    test('should return 0 for invalid inputs', () => {
      expect(atsScorer.calculateScore('', [])).toBe(0);
      expect(atsScorer.calculateScore(null, ['keyword'])).toBe(0);
      expect(atsScorer.calculateScore('text', null)).toBe(0);
      expect(atsScorer.calculateScore('text', [])).toBe(0);
    });

    test('should calculate score for resume with keyword matches', () => {
      const resumeText = `
        John Doe
        Software Developer
        
        Experience:
        • 5 years of JavaScript development
        • Proficient in React and Node.js
        • Experience with SQL databases
        • Knowledge of REST APIs and Git
        
        Skills:
        JavaScript, React, Node.js, SQL, HTML, CSS, Git
        
        Contact: john.doe@email.com | (555) 123-4567
      `;

      const keywords = ['JavaScript', 'React', 'Node.js', 'SQL', 'Python', 'Django'];
      const score = atsScorer.calculateScore(resumeText, keywords);

      expect(score).toBeGreaterThan(0);
      expect(score).toBeLessThanOrEqual(100);
      expect(typeof score).toBe('number');
    });

    test('should give higher scores for better keyword matches', () => {
      const baseResume = `
        Software Developer
        Experience with programming and development.
        Contact: test@email.com | (555) 123-4567
      `;

      const goodResume = `
        Software Developer
        
        Experience:
        • JavaScript development
        • React applications
        • Node.js backend
        • SQL databases
        
        Skills: JavaScript, React, Node.js, SQL
        Contact: test@email.com | (555) 123-4567
      `;

      const keywords = ['JavaScript', 'React', 'Node.js', 'SQL'];
      
      const baseScore = atsScorer.calculateScore(baseResume, keywords);
      const goodScore = atsScorer.calculateScore(goodResume, keywords);

      expect(goodScore).toBeGreaterThan(baseScore);
    });

    test('should handle resumes with different lengths appropriately', () => {
      const shortResume = 'Developer with JavaScript experience.';
      const optimalResume = `
        John Doe - Software Developer
        
        Professional Experience:
        Senior JavaScript Developer (2020-2024)
        • Developed React applications with modern JavaScript
        • Built Node.js backend services and REST APIs
        • Worked with SQL databases and data modeling
        • Collaborated with cross-functional teams
        
        Technical Skills:
        • Languages: JavaScript, TypeScript, Python
        • Frontend: React, HTML5, CSS3, Vue.js
        • Backend: Node.js, Express, REST APIs
        • Databases: SQL, PostgreSQL, MongoDB
        • Tools: Git, Docker, AWS, Jenkins
        
        Education:
        Bachelor of Science in Computer Science
        
        Contact Information:
        Email: john.doe@email.com
        Phone: (555) 123-4567
        LinkedIn: linkedin.com/in/johndoe
      `;

      const keywords = ['JavaScript', 'React', 'Node.js', 'SQL'];
      
      const shortScore = atsScorer.calculateScore(shortResume, keywords);
      const optimalScore = atsScorer.calculateScore(optimalResume, keywords);

      expect(optimalScore).toBeGreaterThan(shortScore);
    });
  });

  describe('compareScores', () => {
    test('should calculate improvement correctly', () => {
      const originalScore = 65;
      const tailoredScore = 87;
      const comparison = atsScorer.compareScores(originalScore, tailoredScore);

      expect(comparison.improvement).toBe(22);
      expect(comparison.percentage).toBe(34); // (22/65)*100 rounded
      expect(comparison.originalScore).toBe(65);
      expect(comparison.tailoredScore).toBe(87);
      expect(comparison.status).toBe('improved');
    });

    test('should handle score decline', () => {
      const originalScore = 80;
      const tailoredScore = 70;
      const comparison = atsScorer.compareScores(originalScore, tailoredScore);

      expect(comparison.improvement).toBe(-10);
      expect(comparison.percentage).toBe(-12); // (-10/80)*100 = -12.5, rounded to -12
      expect(comparison.status).toBe('declined');
    });

    test('should handle no change', () => {
      const originalScore = 75;
      const tailoredScore = 75;
      const comparison = atsScorer.compareScores(originalScore, tailoredScore);

      expect(comparison.improvement).toBe(0);
      expect(comparison.percentage).toBe(0);
      expect(comparison.status).toBe('unchanged');
    });

    test('should handle zero original score', () => {
      const originalScore = 0;
      const tailoredScore = 50;
      const comparison = atsScorer.compareScores(originalScore, tailoredScore);

      expect(comparison.improvement).toBe(50);
      expect(comparison.percentage).toBe(0); // Can't calculate percentage from 0
      expect(comparison.status).toBe('improved');
    });
  });

  describe('getScoreBreakdown', () => {
    test('should return detailed scoring breakdown', () => {
      const resumeText = `
        Software Developer
        
        Experience:
        • JavaScript development
        • React applications
        • SQL databases
        
        Contact: test@email.com | (555) 123-4567
      `;

      const keywords = ['JavaScript', 'React', 'SQL'];
      const breakdown = atsScorer.getScoreBreakdown(resumeText, keywords);

      expect(breakdown).toHaveProperty('keywordMatch');
      expect(breakdown).toHaveProperty('keywordDensity');
      expect(breakdown).toHaveProperty('contentLength');
      expect(breakdown).toHaveProperty('formatting');
      expect(breakdown).toHaveProperty('totalScore');

      expect(breakdown.keywordMatch).toHaveProperty('score');
      expect(breakdown.keywordMatch).toHaveProperty('weight');
      expect(breakdown.keywordMatch).toHaveProperty('contribution');

      expect(breakdown.totalScore).toBe(atsScorer.calculateScore(resumeText, keywords));
    });

    test('should return null for invalid inputs', () => {
      expect(atsScorer.getScoreBreakdown('', [])).toBeNull();
      expect(atsScorer.getScoreBreakdown(null, ['keyword'])).toBeNull();
      expect(atsScorer.getScoreBreakdown('text', null)).toBeNull();
    });
  });

  describe('keyword matching scoring', () => {
    test('should score exact matches highly', () => {
      const resumeText = 'JavaScript React Node.js SQL Python';
      const keywords = ['JavaScript', 'React', 'Node.js', 'SQL'];
      
      const score = atsScorer.calculateScore(resumeText, keywords);
      expect(score).toBeGreaterThan(70); // Should be high due to perfect keyword match
    });

    test('should give partial credit for partial matches', () => {
      const resumeText = 'Java programming and scripting experience';
      const keywords = ['JavaScript', 'Java'];
      
      const score = atsScorer.calculateScore(resumeText, keywords);
      expect(score).toBeGreaterThan(0);
      expect(score).toBeLessThan(100);
    });
  });

  describe('keyword density scoring', () => {
    test('should penalize excessive keyword stuffing', () => {
      const normalResume = `
        Software Developer with JavaScript experience.
        Built React applications using modern development practices.
        Strong background in web development and programming.
        Contact: test@email.com | (555) 123-4567
      `;

      const stuffedResume = `
        JavaScript JavaScript JavaScript JavaScript JavaScript JavaScript
        JavaScript JavaScript JavaScript JavaScript JavaScript JavaScript
        JavaScript JavaScript JavaScript JavaScript JavaScript JavaScript
        Contact: test@email.com
      `;

      const keywords = ['JavaScript'];
      
      const normalScore = atsScorer.calculateScore(normalResume, keywords);
      const stuffedScore = atsScorer.calculateScore(stuffedResume, keywords);

      expect(normalScore).toBeGreaterThan(stuffedScore);
    });
  });

  describe('content length scoring', () => {
    test('should penalize very short content', () => {
      const shortResume = 'Developer';
      const normalResume = `
        Software Developer
        
        Experience:
        • 5 years of development experience
        • Proficient in multiple programming languages
        • Strong problem-solving skills
        
        Skills:
        Programming, Development, Problem-solving
        
        Contact: test@email.com | (555) 123-4567
      `;

      const keywords = ['Developer', 'Programming'];
      
      const shortScore = atsScorer.calculateScore(shortResume, keywords);
      const normalScore = atsScorer.calculateScore(normalResume, keywords);

      expect(normalScore).toBeGreaterThan(shortScore);
    });
  });

  describe('formatting scoring', () => {
    test('should reward well-formatted resumes', () => {
      const poorlyFormatted = 'John Doe Developer JavaScript React experience';
      
      const wellFormatted = `
        JOHN DOE
        SOFTWARE DEVELOPER
        
        EXPERIENCE:
        • JavaScript development
        • React applications
        
        CONTACT:
        john.doe@email.com
        (555) 123-4567
      `;

      const keywords = ['JavaScript', 'React'];
      
      const poorScore = atsScorer.calculateScore(poorlyFormatted, keywords);
      const goodScore = atsScorer.calculateScore(wellFormatted, keywords);

      expect(goodScore).toBeGreaterThan(poorScore);
    });
  });

  describe('keyword weighting', () => {
    test('should handle different keyword types appropriately', () => {
      const resumeWithAcronyms = `
        Software Developer
        
        Technical Skills:
        • SQL database management
        • REST API development  
        • HTML markup and styling
        • Experience with web technologies
        
        Contact: test@email.com | (555) 123-4567
      `;
      
      const acronymKeywords = ['SQL', 'REST', 'HTML'];
      const score = atsScorer.calculateScore(resumeWithAcronyms, acronymKeywords);

      // Should get a reasonable score for matching technical acronyms
      expect(score).toBeGreaterThan(50);
      expect(score).toBeLessThanOrEqual(100);
    });
  });
});