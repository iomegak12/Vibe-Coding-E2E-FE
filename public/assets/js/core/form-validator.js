/**
 * Form Validator Utility
 * Client-side form validation with error handling
 */

'use strict';

class FormValidator {
    constructor(formElement, rules = {}) {
        this.form = formElement;
        this.rules = rules;
        this.errors = {};
        
        this.init();
    }

    init() {
        // Add novalidate to prevent browser default validation
        this.form.setAttribute('novalidate', 'novalidate');
        
        // Clear errors on input
        this.form.addEventListener('input', (e) => {
            if (e.target.name && this.errors[e.target.name]) {
                this.clearFieldError(e.target.name);
            }
        });
    }

    /**
     * Validate entire form
     */
    validate() {
        this.errors = {};
        
        Object.keys(this.rules).forEach(fieldName => {
            const field = this.form.elements[fieldName];
            if (!field) return;
            
            const fieldRules = this.rules[fieldName];
            const value = this.getFieldValue(field);
            
            // Required validation
            if (fieldRules.required && this.isEmpty(value)) {
                this.addError(fieldName, fieldRules.requiredMessage || `${this.getFieldLabel(field)} is required`);
                return;
            }
            
            // Skip other validations if field is empty and not required
            if (this.isEmpty(value) && !fieldRules.required) {
                return;
            }
            
            // Min length
            if (fieldRules.minLength && String(value).length < fieldRules.minLength) {
                this.addError(fieldName, `${this.getFieldLabel(field)} must be at least ${fieldRules.minLength} characters`);
            }
            
            // Max length
            if (fieldRules.maxLength && String(value).length > fieldRules.maxLength) {
                this.addError(fieldName, `${this.getFieldLabel(field)} must not exceed ${fieldRules.maxLength} characters`);
            }
            
            // Min value
            if (fieldRules.min !== undefined && parseFloat(value) < fieldRules.min) {
                this.addError(fieldName, `${this.getFieldLabel(field)} must be at least ${fieldRules.min}`);
            }
            
            // Max value
            if (fieldRules.max !== undefined && parseFloat(value) > fieldRules.max) {
                this.addError(fieldName, `${this.getFieldLabel(field)} must not exceed ${fieldRules.max}`);
            }
            
            // Pattern
            if (fieldRules.pattern && !new RegExp(fieldRules.pattern).test(value)) {
                this.addError(fieldName, fieldRules.patternMessage || `${this.getFieldLabel(field)} format is invalid`);
            }
            
            // Email
            if (fieldRules.email && !this.isValidEmail(value)) {
                this.addError(fieldName, `${this.getFieldLabel(field)} must be a valid email address`);
            }
            
            // Number
            if (fieldRules.number && isNaN(parseFloat(value))) {
                this.addError(fieldName, `${this.getFieldLabel(field)} must be a valid number`);
            }
            
            // URL
            if (fieldRules.url && !this.isValidURL(value)) {
                this.addError(fieldName, `${this.getFieldLabel(field)} must be a valid URL`);
            }
            
            // Custom validator
            if (fieldRules.custom && typeof fieldRules.custom === 'function') {
                const customError = fieldRules.custom(value, this.getFormData());
                if (customError) {
                    this.addError(fieldName, customError);
                }
            }
        });
        
        // Display errors
        this.displayErrors();
        
        return Object.keys(this.errors).length === 0;
    }

    /**
     * Validate a single field
     */
    validateField(fieldName) {
        const field = this.form.elements[fieldName];
        if (!field || !this.rules[fieldName]) return true;
        
        const fieldRules = this.rules[fieldName];
        const value = this.getFieldValue(field);
        
        this.clearFieldError(fieldName);
        
        if (fieldRules.required && this.isEmpty(value)) {
            this.addError(fieldName, fieldRules.requiredMessage || `${this.getFieldLabel(field)} is required`);
            this.displayFieldError(fieldName);
            return false;
        }
        
        return true;
    }

