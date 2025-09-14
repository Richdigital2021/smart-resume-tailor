const LLMTailorService = require('../services/LLMTailorService');

describe('LLMTailorService', () => {
  let llmTailorService;

  beforeEach(() => {
    llmTailorService = new LLMTailorService();
  });

  describe('constructor', () => {
    test('should initialize with prompt templates', () => {
      expect(llmTailorService.prompts).toBeDefined();
      expect(llmTailorService.prompts.resumeTailoring).toBeDefined();
      expect(llmTailorService.prompts.coverLetterGeneration).toBeDefined();
    });

    test('should have system and user prompts for each template', () => {
      expect(llmTailorService.prompts.resumeTailoring.system).toBeDefined();
      expect(llmTailorService.prompts.resumeTailoring.user).toBeDefined();
      expect(llmTailorService.prompts.coverLetterGeneration.system).toBeDefined();
      expect(llmTailorService.prompts.coverLetterGeneration.user).toBeDefined();
    });
  });

  describe('tailorResume', () => {
    const sampleResume = `John Doe
Software Developer

Experience:
• 3 years of web development experience
• Built responsive websites using HTML and CSS
• Basic JavaScript programming knowledge
• Some database experience with MySQL

Technical Skills:
• Languages: HTML, CSS, JavaScript
• Tools: Basic Git usage
• Databases: MySQL

Education:
Bachelor of Science in Computer Science

Contact Information:
Email: john.doe@email.com
Phone: (555) 123-4567`;

    const sampleJobDescription = `We are seeking a Senior JavaScript Developer with expertise in React, Node.js, and SQL databases.
The ideal candidate should have experience with REST APIs, Git version control, and Agile methodologies.
Knowledge of AWS, Docker, and CI/CD pipelines is highly preferred.`;

    const sampleKeywords = ['JavaScript', 'React', 'Node.js', 'SQL', 'REST', 'APIs', 'Git', 'AWS', 'Docker'];

    test('should successfully tailor a resume', async () => {
      const result = await llmTailorService.tailorResume(sampleResume, sampleJobDescription, sampleKeywords);

      expect(result).toHaveProperty('tailoredResume');
      expect(result).toHaveProperty('reasoning');
      expect(typeof result.tailoredResume).toBe('string');
      expect(typeof result.reasoning).toBe('string');
      expect(result.tailoredResume.length).toBeGreaterThan(0);
    });

    test('should maintain original resume content', async () => {
      const result = await llmTailorService.tailorResume(sampleResume, sampleJobDescription, sampleKeywords);

      // Should still contain original information
      expect(result.tailoredResume).toContain('John Doe');
      expect(result.tailoredResume).toContain('Software Developer');
      expect(result.tailoredResume).toContain('john.doe@email.com');
      expect(result.tailoredResume).toContain('Bachelor of Science');
    });

    test('should incorporate relevant keywords when possible', async () => {
      const result = await llmTailorService.tailorResume(sampleResume, sampleJobDescription, sampleKeywords);

      // Should maintain existing keywords
      expect(result.tailoredResume).toContain('JavaScript');
      expect(result.tailoredResume).toContain('Git');
    });

    test('should handle empty keywords array', async () => {
      const result = await llmTailorService.tailorResume(sampleResume, sampleJobDescription, []);

      expect(result).toHaveProperty('tailoredResume');
      expect(result.tailoredResume).toContain('John Doe');
    });

    test('should throw error for invalid inputs', async () => {
      await expect(llmTailorService.tailorResume('', sampleJobDescription, sampleKeywords))
        .rejects.toThrow('Original resume is required');

      await expect(llmTailorService.tailorResume(sampleResume, '', sampleKeywords))
        .rejects.toThrow('Job description is required');

      await expect(llmTailorService.tailorResume(sampleResume, sampleJobDescription, 'not-array'))
        .rejects.toThrow('Keywords must be an array');
    });

    test('should handle very long resume text', async () => {
      const longResume = 'A'.repeat(60000);
      
      await expect(llmTailorService.tailorResume(longResume, sampleJobDescription, sampleKeywords))
        .rejects.toThrow('Resume text is too long');
    });

    test('should handle very long job description', async () => {
      const longJobDescription = 'B'.repeat(25000);
      
      await expect(llmTailorService.tailorResume(sampleResume, longJobDescription, sampleKeywords))
        .rejects.toThrow('Job description is too long');
    });
  });

  describe('generateCoverLetter', () => {
    const sampleResume = `John Doe
Senior JavaScript Developer

Professional Experience:
• 5 years of JavaScript development experience
• Built React applications and Node.js backends
• Experience with SQL databases and REST APIs
• Git version control and collaborative development

Technical Skills:
• Languages: JavaScript, HTML5, CSS3
• Frontend: React, responsive web design
• Backend: Node.js, Express.js
• Databases: SQL, PostgreSQL
• Tools: Git, version control

Education:
Bachelor of Science in Computer Science

Contact Information:
Email: john.doe@email.com
Phone: (555) 123-4567`;

    const sampleJobDescription = `We are seeking a Senior JavaScript Developer with expertise in React, Node.js, and SQL databases.
The ideal candidate should have experience with REST APIs, Git version control, and Agile methodologies.
Join our innovative team at TechCorp and help build the next generation of web applications.`;

    const matchedKeywords = ['JavaScript', 'React', 'Node.js', 'SQL', 'REST', 'APIs', 'Git'];

    test('should generate a cover letter', async () => {
      const result = await llmTailorService.generateCoverLetter(sampleResume, sampleJobDescription, matchedKeywords);

      expect(result).toHaveProperty('coverLetter');
      expect(typeof result.coverLetter).toBe('string');
      expect(result.coverLetter.length).toBeGreaterThan(100);
    });

    test('should include standard cover letter elements', async () => {
      const result = await llmTailorService.generateCoverLetter(sampleResume, sampleJobDescription, matchedKeywords);

      expect(result.coverLetter).toContain('Dear Hiring Manager');
      expect(result.coverLetter).toContain('Sincerely');
      expect(result.coverLetter).toContain('John Doe');
    });

    test('should incorporate matched keywords', async () => {
      const result = await llmTailorService.generateCoverLetter(sampleResume, sampleJobDescription, matchedKeywords);

      // Should mention some of the matched keywords
      const keywordMentions = matchedKeywords.filter(keyword => 
        result.coverLetter.includes(keyword)
      );
      expect(keywordMentions.length).toBeGreaterThan(0);
    });

    test('should extract company name when available', async () => {
      const result = await llmTailorService.generateCoverLetter(sampleResume, sampleJobDescription, matchedKeywords);

      expect(result.coverLetter).toContain('TechCorp');
    });

    test('should handle resume without clear name', async () => {
      const resumeWithoutName = `Software Developer
Experience with JavaScript and React development.
Contact: developer@email.com`;

      const result = await llmTailorService.generateCoverLetter(resumeWithoutName, sampleJobDescription, matchedKeywords);

      expect(result.coverLetter).toContain('[Your Name]');
    });

    test('should handle job description without company name', async () => {
      const genericJobDescription = `We are seeking a JavaScript Developer with React experience.
The ideal candidate should have strong programming skills.`;

      const result = await llmTailorService.generateCoverLetter(sampleResume, genericJobDescription, matchedKeywords);

      expect(result.coverLetter).toContain('your team');
    });

    test('should throw error for invalid inputs', async () => {
      await expect(llmTailorService.generateCoverLetter('', sampleJobDescription, matchedKeywords))
        .rejects.toThrow('Original resume is required');

      await expect(llmTailorService.generateCoverLetter(sampleResume, '', matchedKeywords))
        .rejects.toThrow('Job description is required');

      await expect(llmTailorService.generateCoverLetter(sampleResume, sampleJobDescription, 'not-array'))
        .rejects.toThrow('Keywords must be an array');
    });
  });

  describe('getPromptTemplates', () => {
    test('should return available prompt templates', () => {
      const templates = llmTailorService.getPromptTemplates();

      expect(templates).toHaveProperty('resumeTailoring');
      expect(templates).toHaveProperty('coverLetterGeneration');
      expect(templates.resumeTailoring).toHaveProperty('system');
      expect(templates.resumeTailoring).toHaveProperty('user');
      expect(templates.coverLetterGeneration).toHaveProperty('system');
      expect(templates.coverLetterGeneration).toHaveProperty('user');
    });
  });

  describe('private methods behavior', () => {
    test('should parse resume structure correctly', () => {
      const resume = `John Doe
Software Developer

EXPERIENCE
• Developer at Company A
• Built web applications

SKILLS
• JavaScript, React, Node.js

EDUCATION
Bachelor of Science in Computer Science`;

      const result = llmTailorService._parseResumeStructure(resume);

      expect(result.hasSkillsSection).toBe(true);
      expect(result.hasExperience).toBe(true);
      expect(result.hasEducation).toBe(true);
      expect(result.hasSummary).toBe(false);
    });

    test('should identify section headers correctly', () => {
      expect(llmTailorService._isSectionHeader('EXPERIENCE')).toBe(true);
      expect(llmTailorService._isSectionHeader('Technical Skills')).toBe(true);
      expect(llmTailorService._isSectionHeader('Education')).toBe(true);
      expect(llmTailorService._isSectionHeader('Some random text with 2020 date')).toBe(false);
      expect(llmTailorService._isSectionHeader('This is a very long line that should not be considered a section header')).toBe(false);
    });

    test('should generate appropriate skill descriptions', () => {
      const resume = 'Experienced in JavaScript development with React frameworks for building modern web applications.';
      
      const jsDescription = llmTailorService._generateSkillDescription('JavaScript', resume);
      expect(jsDescription).toContain('JavaScript');
      
      const pythonDescription = llmTailorService._generateSkillDescription('Python', resume);
      expect(pythonDescription).toContain('Python');
    });

    test('should validate inputs correctly', () => {
      expect(() => llmTailorService._validateInputs('', 'job desc', ['keyword']))
        .toThrow('Original resume is required');

      expect(() => llmTailorService._validateInputs('resume', '', ['keyword']))
        .toThrow('Job description is required');

      expect(() => llmTailorService._validateInputs('resume', 'job desc', 'not-array'))
        .toThrow('Keywords must be an array');

      expect(() => llmTailorService._validateInputs('A'.repeat(60000), 'job desc', ['keyword']))
        .toThrow('Resume text is too long');

      expect(() => llmTailorService._validateInputs('resume', 'B'.repeat(25000), ['keyword']))
        .toThrow('Job description is too long');

      // Should not throw for valid inputs
      expect(() => llmTailorService._validateInputs('resume', 'job desc', ['keyword']))
        .not.toThrow();
    });
  });

  describe('integration scenarios', () => {
    test('should handle resume with existing skills section', async () => {
      const resumeWithSkills = `John Doe
Developer

SKILLS:
JavaScript, HTML, CSS

EXPERIENCE:
Web development work`;

      const keywords = ['React', 'Node.js', 'SQL'];
      const result = await llmTailorService.tailorResume(resumeWithSkills, 'Job description', keywords);

      expect(result.tailoredResume).toContain('JavaScript');
      expect(result.tailoredResume.length).toBeGreaterThan(resumeWithSkills.length);
    });

    test('should handle resume without skills section', async () => {
      const resumeWithoutSkills = `John Doe
Developer

EXPERIENCE:
• Web development work
• Built applications`;

      const keywords = ['JavaScript', 'React'];
      const result = await llmTailorService.tailorResume(resumeWithoutSkills, 'Job description', keywords);

      expect(result.tailoredResume).toContain('John Doe');
      expect(typeof result.tailoredResume).toBe('string');
    });

    test('should generate cover letter with multiple matched skills', async () => {
      const resume = `Jane Smith
Full Stack Developer

Experience with JavaScript, React, Node.js, Python, and SQL databases.
Built multiple web applications and REST APIs.`;

      const jobDesc = 'Looking for a Full Stack Developer at InnovateInc with React and Node.js experience.';
      const keywords = ['JavaScript', 'React', 'Node.js', 'SQL'];

      const result = await llmTailorService.generateCoverLetter(resume, jobDesc, keywords);

      expect(result.coverLetter).toContain('Jane Smith');
      expect(result.coverLetter).toContain('InnovateInc');
      expect(result.coverLetter.length).toBeGreaterThan(200);
      expect(result.coverLetter.length).toBeLessThan(1000);
    });
  });
});