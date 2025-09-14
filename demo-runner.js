#!/usr/bin/env node

/**
 * Smart Resume Tailor - Demo Runner
 * 
 * This script demonstrates the API functionality by running through
 * the complete workflow programmatically. Useful for testing and
 * automated demos.
 */

const fs = require('fs');
const path = require('path');
const FormData = require('form-data');
const axios = require('axios');

const BASE_URL = 'http://localhost:3001';
const SAMPLE_FILES_DIR = path.join(__dirname, 'backend', 'test-files');

// ANSI color codes for console output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logStep(step, message) {
  log(`\n${step}. ${message}`, 'cyan');
}

function logSuccess(message) {
  log(`✅ ${message}`, 'green');
}

function logError(message) {
  log(`❌ ${message}`, 'red');
}

function logInfo(message) {
  log(`ℹ️  ${message}`, 'blue');
}

async function checkServerHealth() {
  try {
    const response = await axios.get(`${BASE_URL}/api/health`);
    if (response.data.status === 'OK') {
      logSuccess('Server is healthy and running');
      return true;
    }
  } catch (error) {
    logError(`Server health check failed: ${error.message}`);
    logInfo('Make sure the server is running with: npm run dev');
    return false;
  }
}

async function runDemo(resumeFile, jobDescriptionFile, demoName) {
  log(`\n${'='.repeat(60)}`, 'bright');
  log(`🚀 Running Demo: ${demoName}`, 'bright');
  log(`${'='.repeat(60)}`, 'bright');

  const startTime = Date.now();

  try {
    // Step 1: Prepare files
    logStep(1, 'Preparing demo files');
    
    const resumePath = path.join(SAMPLE_FILES_DIR, resumeFile);
    const jobDescPath = path.join(SAMPLE_FILES_DIR, jobDescriptionFile);
    
    if (!fs.existsSync(resumePath)) {
      throw new Error(`Resume file not found: ${resumePath}`);
    }
    
    if (!fs.existsSync(jobDescPath)) {
      throw new Error(`Job description file not found: ${jobDescPath}`);
    }
    
    const resumeBuffer = fs.readFileSync(resumePath);
    const jobDescription = fs.readFileSync(jobDescPath, 'utf8');
    
    logSuccess(`Resume loaded: ${resumeFile} (${resumeBuffer.length} bytes)`);
    logSuccess(`Job description loaded: ${jobDescriptionFile} (${jobDescription.length} characters)`);

    // Step 2: Upload and process
    logStep(2, 'Uploading resume and job description');
    
    const formData = new FormData();
    formData.append('resumeFile', resumeBuffer, resumeFile);
    formData.append('jobDescription', jobDescription);
    
    const uploadResponse = await axios.post(`${BASE_URL}/api/tailor`, formData, {
      headers: {
        ...formData.getHeaders(),
      },
      timeout: 20000, // 20 second timeout
    });
    
    if (!uploadResponse.data.success) {
      throw new Error(`API returned error: ${uploadResponse.data.error.message}`);
    }
    
    const result = uploadResponse.data.data;
    logSuccess(`Processing completed in ${result.processingTime} seconds`);

    // Step 3: Display results
    logStep(3, 'Analyzing results');
    
    logInfo(`Original ATS Score: ${result.atsScoreBefore}%`);
    logInfo(`Tailored ATS Score: ${result.atsScoreAfter}%`);
    logInfo(`Improvement: +${result.improvement} points (${result.improvementPercentage.toFixed(1)}%)`);
    logInfo(`Keywords matched (original): ${result.keywordsMatched.length}`);
    logInfo(`Keywords matched (tailored): ${result.tailoredKeywordsMatched.length}`);
    logInfo(`Keywords added: ${result.stats.keywordsAdded}`);
    
    // Show some sample keywords
    if (result.keywordsMatched.length > 0) {
      const sampleKeywords = result.keywordsMatched.slice(0, 5).join(', ');
      logInfo(`Sample matched keywords: ${sampleKeywords}${result.keywordsMatched.length > 5 ? '...' : ''}`);
    }

    // Step 4: Test downloads
    logStep(4, 'Testing download functionality');
    
    const sessionId = result.sessionId;
    
    // Test PDF download
    try {
      const pdfResponse = await axios.get(`${BASE_URL}/api/download/${sessionId}/resume/pdf`, {
        responseType: 'arraybuffer',
        timeout: 10000
      });
      
      if (pdfResponse.status === 200) {
        logSuccess(`PDF download successful (${pdfResponse.data.length} bytes)`);
      }
    } catch (pdfError) {
      logError(`PDF download failed: ${pdfError.message}`);
    }
    
    // Test Markdown download
    try {
      const mdResponse = await axios.get(`${BASE_URL}/api/download/${sessionId}/resume/markdown`, {
        timeout: 5000
      });
      
      if (mdResponse.status === 200) {
        logSuccess(`Markdown download successful (${mdResponse.data.length} characters)`);
      }
    } catch (mdError) {
      logError(`Markdown download failed: ${mdError.message}`);
    }

    // Step 5: Summary
    const totalTime = (Date.now() - startTime) / 1000;
    logStep(5, 'Demo Summary');
    
    logSuccess(`Demo completed successfully in ${totalTime.toFixed(1)} seconds`);
    logInfo(`File processed: ${result.fileInfo.originalName}`);
    logInfo(`Text extracted: ${result.fileInfo.textLength} characters`);
    logInfo(`Processing time: ${result.processingTime} seconds`);
    logInfo(`Session ID: ${sessionId}`);
    
    return {
      success: true,
      processingTime: result.processingTime,
      totalTime: totalTime,
      improvement: result.improvement,
      sessionId: sessionId
    };

  } catch (error) {
    const totalTime = (Date.now() - startTime) / 1000;
    logError(`Demo failed after ${totalTime.toFixed(1)} seconds`);
    logError(`Error: ${error.message}`);
    
    if (error.response) {
      logError(`HTTP Status: ${error.response.status}`);
      if (error.response.data && error.response.data.error) {
        logError(`API Error: ${error.response.data.error.message}`);
      }
    }
    
    return {
      success: false,
      error: error.message,
      totalTime: totalTime
    };
  }
}

