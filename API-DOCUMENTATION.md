# Smart Resume Tailor - API Documentation

## Base URL

- **Development**: `http://localhost:3001`
- **Production**: `https://your-domain.com`

## Authentication

No authentication required for MVP version.

## Rate Limiting

- **Limit**: 100 requests per 15 minutes per IP address
- **Headers**: Rate limit information included in response headers

## Content Types

- **Request**: `multipart/form-data` for file uploads, `application/json` for other requests
- **Response**: `application/json`

---

## Endpoints

### 1. Health Check

**GET** `/api/health`

Check if the API server is running and healthy.

#### Request

No parameters required.

#### Response

```json
{
  "status": "OK",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

#### Status Codes

- `200 OK`: Server is healthy
- `500 Internal Server Error`: Server issues

---

### 2. Tailor Resume

**POST** `/api/tailor`

Upload a resume file and job description to generate tailored content.

#### Request Parameters

| Parameter        | Type   | Required | Description                                 |
| ---------------- | ------ | -------- | ------------------------------------------- |
| `resumeFile`     | File   | Yes      | Resume file (PDF, DOCX, or TXT, max 5MB)    |
| `jobDescription` | String | Yes      | Job description text (50-50,000 characters) |

#### Request Example

```bash
curl -X POST http://localhost:3001/api/tailor \
  -F "resumeFile=@resume.pdf" \
  -F "jobDescription=Software Engineer position requiring React and Node.js..."
