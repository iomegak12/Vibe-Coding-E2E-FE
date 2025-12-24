# Phase 3: Products Management

## Overview

This phase implements complete CRUD (Create, Read, Update, Delete) operations for products. Users will be able to view, create, edit, archive, and activate products with full validation and error handling.

**Duration**: ~4-5 hours  
**Complexity**: Medium  
**Dependencies**: Phase 0, Phase 1, Phase 2 complete

---

## Objectives

✅ Create products listing page with search, filter, and pagination  
✅ Build create product form with validation  
✅ Implement edit product functionality  
✅ Add archive/activate product actions  
✅ SKU lookup functionality  
✅ Display validation errors from backend  
✅ Implement data table with sorting  

---

## Backend API Endpoints Used

| Method | Endpoint | Purpose |
|--------|----------|---------|
| `GET` | `/products` | List products with pagination |
| `GET` | `/products/{id}` | Get single product by ID |
| `GET` | `/products/sku/{sku}` | Get product by SKU |
| `POST` | `/products` | Create new product |
| `PUT` | `/products/{id}` | Update product |
| `PATCH` | `/products/{id}/archive` | Archive product |
| `PATCH` | `/products/{id}/activate` | Activate product |

---

## File Checklist

- [ ] `public/products.html` - Products page
- [ ] `public/assets/js/modules/products.js` - Products module logic
- [ ] `public/assets/js/core/table.js` - Reusable data table component
- [ ] `public/assets/js/core/form-validator.js` - Form validation utilities
- [ ] `public/assets/css/products.css` - Products-specific styles

---

## Step-by-Step Implementation

### Step 1: Data Table Component

Create `public/assets/js/core/table.js`:

