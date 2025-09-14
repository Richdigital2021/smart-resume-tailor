class ATSScorerService {
  constructor() {
    // Weights for different scoring factors
    this.weights = {
      keywordMatch: 0.6,      // 60% - Primary factor
      keywordDensity: 0.2,    // 20% - Keyword frequency
      contentLength: 0.1,     // 10% - Appropriate content length
      formatting: 0.1         // 10% - Basic formatting score
    };

    // Scoring thresholds
    this.thresholds = {
      minContentLength: 200,
      maxContentLength: 2000,
      optimalKeywordDensity: 0.02, // 2% keyword density
      maxKeywordDensity: 0.05      // 5% max before penalty
    };
  }

  /**
   * Calculate ATS compatibility score for resume text
   * @param {string} resumeText - The resume text to score
   * @param {string[]} keywords - Keywords from job description
   * @returns {number} - Score from 0-100
   */
  calculateScore(resumeText, keywords) {
    if (!resumeText || !Array.isArray(keywords) || keywords.length === 0) {
      return 0;
    }

    const keywordMatchScore = this._calculateKeywordMatchScore(resumeText, keywords);
    const keywordDensityScore = this._calculateKeywordDensityScore(resumeText, keywords);
    const contentLengthScore = this._calculateContentLengthScore(resumeText);
    const formattingScore = this._calculateFormattingScore(resumeText);

    const totalScore = (
      keywordMatchScore * this.weights.keywordMatch +
      keywordDensityScore * this.weights.keywordDensity +
      contentLengthScore * this.weights.contentLength +
      formattingScore * this.weights.formatting
    );

    return Math.round(Math.max(0, Math.min(100, totalScore)));
  }

  /**
   * Compare original and tailored scores
   * @param {number} originalScore - Original ATS score
   * @param {number} tailoredScore - Tailored ATS score
   * @returns {Object} - Comparison metrics
   */
  compareScores(originalScore, tailoredScore) {
    const improvement = tailoredScore - originalScore;
    const percentage = originalScore > 0 ? Math.round((improvement / originalScore) * 100) : 0;

    return {
      improvement,
      percentage,
      originalScore,
      tailoredScore,
      status: improvement > 0 ? 'improved' : improvement < 0 ? 'declined' : 'unchanged'
    };
  }

  /**
   * Get detailed scoring breakdown
   * @param {string} resumeText - The resume text
   * @param {string[]} keywords - Keywords from job description
   * @returns {Object} - Detailed scoring breakdown
   */
  getScoreBreakdown(resumeText, keywords) {
    if (!resumeText || !Array.isArray(keywords)) {
      return null;
    }

    const keywordMatchScore = this._calculateKeywordMatchScore(resumeText, keywords);
    const keywordDensityScore = this._calculateKeywordDensityScore(resumeText, keywords);
    const contentLengthScore = this._calculateContentLengthScore(resumeText);
    const formattingScore = this._calculateFormattingScore(resumeText);

    return {
      keywordMatch: {
        score: keywordMatchScore,
        weight: this.weights.keywordMatch,
        contribution: keywordMatchScore * this.weights.keywordMatch
      },
      keywordDensity: {
        score: keywordDensityScore,
        weight: this.weights.keywordDensity,
        contribution: keywordDensityScore * this.weights.keywordDensity
      },
      contentLength: {
        score: contentLengthScore,
        weight: this.weights.contentLength,
        contribution: contentLengthScore * this.weights.contentLength
      },
      formatting: {
        score: formattingScore,
        weight: this.weights.formatting,
        contribution: formattingScore * this.weights.formatting
      },
      totalScore: this.calculateScore(resumeText, keywords)
    };
  }

  /**
   * Calculate keyword match score (0-100)
   * @private
   */
  _calculateKeywordMatchScore(resumeText, keywords) {
    const resumeLower = resumeText.toLowerCase();
    let matchedCount = 0;
    let totalWeight = 0;

    keywords.forEach(keyword => {
      const keywordLower = keyword.toLowerCase();
      const weight = this._getKeywordWeight(keyword);
      totalWeight += weight;

      // Check for exact match
      if (resumeLower.includes(keywordLower)) {
        matchedCount += weight;
      } else {
        // Check for partial/fuzzy match
        const partialMatch = this._checkPartialMatch(resumeLower, keywordLower);
        if (partialMatch > 0) {
          matchedCount += weight * partialMatch;
        }
      }
    });

    return totalWeight > 0 ? (matchedCount / totalWeight) * 100 : 0;
  }

  /**
   * Calculate keyword density score (0-100)
   * @private
   */
  _calculateKeywordDensityScore(resumeText, keywords) {
    const words = resumeText.toLowerCase().match(/\b[a-zA-Z]+\b/g) || [];
    const totalWords = words.length;

    if (totalWords === 0) return 0;

    let keywordOccurrences = 0;
    keywords.forEach(keyword => {
      const keywordWords = keyword.toLowerCase().split(/\s+/);
      keywordWords.forEach(word => {
        keywordOccurrences += words.filter(w => w === word).length;
      });
    });

    const density = keywordOccurrences / totalWords;
    
    // Optimal density scoring
    if (density <= this.thresholds.optimalKeywordDensity) {
      return (density / this.thresholds.optimalKeywordDensity) * 100;
    } else if (density <= this.thresholds.maxKeywordDensity) {
      // Slight penalty for over-optimization
      return 100 - ((density - this.thresholds.optimalKeywordDensity) / 
                   (this.thresholds.maxKeywordDensity - this.thresholds.optimalKeywordDensity)) * 20;
    } else {
      // Heavy penalty for keyword stuffing
      return Math.max(60, 100 - (density * 1000));
    }
  }

  /**
   * Calculate content length score (0-100)
   * @private
   */
  _calculateContentLengthScore(resumeText) {
    const length = resumeText.length;

    if (length < this.thresholds.minContentLength) {
      return (length / this.thresholds.minContentLength) * 70; // Penalty for too short
    } else if (length <= this.thresholds.maxContentLength) {
      return 100; // Optimal range
    } else {
      // Gradual penalty for too long
      const excess = length - this.thresholds.maxContentLength;
      return Math.max(70, 100 - (excess / 1000) * 10);
    }
  }

  /**
   * Calculate basic formatting score (0-100)
   * @private
   */
  _calculateFormattingScore(resumeText) {
    let score = 100;

    // Check for basic structure indicators
    const hasHeaders = /^[A-Z\s]{3,}$/m.test(resumeText); // All caps headers
    const hasBulletPoints = /^[\s]*[-•*]\s/m.test(resumeText);
    const hasProperSpacing = resumeText.includes('\n\n');
    const hasEmail = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/.test(resumeText);
    const hasPhone = /\b\d{3}[-.]?\d{3}[-.]?\d{4}\b/.test(resumeText);

    // Deduct points for missing elements
    if (!hasHeaders) score -= 20;
    if (!hasBulletPoints) score -= 15;
    if (!hasProperSpacing) score -= 10;
    if (!hasEmail) score -= 10;
    if (!hasPhone) score -= 10;

    // Check for formatting issues
    const hasExcessiveSpacing = /\n{4,}/.test(resumeText);
    const hasLongLines = resumeText.split('\n').some(line => line.length > 120);
    
    if (hasExcessiveSpacing) score -= 10;
    if (hasLongLines) score -= 5;

    return Math.max(0, score);
  }

  /**
   * Get weight for keyword based on characteristics
   * @private
   */
  _getKeywordWeight(keyword) {
    // Technical terms and acronyms get higher weight
    if (/^[A-Z]{2,}$/.test(keyword)) return 1.5; // Acronyms
    if (keyword.includes('.') || keyword.includes('+')) return 1.3; // Tech with special chars
    if (keyword.length > 8) return 1.2; // Longer technical terms
    if (/\b(senior|lead|principal|architect|manager)\b/i.test(keyword)) return 1.4; // Seniority
    
    return 1.0; // Default weight
  }

  /**
   * Check for partial keyword matches
   * @private
   */
  _checkPartialMatch(text, keyword) {
    // For compound words or slight variations
    const keywordParts = keyword.split(/[-_\s]/);
    if (keywordParts.length > 1) {
      const matchedParts = keywordParts.filter(part => 
        part.length > 2 && text.includes(part.toLowerCase())
      );
      return matchedParts.length / keywordParts.length;
    }

    // For similar words (basic similarity)
    if (keyword.length > 5) {
      const similarity = this._calculateStringSimilarity(text, keyword);
      return similarity > 0.8 ? 0.7 : 0; // 70% credit for high similarity
    }

    return 0;
  }

  /**
   * Calculate basic string similarity
   * @private
   */
  _calculateStringSimilarity(text, keyword) {
    // Simple check if keyword appears as substring with minor variations
    const variations = [
      keyword,
      keyword + 's',
      keyword + 'ed',
      keyword + 'ing',
      keyword.slice(0, -1), // Remove last char
    ];

    return variations.some(variation => text.includes(variation)) ? 0.9 : 0;
  }
}

module.exports = ATSScorerService;