```

#### Success Response (200 OK)

```json
{
  "success": true,
  "data": {
    "sessionId": "session_1642248600000_abc123def",
    "originalResume": "JOHN DOE\nSoftware Engineer...",
    "tailoredResume": "JOHN DOE\nSenior Software Engineer...",
    "coverLetter": "Dear Hiring Manager,\nI am writing to express...",
    "keywordsMatched": ["JavaScript", "React", "Node.js"],
    "keywordsUnmatched": ["Python", "Django"],
    "tailoredKeywordsMatched": ["JavaScript", "React", "Node.js", "TypeScript"],
    "tailoredKeywordsUnmatched": ["Python"],
    "atsScoreBefore": 65,
    "atsScoreAfter": 87,
    "improvement": 22,
    "improvementPercentage": 33.8,
    "scoreBreakdown": {
      "keywordMatches": 85,
      "skillsAlignment": 90,
      "experienceRelevance": 88,
      "formatOptimization": 85
    },
    "processingTime": 12.5,
    "fileInfo": {
      "originalName": "resume.pdf",
      "size": 245760,
      "type": {
        "extension": "pdf",
        "mimeType": "application/pdf",
        "description": "PDF Document"
      },
      "textLength": 2847
    },
    "stats": {
      "totalKeywords": 25,
      "originalMatches": 8,
      "tailoredMatches": 15,
      "keywordsAdded": 7
    }
  },
  "error": null
}
```

#### Error Response Examples

**Invalid File Type (400 Bad Request)**

```json
{
  "success": false,
  "data": null,
  "error": {
    "code": "INVALID_FILE_TYPE",
    "message": "Unsupported file format. Please upload PDF, DOCX, or TXT files only.",
    "details": {
      "filename": "resume.jpg",
      "mimetype": "image/jpeg",
      "supportedTypes": [
        "application/pdf",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "text/plain"
      ]
    }
  }
}
```

**File Too Large (400 Bad Request)**

```json
{
  "success": false,
  "data": null,
  "error": {
    "code": "FILE_TOO_LARGE",
    "message": "File size exceeds the 5MB limit",
    "details": {
      "maxSize": "5MB",
      "receivedSize": "7.2MB"
    }
  }
}
```

**Processing Timeout (408 Request Timeout)**

```json
{
  "success": false,
  "data": null,
  "error": {
    "code": "PROCESSING_TIMEOUT",
    "message": "Processing took too long to complete",
    "details": {
      "processingTime": 15.2,
      "timeoutAt": "15 seconds"
    }
  }
}
```

**Missing Job Description (400 Bad Request)**

```json
{
  "success": false,
  "data": null,
  "error": {
    "code": "MISSING_JOB_DESCRIPTION",
    "message": "Job description is required",
    "details": {
      "minLength": 50,
      "maxLength": 50000
    }
  }
}
```

---

### 3. Download Document

**GET** `/api/download/:sessionId/:type/:format`

Download generated documents in specified format.

#### URL Parameters

| Parameter   | Type   | Required | Description                               |
| ----------- | ------ | -------- | ----------------------------------------- |
| `sessionId` | String | Yes      | Session ID from tailor response           |
| `type`      | String | Yes      | Document type: `resume` or `cover-letter` |
| `format`    | String | Yes      | File format: `pdf` or `markdown`          |

#### Request Example

```bash
curl -O http://localhost:3001/api/download/session_1642248600000_abc123def/resume/pdf
```

#### Success Response (200 OK)

- **Content-Type**: `application/pdf` or `text/markdown`
- **Content-Disposition**: `attachment; filename="tailored-resume.pdf"`
- **Body**: Binary file data

#### Error Response Examples

**Session Not Found (404 Not Found)**

```json
{
  "success": false,
  "data": null,
  "error": {
    "code": "SESSION_NOT_FOUND",
    "message": "Session not found or expired. Please regenerate your documents.",
    "details": {
      "sessionId": "invalid_session_id",
      "sessionAge": "unknown"
    }
  }
}
```

**Session Expired (410 Gone)**

```json
{
  "success": false,
  "data": null,
  "error": {
    "code": "SESSION_EXPIRED",
    "message": "Session has expired. Please regenerate your documents.",
    "details": {
      "sessionId": "session_1642248600000_abc123def",
      "sessionAge": "35 minutes"
    }
  }
}
```

**Invalid Parameters (400 Bad Request)**

```json
{
  "success": false,
  "data": null,
  "error": {
    "code": "INVALID_DOWNLOAD_PARAMS",
    "message": "Invalid document type. Must be \"resume\" or \"cover-letter\"",
    "details": {
      "type": "invalid-type",
      "validTypes": ["resume", "cover-letter"]
    }
  }
}
```

---

## Error Codes Reference

| Code                       | HTTP Status | Description                      |
| -------------------------- | ----------- | -------------------------------- |
| `INVALID_FILE_TYPE`        | 400         | Unsupported file format          |
| `FILE_TOO_LARGE`           | 400         | File exceeds 5MB limit           |
| `FILE_CORRUPTED`           | 400         | File is corrupted or unreadable  |
| `MISSING_FILE`             | 400         | No file uploaded                 |
| `MISSING_JOB_DESCRIPTION`  | 400         | Job description not provided     |
| `INVALID_INPUT`            | 400         | Invalid request parameters       |
| `PARSING_ERROR`            | 422         | Failed to extract text from file |
| `KEYWORD_EXTRACTION_ERROR` | 422         | Failed to extract keywords       |
| `LLM_ERROR`                | 422         | AI processing failed             |
| `ATS_SCORING_ERROR`        | 422         | Failed to calculate ATS score    |
| `PDF_GENERATION_ERROR`     | 422         | Failed to generate PDF           |
| `PROCESSING_TIMEOUT`       | 408         | Processing exceeded 15 seconds   |
| `SESSION_NOT_FOUND`        | 404         | Download session not found       |
| `SESSION_EXPIRED`          | 410         | Download session expired         |
| `DOWNLOAD_ERROR`           | 500         | Download preparation failed      |
| `NETWORK_ERROR`            | 503         | Network connectivity issues      |
| `INTERNAL_ERROR`           | 500         | Unexpected server error          |
| `NOT_FOUND`                | 404         | Endpoint not found               |

---

## File Format Support

### Supported Input Formats

| Format        | Extension | MIME Type                                                                 | Max Size | Notes              |
| ------------- | --------- | ------------------------------------------------------------------------- | -------- | ------------------ |
| PDF           | `.pdf`    | `application/pdf`                                                         | 5MB      | Most common format |
| Word Document | `.docx`   | `application/vnd.openxmlformats-officedocument.wordprocessingml.document` | 5MB      | Modern Word format |
| Plain Text    | `.txt`    | `text/plain`                                                              | 5MB      | Simple text files  |

### Unsupported Formats

- `.doc` (Legacy Word format)
- `.rtf` (Rich Text Format)
- `.odt` (OpenDocument Text)
- Image formats (`.jpg`, `.png`, etc.)
- `.html` files

### Output Formats

| Format   | Extension | MIME Type         | Description                      |
| -------- | --------- | ----------------- | -------------------------------- |
| PDF      | `.pdf`    | `application/pdf` | Professional, print-ready format |
| Markdown | `.md`     | `text/markdown`   | Plain text with formatting       |

---

## Response Headers

### Standard Headers

```
Content-Type: application/json
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1642249500
```

### Download Headers

```
Content-Type: application/pdf
Content-Disposition: attachment; filename="tailored-resume.pdf"
Content-Length: 245760
Cache-Control: no-cache, no-store, must-revalidate
```

---

## Usage Examples

### JavaScript/Fetch

```javascript
// Upload and process
const formData = new FormData();
formData.append("resumeFile", fileInput.files[0]);
formData.append("jobDescription", jobDescriptionText);

