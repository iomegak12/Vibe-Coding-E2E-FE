/**
 * Theme Switcher
 * Handles light/dark theme switching with localStorage persistence
 */

'use strict';

const ThemeSwitcher = {
    STORAGE_KEY: 'inventory-theme',
    THEME_LIGHT: 'light',
    THEME_DARK: 'dark',

    /**
     * Initialize theme switcher
     */
    init() {
        // Apply saved theme or default to light
        const savedTheme = this.getSavedTheme();
        this.applyTheme(savedTheme);

        // Set up event listeners for theme toggle buttons
        document.addEventListener('DOMContentLoaded', () => {
            const themeToggle = document.getElementById('themeToggle');
            if (themeToggle) {
                themeToggle.addEventListener('click', (e) => {
                    e.preventDefault();
                    this.toggle();
                });
                this.updateToggleIcon();
            }
        });
    },

    /**
     * Get saved theme from localStorage
     */
    getSavedTheme() {
        return localStorage.getItem(this.STORAGE_KEY) || this.THEME_LIGHT;
    },

    /**
     * Save theme to localStorage
     */
    saveTheme(theme) {
        localStorage.setItem(this.STORAGE_KEY, theme);
    },

    /**
     * Apply theme to document
     */
    applyTheme(theme) {
        const html = document.documentElement;
        const body = document.body;
        
        if (theme === this.THEME_DARK) {
            html.setAttribute('data-bs-theme', 'dark');
            body.classList.add('theme-dark');
        } else {
            html.setAttribute('data-bs-theme', 'light');
            body.classList.remove('theme-dark');
        }
        
        this.saveTheme(theme);
        this.updateToggleIcon();
    },

    /**
     * Toggle between light and dark themes
     */
    toggle() {
        const currentTheme = this.getSavedTheme();
        const newTheme = currentTheme === this.THEME_LIGHT ? this.THEME_DARK : this.THEME_LIGHT;
        this.applyTheme(newTheme);
    },

    /**
     * Update theme toggle button icon
     */
    updateToggleIcon() {
        const themeToggle = document.getElementById('themeToggle');
        if (!themeToggle) return;

        const icon = themeToggle.querySelector('i');
        if (!icon) return;

        const currentTheme = this.getSavedTheme();
        
        if (currentTheme === this.THEME_DARK) {
            icon.className = 'ti ti-sun';
            themeToggle.title = 'Switch to light mode';
        } else {
            icon.className = 'ti ti-moon';
            themeToggle.title = 'Switch to dark mode';
        }
    },

    /**
     * Get current theme
     */
    getCurrentTheme() {
        return this.getSavedTheme();
    },

    /**
     * Check if dark mode is active
     */
    isDarkMode() {
        return this.getSavedTheme() === this.THEME_DARK;
    }
};

// Initialize immediately
ThemeSwitcher.init();

// Make globally accessible
window.ThemeSwitcher = ThemeSwitcher;