```javascript
/**
 * Reusable Data Table Component
 * Supports search, filter, sort, pagination
 */

'use strict';

class DataTable {
    constructor(options = {}) {
        this.options = {
            container: options.container,
            columns: options.columns || [],
            data: [],
            searchable: options.searchable !== false,
            sortable: options.sortable !== false,
            pageable: options.pageable !== false,
            pageSize: options.pageSize || 10,
            actions: options.actions || [],
            onRowClick: options.onRowClick,
            emptyMessage: options.emptyMessage || 'No data available',
        };

        this.state = {
            data: [],
            filteredData: [],
            currentPage: 1,
            searchQuery: '',
            sortColumn: null,
            sortDirection: 'asc',
        };

        this.container = document.querySelector(this.options.container);
        if (!this.container) {
            throw new Error(`Container ${this.options.container} not found`);
        }

        this.render();
    }

    /**
     * Set table data
     * @param {Array} data
     */
    setData(data) {
        this.state.data = data;
        this.state.filteredData = [...data];
        this.state.currentPage = 1;
        this.applyFilters();
    }

    /**
     * Apply search and sort filters
     */
    applyFilters() {
        let filtered = [...this.state.data];

        // Apply search
        if (this.state.searchQuery) {
            const query = this.state.searchQuery.toLowerCase();
            filtered = filtered.filter(row => {
                return this.options.columns.some(col => {
                    const value = this.getCellValue(row, col.field);
                    return String(value).toLowerCase().includes(query);
                });
            });
        }

        // Apply sort
        if (this.state.sortColumn) {
            const column = this.options.columns.find(c => c.field === this.state.sortColumn);
            filtered.sort((a, b) => {
                const aVal = this.getCellValue(a, this.state.sortColumn);
                const bVal = this.getCellValue(b, this.state.sortColumn);
                
                let comparison = 0;
                if (aVal > bVal) comparison = 1;
                if (aVal < bVal) comparison = -1;
                
                return this.state.sortDirection === 'asc' ? comparison : -comparison;
            });
        }

        this.state.filteredData = filtered;
        this.renderTable();
        this.renderPagination();
    }

    /**
     * Get cell value from row
     */
    getCellValue(row, field) {
        const parts = field.split('.');
        let value = row;
        for (const part of parts) {
            value = value?.[part];
        }
        return value ?? '';
    }

    /**
     * Render entire table
     */
    render() {
        this.container.innerHTML = `
            ${this.options.searchable ? this.renderSearch() : ''}
            <div class="table-responsive">
                <table class="table table-vcenter data-table">
                    <thead>
                        ${this.renderHeaders()}
                    </thead>
                    <tbody class="table-body">
                    </tbody>
                </table>
            </div>
            ${this.options.pageable ? '<div class="pagination-container"></div>' : ''}
        `;

        this.attachSearchListener();
        this.renderTable();
        if (this.options.pageable) {
            this.renderPagination();
        }
    }

    /**
     * Render search box
     */
    renderSearch() {
        return `
            <div class="mb-3">
                <input type="text" 
                       class="form-control table-search" 
                       placeholder="Search..."
                       value="${this.state.searchQuery}">
            </div>
        `;
    }

    /**
     * Render table headers
     */
    renderHeaders() {
        const headers = this.options.columns.map(col => {
            const sortable = this.options.sortable && col.sortable !== false;
            const isSorted = this.state.sortColumn === col.field;
            const sortIcon = isSorted 
                ? (this.state.sortDirection === 'asc' ? '↑' : '↓')
                : '';

            return `
                <th ${sortable ? `class="sortable" data-field="${col.field}"` : ''}>
                    ${col.label} ${sortIcon}
                </th>
            `;
        }).join('');

        const actionsHeader = this.options.actions.length > 0 
            ? '<th class="w-1">Actions</th>' 
            : '';

        return `<tr>${headers}${actionsHeader}</tr>`;
    }

    /**
     * Render table body
     */
    renderTable() {
        const tbody = this.container.querySelector('.table-body');
        if (!tbody) return;

        if (this.state.filteredData.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="${this.options.columns.length + (this.options.actions.length > 0 ? 1 : 0)}" 
                        class="text-center text-muted">
                        ${this.options.emptyMessage}
                    </td>
                </tr>
            `;
            return;
        }

        const start = (this.state.currentPage - 1) * this.options.pageSize;
        const end = start + this.options.pageSize;
        const pageData = this.state.filteredData.slice(start, end);

        tbody.innerHTML = pageData.map((row, index) => {
            const cells = this.options.columns.map(col => {
                const value = this.getCellValue(row, col.field);
                const formatted = col.render ? col.render(value, row) : value;
                return `<td>${formatted}</td>`;
            }).join('');

            const actions = this.options.actions.length > 0
                ? `<td>${this.renderActions(row)}</td>`
                : '';

            const clickHandler = this.options.onRowClick 
                ? `style="cursor: pointer;" data-row-index="${start + index}"`
                : '';

            return `<tr ${clickHandler}>${cells}${actions}</tr>`;
        }).join('');

        // Attach row click listeners
        if (this.options.onRowClick) {
            tbody.querySelectorAll('tr').forEach(tr => {
                tr.addEventListener('click', (e) => {
                    if (e.target.closest('.btn')) return; // Don't trigger on action buttons
                    const index = parseInt(tr.dataset.rowIndex);
                    this.options.onRowClick(this.state.filteredData[index]);
                });
            });
        }

        // Attach sort listeners
        if (this.options.sortable) {
            this.container.querySelectorAll('th.sortable').forEach(th => {
                th.addEventListener('click', () => {
                    const field = th.dataset.field;
                    if (this.state.sortColumn === field) {
                        this.state.sortDirection = this.state.sortDirection === 'asc' ? 'desc' : 'asc';
                    } else {
                        this.state.sortColumn = field;
                        this.state.sortDirection = 'asc';
                    }
                    this.applyFilters();
                });
            });
        }
    }

    /**
     * Render action buttons
     */
    renderActions(row) {
        return this.options.actions.map(action => {
            const disabled = action.disabled?.(row) ? 'disabled' : '';
            const visible = action.visible?.(row) !== false;
            
            if (!visible) return '';

            return `
                <button class="btn btn-sm btn-${action.variant || 'primary'} ${disabled}"
                        onclick="window.${action.handler}(${JSON.stringify(row).replace(/"/g, '&quot;')})"
                        title="${action.label}">
                    ${action.icon || action.label}
                </button>
            `;
        }).join(' ');
    }

    /**
     * Render pagination
     */
    renderPagination() {
        const container = this.container.querySelector('.pagination-container');
        if (!container) return;

        const totalPages = Math.ceil(this.state.filteredData.length / this.options.pageSize);
        
        if (totalPages <= 1) {
            container.innerHTML = '';
            return;
        }

        const pages = [];
        for (let i = 1; i <= totalPages; i++) {
            if (
                i === 1 ||
                i === totalPages ||
                (i >= this.state.currentPage - 2 && i <= this.state.currentPage + 2)
            ) {
                pages.push(i);
            } else if (pages[pages.length - 1] !== '...') {
                pages.push('...');
            }
        }

        container.innerHTML = `
            <ul class="pagination">
                <li class="page-item ${this.state.currentPage === 1 ? 'disabled' : ''}">
                    <a class="page-link" href="#" data-page="prev">Previous</a>
                </li>
                ${pages.map(page => {
                    if (page === '...') {
                        return '<li class="page-item disabled"><span class="page-link">...</span></li>';
                    }
                    return `
                        <li class="page-item ${page === this.state.currentPage ? 'active' : ''}">
                            <a class="page-link" href="#" data-page="${page}">${page}</a>
                        </li>
                    `;
                }).join('')}
                <li class="page-item ${this.state.currentPage === totalPages ? 'disabled' : ''}">
                    <a class="page-link" href="#" data-page="next">Next</a>
                </li>
            </ul>
        `;

        // Attach pagination listeners
        container.querySelectorAll('a.page-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const page = e.target.dataset.page;
                
                if (page === 'prev' && this.state.currentPage > 1) {
                    this.state.currentPage--;
                } else if (page === 'next' && this.state.currentPage < totalPages) {
                    this.state.currentPage++;
                } else if (page !== 'prev' && page !== 'next') {
                    this.state.currentPage = parseInt(page);
                }
                
                this.renderTable();
                this.renderPagination();
            });
        });
    }

    /**
     * Attach search listener
     */
    attachSearchListener() {
        const searchInput = this.container.querySelector('.table-search');
        if (!searchInput) return;

        searchInput.addEventListener('input', Utils.debounce((e) => {
            this.state.searchQuery = e.target.value;
            this.state.currentPage = 1;
            this.applyFilters();
        }, 300));
    }

    /**
     * Refresh table
     */
    refresh() {
        this.applyFilters();
    }
}
```

---

### Step 2: Form Validator

Create `public/assets/js/core/form-validator.js`:

```javascript
/**
 * Form Validation Utilities
 */

