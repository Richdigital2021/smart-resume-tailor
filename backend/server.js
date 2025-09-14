const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const multer = require('multer');
const path = require('path');
const FileParserService = require('./src/services/FileParserService');
const KeywordMatcherService = require('./src/services/KeywordMatcherService');
const ATSScorerService = require('./src/services/ATSScorerService');
const LLMTailorService = require('./src/services/LLMTailorService');
const PDFGeneratorService = require('./src/services/PDFGeneratorService');
const ErrorHandler = require('./src/utils/ErrorHandler');
const performanceMonitor = require('./src/utils/PerformanceMonitor');

const app = express();
const PORT = process.env.PORT || 3001;

// Initialize services
const fileParserService = new FileParserService();
const keywordMatcherService = new KeywordMatcherService();
const atsScorerService = new ATSScorerService();
const llmTailorService = new LLMTailorService();
const pdfGeneratorService = new PDFGeneratorService();

// In-memory session store for download data (in production, use Redis or similar)
const sessionStore = new Map();

// PERFORMANCE OPTIMIZATION: Enhanced memory management and cleanup
const cleanupInterval = setInterval(() => {
  const now = Date.now();
  const maxAge = 30 * 60 * 1000; // 30 minutes
  let cleanedCount = 0;
  
  for (const [sessionId, data] of sessionStore.entries()) {
    if (now - data.timestamp > maxAge) {
      sessionStore.delete(sessionId);
      cleanedCount++;
    }
  }
  
  if (cleanedCount > 0) {
    console.log(`Cleaned up ${cleanedCount} expired sessions. Active sessions: ${sessionStore.size}`);
  }
  
  // PERFORMANCE OPTIMIZATION: Enhanced memory management
  const memoryUsage = process.memoryUsage();
  const heapUsedMB = memoryUsage.heapUsed / 1024 / 1024;
  
  // Log memory usage if it's high
  if (heapUsedMB > 100) {
    console.warn(`High memory usage detected: ${heapUsedMB.toFixed(2)}MB heap used`);
  }
  
  // Force garbage collection if available and memory usage is high
  if (global.gc && (sessionStore.size === 0 || heapUsedMB > 150)) {
    const beforeGC = process.memoryUsage().heapUsed;
    global.gc();
    const afterGC = process.memoryUsage().heapUsed;
    const freedMB = (beforeGC - afterGC) / 1024 / 1024;
    if (freedMB > 1) {
      console.log(`Garbage collection freed ${freedMB.toFixed(2)}MB`);
    }
  }
}, 5 * 60 * 1000); // Run every 5 minutes for more frequent cleanup

// Graceful shutdown cleanup
process.on('SIGTERM', () => {
  console.log('SIGTERM received, cleaning up...');
  clearInterval(cleanupInterval);
  sessionStore.clear();
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received, cleaning up...');
  clearInterval(cleanupInterval);
  sessionStore.clear();
  process.exit(0);
});

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.NODE_ENV === 'production' ? false : 'http://localhost:5173',
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
app.use(limiter);

// Body parsing middleware with memory management
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// PERFORMANCE OPTIMIZATION: Add performance monitoring middleware (disabled in tests)
if (process.env.NODE_ENV !== 'test') {
  app.use(performanceMonitor.createExpressMiddleware());
}

