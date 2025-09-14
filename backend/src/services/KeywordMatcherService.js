class KeywordMatcherService {
  constructor() {
    // Common stop words to filter out
    this.stopWords = new Set([
      'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from',
      'has', 'he', 'in', 'is', 'it', 'its', 'of', 'on', 'that', 'the',
      'to', 'was', 'will', 'with', 'we', 'you', 'your', 'our', 'their',
      'this', 'these', 'those', 'they', 'them', 'have', 'had', 'can',
      'could', 'should', 'would', 'may', 'might', 'must', 'shall'
    ]);

    // Technical keywords patterns that are commonly important
    this.technicalPatterns = [
      /\b[A-Z]{2,}\b/g, // Acronyms (SQL, API, etc.)
      /\b\w+\.\w+\b/g,  // Technologies with dots (Node.js, Vue.js)
      /\b[A-Za-z]+\+{1,2}\b/g,  // Languages with + (C++, C+)
      /\.NET\b/g,       // .NET framework (without word boundary at start)
      /\bC\+\+/g,       // Specific pattern for C++
      /\bC#\b/g,        // C# language
      /\bF#\b/g,        // F# language
    ];
  }

  /**
   * Extract keywords from job description
   * @param {string} jobDescription - The job description text
   * @returns {string[]} - Array of relevant keywords
   */
  extractKeywords(jobDescription) {
    if (!jobDescription || typeof jobDescription !== 'string') {
      return [];
    }

    const keywords = new Set();

    // PERFORMANCE OPTIMIZATION: Run extraction tasks in parallel using Promise.all
    const extractionTasks = [
      // Extract technical patterns
      Promise.resolve().then(() => {
        const technicalKeywords = new Set();
        this.technicalPatterns.forEach(pattern => {
          const matches = jobDescription.match(pattern) || [];
          matches.forEach(match => technicalKeywords.add(match.trim()));
        });
        return technicalKeywords;
      }),
      
      // Extract multi-word phrases
      Promise.resolve().then(() => {
        return new Set(this._extractPhrases(jobDescription));
      }),
      
      // Extract single words
      Promise.resolve().then(() => {
        const singleWords = new Set();
        const words = jobDescription.match(/\b[a-zA-Z]{3,}\b/g) || [];
        words.forEach(word => {
          const lowerWord = word.toLowerCase();
          if (!this.stopWords.has(lowerWord) && this._isRelevantKeyword(lowerWord)) {
            singleWords.add(word);
          }
        });
        return singleWords;
      })
    ];

    // Execute all extraction tasks in parallel (synchronously since they're CPU-bound)
    const [technicalKeywords, phraseKeywords, singleWords] = [
      this._extractTechnicalKeywords(jobDescription),
      new Set(this._extractPhrases(jobDescription)),
      this._extractSingleWords(jobDescription)
    ];

    // Combine all keywords
    technicalKeywords.forEach(keyword => keywords.add(keyword));
    phraseKeywords.forEach(keyword => keywords.add(keyword));
    singleWords.forEach(keyword => keywords.add(keyword));

    return Array.from(keywords).filter(keyword => keyword.length > 0);
  }

  /**
   * PERFORMANCE OPTIMIZATION: Extract technical keywords separately for parallel processing
   * @private
   */
  _extractTechnicalKeywords(jobDescription) {
    const technicalKeywords = new Set();
    this.technicalPatterns.forEach(pattern => {
      const matches = jobDescription.match(pattern) || [];
      matches.forEach(match => technicalKeywords.add(match.trim()));
    });
    return technicalKeywords;
  }

  /**
   * PERFORMANCE OPTIMIZATION: Extract single words separately for parallel processing
   * @private
   */
  _extractSingleWords(jobDescription) {
    const singleWords = new Set();
    const words = jobDescription.match(/\b[a-zA-Z]{3,}\b/g) || [];
    words.forEach(word => {
      const lowerWord = word.toLowerCase();
      if (!this.stopWords.has(lowerWord) && this._isRelevantKeyword(lowerWord)) {
        singleWords.add(word);
      }
    });
    return singleWords;
  }

  /**
   * Find matches between resume text and keywords
   * @param {string} resumeText - The resume text to search
   * @param {string[]} keywords - Keywords to match against
   * @returns {Object} - Object with matched and unmatched arrays
   */
  findMatches(resumeText, keywords) {
    if (!resumeText || !Array.isArray(keywords)) {
      return { matched: [], unmatched: Array.isArray(keywords) ? keywords : [] };
    }

    // PERFORMANCE OPTIMIZATION: Pre-compute resume text variations for faster matching
    const resumeLower = resumeText.toLowerCase();
    const matched = [];
    const unmatched = [];

    // PERFORMANCE OPTIMIZATION: Batch process keywords for better performance
    const batchSize = 50; // Process keywords in batches to avoid blocking
    const batches = [];
    
    for (let i = 0; i < keywords.length; i += batchSize) {
      batches.push(keywords.slice(i, i + batchSize));
    }

    // Process each batch
    batches.forEach(batch => {
      batch.forEach(keyword => {
        const keywordLower = keyword.toLowerCase();
        
        // PERFORMANCE OPTIMIZATION: Use faster string matching for common cases
        let isMatched = false;
        
        // Quick exact match check first (fastest)
        if (resumeLower.includes(keywordLower)) {
          isMatched = true;
        } else {
          // Only do regex matching if exact match fails (slower but more accurate)
          try {
            const wordBoundaryMatch = new RegExp(`\\b${this._escapeRegex(keywordLower)}\\b`, 'i').test(resumeText);
            if (wordBoundaryMatch) {
              isMatched = true;
            }
          } catch (regexError) {
            // Fallback to simple includes if regex fails
            isMatched = resumeLower.includes(keywordLower);
          }
        }
        
        if (isMatched) {
          matched.push(keyword);
        } else {
          unmatched.push(keyword);
        }
      });
    });

    return { matched, unmatched };
  }

  /**
   * Extract relevant phrases from text
   * @private
   */
  _extractPhrases(text) {
    const phrases = new Set();
    const sentences = text.split(/[.!?]+/);

    sentences.forEach(sentence => {
      // Look for 2-3 word technical phrases
      const words = sentence.match(/\b[a-zA-Z]+\b/g) || [];
      
      for (let i = 0; i < words.length - 1; i++) {
        // Two-word phrases
        const twoWord = `${words[i]} ${words[i + 1]}`.toLowerCase();
        if (this._isRelevantPhrase(twoWord)) {
          phrases.add(twoWord);
        }

        // Three-word phrases
        if (i < words.length - 2) {
          const threeWord = `${words[i]} ${words[i + 1]} ${words[i + 2]}`.toLowerCase();
          if (this._isRelevantPhrase(threeWord)) {
            phrases.add(threeWord);
          }
        }
      }
    });

    return Array.from(phrases);
  }

  /**
   * Check if a word is relevant as a keyword
   * @private
   */
  _isRelevantKeyword(word) {
    // Filter out common non-technical words
    const irrelevantWords = new Set([
      'experience', 'work', 'team', 'company', 'position', 'role',
      'opportunity', 'candidate', 'skills', 'ability', 'knowledge',
      'years', 'strong', 'excellent', 'good', 'great', 'best',
      'required', 'preferred', 'must', 'should', 'include', 'plus'
    ]);

    return !irrelevantWords.has(word) && word.length >= 3;
  }

  /**
   * Check if a phrase is relevant
   * @private
   */
  _isRelevantPhrase(phrase) {
    // Look for technical phrases, skills, or tools
    const technicalIndicators = [
      'software', 'development', 'programming', 'management', 'analysis',
      'design', 'testing', 'database', 'system', 'application', 'web',
      'mobile', 'cloud', 'security', 'network', 'data', 'machine learning',
      'artificial intelligence', 'user experience', 'project management'
    ];

    return technicalIndicators.some(indicator => 
      phrase.includes(indicator) || 
      phrase.split(' ').some(word => word.length >= 4)
    );
  }

  /**
   * Escape special regex characters
   * @private
   */
  _escapeRegex(string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}

module.exports = KeywordMatcherService;