'use strict';

class FormValidator {
    constructor(formElement) {
        this.form = formElement;
        this.errors = {};
    }

    /**
     * Validate entire form
     * @returns {boolean}
     */
    validate() {
        this.errors = {};
        this.clearErrors();

        const inputs = this.form.querySelectorAll('input, select, textarea');
        inputs.forEach(input => this.validateField(input));

        return Object.keys(this.errors).length === 0;
    }

    /**
     * Validate single field
     * @param {HTMLElement} field
     */
    validateField(field) {
        const name = field.name;
        const value = field.value.trim();
        const rules = this.getFieldRules(field);

        // Required validation
        if (rules.required && !value) {
            this.addError(name, `${this.getFieldLabel(field)} is required`);
            return;
        }

        // Skip other validations if field is empty and not required
        if (!value && !rules.required) {
            return;
        }

        // Min length
        if (rules.minLength && value.length < rules.minLength) {
            this.addError(name, `${this.getFieldLabel(field)} must be at least ${rules.minLength} characters`);
        }

        // Max length
        if (rules.maxLength && value.length > rules.maxLength) {
            this.addError(name, `${this.getFieldLabel(field)} must not exceed ${rules.maxLength} characters`);
        }

        // Min value
        if (rules.min !== undefined && parseFloat(value) < rules.min) {
            this.addError(name, `${this.getFieldLabel(field)} must be at least ${rules.min}`);
        }

        // Max value
        if (rules.max !== undefined && parseFloat(value) > rules.max) {
            this.addError(name, `${this.getFieldLabel(field)} must not exceed ${rules.max}`);
        }

        // Email
        if (rules.email && !Utils.validateEmail(value)) {
            this.addError(name, `${this.getFieldLabel(field)} must be a valid email`);
        }

        // Phone
        if (rules.phone && !Utils.validatePhone(value)) {
            this.addError(name, `${this.getFieldLabel(field)} must be a valid phone number`);
        }

        // Pattern
        if (rules.pattern) {
            const regex = new RegExp(rules.pattern);
            if (!regex.test(value)) {
                this.addError(name, rules.patternMessage || `${this.getFieldLabel(field)} format is invalid`);
            }
        }

        // Custom validator
        if (rules.custom) {
            const error = rules.custom(value, field);
            if (error) {
                this.addError(name, error);
            }
        }
    }