// PERFORMANCE OPTIMIZATION: Enhanced request timeout and memory management middleware
app.use((req, res, next) => {
  // Set request timeout to 18 seconds (3 seconds buffer beyond our 15s processing limit)
  const requestTimeout = setTimeout(() => {
    if (!res.headersSent) {
      const error = new Error('Request timeout - processing took too long');
      error.code = 'REQUEST_TIMEOUT';
      error.statusCode = 408;
      next(error);
    }
  }, 18000);
  
  // Set response timeout
  const responseTimeout = setTimeout(() => {
    if (!res.headersSent) {
      res.status(408).json({
        success: false,
        error: {
          code: 'REQUEST_TIMEOUT',
          message: 'Request processing timed out',
          details: { 
            timeout: '18 seconds',
            suggestion: 'Try with a smaller file or shorter job description'
          }
        }
      });
    }
  }, 18000);
  
  // PERFORMANCE OPTIMIZATION: Enhanced memory monitoring per request
  const startMemory = process.memoryUsage();
  const maxMemoryPerRequest = 100 * 1024 * 1024; // 100MB per request limit
  
  // Monitor memory usage during request processing
  const memoryCheckInterval = setInterval(() => {
    const currentMemory = process.memoryUsage();
    const memoryDelta = currentMemory.heapUsed - startMemory.heapUsed;
    
    // If this request is using too much memory, terminate it
    if (memoryDelta > maxMemoryPerRequest) {
      clearInterval(memoryCheckInterval);
      clearTimeout(requestTimeout);
      clearTimeout(responseTimeout);
      
      if (!res.headersSent) {
        res.status(413).json({
          success: false,
          error: {
            code: 'MEMORY_LIMIT_EXCEEDED',
            message: 'Request exceeded memory limit',
            details: { 
              memoryUsed: `${(memoryDelta / 1024 / 1024).toFixed(2)}MB`,
              limit: '100MB'
            }
          }
        });
      }
      return;
    }
  }, 1000); // Check every second
  
  // Clean up timeouts and intervals when response finishes
  const originalEnd = res.end;
  res.end = function(...args) {
    clearTimeout(requestTimeout);
    clearTimeout(responseTimeout);
    clearInterval(memoryCheckInterval);
    
    // PERFORMANCE OPTIMIZATION: Log memory usage for monitoring
    const endMemory = process.memoryUsage();
    const memoryDelta = endMemory.heapUsed - startMemory.heapUsed;
    
    if (process.env.NODE_ENV === 'development' && memoryDelta > 10 * 1024 * 1024) {
      console.log(`🔍 Request memory usage: ${(memoryDelta / 1024 / 1024).toFixed(2)}MB for ${req.method} ${req.path}`);
    }
    
    originalEnd.apply(res, args);
  };
  
  next();
});

// File upload configuration with enhanced error handling
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
    files: 1, // Only allow 1 file
    fields: 10 // Limit number of fields
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'];
    const allowedExtensions = ['.pdf', '.docx', '.txt'];
    
    // Check MIME type
    if (!allowedTypes.includes(file.mimetype)) {
      return cb(new Error('INVALID_FILE_TYPE'));
    }
    
    // Check file extension as additional security
    const fileExtension = path.extname(file.originalname).toLowerCase();
    if (!allowedExtensions.includes(fileExtension)) {
      return cb(new Error('INVALID_FILE_TYPE'));
    }
    
    // Check for suspicious filenames
    if (file.originalname.includes('..') || file.originalname.includes('/') || file.originalname.includes('\\')) {
      return cb(new Error('INVALID_FILE_NAME'));
    }
    
    cb(null, true);
  }
});

// Routes
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// PERFORMANCE OPTIMIZATION: Performance monitoring endpoint (development only)
app.get('/api/performance', (req, res) => {
  if (process.env.NODE_ENV !== 'development') {
    return res.status(404).json({ error: 'Not found' });
  }
  
  const stats = performanceMonitor.getAllStats();
  const currentInfo = performanceMonitor.getCurrentPerformanceInfo();
  const slowOps = performanceMonitor.getSlowOperations(10000); // 10 second threshold
  
  res.json({
    success: true,
    data: {
      operationStats: stats,
      currentPerformance: currentInfo,
      slowOperations: slowOps,
      timestamp: new Date().toISOString()
    }
  });
});

