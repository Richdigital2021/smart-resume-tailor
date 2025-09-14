#!/usr/bin/env node

/**
 * Test Demo Setup
 * 
 * This script verifies that all demo materials and documentation
 * are properly set up and accessible.
 */

const fs = require('fs');
const path = require('path');

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  bright: '\x1b[1m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function checkFile(filePath, description) {
  if (fs.existsSync(filePath)) {
    const stats = fs.statSync(filePath);
    log(`✅ ${description}: ${filePath} (${stats.size} bytes)`, 'green');
    return true;
  } else {
    log(`❌ Missing: ${description} at ${filePath}`, 'red');
    return false;
  }
}

function checkDirectory(dirPath, description) {
  if (fs.existsSync(dirPath) && fs.statSync(dirPath).isDirectory()) {
    const files = fs.readdirSync(dirPath);
    log(`✅ ${description}: ${dirPath} (${files.length} files)`, 'green');
    return true;
  } else {
    log(`❌ Missing directory: ${description} at ${dirPath}`, 'red');
    return false;
  }
}

function main() {
  log('🔍 Smart Resume Tailor - Demo Setup Verification', 'bright');
  log('================================================', 'bright');
  
  let allGood = true;
  
  // Check main documentation files
  log('\n📚 Documentation Files:', 'blue');
  allGood &= checkFile('README.md', 'Main README');
  allGood &= checkFile('demo-script.md', 'Demo Script');
  allGood &= checkFile('API-DOCUMENTATION.md', 'API Documentation');
  allGood &= checkFile('demo-file-parsing.md', 'File Parsing Demo');
  
  // Check demo runner and test files
  log('\n🚀 Demo Tools:', 'blue');
  allGood &= checkFile('demo-runner.js', 'Demo Runner Script');
  allGood &= checkFile('test-demo-setup.js', 'Demo Setup Test');
  
  // Check package.json files
  log('\n📦 Package Configuration:', 'blue');
  allGood &= checkFile('package.json', 'Root package.json');
  allGood &= checkFile('backend/package.json', 'Backend package.json');
  allGood &= checkFile('frontend/package.json', 'Frontend package.json');
  
  // Check sample files directory
  log('\n📁 Sample Files:', 'blue');
  allGood &= checkDirectory('backend/test-files', 'Test Files Directory');
  allGood &= checkFile('backend/test-files/sample-resume.txt', 'Software Engineer Resume');
  allGood &= checkFile('backend/test-files/sample-job-description.txt', 'Software Engineer Job Description');
  allGood &= checkFile('backend/test-files/sample-resume-marketing.txt', 'Marketing Manager Resume');
  allGood &= checkFile('backend/test-files/sample-job-description-marketing.txt', 'Marketing Manager Job Description');
  
  // Check main application files
  log('\n🏗️ Application Structure:', 'blue');
  allGood &= checkFile('backend/server.js', 'Backend Server');
  allGood &= checkFile('frontend/index.html', 'Frontend HTML');
  allGood &= checkFile('frontend/vite.config.js', 'Vite Configuration');
  
  // Check for key directories
  allGood &= checkDirectory('backend/src', 'Backend Source Directory');
  allGood &= checkDirectory('frontend/src', 'Frontend Source Directory');
  
  // Verify package.json scripts
  log('\n⚙️ Package Scripts:', 'blue');
  try {
    const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
    const requiredScripts = ['dev', 'demo', 'install:all', 'test'];
    
    for (const script of requiredScripts) {
      if (packageJson.scripts && packageJson.scripts[script]) {
        log(`✅ Script available: npm run ${script}`, 'green');
      } else {
        log(`❌ Missing script: npm run ${script}`, 'red');
        allGood = false;
      }
    }
  } catch (error) {
    log(`❌ Error reading package.json: ${error.message}`, 'red');
    allGood = false;
  }
  
  // Check file contents for key information
  log('\n📄 Content Verification:', 'blue');
  
  try {
    const readme = fs.readFileSync('README.md', 'utf8');
    if (readme.includes('demo-script.md') && readme.includes('API-DOCUMENTATION.md')) {
      log('✅ README references demo materials', 'green');
    } else {
      log('❌ README missing demo material references', 'red');
      allGood = false;
    }
  } catch (error) {
    log(`❌ Error reading README.md: ${error.message}`, 'red');
    allGood = false;
  }
  
  try {
    const demoScript = fs.readFileSync('demo-script.md', 'utf8');
    if (demoScript.includes('30-60 Second Demo Workflow') && demoScript.includes('sample-resume.txt')) {
      log('✅ Demo script contains workflow and sample files', 'green');
    } else {
      log('❌ Demo script missing key content', 'red');
      allGood = false;
    }
  } catch (error) {
    log(`❌ Error reading demo-script.md: ${error.message}`, 'red');
    allGood = false;
  }
  
  // Final summary
  log('\n' + '='.repeat(50), 'bright');
  if (allGood) {
    log('🎉 All demo materials are properly set up!', 'green');
    log('\nNext steps:', 'blue');
    log('1. Run: npm run install:all', 'yellow');
    log('2. Run: npm run dev', 'yellow');
    log('3. Run: npm run demo (in another terminal)', 'yellow');
    log('4. Open: http://localhost:5173 for manual testing', 'yellow');
    log('5. Review: demo-script.md for presentation guidance', 'yellow');
  } else {
    log('❌ Some demo materials are missing or incomplete', 'red');
    log('Please check the errors above and ensure all files are created properly.', 'yellow');
  }
  log('='.repeat(50), 'bright');
  
  process.exit(allGood ? 0 : 1);
}

if (require.main === module) {
  main();
}