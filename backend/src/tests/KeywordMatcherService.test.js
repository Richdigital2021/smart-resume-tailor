const KeywordMatcherService = require('../services/KeywordMatcherService');

describe('KeywordMatcherService', () => {
  let keywordMatcher;

  beforeEach(() => {
    keywordMatcher = new KeywordMatcherService();
  });

  describe('extractKeywords', () => {
    test('should extract technical keywords from job description', () => {
      const jobDescription = `
        We are looking for a Senior JavaScript Developer with experience in React, Node.js, and SQL.
        The candidate should have knowledge of REST APIs, Git, and Agile methodologies.
        Experience with AWS, Docker, and CI/CD pipelines is preferred.
      `;

      const keywords = keywordMatcher.extractKeywords(jobDescription);

      expect(keywords).toContain('JavaScript');
      expect(keywords).toContain('React');
      expect(keywords).toContain('Node.js');
      expect(keywords).toContain('SQL');
      expect(keywords).toContain('REST');
      expect(keywords).toContain('APIs');
      expect(keywords).toContain('Git');
      expect(keywords).toContain('AWS');
      expect(keywords).toContain('Docker');
    });

    test('should extract multi-word phrases', () => {
      const jobDescription = `
        Looking for experience in machine learning, data analysis, and project management.
        Knowledge of software development and database design is required.
      `;

      const keywords = keywordMatcher.extractKeywords(jobDescription);

      expect(keywords).toContain('machine learning');
      expect(keywords).toContain('data analysis');
      expect(keywords).toContain('project management');
      expect(keywords).toContain('software development');
      expect(keywords).toContain('database design');
    });

    test('should filter out stop words', () => {
      const jobDescription = `
        We are looking for a candidate with the ability to work in a team.
        The position requires strong communication skills and experience.
      `;

      const keywords = keywordMatcher.extractKeywords(jobDescription);

      expect(keywords).not.toContain('the');
      expect(keywords).not.toContain('are');
      expect(keywords).not.toContain('with');
      expect(keywords).not.toContain('and');
      expect(keywords).not.toContain('experience'); // Common non-technical word
    });

    test('should handle empty or invalid input', () => {
      expect(keywordMatcher.extractKeywords('')).toEqual([]);
      expect(keywordMatcher.extractKeywords(null)).toEqual([]);
      expect(keywordMatcher.extractKeywords(undefined)).toEqual([]);
      expect(keywordMatcher.extractKeywords(123)).toEqual([]);
    });

    test('should extract acronyms and preserve case', () => {
      const jobDescription = `
        Experience with HTML, CSS, API development, and SQL databases.
        Knowledge of REST, JSON, and XML is preferred.
      `;

      const keywords = keywordMatcher.extractKeywords(jobDescription);

      expect(keywords).toContain('HTML');
      expect(keywords).toContain('CSS');
      expect(keywords).toContain('API');
      expect(keywords).toContain('SQL');
      expect(keywords).toContain('REST');
      expect(keywords).toContain('JSON');
      expect(keywords).toContain('XML');
    });

    test('should extract technologies with special characters', () => {
      const jobDescription = `
        Proficiency in C++, Node.js, Vue.js, and .NET framework.
        Experience with C# and F# is a plus.
      `;

      const keywords = keywordMatcher.extractKeywords(jobDescription);

      expect(keywords).toContain('C++');
      expect(keywords).toContain('Node.js');
      expect(keywords).toContain('Vue.js');
      expect(keywords).toContain('.NET');
    });
  });

  describe('findMatches', () => {
    test('should find exact keyword matches in resume text', () => {
      const resumeText = `
        Software Developer with 5 years of experience in JavaScript, React, and Node.js.
        Proficient in SQL databases and REST API development.
        Experience with Git version control and Agile methodologies.
      `;

      const keywords = ['JavaScript', 'React', 'Node.js', 'SQL', 'Python', 'Django'];
      const result = keywordMatcher.findMatches(resumeText, keywords);

      expect(result.matched).toContain('JavaScript');
      expect(result.matched).toContain('React');
      expect(result.matched).toContain('Node.js');
      expect(result.matched).toContain('SQL');
      expect(result.matched).toHaveLength(4);

      expect(result.unmatched).toContain('Python');
      expect(result.unmatched).toContain('Django');
      expect(result.unmatched).toHaveLength(2);
    });

    test('should find case-insensitive matches', () => {
      const resumeText = 'Experience with javascript, REACT, and node.js development.';
      const keywords = ['JavaScript', 'React', 'Node.js'];
      const result = keywordMatcher.findMatches(resumeText, keywords);

      expect(result.matched).toHaveLength(3);
      expect(result.unmatched).toHaveLength(0);
    });

    test('should find word boundary matches', () => {
      const resumeText = 'Experienced in Java programming and JavaScript development.';
      const keywords = ['Java', 'JavaScript'];
      const result = keywordMatcher.findMatches(resumeText, keywords);

      expect(result.matched).toContain('Java');
      expect(result.matched).toContain('JavaScript');
      expect(result.matched).toHaveLength(2);
    });

    test('should handle empty or invalid inputs', () => {
      expect(keywordMatcher.findMatches('', [])).toEqual({ matched: [], unmatched: [] });
      expect(keywordMatcher.findMatches(null, ['test'])).toEqual({ matched: [], unmatched: ['test'] });
      expect(keywordMatcher.findMatches('test', null)).toEqual({ matched: [], unmatched: [] });
      expect(keywordMatcher.findMatches('test', 'not-array')).toEqual({ matched: [], unmatched: [] });
    });

    test('should find multi-word phrase matches', () => {
      const resumeText = `
        Experienced in machine learning algorithms and data analysis.
        Strong background in project management and software development.
      `;

      const keywords = ['machine learning', 'data analysis', 'web development', 'project management'];
      const result = keywordMatcher.findMatches(resumeText, keywords);

      expect(result.matched).toContain('machine learning');
      expect(result.matched).toContain('data analysis');
      expect(result.matched).toContain('project management');
      expect(result.matched).toHaveLength(3);

      expect(result.unmatched).toContain('web development');
      expect(result.unmatched).toHaveLength(1);
    });
  });

  describe('private methods behavior', () => {
    test('should identify relevant keywords correctly', () => {
      const jobDescription = `
        Senior Developer position requiring JavaScript, React, and strong communication skills.
        Must have experience with databases and excellent problem-solving abilities.
        Great opportunity for the right candidate with good teamwork skills.
      `;

      const keywords = keywordMatcher.extractKeywords(jobDescription);

      // Should include technical terms
      expect(keywords).toContain('JavaScript');
      expect(keywords).toContain('React');
      expect(keywords).toContain('databases');

      // Should exclude common non-technical words
      expect(keywords).not.toContain('strong');
      expect(keywords).not.toContain('excellent');
      expect(keywords).not.toContain('great');
      expect(keywords).not.toContain('good');
      expect(keywords).not.toContain('experience');
      expect(keywords).not.toContain('skills');
    });

    test('should extract relevant technical phrases', () => {
      const jobDescription = `
        Looking for expertise in software development, database design, and user experience.
        Knowledge of web development, mobile applications, and cloud computing required.
      `;

      const keywords = keywordMatcher.extractKeywords(jobDescription);

      expect(keywords).toContain('software development');
      expect(keywords).toContain('database design');
      expect(keywords).toContain('user experience');
      expect(keywords).toContain('web development');
      expect(keywords).toContain('cloud computing');
    });
  });
});