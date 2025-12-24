/**
 * API Client
 * HTTP client with retry logic and error handling
 */

'use strict';

const apiClient = {
    baseUrl: null,
    timeout: 5000,
    retryCount: 3,

    /**
     * Initialize API client
     */
    async init() {
        // Wait for config to be ready
        if (!Config.initialized) {
            await Config.init();
        }

        this.baseUrl = Config.get('apiBaseUrl');
        this.timeout = Config.get('apiTimeout');
        this.retryCount = Config.get('apiRetryCount');

        console.log('[API Client] Initialized:', {
            baseUrl: this.baseUrl,
            timeout: this.timeout,
            retryCount: this.retryCount,
        });
    },

    /**
     * Make HTTP request with retry logic
     */
    async request(endpoint, options = {}, retries = this.retryCount) {
        if (!this.baseUrl) {
            await this.init();
        }

        const url = `${this.baseUrl}${endpoint}`;
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.timeout);

        const defaultOptions = {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
            },
            signal: controller.signal,
        };

        const finalOptions = { ...defaultOptions, ...options };

        // Merge headers
        if (options.headers) {
            finalOptions.headers = { ...defaultOptions.headers, ...options.headers };
        }

        try {
            console.log(`[API Client] ${finalOptions.method} ${endpoint}`);

            const response = await fetch(url, finalOptions);
            clearTimeout(timeoutId);

            // Handle HTTP errors
            if (!response.ok) {
                const error = new Error(`HTTP ${response.status}: ${response.statusText}`);
                error.status = response.status;
                error.statusText = response.statusText;

                // Try to parse error response
                try {
                    error.data = await response.json();
                    error.message = error.data.detail || error.message;
                } catch (e) {
                    // Response is not JSON
                }

                throw error;
            }

            // Parse JSON response
            const data = await response.json();
            console.log(`[API Client] Response:`, data);

            return data;

        } catch (error) {
            clearTimeout(timeoutId);

            console.error(`[API Client] Error:`, error);

            // Retry on network errors or timeout
            if (retries > 0 && (error.name === 'AbortError' || error.message.includes('Failed to fetch'))) {
                console.log(`[API Client] Retrying... (${retries} attempts left)`);
                await this.delay(1000);
                return this.request(endpoint, options, retries - 1);
            }

            throw error;
        }
    },

    /**
     * GET request
     */
    async get(endpoint, params = {}) {
        // Build query string
        const queryString = Object.keys(params)
            .filter(key => params[key] !== undefined && params[key] !== null && params[key] !== '')
            .map(key => `${encodeURIComponent(key)}=${encodeURIComponent(params[key])}`)
            .join('&');

        const url = queryString ? `${endpoint}?${queryString}` : endpoint;

        return this.request(url, { method: 'GET' });
    },

    /**
     * POST request
     */
    async post(endpoint, data = {}) {
        return this.request(endpoint, {
            method: 'POST',
            body: JSON.stringify(data),
        });
    },

    /**
     * PUT request
     */
    async put(endpoint, data = {}) {
        return this.request(endpoint, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    },

    /**
     * PATCH request
     */
    async patch(endpoint, data = {}) {
        return this.request(endpoint, {
            method: 'PATCH',
            body: JSON.stringify(data),
        });
    },

    /**
     * DELETE request
     */
    async delete(endpoint) {
        return this.request(endpoint, { method: 'DELETE' });
    },

    /**
     * Delay helper
     */
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    },
};

// Auto-initialize
apiClient.init();
