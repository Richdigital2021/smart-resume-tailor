const PDFGeneratorService = require('../services/PDFGeneratorService');
const fs = require('fs').promises;
const path = require('path');

describe('PDFGeneratorService', () => {
  let pdfGeneratorService;

  beforeEach(() => {
    pdfGeneratorService = new PDFGeneratorService();
  });

  afterEach(async () => {
    // Clean up any temporary files
    await pdfGeneratorService.cleanup();
  });

  describe('validateRequest', () => {
    test('should validate correct document types and formats', () => {
      const validCombinations = [
        { type: 'resume', format: 'pdf' },
        { type: 'resume', format: 'markdown' },
        { type: 'cover-letter', format: 'pdf' },
        { type: 'cover-letter', format: 'md' }
      ];

      validCombinations.forEach(({ type, format }) => {
        const result = pdfGeneratorService.validateRequest(type, format);
        expect(result.valid).toBe(true);
      });
    });

    test('should reject invalid document types', () => {
      const result = pdfGeneratorService.validateRequest('invalid-type', 'pdf');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('Invalid document type');
    });

    test('should reject invalid formats', () => {
      const result = pdfGeneratorService.validateRequest('resume', 'invalid-format');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('Invalid format');
    });
  });

  describe('getFilename', () => {
    test('should generate correct PDF filename', () => {
      const filename = pdfGeneratorService.getFilename('resume', 'pdf');
      expect(filename).toMatch(/^resume-\d{4}-\d{2}-\d{2}\.pdf$/);
    });

    test('should generate correct Markdown filename', () => {
      const filename = pdfGeneratorService.getFilename('cover-letter', 'markdown');
      expect(filename).toMatch(/^cover-letter-\d{4}-\d{2}-\d{2}\.md$/);
    });

    test('should sanitize document type in filename', () => {
      const filename = pdfGeneratorService.getFilename('resume test!@#', 'pdf');
      expect(filename).toMatch(/^resume-test----\d{4}-\d{2}-\d{2}\.pdf$/);
    });
  });

  describe('getMimeType', () => {
    test('should return correct MIME type for PDF', () => {
      expect(pdfGeneratorService.getMimeType('pdf')).toBe('application/pdf');
    });

    test('should return correct MIME type for Markdown', () => {
      expect(pdfGeneratorService.getMimeType('markdown')).toBe('text/markdown');
      expect(pdfGeneratorService.getMimeType('md')).toBe('text/markdown');
    });

    test('should return default MIME type for unknown format', () => {
      expect(pdfGeneratorService.getMimeType('unknown')).toBe('application/octet-stream');
    });
  });

  describe('markdownToHtml', () => {
    test('should convert basic markdown to HTML', () => {
      const markdown = '# Title\n\n## Subtitle\n\nThis is **bold** and *italic* text.';
      const html = pdfGeneratorService.markdownToHtml(markdown);
      
      expect(html).toContain('<h1>Title</h1>');
      expect(html).toContain('<h2>Subtitle</h2>');
      expect(html).toContain('<strong>bold</strong>');
      expect(html).toContain('<em>italic</em>');
      expect(html).toContain('<!DOCTYPE html>');
      expect(html).toContain('<style>');
    });

    test('should convert lists to HTML', () => {
      const markdown = '* Item 1\n* Item 2\n* Item 3';
      const html = pdfGeneratorService.markdownToHtml(markdown);
      
      expect(html).toContain('<ul>');
      expect(html).toContain('<li>Item 1</li>');
      expect(html).toContain('<li>Item 2</li>');
      expect(html).toContain('<li>Item 3</li>');
    });

    test('should convert links to HTML', () => {
      const markdown = 'Visit [Google](https://google.com) for search.';
      const html = pdfGeneratorService.markdownToHtml(markdown);
      
      expect(html).toContain('<a href="https://google.com">Google</a>');
    });

    test('should handle empty content', () => {
      const html = pdfGeneratorService.markdownToHtml('');
      expect(html).toContain('<!DOCTYPE html>');
      expect(html).toContain('<body>');
    });
  });

  describe('generatePDF', () => {
    test('should generate PDF from markdown content', async () => {
      const markdown = '# Test Resume\n\n## Experience\n\nSoftware Developer at **Tech Corp**\n\n* Built web applications\n* Worked with React and Node.js';
      
      const pdfBuffer = await pdfGeneratorService.generatePDF(markdown, 'test-resume');
      
      expect(Buffer.isBuffer(pdfBuffer)).toBe(true);
      expect(pdfBuffer.length).toBeGreaterThan(0);
      
      // Check PDF header
      const pdfHeader = pdfBuffer.toString('ascii', 0, 4);
      expect(pdfHeader).toBe('%PDF');
    }, 30000); // Increase timeout for PDF generation

    test('should handle PDF generation errors gracefully', async () => {
      // Test with extremely large content that might cause memory issues
      const largeContent = '# Test\n'.repeat(10000); // Reduced size to avoid timeout
      
      // This test mainly ensures the method doesn't crash the process
      try {
        const result = await pdfGeneratorService.generatePDF(largeContent, 'test');
        expect(Buffer.isBuffer(result)).toBe(true);
      } catch (error) {
        expect(error.message).toContain('PDF generation failed');
      }
    }, 30000);
  });

  describe('generatePDFFallback', () => {
    test('should generate PDF using fallback method', async () => {
      const markdown = '# Test Document\n\nThis is a test document for fallback PDF generation.';
      
      const pdfBuffer = await pdfGeneratorService.generatePDFFallback(markdown, 'test-fallback');
      
      expect(Buffer.isBuffer(pdfBuffer)).toBe(true);
      expect(pdfBuffer.length).toBeGreaterThan(0);
    }, 15000);

    test('should handle fallback PDF generation errors', async () => {
      // Test with undefined content
      try {
        const result = await pdfGeneratorService.generatePDFFallback(undefined, 'test');
        // If it succeeds, it should still be a buffer
        expect(Buffer.isBuffer(result)).toBe(true);
      } catch (error) {
        expect(error.message).toContain('PDF generation failed');
      }
    });
  });

  describe('cleanup', () => {
    test('should clean up old temporary files', async () => {
      // This test mainly ensures the cleanup method doesn't throw errors
      await expect(pdfGeneratorService.cleanup()).resolves.not.toThrow();
    });

    test('should handle cleanup errors gracefully', async () => {
      // Mock fs.readdir to throw an error
      const originalReaddir = fs.readdir;
      fs.readdir = jest.fn().mockRejectedValue(new Error('Access denied'));

      // Should not throw, just log a warning
      await expect(pdfGeneratorService.cleanup()).resolves.not.toThrow();

      // Restore original function
      fs.readdir = originalReaddir;
    });
  });

  describe('integration tests', () => {
    test('should handle complete resume PDF generation workflow', async () => {
      const resumeMarkdown = `# John Doe
## Software Engineer

### Contact Information
- Email: john.doe@email.com
- Phone: (555) 123-4567
- LinkedIn: linkedin.com/in/johndoe

### Experience

#### Senior Software Engineer | Tech Corp | 2020-Present
* Led development of microservices architecture
* Implemented CI/CD pipelines using Docker and Kubernetes
* Mentored junior developers and conducted code reviews

#### Software Engineer | StartupXYZ | 2018-2020
* Built responsive web applications using **React** and **Node.js**
* Collaborated with cross-functional teams in Agile environment
* Optimized database queries resulting in 40% performance improvement

### Skills
* **Languages**: JavaScript, Python, Java, TypeScript
* **Frameworks**: React, Express.js, Django, Spring Boot
* **Tools**: Docker, Kubernetes, AWS, Git, Jenkins`;

      const pdfBuffer = await pdfGeneratorService.generatePDF(resumeMarkdown, 'john-doe-resume');
      
      expect(Buffer.isBuffer(pdfBuffer)).toBe(true);
      expect(pdfBuffer.length).toBeGreaterThan(1000); // Should be a substantial PDF
      
      // Verify it's a valid PDF
      const pdfHeader = pdfBuffer.toString('ascii', 0, 4);
      expect(pdfHeader).toBe('%PDF');
    }, 30000);

    test('should handle complete cover letter PDF generation workflow', async () => {
      const coverLetterMarkdown = `# Cover Letter

**John Doe**  
Software Engineer  
john.doe@email.com  
(555) 123-4567

---

**Date**: ${new Date().toLocaleDateString()}

**Hiring Manager**  
Tech Company Inc.  
123 Business Ave  
City, State 12345

Dear Hiring Manager,

I am writing to express my strong interest in the **Senior Software Engineer** position at Tech Company Inc. With over 5 years of experience in full-stack development and a proven track record of delivering scalable solutions, I am confident that I would be a valuable addition to your team.

## Why I'm a Great Fit

* **Technical Expertise**: Proficient in React, Node.js, Python, and cloud technologies
* **Leadership Experience**: Led cross-functional teams and mentored junior developers
* **Problem-Solving Skills**: Successfully optimized systems resulting in 40% performance improvements

I am particularly excited about the opportunity to work on cutting-edge projects and contribute to your company's mission of innovation in technology.

Thank you for considering my application. I look forward to discussing how my skills and experience can contribute to your team's success.

Sincerely,  
**John Doe**`;

      const pdfBuffer = await pdfGeneratorService.generatePDF(coverLetterMarkdown, 'john-doe-cover-letter');
      
      expect(Buffer.isBuffer(pdfBuffer)).toBe(true);
      expect(pdfBuffer.length).toBeGreaterThan(1000);
      
      // Verify it's a valid PDF
      const pdfHeader = pdfBuffer.toString('ascii', 0, 4);
      expect(pdfHeader).toBe('%PDF');
    }, 30000);
  });
});