async function main() {
  log('🎯 Smart Resume Tailor - Demo Runner', 'bright');
  log('=====================================', 'bright');
  
  // Check if server is running
  logStep(0, 'Checking server health');
  const serverHealthy = await checkServerHealth();
  
  if (!serverHealthy) {
    process.exit(1);
  }

  // Run demos
  const demos = [
    {
      name: 'Software Engineer Demo',
      resume: 'sample-resume.txt',
      jobDesc: 'sample-job-description.txt'
    },
    {
      name: 'Marketing Manager Demo',
      resume: 'sample-resume-marketing.txt',
      jobDesc: 'sample-job-description-marketing.txt'
    }
  ];

  const results = [];
  
  for (const demo of demos) {
    const result = await runDemo(demo.resume, demo.jobDesc, demo.name);
    results.push({ ...result, name: demo.name });
    
    // Wait a bit between demos to avoid rate limiting
    if (demos.indexOf(demo) < demos.length - 1) {
      log('\n⏳ Waiting 2 seconds before next demo...', 'yellow');
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  }

  // Final summary
  log(`\n${'='.repeat(60)}`, 'bright');
  log('📊 Final Summary', 'bright');
  log(`${'='.repeat(60)}`, 'bright');
  
  const successful = results.filter(r => r.success);
  const failed = results.filter(r => !r.success);
  
  logInfo(`Total demos run: ${results.length}`);
  logSuccess(`Successful: ${successful.length}`);
  if (failed.length > 0) {
    logError(`Failed: ${failed.length}`);
  }
  
  if (successful.length > 0) {
    const avgProcessingTime = successful.reduce((sum, r) => sum + r.processingTime, 0) / successful.length;
    const avgImprovement = successful.reduce((sum, r) => sum + r.improvement, 0) / successful.length;
    
    logInfo(`Average processing time: ${avgProcessingTime.toFixed(1)} seconds`);
    logInfo(`Average ATS improvement: +${avgImprovement.toFixed(1)} points`);
  }
  
  log('\n🎉 Demo runner completed!', 'green');
  
  if (failed.length > 0) {
    process.exit(1);
  }
}

// Handle command line arguments
if (process.argv.includes('--help') || process.argv.includes('-h')) {
  console.log(`
Smart Resume Tailor - Demo Runner

Usage: node demo-runner.js [options]

Options:
  --help, -h     Show this help message
  
This script runs automated demos of the Smart Resume Tailor API.
Make sure the server is running (npm run dev) before running this script.

The script will:
1. Check server health
2. Run demos with sample files
3. Test file uploads and processing
4. Verify download functionality
5. Display performance metrics

Sample files used:
- backend/test-files/sample-resume.txt
- backend/test-files/sample-job-description.txt
- backend/test-files/sample-resume-marketing.txt
- backend/test-files/sample-job-description-marketing.txt
`);
  process.exit(0);
}

// Run the demo
if (require.main === module) {
  main().catch(error => {
    logError(`Unexpected error: ${error.message}`);
    process.exit(1);
  });
}

module.exports = { runDemo, checkServerHealth };