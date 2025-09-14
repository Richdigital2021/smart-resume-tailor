import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axios from 'axios';
import UploadForm from '../components/UploadForm';

// Mock axios
vi.mock('axios');
const mockedAxios = vi.mocked(axios);

describe('UploadForm', () => {
  const mockOnSuccess = vi.fn();
  const mockOnError = vi.fn();
  const mockSetLoading = vi.fn();

  const defaultProps = {
    onSuccess: mockOnSuccess,
    onError: mockOnError,
    loading: false,
    setLoading: mockSetLoading,
    error: null,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Rendering', () => {
    it('should render upload form with all required elements', () => {
      render(<UploadForm {...defaultProps} />);

      expect(screen.getByText('Upload Your Resume')).toBeInTheDocument();
      expect(screen.getByText('Job Description')).toBeInTheDocument();
      expect(screen.getByText('Drag and drop your resume here, or click to browse')).toBeInTheDocument();
      expect(screen.getByText('Supports PDF, DOCX, and TXT files (max 5MB)')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('Paste the job description here...')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Generate Tailored Resume' })).toBeInTheDocument();
    });

    it('should render submit button as disabled when no file or job description', () => {
      render(<UploadForm {...defaultProps} />);
      
      const submitButton = screen.getByRole('button', { name: 'Generate Tailored Resume' });
      expect(submitButton).toBeDisabled();
    });

    it('should render loading state correctly', () => {
      render(<UploadForm {...defaultProps} loading={true} />);
      
      expect(screen.getByText('Processing...')).toBeInTheDocument();
      expect(screen.getByRole('button')).toBeDisabled();
    });

    it('should render error message when error prop is provided', () => {
      const errorMessage = 'Test error message';
      render(<UploadForm {...defaultProps} error={errorMessage} />);
      
      expect(screen.getByText(errorMessage)).toBeInTheDocument();
      expect(screen.getByText('⚠️')).toBeInTheDocument();
    });
  });

  describe('File Upload', () => {
    it('should handle file selection via input', async () => {
      const user = userEvent.setup();
      render(<UploadForm {...defaultProps} />);

      const file = new File(['test content'], 'test-resume.pdf', { type: 'application/pdf' });
      const fileInput = screen.getByLabelText('Upload Your Resume');

      await user.upload(fileInput, file);

      expect(screen.getByText('test-resume.pdf')).toBeInTheDocument();
      expect(screen.getByText('0.00 MB')).toBeInTheDocument();
    });

    it('should handle file selection via drag and drop', async () => {
      render(<UploadForm {...defaultProps} />);

      const file = new File(['test content'], 'test-resume.docx', { 
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' 
      });
      
      const uploadArea = screen.getByText('Drag and drop your resume here, or click to browse').closest('.upload-area');

      fireEvent.dragEnter(uploadArea, {
        dataTransfer: { files: [file] }
      });

      expect(uploadArea).toHaveClass('drag-active');

      fireEvent.drop(uploadArea, {
        dataTransfer: { files: [file] }
      });

      expect(screen.getByText('test-resume.docx')).toBeInTheDocument();
      expect(uploadArea).toHaveClass('has-file');
    });

    it('should validate file type and reject invalid files', async () => {
      const user = userEvent.setup();
      render(<UploadForm {...defaultProps} />);

      const invalidFile = new File(['test content'], 'test.jpg', { type: 'image/jpeg' });
      const fileInput = screen.getByLabelText('Upload Your Resume');

      await user.upload(fileInput, invalidFile);

      expect(mockOnError).toHaveBeenCalledWith('Invalid file type. Please upload a PDF, DOCX, or TXT file.');
    });

    it('should validate file size and reject large files', async () => {
      const user = userEvent.setup();
      render(<UploadForm {...defaultProps} />);

      // Create a file larger than 5MB
      const largeContent = 'x'.repeat(6 * 1024 * 1024); // 6MB
      const largeFile = new File([largeContent], 'large-resume.pdf', { type: 'application/pdf' });
      
      // Mock the file size property
      Object.defineProperty(largeFile, 'size', { value: 6 * 1024 * 1024 });
      
      const fileInput = screen.getByLabelText('Upload Your Resume');

      await user.upload(fileInput, largeFile);

      expect(mockOnError).toHaveBeenCalledWith('File size exceeds 5MB limit. Please choose a smaller file.');
    });

    it('should accept valid file types (PDF, DOCX, TXT)', async () => {
      const user = userEvent.setup();
      render(<UploadForm {...defaultProps} />);

      const validFiles = [
        new File(['content'], 'resume.pdf', { type: 'application/pdf' }),
        new File(['content'], 'resume.docx', { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }),
        new File(['content'], 'resume.txt', { type: 'text/plain' }),
      ];

      const fileInput = screen.getByLabelText('Upload Your Resume');

      for (const file of validFiles) {
        await user.upload(fileInput, file);
        expect(screen.getByText(file.name)).toBeInTheDocument();
        expect(mockOnError).toHaveBeenCalledWith(null);
      }
    });
  });

  describe('Job Description Input', () => {
    it('should handle job description input', async () => {
      const user = userEvent.setup();
      render(<UploadForm {...defaultProps} />);

      const textarea = screen.getByPlaceholderText('Paste the job description here...');
      const jobDescription = 'Looking for a software engineer with React experience';

      await user.type(textarea, jobDescription);

      expect(textarea).toHaveValue(jobDescription);
    });

    it('should enable submit button when both file and job description are provided', async () => {
      const user = userEvent.setup();
      render(<UploadForm {...defaultProps} />);

      // Add file
      const file = new File(['content'], 'resume.pdf', { type: 'application/pdf' });
      const fileInput = screen.getByLabelText('Upload Your Resume');
      await user.upload(fileInput, file);

      // Add job description
      const textarea = screen.getByPlaceholderText('Paste the job description here...');
      await user.type(textarea, 'Job description');

      const submitButton = screen.getByRole('button', { name: 'Generate Tailored Resume' });
      expect(submitButton).not.toBeDisabled();
    });
  });

  describe('Form Submission', () => {
    it('should submit form with valid data', async () => {
      const user = userEvent.setup();
      const mockResponse = {
        data: {
          success: true,
          data: { tailoredResume: 'tailored content' }
        }
      };
      mockedAxios.post.mockResolvedValue(mockResponse);

      render(<UploadForm {...defaultProps} />);

      // Add file
      const file = new File(['content'], 'resume.pdf', { type: 'application/pdf' });
      const fileInput = screen.getByLabelText('Upload Your Resume');
      await user.upload(fileInput, file);

      // Add job description
      const textarea = screen.getByPlaceholderText('Paste the job description here...');
      await user.type(textarea, 'Job description');

      // Submit form
      const submitButton = screen.getByRole('button', { name: 'Generate Tailored Resume' });
      await user.click(submitButton);

      expect(mockSetLoading).toHaveBeenCalledWith(true);
      expect(mockedAxios.post).toHaveBeenCalledWith('/api/tailor', expect.any(FormData), {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 15000,
      });

      await waitFor(() => {
        expect(mockOnSuccess).toHaveBeenCalledWith({ tailoredResume: 'tailored content' });
        expect(mockSetLoading).toHaveBeenCalledWith(false);
      });
    });

    it('should show error when submitting without file', async () => {
      const user = userEvent.setup();
      render(<UploadForm {...defaultProps} />);

      // Add only job description
      const textarea = screen.getByPlaceholderText('Paste the job description here...');
      await user.type(textarea, 'Job description');

      // Try to submit
      const form = screen.getByRole('button', { name: 'Generate Tailored Resume' }).closest('form');
      fireEvent.submit(form);

      expect(mockOnError).toHaveBeenCalledWith('Please select a resume file.');
    });

    it('should show error when submitting without job description', async () => {
      const user = userEvent.setup();
      render(<UploadForm {...defaultProps} />);

      // Add only file
      const file = new File(['content'], 'resume.pdf', { type: 'application/pdf' });
      const fileInput = screen.getByLabelText('Upload Your Resume');
      await user.upload(fileInput, file);

      // Try to submit
      const form = screen.getByRole('button', { name: 'Generate Tailored Resume' }).closest('form');
      fireEvent.submit(form);

      expect(mockOnError).toHaveBeenCalledWith('Please enter a job description.');
    });

    it('should handle API timeout error', async () => {
      const user = userEvent.setup();
      const timeoutError = { code: 'ECONNABORTED' };
      mockedAxios.post.mockRejectedValue(timeoutError);

      render(<UploadForm {...defaultProps} />);

      // Add file and job description
      const file = new File(['content'], 'resume.pdf', { type: 'application/pdf' });
      const fileInput = screen.getByLabelText('Upload Your Resume');
      await user.upload(fileInput, file);

      const textarea = screen.getByPlaceholderText('Paste the job description here...');
      await user.type(textarea, 'Job description');

      // Submit form
      const submitButton = screen.getByRole('button', { name: 'Generate Tailored Resume' });
      await user.click(submitButton);

      await waitFor(() => {
        expect(mockOnError).toHaveBeenCalledWith('Processing timeout. Please try again with a smaller file.');
        expect(mockSetLoading).toHaveBeenCalledWith(false);
      });
    });

    it('should handle API error response', async () => {
      const user = userEvent.setup();
      const apiError = {
        response: {
          data: {
            error: { message: 'Server error occurred' }
          }
        }
      };
      mockedAxios.post.mockRejectedValue(apiError);

      render(<UploadForm {...defaultProps} />);

      // Add file and job description
      const file = new File(['content'], 'resume.pdf', { type: 'application/pdf' });
      const fileInput = screen.getByLabelText('Upload Your Resume');
      await user.upload(fileInput, file);

      const textarea = screen.getByPlaceholderText('Paste the job description here...');
      await user.type(textarea, 'Job description');

      // Submit form
      const submitButton = screen.getByRole('button', { name: 'Generate Tailored Resume' });
      await user.click(submitButton);

      await waitFor(() => {
        expect(mockOnError).toHaveBeenCalledWith('Server error occurred');
        expect(mockSetLoading).toHaveBeenCalledWith(false);
      });
    });

    it('should handle network error', async () => {
      const user = userEvent.setup();
      const networkError = new Error('Network Error');
      mockedAxios.post.mockRejectedValue(networkError);

      render(<UploadForm {...defaultProps} />);

      // Add file and job description
      const file = new File(['content'], 'resume.pdf', { type: 'application/pdf' });
      const fileInput = screen.getByLabelText('Upload Your Resume');
      await user.upload(fileInput, file);

      const textarea = screen.getByPlaceholderText('Paste the job description here...');
      await user.type(textarea, 'Job description');

      // Submit form
      const submitButton = screen.getByRole('button', { name: 'Generate Tailored Resume' });
      await user.click(submitButton);

      await waitFor(() => {
        expect(mockOnError).toHaveBeenCalledWith('Network error. Please check your connection and try again.');
        expect(mockSetLoading).toHaveBeenCalledWith(false);
      });
    });

    it('should handle unsuccessful API response', async () => {
      const user = userEvent.setup();
      const mockResponse = {
        data: {
          success: false,
          error: { message: 'Processing failed' }
        }
      };
      mockedAxios.post.mockResolvedValue(mockResponse);

      render(<UploadForm {...defaultProps} />);

      // Add file and job description
      const file = new File(['content'], 'resume.pdf', { type: 'application/pdf' });
      const fileInput = screen.getByLabelText('Upload Your Resume');
      await user.upload(fileInput, file);

      const textarea = screen.getByPlaceholderText('Paste the job description here...');
      await user.type(textarea, 'Job description');

      // Submit form
      const submitButton = screen.getByRole('button', { name: 'Generate Tailored Resume' });
      await user.click(submitButton);

      await waitFor(() => {
        expect(mockOnError).toHaveBeenCalledWith('Processing failed');
        expect(mockSetLoading).toHaveBeenCalledWith(false);
      });
    });
  });

  describe('User Interactions', () => {
    it('should open file dialog when upload area is clicked', async () => {
      const user = userEvent.setup();
      render(<UploadForm {...defaultProps} />);

      const uploadArea = screen.getByText('Drag and drop your resume here, or click to browse').closest('.upload-area');
      
      // Mock the click method on the file input
      const fileInput = screen.getByLabelText('Upload Your Resume');
      const clickSpy = vi.spyOn(fileInput, 'click').mockImplementation(() => {});

      await user.click(uploadArea);

      expect(clickSpy).toHaveBeenCalled();
      
      clickSpy.mockRestore();
    });

    it('should handle drag events correctly', () => {
      render(<UploadForm {...defaultProps} />);

      const uploadArea = screen.getByText('Drag and drop your resume here, or click to browse').closest('.upload-area');

      // Test drag enter
      fireEvent.dragEnter(uploadArea);
      expect(uploadArea).toHaveClass('drag-active');

      // Test drag over
      fireEvent.dragOver(uploadArea);
      expect(uploadArea).toHaveClass('drag-active');

      // Test drag leave
      fireEvent.dragLeave(uploadArea);
      expect(uploadArea).not.toHaveClass('drag-active');
    });

    it('should clear error when valid file is selected', async () => {
      const user = userEvent.setup();
      render(<UploadForm {...defaultProps} />);

      const file = new File(['content'], 'resume.pdf', { type: 'application/pdf' });
      const fileInput = screen.getByLabelText('Upload Your Resume');

      await user.upload(fileInput, file);

      expect(mockOnError).toHaveBeenCalledWith(null);
    });
  });

  describe('Accessibility', () => {
    it('should have proper labels for form elements', () => {
      render(<UploadForm {...defaultProps} />);

      expect(screen.getByLabelText('Upload Your Resume')).toBeInTheDocument();
      expect(screen.getByLabelText('Job Description')).toBeInTheDocument();
    });

    it('should have proper ARIA attributes', () => {
      render(<UploadForm {...defaultProps} />);

      const fileInput = screen.getByLabelText('Upload Your Resume');
      expect(fileInput).toHaveAttribute('accept', '.pdf,.docx,.txt');

      const textarea = screen.getByLabelText('Job Description');
      expect(textarea).toHaveAttribute('rows', '8');
    });

    it('should be keyboard navigable', async () => {
      const user = userEvent.setup();
      render(<UploadForm {...defaultProps} />);

      // Tab through form elements
      await user.tab();
      expect(screen.getByLabelText('Upload Your Resume')).toHaveFocus();

      await user.tab();
      expect(screen.getByLabelText('Job Description')).toHaveFocus();

      await user.tab();
      expect(screen.getByRole('button', { name: 'Generate Tailored Resume' })).toHaveFocus();
    });
  });
});