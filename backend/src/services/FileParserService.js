const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');

class FileParserService {
  /**
   * Parse uploaded file based on its type
   * @param {Buffer} buffer - File buffer
   * @param {string} mimetype - File MIME type
   * @param {string} originalname - Original filename
   * @returns {Promise<{text: string, error?: string}>}
   */
  async parseFile(buffer, mimetype, originalname) {
    try {
      switch (mimetype) {
        case 'application/pdf':
          return await this.parsePDF(buffer);
        case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
          return await this.parseDOCX(buffer);
        case 'text/plain':
          return this.parseTXT(buffer);
        default:
          return {
            text: '',
            error: `Unsupported file type: ${mimetype}. Please upload PDF, DOCX, or TXT files.`
          };
      }
    } catch (error) {
      console.error(`Error parsing file ${originalname}:`, error);
      return {
        text: '',
        error: `Failed to parse ${originalname}. The file may be corrupted or password-protected.`
      };
    }
  }

  /**
   * Parse PDF file using pdf-parse
   * @param {Buffer} buffer - PDF file buffer
   * @returns {Promise<{text: string, error?: string}>}
   */
  async parsePDF(buffer) {
    try {
      if (!buffer || buffer.length === 0) {
        return {
          text: '',
          error: 'PDF file is empty or corrupted'
        };
      }

      const data = await pdfParse(buffer);
      
      if (!data.text || data.text.trim().length === 0) {
        return {
          text: '',
          error: 'PDF appears to be empty or contains only images. Please ensure your resume has extractable text.'
        };
      }

      // Clean up the extracted text
      const cleanedText = this.cleanExtractedText(data.text);
      
      return {
        text: cleanedText,
        metadata: {
          pages: data.numpages,
          info: data.info
        }
      };
    } catch (error) {
      console.error('PDF parsing error:', error);
      
      if (error.message.includes('Invalid PDF')) {
        return {
          text: '',
          error: 'Invalid PDF file. Please ensure the file is not corrupted.'
        };
      }
      
      if (error.message.includes('password')) {
        return {
          text: '',
          error: 'Password-protected PDFs are not supported. Please upload an unprotected version.'
        };
      }
      
      return {
        text: '',
        error: 'Failed to parse PDF file. Please try a different file or format.'
      };
    }
  }

  /**
   * Parse DOCX file using mammoth
   * @param {Buffer} buffer - DOCX file buffer
   * @returns {Promise<{text: string, error?: string}>}
   */
  async parseDOCX(buffer) {
    try {
      if (!buffer || buffer.length === 0) {
        return {
          text: '',
          error: 'DOCX file is empty or corrupted'
        };
      }

      const result = await mammoth.extractRawText({ buffer });
      
      if (!result.value || result.value.trim().length === 0) {
        return {
          text: '',
          error: 'DOCX file appears to be empty. Please ensure your resume contains text.'
        };
      }

      // Clean up the extracted text
      const cleanedText = this.cleanExtractedText(result.value);
      
      // Log any conversion messages (warnings)
      if (result.messages && result.messages.length > 0) {
        console.log('DOCX conversion messages:', result.messages);
      }
      
      return {
        text: cleanedText,
        messages: result.messages
      };
    } catch (error) {
      console.error('DOCX parsing error:', error);
      
      if (error.message.includes('not a valid zip file')) {
        return {
          text: '',
          error: 'Invalid DOCX file format. Please ensure the file is not corrupted.'
        };
      }
      
      return {
        text: '',
        error: 'Failed to parse DOCX file. Please try a different file or format.'
      };
    }
  }

  /**
   * Parse plain text file
   * @param {Buffer} buffer - Text file buffer
   * @returns {{text: string, error?: string}}
   */
  parseTXT(buffer) {
    try {
      if (!buffer || buffer.length === 0) {
        return {
          text: '',
          error: 'Text file is empty'
        };
      }

      // Try different encodings
      let text;
      try {
        // Try UTF-8 first
        text = buffer.toString('utf8');
      } catch (error) {
        try {
          // Fallback to latin1
          text = buffer.toString('latin1');
        } catch (error) {
          // Last resort - ascii
          text = buffer.toString('ascii');
        }
      }

      if (!text || text.trim().length === 0) {
        return {
          text: '',
          error: 'Text file appears to be empty'
        };
      }

      // Clean up the text
      const cleanedText = this.cleanExtractedText(text);
      
      return {
        text: cleanedText
      };
    } catch (error) {
      console.error('TXT parsing error:', error);
      return {
        text: '',
        error: 'Failed to parse text file. Please ensure the file contains valid text.'
      };
    }
  }

  /**
   * Clean and normalize extracted text
   * @param {string} text - Raw extracted text
   * @returns {string} - Cleaned text
   */
  cleanExtractedText(text) {
    if (!text) return '';

    return text
      // Remove excessive whitespace
      .replace(/\s+/g, ' ')
      // Remove multiple consecutive line breaks
      .replace(/\n\s*\n\s*\n/g, '\n\n')
      // Trim whitespace from start and end
      .trim()
      // Remove any null characters
      .replace(/\0/g, '')
      // Remove any control characters except newlines and tabs
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
  }

  /**
   * Validate file before parsing
   * @param {Object} file - Multer file object
   * @returns {{valid: boolean, error?: string}}
   */
  validateFile(file) {
    if (!file) {
      return {
        valid: false,
        error: 'No file provided'
      };
    }

    const allowedTypes = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain'
    ];

    if (!allowedTypes.includes(file.mimetype)) {
      return {
        valid: false,
        error: `Unsupported file type: ${file.mimetype}. Please upload PDF, DOCX, or TXT files.`
      };
    }

    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      return {
        valid: false,
        error: `File size (${(file.size / 1024 / 1024).toFixed(2)}MB) exceeds the 5MB limit.`
      };
    }

    if (file.size === 0) {
      return {
        valid: false,
        error: 'File is empty'
      };
    }

    return { valid: true };
  }

  /**
   * Get file type information
   * @param {string} mimetype - File MIME type
   * @returns {{type: string, extension: string}}
   */
  getFileTypeInfo(mimetype) {
    const typeMap = {
      'application/pdf': { type: 'PDF', extension: 'pdf' },
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': { type: 'DOCX', extension: 'docx' },
      'text/plain': { type: 'TXT', extension: 'txt' }
    };

    return typeMap[mimetype] || { type: 'Unknown', extension: 'unknown' };
  }
}

module.exports = FileParserService;