    /**
     * Get field value
     */
    getFieldValue(field) {
        if (field.type === 'checkbox') {
            return field.checked;
        } else if (field.type === 'radio') {
            const checked = this.form.querySelector(`input[name="${field.name}"]:checked`);
            return checked ? checked.value : '';
        } else {
            return field.value.trim();
        }
    }

    /**
     * Get field label
     */
    getFieldLabel(field) {
        const label = this.form.querySelector(`label[for="${field.id}"]`);
        if (label) {
            return label.textContent.replace('*', '').trim();
        }
        return field.name;
    }

    /**
     * Get all form data
     */
    getFormData() {
        const formData = {};
        const fields = this.form.elements;
        
        for (let i = 0; i < fields.length; i++) {
            const field = fields[i];
            if (field.name) {
                formData[field.name] = this.getFieldValue(field);
            }
        }
        
        return formData;
    }

    /**
     * Set form data
     */
    setFormData(data) {
        Object.keys(data).forEach(fieldName => {
            const field = this.form.elements[fieldName];
            if (field) {
                if (field.type === 'checkbox') {
                    field.checked = !!data[fieldName];
                } else if (field.type === 'radio') {
                    const radio = this.form.querySelector(`input[name="${fieldName}"][value="${data[fieldName]}"]`);
                    if (radio) radio.checked = true;
                } else {
                    field.value = data[fieldName] !== null && data[fieldName] !== undefined ? data[fieldName] : '';
                }
            }
        });
    }

    /**
     * Reset form
     */
    reset() {
        this.form.reset();
        this.clearAllErrors();
    }

    /**
     * Add error
     */
    addError(fieldName, message) {
        if (!this.errors[fieldName]) {
            this.errors[fieldName] = [];
        }
        this.errors[fieldName].push(message);
    }

    /**
     * Display all errors
     */
    displayErrors() {
        Object.keys(this.errors).forEach(fieldName => {
            this.displayFieldError(fieldName);
        });
    }

    /**
     * Display field error
     */
    displayFieldError(fieldName) {
        const field = this.form.elements[fieldName];
        if (!field) return;
        
        const errors = this.errors[fieldName];
        if (!errors || errors.length === 0) return;
        
        // Add error class to field
        field.classList.add('is-invalid');
        
        // Find or create error container
        let errorContainer = field.parentElement.querySelector('.invalid-feedback');
        if (!errorContainer) {
            errorContainer = document.createElement('div');
            errorContainer.className = 'invalid-feedback';
            field.parentElement.appendChild(errorContainer);
        }
        
        // Display first error
        errorContainer.textContent = errors[0];
        errorContainer.style.display = 'block';
    }

    /**
     * Clear field error
     */
    clearFieldError(fieldName) {
        const field = this.form.elements[fieldName];
        if (!field) return;
        
        field.classList.remove('is-invalid');
        
        const errorContainer = field.parentElement.querySelector('.invalid-feedback');
        if (errorContainer) {
            errorContainer.style.display = 'none';
            errorContainer.textContent = '';
        }
        
        delete this.errors[fieldName];
    }

    /**
     * Clear all errors
     */
    clearAllErrors() {
        this.errors = {};
        
        this.form.querySelectorAll('.is-invalid').forEach(field => {
            field.classList.remove('is-invalid');
        });
        
        this.form.querySelectorAll('.invalid-feedback').forEach(errorContainer => {
            errorContainer.style.display = 'none';
            errorContainer.textContent = '';
        });
    }

    /**
     * Check if value is empty
     */
    isEmpty(value) {
        if (value === null || value === undefined) return true;
        if (typeof value === 'string' && value.trim() === '') return true;
        if (typeof value === 'boolean') return false;
        return false;
    }

    /**
     * Validate email
     */
    isValidEmail(email) {
        const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return pattern.test(email);
    }

    /**
     * Validate URL
     */
    isValidURL(url) {
        try {
            new URL(url);
            return true;
        } catch {
            return false;
        }
    }
}