// Tailor endpoint with enhanced error handling
app.post('/api/tailor', upload.single('resumeFile'), ErrorHandler.asyncHandler(async (req, res) => {
  const startTime = Date.now();
  const performanceId = performanceMonitor.startOperation('tailor-request');
  
  try {
    const { jobDescription } = req.body;
    const resumeFile = req.file;

    // Enhanced validation
    if (!resumeFile) {
      return ErrorHandler.sendError(res, ErrorHandler.ERROR_CODES.MISSING_FILE);
    }

    if (!jobDescription || typeof jobDescription !== 'string' || jobDescription.trim().length === 0) {
      return ErrorHandler.sendError(res, ErrorHandler.ERROR_CODES.MISSING_JOB_DESCRIPTION);
    }

    // Validate job description length (reasonable limits)
    if (jobDescription.length > 50000) {
      return ErrorHandler.sendError(res, ErrorHandler.ERROR_CODES.INVALID_INPUT, 
        'Job description is too long (max 50,000 characters)', 
        { length: jobDescription.length, maxLength: 50000 });
    }

    if (jobDescription.trim().length < 50) {
      return ErrorHandler.sendError(res, ErrorHandler.ERROR_CODES.INVALID_INPUT,
        'Job description is too short (minimum 50 characters)',
        { length: jobDescription.trim().length, minLength: 50 });
    }

    // Check for timeout early and periodically
    ErrorHandler.checkTimeout(startTime, 15000);

    // Validate file using FileParserService
    const fileValidation = fileParserService.validateFile(resumeFile);
    if (!fileValidation.valid) {
      return ErrorHandler.sendError(res, ErrorHandler.ERROR_CODES.INVALID_FILE_TYPE, 
        fileValidation.error, 
        { filename: resumeFile.originalname, mimetype: resumeFile.mimetype });
    }

    // Parse the resume file with timeout
    console.log(`Parsing ${resumeFile.originalname} (${resumeFile.mimetype})`);
    const parseResult = await ErrorHandler.withTimeout(
      fileParserService.parseFile(resumeFile.buffer, resumeFile.mimetype, resumeFile.originalname),
      10000,
      'File parsing'
    );

    if (parseResult.error) {
      return ErrorHandler.sendError(res, ErrorHandler.ERROR_CODES.PARSING_ERROR, 
        parseResult.error, 
        { filename: resumeFile.originalname, fileSize: resumeFile.size });
    }

    // Validate extracted text
    if (!parseResult.text || parseResult.text.trim().length < 50) {
      return ErrorHandler.sendError(res, ErrorHandler.ERROR_CODES.PARSING_ERROR,
        'Unable to extract sufficient text from the resume file',
        { textLength: parseResult.text?.length || 0, minLength: 50 });
    }

    const originalResumeText = parseResult.text;
    console.log(`Successfully parsed resume: ${originalResumeText.length} characters`);

    // Check timeout before proceeding
    ErrorHandler.checkTimeout(startTime, 15000);

    // PERFORMANCE OPTIMIZATION: Run keyword extraction and initial analysis in parallel
    console.log('Starting parallel processing: keyword extraction and initial analysis...');
    
    let keywords, originalMatches, originalAtsScore;
    try {
      // Run keyword extraction and original ATS scoring in parallel
      const [keywordResult, originalScoreResult] = await Promise.all([
        ErrorHandler.withTimeout(
          Promise.resolve(keywordMatcherService.extractKeywords(jobDescription)),
          5000,
          'Keyword extraction'
        ),
        // Pre-calculate some basic metrics while keywords are being extracted
        ErrorHandler.withTimeout(
          Promise.resolve(originalResumeText.length), // Placeholder for now, will be replaced after keywords
          1000,
          'Resume analysis'
        )
      ]);

      keywords = keywordResult;
      
      if (!keywords || keywords.length === 0) {
        return ErrorHandler.sendError(res, ErrorHandler.ERROR_CODES.KEYWORD_EXTRACTION_ERROR,
          'No relevant keywords found in job description',
          { jobDescriptionLength: jobDescription.length });
      }
      
      console.log(`Extracted ${keywords.length} keywords`);

      // Now run original matching and scoring in parallel
      const [matchResult, scoreResult] = await Promise.all([
        Promise.resolve(keywordMatcherService.findMatches(originalResumeText, keywords)),
        Promise.resolve(atsScorerService.calculateScore(originalResumeText, keywords))
      ]);

      originalMatches = matchResult;
      originalAtsScore = scoreResult;
      
      console.log(`Original resume matches: ${originalMatches.matched.length}/${keywords.length} keywords`);
      console.log(`Original ATS score: ${originalAtsScore}`);
      
    } catch (error) {
      return ErrorHandler.sendError(res, ErrorHandler.ERROR_CODES.KEYWORD_EXTRACTION_ERROR,
        'Failed to extract keywords or analyze original resume',
        { error: error.message });
    }

    // Check timeout before LLM processing
    ErrorHandler.checkTimeout(startTime, 15000);

    // PERFORMANCE OPTIMIZATION: Run resume tailoring and cover letter generation in parallel
    console.log('Starting parallel LLM processing: resume tailoring and cover letter generation...');
    
    let tailoringResult, coverLetterResult;
    try {
      // Run both LLM operations in parallel to save time
      const [resumeResult, coverResult] = await Promise.all([
        ErrorHandler.withTimeout(
          llmTailorService.tailorResume(originalResumeText, jobDescription, keywords),
          10000,
          'Resume tailoring'
        ),
        ErrorHandler.withTimeout(
          llmTailorService.generateCoverLetter(originalResumeText, jobDescription, originalMatches.matched),
          8000,
          'Cover letter generation'
        )
      ]);

      tailoringResult = resumeResult;
      coverLetterResult = coverResult;
      
      if (!tailoringResult || !tailoringResult.tailoredResume) {
        return ErrorHandler.sendError(res, ErrorHandler.ERROR_CODES.LLM_ERROR,
          'Failed to generate tailored resume');
      }
      
      if (!coverLetterResult || !coverLetterResult.coverLetter) {
        return ErrorHandler.sendError(res, ErrorHandler.ERROR_CODES.LLM_ERROR,
          'Failed to generate cover letter');
      }
      
    } catch (error) {
      if (error.message.includes('timeout')) {
        return ErrorHandler.sendError(res, ErrorHandler.ERROR_CODES.PROCESSING_TIMEOUT,
          'LLM processing took too long to complete',
          { processingTime: Date.now() - startTime });
      }
      return ErrorHandler.sendError(res, ErrorHandler.ERROR_CODES.LLM_ERROR,
        'Failed to process with AI service',
        { error: error.message });
    }
    
    const tailoredResumeText = tailoringResult.tailoredResume;
    const coverLetter = coverLetterResult.coverLetter;
    
    // PERFORMANCE OPTIMIZATION: Run final analysis in parallel
    console.log('Running final analysis in parallel...');
    
    let tailoredMatches, tailoredAtsScore, scoreComparison;
    try {
      const [matchResult, scoreResult] = await Promise.all([
        Promise.resolve(keywordMatcherService.findMatches(tailoredResumeText, keywords)),
        Promise.resolve(atsScorerService.calculateScore(tailoredResumeText, keywords))
      ]);

      tailoredMatches = matchResult;
      tailoredAtsScore = scoreResult;
      scoreComparison = atsScorerService.compareScores(originalAtsScore, tailoredAtsScore);
      
      console.log(`Tailored ATS score: ${tailoredAtsScore} (improvement: ${scoreComparison.improvement})`);
      
    } catch (error) {
      return ErrorHandler.sendError(res, ErrorHandler.ERROR_CODES.ATS_SCORING_ERROR,
        'Failed to calculate improved ATS score',
        { error: error.message });
    }

    const processingTime = (Date.now() - startTime) / 1000;
    
    // Generate session ID for download functionality
    const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Store session data for downloads
    sessionStore.set(sessionId, {
      tailoredResume: tailoredResumeText,
      coverLetter: coverLetter,
      timestamp: Date.now()
    });
    
    // PERFORMANCE OPTIMIZATION: Stop performance monitoring
    const performanceMetrics = performanceMonitor.stopOperation(performanceId);
    
    const response = {
      success: true,
      data: {
        sessionId: sessionId,
        originalResume: originalResumeText,
        tailoredResume: tailoredResumeText,
        coverLetter: coverLetter,
        keywordsMatched: originalMatches.matched,
        keywordsUnmatched: originalMatches.unmatched,
        tailoredKeywordsMatched: tailoredMatches.matched,
        tailoredKeywordsUnmatched: tailoredMatches.unmatched,
        atsScoreBefore: originalAtsScore,
        atsScoreAfter: tailoredAtsScore,
        improvement: scoreComparison.improvement,
        improvementPercentage: scoreComparison.percentage,
        scoreBreakdown: atsScorerService.getScoreBreakdown(tailoredResumeText, keywords),
        processingTime: processingTime,
        fileInfo: {
          originalName: resumeFile.originalname,
          size: resumeFile.size,
          type: fileParserService.getFileTypeInfo(resumeFile.mimetype),
          textLength: originalResumeText.length
        },
        stats: {
          totalKeywords: keywords.length,
          originalMatches: originalMatches.matched.length,
          tailoredMatches: tailoredMatches.matched.length,
          keywordsAdded: tailoredMatches.matched.length - originalMatches.matched.length
        },
        // PERFORMANCE OPTIMIZATION: Include performance metrics in development
        ...(process.env.NODE_ENV === 'development' && performanceMetrics && {
          performanceMetrics: {
            duration: performanceMetrics.duration,
            memoryDelta: performanceMetrics.memoryDelta
          }
        })
      },
      error: null
    };

    res.json(response);
  } catch (error) {
    console.error('Error in /api/tailor:', error);
    
    // PERFORMANCE OPTIMIZATION: Stop performance monitoring on error
    performanceMonitor.stopOperation(performanceId);
    
    const processingTime = (Date.now() - startTime) / 1000;
    
    // Handle specific error types
    if (error.message.includes('timeout')) {
      return ErrorHandler.sendError(res, ErrorHandler.ERROR_CODES.PROCESSING_TIMEOUT,
        'Processing took too long to complete',
        { processingTime, timeoutAt: '15 seconds' });
    }
    
    if (error.message.includes('ECONNREFUSED') || error.message.includes('network')) {
      return ErrorHandler.sendError(res, ErrorHandler.ERROR_CODES.NETWORK_ERROR,
        'Network error during processing',
        { processingTime, error: error.message });
    }
    
    // Generic internal error
    ErrorHandler.sendError(res, ErrorHandler.ERROR_CODES.INTERNAL_ERROR,
      'An unexpected error occurred during processing',
      { processingTime, error: error.message });
  }
}));

