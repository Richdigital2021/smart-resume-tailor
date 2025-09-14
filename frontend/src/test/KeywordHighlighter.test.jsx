import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import KeywordHighlighter from '../components/KeywordHighlighter';

describe('KeywordHighlighter', () => {
  describe('Basic Functionality', () => {
    it('should render text without highlighting when no keywords provided', () => {
      const text = 'This is a sample text without any highlights';
      render(<KeywordHighlighter text={text} keywords={[]} />);

      expect(screen.getByText(text)).toBeInTheDocument();
      expect(document.querySelector('.keyword-highlight')).toBeNull();
    });

    it('should render text without highlighting when keywords is null', () => {
      const text = 'This is a sample text';
      render(<KeywordHighlighter text={text} keywords={null} />);

      expect(screen.getByText(text)).toBeInTheDocument();
      expect(document.querySelector('.keyword-highlight')).toBeNull();
    });

    it('should render text without highlighting when keywords is undefined', () => {
      const text = 'This is a sample text';
      render(<KeywordHighlighter text={text} keywords={undefined} />);

      expect(screen.getByText(text)).toBeInTheDocument();
      expect(document.querySelector('.keyword-highlight')).toBeNull();
    });

    it('should render empty div when text is empty', () => {
      render(<KeywordHighlighter text="" keywords={['keyword']} />);

      const container = document.querySelector('.highlighted-text');
      expect(container).toBeInTheDocument();
      expect(container.textContent).toBe('');
    });

    it('should render empty div when text is null', () => {
      render(<KeywordHighlighter text={null} keywords={['keyword']} />);

      const container = document.querySelector('.highlighted-text');
      expect(container).toBeInTheDocument();
      expect(container.textContent).toBe('');
    });
  });

  describe('Keyword Highlighting', () => {
    it('should highlight single keyword in text', () => {
      const text = 'I have experience with React development';
      const keywords = ['React'];
      
      render(<KeywordHighlighter text={text} keywords={keywords} />);

      const highlightedElement = document.querySelector('.keyword-highlight');
      expect(highlightedElement).toBeInTheDocument();
      expect(highlightedElement.textContent).toBe('React');
      expect(screen.getByText('I have experience with')).toBeInTheDocument();
      expect(screen.getByText('development')).toBeInTheDocument();
    });

    it('should highlight multiple keywords in text', () => {
      const text = 'I have experience with React and JavaScript development';
      const keywords = ['React', 'JavaScript'];
      
      render(<KeywordHighlighter text={text} keywords={keywords} />);

      const highlightedElements = document.querySelectorAll('.keyword-highlight');
      expect(highlightedElements).toHaveLength(2);
      expect(highlightedElements[0].textContent).toBe('React');
      expect(highlightedElements[1].textContent).toBe('JavaScript');
    });

    it('should highlight keywords case-insensitively', () => {
      const text = 'I know react, JAVASCRIPT, and Node.js';
      const keywords = ['React', 'JavaScript', 'node.js'];
      
      render(<KeywordHighlighter text={text} keywords={keywords} />);

      const highlightedElements = document.querySelectorAll('.keyword-highlight');
      expect(highlightedElements).toHaveLength(3);
      expect(highlightedElements[0].textContent).toBe('react');
      expect(highlightedElements[1].textContent).toBe('JAVASCRIPT');
      expect(highlightedElements[2].textContent).toBe('Node.js');
    });

    it('should highlight multiple occurrences of the same keyword', () => {
      const text = 'React is great. I love React development. React rocks!';
      const keywords = ['React'];
      
      render(<KeywordHighlighter text={text} keywords={keywords} />);

      const highlightedElements = document.querySelectorAll('.keyword-highlight');
      expect(highlightedElements).toHaveLength(3);
      highlightedElements.forEach(element => {
        expect(element.textContent).toBe('React');
      });
    });

    it('should handle adjacent keywords', () => {
      const text = 'ReactJavaScript development';
      const keywords = ['React', 'JavaScript'];
      
      render(<KeywordHighlighter text={text} keywords={keywords} />);

      // Should not highlight as they are part of a larger word
      const highlightedElements = document.querySelectorAll('.keyword-highlight');
      expect(highlightedElements).toHaveLength(0);
    });

    it('should handle keywords with word boundaries', () => {
      const text = 'I use React for React-based applications';
      const keywords = ['React'];
      
      render(<KeywordHighlighter text={text} keywords={keywords} />);

      const highlightedElements = document.querySelectorAll('.keyword-highlight');
      expect(highlightedElements).toHaveLength(2);
      expect(highlightedElements[0].textContent).toBe('React');
      expect(highlightedElements[1].textContent).toBe('React');
    });
  });

  describe('Special Characters and Edge Cases', () => {
    it('should handle keywords with special regex characters', () => {
      const text = 'I know C++ and .NET framework';
      const keywords = ['C++', '.NET'];
      
      render(<KeywordHighlighter text={text} keywords={keywords} />);

      const highlightedElements = document.querySelectorAll('.keyword-highlight');
      expect(highlightedElements).toHaveLength(2);
      expect(highlightedElements[0].textContent).toBe('C++');
      expect(highlightedElements[1].textContent).toBe('.NET');
    });

    it('should handle keywords with parentheses', () => {
      const text = 'Experience with Node.js (JavaScript runtime)';
      const keywords = ['Node.js', '(JavaScript runtime)'];
      
      render(<KeywordHighlighter text={text} keywords={keywords} />);

      const highlightedElements = document.querySelectorAll('.keyword-highlight');
      expect(highlightedElements).toHaveLength(2);
      expect(highlightedElements[0].textContent).toBe('Node.js');
      expect(highlightedElements[1].textContent).toBe('(JavaScript runtime)');
    });

    it('should handle keywords with square brackets', () => {
      const text = 'Array[String] and List[Int] types';
      const keywords = ['Array[String]', 'List[Int]'];
      
      render(<KeywordHighlighter text={text} keywords={keywords} />);

      const highlightedElements = document.querySelectorAll('.keyword-highlight');
      expect(highlightedElements).toHaveLength(2);
      expect(highlightedElements[0].textContent).toBe('Array[String]');
      expect(highlightedElements[1].textContent).toBe('List[Int]');
    });

    it('should handle keywords with curly braces', () => {
      const text = 'Template literals use ${variable} syntax';
      const keywords = ['${variable}'];
      
      render(<KeywordHighlighter text={text} keywords={keywords} />);

      const highlightedElements = document.querySelectorAll('.keyword-highlight');
      expect(highlightedElements).toHaveLength(1);
      expect(highlightedElements[0].textContent).toBe('${variable}');
    });

    it('should handle keywords with pipe characters', () => {
      const text = 'Union types like string | number';
      const keywords = ['string | number'];
      
      render(<KeywordHighlighter text={text} keywords={keywords} />);

      const highlightedElements = document.querySelectorAll('.keyword-highlight');
      expect(highlightedElements).toHaveLength(1);
      expect(highlightedElements[0].textContent).toBe('string | number');
    });

    it('should handle keywords with asterisks', () => {
      const text = 'Glob patterns like *.js files';
      const keywords = ['*.js'];
      
      render(<KeywordHighlighter text={text} keywords={keywords} />);

      const highlightedElements = document.querySelectorAll('.keyword-highlight');
      expect(highlightedElements).toHaveLength(1);
      expect(highlightedElements[0].textContent).toBe('*.js');
    });

    it('should handle keywords with question marks', () => {
      const text = 'Optional chaining obj?.prop';
      const keywords = ['obj?.prop'];
      
      render(<KeywordHighlighter text={text} keywords={keywords} />);

      const highlightedElements = document.querySelectorAll('.keyword-highlight');
      expect(highlightedElements).toHaveLength(1);
      expect(highlightedElements[0].textContent).toBe('obj?.prop');
    });

    it('should handle keywords with backslashes', () => {
      const text = 'File path C:\\Users\\Name';
      const keywords = ['C:\\Users\\Name'];
      
      render(<KeywordHighlighter text={text} keywords={keywords} />);

      const highlightedElements = document.querySelectorAll('.keyword-highlight');
      expect(highlightedElements).toHaveLength(1);
      expect(highlightedElements[0].textContent).toBe('C:\\Users\\Name');
    });
  });

  describe('Text Formatting and Structure', () => {
    it('should preserve text structure with line breaks', () => {
      const text = 'First line with React\\nSecond line with JavaScript';
      const keywords = ['React', 'JavaScript'];
      
      render(<KeywordHighlighter text={text} keywords={keywords} />);

      const container = document.querySelector('.highlighted-text');
      expect(container.textContent).toContain('First line');
      expect(container.textContent).toContain('Second line');
    });

    it('should handle empty strings in keywords array', () => {
      const text = 'Some text with React';
      const keywords = ['', 'React', ''];
      
      render(<KeywordHighlighter text={text} keywords={keywords} />);

      const highlightedElements = document.querySelectorAll('.keyword-highlight');
      expect(highlightedElements).toHaveLength(1);
      expect(highlightedElements[0].textContent).toBe('React');
    });

    it('should handle whitespace-only keywords', () => {
      const text = 'Some text with spaces';
      const keywords = [' ', '  ', 'text'];
      
      render(<KeywordHighlighter text={text} keywords={keywords} />);

      const highlightedElements = document.querySelectorAll('.keyword-highlight');
      // Should highlight 'text' and potentially spaces
      expect(highlightedElements.length).toBeGreaterThan(0);
    });

    it('should handle very long text efficiently', () => {
      const longText = 'React '.repeat(1000) + 'development';
      const keywords = ['React'];
      
      render(<KeywordHighlighter text={longText} keywords={keywords} />);

      const highlightedElements = document.querySelectorAll('.keyword-highlight');
      expect(highlightedElements).toHaveLength(1000);
    });

    it('should handle many keywords efficiently', () => {
      const text = 'I know React, JavaScript, Node.js, Python, Java, C++, Go, Rust';
      const keywords = ['React', 'JavaScript', 'Node.js', 'Python', 'Java', 'C++', 'Go', 'Rust'];
      
      render(<KeywordHighlighter text={text} keywords={keywords} />);

      const highlightedElements = document.querySelectorAll('.keyword-highlight');
      expect(highlightedElements).toHaveLength(8);
    });
  });

  describe('Component Structure', () => {
    it('should have correct CSS class on container', () => {
      const text = 'Sample text';
      const keywords = ['text'];
      
      render(<KeywordHighlighter text={text} keywords={keywords} />);

      const container = document.querySelector('.highlighted-text');
      expect(container).toBeInTheDocument();
      expect(container.tagName).toBe('DIV');
    });

    it('should wrap highlighted keywords in spans with correct class', () => {
      const text = 'I use React for development';
      const keywords = ['React'];
      
      render(<KeywordHighlighter text={text} keywords={keywords} />);

      const highlightedElement = document.querySelector('.keyword-highlight');
      expect(highlightedElement).toBeInTheDocument();
      expect(highlightedElement.tagName).toBe('SPAN');
      expect(highlightedElement.className).toBe('keyword-highlight');
    });

    it('should wrap non-highlighted text in regular spans', () => {
      const text = 'I use React for development';
      const keywords = ['React'];
      
      render(<KeywordHighlighter text={text} keywords={keywords} />);

      const allSpans = document.querySelectorAll('.highlighted-text span');
      expect(allSpans.length).toBeGreaterThan(1);
      
      // Check that non-highlighted spans don't have the highlight class
      const nonHighlightedSpans = Array.from(allSpans).filter(
        span => !span.classList.contains('keyword-highlight')
      );
      expect(nonHighlightedSpans.length).toBeGreaterThan(0);
    });

    it('should maintain proper key attributes for React rendering', () => {
      const text = 'React and JavaScript development';
      const keywords = ['React', 'JavaScript'];
      
      const { container } = render(<KeywordHighlighter text={text} keywords={keywords} />);
      
      // All spans should be rendered without React key warnings
      const spans = container.querySelectorAll('span');
      expect(spans.length).toBeGreaterThan(0);
    });
  });

  describe('Performance and Edge Cases', () => {
    it('should handle duplicate keywords', () => {
      const text = 'React development with React';
      const keywords = ['React', 'React', 'development'];
      
      render(<KeywordHighlighter text={text} keywords={keywords} />);

      const highlightedElements = document.querySelectorAll('.keyword-highlight');
      expect(highlightedElements).toHaveLength(3); // 2 React + 1 development
    });

    it('should handle overlapping keywords gracefully', () => {
      const text = 'JavaScript development';
      const keywords = ['JavaScript', 'Script'];
      
      render(<KeywordHighlighter text={text} keywords={keywords} />);

      // Should highlight the longer match first
      const highlightedElements = document.querySelectorAll('.keyword-highlight');
      expect(highlightedElements.length).toBeGreaterThan(0);
    });

    it('should handle keywords that are substrings of other keywords', () => {
      const text = 'React and ReactDOM libraries';
      const keywords = ['React', 'ReactDOM'];
      
      render(<KeywordHighlighter text={text} keywords={keywords} />);

      const highlightedElements = document.querySelectorAll('.keyword-highlight');
      expect(highlightedElements).toHaveLength(2);
      expect(highlightedElements[0].textContent).toBe('React');
      expect(highlightedElements[1].textContent).toBe('ReactDOM');
    });
  });
});