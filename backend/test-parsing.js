const FileParserService = require('./src/services/FileParserService');
const fs = require('fs');
const path = require('path');

async function testFileParsing() {
  const fileParserService = new FileParserService();
  
  console.log('Testing File Parsing Service...\n');
  
  // Test TXT file parsing
  try {
    const txtPath = path.join(__dirname, 'test-files', 'sample-resume.txt');
    const txtBuffer = fs.readFileSync(txtPath);
    
    console.log('Testing TXT file parsing...');
    const txtResult = await fileParserService.parseFile(txtBuffer, 'text/plain', 'sample-resume.txt');
    
    if (txtResult.error) {
      console.error('TXT parsing error:', txtResult.error);
    } else {
      console.log('✅ TXT parsing successful');
      console.log(`   Text length: ${txtResult.text.length} characters`);
      console.log(`   First 100 characters: ${txtResult.text.substring(0, 100)}...`);
    }
  } catch (error) {
    console.error('❌ TXT test failed:', error.message);
  }
  
  console.log('\n' + '='.repeat(50) + '\n');
  
  // Test file validation
  console.log('Testing file validation...');
  
  const validFile = {
    mimetype: 'application/pdf',
    size: 1024 * 1024, // 1MB
    originalname: 'resume.pdf'
  };
  
  const validationResult = fileParserService.validateFile(validFile);
  console.log('Valid PDF file:', validationResult.valid ? '✅ Passed' : '❌ Failed');
  
  const invalidFile = {
    mimetype: 'image/jpeg',
    size: 1024 * 1024,
    originalname: 'image.jpg'
  };
  
  const invalidValidationResult = fileParserService.validateFile(invalidFile);
  console.log('Invalid JPEG file:', !invalidValidationResult.valid ? '✅ Correctly rejected' : '❌ Should have been rejected');
  
  const oversizedFile = {
    mimetype: 'application/pdf',
    size: 6 * 1024 * 1024, // 6MB
    originalname: 'large.pdf'
  };
  
  const oversizedValidationResult = fileParserService.validateFile(oversizedFile);
  console.log('Oversized file:', !oversizedValidationResult.valid ? '✅ Correctly rejected' : '❌ Should have been rejected');
  
  console.log('\n' + '='.repeat(50) + '\n');
  
  // Test text cleaning
  console.log('Testing text cleaning...');
  const dirtyText = 'John    Doe\n\n\n\nSoftware     Engineer\x00\x01Test';
  const cleanText = fileParserService.cleanExtractedText(dirtyText);
  console.log('Original:', JSON.stringify(dirtyText));
  console.log('Cleaned: ', JSON.stringify(cleanText));
  console.log('Text cleaning:', cleanText === 'John Doe\n\nSoftware Engineer Test' ? '✅ Passed' : '❌ Failed');
  
  console.log('\n' + '='.repeat(50) + '\n');
  
  // Test file type info
  console.log('Testing file type info...');
  const pdfInfo = fileParserService.getFileTypeInfo('application/pdf');
  console.log('PDF info:', pdfInfo.type === 'PDF' && pdfInfo.extension === 'pdf' ? '✅ Passed' : '❌ Failed');
  
  const docxInfo = fileParserService.getFileTypeInfo('application/vnd.openxmlformats-officedocument.wordprocessingml.document');
  console.log('DOCX info:', docxInfo.type === 'DOCX' && docxInfo.extension === 'docx' ? '✅ Passed' : '❌ Failed');
  
  const txtInfo = fileParserService.getFileTypeInfo('text/plain');
  console.log('TXT info:', txtInfo.type === 'TXT' && txtInfo.extension === 'txt' ? '✅ Passed' : '❌ Failed');
  
  console.log('\n✅ File parsing service tests completed!');
}

// Run the tests
testFileParsing().catch(console.error);