// Download endpoint with enhanced error handling
app.get('/api/download/:sessionId/:type/:format', ErrorHandler.asyncHandler(async (req, res) => {
  try {
    const { sessionId, type, format } = req.params;
    
    // Enhanced parameter validation
    if (!sessionId || typeof sessionId !== 'string' || sessionId.length < 10) {
      return ErrorHandler.sendError(res, ErrorHandler.ERROR_CODES.INVALID_DOWNLOAD_PARAMS,
        'Invalid session ID',
        { sessionId });
    }
    
    if (!['resume', 'cover-letter'].includes(type)) {
      return ErrorHandler.sendError(res, ErrorHandler.ERROR_CODES.INVALID_DOWNLOAD_PARAMS,
        'Invalid document type. Must be "resume" or "cover-letter"',
        { type, validTypes: ['resume', 'cover-letter'] });
    }
    
    if (!['pdf', 'markdown', 'md'].includes(format.toLowerCase())) {
      return ErrorHandler.sendError(res, ErrorHandler.ERROR_CODES.INVALID_DOWNLOAD_PARAMS,
        'Invalid format. Must be "pdf" or "markdown"',
        { format, validFormats: ['pdf', 'markdown', 'md'] });
    }
    
    // Check if session exists and validate
    const sessionData = sessionStore.get(sessionId);
    if (!sessionData) {
      return ErrorHandler.sendError(res, ErrorHandler.ERROR_CODES.SESSION_NOT_FOUND,
        'Session not found or expired. Please regenerate your documents.',
        { sessionId, sessionAge: 'unknown' });
    }
    
    // Check session age (30 minutes max)
    const sessionAge = Date.now() - sessionData.timestamp;
    const maxAge = 30 * 60 * 1000; // 30 minutes
    if (sessionAge > maxAge) {
      sessionStore.delete(sessionId); // Clean up expired session
      return ErrorHandler.sendError(res, ErrorHandler.ERROR_CODES.SESSION_EXPIRED,
        'Session has expired. Please regenerate your documents.',
        { sessionId, sessionAge: Math.round(sessionAge / 1000 / 60) + ' minutes' });
    }
    
    // Get the appropriate content with validation
    let content;
    if (type === 'resume') {
      content = sessionData.tailoredResume;
    } else if (type === 'cover-letter') {
      content = sessionData.coverLetter;
    }
    
    // Validate content exists and is not empty
    if (!content || typeof content !== 'string' || content.trim().length === 0) {
      return ErrorHandler.sendError(res, ErrorHandler.ERROR_CODES.DOWNLOAD_ERROR,
        `${type} content is not available or empty`,
        { type, contentLength: content?.length || 0 });
    }
    
    // Generate filename and set headers
    const filename = pdfGeneratorService.getFilename(type, format);
    const mimeType = pdfGeneratorService.getMimeType(format);
    
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Type', mimeType);
    
    // Handle different formats
    if (format.toLowerCase() === 'pdf') {
      try {
        console.log(`Generating PDF for ${type}...`);
        const pdfBuffer = await pdfGeneratorService.generatePDF(content, filename);
        res.setHeader('Content-Length', pdfBuffer.length);
        res.send(pdfBuffer);
        console.log(`PDF generated successfully: ${filename}`);
      } catch (pdfError) {
        console.error('PDF generation error:', pdfError);
        // Try fallback method
        try {
          console.log('Trying fallback PDF generation...');
          const pdfBuffer = await pdfGeneratorService.generatePDFFallback(content, filename);
          res.setHeader('Content-Length', pdfBuffer.length);
          res.send(pdfBuffer);
          console.log(`PDF generated with fallback: ${filename}`);
        } catch (fallbackError) {
          console.error('Fallback PDF generation also failed:', fallbackError);
          return ErrorHandler.sendError(res, ErrorHandler.ERROR_CODES.PDF_GENERATION_ERROR,
            'Failed to generate PDF document. Please try downloading as Markdown.',
            { 
              primaryError: pdfError.message,
              fallbackError: fallbackError.message,
              suggestion: 'Try downloading as Markdown format instead'
            });
        }
      }
    } else if (format.toLowerCase() === 'markdown' || format.toLowerCase() === 'md') {
      const buffer = Buffer.from(content, 'utf8');
      res.setHeader('Content-Length', buffer.length);
      res.send(buffer);
      console.log(`Markdown file sent: ${filename}`);
    } else {
      return ErrorHandler.sendError(res, ErrorHandler.ERROR_CODES.INVALID_DOWNLOAD_PARAMS,
        'Unsupported file format',
        { format, supportedFormats: ['pdf', 'markdown'] });
    }
    
  } catch (error) {
    console.error('Error in download endpoint:', error);
    
    // Handle specific error types
    if (error.message.includes('timeout')) {
      return ErrorHandler.sendError(res, ErrorHandler.ERROR_CODES.PROCESSING_TIMEOUT,
        'Download preparation timed out',
        { error: error.message });
    }
    
    ErrorHandler.sendError(res, ErrorHandler.ERROR_CODES.DOWNLOAD_ERROR,
      'An error occurred while preparing the download',
      { error: error.message });
  }
}));