const response = await fetch("/api/tailor", {
  method: "POST",
  body: formData,
});

const result = await response.json();

if (result.success) {
  const sessionId = result.data.sessionId;

  // Download PDF
  const downloadUrl = `/api/download/${sessionId}/resume/pdf`;
  window.open(downloadUrl, "_blank");
}
```

### Python/Requests

```python
import requests

# Upload and process
files = {'resumeFile': open('resume.pdf', 'rb')}
data = {'jobDescription': 'Job description text here...'}

response = requests.post('http://localhost:3001/api/tailor',
                        files=files, data=data)
result = response.json()

if result['success']:
    session_id = result['data']['sessionId']

    # Download PDF
    download_url = f"http://localhost:3001/api/download/{session_id}/resume/pdf"
    pdf_response = requests.get(download_url)

    with open('tailored-resume.pdf', 'wb') as f:
        f.write(pdf_response.content)
```

### cURL Examples

```bash
# Health check
curl http://localhost:3001/api/health

# Upload and process
curl -X POST http://localhost:3001/api/tailor \
  -F "resumeFile=@resume.pdf" \
  -F "jobDescription=Software Engineer position..."

# Download resume as PDF
curl -O http://localhost:3001/api/download/session_123/resume/pdf

# Download cover letter as Markdown
curl -O http://localhost:3001/api/download/session_123/cover-letter/markdown
```

---

## Performance Considerations

### Processing Times

- **File Parsing**: 1-3 seconds
- **Keyword Extraction**: 1-2 seconds
- **AI Tailoring**: 8-12 seconds
- **PDF Generation**: 2-4 seconds
- **Total**: < 15 seconds guaranteed

### Optimization Tips

- Use smaller file sizes when possible
- Provide clear, well-structured job descriptions
- Avoid uploading corrupted or password-protected files
- Use appropriate file formats (PDF preferred for best results)

### Session Management

- Sessions expire after 30 minutes
- Download links are single-use for security
- Session cleanup runs every 30 minutes
- Store session IDs securely on client side

---

## Security Features

### File Upload Security

- File type validation (MIME type + extension)
- File size limits (5MB maximum)
- Filename sanitization
- Virus scanning (in production)
- Memory-based storage (no disk writes)

### Rate Limiting

- 100 requests per 15 minutes per IP
- Prevents abuse and ensures fair usage
- Configurable limits per environment

### Data Privacy

- No persistent storage of user data
- Session-based temporary storage only
- Automatic cleanup of expired sessions
- No logging of sensitive content

### Error Handling

- Detailed error messages for debugging
- No sensitive information in error responses
- Graceful degradation for service failures
- Comprehensive input validation

This API documentation provides complete information for integrating with the Smart Resume Tailor service.