    /**
     * Get field validation rules
     * @param {HTMLElement} field
     */
    getFieldRules(field) {
        const rules = {};

        if (field.required) rules.required = true;
        if (field.minLength > 0) rules.minLength = field.minLength;
        if (field.maxLength > 0) rules.maxLength = field.maxLength;
        if (field.min) rules.min = parseFloat(field.min);
        if (field.max) rules.max = parseFloat(field.max);
        if (field.type === 'email') rules.email = true;
        if (field.type === 'tel') rules.phone = true;
        if (field.pattern) {
            rules.pattern = field.pattern;
            rules.patternMessage = field.title;
        }

        // Custom validation from data attributes
        if (field.dataset.validate) {
            try {
                const custom = new Function('value', 'field', field.dataset.validate);
                rules.custom = custom;
            } catch (e) {
                console.error('Invalid custom validation:', e);
            }
        }

        return rules;
    }

    /**
     * Get field label
     * @param {HTMLElement} field
     */
    getFieldLabel(field) {
        const label = this.form.querySelector(`label[for="${field.id}"]`);
        return label ? label.textContent.replace('*', '').trim() : field.name;
    }

    /**
     * Add error
     * @param {string} field
     * @param {string} message
     */
    addError(field, message) {
        if (!this.errors[field]) {
            this.errors[field] = [];
        }
        this.errors[field].push(message);
        this.displayFieldError(field, message);
    }

    /**
     * Display field error
     * @param {string} fieldName
     * @param {string} message
     */
    displayFieldError(fieldName, message) {
        const field = this.form.querySelector(`[name="${fieldName}"]`);
        if (!field) return;

        field.classList.add('is-invalid');
        
        let errorDiv = field.parentElement.querySelector('.invalid-feedback');
        if (!errorDiv) {
            errorDiv = document.createElement('div');
            errorDiv.className = 'invalid-feedback';
            field.parentElement.appendChild(errorDiv);
        }
        
        errorDiv.textContent = message;
    }

    /**
     * Clear all errors
     */
    clearErrors() {
        this.errors = {};
        this.form.querySelectorAll('.is-invalid').forEach(el => {
            el.classList.remove('is-invalid');
        });
        this.form.querySelectorAll('.invalid-feedback').forEach(el => {
            el.remove();
        });
    }

    /**
     * Display backend validation errors
     * @param {Object} backendErrors - Pydantic validation errors
     */
    displayBackendErrors(backendErrors) {
        this.clearErrors();

        if (Array.isArray(backendErrors)) {
            // Pydantic format: [{ loc: ['body', 'field'], msg: 'error' }]
            backendErrors.forEach(error => {
                const field = error.loc[error.loc.length - 1];
                this.addError(field, error.msg);
            });
        } else if (typeof backendErrors === 'object') {
            // Simple format: { field: 'error message' }
            Object.keys(backendErrors).forEach(field => {
                this.addError(field, backendErrors[field]);
            });
        } else if (typeof backendErrors === 'string') {
            // Generic error message
            toast.error(backendErrors);
        }
    }

    /**
     * Get form data as object
     * @returns {Object}
     */
    getFormData() {
        const formData = new FormData(this.form);
        const data = {};

        for (const [key, value] of formData.entries()) {
            // Convert numeric fields
            const field = this.form.querySelector(`[name="${key}"]`);
            if (field && field.type === 'number') {
                data[key] = value ? parseFloat(value) : null;
            } else {
                data[key] = value || null;
            }
        }

        return data;
    }

    /**
     * Set form data
     * @param {Object} data
     */
    setFormData(data) {
        Object.keys(data).forEach(key => {
            const field = this.form.querySelector(`[name="${key}"]`);
            if (field) {
                field.value = data[key] ?? '';
            }
        });
    }