// Enhanced error handling middleware
app.use((error, req, res, next) => {
  console.error('Middleware error:', error);
  
  // Handle Multer errors
  if (error instanceof multer.MulterError) {
    switch (error.code) {
      case 'LIMIT_FILE_SIZE':
        return ErrorHandler.sendError(res, ErrorHandler.ERROR_CODES.FILE_TOO_LARGE,
          'File size exceeds the 5MB limit',
          { maxSize: '5MB', receivedSize: error.field });
      case 'LIMIT_FILE_COUNT':
        return ErrorHandler.sendError(res, ErrorHandler.ERROR_CODES.INVALID_INPUT,
          'Too many files uploaded. Only one file is allowed',
          { maxFiles: 1 });
      case 'LIMIT_UNEXPECTED_FILE':
        return ErrorHandler.sendError(res, ErrorHandler.ERROR_CODES.INVALID_INPUT,
          'Unexpected file field',
          { field: error.field });
      case 'LIMIT_FIELD_COUNT':
        return ErrorHandler.sendError(res, ErrorHandler.ERROR_CODES.INVALID_INPUT,
          'Too many form fields');
      default:
        return ErrorHandler.sendError(res, ErrorHandler.ERROR_CODES.FILE_CORRUPTED,
          'File upload error: ' + error.message,
          { multerCode: error.code });
    }
  }
  
  // Handle custom file validation errors
  if (error.message === 'INVALID_FILE_TYPE') {
    return ErrorHandler.sendError(res, ErrorHandler.ERROR_CODES.INVALID_FILE_TYPE);
  }
  
  if (error.message === 'INVALID_FILE_NAME') {
    return ErrorHandler.sendError(res, ErrorHandler.ERROR_CODES.INVALID_INPUT,
      'Invalid filename. Filenames cannot contain path separators',
      { filename: req.file?.originalname });
  }
  
  // Handle JSON parsing errors
  if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
    return ErrorHandler.sendError(res, ErrorHandler.ERROR_CODES.INVALID_INPUT,
      'Invalid JSON in request body',
      { parseError: error.message });
  }
  
  // Handle request timeout
  if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
    return ErrorHandler.sendError(res, ErrorHandler.ERROR_CODES.PROCESSING_TIMEOUT,
      'Request timed out',
      { error: error.message });
  }
  
  // Generic error handler
  ErrorHandler.sendError(res, ErrorHandler.ERROR_CODES.INTERNAL_ERROR,
    'An unexpected server error occurred',
    { error: error.message, stack: process.env.NODE_ENV === 'development' ? error.stack : undefined });
});

// Enhanced 404 handler
app.use('*', (req, res) => {
  ErrorHandler.sendError(res, ErrorHandler.ERROR_CODES.NOT_FOUND,
    `Endpoint not found: ${req.method} ${req.originalUrl}`,
    { 
      method: req.method,
      path: req.originalUrl,
      availableEndpoints: [
        'GET /api/health',
        'POST /api/tailor',
        'GET /api/download/:sessionId/:type/:format'
      ]
    });
});

// Only start server if this file is run directly
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Health check: http://localhost:${PORT}/api/health`);
  });
}

module.exports = app;