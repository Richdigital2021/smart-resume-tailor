import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.js',
  },
  // PERFORMANCE OPTIMIZATION: Enhanced build optimizations
  build: {
    // Enable code splitting with advanced chunk strategy
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          // PERFORMANCE OPTIMIZATION: Enhanced chunk splitting strategy
          if (id.includes('node_modules')) {
            // React ecosystem - separate for better caching
            if (id.includes('react') || id.includes('react-dom')) {
              return 'react-vendor';
            }
            // HTTP libraries - separate chunk for network utilities
            if (id.includes('axios')) {
              return 'http-vendor';
            }
            // Testing libraries (should not be in production build, but just in case)
            if (id.includes('@testing-library') || id.includes('vitest') || id.includes('jsdom')) {
              return 'test-vendor';
            }
            // Other node_modules go to vendor chunk
            return 'vendor';
          }
          
          // PERFORMANCE OPTIMIZATION: Separate chunks for different component types
          if (id.includes('/components/')) {
            // Core components (UploadForm, ResultsView) - most frequently used
            if (id.includes('UploadForm') || id.includes('ResultsView')) {
              return 'core-components';
            }
            // Utility components (KeywordHighlighter, ErrorDisplay) - used conditionally
            if (id.includes('KeywordHighlighter') || id.includes('ErrorDisplay')) {
              return 'util-components';
            }
            // Other components
            return 'components';
          }
          
          // Utils and helpers - separate by functionality
          if (id.includes('/utils/')) {
            // Performance monitoring utilities - development focused
            if (id.includes('PerformanceMonitor')) {
              return 'performance-utils';
            }
            // Error handling utilities - critical path
            if (id.includes('ErrorHandler')) {
              return 'error-utils';
            }
            return 'utils';
          }
          
          // Test files should not be in production build
          if (id.includes('/test/') || id.includes('.test.') || id.includes('.spec.')) {
            return 'test-files';
          }
        },
        // PERFORMANCE OPTIMIZATION: Optimize chunk file names for better caching
        chunkFileNames: (chunkInfo) => {
          const facadeModuleId = chunkInfo.facadeModuleId ? 
            chunkInfo.facadeModuleId.split('/').pop().replace('.jsx', '').replace('.js', '') : 
            'chunk';
          return `js/${facadeModuleId}-[hash].js`;
        },
        entryFileNames: 'js/[name]-[hash].js',
        assetFileNames: (assetInfo) => {
          const info = assetInfo.name.split('.');
          const ext = info[info.length - 1];
          if (/\.(css)$/.test(assetInfo.name)) {
            return `css/[name]-[hash].${ext}`;
          }
          if (/\.(png|jpe?g|gif|svg|webp|ico)$/.test(assetInfo.name)) {
            return `images/[name]-[hash].${ext}`;
          }
          if (/\.(woff2?|eot|ttf|otf)$/.test(assetInfo.name)) {
            return `fonts/[name]-[hash].${ext}`;
          }
          return `assets/[name]-[hash].${ext}`;
        }
      }
    },
    // PERFORMANCE OPTIMIZATION: Optimize chunk size warnings and limits
    chunkSizeWarningLimit: 600, // Stricter limit to encourage smaller chunks
    // Enhanced minification for production
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: process.env.NODE_ENV === 'production', // Remove console.logs in production only
        drop_debugger: true,
        pure_funcs: process.env.NODE_ENV === 'production' ? 
          ['console.log', 'console.info', 'console.debug', 'console.warn'] : 
          [], // Remove console methods in production
        passes: 3, // More passes for better compression
        unsafe_arrows: true, // Convert functions to arrow functions
        unsafe_methods: true, // Optimize method calls
        unsafe_proto: true, // Optimize prototype access
        keep_fargs: false, // Remove unused function arguments
        drop_unused: true // Remove unused variables and functions
      },
      mangle: {
        safari10: true, // Better Safari compatibility
        properties: {
          regex: /^_/ // Mangle properties starting with underscore
        }
      },
      format: {
        comments: false // Remove all comments
      }
    },
    // PERFORMANCE OPTIMIZATION: Enable source maps for debugging but optimize for production
    sourcemap: process.env.NODE_ENV === 'development' ? true : 'hidden',
    // Enable CSS code splitting for better caching
    cssCodeSplit: true,
    // PERFORMANCE OPTIMIZATION: Optimize asset inlining threshold
    assetsInlineLimit: 2048, // 2kb threshold - smaller for better caching
    // PERFORMANCE OPTIMIZATION: Enable build target optimization for modern browsers
    target: ['es2020', 'chrome80', 'firefox78', 'safari14', 'edge80'],
    // Enable module preload polyfill for better loading performance
    modulePreload: {
      polyfill: true,
      resolveDependencies: (filename, deps) => {
        // Preload critical dependencies
        return deps.filter(dep => 
          dep.includes('react-vendor') || 
          dep.includes('core-components') ||
          dep.includes('error-utils')
        );
      }
    },
    // PERFORMANCE OPTIMIZATION: Enable experimental features for better performance
    reportCompressedSize: false, // Disable to speed up build
    write: true, // Enable writing to disk
    emptyOutDir: true // Clean output directory
  },
  // PERFORMANCE OPTIMIZATION: Enhanced dependency pre-bundling
  optimizeDeps: {
    include: ['react', 'react-dom', 'axios'],
    // Force pre-bundling of these dependencies for faster dev server startup
    force: false,
    // Exclude problematic dependencies from pre-bundling if needed
    exclude: [],
    // PERFORMANCE OPTIMIZATION: Enhanced dependency optimization
    esbuildOptions: {
      // Enable tree shaking for dependencies
      treeShaking: true,
      // Target modern browsers for better optimization
      target: 'es2020'
    }
  },
  // PERFORMANCE OPTIMIZATION: Enable experimental features for better performance
  esbuild: {
    // Drop console and debugger in production
    drop: process.env.NODE_ENV === 'production' ? ['console', 'debugger'] : [],
    // Enable tree shaking
    treeShaking: true
  },
  // Enable CSS preprocessing optimizations
  css: {
    // Enable CSS modules for better scoping
    modules: {
      localsConvention: 'camelCase'
    },
    // PostCSS optimizations
    postcss: {
      plugins: []
    }
  }
})