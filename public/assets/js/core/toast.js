/**
 * Toast Notification System
 * Simple, customizable toast notifications
 */

'use strict';

const toast = {
    container: null,
    defaultDuration: 3000,

    /**
     * Initialize toast container
     */
    init() {
        if (this.container) return;

        this.container = document.createElement('div');
        this.container.className = 'toast-container';
        this.container.id = 'toast-container';
        document.body.appendChild(this.container);
    },

    /**
     * Show toast notification
     */
    show(message, options = {}) {
        this.init();

        const {
            type = 'info',
            duration = this.defaultDuration,
            dismissible = true,
        } = options;

        // Create toast element
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;

        // Icon based on type
        const icons = {
            success: '✓',
            error: '✕',
            warning: '⚠',
            info: 'ℹ',
        };

        toast.innerHTML = `
            <div class="toast-icon">${icons[type] || icons.info}</div>
            <div class="toast-message">${message}</div>
            ${dismissible ? '<button class="toast-close" aria-label="Close">&times;</button>' : ''}
        `;

        // Add to container
        this.container.appendChild(toast);

        // Trigger animation
        setTimeout(() => toast.classList.add('toast-show'), 10);

        // Close button handler
        if (dismissible) {
            const closeBtn = toast.querySelector('.toast-close');
            closeBtn.addEventListener('click', () => this.remove(toast));
        }

        // Auto-remove after duration
        if (duration > 0) {
            setTimeout(() => this.remove(toast), duration);
        }

        return toast;
    },

    /**
     * Remove toast
     */
    remove(toast) {
        toast.classList.remove('toast-show');
        toast.classList.add('toast-hide');

        setTimeout(() => {
            if (toast.parentNode) {
                toast.parentNode.removeChild(toast);
            }
        }, 300);
    },

    /**
     * Success notification
     */
    success(message, duration) {
        return this.show(message, { type: 'success', duration });
    },

    /**
     * Error notification
     */
    error(message, duration) {
        return this.show(message, { type: 'error', duration });
    },

    /**
     * Warning notification
     */
    warning(message, duration) {
        return this.show(message, { type: 'warning', duration });
    },

    /**
     * Info notification
     */
    info(message, duration) {
        return this.show(message, { type: 'info', duration });
    },

    /**
     * Clear all toasts
     */
    clear() {
        if (this.container) {
            this.container.innerHTML = '';
        }
    },
};

// Export capitalized alias for consistency
const Toast = toast;
