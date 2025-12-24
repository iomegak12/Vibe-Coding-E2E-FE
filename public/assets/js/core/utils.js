/**
 * Utility Functions
 * Common helper functions used throughout the application
 */

'use strict';

const Utils = {
    /**
     * Format number with thousands separator
     */
    formatNumber(value) {
        if (value === null || value === undefined) return '0';
        return parseFloat(value).toLocaleString('en-IN');
    },

    /**
     * Format number in compact form (1.5M, 2.3K, etc.)
     */
    formatCompactNumber(value) {
        if (value === null || value === undefined) return '0';
        
        const num = parseFloat(value);
        
        if (num >= 10000000) { // 1 Crore (10 Million)
            return (num / 10000000).toFixed(1) + ' Cr';
        } else if (num >= 100000) { // 1 Lakh (100 Thousand)
            return (num / 100000).toFixed(1) + ' L';
        } else if (num >= 1000) { // 1 Thousand
            return (num / 1000).toFixed(1) + ' K';
        }
        
        return num.toLocaleString('en-IN');
    },

    /**
     * Format currency (INR)
     */
    formatCurrency(value) {
        if (value === null || value === undefined) return '₹0';
        return `₹${parseFloat(value).toLocaleString('en-IN', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        })}`;
    },

    /**
     * Format currency in compact form with tooltip
     */
    formatCompactCurrency(value) {
        if (value === null || value === undefined) return '₹0';
        
        const num = parseFloat(value);
        
        if (num >= 10000000) { // 1 Crore
            return '₹' + (num / 10000000).toFixed(2) + ' Cr';
        } else if (num >= 100000) { // 1 Lakh
            return '₹' + (num / 100000).toFixed(2) + ' L';
        } else if (num >= 1000) { // 1 Thousand
            return '₹' + (num / 1000).toFixed(2) + ' K';
        }
        
        return this.formatCurrency(num);
    },

    /**
     * Format date
     */
    formatDate(dateString) {
        if (!dateString) return '-';
        const date = new Date(dateString);
        return date.toLocaleDateString('en-IN', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
        });
    },

    /**
     * Format datetime
     */
    formatDateTime(dateString) {
        if (!dateString) return '-';
        const date = new Date(dateString);
        return date.toLocaleString('en-IN', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    },

    /**
     * Get status badge HTML
     */
    getStatusBadge(isActive) {
        if (isActive) {
            return '<span class="badge bg-success">Active</span>';
        } else {
            return '<span class="badge bg-secondary">Inactive</span>';
        }
    },

    /**
     * Confirm dialog
     */
    confirm(message) {
        return window.confirm(message);
    },

    /**
     * Debounce function
     */
    debounce(func, wait = 300) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },

    /**
     * Show loading state on button
     */
    showLoading(button) {
        if (!button) return;
        button.disabled = true;
        button.dataset.originalText = button.innerHTML;
        button.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>Loading...';
    },

    /**
     * Hide loading state on button
     */
    hideLoading(button) {
        if (!button) return;
        button.disabled = false;
        if (button.dataset.originalText) {
            button.innerHTML = button.dataset.originalText;
            delete button.dataset.originalText;
        }
    },

    /**
     * Truncate text
     */
    truncate(text, length = 50) {
        if (!text) return '';
        if (text.length <= length) return text;
        return text.substring(0, length) + '...';
    },

    /**
     * Parse JSON safely
     */
    parseJSON(jsonString, defaultValue = null) {
        try {
            return JSON.parse(jsonString);
        } catch (e) {
            return defaultValue;
        }
    },

    /**
     * Deep clone object
     */
    deepClone(obj) {
        return JSON.parse(JSON.stringify(obj));
    },

    /**
     * Check if object is empty
     */
    isEmpty(obj) {
        return Object.keys(obj).length === 0;
    },

    /**
     * Get query parameter from URL
     */
    getQueryParam(param) {
        const urlParams = new URLSearchParams(window.location.search);
        return urlParams.get(param);
    },

    /**
     * Set query parameter in URL
     */
    setQueryParam(param, value) {
        const url = new URL(window.location);
        url.searchParams.set(param, value);
        window.history.pushState({}, '', url);
    },
};
