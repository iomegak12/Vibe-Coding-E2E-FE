# Phase 1: Express Server & TableR Integration

## Overview

This phase builds the core server infrastructure and integrates the TableR admin template. We'll create a production-ready Express server, implement the API client with retry logic, set up toast notifications, and establish the base page layout with navigation.

**Duration**: ~3-4 hours  
**Complexity**: Medium  
**Dependencies**: Phase 0 complete

---

## Objectives

✅ Create Express server with middleware  
✅ Download and integrate TableR template  
✅ Build API client with retry logic  
✅ Implement toast notification system  
✅ Create base page layout and navigation  
✅ Set up utility functions  
✅ Implement health check endpoint  
✅ Add request logging and compression  

---

## File Checklist

### Server-Side Files
- [ ] `src/server.js` - Express server entry point
- [ ] `src/config/environment.js` - Environment configuration
- [ ] `src/middleware/compression.js` - Gzip compression
- [ ] `src/middleware/security.js` - Security headers
- [ ] `src/middleware/logger.js` - Request logging

### Client-Side Core Files
- [ ] `public/assets/js/core/config.js` - Client configuration
- [ ] `public/assets/js/core/api-client.js` - API communication layer
- [ ] `public/assets/js/core/toast.js` - Toast notification system
- [ ] `public/assets/js/core/utils.js` - Utility functions

### TableR Integration
- [ ] `public/assets/css/tabler.min.css` - TableR core CSS
- [ ] `public/assets/css/tabler-icons.min.css` - TableR icons
- [ ] `public/assets/css/app.css` - Custom application CSS
- [ ] `public/assets/js/lib/tabler.min.js` - TableR JavaScript (if needed)

### HTML Pages
- [ ] `public/index.html` - Dashboard page (placeholder)

### Assets
- [ ] `public/assets/images/logo.png` - Application logo
- [ ] `public/assets/images/favicon.ico` - Favicon

---

## Step-by-Step Implementation

### Step 1: Environment Configuration

Create `src/config/environment.js`:

```javascript
'use strict';

const dotenv = require('dotenv');
const path = require('path');

// Load environment variables
dotenv.config();

/**
 * Application configuration from environment variables
 */
const config = {
    // Server configuration
    server: {
        nodeEnv: process.env.NODE_ENV || 'development',
        port: parseInt(process.env.PORT, 10) || 9000,
        host: process.env.HOST || '0.0.0.0',
    },

    // Backend API configuration
    api: {
        baseUrl: process.env.BACKEND_API_URL || 'http://localhost:8000',
        prefix: process.env.BACKEND_API_PREFIX || '/api/v1',
        timeout: parseInt(process.env.BACKEND_API_TIMEOUT, 10) || 30000,
        retryCount: parseInt(process.env.API_RETRY_COUNT, 10) || 3,
        retryDelay: parseInt(process.env.API_RETRY_DELAY, 10) || 1000,
        exponentialBackoff: process.env.API_RETRY_EXPONENTIAL_BACKOFF === 'true',
    },

    // Logging configuration
    logging: {
        level: process.env.LOG_LEVEL || 'info',
        format: process.env.LOG_FORMAT || 'combined',
    },

    // Features
    features: {
        compression: process.env.ENABLE_COMPRESSION !== 'false',
        helmet: process.env.ENABLE_HELMET !== 'false',
    },

    // Application metadata
    app: {
        name: process.env.APP_NAME || 'Inventory Management System',
        version: process.env.APP_VERSION || '0.1.0',
    },

    // Helper properties
    isDevelopment: process.env.NODE_ENV === 'development',
    isProduction: process.env.NODE_ENV === 'production',
};

/**
 * Validate required configuration
 */
function validateConfig() {
    const required = [
        'server.port',
        'api.baseUrl',
    ];

    const missing = [];

    required.forEach(key => {
        const parts = key.split('.');
        let value = config;
        for (const part of parts) {
            value = value[part];
            if (value === undefined) {
                missing.push(key);
                break;
            }
        }
    });

    if (missing.length > 0) {
        throw new Error(`Missing required configuration: ${missing.join(', ')}`);
    }
}

// Validate on load
validateConfig();

module.exports = config;
```

**Key Features**:
- Environment variable loading
- Type conversion (strings to numbers, booleans)
- Sensible defaults
- Configuration validation
- Helper flags (isDevelopment, isProduction)

