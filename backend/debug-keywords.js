const KeywordMatcherService = require('./src/services/KeywordMatcherService');

const keywordMatcher = new KeywordMatcherService();

const jobDescription = `
  Proficiency in C++, Node.js, Vue.js, and .NET framework.
  Experience with C# and F# is a plus.
`;

console.log('Job Description:', jobDescription);
console.log('Extracted Keywords:', keywordMatcher.extractKeywords(jobDescription));

// Test individual patterns
const patterns = [
  /\b[A-Z]{2,}\b/g, // Acronyms (SQL, API, etc.)
  /\b\w+\.\w+\b/g,  // Technologies with dots (Node.js, Vue.js)
  /\b[A-Za-z]+\+\+?\b/g,  // Languages with + (C++, C+)
  /\b\.NET\b/g,     // .NET framework
];

patterns.forEach((pattern, index) => {
  const matches = jobDescription.match(pattern) || [];
  console.log(`Pattern ${index}:`, pattern, 'Matches:', matches);
});