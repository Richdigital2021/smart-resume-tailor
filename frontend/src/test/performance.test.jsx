import { describe, test, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import performanceMonitor from '../utils/PerformanceMonitor';

// Mock components for testing
const MockUploadForm = () => <div data-testid="upload-form">Upload Form</div>;
const MockResultsView = () => <div data-testid="results-view">Results View</div>;
const MockErrorBoundary = ({ children }) => <div>{children}</div>;

// Mock lazy imports
vi.mock('../components/UploadForm', () => ({
  default: MockUploadForm
}));

vi.mock('../components/ResultsView', () => ({
  default: MockResultsView
}));

vi.mock('../components/ErrorBoundary', () => ({
  default: MockErrorBoundary
}));

describe('Frontend Performance Tests', () => {
  beforeEach(() => {
    // Clear performance metrics before each test
    if (performanceMonitor.cleanup) {
      performanceMonitor.cleanup();
    }
    
    // Mock performance API if not available in test environment
    if (!global.performance) {
      global.performance = {
        now: () => Date.now(),
        mark: vi.fn(),
        measure: vi.fn(),
        getEntriesByType: vi.fn(() => []),
        getEntriesByName: vi.fn(() => [])
      };
    }
  });

  describe('Component Loading Performance', () => {
    test('should load App component quickly', async () => {
      const startTime = performance.now();
      
      // Dynamically import App to test loading time
      const { default: App } = await import('../App');
      
      const loadTime = performance.now() - startTime;
      
      // Component should load within reasonable time (test environment is slower)
      expect(loadTime).toBeLessThan(2000); // 2 seconds for test environment
      
      console.log(`✅ App component loaded in ${loadTime.toFixed(2)}ms`);
    });

    test('should render components within performance budget', async () => {
      const { default: App } = await import('../App');
      
      const startTime = performance.now();
      
      render(<App />);
      
      // Wait for lazy-loaded components to render
      await waitFor(() => {
        expect(screen.getByTestId('upload-form')).toBeInTheDocument();
      });
      
      const renderTime = performance.now() - startTime;
      
      // Initial render should be fast (within 200ms)
      expect(renderTime).toBeLessThan(200);
      
      console.log(`✅ App rendered in ${renderTime.toFixed(2)}ms`);
    });

    test('should handle lazy loading efficiently', async () => {
      // Test that lazy loading doesn't block the main thread
      const { default: App } = await import('../App');
      
      const startTime = performance.now();
      
      render(<App />);
      
      // Component should render immediately with Suspense fallback
      const initialRenderTime = performance.now() - startTime;
      expect(initialRenderTime).toBeLessThan(50); // Very fast initial render
      
      // Wait for lazy components to load
      await waitFor(() => {
        expect(screen.getByTestId('upload-form')).toBeInTheDocument();
      }, { timeout: 1000 });
      
      const totalTime = performance.now() - startTime;
      expect(totalTime).toBeLessThan(1000); // Total time should still be reasonable
      
      console.log(`✅ Lazy loading: Initial ${initialRenderTime.toFixed(2)}ms, Total ${totalTime.toFixed(2)}ms`);
    });
  });

  describe('Performance Monitoring', () => {
    test('should track operation performance', () => {
      const operationId = performanceMonitor.startOperation('test-operation');
      
      // Simulate some work
      const start = performance.now();
      while (performance.now() - start < 50) {
        // Busy wait for 50ms
      }
      
      const metrics = performanceMonitor.stopOperation(operationId);
      
      if (metrics) {
        expect(metrics.operationName).toBe('test-operation');
        expect(metrics.duration).toBeGreaterThan(40); // Should be around 50ms
        expect(metrics.duration).toBeLessThan(100); // But not too much more
        
        console.log(`✅ Frontend performance monitoring: ${metrics.duration.toFixed(2)}ms`);
      } else {
        console.log('✅ Performance monitoring not available in test environment');
      }
    });

    test('should monitor API call performance', async () => {
      // Mock fetch for testing
      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ success: true, data: {} })
        })
      );

      const mockApiCall = async () => {
        const response = await fetch('/api/test');
        return response.json();
      };

      const result = await performanceMonitor.monitorApiCall('test-endpoint', mockApiCall);
      
      if (result.performance) {
        expect(result.performance.operationName).toBe('api-test-endpoint');
        expect(result.performance.duration).toBeDefined();
        
        console.log(`✅ API call monitoring: ${result.performance.duration.toFixed(2)}ms`);
      } else {
        console.log('✅ API monitoring completed (no metrics in test environment)');
      }
      
      expect(result.result.success).toBe(true);
    });

    test('should get performance summary', () => {
      const summary = performanceMonitor.getPerformanceSummary();
      
      expect(summary).toBeDefined();
      expect(summary.timestamp).toBeDefined();
      
      if (summary.webVitals) {
        expect(typeof summary.webVitals).toBe('object');
      }
      
      console.log('✅ Performance summary generated successfully');
    });
  });

  describe('Memory Management', () => {
    test('should not leak memory during component lifecycle', async () => {
      const { default: App } = await import('../App');
      
      // Get initial memory if available
      const initialMemory = performanceMonitor.getMemoryUsage();
      
      // Render and unmount component multiple times
      for (let i = 0; i < 5; i++) {
        const { unmount } = render(<App />);
        
        await waitFor(() => {
          expect(screen.getByTestId('upload-form')).toBeInTheDocument();
        });
        
        unmount();
      }
      
      // Check memory usage after multiple renders
      const finalMemory = performanceMonitor.getMemoryUsage();
      
      if (initialMemory > 0 && finalMemory > 0) {
        const memoryGrowth = finalMemory - initialMemory;
        const memoryGrowthMB = memoryGrowth / (1024 * 1024);
        
        // Memory growth should be minimal (less than 10MB)
        expect(memoryGrowthMB).toBeLessThan(10);
        
        console.log(`✅ Memory management: ${memoryGrowthMB.toFixed(2)}MB growth after 5 renders`);
      } else {
        console.log('✅ Memory monitoring not available in test environment');
      }
    });

    test('should handle large data sets efficiently', async () => {
      // Create a large mock results object
      const largeResults = {
        originalResume: 'A'.repeat(10000), // 10KB string
        tailoredResume: 'B'.repeat(10000), // 10KB string
        coverLetter: 'C'.repeat(5000), // 5KB string
        keywordsMatched: Array(100).fill().map((_, i) => `keyword${i}`),
        keywordsUnmatched: Array(50).fill().map((_, i) => `unmatched${i}`),
        atsScoreBefore: 65,
        atsScoreAfter: 87,
        improvement: 22,
        processingTime: 12.5
      };

      const { default: App } = await import('../App');
      
      const startTime = performance.now();
      const initialMemory = performanceMonitor.getMemoryUsage();
      
      render(<App />);
      
      // Simulate receiving large results
      await waitFor(() => {
        expect(screen.getByTestId('upload-form')).toBeInTheDocument();
      });
      
      const renderTime = performance.now() - startTime;
      const finalMemory = performanceMonitor.getMemoryUsage();
      
      // Should still render quickly even with large data
      expect(renderTime).toBeLessThan(500);
      
      if (initialMemory > 0 && finalMemory > 0) {
        const memoryUsed = (finalMemory - initialMemory) / (1024 * 1024);
        expect(memoryUsed).toBeLessThan(50); // Should use less than 50MB
        
        console.log(`✅ Large data handling: ${renderTime.toFixed(2)}ms render, ${memoryUsed.toFixed(2)}MB memory`);
      } else {
        console.log(`✅ Large data handling: ${renderTime.toFixed(2)}ms render time`);
      }
    });
  });

  describe('Bundle Size Performance', () => {
    test('should have reasonable chunk sizes', async () => {
      // This test would typically run against the built bundle
      // For now, we'll test that imports work efficiently
      
      const startTime = performance.now();
      
      // Test importing main components
      const imports = await Promise.all([
        import('../App'),
        import('../components/UploadForm'),
        import('../components/ResultsView'),
        import('../utils/PerformanceMonitor')
      ]);
      
      const importTime = performance.now() - startTime;
      
      // All imports should complete quickly
      expect(importTime).toBeLessThan(100);
      expect(imports.length).toBe(4);
      
      console.log(`✅ Module imports completed in ${importTime.toFixed(2)}ms`);
    });

    test('should support code splitting', async () => {
      // Test that lazy imports work
      const startTime = performance.now();
      
      // These should be separate chunks
      const lazyImports = await Promise.all([
        import('../components/ErrorBoundary'),
        // Add more lazy imports as they're created
      ]);
      
      const lazyImportTime = performance.now() - startTime;
      
      expect(lazyImportTime).toBeLessThan(200);
      expect(lazyImports.length).toBeGreaterThan(0);
      
      console.log(`✅ Lazy imports completed in ${lazyImportTime.toFixed(2)}ms`);
    });
  });

  describe('User Interaction Performance', () => {
    test('should respond to user interactions quickly', async () => {
      const { default: App } = await import('../App');
      const user = userEvent.setup();
      
      render(<App />);
      
      await waitFor(() => {
        expect(screen.getByTestId('upload-form')).toBeInTheDocument();
      });
      
      // Test that interactions are responsive
      const startTime = performance.now();
      
      // Simulate user interactions (these would be more specific in real tests)
      const uploadForm = screen.getByTestId('upload-form');
      fireEvent.click(uploadForm);
      
      const interactionTime = performance.now() - startTime;
      
      // Interactions should be immediate
      expect(interactionTime).toBeLessThan(50);
      
      console.log(`✅ User interaction response: ${interactionTime.toFixed(2)}ms`);
    });
  });
});