---

### Step 2: Security Middleware

Create `src/middleware/security.js`:

```javascript
'use strict';

const helmet = require('helmet');

/**
 * Security middleware using Helmet.js
 * Sets various HTTP headers for security
 */
function securityMiddleware() {
    return helmet({
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"],
                styleSrc: ["'self'", "'unsafe-inline'"],
                scriptSrc: ["'self'", "'unsafe-inline'"],
                imgSrc: ["'self'", 'data:', 'https:'],
                fontSrc: ["'self'", 'data:'],
                connectSrc: ["'self'"],
            },
        },
        crossOriginEmbedderPolicy: false,
        crossOriginResourcePolicy: { policy: 'cross-origin' },
    });
}

module.exports = securityMiddleware;
```

**Security Headers Set**:
- Content Security Policy (CSP)
- X-Content-Type-Options: nosniff
- X-Frame-Options: DENY
- X-XSS-Protection
- Strict-Transport-Security (HSTS)

---

### Step 3: Compression Middleware

Create `src/middleware/compression.js`:

```javascript
'use strict';

const compression = require('compression');

/**
 * Compression middleware for gzip/deflate
 * Compresses response bodies for all requests
 */
function compressionMiddleware() {
    return compression({
        // Compression level (0-9, where 9 is maximum compression)
        level: 6,
        
        // Minimum size to compress (bytes)
        threshold: 1024,
        
        // Filter function to determine what to compress
        filter: (req, res) => {
            // Don't compress if x-no-compression header is present
            if (req.headers['x-no-compression']) {
                return false;
            }
            
            // Use compression's default filter
            return compression.filter(req, res);
        },
    });
}

module.exports = compressionMiddleware;
```

**Benefits**:
- Reduces bandwidth usage
- Faster page loads
- Configurable compression level
- Smart filtering

---

### Step 4: Logger Middleware

Create `src/middleware/logger.js`:

```javascript
'use strict';

const morgan = require('morgan');
const config = require('../config/environment');

/**
 * Request logging middleware using Morgan
 */
function loggerMiddleware() {
    // Custom token for response time in ms
    morgan.token('response-time-ms', (req, res) => {
        if (!req._startAt || !res._startAt) {
            return '-';
        }
        const ms = (res._startAt[0] - req._startAt[0]) * 1000 +
                   (res._startAt[1] - req._startAt[1]) / 1000000;
        return ms.toFixed(3);
    });

    // Different formats for dev vs production
    const format = config.isDevelopment ? 'dev' : config.logging.format;

    return morgan(format, {
        // Skip logging for health check endpoint
        skip: (req) => req.url === '/health',
    });
}

module.exports = loggerMiddleware;
```

**Log Formats**:
- **Development**: `dev` (colored output)
- **Production**: `combined` (Apache combined format)

---

### Step 5: Express Server

Create `src/server.js`:

```javascript
'use strict';

const express = require('express');
const path = require('path');
const config = require('./config/environment');
const securityMiddleware = require('./middleware/security');
const compressionMiddleware = require('./middleware/compression');
const loggerMiddleware = require('./middleware/logger');

// Create Express app
const app = express();

// ===========================================
// Middleware
// ===========================================

// Security headers
if (config.features.helmet) {
    app.use(securityMiddleware());
}

// Request logging
app.use(loggerMiddleware());

// Body parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Compression
if (config.features.compression) {
    app.use(compressionMiddleware());
}

// Static files
app.use(express.static(path.join(__dirname, '../public'), {
    maxAge: config.isProduction ? '1d' : 0,
    etag: true,
}));

// ===========================================
// Routes
// ===========================================

// Health check endpoint
app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        environment: config.server.nodeEnv,
        version: config.app.version,
    });
});

// API configuration endpoint (for client-side)
app.get('/api/config', (req, res) => {
    res.json({
        apiBaseUrl: config.api.baseUrl,
        apiPrefix: config.api.prefix,
        apiTimeout: config.api.timeout,
        retryCount: config.api.retryCount,
        retryDelay: config.api.retryDelay,
        exponentialBackoff: config.api.exponentialBackoff,
        appName: config.app.name,
        appVersion: config.app.version,
    });
});

// SPA fallback - serve index.html for all non-API routes
app.get('*', (req, res) => {
    // Don't fallback for API routes or static assets
    if (req.path.startsWith('/api/') || req.path.startsWith('/assets/')) {
        return res.status(404).json({ error: 'Not found' });
    }
    res.sendFile(path.join(__dirname, '../public/index.html'));
});

// ===========================================
// Error Handling
// ===========================================

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        error: 'Not found',
        path: req.path,
    });
});

// Global error handler
app.use((err, req, res, next) => {
    console.error('Error:', err);
    
    const status = err.status || 500;
    const message = config.isDevelopment ? err.message : 'Internal server error';
    
    res.status(status).json({
        error: message,
        ...(config.isDevelopment && { stack: err.stack }),
    });
});

// ===========================================
// Server Startup
// ===========================================

function startServer() {
    const { host, port } = config.server;
    
    app.listen(port, host, () => {
        console.log('===========================================');
        console.log(`🚀 ${config.app.name}`);
        console.log(`📦 Version: ${config.app.version}`);
        console.log(`🌍 Environment: ${config.server.nodeEnv}`);
        console.log(`🔗 Server: http://${host}:${port}`);
        console.log(`💚 Health: http://${host}:${port}/health`);
        console.log(`🔌 Backend API: ${config.api.baseUrl}${config.api.prefix}`);
        console.log('===========================================');
    });
}

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM received, shutting down gracefully...');
    process.exit(0);
});