    /**
     * Reset form
     */
    reset() {
        this.form.reset();
        this.clearErrors();
    }
}
```

---

### Step 3: Products Module

Create `public/assets/js/modules/products.js`:

```javascript
/**
 * Products Module
 * Handles all product-related functionality
 */

'use strict';

const Products = {
    table: null,
    currentProduct: null,

    /**
     * Initialize products page
     */
    async init() {
        console.log('[Products] Initializing...');

        // Initialize data table
        this.initTable();

        // Attach event listeners
        this.attachEventListeners();

        // Load products
        await this.loadProducts();
    },

    /**
     * Initialize data table
     */
    initTable() {
        this.table = new DataTable({
            container: '#products-table',
            columns: [
                { field: 'sku', label: 'SKU', sortable: true },
                { field: 'name', label: 'Product Name', sortable: true },
                { field: 'category', label: 'Category', sortable: true },
                { 
                    field: 'price', 
                    label: 'Price', 
                    sortable: true,
                    render: (value) => Utils.formatCurrency(value)
                },
                { 
                    field: 'cost', 
                    label: 'Cost', 
                    sortable: true,
                    render: (value) => Utils.formatCurrency(value)
                },
                { 
                    field: 'minimum_stock_level', 
                    label: 'Min Stock',
                    render: (value) => Utils.formatNumber(value)
                },
                {
                    field: 'is_active',
                    label: 'Status',
                    render: (value) => Utils.getStatusBadge(value)
                },
            ],
            actions: [
                {
                    label: 'Edit',
                    icon: '✏️',
                    variant: 'primary',
                    handler: 'Products.handleEdit',
                },
                {
                    label: 'Archive',
                    icon: '🗄️',
                    variant: 'warning',
                    handler: 'Products.handleArchive',
                    visible: (row) => row.is_active,
                },
                {
                    label: 'Activate',
                    icon: '✓',
                    variant: 'success',
                    handler: 'Products.handleActivate',
                    visible: (row) => !row.is_active,
                },
            ],
            searchable: true,
            sortable: true,
            pageable: true,
            pageSize: 10,
        });
    },

    /**
     * Attach event listeners
     */
    attachEventListeners() {
        // Create button
        document.getElementById('create-product-btn')?.addEventListener('click', () => {
            this.showCreateModal();
        });

        // Form submit
        document.getElementById('product-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleSubmit();
        });

        // Modal close
        document.querySelectorAll('[data-bs-dismiss="modal"]').forEach(btn => {
            btn.addEventListener('click', () => {
                this.closeModal();
            });
        });
    },

    /**
     * Load products
     */
    async loadProducts() {
        try {
            const params = {
                skip: 0,
                limit: 1000, // Load all for client-side filtering
                include_inactive: true,
            };

            const products = await apiClient.get('/products', params);
            console.log('[Products] Loaded:', products);

            this.table.setData(products);
            toast.success(`Loaded ${products.length} products`);
        } catch (error) {
            console.error('[Products] Failed to load:', error);
            toast.error(`Failed to load products: ${error.message}`);
        }
    },

    /**
     * Show create modal
     */
    showCreateModal() {
        this.currentProduct = null;
        document.getElementById('modal-title').textContent = 'Create Product';
        document.getElementById('product-form').reset();
        
        const modal = new bootstrap.Modal(document.getElementById('product-modal'));
        modal.show();
    },

    /**
     * Show edit modal
     */
    showEditModal(product) {
        this.currentProduct = product;
        document.getElementById('modal-title').textContent = 'Edit Product';
        
        const form = document.getElementById('product-form');
        const validator = new FormValidator(form);
        validator.setFormData(product);
        
        const modal = new bootstrap.Modal(document.getElementById('product-modal'));
        modal.show();
    },

    /**
     * Handle form submit
     */
    async handleSubmit() {
        const form = document.getElementById('product-form');
        const validator = new FormValidator(form);

        // Validate form
        if (!validator.validate()) {
            toast.error('Please fix validation errors');
            return;
        }

        const data = validator.getFormData();
        const submitBtn = form.querySelector('button[type="submit"]');
        
        try {
            Utils.showLoading(submitBtn);

            let result;
            if (this.currentProduct) {
                // Update existing
                result = await apiClient.put(`/products/${this.currentProduct.id}`, data);
                toast.success('Product updated successfully');
            } else {
                // Create new
                result = await apiClient.post('/products', data);
                toast.success('Product created successfully');
            }

            this.closeModal();
            await this.loadProducts();

        } catch (error) {
            console.error('[Products] Submit error:', error);
            
            if (error.status === 422 && error.data?.detail) {
                validator.displayBackendErrors(error.data.detail);
                toast.error('Validation failed');
            } else if (error.status === 409) {
                toast.error(error.data?.detail || 'Product with this SKU already exists');
            } else {
                toast.error(`Failed to save product: ${error.message}`);
            }
        } finally {
            Utils.hideLoading(submitBtn);
        }
    },

    /**
     * Handle edit action
     */
    handleEdit(product) {
        Products.showEditModal(product);
    },

    /**
     * Handle archive action
     */
    async handleArchive(product) {
        if (!Utils.confirm(`Archive product "${product.name}"?`)) {
            return;
        }

        try {
            await apiClient.patch(`/products/${product.id}/archive`);
            toast.success('Product archived successfully');
            await Products.loadProducts();
        } catch (error) {
            console.error('[Products] Archive error:', error);
            toast.error(`Failed to archive product: ${error.message}`);
        }
    },

    /**
     * Handle activate action
     */
    async handleActivate(product) {
        try {
            await apiClient.patch(`/products/${product.id}/activate`);
            toast.success('Product activated successfully');
            await Products.loadProducts();
        } catch (error) {
            console.error('[Products] Activate error:', error);
            toast.error(`Failed to activate product: ${error.message}`);
        }
    },

    /**
     * Close modal
     */
    closeModal() {
        const modal = bootstrap.Modal.getInstance(document.getElementById('product-modal'));
        if (modal) {
            modal.hide();
        }
        document.getElementById('product-form').reset();
        this.currentProduct = null;
    },
};

