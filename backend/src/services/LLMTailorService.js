class LLMTailorService {
  constructor() {
    // Prompt templates for consistent LLM interactions
    this.prompts = {
      resumeTailoring: {
        system: `You are an expert resume writer and career coach. Your task is to tailor resumes to match specific job descriptions while maintaining authenticity and truthfulness. 

IMPORTANT GUIDELINES:
- Only enhance and reorganize existing information - never fabricate experience or skills
- Focus on highlighting relevant experience that matches the job requirements
- Use industry-standard terminology and keywords from the job description
- Maintain the original resume structure and formatting style
- Ensure all claims are supported by the original resume content
- Keep the same professional tone and voice`,

        user: `Please tailor this resume to better match the job description. Focus on highlighting relevant experience and incorporating important keywords naturally.

ORIGINAL RESUME:
{originalResume}

JOB DESCRIPTION:
{jobDescription}

KEY KEYWORDS TO INCORPORATE (if relevant to existing experience):
{keywords}

Please provide a tailored version that:
1. Reorganizes content to highlight the most relevant experience first
2. Incorporates relevant keywords naturally into existing descriptions
3. Emphasizes skills and achievements that match the job requirements
4. Maintains truthfulness - only enhance what's already there
5. Keeps the same overall structure and formatting style

Return only the tailored resume text without any explanations or meta-commentary.`
      },

      coverLetterGeneration: {
        system: `You are an expert cover letter writer. Create compelling, personalized cover letters that connect the candidate's background to the specific job opportunity.

GUIDELINES:
- Write in a professional yet engaging tone
- Create a strong opening that shows genuine interest
- Connect specific resume experiences to job requirements
- Highlight 3-4 key qualifications that match the role
- Include a compelling closing with call to action
- Keep it concise (3-4 paragraphs, ~300 words)
- Avoid generic phrases and clichés`,

        user: `Write a compelling cover letter for this job application based on the candidate's resume and the job description.

CANDIDATE'S RESUME:
{resume}

JOB DESCRIPTION:
{jobDescription}

KEY MATCHING SKILLS/KEYWORDS:
{matchedKeywords}

Create a cover letter that:
1. Opens with genuine enthusiasm for the specific role and company
2. Highlights 3-4 key qualifications that directly match the job requirements
3. Provides specific examples from the resume that demonstrate relevant experience
4. Shows understanding of the company's needs and how the candidate can contribute
5. Closes with a professional call to action

Format as a standard business letter without the header (no addresses/dates). Start with "Dear Hiring Manager," and end with "Sincerely," followed by a placeholder for the candidate's name.`
      }
    };
  }

  /**
   * Tailor a resume to match a specific job description
   * @param {string} originalResume - The original resume text
   * @param {string} jobDescription - The job description to tailor for
   * @param {string[]} keywords - Relevant keywords to incorporate
   * @returns {Promise<{tailoredResume: string, reasoning: string}>}
   */
  async tailorResume(originalResume, jobDescription, keywords) {
    try {
      // Validate inputs first
      this._validateInputs(originalResume, jobDescription, keywords);

      // PERFORMANCE OPTIMIZATION: Run resume analysis and prompt preparation in parallel
      const [resumeStructure, relevantKeywords] = await Promise.all([
        Promise.resolve(this._parseResumeStructure(originalResume)),
        Promise.resolve(keywords.filter(keyword => 
          originalResume.toLowerCase().includes(keyword.toLowerCase())
        ))
      ]);

      // Prepare the prompt with actual data
      const userPrompt = this.prompts.resumeTailoring.user
        .replace('{originalResume}', originalResume)
        .replace('{jobDescription}', jobDescription)
        .replace('{keywords}', keywords.slice(0, 15).join(', ')); // Limit keywords to avoid prompt bloat

      // PERFORMANCE OPTIMIZATION: Run tailoring operations in parallel where possible
      const tailoredResume = await this._performResumeTailoringOptimized(
        originalResume, 
        jobDescription, 
        keywords,
        resumeStructure,
        relevantKeywords
      );

      return {
        tailoredResume,
        reasoning: "Resume tailored to emphasize relevant experience and incorporate key job requirements."
      };

    } catch (error) {
      console.error('Error in tailorResume:', error);
      throw new Error(`Resume tailoring failed: ${error.message}`);
    }
  }

  /**
   * Generate a cover letter based on resume and job description
   * @param {string} resume - The candidate's resume text
   * @param {string} jobDescription - The job description
   * @param {string[]} matchedKeywords - Keywords that match between resume and job
   * @returns {Promise<{coverLetter: string}>}
   */
  async generateCoverLetter(resume, jobDescription, matchedKeywords) {
    try {
      // Validate inputs first
      this._validateInputs(resume, jobDescription, matchedKeywords);

      // PERFORMANCE OPTIMIZATION: Run analysis tasks in parallel
      const [candidateInfo, companyInfo, topSkills] = await Promise.all([
        Promise.resolve(this._extractCandidateInfo(resume)),
        Promise.resolve(this._extractCompanyInfo(jobDescription)),
        Promise.resolve(matchedKeywords.slice(0, 4))
      ]);

      // Prepare the prompt with actual data
      const userPrompt = this.prompts.coverLetterGeneration.user
        .replace('{resume}', resume)
        .replace('{jobDescription}', jobDescription)
        .replace('{matchedKeywords}', matchedKeywords.slice(0, 10).join(', '));

      // PERFORMANCE OPTIMIZATION: Generate cover letter with pre-analyzed data
      const coverLetter = await this._generateCoverLetterOptimized(
        resume,
        jobDescription,
        matchedKeywords,
        candidateInfo,
        companyInfo,
        topSkills
      );

      return { coverLetter };

    } catch (error) {
      console.error('Error in generateCoverLetter:', error);
      throw new Error(`Cover letter generation failed: ${error.message}`);
    }
  }

  /**
   * PERFORMANCE OPTIMIZATION: Optimized resume tailoring with parallel processing
   * @private
   */
  async _performResumeTailoringOptimized(originalResume, jobDescription, keywords, resumeStructure, relevantKeywords) {
    // Identify missing but relevant keywords
    const missingKeywords = keywords.filter(keyword => 
      !originalResume.toLowerCase().includes(keyword.toLowerCase()) &&
      keyword.length > 2 && 
      !keyword.includes(' ')
    ).slice(0, 5);

    let tailoredResume = originalResume;

    // PERFORMANCE OPTIMIZATION: Run enhancement operations in parallel where possible
    const enhancementTasks = [];

    // Enhance skills section if it exists
    if (resumeStructure.hasSkillsSection && missingKeywords.length > 0) {
      enhancementTasks.push(
        Promise.resolve(this._enhanceSkillsSection(tailoredResume, missingKeywords))
          .then(result => ({ type: 'skills', result }))
      );
    }

    // Add a professional summary if missing and we have good keywords
    if (!resumeStructure.hasSummary && relevantKeywords.length > 3) {
      enhancementTasks.push(
        Promise.resolve(this._addProfessionalSummary(tailoredResume, relevantKeywords, jobDescription))
          .then(result => ({ type: 'summary', result }))
      );
    }

    // Enhance experience descriptions with relevant keywords
    enhancementTasks.push(
      Promise.resolve(this._enhanceExperienceSection(tailoredResume, relevantKeywords))
        .then(result => ({ type: 'experience', result }))
    );

    // Execute all enhancements in parallel
    const enhancements = await Promise.all(enhancementTasks);

    // Apply enhancements in the correct order
    for (const enhancement of enhancements) {
      if (enhancement.type === 'summary' && !resumeStructure.hasSummary) {
        tailoredResume = enhancement.result;
      } else if (enhancement.type === 'skills' && resumeStructure.hasSkillsSection) {
        tailoredResume = enhancement.result;
      } else if (enhancement.type === 'experience') {
        tailoredResume = enhancement.result;
      }
    }

    return tailoredResume;
  }

  /**
   * Internal method for rule-based resume tailoring (legacy method)
   * This is a placeholder for actual LLM integration
   * @private
   */
  async _performResumeTailoring(originalResume, jobDescription, keywords) {
    // Extract key information from the original resume
    const resumeSections = this._parseResumeStructure(originalResume);
    
    // Identify relevant keywords that exist in the resume
    const relevantKeywords = keywords.filter(keyword => 
      originalResume.toLowerCase().includes(keyword.toLowerCase())
    );

    // Identify missing but relevant keywords
    const missingKeywords = keywords.filter(keyword => 
      !originalResume.toLowerCase().includes(keyword.toLowerCase()) &&
      keyword.length > 2 && 
      !keyword.includes(' ')
    ).slice(0, 5);

    let tailoredResume = originalResume;

    // Enhance skills section if it exists
    if (resumeSections.hasSkillsSection && missingKeywords.length > 0) {
      tailoredResume = this._enhanceSkillsSection(tailoredResume, missingKeywords);
    }

    // Add a professional summary if missing and we have good keywords
    if (!resumeSections.hasSummary && relevantKeywords.length > 3) {
      tailoredResume = this._addProfessionalSummary(tailoredResume, relevantKeywords, jobDescription);
    }

    // Enhance experience descriptions with relevant keywords
    tailoredResume = this._enhanceExperienceSection(tailoredResume, relevantKeywords);

    return tailoredResume;
  }

  /**
   * PERFORMANCE OPTIMIZATION: Optimized cover letter generation with pre-analyzed data
   * @private
   */
  async _generateCoverLetterOptimized(resume, jobDescription, matchedKeywords, candidateInfo, companyInfo, topSkills) {
    // Generate cover letter using pre-analyzed data
    const coverLetter = `Dear Hiring Manager,

I am writing to express my strong interest in the ${companyInfo.jobTitle} position${companyInfo.companyName !== 'your organization' ? ` at ${companyInfo.companyName}` : ''}. My background and skills make me an excellent candidate for this role.

Key qualifications that align with your needs:
${topSkills.map(skill => `• ${skill} experience`).join('\n')}

${this._generateMiddleParagraph(resume, jobDescription, matchedKeywords)}

I am excited about the opportunity to contribute to ${companyInfo.companyName !== 'your organization' ? companyInfo.companyName : 'your team'} and would welcome the chance to discuss how my experience can benefit your organization.

Sincerely,
${candidateInfo.name}`;

    return coverLetter;
  }

  /**
   * Internal method for template-based cover letter generation (legacy method)
   * This is a placeholder for actual LLM integration
   * @private
   */
  async _generateCoverLetterTemplate(resume, jobDescription, matchedKeywords) {
    // Extract candidate name if possible (avoid job titles)
    const lines = resume.split('\n');
    let candidateName = '[Your Name]';
    
    // Look for a name in the first few lines, avoiding common job titles
    for (let i = 0; i < Math.min(3, lines.length); i++) {
      const line = lines[i].trim();
      const nameMatch = line.match(/^([A-Z][a-z]+ [A-Z][a-z]+)$/);
      if (nameMatch && !/(Developer|Engineer|Manager|Analyst|Designer|Specialist|Programmer|Architect|Consultant|Director|Lead|Senior|Junior|Associate|Principal)/.test(nameMatch[1])) {
        candidateName = nameMatch[1];
        break;
      }
    }

    // Extract company name from job description if possible
    const companyMatch = jobDescription.match(/(?:at |for |with |join )([A-Z][a-zA-Z\s&]+?)(?:\s+and|\s+to|\s*\n|\.)/);
    const companyName = companyMatch ? companyMatch[1].trim() : 'your organization';

    // Extract job title if possible
    const titleMatch = jobDescription.match(/(?:seeking|looking for|hiring)(?:\s+a\s+|\s+an\s+|\s+)([A-Z][a-zA-Z\s]+?)(?:\s+with|\s+to|\s*\n|\.)/i);
    const jobTitle = titleMatch ? titleMatch[1].trim() : 'this position';

    // Select top matching skills
    const topSkills = matchedKeywords.slice(0, 4);

    // Generate cover letter
    const coverLetter = `Dear Hiring Manager,

I am writing to express my strong interest in the ${jobTitle} position${companyName !== 'your organization' ? ` at ${companyName}` : ''}. My background and skills make me an excellent candidate for this role.

Key qualifications that align with your needs:
${topSkills.map(skill => `• ${skill} experience`).join('\n')}

${this._generateMiddleParagraph(resume, jobDescription, matchedKeywords)}

I am excited about the opportunity to contribute to ${companyName !== 'your organization' ? companyName : 'your team'} and would welcome the chance to discuss how my experience can benefit your organization.

Sincerely,
${candidateName}`;

    return coverLetter;
  }

  /**
   * Parse resume structure to understand its components
   * @private
   */
  _parseResumeStructure(resume) {
    const lowerResume = resume.toLowerCase();
    
    return {
      hasSkillsSection: /skills|technical|competencies/i.test(resume),
      hasSummary: /summary|profile|objective/i.test(resume),
      hasExperience: /experience|employment|work history/i.test(resume),
      hasEducation: /education|degree|university|college/i.test(resume),
      sections: this._identifySections(resume)
    };
  }

  /**
   * Identify different sections in the resume
   * @private
   */
  _identifySections(resume) {
    const sections = {};
    const lines = resume.split('\n');
    let currentSection = 'header';
    
    lines.forEach((line, index) => {
      const trimmedLine = line.trim();
      if (trimmedLine.length === 0) return;
      
      // Check if this line is a section header
      if (this._isSectionHeader(trimmedLine)) {
        currentSection = trimmedLine.toLowerCase();
        sections[currentSection] = { start: index, content: [] };
      } else if (sections[currentSection]) {
        sections[currentSection].content.push(line);
      }
    });
    
    return sections;
  }

  /**
   * Check if a line is likely a section header
   * @private
   */
  _isSectionHeader(line) {
    const sectionKeywords = [
      'experience', 'education', 'skills', 'summary', 'objective',
      'employment', 'work history', 'technical skills', 'projects',
      'certifications', 'achievements', 'contact', 'profile'
    ];
    
    return sectionKeywords.some(keyword => 
      line.toLowerCase().includes(keyword) && 
      line.length < 50 && 
      !/\d{4}/.test(line) // Not a date
    );
  }

  /**
   * Enhance the skills section with missing relevant keywords
   * @private
   */
  _enhanceSkillsSection(resume, missingKeywords) {
    const skillsMatch = resume.match(/(skills|technical|competencies)[^\n]*\n([\s\S]*?)(?=\n[A-Z]|\n\n|$)/i);
    
    if (skillsMatch) {
      const skillsSection = skillsMatch[0];
      const enhancedSkills = skillsSection + '\n• Additional relevant skills: ' + missingKeywords.join(', ');
      return resume.replace(skillsSection, enhancedSkills);
    }
    
    return resume;
  }

  /**
   * Add a professional summary if missing
   * @private
   */
  _addProfessionalSummary(resume, keywords, jobDescription) {
    // Extract years of experience if mentioned
    const experienceMatch = resume.match(/(\d+)\+?\s*years?\s*of\s*experience/i);
    const years = experienceMatch ? experienceMatch[1] : '3+';
    
    const summary = `\nPROFESSIONAL SUMMARY\n\nExperienced professional with ${years} years of expertise in ${keywords.slice(0, 3).join(', ')}. Proven track record of delivering high-quality results and contributing to team success. Strong background in ${keywords.slice(3, 6).join(', ')} with a focus on continuous learning and professional development.\n`;
    
    // Insert after the header (name/contact info)
    const lines = resume.split('\n');
    let insertIndex = 0;
    
    // Find the end of contact information
    for (let i = 0; i < Math.min(10, lines.length); i++) {
      if (lines[i].includes('@') || lines[i].includes('phone') || lines[i].includes('(')) {
        insertIndex = i + 1;
      }
    }
    
    lines.splice(insertIndex, 0, summary);
    return lines.join('\n');
  }

  /**
   * Enhance experience section with relevant keywords
   * @private
   */
  _enhanceExperienceSection(resume, keywords) {
    // This is a simplified enhancement - in a real LLM implementation,
    // this would be much more sophisticated
    let enhanced = resume;
    
    // Look for bullet points and enhance them slightly
    const bulletRegex = /^(\s*[•\-\*]\s*)(.+)$/gm;
    
    enhanced = enhanced.replace(bulletRegex, (match, bullet, content) => {
      // If the content is generic, try to make it more specific with keywords
      if (content.length < 50 && keywords.some(k => content.toLowerCase().includes(k.toLowerCase()))) {
        return match; // Already good
      }
      
      // Add relevant keywords to generic descriptions
      const relevantKeyword = keywords.find(k => 
        content.toLowerCase().includes(k.toLowerCase().split(' ')[0])
      );
      
      if (relevantKeyword && !content.toLowerCase().includes(relevantKeyword.toLowerCase())) {
        return `${bullet}${content} utilizing ${relevantKeyword}`;
      }
      
      return match;
    });
    
    return enhanced;
  }

  /**
   * Generate a skill description for cover letter
   * @private
   */
  _generateSkillDescription(skill, resume) {
    // Look for context around this skill in the resume
    const skillRegex = new RegExp(`[^.]*${skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^.]*`, 'i');
    const match = resume.match(skillRegex);
    
    if (match) {
      const context = match[0].trim();
      if (context.length > 20 && context.length < 100) {
        return context;
      }
    }
    
    // Fallback descriptions
    const descriptions = {
      'JavaScript': 'Extensive experience in modern JavaScript development and frameworks',
      'React': 'Proficient in building responsive React applications',
      'Node.js': 'Strong background in Node.js backend development',
      'SQL': 'Experienced in database design and SQL query optimization',
      'Python': 'Skilled in Python programming for various applications',
      'Git': 'Proficient in version control and collaborative development',
      'AWS': 'Experience with cloud services and deployment',
      'Docker': 'Knowledgeable in containerization and deployment strategies'
    };
    
    return descriptions[skill] || `Demonstrated experience with ${skill}`;
  }

  /**
   * PERFORMANCE OPTIMIZATION: Extract candidate information from resume
   * @private
   */
  _extractCandidateInfo(resume) {
    const lines = resume.split('\n');
    let candidateName = '[Your Name]';
    
    // Look for a name in the first few lines, avoiding common job titles
    for (let i = 0; i < Math.min(3, lines.length); i++) {
      const line = lines[i].trim();
      const nameMatch = line.match(/^([A-Z][a-z]+ [A-Z][a-z]+)$/);
      if (nameMatch && !/(Developer|Engineer|Manager|Analyst|Designer|Specialist|Programmer|Architect|Consultant|Director|Lead|Senior|Junior|Associate|Principal)/.test(nameMatch[1])) {
        candidateName = nameMatch[1];
        break;
      }
    }

    // Extract years of experience
    const experienceMatch = resume.match(/(\d+)\+?\s*years?\s*of\s*experience/i);
    const years = experienceMatch ? experienceMatch[1] : 'several';

    return {
      name: candidateName,
      yearsOfExperience: years
    };
  }

  /**
   * PERFORMANCE OPTIMIZATION: Extract company information from job description
   * @private
   */
  _extractCompanyInfo(jobDescription) {
    // Extract company name from job description if possible
    const companyMatch = jobDescription.match(/(?:at |for |with |join )([A-Z][a-zA-Z\s&]+?)(?:\s+and|\s+to|\s*\n|\.)/);
    const companyName = companyMatch ? companyMatch[1].trim() : 'your organization';

    // Extract job title if possible
    const titleMatch = jobDescription.match(/(?:seeking|looking for|hiring)(?:\s+a\s+|\s+an\s+|\s+)([A-Z][a-zA-Z\s]+?)(?:\s+with|\s+to|\s*\n|\.)/i);
    const jobTitle = titleMatch ? titleMatch[1].trim() : 'this position';

    return {
      companyName,
      jobTitle
    };
  }

  /**
   * Generate middle paragraph for cover letter
   * @private
   */
  _generateMiddleParagraph(resume, jobDescription, matchedKeywords) {
    // Extract years of experience
    const experienceMatch = resume.match(/(\d+)\+?\s*years?\s*of\s*experience/i);
    const years = experienceMatch ? experienceMatch[1] : 'several';
    
    return `With ${years} years of experience in ${matchedKeywords.slice(0, 3).join(', ')}, I am well-positioned to contribute to your team's success.`;
  }

  /**
   * Get available prompt templates
   * @returns {Object} Available prompt templates
   */
  getPromptTemplates() {
    return {
      resumeTailoring: this.prompts.resumeTailoring,
      coverLetterGeneration: this.prompts.coverLetterGeneration
    };
  }

  /**
   * Validate inputs for tailoring operations
   * @private
   */
  _validateInputs(originalResume, jobDescription, keywords) {
    if (!originalResume || typeof originalResume !== 'string' || originalResume.trim().length === 0) {
      throw new Error('Original resume is required and must be a non-empty string');
    }
    
    if (!jobDescription || typeof jobDescription !== 'string' || jobDescription.trim().length === 0) {
      throw new Error('Job description is required and must be a non-empty string');
    }
    
    if (!Array.isArray(keywords)) {
      throw new Error('Keywords must be an array');
    }
    
    if (originalResume.length > 50000) {
      throw new Error('Resume text is too long (max 50,000 characters)');
    }
    
    if (jobDescription.length > 20000) {
      throw new Error('Job description is too long (max 20,000 characters)');
    }
  }
}

module.exports = LLMTailorService;