process.on('SIGINT', () => {
    console.log('SIGINT received, shutting down gracefully...');
    process.exit(0);
});

// Start server
startServer();

module.exports = app;
```

**Key Features**:
- Security headers (Helmet)
- Request logging (Morgan)
- Compression (gzip)
- Static file serving
- Health check endpoint
- Client config endpoint
- SPA fallback routing
- Error handling
- Graceful shutdown

---

### Step 6: Client-Side Configuration

Create `public/assets/js/core/config.js`:

```javascript
/**
 * Client-side application configuration
 * Fetches configuration from server on load
 */

'use strict';

const AppConfig = {
    // Default values (will be overridden by server config)
    apiBaseUrl: 'http://localhost:8000',
    apiPrefix: '/api/v1',
    apiTimeout: 30000,
    retryCount: 3,
    retryDelay: 1000,
    exponentialBackoff: true,
    appName: 'Inventory Management System',
    appVersion: '0.1.0',
    
    // Loading state
    _loaded: false,
    _loadPromise: null,

    /**
     * Load configuration from server
     * @returns {Promise<void>}
     */
    async load() {
        if (this._loaded) {
            return;
        }

        if (this._loadPromise) {
            return this._loadPromise;
        }

        this._loadPromise = fetch('/api/config')
            .then(response => response.json())
            .then(config => {
                Object.assign(this, config);
                this._loaded = true;
                console.log('[Config] Configuration loaded:', config);
            })
            .catch(error => {
                console.error('[Config] Failed to load configuration:', error);
                console.warn('[Config] Using default configuration');
            });

        return this._loadPromise;
    },

    /**
     * Get full API URL
     * @param {string} path - API endpoint path
     * @returns {string} Full URL
     */
    getApiUrl(path = '') {
        const cleanPath = path.startsWith('/') ? path : `/${path}`;
        return `${this.apiBaseUrl}${this.apiPrefix}${cleanPath}`;
    },

    /**
     * Wait for config to load
     * @returns {Promise<void>}
     */
    async ready() {
        if (!this._loaded) {
            await this.load();
        }
    },
};

// Auto-load configuration when script loads
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => AppConfig.load());
} else {
    AppConfig.load();
}
```

**Features**:
- Server-side config loading
- Default fallback values
- Promise-based ready state
- URL builder helper
- Auto-load on page load

---

### Step 7: API Client with Retry Logic

Create `public/assets/js/core/api-client.js`:

```javascript
/**
 * API Client for communicating with backend
 * Includes retry logic, error handling, and request/response interceptors
 */

'use strict';

class ApiClient {
    constructor() {
        this.config = AppConfig;
        this.requestInterceptors = [];
        this.responseInterceptors = [];
    }

