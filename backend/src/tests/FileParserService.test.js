const FileParserService = require('../services/FileParserService');
const fs = require('fs');
const path = require('path');

describe('FileParserService', () => {
  let fileParserService;

  beforeEach(() => {
    fileParserService = new FileParserService();
  });

  describe('validateFile', () => {
    test('should return valid for PDF file', () => {
      const mockFile = {
        mimetype: 'application/pdf',
        size: 1024 * 1024, // 1MB
        originalname: 'resume.pdf'
      };

      const result = fileParserService.validateFile(mockFile);
      expect(result.valid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    test('should return valid for DOCX file', () => {
      const mockFile = {
        mimetype: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        size: 2 * 1024 * 1024, // 2MB
        originalname: 'resume.docx'
      };

      const result = fileParserService.validateFile(mockFile);
      expect(result.valid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    test('should return valid for TXT file', () => {
      const mockFile = {
        mimetype: 'text/plain',
        size: 500 * 1024, // 500KB
        originalname: 'resume.txt'
      };

      const result = fileParserService.validateFile(mockFile);
      expect(result.valid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    test('should reject unsupported file types', () => {
      const mockFile = {
        mimetype: 'image/jpeg',
        size: 1024 * 1024,
        originalname: 'image.jpg'
      };

      const result = fileParserService.validateFile(mockFile);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('Unsupported file type');
    });

    test('should reject files larger than 5MB', () => {
      const mockFile = {
        mimetype: 'application/pdf',
        size: 6 * 1024 * 1024, // 6MB
        originalname: 'large-resume.pdf'
      };

      const result = fileParserService.validateFile(mockFile);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('exceeds the 5MB limit');
    });

    test('should reject empty files', () => {
      const mockFile = {
        mimetype: 'application/pdf',
        size: 0,
        originalname: 'empty.pdf'
      };

      const result = fileParserService.validateFile(mockFile);
      expect(result.valid).toBe(false);
      expect(result.error).toBe('File is empty');
    });

    test('should reject null file', () => {
      const result = fileParserService.validateFile(null);
      expect(result.valid).toBe(false);
      expect(result.error).toBe('No file provided');
    });
  });

  describe('parseTXT', () => {
    test('should parse plain text successfully', () => {
      const textContent = 'John Doe\nSoftware Engineer\nExperience with JavaScript and React';
      const buffer = Buffer.from(textContent, 'utf8');

      const result = fileParserService.parseTXT(buffer);
      expect(result.text).toContain('John Doe');
      expect(result.text).toContain('Software Engineer');
      expect(result.text).toContain('JavaScript');
      expect(result.error).toBeUndefined();
    });

    test('should handle empty text file', () => {
      const buffer = Buffer.from('', 'utf8');

      const result = fileParserService.parseTXT(buffer);
      expect(result.text).toBe('');
      expect(result.error).toBe('Text file appears to be empty');
    });

    test('should handle null buffer', () => {
      const result = fileParserService.parseTXT(null);
      expect(result.text).toBe('');
      expect(result.error).toBe('Text file is empty');
    });

    test('should clean up excessive whitespace', () => {
      const textContent = 'John    Doe\n\n\n\nSoftware     Engineer\n\n\nJavaScript';
      const buffer = Buffer.from(textContent, 'utf8');

      const result = fileParserService.parseTXT(buffer);
      expect(result.text).not.toContain('    '); // Multiple spaces should be cleaned
      expect(result.text).not.toContain('\n\n\n'); // Multiple newlines should be cleaned
    });
  });

  describe('cleanExtractedText', () => {
    test('should remove excessive whitespace', () => {
      const dirtyText = 'John    Doe\n\n\n\nSoftware     Engineer';
      const cleanText = fileParserService.cleanExtractedText(dirtyText);
      
      expect(cleanText).toBe('John Doe\n\nSoftware Engineer');
    });

    test('should handle empty string', () => {
      const cleanText = fileParserService.cleanExtractedText('');
      expect(cleanText).toBe('');
    });

    test('should handle null input', () => {
      const cleanText = fileParserService.cleanExtractedText(null);
      expect(cleanText).toBe('');
    });

    test('should remove control characters', () => {
      const dirtyText = 'John\x00Doe\x01Software\x02Engineer';
      const cleanText = fileParserService.cleanExtractedText(dirtyText);
      
      expect(cleanText).toBe('JohnDoeSoftwareEngineer');
    });

    test('should preserve newlines and tabs', () => {
      const text = 'John Doe\nSoftware Engineer\tJavaScript';
      const cleanText = fileParserService.cleanExtractedText(text);
      
      expect(cleanText).toContain('\n');
      expect(cleanText).toContain('\t');
    });
  });

  describe('getFileTypeInfo', () => {
    test('should return correct info for PDF', () => {
      const info = fileParserService.getFileTypeInfo('application/pdf');
      expect(info.type).toBe('PDF');
      expect(info.extension).toBe('pdf');
    });

    test('should return correct info for DOCX', () => {
      const info = fileParserService.getFileTypeInfo('application/vnd.openxmlformats-officedocument.wordprocessingml.document');
      expect(info.type).toBe('DOCX');
      expect(info.extension).toBe('docx');
    });

    test('should return correct info for TXT', () => {
      const info = fileParserService.getFileTypeInfo('text/plain');
      expect(info.type).toBe('TXT');
      expect(info.extension).toBe('txt');
    });

    test('should return unknown for unsupported type', () => {
      const info = fileParserService.getFileTypeInfo('image/jpeg');
      expect(info.type).toBe('Unknown');
      expect(info.extension).toBe('unknown');
    });
  });

  describe('parseFile', () => {
    test('should route to correct parser based on mimetype', async () => {
      const textContent = 'John Doe - Software Engineer';
      const buffer = Buffer.from(textContent, 'utf8');

      const result = await fileParserService.parseFile(buffer, 'text/plain', 'resume.txt');
      expect(result.text).toContain('John Doe');
      expect(result.error).toBeUndefined();
    });

    test('should return error for unsupported mimetype', async () => {
      const buffer = Buffer.from('test', 'utf8');

      const result = await fileParserService.parseFile(buffer, 'image/jpeg', 'image.jpg');
      expect(result.text).toBe('');
      expect(result.error).toContain('Unsupported file type');
    });

    test('should handle parsing errors gracefully', async () => {
      // Mock a parsing error by passing invalid data
      const invalidBuffer = null;

      const result = await fileParserService.parseFile(invalidBuffer, 'text/plain', 'test.txt');
      expect(result.text).toBe('');
      expect(result.error).toContain('Failed to parse');
    });
  });

  describe('Integration with real file parsing', () => {
    // These tests would require actual PDF/DOCX files for full integration testing
    // For now, we'll test the error handling paths

    test('should handle PDF parsing errors', async () => {
      const invalidPDFBuffer = Buffer.from('This is not a PDF file', 'utf8');

      const result = await fileParserService.parseFile(invalidPDFBuffer, 'application/pdf', 'fake.pdf');
      expect(result.text).toBe('');
      expect(result.error).toBeDefined();
    });

    test('should handle DOCX parsing errors', async () => {
      const invalidDOCXBuffer = Buffer.from('This is not a DOCX file', 'utf8');

      const result = await fileParserService.parseFile(invalidDOCXBuffer, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'fake.docx');
      expect(result.text).toBe('');
      expect(result.error).toBeDefined();
    });
  });
});