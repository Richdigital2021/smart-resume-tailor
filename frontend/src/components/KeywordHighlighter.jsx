import React from 'react';

const KeywordHighlighter = ({ text, keywords }) => {
  if (!text || !keywords || keywords.length === 0) {
    return <div className="highlighted-text">{text}</div>;
  }

  // Create a regex pattern that matches any of the keywords (case-insensitive)
  const keywordPattern = keywords
    .map(keyword => keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) // Escape special regex characters
    .join('|');
  
  const regex = new RegExp(`(${keywordPattern})`, 'gi');
  
  // Split the text by the keywords while preserving the keywords
  const parts = text.split(regex);
  
  return (
    <div className="highlighted-text">
      {parts.map((part, index) => {
        // Check if this part is a keyword (case-insensitive)
        const isKeyword = keywords.some(keyword => 
          keyword.toLowerCase() === part.toLowerCase()
        );
        
        return isKeyword ? (
          <span key={index} className="keyword-highlight">
            {part}
          </span>
        ) : (
          <span key={index}>{part}</span>
        );
      })}
    </div>
  );
};

export default KeywordHighlighter;