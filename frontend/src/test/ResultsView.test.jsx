import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ResultsView from '../components/ResultsView';

// Mock fetch for download functionality
global.fetch = vi.fn();

// Mock URL.createObjectURL and related methods
global.URL.createObjectURL = vi.fn(() => 'mock-url');
global.URL.revokeObjectURL = vi.fn();

describe('ResultsView', () => {
  const mockOnBackToUpload = vi.fn();
  
  const mockResults = {
    originalResume: 'Original resume content with React and JavaScript skills',
    tailoredResume: 'Tailored resume content with React, JavaScript, and Node.js skills',
    coverLetter: 'Dear Hiring Manager, I am excited to apply for this React developer position...',
    keywordsMatched: ['React', 'JavaScript', 'Node.js'],
    atsScoreBefore: 65,
    atsScoreAfter: 85,
    improvement: 20,
    processingTime: 3.2
  };

  beforeEach(() => {
    vi.clearAllMocks();
    // Reset DOM
    document.body.innerHTML = '';
  });

  describe('Rendering', () => {
    it('should render all main sections', () => {
      render(<ResultsView results={mockResults} onBackToUpload={mockOnBackToUpload} />);

      expect(screen.getByText('← Back to Upload')).toBeInTheDocument();
      expect(screen.getByText('Processed in 3.2s')).toBeInTheDocument();
      expect(screen.getByText('ATS Score Before')).toBeInTheDocument();
      expect(screen.getByText('ATS Score After')).toBeInTheDocument();
      expect(screen.getByText('Keywords Matched (3)')).toBeInTheDocument();
      expect(screen.getByText('Original Resume')).toBeInTheDocument();
      expect(screen.getByText('Tailored Resume')).toBeInTheDocument();
      expect(screen.getByText('Generated Cover Letter')).toBeInTheDocument();
    });

    it('should display ATS scores correctly', () => {
      render(<ResultsView results={mockResults} onBackToUpload={mockOnBackToUpload} />);

      expect(screen.getByText('65%')).toBeInTheDocument();
      expect(screen.getByText('85%')).toBeInTheDocument();
      expect(screen.getByText('+20% improvement')).toBeInTheDocument();
    });

    it('should display matched keywords', () => {
      render(<ResultsView results={mockResults} onBackToUpload={mockOnBackToUpload} />);

      expect(screen.getByText('React')).toBeInTheDocument();
      expect(screen.getByText('JavaScript')).toBeInTheDocument();
      expect(screen.getByText('Node.js')).toBeInTheDocument();
    });

    it('should render content with keyword highlighting', () => {
      render(<ResultsView results={mockResults} onBackToUpload={mockOnBackToUpload} />);

      // Check that content is rendered (KeywordHighlighter will be tested separately)
      expect(screen.getByText(/Original resume content/)).toBeInTheDocument();
      expect(screen.getByText(/Tailored resume content/)).toBeInTheDocument();
      expect(screen.getByText(/Dear Hiring Manager/)).toBeInTheDocument();
    });

    it('should render download buttons for resume and cover letter', () => {
      render(<ResultsView results={mockResults} onBackToUpload={mockOnBackToUpload} />);

      const pdfButtons = screen.getAllByText('📄 PDF');
      const markdownButtons = screen.getAllByText('📝 Markdown');

      expect(pdfButtons).toHaveLength(2); // One for resume, one for cover letter
      expect(markdownButtons).toHaveLength(2); // One for resume, one for cover letter
    });
  });

  describe('User Interactions', () => {
    it('should call onBackToUpload when back button is clicked', async () => {
      const user = userEvent.setup();
      render(<ResultsView results={mockResults} onBackToUpload={mockOnBackToUpload} />);

      const backButton = screen.getByText('← Back to Upload');
      await user.click(backButton);

      expect(mockOnBackToUpload).toHaveBeenCalledTimes(1);
    });

    it('should handle resume PDF download', async () => {
      const user = userEvent.setup();
      const mockBlob = new Blob(['pdf content'], { type: 'application/pdf' });
      
      fetch.mockResolvedValueOnce({
        ok: true,
        blob: () => Promise.resolve(mockBlob)
      });

      render(<ResultsView results={mockResults} onBackToUpload={mockOnBackToUpload} />);

      // Find the resume PDF download button (first PDF button)
      const resumeSection = screen.getByText('Tailored Resume').closest('.comparison-column');
      const pdfButton = resumeSection.querySelector('.download-btn.pdf');
      
      await user.click(pdfButton);

      expect(fetch).toHaveBeenCalledWith('/api/download/resume/pdf');
      expect(global.URL.createObjectURL).toHaveBeenCalledWith(mockBlob);
    });

    it('should handle resume Markdown download', async () => {
      const user = userEvent.setup();
      const mockBlob = new Blob(['markdown content'], { type: 'text/markdown' });
      
      fetch.mockResolvedValueOnce({
        ok: true,
        blob: () => Promise.resolve(mockBlob)
      });

      render(<ResultsView results={mockResults} onBackToUpload={mockOnBackToUpload} />);

      // Find the resume Markdown download button
      const resumeSection = screen.getByText('Tailored Resume').closest('.comparison-column');
      const markdownButton = resumeSection.querySelector('.download-btn.markdown');
      
      await user.click(markdownButton);

      expect(fetch).toHaveBeenCalledWith('/api/download/resume/markdown');
      expect(global.URL.createObjectURL).toHaveBeenCalledWith(mockBlob);
    });

    it('should handle cover letter PDF download', async () => {
      const user = userEvent.setup();
      const mockBlob = new Blob(['pdf content'], { type: 'application/pdf' });
      
      fetch.mockResolvedValueOnce({
        ok: true,
        blob: () => Promise.resolve(mockBlob)
      });

      render(<ResultsView results={mockResults} onBackToUpload={mockOnBackToUpload} />);

      // Find the cover letter PDF download button
      const coverLetterSection = screen.getByText('Generated Cover Letter').closest('.cover-letter-section');
      const pdfButton = coverLetterSection.querySelector('.download-btn.pdf');
      
      await user.click(pdfButton);

      expect(fetch).toHaveBeenCalledWith('/api/download/cover-letter/pdf');
      expect(global.URL.createObjectURL).toHaveBeenCalledWith(mockBlob);
    });

    it('should handle cover letter Markdown download', async () => {
      const user = userEvent.setup();
      const mockBlob = new Blob(['markdown content'], { type: 'text/markdown' });
      
      fetch.mockResolvedValueOnce({
        ok: true,
        blob: () => Promise.resolve(mockBlob)
      });

      render(<ResultsView results={mockResults} onBackToUpload={mockOnBackToUpload} />);

      // Find the cover letter Markdown download button
      const coverLetterSection = screen.getByText('Generated Cover Letter').closest('.cover-letter-section');
      const markdownButton = coverLetterSection.querySelector('.download-btn.markdown');
      
      await user.click(markdownButton);

      expect(fetch).toHaveBeenCalledWith('/api/download/cover-letter/markdown');
      expect(global.URL.createObjectURL).toHaveBeenCalledWith(mockBlob);
    });

    it('should handle download failure gracefully', async () => {
      const user = userEvent.setup();
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
      
      fetch.mockRejectedValueOnce(new Error('Network error'));

      render(<ResultsView results={mockResults} onBackToUpload={mockOnBackToUpload} />);

      const resumeSection = screen.getByText('Tailored Resume').closest('.comparison-column');
      const pdfButton = resumeSection.querySelector('.download-btn.pdf');
      
      await user.click(pdfButton);

      expect(consoleSpy).toHaveBeenCalledWith('Download error:', expect.any(Error));
      expect(alertSpy).toHaveBeenCalledWith('Download failed. Please try again.');
      
      consoleSpy.mockRestore();
      alertSpy.mockRestore();
    });

    it('should handle HTTP error responses in downloads', async () => {
      const user = userEvent.setup();
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
      
      fetch.mockResolvedValueOnce({
        ok: false,
        status: 404
      });

      render(<ResultsView results={mockResults} onBackToUpload={mockOnBackToUpload} />);

      const resumeSection = screen.getByText('Tailored Resume').closest('.comparison-column');
      const pdfButton = resumeSection.querySelector('.download-btn.pdf');
      
      await user.click(pdfButton);

      expect(consoleSpy).toHaveBeenCalledWith('Download error:', expect.any(Error));
      expect(alertSpy).toHaveBeenCalledWith('Download failed. Please try again.');
      
      consoleSpy.mockRestore();
      alertSpy.mockRestore();
    });
  });

  describe('Data Display', () => {
    it('should handle zero improvement correctly', () => {
      const resultsWithZeroImprovement = {
        ...mockResults,
        atsScoreBefore: 75,
        atsScoreAfter: 75,
        improvement: 0
      };

      render(<ResultsView results={resultsWithZeroImprovement} onBackToUpload={mockOnBackToUpload} />);

      expect(screen.getByText('+0% improvement')).toBeInTheDocument();
    });

    it('should handle negative improvement correctly', () => {
      const resultsWithNegativeImprovement = {
        ...mockResults,
        atsScoreBefore: 80,
        atsScoreAfter: 75,
        improvement: -5
      };

      render(<ResultsView results={resultsWithNegativeImprovement} onBackToUpload={mockOnBackToUpload} />);

      expect(screen.getByText('+-5% improvement')).toBeInTheDocument();
    });

    it('should handle empty keywords array', () => {
      const resultsWithNoKeywords = {
        ...mockResults,
        keywordsMatched: []
      };

      render(<ResultsView results={resultsWithNoKeywords} onBackToUpload={mockOnBackToUpload} />);

      expect(screen.getByText('Keywords Matched (0)')).toBeInTheDocument();
    });

    it('should handle large number of keywords', () => {
      const resultsWithManyKeywords = {
        ...mockResults,
        keywordsMatched: Array.from({ length: 20 }, (_, i) => `keyword${i + 1}`)
      };

      render(<ResultsView results={resultsWithManyKeywords} onBackToUpload={mockOnBackToUpload} />);

      expect(screen.getByText('Keywords Matched (20)')).toBeInTheDocument();
      expect(screen.getByText('keyword1')).toBeInTheDocument();
      expect(screen.getByText('keyword20')).toBeInTheDocument();
    });

    it('should format processing time correctly', () => {
      const resultsWithDifferentTime = {
        ...mockResults,
        processingTime: 12.567
      };

      render(<ResultsView results={resultsWithDifferentTime} onBackToUpload={mockOnBackToUpload} />);

      expect(screen.getByText('Processed in 12.567s')).toBeInTheDocument();
    });
  });

  describe('Layout and Structure', () => {
    it('should have proper CSS classes for styling', () => {
      render(<ResultsView results={mockResults} onBackToUpload={mockOnBackToUpload} />);

      expect(document.querySelector('.results-view')).toBeInTheDocument();
      expect(document.querySelector('.results-header')).toBeInTheDocument();
      expect(document.querySelector('.ats-scores')).toBeInTheDocument();
      expect(document.querySelector('.keywords-section')).toBeInTheDocument();
      expect(document.querySelector('.comparison-section')).toBeInTheDocument();
      expect(document.querySelector('.cover-letter-section')).toBeInTheDocument();
    });

    it('should have proper structure for side-by-side comparison', () => {
      render(<ResultsView results={mockResults} onBackToUpload={mockOnBackToUpload} />);

      const comparisonSection = document.querySelector('.comparison-section');
      const columns = comparisonSection.querySelectorAll('.comparison-column');
      
      expect(columns).toHaveLength(2);
      expect(columns[0].querySelector('.column-header h3').textContent).toBe('Original Resume');
      expect(columns[1].querySelector('.column-header h3').textContent).toBe('Tailored Resume');
    });

    it('should have download buttons only for tailored resume and cover letter', () => {
      render(<ResultsView results={mockResults} onBackToUpload={mockOnBackToUpload} />);

      const originalResumeColumn = screen.getByText('Original Resume').closest('.comparison-column');
      const tailoredResumeColumn = screen.getByText('Tailored Resume').closest('.comparison-column');
      
      expect(originalResumeColumn.querySelector('.download-buttons')).toBeNull();
      expect(tailoredResumeColumn.querySelector('.download-buttons')).not.toBeNull();
    });
  });

  describe('Accessibility', () => {
    it('should have proper button roles and labels', () => {
      render(<ResultsView results={mockResults} onBackToUpload={mockOnBackToUpload} />);

      const backButton = screen.getByRole('button', { name: '← Back to Upload' });
      expect(backButton).toBeInTheDocument();

      const downloadButtons = screen.getAllByRole('button');
      expect(downloadButtons.length).toBeGreaterThan(1);
    });

    it('should be keyboard navigable', async () => {
      const user = userEvent.setup();
      render(<ResultsView results={mockResults} onBackToUpload={mockOnBackToUpload} />);

      // Tab through interactive elements
      await user.tab();
      expect(screen.getByText('← Back to Upload')).toHaveFocus();

      await user.tab();
      // Should focus on first download button
      expect(document.activeElement.textContent).toContain('PDF');
    });

    it('should have proper semantic structure', () => {
      render(<ResultsView results={mockResults} onBackToUpload={mockOnBackToUpload} />);

      // Check for proper heading hierarchy
      const headings = screen.getAllByRole('heading', { level: 3 });
      expect(headings.length).toBeGreaterThan(0);
      
      expect(screen.getByRole('heading', { name: 'ATS Score Before' })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'ATS Score After' })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: /Keywords Matched/ })).toBeInTheDocument();
    });
  });

  describe('Edge Cases', () => {
    it('should handle missing or undefined results gracefully', () => {
      const incompleteResults = {
        originalResume: 'Content',
        tailoredResume: 'Content',
        // Missing other properties
      };

      expect(() => {
        render(<ResultsView results={incompleteResults} onBackToUpload={mockOnBackToUpload} />);
      }).not.toThrow();
    });

    it('should handle very long content', () => {
      const resultsWithLongContent = {
        ...mockResults,
        originalResume: 'A'.repeat(10000),
        tailoredResume: 'B'.repeat(10000),
        coverLetter: 'C'.repeat(10000)
      };

      render(<ResultsView results={resultsWithLongContent} onBackToUpload={mockOnBackToUpload} />);

      // Should render without issues
      expect(screen.getByText('Original Resume')).toBeInTheDocument();
      expect(screen.getByText('Tailored Resume')).toBeInTheDocument();
    });

    it('should handle special characters in content', () => {
      const resultsWithSpecialChars = {
        ...mockResults,
        originalResume: 'Content with special chars: <>&"\'',
        tailoredResume: 'Content with émojis 🚀 and ñ characters',
        keywordsMatched: ['C++', '.NET', 'Node.js']
      };

      render(<ResultsView results={resultsWithSpecialChars} onBackToUpload={mockOnBackToUpload} />);

      expect(screen.getByText('C++')).toBeInTheDocument();
      expect(screen.getByText('.NET')).toBeInTheDocument();
    });
  });
});