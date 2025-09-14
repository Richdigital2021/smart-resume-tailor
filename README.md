# Smart Resume Tailor

A web application that tailors resumes and generates cover letters based on job descriptions, providing ATS compatibility scores and keyword matching.

## Features

- Upload resume files (PDF, DOCX, TXT)
- Paste job descriptions for analysis
- Generate tailored resumes and cover letters
- ATS compatibility scoring (before/after)
- Keyword highlighting and matching
- Download results in PDF and Markdown formats
- Clean, demo-ready interface

## Tech Stack

- **Frontend**: React 18 with Vite
- **Backend**: Node.js with Express
- **File Processing**: pdf-parse, mammoth
- **PDF Generation**: puppeteer
- **Styling**: CSS3 with responsive design

## Quick Start

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

1. Clone the repository:

```bash
git clone <repository-url>
cd smart-resume-tailor
```

2. Install all dependencies:

```bash
npm run install:all
```

### Development

Start both frontend and backend in development mode:

```bash
npm run dev
```

This will start:

- Backend server on http://localhost:3001
- Frontend development server on http://localhost:5173

### Individual Services

Start backend only:

```bash
npm run dev:backend
```

Start frontend only:

```bash
npm run dev:frontend
```

### Production Build

Build the frontend for production:

```bash
npm run build
```

Start the production server:

```bash
npm start
```

## API Documentation

For complete API documentation with all endpoints, parameters, and response formats, see [API-DOCUMENTATION.md](API-DOCUMENTATION.md).

### Quick API Reference

**POST /api/tailor** - Upload and process resume

- Upload resume file (PDF/DOCX/TXT, max 5MB)
- Provide job description (50-50,000 characters)
- Returns tailored resume, cover letter, and ATS scores

**GET /api/download/:sessionId/:type/:format** - Download results

- `type`: "resume" or "cover-letter"
- `format`: "pdf" or "markdown"
- Session expires after 30 minutes

**GET /api/health** - Health check endpoint

## Testing

Run all tests:

```bash
npm test
```

Run backend tests only:

```bash
cd backend && npm test
```

Run frontend tests only:

```bash
cd frontend && npm test
```

## Demo Runner

Run automated API demos:

```bash
npm run demo
```

This will test the complete workflow with sample files and display performance metrics. Make sure the server is running first (`npm run dev`).

## Project Structure

```
smart-resume-tailor/
├── backend/
│   ├── src/
│   │   ├── services/
│   │   └── tests/
│   ├── server.js
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── test/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   └── package.json
├── README.md
└── package.json
```

## Demo Script

For hackathon demonstrations, see the complete [Demo Script](demo-script.md) with detailed timing and talking points.

**Quick Demo (60 seconds):**

1. **Upload** (10s): Drag and drop a sample resume file
2. **Input** (15s): Paste a job description
3. **Generate** (20s): Click "Generate Tailored Resume"
4. **Review** (10s): Show side-by-side comparison with highlighted keywords
5. **Download** (5s): Demonstrate PDF/Markdown download options

**Sample Files Available:**

- `backend/test-files/sample-resume.txt` - Software Engineer resume
- `backend/test-files/sample-job-description.txt` - Full Stack Developer job
- `backend/test-files/sample-resume-marketing.txt` - Marketing Manager resume
- `backend/test-files/sample-job-description-marketing.txt` - Digital Marketing job

## File Limits

- Maximum file size: 5MB
- Supported formats: PDF, DOCX, TXT
- Processing timeout: 15 seconds

## Environment Variables

- `PORT`: Backend server port (default: 3001)
- `NODE_ENV`: Environment mode (development/production)

## Documentation

- **[Demo Script](demo-script.md)** - Complete 30-60 second demo workflow with talking points
- **[API Documentation](API-DOCUMENTATION.md)** - Comprehensive API reference with examples
- **[File Parsing Demo](demo-file-parsing.md)** - Technical demo of file processing capabilities

## Sample Files

The `backend/test-files/` directory contains sample files for testing and demos:

- Software Engineer resume and job description
- Marketing Manager resume and job description
- Various file formats for testing edge cases

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

## License

MIT License - see LICENSE file for details