// Make functions globally accessible for table actions
window.Products = Products;
```

---

### Step 4: Products Page HTML

Create `public/products.html`:

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Products - Inventory Management</title>
    
    <link rel="icon" href="/assets/images/favicon.ico">
    <link rel="stylesheet" href="/assets/css/tabler.min.css">
    <link rel="stylesheet" href="/assets/css/tabler-icons.min.css">
    <link rel="stylesheet" href="/assets/css/app.css">
</head>
<body>
    <div class="page">
        <!-- Navigation -->
        <header class="navbar navbar-expand-md navbar-light d-print-none">
            <div class="container-xl">
                <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbar-menu">
                    <span class="navbar-toggler-icon"></span>
                </button>
                <h1 class="navbar-brand navbar-brand-autodark d-none-navbar-horizontal pe-0 pe-md-3">
                    <a href="/">Inventory Management</a>
                </h1>
                <div class="collapse navbar-collapse" id="navbar-menu">
                    <ul class="navbar-nav">
                        <li class="nav-item">
                            <a class="nav-link" href="/">Dashboard</a>
                        </li>
                        <li class="nav-item active">
                            <a class="nav-link" href="/products.html">Products</a>
                        </li>
                        <li class="nav-item">
                            <a class="nav-link" href="/warehouses.html">Warehouses</a>
                        </li>
                        <li class="nav-item">
                            <a class="nav-link" href="/inventory.html">Inventory</a>
                        </li>
                        <li class="nav-item">
                            <a class="nav-link" href="/transactions.html">Transactions</a>
                        </li>
                    </ul>
                </div>
            </div>
        </header>

        <div class="page-wrapper">
            <!-- Page Header -->
            <div class="page-header d-print-none">
                <div class="container-xl">
                    <div class="row g-2 align-items-center">
                        <div class="col">
                            <h2 class="page-title">Products</h2>
                            <div class="text-muted mt-1">Manage product catalog</div>
                        </div>
                        <div class="col-auto">
                            <button class="btn btn-primary" id="create-product-btn">
                                <svg xmlns="http://www.w3.org/2000/svg" class="icon" width="24" height="24" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round">
                                    <path stroke="none" d="M0 0h24v24H0z" fill="none"/>
                                    <line x1="12" y1="5" x2="12" y2="19" />
                                    <line x1="5" y1="12" x2="19" y2="12" />
                                </svg>
                                Create Product
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Page Body -->
            <div class="page-body">
                <div class="container-xl">
                    <div class="card">
                        <div class="card-body">
                            <div id="products-table"></div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- Product Modal -->
    <div class="modal fade" id="product-modal" tabindex="-1">
        <div class="modal-dialog modal-lg">
            <div class="modal-content">
                <div class="modal-header">
                    <h5 class="modal-title" id="modal-title">Create Product</h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                </div>
                <form id="product-form">
                    <div class="modal-body">
                        <div class="row">
                            <div class="col-md-6 mb-3">
                                <label class="form-label required">SKU</label>
                                <input type="text" name="sku" class="form-control" required maxlength="50">
                            </div>
                            <div class="col-md-6 mb-3">
                                <label class="form-label required">Product Name</label>
                                <input type="text" name="name" class="form-control" required maxlength="200">
                            </div>
                        </div>

                        <div class="mb-3">
                            <label class="form-label">Description</label>
                            <textarea name="description" class="form-control" rows="3"></textarea>
                        </div>

                        <div class="row">
                            <div class="col-md-6 mb-3">
                                <label class="form-label required">Category</label>
                                <input type="text" name="category" class="form-control" required maxlength="100">
                            </div>
                            <div class="col-md-6 mb-3">
                                <label class="form-label">Supplier Name</label>
                                <input type="text" name="supplier_name" class="form-control" maxlength="200">
                            </div>
                        </div>

                        <div class="row">
                            <div class="col-md-4 mb-3">
                                <label class="form-label required">Price (₹)</label>
                                <input type="number" name="price" class="form-control" required min="0" step="0.01">
                            </div>
                            <div class="col-md-4 mb-3">
                                <label class="form-label required">Cost (₹)</label>
                                <input type="number" name="cost" class="form-control" required min="0" step="0.01">
                            </div>
                            <div class="col-md-4 mb-3">
                                <label class="form-label">Minimum Stock Level</label>
                                <input type="number" name="minimum_stock_level" class="form-control" min="0" value="0">
                            </div>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                        <button type="submit" class="btn btn-primary">Save Product</button>
                    </div>
                </form>
            </div>
        </div>
    </div>

    <!-- Scripts -->
    <script src="/assets/js/lib/tabler.min.js"></script>
    <script src="/assets/js/core/config.js"></script>
    <script src="/assets/js/core/toast.js"></script>
    <script src="/assets/js/core/api-client.js"></script>
    <script src="/assets/js/core/utils.js"></script>
    <script src="/assets/js/core/table.js"></script>
    <script src="/assets/js/core/form-validator.js"></script>
    <script src="/assets/js/modules/products.js"></script>

    <script>
        document.addEventListener('DOMContentLoaded', () => {
            Products.init();
        });
    </script>
</body>
</html>
```

