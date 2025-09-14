import React from 'react';
import KeywordHighlighter from './KeywordHighlighter';
import ErrorHandler from '../utils/ErrorHandler';
import ErrorDisplay from './ErrorDisplay';

const ResultsView = ({ results, onBackToUpload }) => {
  const {
    sessionId,
    originalResume,
    tailoredResume,
    coverLetter,
    keywordsMatched,
    atsScoreBefore,
    atsScoreAfter,
    improvement,
    processingTime
  } = results;

  const [downloadingItems, setDownloadingItems] = React.useState(new Set());
  const [downloadErrors, setDownloadErrors] = React.useState({});
  const [retryAttempts, setRetryAttempts] = React.useState({});

  const handleDownload = async (type, format) => {
    const downloadKey = `${type}-${format}`;
    
    // Prevent multiple simultaneous downloads of the same item
    if (downloadingItems.has(downloadKey)) {
      return;
    }

    setDownloadingItems(prev => new Set(prev).add(downloadKey));
    setDownloadErrors(prev => ({ ...prev, [downloadKey]: null }));

    try {
      // Enhanced request with timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout

      const response = await fetch(`/api/download/${sessionId}/${type}/${format}`, {
        method: 'GET',
        headers: {
          'Accept': format === 'pdf' ? 'application/pdf' : 'text/markdown',
        },
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);
      
      if (!response.ok) {
        let errorData;
        try {
          errorData = await response.json();
        } catch {
          errorData = { error: { message: `HTTP ${response.status}: ${response.statusText}` } };
        }
        
        const error = new Error(errorData.error?.message || `Download failed (${response.status})`);
        error.response = { status: response.status, data: errorData };
        throw error;
      }

      const blob = await response.blob();
      
      // Verify blob has content
      if (blob.size === 0) {
        throw new Error('Downloaded file is empty');
      }

      // Verify content type
      const expectedType = format === 'pdf' ? 'application/pdf' : 'text/markdown';
      if (blob.type && !blob.type.includes(expectedType.split('/')[0])) {
        console.warn(`Unexpected content type: ${blob.type}, expected: ${expectedType}`);
      }

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      
      // Generate appropriate filename with timestamp
      const timestamp = new Date().toISOString().slice(0, 10);
      const filename = `${type === 'cover-letter' ? 'cover_letter' : 'resume'}_${timestamp}.${format}`;
      a.download = filename;
      
      document.body.appendChild(a);
      a.click();
      
      // Cleanup
      setTimeout(() => {
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      }, 100);

      // Reset retry count on success
      setRetryAttempts(prev => ({ ...prev, [downloadKey]: 0 }));

    } catch (error) {
      console.error('Download error:', error);
      
      const parsedError = ErrorHandler.parseError(error);
      const formattedError = ErrorHandler.formatForDisplay(parsedError);
      
      setDownloadErrors(prev => ({ ...prev, [downloadKey]: formattedError }));
      
      // Log error for debugging
      ErrorHandler.logError(parsedError, { 
        downloadKey, 
        sessionId, 
        type, 
        format,
        retryAttempt: retryAttempts[downloadKey] || 0
      });

    } finally {
      setDownloadingItems(prev => {
        const newSet = new Set(prev);
        newSet.delete(downloadKey);
        return newSet;
      });
    }
  };

  const handleRetryDownload = async (type, format) => {
    const downloadKey = `${type}-${format}`;
    const currentRetries = retryAttempts[downloadKey] || 0;
    
    if (currentRetries >= 3) {
      const error = ErrorHandler.parseError(new Error('MAX_RETRIES_EXCEEDED'));
      error.message = 'Maximum retry attempts exceeded for download.';
      error.suggestion = 'Please try again later or contact support.';
      setDownloadErrors(prev => ({ 
        ...prev, 
        [downloadKey]: ErrorHandler.formatForDisplay(error) 
      }));
      return;
    }

    setRetryAttempts(prev => ({ ...prev, [downloadKey]: currentRetries + 1 }));
    
    // Exponential backoff delay
    const delay = Math.min(1000 * Math.pow(2, currentRetries), 5000);
    await new Promise(resolve => setTimeout(resolve, delay));
    
    await handleDownload(type, format);
  };

  const handleClearDownloadError = (type, format) => {
    const downloadKey = `${type}-${format}`;
    setDownloadErrors(prev => ({ ...prev, [downloadKey]: null }));
    setRetryAttempts(prev => ({ ...prev, [downloadKey]: 0 }));
  };

  const isDownloading = (type, format) => {
    return downloadingItems.has(`${type}-${format}`);
  };

  const getDownloadError = (type, format) => {
    return downloadErrors[`${type}-${format}`];
  };

  const getRetryCount = (type, format) => {
    return retryAttempts[`${type}-${format}`] || 0;
  };

  return (
    <div className="results-view">
      {/* Header with back button and stats */}
      <div className="results-header">
        <button onClick={onBackToUpload} className="back-button">
          ← Back to Upload
        </button>
        
        <div className="processing-stats">
          <span className="processing-time">
            Processed in {processingTime}s
          </span>
        </div>
      </div>

      {/* ATS Score Display */}
      <div className="ats-scores">
        <div className="score-card">
          <h3>ATS Score Before</h3>
          <div className="score-value before">{atsScoreBefore}%</div>
        </div>
        
        <div className="score-improvement">
          <div className="improvement-arrow">→</div>
          <div className="improvement-text">
            +{improvement}% improvement
          </div>
        </div>
        
        <div className="score-card">
          <h3>ATS Score After</h3>
          <div className="score-value after">{atsScoreAfter}%</div>
        </div>
      </div>

      {/* Keywords Matched */}
      <div className="keywords-section">
        <h3>Keywords Matched ({keywordsMatched.length})</h3>
        <div className="keywords-list">
          {keywordsMatched.map((keyword, index) => (
            <span key={index} className="keyword-tag">
              {keyword}
            </span>
          ))}
        </div>
      </div>

      {/* Side-by-side comparison */}
      <div className="comparison-section">
        <div className="comparison-column">
          <div className="column-header">
            <h3>Original Resume</h3>
          </div>
          <div className="content-area">
            <KeywordHighlighter
              text={originalResume}
              keywords={keywordsMatched}
            />
          </div>
        </div>

        <div className="comparison-column">
          <div className="column-header">
            <h3>Tailored Resume</h3>
            <div className="download-buttons">
              <button
                onClick={() => handleDownload('resume', 'pdf')}
                disabled={isDownloading('resume', 'pdf')}
                className={`download-btn pdf ${isDownloading('resume', 'pdf') ? 'downloading' : ''} ${getDownloadError('resume', 'pdf') ? 'error' : ''}`}
                title={getDownloadError('resume', 'pdf')?.message || 'Download as PDF'}
              >
                {isDownloading('resume', 'pdf') ? '⏳' : getDownloadError('resume', 'pdf') ? '❌' : '📄'} PDF
              </button>
              <button
                onClick={() => handleDownload('resume', 'markdown')}
                disabled={isDownloading('resume', 'markdown')}
                className={`download-btn markdown ${isDownloading('resume', 'markdown') ? 'downloading' : ''} ${getDownloadError('resume', 'markdown') ? 'error' : ''}`}
                title={getDownloadError('resume', 'markdown')?.message || 'Download as Markdown'}
              >
                {isDownloading('resume', 'markdown') ? '⏳' : getDownloadError('resume', 'markdown') ? '❌' : '📝'} Markdown
              </button>
            </div>
            
            {/* Download Error Display for Resume */}
            {(getDownloadError('resume', 'pdf') || getDownloadError('resume', 'markdown')) && (
              <div className="download-errors">
                {getDownloadError('resume', 'pdf') && (
                  <ErrorDisplay
                    error={getDownloadError('resume', 'pdf')}
                    onRetry={getDownloadError('resume', 'pdf')?.retryable && getRetryCount('resume', 'pdf') < 3 ? 
                      () => handleRetryDownload('resume', 'pdf') : null}
                    onDismiss={() => handleClearDownloadError('resume', 'pdf')}
                    className="download-error-small"
                    showRetry={getDownloadError('resume', 'pdf')?.retryable && getRetryCount('resume', 'pdf') < 3}
                  />
                )}
                {getDownloadError('resume', 'markdown') && (
                  <ErrorDisplay
                    error={getDownloadError('resume', 'markdown')}
                    onRetry={getDownloadError('resume', 'markdown')?.retryable && getRetryCount('resume', 'markdown') < 3 ? 
                      () => handleRetryDownload('resume', 'markdown') : null}
                    onDismiss={() => handleClearDownloadError('resume', 'markdown')}
                    className="download-error-small"
                    showRetry={getDownloadError('resume', 'markdown')?.retryable && getRetryCount('resume', 'markdown') < 3}
                  />
                )}
              </div>
            )}
          </div>
          <div className="content-area">
            <KeywordHighlighter
              text={tailoredResume}
              keywords={keywordsMatched}
            />
          </div>
        </div>
      </div>

      {/* Cover Letter Section */}
      <div className="cover-letter-section">
        <div className="section-header">
          <h3>Generated Cover Letter</h3>
          <div className="download-buttons">
            <button
              onClick={() => handleDownload('cover-letter', 'pdf')}
              disabled={isDownloading('cover-letter', 'pdf')}
              className={`download-btn pdf ${isDownloading('cover-letter', 'pdf') ? 'downloading' : ''} ${getDownloadError('cover-letter', 'pdf') ? 'error' : ''}`}
              title={getDownloadError('cover-letter', 'pdf')?.message || 'Download as PDF'}
            >
              {isDownloading('cover-letter', 'pdf') ? '⏳' : getDownloadError('cover-letter', 'pdf') ? '❌' : '📄'} PDF
            </button>
            <button
              onClick={() => handleDownload('cover-letter', 'markdown')}
              disabled={isDownloading('cover-letter', 'markdown')}
              className={`download-btn markdown ${isDownloading('cover-letter', 'markdown') ? 'downloading' : ''} ${getDownloadError('cover-letter', 'markdown') ? 'error' : ''}`}
              title={getDownloadError('cover-letter', 'markdown')?.message || 'Download as Markdown'}
            >
              {isDownloading('cover-letter', 'markdown') ? '⏳' : getDownloadError('cover-letter', 'markdown') ? '❌' : '📝'} Markdown
            </button>
          </div>
          
          {/* Download Error Display for Cover Letter */}
          {(getDownloadError('cover-letter', 'pdf') || getDownloadError('cover-letter', 'markdown')) && (
            <div className="download-errors">
              {getDownloadError('cover-letter', 'pdf') && (
                <ErrorDisplay
                  error={getDownloadError('cover-letter', 'pdf')}
                  onRetry={getDownloadError('cover-letter', 'pdf')?.retryable && getRetryCount('cover-letter', 'pdf') < 3 ? 
                    () => handleRetryDownload('cover-letter', 'pdf') : null}
                  onDismiss={() => handleClearDownloadError('cover-letter', 'pdf')}
                  className="download-error-small"
                  showRetry={getDownloadError('cover-letter', 'pdf')?.retryable && getRetryCount('cover-letter', 'pdf') < 3}
                />
              )}
              {getDownloadError('cover-letter', 'markdown') && (
                <ErrorDisplay
                  error={getDownloadError('cover-letter', 'markdown')}
                  onRetry={getDownloadError('cover-letter', 'markdown')?.retryable && getRetryCount('cover-letter', 'markdown') < 3 ? 
                    () => handleRetryDownload('cover-letter', 'markdown') : null}
                  onDismiss={() => handleClearDownloadError('cover-letter', 'markdown')}
                  className="download-error-small"
                  showRetry={getDownloadError('cover-letter', 'markdown')?.retryable && getRetryCount('cover-letter', 'markdown') < 3}
                />
              )}
            </div>
          )}
        </div>
        <div className="cover-letter-content">
          <KeywordHighlighter
            text={coverLetter}
            keywords={keywordsMatched}
          />
        </div>
      </div>
    </div>
  );
};

export default ResultsView;