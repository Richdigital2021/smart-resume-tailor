import { describe, test, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import ErrorDisplay from '../components/ErrorDisplay';

describe('ErrorDisplay', () => {
  const mockError = {
    message: 'Test error message',
    suggestion: 'Test suggestion',
    type: 'VALIDATION',
    retryable: true,
    icon: '⚠️',
    severity: 'error'
  };

  test('should render error message and suggestion', () => {
    render(<ErrorDisplay error={mockError} />);
    
    expect(screen.getByText('Test error message')).toBeInTheDocument();
    expect(screen.getByText('Test suggestion')).toBeInTheDocument();
    expect(screen.getByText('⚠️')).toBeInTheDocument();
  });

  test('should render retry button for retryable errors', () => {
    const onRetry = vi.fn();
    render(<ErrorDisplay error={mockError} onRetry={onRetry} />);
    
    const retryButton = screen.getByRole('button', { name: /retry/i });
    expect(retryButton).toBeInTheDocument();
    
    fireEvent.click(retryButton);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  test('should not render retry button for non-retryable errors', () => {
    const nonRetryableError = { ...mockError, retryable: false };
    render(<ErrorDisplay error={nonRetryableError} />);
    
    expect(screen.queryByRole('button', { name: /retry/i })).not.toBeInTheDocument();
  });

  test('should render dismiss button when onDismiss provided', () => {
    const onDismiss = vi.fn();
    render(<ErrorDisplay error={mockError} onDismiss={onDismiss} />);
    
    const dismissButton = screen.getByRole('button', { name: /dismiss/i });
    expect(dismissButton).toBeInTheDocument();
    
    fireEvent.click(dismissButton);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  test('should not render when error is null', () => {
    const { container } = render(<ErrorDisplay error={null} />);
    expect(container.firstChild).toBeNull();
  });

  test('should apply correct CSS classes based on severity', () => {
    const { rerender } = render(<ErrorDisplay error={mockError} />);
    expect(screen.getByRole('alert')).toHaveClass('error-display', 'error');
    
    const warningError = { ...mockError, severity: 'warning' };
    rerender(<ErrorDisplay error={warningError} />);
    expect(screen.getByRole('alert')).toHaveClass('error-display', 'warning');
    
    const infoError = { ...mockError, severity: 'info' };
    rerender(<ErrorDisplay error={infoError} />);
    expect(screen.getByRole('alert')).toHaveClass('error-display', 'info');
  });

  test('should apply custom className', () => {
    render(<ErrorDisplay error={mockError} className="custom-class" />);
    expect(screen.getByRole('alert')).toHaveClass('custom-class');
  });

  test('should show retry hint for retryable errors', () => {
    render(<ErrorDisplay error={mockError} />);
    expect(screen.getByText('This error can be retried automatically')).toBeInTheDocument();
  });

  test('should not show retry hint for non-retryable errors', () => {
    const nonRetryableError = { ...mockError, retryable: false };
    render(<ErrorDisplay error={nonRetryableError} />);
    expect(screen.queryByText('This error can be retried automatically')).not.toBeInTheDocument();
  });

  test('should handle missing suggestion gracefully', () => {
    const errorWithoutSuggestion = { ...mockError, suggestion: undefined };
    render(<ErrorDisplay error={errorWithoutSuggestion} />);
    
    expect(screen.getByText('Test error message')).toBeInTheDocument();
    expect(screen.queryByText('Test suggestion')).not.toBeInTheDocument();
  });

  test('should respect showRetry prop', () => {
    const onRetry = vi.fn();
    render(<ErrorDisplay error={mockError} onRetry={onRetry} showRetry={false} />);
    
    expect(screen.queryByRole('button', { name: /retry/i })).not.toBeInTheDocument();
  });

  test('should respect showDismiss prop', () => {
    const onDismiss = vi.fn();
    render(<ErrorDisplay error={mockError} onDismiss={onDismiss} showDismiss={false} />);
    
    expect(screen.queryByRole('button', { name: /dismiss/i })).not.toBeInTheDocument();
  });

  test('should have proper accessibility attributes', () => {
    render(<ErrorDisplay error={mockError} />);
    
    const errorElement = screen.getByRole('alert');
    expect(errorElement).toBeInTheDocument();
    
    const retryButton = screen.getByRole('button', { name: /retry/i });
    expect(retryButton).toHaveAttribute('aria-label', 'Retry the failed operation');
    
    const dismissButton = screen.getByRole('button', { name: /dismiss/i });
    expect(dismissButton).toHaveAttribute('aria-label', 'Dismiss this error');
  });
});