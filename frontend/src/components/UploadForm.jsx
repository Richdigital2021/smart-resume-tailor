import React, { useState, useRef } from 'react';
import axios from 'axios';
import ErrorHandler from '../utils/ErrorHandler';
import ErrorDisplay from './ErrorDisplay';
import performanceMonitor from '../utils/PerformanceMonitor';

const UploadForm = ({ onSuccess, onError, onProcessingStart, loading, setLoading, error, processingStartTime }) => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [jobDescription, setJobDescription] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [processingProgress, setProcessingProgress] = useState(0);
  const [parsedError, setParsedError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const fileInputRef = useRef(null);
  const abortControllerRef = useRef(null);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (file) => {
    const allowedTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'];
    const allowedExtensions = ['.pdf', '.docx', '.txt'];
    const maxSize = 5 * 1024 * 1024; // 5MB

    // Enhanced file validation
    if (!file) {
      const error = ErrorHandler.parseError(new Error('No file selected'));
      setParsedError(ErrorHandler.formatForDisplay(error));
      return;
    }

    // Check file type
    if (!allowedTypes.includes(file.type)) {
      const error = ErrorHandler.parseError(new Error('INVALID_FILE_TYPE'));
      error.message = 'Invalid file type. Please upload a PDF, DOCX, or TXT file.';
      error.suggestion = 'Convert your file to PDF, DOCX, or TXT format and try again.';
      setParsedError(ErrorHandler.formatForDisplay(error));
      return;
    }

    // Check file extension as additional validation
    const fileExtension = file.name.toLowerCase().substring(file.name.lastIndexOf('.'));
    if (!allowedExtensions.includes(fileExtension)) {
      const error = ErrorHandler.parseError(new Error('INVALID_FILE_EXTENSION'));
      error.message = 'Invalid file extension. Please use .pdf, .docx, or .txt files.';
      error.suggestion = 'Rename your file with the correct extension or convert to a supported format.';
      setParsedError(ErrorHandler.formatForDisplay(error));
      return;
    }

    // Check file size
    if (file.size > maxSize) {
      const error = ErrorHandler.parseError(new Error('FILE_TOO_LARGE'));
      error.message = `File size (${(file.size / 1024 / 1024).toFixed(2)}MB) exceeds 5MB limit.`;
      error.suggestion = 'Compress your file or convert to a more efficient format.';
      setParsedError(ErrorHandler.formatForDisplay(error));
      return;
    }

    // Check for empty files
    if (file.size === 0) {
      const error = ErrorHandler.parseError(new Error('EMPTY_FILE'));
      error.message = 'The selected file is empty.';
      error.suggestion = 'Please select a file that contains your resume content.';
      setParsedError(ErrorHandler.formatForDisplay(error));
      return;
    }

    // Check filename for security
    if (file.name.includes('..') || file.name.includes('/') || file.name.includes('\\')) {
      const error = ErrorHandler.parseError(new Error('INVALID_FILENAME'));
      error.message = 'Invalid filename detected.';
      error.suggestion = 'Please rename your file to remove special characters.';
      setParsedError(ErrorHandler.formatForDisplay(error));
      return;
    }

    setSelectedFile(file);
    setParsedError(null);
    onError(null);
  };

  const handleFileInputChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFileSelect(e.target.files[0]);
    }
  };

  // Progress tracking effect
  React.useEffect(() => {
    let progressInterval;
    
    if (loading && processingStartTime) {
      setProcessingProgress(0);
      progressInterval = setInterval(() => {
        const elapsed = Date.now() - processingStartTime;
        const progress = Math.min((elapsed / 15000) * 100, 95); // Cap at 95% until completion
        setProcessingProgress(progress);
      }, 100);
    } else {
      setProcessingProgress(0);
    }

    return () => {
      if (progressInterval) {
        clearInterval(progressInterval);
      }
    };
  }, [loading, processingStartTime]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Enhanced validation
    if (!selectedFile) {
      const error = ErrorHandler.parseError(new Error('MISSING_FILE'));
      error.message = 'Please select a resume file.';
      error.suggestion = 'Choose a PDF, DOCX, or TXT file containing your resume.';
      setParsedError(ErrorHandler.formatForDisplay(error));
      return;
    }

    if (!jobDescription.trim()) {
      const error = ErrorHandler.parseError(new Error('MISSING_JOB_DESCRIPTION'));
      error.message = 'Please enter a job description.';
      error.suggestion = 'Copy and paste the job posting details to get better results.';
      setParsedError(ErrorHandler.formatForDisplay(error));
      return;
    }

    // Validate job description length
    if (jobDescription.trim().length < 50) {
      const error = ErrorHandler.parseError(new Error('JOB_DESCRIPTION_TOO_SHORT'));
      error.message = 'Job description is too short (minimum 50 characters).';
      error.suggestion = 'Please provide a more detailed job description for better results.';
      setParsedError(ErrorHandler.formatForDisplay(error));
      return;
    }

    if (jobDescription.length > 50000) {
      const error = ErrorHandler.parseError(new Error('JOB_DESCRIPTION_TOO_LONG'));
      error.message = 'Job description is too long (maximum 50,000 characters).';
      error.suggestion = 'Please shorten the job description to the most relevant parts.';
      setParsedError(ErrorHandler.formatForDisplay(error));
      return;
    }

    // Prevent multiple simultaneous submissions
    if (loading) {
      return;
    }

    await performSubmission();
  };

  const performSubmission = async () => {
    setLoading(true);
    setParsedError(null);
    onError(null);
    onProcessingStart?.();

    // PERFORMANCE OPTIMIZATION: Start monitoring API call performance
    const performanceId = performanceMonitor.startOperation('api-tailor-request');

    // Create abort controller for request cancellation
    abortControllerRef.current = new AbortController();

    try {
      const formData = new FormData();
      formData.append('resumeFile', selectedFile);
      formData.append('jobDescription', jobDescription);

      // PERFORMANCE OPTIMIZATION: Monitor API call with performance tracking
      const { result: response, performance: apiPerformance } = await performanceMonitor.monitorApiCall(
        'tailor',
        () => axios.post('/api/tailor', formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
          timeout: 16000, // 16 second timeout (slightly longer than backend)
          signal: abortControllerRef.current.signal,
          onUploadProgress: (progressEvent) => {
            // Handle upload progress (first 10% of total progress)
            const uploadProgress = (progressEvent.loaded / progressEvent.total) * 10;
            setProcessingProgress(uploadProgress);
          }
        })
      );

      if (response.data.success) {
        setProcessingProgress(100);
        setRetryCount(0); // Reset retry count on success
        
        // PERFORMANCE OPTIMIZATION: Log performance metrics in development
        if (process.env.NODE_ENV === 'development' && apiPerformance) {
          console.log(`🚀 API call completed in ${apiPerformance.duration.toFixed(2)}ms`);
          console.log(`📊 Server processing time: ${response.data.data.processingTime}s`);
        }
        
        onSuccess(response.data.data);
      } else {
        const parsedError = ErrorHandler.parseError(response.data);
        setParsedError(ErrorHandler.formatForDisplay(parsedError));
        ErrorHandler.logError(parsedError, { selectedFile: selectedFile.name, jobDescriptionLength: jobDescription.length });
      }
    } catch (error) {
      const parsedError = ErrorHandler.parseError(error);
      const formattedError = ErrorHandler.formatForDisplay(parsedError);
      setParsedError(formattedError);
      
      // Log error for debugging
      ErrorHandler.logError(parsedError, { 
        selectedFile: selectedFile?.name,
        jobDescriptionLength: jobDescription.length,
        retryCount
      });
    } finally {
      // PERFORMANCE OPTIMIZATION: Stop performance monitoring
      performanceMonitor.stopOperation(performanceId);
      
      setLoading(false);
      setProcessingProgress(0);
      abortControllerRef.current = null;
    }
  };

  // Cancel request function
  const handleCancelRequest = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setParsedError(null);
  };

  // Retry function with exponential backoff
  const handleRetry = async () => {
    if (retryCount >= 3) {
      const error = ErrorHandler.parseError(new Error('MAX_RETRIES_EXCEEDED'));
      error.message = 'Maximum retry attempts exceeded.';
      error.suggestion = 'Please try again later or contact support if the problem persists.';
      setParsedError(ErrorHandler.formatForDisplay(error));
      return;
    }

    setRetryCount(prev => prev + 1);
    
    // Exponential backoff delay
    const delay = Math.min(1000 * Math.pow(2, retryCount), 5000);
    await new Promise(resolve => setTimeout(resolve, delay));
    
    await performSubmission();
  };

  // Clear error function
  const handleClearError = () => {
    setParsedError(null);
    onError(null);
  };

  const openFileDialog = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="upload-form">
      <form onSubmit={handleSubmit}>
        {/* File Upload Area */}
        <div className="upload-section">
          <label htmlFor="resume-upload" className="upload-label">
            Upload Your Resume
          </label>
          
          <div
            className={`upload-area ${dragActive ? 'drag-active' : ''} ${selectedFile ? 'has-file' : ''}`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={openFileDialog}
          >
            <input
              ref={fileInputRef}
              type="file"
              id="resume-upload"
              accept=".pdf,.docx,.txt"
              onChange={handleFileInputChange}
              style={{ display: 'none' }}
            />
            
            {selectedFile ? (
              <div className="file-selected">
                <div className="file-icon">📄</div>
                <div className="file-info">
                  <p className="file-name">{selectedFile.name}</p>
                  <p className="file-size">{(selectedFile.size / 1024 / 1024).toFixed(2)} MB</p>
                </div>
              </div>
            ) : (
              <div className="upload-placeholder">
                <div className="upload-icon">📁</div>
                <p>Drag and drop your resume here, or click to browse</p>
                <p className="upload-hint">Supports PDF, DOCX, and TXT files (max 5MB)</p>
              </div>
            )}
          </div>
        </div>

        {/* Job Description Input */}
        <div className="job-description-section">
          <label htmlFor="job-description" className="job-description-label">
            Job Description
          </label>
          <textarea
            id="job-description"
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste the job description here..."
            rows={8}
            className="job-description-textarea"
          />
        </div>

        {/* Enhanced Error Display */}
        {(error || parsedError) && (
          <ErrorDisplay
            error={parsedError || { message: error, type: 'UNKNOWN', retryable: false }}
            onRetry={parsedError?.retryable ? handleRetry : null}
            onDismiss={handleClearError}
            showRetry={parsedError?.retryable && retryCount < 3}
          />
        )}

        {/* Processing Progress */}
        {loading && (
          <div className="processing-progress">
            <div className="progress-bar">
              <div 
                className="progress-fill" 
                style={{ width: `${processingProgress}%` }}
              ></div>
            </div>
            <div className="progress-text">
              Processing... {Math.round(processingProgress)}%
              {processingStartTime && (
                <span className="elapsed-time">
                  {' '}({Math.round((Date.now() - processingStartTime) / 1000)}s)
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={handleCancelRequest}
              className="cancel-button"
            >
              Cancel
            </button>
          </div>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading || !selectedFile || !jobDescription.trim()}
          className={`generate-button ${loading ? 'loading' : ''}`}
        >
          {loading ? (
            <>
              <span className="loading-spinner"></span>
              Processing...
            </>
          ) : (
            'Generate Tailored Resume'
          )}
        </button>
      </form>
    </div>
  );
};

export default UploadForm;