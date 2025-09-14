import React, { useState, useCallback, useRef, Suspense, lazy, useEffect } from 'react';
import performanceMonitor from './utils/PerformanceMonitor';
import './App.css';

// PERFORMANCE OPTIMIZATION: Enhanced lazy loading with intelligent preloading and error boundaries
const UploadForm = lazy(() => 
  import('./components/UploadForm').then(module => {
    // PERFORMANCE OPTIMIZATION: Preload critical components when UploadForm loads
    // This reduces the perceived loading time when user submits the form
    const preloadPromises = [
      import('./components/ResultsView'),
      import('./components/KeywordHighlighter'),
      import('./components/ErrorDisplay'),
      import('./utils/ErrorHandler')
    ];
    
    // Use requestIdleCallback for non-blocking preloading
    if (typeof requestIdleCallback !== 'undefined') {
      requestIdleCallback(() => {
        Promise.all(preloadPromises).catch(err => {
          console.warn('Preloading failed:', err);
        });
      });
    } else {
      // Fallback for browsers without requestIdleCallback
      setTimeout(() => {
        Promise.all(preloadPromises).catch(err => {
          console.warn('Preloading failed:', err);
        });
      }, 100);
    }
    
    return module;
  })
);

const ResultsView = lazy(() => 
  import('./components/ResultsView').then(module => {
    // PERFORMANCE OPTIMIZATION: Preload utility components when ResultsView loads
    const utilityPreloads = [
      import('./components/KeywordHighlighter'),
      import('./components/ErrorDisplay')
    ];
    
    // Non-blocking preload of utilities
    if (typeof requestIdleCallback !== 'undefined') {
      requestIdleCallback(() => {
        Promise.all(utilityPreloads).catch(err => {
          console.warn('Utility preloading failed:', err);
        });
      });
    } else {
      setTimeout(() => {
        Promise.all(utilityPreloads).catch(err => {
          console.warn('Utility preloading failed:', err);
        });
      }, 50);
    }
    
    return module;
  })
);

// PERFORMANCE OPTIMIZATION: Lazy load error boundary component
const ErrorBoundary = lazy(() => import('./components/ErrorBoundary'));

// Loading component for Suspense fallback
const LoadingSpinner = () => (
  <div className="loading-spinner">
    <div className="spinner"></div>
    <p>Loading...</p>
  </div>
);

function App() {
  const [currentView, setCurrentView] = useState('upload'); // 'upload' or 'results'
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [processingStartTime, setProcessingStartTime] = useState(null);
  
  // Use ref to track if component is mounted to prevent state updates after unmount
  const isMountedRef = useRef(true);

  const handleUploadSuccess = useCallback((data) => {
    if (!isMountedRef.current) return;
    
    setResults(data);
    setCurrentView('results');
    setError(null);
    setProcessingStartTime(null);
  }, []);

  const handleUploadError = useCallback((errorMessage) => {
    if (!isMountedRef.current) return;
    
    setError(errorMessage);
    setResults(null);
    setProcessingStartTime(null);
  }, []);

  const handleBackToUpload = useCallback(() => {
    setCurrentView('upload');
    setResults(null);
    setError(null);
    setProcessingStartTime(null);
  }, []);

  const handleProcessingStart = useCallback(() => {
    setProcessingStartTime(Date.now());
    setError(null);
  }, []);

  // PERFORMANCE OPTIMIZATION: Enhanced cleanup and performance monitoring
  useEffect(() => {
    // Start monitoring app performance
    const appLoadId = performanceMonitor.startOperation('app-load');
    
    // Log performance summary in development
    if (process.env.NODE_ENV === 'development') {
      const timer = setTimeout(() => {
        performanceMonitor.logPerformanceSummary();
      }, 2000);
      
      return () => {
        clearTimeout(timer);
        performanceMonitor.stopOperation(appLoadId);
        isMountedRef.current = false;
      };
    }
    
    return () => {
      performanceMonitor.stopOperation(appLoadId);
      isMountedRef.current = false;
    };
  }, []);

  return (
    <div className="app">
      <header className="app-header">
        <h1>Smart Resume Tailor</h1>
        <p>Optimize your resume and generate cover letters for any job</p>
      </header>

      <main className="app-main">
        <Suspense fallback={<LoadingSpinner />}>
          <ErrorBoundary>
            {currentView === 'upload' && (
              <UploadForm
                onSuccess={handleUploadSuccess}
                onError={handleUploadError}
                onProcessingStart={handleProcessingStart}
                loading={loading}
                setLoading={setLoading}
                error={error}
                processingStartTime={processingStartTime}
              />
            )}

            {currentView === 'results' && results && (
              <ResultsView
                results={results}
                onBackToUpload={handleBackToUpload}
              />
            )}
          </ErrorBoundary>
        </Suspense>
      </main>

      <footer className="app-footer">
        <p>Built for hackathon demo - Process resumes in seconds</p>
        {process.env.NODE_ENV === 'development' && (
          <div className="performance-info" style={{ fontSize: '12px', color: '#666', marginTop: '10px' }}>
            <button 
              onClick={() => performanceMonitor.logPerformanceSummary()}
              style={{ 
                fontSize: '12px', 
                padding: '4px 8px', 
                backgroundColor: '#f0f0f0', 
                border: '1px solid #ccc', 
                borderRadius: '3px',
                cursor: 'pointer'
              }}
            >
              Log Performance
            </button>
          </div>
        )}
      </footer>
    </div>
  );
}

export default App;