---

## Testing Phase 3

### 1. Access Products Page
```
http://localhost:9000/products.html
```

### 2. Test Features
- ✅ Products list loads
- ✅ Search functionality works
- ✅ Sorting columns works
- ✅ Pagination works
- ✅ Create product form validates
- ✅ Create product saves successfully
- ✅ Edit product loads data and saves
- ✅ Archive product works
- ✅ Activate product works
- ✅ Backend validation errors display
- ✅ Duplicate SKU error shows

---

## Verification Checklist

- [ ] Products table displays all products
- [ ] Search filters products correctly
- [ ] Column sorting works
- [ ] Pagination navigates correctly
- [ ] Create modal opens and closes
- [ ] Form validation works (client-side)
- [ ] Products save successfully
- [ ] Backend errors display in form
- [ ] Archive/activate actions work
- [ ] Toast notifications show
- [ ] No console errors

---

## Next Steps

1. ✅ Test all CRUD operations
2. ✅ Verify validation (client + server)
3. ✅ Test with edge cases (long names, special characters)
4. ✅ Commit changes to Git
5. ➡️ Proceed to **Phase 4: Warehouses Management**

---

## Phase Navigation

- **Previous**: [Phase 2 - Dashboard](./Phase-2-Dashboard.md)
- **Current**: Phase 3 - Products ✅
- **Next**: [Phase 4 - Warehouses Management](./Phase-4-Warehouses.md)

---

**Products management complete! Ready for warehouses! 🏭**
