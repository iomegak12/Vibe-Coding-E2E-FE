/**
 * Configuration Module
 * Loads and exposes frontend configuration
 */

'use strict';

const Config = {
    apiBaseUrl: null,
    apiTimeout: 5000,
    apiRetryCount: 3,
    initialized: false,

    /**
     * Initialize configuration by fetching from server
     */
    async init() {
        if (this.initialized) {
            return this;
        }

        try {
            const response = await fetch('/api/config');
            const config = await response.json();

            this.apiBaseUrl = config.apiBaseUrl;
            this.apiTimeout = config.apiTimeout;
            this.apiRetryCount = config.apiRetryCount;
            this.initialized = true;

            console.log('[Config] Initialized:', {
                apiBaseUrl: this.apiBaseUrl,
                apiTimeout: this.apiTimeout,
                apiRetryCount: this.apiRetryCount,
            });

            return this;
        } catch (error) {
            console.error('[Config] Failed to load configuration:', error);
            
            // Fallback to defaults
            this.apiBaseUrl = 'http://localhost:8000/api/v1';
            this.apiTimeout = 5000;
            this.apiRetryCount = 3;
            this.initialized = true;

            return this;
        }
    },

    /**
     * Get configuration value
     */
    get(key) {
        return this[key];
    },
};

// Auto-initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => Config.init());
} else {
    Config.init();
}