    /**
     * Make HTTP request with retry logic
     * @param {string} endpoint - API endpoint
     * @param {Object} options - Fetch options
     * @returns {Promise<any>} Response data
     */
    async request(endpoint, options = {}) {
        await this.config.ready();

        const url = this.config.getApiUrl(endpoint);
        const requestOptions = this._prepareRequest(options);

        let lastError;
        const maxRetries = this.config.retryCount;

        for (let attempt = 0; attempt <= maxRetries; attempt++) {
            try {
                // Apply request interceptors
                await this._runInterceptors(this.requestInterceptors, { url, options: requestOptions });

                // Make request with timeout
                const response = await this._fetchWithTimeout(url, requestOptions);

                // Apply response interceptors
                await this._runInterceptors(this.responseInterceptors, { response });

                // Handle response
                return await this._handleResponse(response);

            } catch (error) {
                lastError = error;

                // Don't retry on client errors (4xx)
                if (error.status && error.status >= 400 && error.status < 500) {
                    throw error;
                }

                // Don't retry if we've exhausted attempts
                if (attempt >= maxRetries) {
                    break;
                }

                // Calculate delay with exponential backoff
                const delay = this._calculateDelay(attempt);
                console.warn(`[API] Request failed (attempt ${attempt + 1}/${maxRetries + 1}). Retrying in ${delay}ms...`);
                
                await this._sleep(delay);
            }
        }

        // All retries failed
        throw lastError;
    }

    /**
     * GET request
     * @param {string} endpoint - API endpoint
     * @param {Object} params - Query parameters
     * @returns {Promise<any>}
     */
    async get(endpoint, params = {}) {
        const queryString = new URLSearchParams(params).toString();
        const url = queryString ? `${endpoint}?${queryString}` : endpoint;
        return this.request(url, { method: 'GET' });
    }

