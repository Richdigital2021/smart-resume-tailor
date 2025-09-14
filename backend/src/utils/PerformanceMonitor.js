class PerformanceMonitor {
  constructor() {
    this.metrics = new Map();
    this.activeOperations = new Map();
  }

  /**
   * Start timing an operation
   * @param {string} operationName - Name of the operation to track
   * @param {string} operationId - Unique ID for this operation instance
   * @returns {string} - Operation ID for stopping the timer
   */
  startOperation(operationName, operationId = null) {
    const id = operationId || `${operationName}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    this.activeOperations.set(id, {
      name: operationName,
      startTime: process.hrtime.bigint(),
      startMemory: process.memoryUsage()
    });
    
    return id;
  }

  /**
   * Stop timing an operation and record metrics
   * @param {string} operationId - ID returned from startOperation
   * @returns {Object} - Performance metrics for this operation
   */
  stopOperation(operationId) {
    const operation = this.activeOperations.get(operationId);
    if (!operation) {
      console.warn(`Performance monitor: Operation ${operationId} not found`);
      return null;
    }

    const endTime = process.hrtime.bigint();
    const endMemory = process.memoryUsage();
    
    const duration = Number(endTime - operation.startTime) / 1000000; // Convert to milliseconds
    const memoryDelta = endMemory.heapUsed - operation.startMemory.heapUsed;
    
    const metrics = {
      operationName: operation.name,
      duration,
      memoryDelta,
      timestamp: new Date().toISOString()
    };
    
    // Store metrics
    if (!this.metrics.has(operation.name)) {
      this.metrics.set(operation.name, []);
    }
    this.metrics.get(operation.name).push(metrics);
    
    // Clean up
    this.activeOperations.delete(operationId);
    
    return metrics;
  }

  /**
   * Get performance statistics for an operation
   * @param {string} operationName - Name of the operation
   * @returns {Object} - Statistics including avg, min, max, count
   */
  getOperationStats(operationName) {
    const operationMetrics = this.metrics.get(operationName);
    if (!operationMetrics || operationMetrics.length === 0) {
      return null;
    }

    const durations = operationMetrics.map(m => m.duration);
    const memoryDeltas = operationMetrics.map(m => m.memoryDelta);
    
    return {
      operationName,
      count: operationMetrics.length,
      duration: {
        avg: durations.reduce((a, b) => a + b, 0) / durations.length,
        min: Math.min(...durations),
        max: Math.max(...durations),
        total: durations.reduce((a, b) => a + b, 0)
      },
      memory: {
        avgDelta: memoryDeltas.reduce((a, b) => a + b, 0) / memoryDeltas.length,
        minDelta: Math.min(...memoryDeltas),
        maxDelta: Math.max(...memoryDeltas),
        totalDelta: memoryDeltas.reduce((a, b) => a + b, 0)
      },
      lastExecuted: operationMetrics[operationMetrics.length - 1].timestamp
    };
  }

  /**
   * Get all performance statistics
   * @returns {Object} - All operation statistics
   */
  getAllStats() {
    const stats = {};
    for (const operationName of this.metrics.keys()) {
      stats[operationName] = this.getOperationStats(operationName);
    }
    return stats;
  }

  /**
   * Clear metrics for an operation or all operations
   * @param {string} operationName - Optional operation name to clear
   */
  clearMetrics(operationName = null) {
    if (operationName) {
      this.metrics.delete(operationName);
    } else {
      this.metrics.clear();
    }
  }

  /**
   * Get current system performance info
   * @returns {Object} - Current memory usage and active operations
   */
  getCurrentPerformanceInfo() {
    return {
      memory: process.memoryUsage(),
      activeOperations: this.activeOperations.size,
      totalMetrics: Array.from(this.metrics.values()).reduce((total, ops) => total + ops.length, 0),
      uptime: process.uptime()
    };
  }

  /**
   * Monitor a function execution
   * @param {string} operationName - Name of the operation
   * @param {Function} fn - Function to monitor
   * @param {...any} args - Arguments to pass to the function
   * @returns {Promise} - Result of the function with performance metrics
   */
  async monitorFunction(operationName, fn, ...args) {
    const operationId = this.startOperation(operationName);
    
    try {
      const result = await fn(...args);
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
   * Create a middleware for Express to monitor request performance
   * @returns {Function} - Express middleware function
   */
  createExpressMiddleware() {
    const self = this;
    return (req, res, next) => {
      const operationId = self.startOperation(`${req.method} ${req.path}`);
      
      // Store operation ID in request for potential use
      req.performanceOperationId = operationId;
      
      // Override res.end to capture when response is sent
      const originalEnd = res.end;
      res.end = function(...args) {
        const metrics = self.stopOperation(operationId);
        
        // Add performance header if in development
        if (process.env.NODE_ENV === 'development' && metrics) {
          try {
            res.setHeader('X-Performance-Duration', `${metrics.duration.toFixed(2)}ms`);
            res.setHeader('X-Performance-Memory', `${(metrics.memoryDelta / 1024 / 1024).toFixed(2)}MB`);
          } catch (error) {
            // Ignore header setting errors if response already sent
          }
        }
        
        originalEnd.apply(res, args);
      };
      
      next();
    };
  }

  /**
   * Log performance summary
   * @param {string} operationName - Optional operation name to log
   */
  logPerformanceSummary(operationName = null) {
    if (operationName) {
      const stats = this.getOperationStats(operationName);
      if (stats) {
        console.log(`\n=== Performance Summary: ${operationName} ===`);
        console.log(`Executions: ${stats.count}`);
        console.log(`Duration - Avg: ${stats.duration.avg.toFixed(2)}ms, Min: ${stats.duration.min.toFixed(2)}ms, Max: ${stats.duration.max.toFixed(2)}ms`);
        console.log(`Memory - Avg Delta: ${(stats.memory.avgDelta / 1024 / 1024).toFixed(2)}MB`);
        console.log(`Last Executed: ${stats.lastExecuted}`);
      }
    } else {
      const allStats = this.getAllStats();
      console.log('\n=== Performance Summary: All Operations ===');
      for (const [name, stats] of Object.entries(allStats)) {
        console.log(`\n${name}:`);
        console.log(`  Executions: ${stats.count}`);
        console.log(`  Avg Duration: ${stats.duration.avg.toFixed(2)}ms`);
        console.log(`  Avg Memory Delta: ${(stats.memory.avgDelta / 1024 / 1024).toFixed(2)}MB`);
      }
    }
  }

  /**
   * Check if any operations are taking too long
   * @param {number} thresholdMs - Threshold in milliseconds
   * @returns {Array} - Array of slow operations
   */
  getSlowOperations(thresholdMs = 15000) {
    const slowOps = [];
    const now = process.hrtime.bigint();
    
    for (const [id, operation] of this.activeOperations.entries()) {
      const duration = Number(now - operation.startTime) / 1000000;
      if (duration > thresholdMs) {
        slowOps.push({
          id,
          name: operation.name,
          duration,
          startTime: operation.startTime
        });
      }
    }
    
    return slowOps;
  }
}

// Create singleton instance
const performanceMonitor = new PerformanceMonitor();

module.exports = performanceMonitor;