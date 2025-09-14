# Design Document

## Overview

The Smart Resume & Cover Letter Tailor is a full-stack web application built with React (Vite) frontend and Node.js/Express backend. The system processes uploaded resume files, analyzes them against job descriptions, and generates tailored content using internal LLM capabilities. The architecture prioritizes simplicity, demo-readiness, and fast processing times.

## Architecture

```mermaid
graph TB
    A[React Frontend] --> B[Express Backend]
    B --> C[File Parser Service]
    B --> D[Keyword Matcher Service]
    B --> E[LLM Tailor Service]
    B --> F[PDF Generator Service]
    B --> G[ATS Scorer Service]

    C --> H[pdf-parse]
    C --> I[mammoth]
    F --> J[puppeteer/jsPDF]
    E --> K[Kiro Internal LLM]
```

### System Flow

1. User uploads resume file and pastes job description
2. Backend parses resume file to extract text
3. Keyword matching service identifies relevant keywords
4. LLM service generates tailored resume and cover letter
5. ATS scorer calculates before/after compatibility scores
6. PDF generator creates downloadable documents
7. Frontend displays side-by-side comparison with highlights

## Components and Interfaces

### Frontend Components

#### App.jsx

- Main application container
- Manages global state for upload/results
- Handles routing between upload and results views

#### UploadForm.jsx

- File upload input (drag-and-drop + click)
- Job description textarea
- Generate button with loading state
- File validation and error display

#### ResultsView.jsx

- Side-by-side comparison layout
- Keyword highlighting functionality
- Download buttons for PDF/Markdown
- ATS score display with before/after metrics

#### KeywordHighlighter.jsx

- Utility component for highlighting matched keywords
- Accepts text and keywords array
- Returns JSX with highlighted spans

### Backend Services

#### FileParserService

```javascript
class FileParserService {
  async parseFile(file, fileType) {
    // Returns: { text: string, error?: string }
  }

  async parsePDF(buffer) {
    /* pdf-parse implementation */
  }
  async parseDOCX(buffer) {
    /* mammoth implementation */
  }
  async parseTXT(buffer) {
    /* simple text extraction */
  }
}
```

#### KeywordMatcherService

```javascript
class KeywordMatcherService {
  extractKeywords(jobDescription) {
    // Returns: string[] - relevant keywords from job description
  }

  findMatches(resumeText, keywords) {
    // Returns: { matched: string[], unmatched: string[] }
  }
}
```

#### LLMTailorService

```javascript
class LLMTailorService {
  async tailorResume(originalResume, jobDescription, keywords) {
    // Returns: { tailoredResume: string, reasoning: string }
  }

  async generateCoverLetter(resume, jobDescription, keywords) {
    // Returns: { coverLetter: string }
  }
}
```

#### ATSScorerService

```javascript
class ATSScorerService {
  calculateScore(resumeText, keywords) {
    // Returns: number (0-100 percentage)
  }

  compareScores(originalScore, tailoredScore) {
    // Returns: { improvement: number, percentage: number }
  }
}
```

#### PDFGeneratorService

```javascript
class PDFGeneratorService {
  async generatePDF(markdownContent, filename) {
    // Returns: Buffer - PDF file data
  }
}
```

### API Endpoints

#### POST /api/tailor

**Request Body:**

```json
{
  "resumeFile": "multipart/form-data",
  "jobDescription": "string"
}
```

**Response Schema:**

```json
{
  "success": true,
  "data": {
    "originalResume": "string",
    "tailoredResume": "string",
    "coverLetter": "string",
    "keywordsMatched": ["string"],
    "keywordsUnmatched": ["string"],
    "atsScoreBefore": 65,
    "atsScoreAfter": 87,
    "improvement": 22,
    "processingTime": 12.5
  },
  "error": null
}
```

#### GET /api/download/:type/:format

**Parameters:**

- type: "resume" | "cover-letter"
- format: "pdf" | "markdown"

**Response:** File download with appropriate headers

## Data Models

### ResumeData

```typescript
interface ResumeData {
  originalText: string;
  tailoredText: string;
  filename: string;
  fileType: "pdf" | "docx" | "txt";
  uploadTimestamp: Date;
}
```

### JobAnalysis

```typescript
interface JobAnalysis {
  jobDescription: string;
  extractedKeywords: string[];
  matchedKeywords: string[];
  unmatchedKeywords: string[];
  atsScoreBefore: number;
  atsScoreAfter: number;
}
```

### TailoringResult

```typescript
interface TailoringResult {
  resume: ResumeData;
  analysis: JobAnalysis;
  coverLetter: string;
  processingTime: number;
  sessionId: string; // for temporary file storage
}
```

## Error Handling

### Frontend Error States

- File upload errors (size, format, network)
- Processing timeout (>15 seconds)
- Download failures
- Network connectivity issues

### Backend Error Responses

```json
{
  "success": false,
  "data": null,
  "error": {
    "code": "INVALID_FILE_FORMAT",
    "message": "Supported formats: PDF, DOCX, TXT",
    "details": {}
  }
}
```

### Error Categories

- **FILE_ERRORS**: Invalid format, corrupted file, size limits
- **PROCESSING_ERRORS**: LLM failures, parsing errors, timeout
- **GENERATION_ERRORS**: PDF creation, download preparation
- **VALIDATION_ERRORS**: Missing inputs, malformed data

## Testing Strategy

### Unit Tests

- File parsing for each supported format
- Keyword extraction and matching algorithms
- ATS scoring calculations
- PDF generation functionality
- LLM prompt templates and responses

### Integration Tests

- Complete /api/tailor endpoint workflow
- File upload to result generation pipeline
- Download functionality for both formats
- Error handling across service boundaries

### Frontend Tests

- Component rendering with mock data
- File upload validation
- Keyword highlighting accuracy
- Download button functionality

### Demo Testing

- End-to-end workflow timing (<15 seconds)
- UI responsiveness during processing
- Download file integrity
- Cross-browser compatibility (Chrome, Firefox, Safari)

## Performance Considerations

### Processing Optimization

- Parallel execution of keyword matching and LLM processing
- Efficient file parsing with streaming for large documents
- In-memory caching for repeated job descriptions
- Lazy loading of PDF generation libraries

### Frontend Optimization

- Code splitting for upload vs results views
- Debounced file validation
- Progressive loading states
- Optimized bundle size with Vite

### Resource Management

- Temporary file cleanup after processing
- Memory management for large resume files
- Request timeout handling
- Graceful degradation for slow connections
