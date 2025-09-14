# File Parsing Demo

This demo shows how the FileParserService handles different file types and validates uploads.

## Running the Demo

1. **Install dependencies:**

   ```bash
   cd backend
   npm install
   ```

2. **Run the parsing test:**

   ```bash
   npm run test:parsing
   ```

3. **Run the unit tests:**
   ```bash
   npm test
   ```

## What the FileParserService Does

### ✅ File Validation

- Checks file type (PDF, DOCX, TXT only)
- Validates file size (max 5MB)
- Ensures file is not empty
- Provides clear error messages

### ✅ Text Extraction

- **PDF**: Uses `pdf-parse` to extract text from PDF files
- **DOCX**: Uses `mammoth` to extract text from Word documents
- **TXT**: Handles different text encodings (UTF-8, Latin1, ASCII)

### ✅ Text Cleaning

- Removes excessive whitespace
- Normalizes line breaks
- Strips control characters
- Preserves meaningful formatting

### ✅ Error Handling

- Graceful handling of corrupted files
- Password-protected PDF detection
- Invalid file format detection
- Detailed error messages for debugging

## Testing with Real Files

You can test the service with your own files by:

1. **Starting the development server:**

   ```bash
   npm run dev
   ```

2. **Using the frontend upload form** at http://localhost:5173

3. **Or testing directly with curl:**
   ```bash
   curl -X POST http://localhost:3001/api/tailor \
     -F "resumeFile=@path/to/your/resume.pdf" \
     -F "jobDescription=Your job description here"
   ```

## Sample Output

When you upload a resume, you'll see:

- Original extracted text from your file
- File information (name, size, type)
- Processing time
- Any parsing warnings or errors

The parsed text is then ready for keyword matching and LLM processing in the next steps.
