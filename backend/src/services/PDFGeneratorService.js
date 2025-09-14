const puppeteer = require('puppeteer');
const markdownPdf = require('markdown-pdf');
const fs = require('fs').promises;
const path = require('path');

class PDFGeneratorService {
  constructor() {
    this.tempDir = path.join(__dirname, '../../temp');
    this.ensureTempDir();
  }

  async ensureTempDir() {
    try {
      await fs.access(this.tempDir);
    } catch (error) {
      await fs.mkdir(this.tempDir, { recursive: true });
    }
  }

  /**
   * Generate PDF from Markdown content using puppeteer for better formatting
   * @param {string} markdownContent - The markdown content to convert
   * @param {string} filename - The filename for the PDF
   * @returns {Promise<Buffer>} - PDF file buffer
   */
  async generatePDF(markdownContent, filename = 'document') {
    let browser = null;
    
    try {
      // Convert markdown to HTML
      const htmlContent = this.markdownToHtml(markdownContent);
      
      // Launch puppeteer browser
      browser = await puppeteer.launch({
        headless: 'new',
        args: ['--no-sandbox', '--disable-setuid-sandbox']
      });
      
      const page = await browser.newPage();
      
      // Set content and wait for any dynamic content to load
      await page.setContent(htmlContent, { waitUntil: 'networkidle0' });
      
      // Generate PDF with professional formatting
      const pdfBuffer = await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: {
          top: '1in',
          right: '1in',
          bottom: '1in',
          left: '1in'
        },
        displayHeaderFooter: false
      });
      
      return pdfBuffer;
      
    } catch (error) {
      console.error('Error generating PDF:', error);
      throw new Error(`PDF generation failed: ${error.message}`);
    } finally {
      if (browser) {
        await browser.close();
      }
    }
  }

  /**
   * Generate PDF using markdown-pdf as fallback method
   * @param {string} markdownContent - The markdown content to convert
   * @param {string} filename - The filename for the PDF
   * @returns {Promise<Buffer>} - PDF file buffer
   */
  async generatePDFFallback(markdownContent, filename = 'document') {
    return new Promise((resolve, reject) => {
      const options = {
        paperFormat: 'A4',
        paperBorder: '1in',
        renderDelay: 1000,
        type: 'pdf'
      };

      markdownPdf(options).from.string(markdownContent).to.buffer((err, buffer) => {
        if (err) {
          reject(new Error(`PDF generation failed: ${err.message}`));
        } else {
          resolve(buffer);
        }
      });
    });
  }

  /**
   * Convert markdown to HTML with professional styling
   * @param {string} markdown - The markdown content
   * @returns {string} - HTML content with CSS styling
   */
  markdownToHtml(markdown) {
    // Simple markdown to HTML conversion
    let html = markdown
      // Headers
      .replace(/^### (.*$)/gim, '<h3>$1</h3>')
      .replace(/^## (.*$)/gim, '<h2>$1</h2>')
      .replace(/^# (.*$)/gim, '<h1>$1</h1>')
      // Bold
      .replace(/\*\*(.*)\*\*/gim, '<strong>$1</strong>')
      // Italic
      .replace(/\*(.*)\*/gim, '<em>$1</em>')
      // Line breaks
      .replace(/\n\n/gim, '</p><p>')
      // Lists
      .replace(/^\* (.*$)/gim, '<li>$1</li>')
      .replace(/(<li>.*<\/li>)/gims, '<ul>$1</ul>')
      // Links
      .replace(/\[([^\]]+)\]\(([^)]+)\)/gim, '<a href="$2">$1</a>');

    // Wrap in paragraphs if not already wrapped
    if (!html.includes('<p>')) {
      html = '<p>' + html + '</p>';
    }

    // Professional CSS styling for resumes
    const styledHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <style>
          body {
            font-family: 'Arial', 'Helvetica', sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 800px;
            margin: 0 auto;
            padding: 20px;
          }
          h1 {
            color: #2c3e50;
            border-bottom: 2px solid #3498db;
            padding-bottom: 10px;
            margin-bottom: 20px;
            font-size: 28px;
          }
          h2 {
            color: #34495e;
            margin-top: 25px;
            margin-bottom: 15px;
            font-size: 22px;
            border-left: 4px solid #3498db;
            padding-left: 15px;
          }
          h3 {
            color: #34495e;
            margin-top: 20px;
            margin-bottom: 10px;
            font-size: 18px;
          }
          p {
            margin-bottom: 12px;
            text-align: justify;
          }
          ul {
            margin-bottom: 15px;
            padding-left: 20px;
          }
          li {
            margin-bottom: 5px;
          }
          strong {
            color: #2c3e50;
          }
          a {
            color: #3498db;
            text-decoration: none;
          }
          a:hover {
            text-decoration: underline;
          }
          .contact-info {
            text-align: center;
            margin-bottom: 30px;
            padding: 15px;
            background-color: #f8f9fa;
            border-radius: 5px;
          }
        </style>
      </head>
      <body>
        ${html}
      </body>
      </html>
    `;

    return styledHtml;
  }

  /**
   * Get appropriate filename with extension
   * @param {string} type - Document type ('resume' or 'cover-letter')
   * @param {string} format - File format ('pdf' or 'markdown')
   * @returns {string} - Formatted filename
   */
  getFilename(type, format) {
    const timestamp = new Date().toISOString().slice(0, 10);
    const sanitizedType = type.replace(/[^a-zA-Z0-9-]/g, '-');
    
    if (format === 'pdf') {
      return `${sanitizedType}-${timestamp}.pdf`;
    } else {
      return `${sanitizedType}-${timestamp}.md`;
    }
  }

  /**
   * Get MIME type for file format
   * @param {string} format - File format ('pdf' or 'markdown')
   * @returns {string} - MIME type
   */
  getMimeType(format) {
    switch (format.toLowerCase()) {
      case 'pdf':
        return 'application/pdf';
      case 'markdown':
      case 'md':
        return 'text/markdown';
      default:
        return 'application/octet-stream';
    }
  }

  /**
   * Validate document type and format
   * @param {string} type - Document type
   * @param {string} format - File format
   * @returns {Object} - Validation result
   */
  validateRequest(type, format) {
    const validTypes = ['resume', 'cover-letter'];
    const validFormats = ['pdf', 'markdown', 'md'];

    if (!validTypes.includes(type)) {
      return {
        valid: false,
        error: `Invalid document type. Supported types: ${validTypes.join(', ')}`
      };
    }

    if (!validFormats.includes(format.toLowerCase())) {
      return {
        valid: false,
        error: `Invalid format. Supported formats: ${validFormats.join(', ')}`
      };
    }

    return { valid: true };
  }

  /**
   * Clean up temporary files (if any were created)
   */
  async cleanup() {
    try {
      const files = await fs.readdir(this.tempDir);
      const now = Date.now();
      const maxAge = 60 * 60 * 1000; // 1 hour

      for (const file of files) {
        const filePath = path.join(this.tempDir, file);
        const stats = await fs.stat(filePath);
        
        if (now - stats.mtime.getTime() > maxAge) {
          await fs.unlink(filePath);
        }
      }
    } catch (error) {
      console.warn('Cleanup warning:', error.message);
    }
  }
}

module.exports = PDFGeneratorService;