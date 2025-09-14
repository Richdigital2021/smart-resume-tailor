/**
 * Frontend Performance Monitor
 * Tracks client-side performance metrics for optimization
 */
class PerformanceMonitor {
  constructor() {
    this.metrics = new Map();
    this.observers = new Map();
    this.isSupported = typeof window !== 'undefined' && 'performance' in window;
  }

  /**
   * Start timing an operation
   * @param {string} operationName - Name of the operation to track
   * @returns {string} - Operation ID for stopping the timer
   */
  startOperation(operationName) {
    if (!this.isSupported) return null;
    
    const operationId = `${operationName}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const startTime = performance.now();
    
    this.metrics.set(operationId, {
      name: operationName,
      startTime,
      startMemory: this.getMemoryUsage()
    });
    
    return operationId;
  }

  /**
   * Stop timing an operation and record metrics
   * @param {string} operationId - ID returned from startOperation
   * @returns {Object} - Performance metrics for this operation
   */
  stopOperation(operationId) {
    if (!this.isSupported || !operationId) return null;
    
    const operation = this.metrics.get(operationId);
    if (!operation) {
      console.warn(`Performance monitor: Operation ${operationId} not found`);
      return null;
    }

    const endTime = performance.now();
    const duration = endTime - operation.startTime;
    const endMemory = this.getMemoryUsage();
    
    const metrics = {
      operationName: operation.name,
      duration,
      memoryDelta: endMemory - operation.startMemory,
      timestamp: new Date().toISOString()
    };
    
    // Clean up
    this.metrics.delete(operationId);
    
    // Log performance in development
    if (process.env.NODE_ENV === 'development') {
      console.log(`⚡ ${operation.name}: ${duration.toFixed(2)}ms`);
    }
    
    return metrics;
  }

  /**
   * Get current memory usage (if available)
   * @returns {number} - Memory usage in bytes
   */
  getMemoryUsage() {
    if (this.isSupported && 'memory' in performance) {
      return performance.memory.usedJSHeapSize;
    }
    return 0;
  }

  /**
   * Monitor component render performance
   * @param {string} componentName - Name of the component
   * @param {Function} renderFunction - Function to monitor
   * @returns {Promise} - Result with performance metrics
   */
  async monitorComponentRender(componentName, renderFunction) {
    const operationId = this.startOperation(`render-${componentName}`);
    
    try {
      const result = await renderFunction();
      const metrics = this.stopOperation(operationId);
      
      return {
        result,
        performance: metrics
      };
    } catch (error) {
      this.stopOperation(operationId);
      throw error;
    }
  }

  /**
   * Monitor API call performance
   * @param {string} endpoint - API endpoint name
   * @param {Function} apiCall - API call function
   * @returns {Promise} - Result with performance metrics
   */
  async monitorApiCall(endpoint, apiCall) {
    const operationId = this.startOperation(`api-${endpoint}`);
    
    try {
      const result = await apiCall();
      const metrics = this.stopOperation(operationId);
      
      // Log slow API calls
      if (metrics && metrics.duration > 5000) {
        console.warn(`🐌 Slow API call: ${endpoint} took ${metrics.duration.toFixed(2)}ms`);
      }
      
      return {
        result,
        performance: metrics
      };
    } catch (error) {
      this.stopOperation(operationId);
      throw error;
    }
  }

  /**
   * Get Web Vitals metrics
   * @returns {Object} - Web Vitals metrics
   */
  getWebVitals() {
    if (!this.isSupported) return null;
    
    const navigation = performance.getEntriesByType('navigation')[0];
    const paint = performance.getEntriesByType('paint');
    
    const metrics = {
      // Core Web Vitals
      fcp: paint.find(entry => entry.name === 'first-contentful-paint')?.startTime || 0,
      lcp: 0, // Would need observer for real LCP
      cls: 0, // Would need observer for real CLS
      fid: 0, // Would need observer for real FID
      
      // Navigation timing
      domContentLoaded: navigation?.domContentLoadedEventEnd - navigation?.domContentLoadedEventStart || 0,
      loadComplete: navigation?.loadEventEnd - navigation?.loadEventStart || 0,
      
      // Resource timing
      totalLoadTime: navigation?.loadEventEnd - navigation?.fetchStart || 0,
      
      // Memory (if available)
      memoryUsage: this.getMemoryUsage()
    };
    
    return metrics;
  }

  /**
   * Setup performance observers for real-time monitoring
   */
  setupObservers() {
    if (!this.isSupported || typeof PerformanceObserver === 'undefined') return;
    
    try {
      // Largest Contentful Paint observer
      const lcpObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const lastEntry = entries[entries.length - 1];
        if (process.env.NODE_ENV === 'development') {
          console.log(`📊 LCP: ${lastEntry.startTime.toFixed(2)}ms`);
        }
      });
      lcpObserver.observe({ entryTypes: ['largest-contentful-paint'] });
      this.observers.set('lcp', lcpObserver);

      // First Input Delay observer
      const fidObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        entries.forEach((entry) => {
          if (process.env.NODE_ENV === 'development') {
            console.log(`📊 FID: ${entry.processingStart - entry.startTime}ms`);
          }
        });
      });
      fidObserver.observe({ entryTypes: ['first-input'] });
      this.observers.set('fid', fidObserver);

      // Long Task observer
      const longTaskObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        entries.forEach((entry) => {
          if (entry.duration > 50) {
            console.warn(`🐌 Long task detected: ${entry.duration.toFixed(2)}ms`);
          }
        });
      });
      longTaskObserver.observe({ entryTypes: ['longtask'] });
      this.observers.set('longtask', longTaskObserver);

    } catch (error) {
      console.warn('Performance observers not fully supported:', error.message);
    }
  }

  /**
   * Cleanup observers
   */
  cleanup() {
    this.observers.forEach((observer) => {
      observer.disconnect();
    });
    this.observers.clear();
    this.metrics.clear();
  }

  /**
   * Get performance summary
   * @returns {Object} - Performance summary
   */
  getPerformanceSummary() {
    const webVitals = this.getWebVitals();
    const memoryInfo = this.getMemoryUsage();
    
    return {
      webVitals,
      memoryUsage: memoryInfo,
      activeOperations: this.metrics.size,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Log performance summary to console (development only)
   */
  logPerformanceSummary() {
    if (process.env.NODE_ENV !== 'development') return;
    
    const summary = this.getPerformanceSummary();
    console.group('📊 Performance Summary');
    console.log('Web Vitals:', summary.webVitals);
    console.log('Memory Usage:', `${(summary.memoryUsage / 1024 / 1024).toFixed(2)} MB`);
    console.log('Active Operations:', summary.activeOperations);
    console.groupEnd();
  }
}

// Create singleton instance
const performanceMonitor = new PerformanceMonitor();

// Setup observers when module loads
if (typeof window !== 'undefined') {
  performanceMonitor.setupObservers();
  
  // Cleanup on page unload
  window.addEventListener('beforeunload', () => {
    performanceMonitor.cleanup();
  });
}

export default performanceMonitor;