    /**
     * POST request
     * @param {string} endpoint - API endpoint
     * @param {Object} data - Request body
     * @returns {Promise<any>}
     */
    async post(endpoint, data = {}) {
        return this.request(endpoint, {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    /**
     * PUT request
     * @param {string} endpoint - API endpoint
     * @param {Object} data - Request body
     * @returns {Promise<any>}
     */
    async put(endpoint, data = {}) {
        return this.request(endpoint, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    /**
     * PATCH request
     * @param {string} endpoint - API endpoint
     * @param {Object} data - Request body
     * @returns {Promise<any>}
     */
    async patch(endpoint, data = {}) {
        return this.request(endpoint, {
            method: 'PATCH',
            body: JSON.stringify(data),
        });
    }

    /**
     * DELETE request
     * @param {string} endpoint - API endpoint
     * @returns {Promise<any>}
     */
    async delete(endpoint) {
        return this.request(endpoint, { method: 'DELETE' });
    }

    /**
     * Prepare request options
     * @private
     */
    _prepareRequest(options) {
        return {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                ...options.headers,
            },
        };
    }

    /**
     * Fetch with timeout
     * @private
     */
    async _fetchWithTimeout(url, options) {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), this.config.apiTimeout);

        try {
            const response = await fetch(url, {
                ...options,
                signal: controller.signal,
            });
            return response;
        } finally {
            clearTimeout(timeout);
        }
    }

    /**
     * Handle API response
     * @private
     */
    async _handleResponse(response) {
        const contentType = response.headers.get('content-type');
        const isJson = contentType && contentType.includes('application/json');

        let data;
        if (isJson) {
            data = await response.json();
        } else {
            data = await response.text();
        }

        if (!response.ok) {
            const error = new Error(data.detail || data.message || `HTTP ${response.status}`);
            error.status = response.status;
            error.data = data;
            throw error;
        }

        return data;
    }

    /**
     * Calculate retry delay with exponential backoff
     * @private
     */
    _calculateDelay(attempt) {
        if (!this.config.exponentialBackoff) {
            return this.config.retryDelay;
        }
        return this.config.retryDelay * Math.pow(2, attempt);
    }

    /**
     * Sleep helper
     * @private
     */
    _sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * Run interceptors
     * @private
     */
    async _runInterceptors(interceptors, context) {
        for (const interceptor of interceptors) {
            await interceptor(context);
        }
    }

    /**
     * Add request interceptor
     * @param {Function} interceptor
     */
    addRequestInterceptor(interceptor) {
        this.requestInterceptors.push(interceptor);
    }

    /**
     * Add response interceptor
     * @param {Function} interceptor
     */
    addResponseInterceptor(interceptor) {
        this.responseInterceptors.push(interceptor);
    }
}

// Create global instance
const apiClient = new ApiClient();

// Add logging interceptor in development
if (AppConfig.apiBaseUrl.includes('localhost')) {
    apiClient.addRequestInterceptor(({ url, options }) => {
        console.log(`[API] ${options.method} ${url}`);
    });

    apiClient.addResponseInterceptor(({ response }) => {
        console.log(`[API] ${response.status} ${response.url}`);
    });
}
```

**Key Features**:
- Automatic retry with exponential backoff
- Configurable retry count and delay
- Request/response timeouts
- Request/response interceptors
- Error handling with status codes
- Convenience methods (GET, POST, PUT, PATCH, DELETE)
- Development logging

---

### Step 8: Toast Notification System

Create `public/assets/js/core/toast.js`:

```javascript
/**
 * Toast Notification System
 * Displays temporary notification messages to users
 */

'use strict';

class Toast {
    constructor() {
        this.container = null;
        this.init();
    }

    /**
     * Initialize toast container
     */
    init() {
        if (!this.container) {
            this.container = document.createElement('div');
            this.container.id = 'toast-container';
            this.container.className = 'toast-container';
            document.body.appendChild(this.container);
        }
    }

    /**
     * Show toast notification
     * @param {string} message - Message to display
     * @param {string} type - Type: success, error, warning, info
     * @param {number} duration - Duration in ms (0 = persistent)
     */
    show(message, type = 'info', duration = 5000) {
        const toast = this._createToast(message, type);
        this.container.appendChild(toast);

        // Trigger animation
        setTimeout(() => toast.classList.add('show'), 10);

        // Auto-remove if duration is set
        if (duration > 0) {
            setTimeout(() => this.remove(toast), duration);
        }

        return toast;
    }

    /**
     * Show success toast
     */
    success(message, duration = 5000) {
        return this.show(message, 'success', duration);
    }

    /**
     * Show error toast
     */
    error(message, duration = 0) {
        return this.show(message, 'error', duration);
    }

    /**
     * Show warning toast
     */
    warning(message, duration = 5000) {
        return this.show(message, 'warning', duration);
    }

    /**
     * Show info toast
     */
    info(message, duration = 5000) {
        return this.show(message, 'info', duration);
    }

    /**
     * Remove specific toast
     * @param {HTMLElement} toast
     */
    remove(toast) {
        toast.classList.remove('show');
        setTimeout(() => {
            if (toast.parentNode) {
                toast.parentNode.removeChild(toast);
            }
        }, 300);
    }

    /**
     * Remove all toasts
     */
    removeAll() {
        const toasts = this.container.querySelectorAll('.toast');
        toasts.forEach(toast => this.remove(toast));
    }

    /**
     * Create toast element
     * @private
     */
    _createToast(message, type) {
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;

        const icon = this._getIcon(type);
        
        toast.innerHTML = `
            <div class="toast-icon">${icon}</div>
            <div class="toast-message">${this._escapeHtml(message)}</div>
            <button class="toast-close" aria-label="Close">&times;</button>
        `;

        // Close button handler
        const closeBtn = toast.querySelector('.toast-close');
        closeBtn.addEventListener('click', () => this.remove(toast));

        return toast;
    }

    /**
     * Get icon for toast type
     * @private
     */
    _getIcon(type) {
        const icons = {
            success: '✓',
            error: '✕',
            warning: '⚠',
            info: 'ℹ',
        };
        return icons[type] || icons.info;
    }

    /**
     * Escape HTML to prevent XSS
     * @private
     */
    _escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Create global instance
const toast = new Toast();
```

**Features**:
- Multiple types (success, error, warning, info)
- Auto-dismiss with configurable duration
- Persistent toasts (duration = 0)
- Close button
- XSS prevention
- Animation support
- Global singleton

---

### Step 9: Utility Functions

Create `public/assets/js/core/utils.js`:

```javascript
/**
 * Utility functions for common tasks
 */

'use strict';

const Utils = {
    /**
     * Format currency (Indian Rupees)
     * @param {number} amount
     * @returns {string}
     */
    formatCurrency(amount) {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            minimumFractionDigits: 2,
        }).format(amount);
    },

    /**
     * Format number with thousand separators
     * @param {number} number
     * @returns {string}
     */
    formatNumber(number) {
        return new Intl.NumberFormat('en-IN').format(number);
    },

    /**
     * Format date
     * @param {string|Date} date
     * @param {boolean} includeTime
     * @returns {string}
     */
    formatDate(date, includeTime = false) {
        const d = new Date(date);
        if (isNaN(d.getTime())) return 'Invalid Date';

        const options = {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
        };

        if (includeTime) {
            options.hour = '2-digit';
            options.minute = '2-digit';
        }

        return new Intl.DateTimeFormat('en-IN', options).format(d);
    },

    /**
     * Debounce function
     * @param {Function} func
     * @param {number} delay
     * @returns {Function}
     */
    debounce(func, delay = 300) {
        let timeoutId;
        return function (...args) {
            clearTimeout(timeoutId);
            timeoutId = setTimeout(() => func.apply(this, args), delay);
        };
    },

    /**
     * Throttle function
     * @param {Function} func
     * @param {number} limit
     * @returns {Function}
     */
    throttle(func, limit = 300) {
        let inThrottle;
        return function (...args) {
            if (!inThrottle) {
                func.apply(this, args);
                inThrottle = true;
                setTimeout(() => (inThrottle = false), limit);
            }
        };
    },

    /**
     * Get status badge HTML
     * @param {boolean} isActive
     * @returns {string}
     */
    getStatusBadge(isActive) {
        const status = isActive ? 'active' : 'inactive';
        const label = isActive ? 'Active' : 'Inactive';
        const color = isActive ? 'success' : 'secondary';
        return `<span class="badge bg-${color}">${label}</span>`;
    },

    /**
     * Validate email
     * @param {string} email
     * @returns {boolean}
     */
    validateEmail(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    },

    /**
     * Validate phone number (Indian format)
     * @param {string} phone
     * @returns {boolean}
     */
    validatePhone(phone) {
        const re = /^[+]?[(]?[0-9]{1,4}[)]?[-\s.]?[(]?[0-9]{1,4}[)]?[-\s.]?[0-9]{1,9}$/;
        return re.test(phone);
    },

    /**
     * Show loading state
     * @param {HTMLElement} element
     */
    showLoading(element) {
        element.classList.add('loading');
        element.disabled = true;
    },

    /**
     * Hide loading state
     * @param {HTMLElement} element
     */
    hideLoading(element) {
        element.classList.remove('loading');
        element.disabled = false;
    },

    /**
     * Confirm action with native dialog
     * @param {string} message
     * @returns {boolean}
     */
    confirm(message) {
        return window.confirm(message);
    },

    /**
     * Copy text to clipboard
     * @param {string} text
     * @returns {Promise<void>}
     */
    async copyToClipboard(text) {
        try {
            await navigator.clipboard.writeText(text);
            toast.success('Copied to clipboard');
        } catch (error) {
            toast.error('Failed to copy to clipboard');
        }
    },

    /**
     * Download data as JSON file
     * @param {any} data
     * @param {string} filename
     */
    downloadJson(data, filename = 'data.json') {
        const json = JSON.stringify(data, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
    },

    /**
     * Parse query string to object
     * @param {string} queryString
     * @returns {Object}
     */
    parseQueryString(queryString = window.location.search) {
        const params = new URLSearchParams(queryString);
        const result = {};
        for (const [key, value] of params) {
            result[key] = value;
        }
        return result;
    },

    /**
     * Build query string from object
     * @param {Object} params
     * @returns {string}
     */
    buildQueryString(params) {
        return new URLSearchParams(params).toString();
    },
};
```

**Utilities Include**:
- Currency/number formatting (Indian format)
- Date formatting
- Debounce/throttle
- Status badges
- Validation helpers
- Loading states
- Clipboard operations
- File downloads
- Query string parsing

---

### Step 10: Download and Integrate TableR Template

TableR Admin Template files need to be downloaded. Here are the instructions:

#### Download TableR

1. **Visit**: https://tabler.io/
2. **Download**: Free version (MIT License)
3. **Extract** the following files to the project:

```
From TableR dist/ folder:
├── css/
│   ├── tabler.min.css → public/assets/css/tabler.min.css
│   └── tabler-icons.min.css → public/assets/css/tabler-icons.min.css
├── js/
│   └── tabler.min.js → public/assets/js/lib/tabler.min.js
└── fonts/ (if needed for icons)
    └── tabler-icons.* → public/assets/fonts/
```

#### Create Custom Styles

Create `public/assets/css/app.css`:

```css
/**
 * Custom Application Styles
 * Professional Dark Blue & White Theme
 */

:root {
    /* Primary Colors - Dark Blue & White */
    --primary-color: #1e3a8a;
    --primary-dark: #1e293b;
    --primary-light: #3b82f6;
    --secondary-color: #64748b;
    
    /* Background Colors */
    --bg-primary: #ffffff;
    --bg-secondary: #f8fafc;
    --bg-dark: #0f172a;
    
    /* Text Colors */
    --text-primary: #1e293b;
    --text-secondary: #64748b;
    --text-light: #94a3b8;
    --text-white: #ffffff;
    
    /* Status Colors */
    --success: #10b981;
    --danger: #ef4444;
    --warning: #f59e0b;
    --info: #3b82f6;
    
    /* Border & Shadow */
    --border-color: #e2e8f0;
    --shadow-sm: 0 1px 2px 0 rgb(0 0 0 / 0.05);
    --shadow-md: 0 4px 6px -1px rgb(0 0 0 / 0.1);
    --shadow-lg: 0 10px 15px -3px rgb(0 0 0 / 0.1);
    
    /* Transitions */
    --transition: all 0.3s ease;
}

/* ===========================================
   Toast Notification Styles
   =========================================== */

.toast-container {
    position: fixed;
    top: 20px;
    right: 20px;
    z-index: 9999;
    max-width: 400px;
}

.toast {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 16px;
    margin-bottom: 12px;
    background: white;
    border-radius: 8px;
    box-shadow: var(--shadow-lg);
    opacity: 0;
    transform: translateX(100%);
    transition: var(--transition);
    border-left: 4px solid;
}

.toast.show {
    opacity: 1;
    transform: translateX(0);
}

.toast-success {
    border-left-color: var(--success);
}

.toast-error {
    border-left-color: var(--danger);
}

.toast-warning {
    border-left-color: var(--warning);
}

.toast-info {
    border-left-color: var(--info);
}

.toast-icon {
    font-size: 24px;
    font-weight: bold;
}

.toast-success .toast-icon {
    color: var(--success);
}

.toast-error .toast-icon {
    color: var(--danger);
}

.toast-warning .toast-icon {
    color: var(--warning);
}

.toast-info .toast-icon {
    color: var(--info);
}

.toast-message {
    flex: 1;
    color: var(--text-primary);
    font-size: 14px;
}

.toast-close {
    background: none;
    border: none;
    font-size: 24px;
    color: var(--text-secondary);
    cursor: pointer;
    padding: 0;
    width: 24px;
    height: 24px;
    line-height: 1;
}

.toast-close:hover {
    color: var(--text-primary);
}

/* ===========================================
   Loading States
   =========================================== */

.loading {
    position: relative;
    pointer-events: none;
    opacity: 0.6;
}

.loading::after {
    content: '';
    position: absolute;
    top: 50%;
    left: 50%;
    width: 20px;
    height: 20px;
    margin: -10px 0 0 -10px;
    border: 2px solid var(--primary-light);
    border-top-color: transparent;
    border-radius: 50%;
    animation: spin 0.6s linear infinite;
}

@keyframes spin {
    to { transform: rotate(360deg); }
}

/* ===========================================
   Page Layout
   =========================================== */

.page-wrapper {
    min-height: 100vh;
    background: var(--bg-secondary);
}

.page-header {
    background: white;
    border-bottom: 1px solid var(--border-color);
    padding: 1.5rem 0;
    margin-bottom: 1.5rem;
}

.page-title {
    font-size: 1.5rem;
    font-weight: 600;
    color: var(--text-primary);
    margin: 0;
}

.page-subtitle {
    font-size: 0.875rem;
    color: var(--text-secondary);
    margin-top: 0.25rem;
}

/* ===========================================
   Custom Utilities
   =========================================== */

.text-primary {
    color: var(--primary-color) !important;
}

.bg-primary {
    background-color: var(--primary-color) !important;
}

.btn-primary {
    background-color: var(--primary-color);
    border-color: var(--primary-color);
}

.btn-primary:hover {
    background-color: var(--primary-dark);
    border-color: var(--primary-dark);
}
```

---

### Step 11: Create Initial HTML Page

Create `public/index.html`:

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="description" content="Inventory Management System - Dashboard">
    <title>Dashboard - Inventory Management System</title>
    
    <!-- Favicon -->
    <link rel="icon" href="/assets/images/favicon.ico">
    
    <!-- TableR CSS -->
    <link rel="stylesheet" href="/assets/css/tabler.min.css">
    <link rel="stylesheet" href="/assets/css/tabler-icons.min.css">
    
    <!-- Custom CSS -->
    <link rel="stylesheet" href="/assets/css/app.css">
</head>
<body>
    <div class="page">
        <!-- Navigation (will be enhanced in next phases) -->
        <header class="navbar navbar-expand-md navbar-light">
            <div class="container-xl">
                <h1 class="navbar-brand">
                    <a href="/">Inventory Management</a>
                </h1>
            </div>
        </header>

        <!-- Page Content -->
        <div class="page-wrapper">
            <div class="page-header">
                <div class="container-xl">
                    <div class="row align-items-center">
                        <div class="col">
                            <h2 class="page-title">Dashboard</h2>
                            <div class="page-subtitle">Welcome to Inventory Management System</div>
                        </div>
                    </div>
                </div>
            </div>

            <div class="page-body">
                <div class="container-xl">
                    <div class="row">
                        <div class="col-12">
                            <div class="card">
                                <div class="card-body">
                                    <h3>System Ready</h3>
                                    <p>Phase 1 Complete: Express Server & TableR Integration</p>
                                    <button id="test-toast" class="btn btn-primary">Test Toast Notification</button>
                                    <button id="test-api" class="btn btn-primary">Test API Connection</button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- Core Scripts -->
    <script src="/assets/js/core/config.js"></script>
    <script src="/assets/js/core/toast.js"></script>
    <script src="/assets/js/core/api-client.js"></script>
    <script src="/assets/js/core/utils.js"></script>

    <!-- Page Script -->
    <script>
        // Test toast button
        document.getElementById('test-toast').addEventListener('click', () => {
            toast.success('Toast notification working!');
        });

        // Test API button
        document.getElementById('test-api').addEventListener('click', async () => {
            try {
                const data = await apiClient.get('/products');
                toast.success(`API connected! Found ${data.length} products`);
                console.log('Products:', data);
            } catch (error) {
                toast.error(`API Error: ${error.message}`);
                console.error('API Error:', error);
            }
        });
    </script>
</body>
</html>
```

---

## Testing Phase 1

### 1. Install Dependencies
```bash
npm install
```

### 2. Start Development Server
```bash
npm run dev
```

### 3. Access Application
```
http://localhost:9000
```

### 4. Test Features
- ✅ Page loads without errors
- ✅ TableR styles applied
- ✅ Toast notification test button works
- ✅ API test button works (if backend is running)
- ✅ Health check: http://localhost:9000/health
- ✅ Config endpoint: http://localhost:9000/api/config

### 5. Test Docker Build
```bash
docker build -t inventory-frontend:latest .
```

### 6. Test Docker Compose
```bash
docker-compose up
```

---

## Verification Checklist

- [ ] Express server starts successfully
- [ ] Static files served correctly
- [ ] TableR CSS loaded (check page styles)
- [ ] Toast notifications work
- [ ] API client configured
- [ ] Health check responds
- [ ] Config endpoint responds
- [ ] Docker build succeeds
- [ ] Docker Compose works
- [ ] No console errors

---

## Common Issues

### Issue 1: TableR CSS Not Loading
**Solution**: Verify files are in correct locations and paths in HTML are correct.

### Issue 2: API Client Errors
**Solution**: Ensure backend is running on http://localhost:8000 or update `.env`.

### Issue 3: Toast Not Showing
**Solution**: Check browser console for JavaScript errors.

---

## Next Steps

Once Phase 1 is complete:

1. ✅ Verify all components working
2. ✅ Test in multiple browsers
3. ✅ Commit changes to Git
4. ➡️ Proceed to **Phase 2: Dashboard & Analytics**

---

## Phase Navigation

- **Previous**: [Phase 0 - Setup](./Phase-0-Setup.md)
- **Current**: Phase 1 - Express & TableR ✅
- **Next**: [Phase 2 - Dashboard & Analytics](./Phase-2-Dashboard.md)

---

**Core infrastructure complete! Ready for dashboard! 📊**
