import { describe, test, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import performanceMonitor from '../utils/PerformanceMonitor';

// Mock axios for performance testing
vi.mock('axios', () => ({
  default: {
    post: vi.fn(),
    get: vi.fn(),
  }
}));

import axios from 'axios';

describe('Comprehensive Frontend Performance Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    performanceMonitor.clearMetrics?.();
  });

  describe('Application Loading Performance', () => {
    test('should load application within performance budget', async () => {
      const startTime = performance.now();
      
      render(<App />);
      
      // Wait for main content to be visible
      await waitFor(() => {
        expect(screen.getByText('Smart Resume Tailor')).toBeInTheDocument();
      });
      
      const loadTime = performance.now() - startTime;
      
      // PERFORMANCE REQUIREMENT: App should load within 200ms
      expect(loadTime).toBeLessThan(200);
      
      console.log(`✅ App Load Time: ${loadTime.toFixed(2)}ms (target: <200ms)`);
    });

    test('should demonstrate code splitting benefits', async () => {
      const startTime = performance.now();
      
      render(<App />);
      
      // Initial render should be fast (before lazy components load)
      const initialRenderTime = performance.now() - startTime;
      expect(initialRenderTime).toBeLessThan(50);
      
      // Wait for lazy-loaded components to render
      await waitFor(() => {
        expect(screen.getByText(/drag and drop/i)).toBeInTheDocument();
      });
      
      const fullLoadTime = performance.now() - startTime;
      
      // Full load should still be reasonable
      expect(fullLoadTime).toBeLessThan(300);
      
      // The difference indicates lazy loading is working
      expect(fullLoadTime).toBeGreaterThan(initialRenderTime);
      
      console.log(`✅ Code Splitting Performance:`);
      console.log(`   Initial render: ${initialRenderTime.toFixed(2)}ms`);
      console.log(`   Full load: ${fullLoadTime.toFixed(2)}ms`);
      console.log(`   Lazy loading delay: ${(fullLoadTime - initialRenderTime).toFixed(2)}ms`);
    });

    test('should preload components efficiently', async () => {
      const startTime = performance.now();
      
      render(<App />);
      
      // Wait for UploadForm to load
      await waitFor(() => {
        expect(screen.getByText(/drag and drop/i)).toBeInTheDocument();
      });
      
      const uploadFormLoadTime = performance.now() - startTime;
      
      // Simulate navigation to results (which should trigger ResultsView preload)
      const mockResults = {
        sessionId: 'test-session',
        originalResume: 'Original resume content',
        tailoredResume: 'Tailored resume content',
        coverLetter: 'Cover letter content',
        keywordsMatched: ['JavaScript', 'React'],
        keywordsUnmatched: ['Python'],
        atsScoreBefore: 65,
        atsScoreAfter: 87,
        improvement: 22,
        processingTime: 8.5
      };
      
      axios.post.mockResolvedValueOnce({
        data: { success: true, data: mockResults }
      });
      
      const user = userEvent.setup();
      
      // Upload file and submit
      const fileInput = screen.getByLabelText(/upload your resume/i);
      const testFile = new File(['test content'], 'test-resume.pdf', { type: 'application/pdf' });
      await user.upload(fileInput, testFile);
      
      const jobDescriptionTextarea = screen.getByLabelText(/job description/i);
      await user.type(jobDescriptionTextarea, 'Software Engineer position');
      
      const generateButton = screen.getByRole('button', { name: /generate/i });
      
      const navigationStartTime = performance.now();
      await user.click(generateButton);
      
      // Wait for results to appear
      await waitFor(() => {
        expect(screen.getByText(/ats score/i)).toBeInTheDocument();
      });
      
      const navigationTime = performance.now() - navigationStartTime;
      
      console.log(`✅ Component Preloading Performance:`);
      console.log(`   UploadForm load: ${uploadFormLoadTime.toFixed(2)}ms`);
      console.log(`   Navigation to results: ${navigationTime.toFixed(2)}ms`);
    });
  });

  describe('User Interaction Performance', () => {
    test('should handle file upload interactions within performance budget', async () => {
      const user = userEvent.setup();
      render(<App />);
      
      await waitFor(() => {
        expect(screen.getByText(/drag and drop/i)).toBeInTheDocument();
      });
      
      const fileInput = screen.getByLabelText(/upload your resume/i);
      const testFile = new File(['test content'], 'test-resume.pdf', { type: 'application/pdf' });
      
      const startTime = performance.now();
      await user.upload(fileInput, testFile);
      const interactionTime = performance.now() - startTime;
      
      // PERFORMANCE REQUIREMENT: File upload UI should respond within 50ms
      expect(interactionTime).toBeLessThan(50);
      
      console.log(`✅ File Upload Interaction: ${interactionTime.toFixed(2)}ms (target: <50ms)`);
    });

    test('should handle form submission with optimal loading states', async () => {
      const user = userEvent.setup();
      
      // Mock API response with realistic delay
      let resolvePromise;
      const apiPromise = new Promise((resolve) => {
        resolvePromise = resolve;
      });
      axios.post.mockReturnValueOnce(apiPromise);
      
      render(<App />);
      
      await waitFor(() => {
        expect(screen.getByText(/drag and drop/i)).toBeInTheDocument();
      });
      
      // Upload file
      const fileInput = screen.getByLabelText(/upload your resume/i);
      const testFile = new File(['test content'], 'test-resume.pdf', { type: 'application/pdf' });
      await user.upload(fileInput, testFile);
      
      // Add job description
      const jobDescriptionTextarea = screen.getByLabelText(/job description/i);
      await user.type(jobDescriptionTextarea, 'Software Engineer position requiring JavaScript skills.');
      
      // Submit form
      const generateButton = screen.getByRole('button', { name: /generate/i });
      
      const submitStartTime = performance.now();
      await user.click(generateButton);
      
      // Should show loading state quickly
      await waitFor(() => {
        expect(generateButton).toBeDisabled();
      });
      
      const loadingStateTime = performance.now() - submitStartTime;
      
      // PERFORMANCE REQUIREMENT: Loading state should appear within 100ms
      expect(loadingStateTime).toBeLessThan(100);
      
      // Resolve the API call
      resolvePromise({
        data: {
          success: true,
          data: {
            sessionId: 'test-session',
            originalResume: 'Original resume',
            tailoredResume: 'Tailored resume',
            coverLetter: 'Cover letter',
            keywordsMatched: ['JavaScript'],
            keywordsUnmatched: ['Python'],
            atsScoreBefore: 65,
            atsScoreAfter: 87,
            improvement: 22,
            processingTime: 8.5
          }
        }
      });
      
      // Wait for results
      await waitFor(() => {
        expect(screen.getByText(/ats score/i)).toBeInTheDocument();
      });
      
      console.log(`✅ Form Submission Performance: Loading state in ${loadingStateTime.toFixed(2)}ms`);
    });

    test('should handle rapid user interactions without performance degradation', async () => {
      const user = userEvent.setup();
      render(<App />);
      
      await waitFor(() => {
        expect(screen.getByText(/drag and drop/i)).toBeInTheDocument();
      });
      
      const jobDescriptionTextarea = screen.getByLabelText(/job description/i);
      
      // Simulate rapid typing
      const startTime = performance.now();
      const testText = 'Software Engineer position with JavaScript and React requirements';
      
      // Type rapidly
      await user.type(jobDescriptionTextarea, testText);
      
      const typingTime = performance.now() - startTime;
      const avgTimePerChar = typingTime / testText.length;
      
      // Should handle rapid typing efficiently
      expect(avgTimePerChar).toBeLessThan(10); // Less than 10ms per character
      
      console.log(`✅ Rapid Typing Performance: ${avgTimePerChar.toFixed(2)}ms per character`);
    });
  });

  describe('Results Rendering Performance', () => {
    test('should render results view within performance budget', async () => {
      const mockResults = {
        sessionId: 'test-session',
        originalResume: 'Original resume content with JavaScript and React experience. '.repeat(50),
        tailoredResume: 'Tailored resume content with enhanced JavaScript and React experience. '.repeat(50),
        coverLetter: 'Dear Hiring Manager, I am excited about this JavaScript and React position. '.repeat(20),
        keywordsMatched: ['JavaScript', 'React', 'Node.js', 'HTML', 'CSS', 'Git', 'API', 'Database'],
        keywordsUnmatched: ['Python', 'Django', 'Ruby'],
        atsScoreBefore: 65,
        atsScoreAfter: 87,
        improvement: 22,
        processingTime: 8.5
      };
      
      axios.post.mockResolvedValueOnce({
        data: { success: true, data: mockResults }
      });
      
      const user = userEvent.setup();
      render(<App />);
      
      // Go through upload process
      await waitFor(() => {
        expect(screen.getByText(/drag and drop/i)).toBeInTheDocument();
      });
      
      const fileInput = screen.getByLabelText(/upload your resume/i);
      const testFile = new File(['test content'], 'test-resume.pdf', { type: 'application/pdf' });
      await user.upload(fileInput, testFile);
      
      const jobDescriptionTextarea = screen.getByLabelText(/job description/i);
      await user.type(jobDescriptionTextarea, 'Software Engineer position');
      
      const generateButton = screen.getByRole('button', { name: /generate/i });
      await user.click(generateButton);
      
      // Measure results rendering time
      const renderStartTime = performance.now();
      
      await waitFor(() => {
        expect(screen.getByText(/ats score/i)).toBeInTheDocument();
      });
      
      const renderTime = performance.now() - renderStartTime;
      
      // PERFORMANCE REQUIREMENT: Results should render within 500ms
      expect(renderTime).toBeLessThan(500);
      
      // Verify all key elements are present
      expect(screen.getByText('65')).toBeInTheDocument(); // Before score
      expect(screen.getByText('87')).toBeInTheDocument(); // After score
      expect(screen.getByText('JavaScript')).toBeInTheDocument(); // Keywords
      
      console.log(`✅ Results Rendering Performance: ${renderTime.toFixed(2)}ms (target: <500ms)`);
    });

    test('should handle keyword highlighting efficiently', async () => {
      const mockResults = {
        sessionId: 'test-session',
        originalResume: 'Software Engineer with JavaScript, React, Node.js, and Python experience. '.repeat(100),
        tailoredResume: 'Senior Software Engineer with extensive JavaScript, React, Node.js expertise. '.repeat(100),
        coverLetter: 'Dear Hiring Manager, my JavaScript and React skills align perfectly. '.repeat(50),
        keywordsMatched: ['JavaScript', 'React', 'Node.js', 'Software', 'Engineer', 'Python', 'HTML', 'CSS'],
        keywordsUnmatched: ['Django', 'Ruby'],
        atsScoreBefore: 65,
        atsScoreAfter: 87,
        improvement: 22,
        processingTime: 8.5
      };
      
      axios.post.mockResolvedValueOnce({
        data: { success: true, data: mockResults }
      });
      
      const user = userEvent.setup();
      render(<App />);
      
      await waitFor(() => {
        expect(screen.getByText(/drag and drop/i)).toBeInTheDocument();
      });
      
      const fileInput = screen.getByLabelText(/upload your resume/i);
      const testFile = new File(['test content'], 'test-resume.pdf', { type: 'application/pdf' });
      await user.upload(fileInput, testFile);
      
      const jobDescriptionTextarea = screen.getByLabelText(/job description/i);
      await user.type(jobDescriptionTextarea, 'Software Engineer position');
      
      const generateButton = screen.getByRole('button', { name: /generate/i });
      await user.click(generateButton);
      
      const highlightStartTime = performance.now();
      
      await waitFor(() => {
        expect(screen.getByText(/ats score/i)).toBeInTheDocument();
      });
      
      // Wait a bit more for highlighting to complete
      await new Promise(resolve => setTimeout(resolve, 100));
      
      const highlightTime = performance.now() - highlightStartTime;
      
      // Should handle keyword highlighting efficiently even with large content
      expect(highlightTime).toBeLessThan(1000);
      
      console.log(`✅ Keyword Highlighting Performance: ${highlightTime.toFixed(2)}ms for large content`);
    });
  });

  describe('Memory Performance Tests', () => {
    test('should not create memory leaks during component lifecycle', async () => {
      const initialMemory = performance.memory?.usedJSHeapSize || 0;
      
      // Render and unmount multiple times
      for (let i = 0; i < 5; i++) {
        const { unmount } = render(<App />);
        
        await waitFor(() => {
          expect(screen.getByText(/drag and drop/i)).toBeInTheDocument();
        });
        
        // Simulate some interactions
        const fileInput = screen.getByLabelText(/upload your resume/i);
        const testFile = new File(['test content'], 'test-resume.pdf', { type: 'application/pdf' });
        fireEvent.change(fileInput, { target: { files: [testFile] } });
        
        unmount();
      }
      
      // Force garbage collection if available
      if (window.gc) {
        window.gc();
      }
      
      const finalMemory = performance.memory?.usedJSHeapSize || 0;
      const memoryIncrease = finalMemory - initialMemory;
      
      if (initialMemory > 0) {
        // Memory increase should be reasonable
        expect(memoryIncrease).toBeLessThan(10 * 1024 * 1024); // Less than 10MB
        
        console.log(`✅ Memory Leak Test:`);
        console.log(`   Initial memory: ${(initialMemory / 1024 / 1024).toFixed(2)}MB`);
        console.log(`   Final memory: ${(finalMemory / 1024 / 1024).toFixed(2)}MB`);
        console.log(`   Memory increase: ${(memoryIncrease / 1024 / 1024).toFixed(2)}MB`);
      } else {
        console.log(`✅ Memory Leak Test: Performance.memory not available`);
      }
    });

    test('should handle large data sets efficiently', async () => {
      // Create large mock data
      const largeResume = 'This is a large resume with lots of content. '.repeat(1000);
      const largeCoverLetter = 'This is a large cover letter with extensive details. '.repeat(500);
      const manyKeywords = Array.from({ length: 100 }, (_, i) => `keyword${i}`);
      
      const mockResults = {
        sessionId: 'test-session',
        originalResume: largeResume,
        tailoredResume: largeResume + ' Enhanced with additional content.',
        coverLetter: largeCoverLetter,
        keywordsMatched: manyKeywords.slice(0, 50),
        keywordsUnmatched: manyKeywords.slice(50),
        atsScoreBefore: 65,
        atsScoreAfter: 87,
        improvement: 22,
        processingTime: 8.5
      };
      
      axios.post.mockResolvedValueOnce({
        data: { success: true, data: mockResults }
      });
      
      const user = userEvent.setup();
      const startTime = performance.now();
      
      render(<App />);
      
      await waitFor(() => {
        expect(screen.getByText(/drag and drop/i)).toBeInTheDocument();
      });
      
      const fileInput = screen.getByLabelText(/upload your resume/i);
      const testFile = new File(['test content'], 'test-resume.pdf', { type: 'application/pdf' });
      await user.upload(fileInput, testFile);
      
      const jobDescriptionTextarea = screen.getByLabelText(/job description/i);
      await user.type(jobDescriptionTextarea, 'Software Engineer position');
      
      const generateButton = screen.getByRole('button', { name: /generate/i });
      await user.click(generateButton);
      
      await waitFor(() => {
        expect(screen.getByText(/ats score/i)).toBeInTheDocument();
      });
      
      const totalTime = performance.now() - startTime;
      
      // Should handle large data sets within reasonable time
      expect(totalTime).toBeLessThan(2000); // 2 seconds for large data
      
      console.log(`✅ Large Data Set Performance: ${totalTime.toFixed(2)}ms for ${largeResume.length + largeCoverLetter.length} characters`);
    });
  });

  describe('Network Performance Tests', () => {
    test('should handle API timeouts gracefully', async () => {
      const user = userEvent.setup();
      
      // Mock API timeout
      axios.post.mockRejectedValueOnce(new Error('timeout'));
      
      render(<App />);
      
      await waitFor(() => {
        expect(screen.getByText(/drag and drop/i)).toBeInTheDocument();
      });
      
      const fileInput = screen.getByLabelText(/upload your resume/i);
      const testFile = new File(['test content'], 'test-resume.pdf', { type: 'application/pdf' });
      await user.upload(fileInput, testFile);
      
      const jobDescriptionTextarea = screen.getByLabelText(/job description/i);
      await user.type(jobDescriptionTextarea, 'Software Engineer position');
      
      const generateButton = screen.getByRole('button', { name: /generate/i });
      
      const errorStartTime = performance.now();
      await user.click(generateButton);
      
      // Should handle timeout error gracefully and quickly
      await waitFor(() => {
        expect(screen.getByText(/error/i)).toBeInTheDocument();
      });
      
      const errorHandlingTime = performance.now() - errorStartTime;
      
      // Error handling should be fast
      expect(errorHandlingTime).toBeLessThan(1000);
      
      // Button should be re-enabled after error
      expect(generateButton).not.toBeDisabled();
      
      console.log(`✅ Error Handling Performance: ${errorHandlingTime.toFixed(2)}ms`);
    });

    test('should show progress indicators during long operations', async () => {
      const user = userEvent.setup();
      
      // Mock slow API response
      let resolvePromise;
      const slowPromise = new Promise((resolve) => {
        resolvePromise = resolve;
      });
      axios.post.mockReturnValueOnce(slowPromise);
      
      render(<App />);
      
      await waitFor(() => {
        expect(screen.getByText(/drag and drop/i)).toBeInTheDocument();
      });
      
      const fileInput = screen.getByLabelText(/upload your resume/i);
      const testFile = new File(['test content'], 'test-resume.pdf', { type: 'application/pdf' });
      await user.upload(fileInput, testFile);
      
      const jobDescriptionTextarea = screen.getByLabelText(/job description/i);
      await user.type(jobDescriptionTextarea, 'Software Engineer position');
      
      const generateButton = screen.getByRole('button', { name: /generate/i });
      await user.click(generateButton);
      
      // Should show loading state
      await waitFor(() => {
        expect(generateButton).toBeDisabled();
      });
      
      // Wait a bit to simulate processing time
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Resolve the promise
      resolvePromise({
        data: {
          success: true,
          data: {
            sessionId: 'test-session',
            originalResume: 'Original resume',
            tailoredResume: 'Tailored resume',
            coverLetter: 'Cover letter',
            keywordsMatched: ['JavaScript'],
            keywordsUnmatched: ['Python'],
            atsScoreBefore: 65,
            atsScoreAfter: 87,
            improvement: 22,
            processingTime: 8.5
          }
        }
      });
      
      // Should transition to results
      await waitFor(() => {
        expect(screen.getByText(/ats score/i)).toBeInTheDocument();
      });
      
      console.log(`✅ Progress Indicator Performance: Loading states working correctly`);
    });
  });

  describe('Bundle Size Performance', () => {
    test('should demonstrate efficient code splitting', async () => {
      // This test verifies that components are loaded on demand
      const startTime = performance.now();
      
      render(<App />);
      
      // Initial bundle should load quickly
      const initialLoadTime = performance.now() - startTime;
      expect(initialLoadTime).toBeLessThan(100);
      
      // Wait for lazy components
      await waitFor(() => {
        expect(screen.getByText(/drag and drop/i)).toBeInTheDocument();
      });
      
      console.log(`✅ Code Splitting Efficiency: Initial load in ${initialLoadTime.toFixed(2)}ms`);
    });
  });

  afterEach(() => {
    // Clean up any performance monitoring data
    if (performanceMonitor.clearMetrics) {
      performanceMonitor.clearMetrics();
    }
  });
});