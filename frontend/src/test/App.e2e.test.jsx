import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axios from 'axios';
import App from '../App';

// Mock axios
vi.mock('axios');
const mockedAxios = vi.mocked(axios);

// Mock fetch for download functionality
global.fetch = vi.fn();

// Mock URL.createObjectURL and related methods
global.URL.createObjectURL = vi.fn(() => 'mock-url');
global.URL.revokeObjectURL = vi.fn();

// Mock document methods for download functionality
Object.defineProperty(document, 'createElement', {
  value: vi.fn(() => ({
    style: {},
    click: vi.fn(),
    setAttribute: vi.fn(),
  })),
  writable: true,
});

Object.defineProperty(document.body, 'appendChild', {
  value: vi.fn(),
  writable: true,
});

Object.defineProperty(document.body, 'removeChild', {
  value: vi.fn(),
  writable: true,
});

describe('App End-to-End Workflow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset DOM
    document.body.innerHTML = '';
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  const mockSuccessResponse = {
    data: {
      success: true,
      data: {
        sessionId: 'test-session-123',
        originalResume: 'Original resume content with skills and experience',
        tailoredResume: 'Tailored resume content with enhanced skills and experience',
        coverLetter: 'Dear Hiring Manager, I am writing to express my interest...',
        keywordsMatched: ['React', 'JavaScript', 'Node.js'],
        keywordsUnmatched: ['Python', 'Django'],
        tailoredKeywordsMatched: ['React', 'JavaScript', 'Node.js', 'TypeScript'],
        tailoredKeywordsUnmatched: ['Python'],
        atsScoreBefore: 65,
        atsScoreAfter: 87,
        improvement: 22,
        improvementPercentage: 33.8,
        processingTime: 12.5,
        fileInfo: {
          originalName: 'resume.pdf',
          size: 1024,
          type: 'PDF',
          textLength: 1500
        },
        stats: {
          totalKeywords: 5,
          originalMatches: 3,
          tailoredMatches: 4,
          keywordsAdded: 1
        }
      },
      error: null
    }
  };
  des
cribe('Complete User Workflow', () => {
    it('should complete full upload-to-results workflow successfully', async () => {
      const user = userEvent.setup();
      mockedAxios.post.mockResolvedValue(mockSuccessResponse);

      render(<App />);

      // Verify initial upload view
      expect(screen.getByText('Smart Resume Tailor')).toBeInTheDocument();
      expect(screen.getByText('Upload Your Resume')).toBeInTheDocument();
      expect(screen.getByText('Job Description')).toBeInTheDocument();

      // Upload a file
      const file = new File(['resume content'], 'test-resume.pdf', { type: 'application/pdf' });
      const fileInput = screen.getByLabelText('Upload Your Resume');
      await user.upload(fileInput, file);

      // Verify file is selected
      expect(screen.getByText('test-resume.pdf')).toBeInTheDocument();

      // Enter job description
      const jobDescription = 'Looking for a React developer with Node.js experience';
      const textarea = screen.getByPlaceholderText('Paste the job description here...');
      await user.type(textarea, jobDescription);

      // Submit the form
      const submitButton = screen.getByRole('button', { name: 'Generate Tailored Resume' });
      expect(submitButton).not.toBeDisabled();
      await user.click(submitButton);

      // Verify API call
      expect(mockedAxios.post).toHaveBeenCalledWith('/api/tailor', expect.any(FormData), {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 15000,
      });

      // Wait for results to appear
      await waitFor(() => {
        expect(screen.getByText('← Back to Upload')).toBeInTheDocument();
      });

      // Verify results view elements
      expect(screen.getByText('ATS Score Before')).toBeInTheDocument();
      expect(screen.getByText('65%')).toBeInTheDocument();
      expect(screen.getByText('ATS Score After')).toBeInTheDocument();
      expect(screen.getByText('87%')).toBeInTheDocument();
      expect(screen.getByText('+22% improvement')).toBeInTheDocument();

      // Verify keywords section
      expect(screen.getByText('Keywords Matched (3)')).toBeInTheDocument();
      expect(screen.getByText('React')).toBeInTheDocument();
      expect(screen.getByText('JavaScript')).toBeInTheDocument();
      expect(screen.getByText('Node.js')).toBeInTheDocument();

      // Verify comparison sections
      expect(screen.getByText('Original Resume')).toBeInTheDocument();
      expect(screen.getByText('Tailored Resume')).toBeInTheDocument();
      expect(screen.getByText('Generated Cover Letter')).toBeInTheDocument();

      // Verify processing time
      expect(screen.getByText('Processed in 12.5s')).toBeInTheDocument();
    });

    it('should handle timeout errors gracefully', async () => {
      const user = userEvent.setup();
      const timeoutError = { code: 'ECONNABORTED' };
      mockedAxios.post.mockRejectedValue(timeoutError);

      render(<App />);

      // Upload file and enter job description
      const file = new File(['content'], 'resume.pdf', { type: 'application/pdf' });
      const fileInput = screen.getByLabelText('Upload Your Resume');
      await user.upload(fileInput, file);

      const textarea = screen.getByPlaceholderText('Paste the job description here...');
      await user.type(textarea, 'Job description');

      // Submit form
      const submitButton = screen.getByRole('button', { name: 'Generate Tailored Resume' });
      await user.click(submitButton);

      // Wait for error message
      await waitFor(() => {
        expect(screen.getByText('Processing timeout. Please try again with a smaller file.')).toBeInTheDocument();
      });

      // Verify we're still on upload view
      expect(screen.getByText('Upload Your Resume')).toBeInTheDocument();
    });

    it('should handle server errors gracefully', async () => {
      const user = userEvent.setup();
      const serverError = {
        response: {
          data: {
            success: false,
            error: { message: 'File parsing failed' }
          }
        }
      };
      mockedAxios.post.mockRejectedValue(serverError);

      render(<App />);

      // Upload file and enter job description
      const file = new File(['content'], 'resume.pdf', { type: 'application/pdf' });
      const fileInput = screen.getByLabelText('Upload Your Resume');
      await user.upload(fileInput, file);

      const textarea = screen.getByPlaceholderText('Paste the job description here...');
      await user.type(textarea, 'Job description');

      // Submit form
      const submitButton = screen.getByRole('button', { name: 'Generate Tailored Resume' });
      await user.click(submitButton);

      // Wait for error message
      await waitFor(() => {
        expect(screen.getByText('File parsing failed')).toBeInTheDocument();
      });
    });

    it('should handle network errors gracefully', async () => {
      const user = userEvent.setup();
      const networkError = new Error('Network Error');
      mockedAxios.post.mockRejectedValue(networkError);

      render(<App />);

      // Upload file and enter job description
      const file = new File(['content'], 'resume.pdf', { type: 'application/pdf' });
      const fileInput = screen.getByLabelText('Upload Your Resume');
      await user.upload(fileInput, file);

      const textarea = screen.getByPlaceholderText('Paste the job description here...');
      await user.type(textarea, 'Job description');

      // Submit form
      const submitButton = screen.getByRole('button', { name: 'Generate Tailored Resume' });
      await user.click(submitButton);

      // Wait for error message
      await waitFor(() => {
        expect(screen.getByText('Network error. Please check your connection and try again.')).toBeInTheDocument();
      });
    });

    it('should allow navigation back to upload from results', async () => {
      const user = userEvent.setup();
      mockedAxios.post.mockResolvedValue(mockSuccessResponse);

      render(<App />);

      // Complete upload workflow
      const file = new File(['content'], 'resume.pdf', { type: 'application/pdf' });
      const fileInput = screen.getByLabelText('Upload Your Resume');
      await user.upload(fileInput, file);

      const textarea = screen.getByPlaceholderText('Paste the job description here...');
      await user.type(textarea, 'Job description');

      const submitButton = screen.getByRole('button', { name: 'Generate Tailored Resume' });
      await user.click(submitButton);

      // Wait for results
      await waitFor(() => {
        expect(screen.getByText('← Back to Upload')).toBeInTheDocument();
      });

      // Click back button
      const backButton = screen.getByText('← Back to Upload');
      await user.click(backButton);

      // Verify we're back to upload view
      expect(screen.getByText('Upload Your Resume')).toBeInTheDocument();
      expect(screen.getByText('Job Description')).toBeInTheDocument();
      
      // Verify form is reset
      expect(screen.getByText('Drag and drop your resume here, or click to browse')).toBeInTheDocument();
    });
  });

  describe('Download Functionality', () => {
    beforeEach(() => {
      // Mock successful blob response
      global.fetch.mockResolvedValue({
        ok: true,
        blob: () => Promise.resolve(new Blob(['file content'], { type: 'application/pdf' }))
      });
    });

    it('should handle PDF downloads successfully', async () => {
      const user = userEvent.setup();
      mockedAxios.post.mockResolvedValue(mockSuccessResponse);

      render(<App />);

      // Complete upload workflow to get to results
      const file = new File(['content'], 'resume.pdf', { type: 'application/pdf' });
      const fileInput = screen.getByLabelText('Upload Your Resume');
      await user.upload(fileInput, file);

      const textarea = screen.getByPlaceholderText('Paste the job description here...');
      await user.type(textarea, 'Job description');

      const submitButton = screen.getByRole('button', { name: 'Generate Tailored Resume' });
      await user.click(submitButton);

      // Wait for results
      await waitFor(() => {
        expect(screen.getByText('← Back to Upload')).toBeInTheDocument();
      });

      // Find and click PDF download button for resume
      const pdfButtons = screen.getAllByText('📄 PDF');
      await user.click(pdfButtons[0]); // First PDF button (resume)

      // Verify fetch was called with correct parameters
      expect(global.fetch).toHaveBeenCalledWith('/api/download/test-session-123/resume/pdf');
    });

    it('should handle Markdown downloads successfully', async () => {
      const user = userEvent.setup();
      mockedAxios.post.mockResolvedValue(mockSuccessResponse);

      render(<App />);

      // Complete upload workflow to get to results
      const file = new File(['content'], 'resume.pdf', { type: 'application/pdf' });
      const fileInput = screen.getByLabelText('Upload Your Resume');
      await user.upload(fileInput, file);

      const textarea = screen.getByPlaceholderText('Paste the job description here...');
      await user.type(textarea, 'Job description');

      const submitButton = screen.getByRole('button', { name: 'Generate Tailored Resume' });
      await user.click(submitButton);

      // Wait for results
      await waitFor(() => {
        expect(screen.getByText('← Back to Upload')).toBeInTheDocument();
      });

      // Find and click Markdown download button for resume
      const markdownButtons = screen.getAllByText('📝 Markdown');
      await user.click(markdownButtons[0]); // First Markdown button (resume)

      // Verify fetch was called with correct parameters
      expect(global.fetch).toHaveBeenCalledWith('/api/download/test-session-123/resume/markdown');
    });

    it('should handle download errors gracefully', async () => {
      const user = userEvent.setup();
      mockedAxios.post.mockResolvedValue(mockSuccessResponse);
      
      // Mock fetch to return error
      global.fetch.mockResolvedValue({
        ok: false,
        json: () => Promise.resolve({
          error: { message: 'Session expired' }
        })
      });

      // Mock alert to capture error messages
      const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});

      render(<App />);

      // Complete upload workflow to get to results
      const file = new File(['content'], 'resume.pdf', { type: 'application/pdf' });
      const fileInput = screen.getByLabelText('Upload Your Resume');
      await user.upload(fileInput, file);

      const textarea = screen.getByPlaceholderText('Paste the job description here...');
      await user.type(textarea, 'Job description');

      const submitButton = screen.getByRole('button', { name: 'Generate Tailored Resume' });
      await user.click(submitButton);

      // Wait for results
      await waitFor(() => {
        expect(screen.getByText('← Back to Upload')).toBeInTheDocument();
      });

      // Try to download
      const pdfButtons = screen.getAllByText('📄 PDF');
      await user.click(pdfButtons[0]);

      // Wait for error alert
      await waitFor(() => {
        expect(alertSpy).toHaveBeenCalledWith('Download failed: Session expired. Please try again.');
      });

      alertSpy.mockRestore();
    });

    it('should handle cover letter downloads', async () => {
      const user = userEvent.setup();
      mockedAxios.post.mockResolvedValue(mockSuccessResponse);

      render(<App />);

      // Complete upload workflow to get to results
      const file = new File(['content'], 'resume.pdf', { type: 'application/pdf' });
      const fileInput = screen.getByLabelText('Upload Your Resume');
      await user.upload(fileInput, file);

      const textarea = screen.getByPlaceholderText('Paste the job description here...');
      await user.type(textarea, 'Job description');

      const submitButton = screen.getByRole('button', { name: 'Generate Tailored Resume' });
      await user.click(submitButton);

      // Wait for results
      await waitFor(() => {
        expect(screen.getByText('← Back to Upload')).toBeInTheDocument();
      });

      // Find cover letter section and download buttons
      expect(screen.getByText('Generated Cover Letter')).toBeInTheDocument();
      
      // Get all PDF buttons and click the cover letter one (should be the last one)
      const pdfButtons = screen.getAllByText('📄 PDF');
      await user.click(pdfButtons[pdfButtons.length - 1]); // Last PDF button (cover letter)

      // Verify fetch was called with correct parameters
      expect(global.fetch).toHaveBeenCalledWith('/api/download/test-session-123/cover-letter/pdf');
    });
  });

  describe('State Management', () => {
    it('should maintain loading state during processing', async () => {
      const user = userEvent.setup();
      
      // Create a promise that we can control
      let resolvePromise;
      const controlledPromise = new Promise((resolve) => {
        resolvePromise = resolve;
      });
      mockedAxios.post.mockReturnValue(controlledPromise);

      render(<App />);

      // Upload file and enter job description
      const file = new File(['content'], 'resume.pdf', { type: 'application/pdf' });
      const fileInput = screen.getByLabelText('Upload Your Resume');
      await user.upload(fileInput, file);

      const textarea = screen.getByPlaceholderText('Paste the job description here...');
      await user.type(textarea, 'Job description');

      // Submit form
      const submitButton = screen.getByRole('button', { name: 'Generate Tailored Resume' });
      await user.click(submitButton);

      // Verify loading state
      expect(screen.getByText('Processing...')).toBeInTheDocument();
      expect(submitButton).toBeDisabled();

      // Resolve the promise
      resolvePromise(mockSuccessResponse);

      // Wait for loading to complete
      await waitFor(() => {
        expect(screen.getByText('← Back to Upload')).toBeInTheDocument();
      });
    });

    it('should clear error state when navigating back to upload', async () => {
      const user = userEvent.setup();
      const serverError = {
        response: {
          data: {
            success: false,
            error: { message: 'Processing failed' }
          }
        }
      };
      mockedAxios.post.mockRejectedValueOnce(serverError);

      render(<App />);

      // Upload file and enter job description
      const file = new File(['content'], 'resume.pdf', { type: 'application/pdf' });
      const fileInput = screen.getByLabelText('Upload Your Resume');
      await user.upload(fileInput, file);

      const textarea = screen.getByPlaceholderText('Paste the job description here...');
      await user.type(textarea, 'Job description');

      // Submit form to trigger error
      const submitButton = screen.getByRole('button', { name: 'Generate Tailored Resume' });
      await user.click(submitButton);

      // Wait for error
      await waitFor(() => {
        expect(screen.getByText('Processing failed')).toBeInTheDocument();
      });

      // Now mock successful response for retry
      mockedAxios.post.mockResolvedValue(mockSuccessResponse);

      // Retry the same form (error should be cleared on new submission)
      await user.click(submitButton);

      // Wait for success
      await waitFor(() => {
        expect(screen.getByText('← Back to Upload')).toBeInTheDocument();
      });

      // Navigate back
      const backButton = screen.getByText('← Back to Upload');
      await user.click(backButton);

      // Verify error is cleared
      expect(screen.queryByText('Processing failed')).not.toBeInTheDocument();
    });

    it('should handle rapid successive submissions gracefully', async () => {
      const user = userEvent.setup();
      mockedAxios.post.mockResolvedValue(mockSuccessResponse);

      render(<App />);

      // Upload file and enter job description
      const file = new File(['content'], 'resume.pdf', { type: 'application/pdf' });
      const fileInput = screen.getByLabelText('Upload Your Resume');
      await user.upload(fileInput, file);

      const textarea = screen.getByPlaceholderText('Paste the job description here...');
      await user.type(textarea, 'Job description');

      const submitButton = screen.getByRole('button', { name: 'Generate Tailored Resume' });

      // Try to click multiple times rapidly
      await user.click(submitButton);
      await user.click(submitButton);
      await user.click(submitButton);

      // Should only make one API call
      expect(mockedAxios.post).toHaveBeenCalledTimes(1);

      // Wait for results
      await waitFor(() => {
        expect(screen.getByText('← Back to Upload')).toBeInTheDocument();
      });
    });
  });

  describe('Performance and Timeout Handling', () => {
    it('should enforce 15-second timeout on API requests', async () => {
      const user = userEvent.setup();
      mockedAxios.post.mockResolvedValue(mockSuccessResponse);

      render(<App />);

      // Upload file and enter job description
      const file = new File(['content'], 'resume.pdf', { type: 'application/pdf' });
      const fileInput = screen.getByLabelText('Upload Your Resume');
      await user.upload(fileInput, file);

      const textarea = screen.getByPlaceholderText('Paste the job description here...');
      await user.type(textarea, 'Job description');

      // Submit form
      const submitButton = screen.getByRole('button', { name: 'Generate Tailored Resume' });
      await user.click(submitButton);

      // Verify timeout is set correctly
      expect(mockedAxios.post).toHaveBeenCalledWith('/api/tailor', expect.any(FormData), {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 15000,
      });
    });

    it('should show appropriate loading indicators during processing', async () => {
      const user = userEvent.setup();
      
      // Mock a delayed response
      mockedAxios.post.mockImplementation(() => 
        new Promise(resolve => setTimeout(() => resolve(mockSuccessResponse), 100))
      );

      render(<App />);

      // Upload file and enter job description
      const file = new File(['content'], 'resume.pdf', { type: 'application/pdf' });
      const fileInput = screen.getByLabelText('Upload Your Resume');
      await user.upload(fileInput, file);

      const textarea = screen.getByPlaceholderText('Paste the job description here...');
      await user.type(textarea, 'Job description');

      // Submit form
      const submitButton = screen.getByRole('button', { name: 'Generate Tailored Resume' });
      await user.click(submitButton);

      // Verify loading indicators
      expect(screen.getByText('Processing...')).toBeInTheDocument();
      expect(submitButton).toBeDisabled();
      expect(submitButton).toHaveClass('loading');

      // Wait for completion
      await waitFor(() => {
        expect(screen.getByText('← Back to Upload')).toBeInTheDocument();
      });
    });
  });
});