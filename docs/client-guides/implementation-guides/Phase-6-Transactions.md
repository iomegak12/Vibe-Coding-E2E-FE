# Phase 6: Transactions Management

## Overview

This phase implements comprehensive transaction management for stock movements, including stock-in, stock-out, transfers between warehouses, and manual adjustments. Transactions automatically update inventory levels and provide complete audit trails.

**Duration**: ~5-6 hours  
**Complexity**: High  
**Dependencies**: Phase 0, Phase 1, Phase 2, Phase 3, Phase 4, Phase 5 complete

---

## Objectives

✅ Create stock-in transactions (receiving goods)  
✅ Create stock-out transactions (shipping/sales)  
✅ Transfer inventory between warehouses  
✅ Manual adjustment transactions  
✅ View transaction history with filters  
✅ Search transactions by type/product/warehouse  
✅ Automatic inventory updates  
✅ Transaction validation and error handling  

---

## Backend API Endpoints Used

| Method | Endpoint | Purpose |
|--------|----------|---------|
| `POST` | `/transactions/stock-in` | Record incoming stock |
| `POST` | `/transactions/stock-out` | Record outgoing stock |
| `POST` | `/transactions/transfer` | Transfer between warehouses |
| `POST` | `/transactions/adjustment` | Manual inventory adjustment |
| `GET` | `/transactions` | List all transactions with filters |
| `GET` | `/transactions/{id}` | Get single transaction |

---

## File Checklist

- [ ] `public/transactions.html` - Transactions page
- [ ] `public/assets/js/modules/transactions.js` - Transactions module logic
- [ ] `public/assets/css/transactions.css` - Transaction-specific styles

---

## Step-by-Step Implementation

### Step 1: Transaction Styles

Create `public/assets/css/transactions.css`:

```css
/**
 * Transaction-specific styles
 */

/* Transaction Type Badges */
.transaction-badge {
    padding: 0.25rem 0.5rem;
    border-radius: 0.25rem;
    font-size: 0.75rem;
    font-weight: 600;
    text-transform: uppercase;
}

.transaction-badge.stock-in {
    background-color: #d1f4e0;
    color: #0f5132;
}

.transaction-badge.stock-out {
    background-color: #f8d7da;
    color: #842029;
}

.transaction-badge.transfer {
    background-color: #cfe2ff;
    color: #084298;
}

.transaction-badge.adjustment {
    background-color: #fff3cd;
    color: #664d03;
}

/* Transaction Type Cards */
.transaction-type-card {
    cursor: pointer;
    transition: var(--transition);
    border: 2px solid transparent;
}

.transaction-type-card:hover {
    border-color: var(--primary-color);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.transaction-type-card.selected {
    border-color: var(--primary-color);
    background-color: rgba(var(--primary-rgb), 0.05);
}

.transaction-type-icon {
    font-size: 2rem;
    margin-bottom: 0.5rem;
}

/* Warehouse Transfer Display */
.warehouse-transfer {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-size: 0.875rem;
}

.warehouse-arrow {
    color: var(--text-secondary);
}

/* Quantity Display with Direction */
.quantity-with-direction {
    display: flex;
    align-items: center;
    gap: 0.25rem;
}

.quantity-direction {
    font-size: 1.25rem;
    font-weight: bold;
}

.quantity-direction.increase {
    color: var(--success);
}

.quantity-direction.decrease {
    color: var(--danger);
}

/* Notes Display */
.transaction-notes {
    max-width: 300px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 0.875rem;
    color: var(--text-secondary);
}

/* Filter Section */
.filter-section {
    background-color: var(--bg-light);
    padding: 1rem;
    border-radius: 0.5rem;
    margin-bottom: 1rem;
}
```

---

### Step 2: Transactions Module

Create `public/assets/js/modules/transactions.js`:

```javascript
/**
 * Transactions Module
 * Handles all transaction-related functionality
 */

'use strict';

const Transactions = {
    table: null,
    products: [],
    warehouses: [],
    currentTransactionType: null,

    // Transaction types
    TYPES: {
        STOCK_IN: 'stock-in',
        STOCK_OUT: 'stock-out',
        TRANSFER: 'transfer',
        ADJUSTMENT: 'adjustment',
    },

    /**
     * Initialize transactions page
     */
    async init() {
        console.log('[Transactions] Initializing...');

        // Load reference data
        await this.loadReferenceData();

        // Initialize data table
        this.initTable();

        // Attach event listeners
        this.attachEventListeners();

        // Load transactions
        await this.loadTransactions();
    },

    /**
     * Load products and warehouses for dropdowns
     */
    async loadReferenceData() {
        try {
            const [products, warehouses] = await Promise.all([
                apiClient.get('/products', { limit: 1000, include_inactive: false }),
                apiClient.get('/warehouses', { limit: 1000, include_inactive: false }),
            ]);

            this.products = products;
            this.warehouses = warehouses;

            this.populateDropdowns();
        } catch (error) {
            console.error('[Transactions] Failed to load reference data:', error);
            toast.error('Failed to load products/warehouses');
        }
    },

    /**
     * Populate dropdowns
     */
    populateDropdowns() {
        // Product dropdowns
        const productSelects = document.querySelectorAll('.product-select');
        const productOptions = '<option value="">Select Product</option>' +
            this.products.map(p => `<option value="${p.id}">${p.name} (${p.sku})</option>`).join('');

        productSelects.forEach(select => {
            select.innerHTML = productOptions;
        });

        // Warehouse dropdowns
        const warehouseSelects = document.querySelectorAll('.warehouse-select');
        const warehouseOptions = '<option value="">Select Warehouse</option>' +
            this.warehouses.map(w => `<option value="${w.id}">${w.name} (${w.code})</option>`).join('');

        warehouseSelects.forEach(select => {
            select.innerHTML = warehouseOptions;
        });

        // Filter dropdowns
        const filterProduct = document.getElementById('filter-product');
        if (filterProduct) {
            filterProduct.innerHTML = '<option value="">All Products</option>' +
                this.products.map(p => `<option value="${p.id}">${p.name} (${p.sku})</option>`).join('');
        }

        const filterWarehouse = document.getElementById('filter-warehouse');
        if (filterWarehouse) {
            filterWarehouse.innerHTML = '<option value="">All Warehouses</option>' +
                this.warehouses.map(w => `<option value="${w.id}">${w.name} (${w.code})</option>`).join('');
        }
    },

    /**
     * Initialize data table
     */
    initTable() {
        this.table = new DataTable({
            container: '#transactions-table',
            columns: [
                {
                    field: 'transaction_type',
                    label: 'Type',
                    sortable: true,
                    render: (value) => {
                        const typeClass = value.replace('_', '-');
                        const typeLabel = value.split('_').map(w => 
                            w.charAt(0).toUpperCase() + w.slice(1)
                        ).join(' ');
                        return `<span class="transaction-badge ${typeClass}">${typeLabel}</span>`;
                    }
                },
                {
                    field: 'product_name',
                    label: 'Product',
                    sortable: true,
                    render: (value, row) => {
                        return `
                            <div>
                                <strong>${value || 'Unknown'}</strong><br>
                                <small class="text-muted">${row.product_sku || 'N/A'}</small>
                            </div>
                        `;
                    }
                },
                {
                    field: 'warehouse_name',
                    label: 'Warehouse',
                    sortable: true,
                    render: (value, row) => {
                        if (row.transaction_type === 'transfer') {
                            return `
                                <div class="warehouse-transfer">
                                    <span>${row.source_warehouse_name || 'N/A'}</span>
                                    <span class="warehouse-arrow">→</span>
                                    <span>${row.destination_warehouse_name || 'N/A'}</span>
                                </div>
                            `;
                        }
                        return value || 'N/A';
                    }
                },
                {
                    field: 'quantity',
                    label: 'Quantity',
                    sortable: true,
                    render: (value, row) => {
                        let direction = '';
                        let className = '';

                        if (row.transaction_type === 'stock_in' || row.transaction_type === 'adjustment') {
                            direction = '+';
                            className = 'increase';
                        } else if (row.transaction_type === 'stock_out') {
                            direction = '-';
                            className = 'decrease';
                        }

                        return `
                            <div class="quantity-with-direction">
                                ${direction ? `<span class="quantity-direction ${className}">${direction}</span>` : ''}
                                <strong>${Utils.formatNumber(value)}</strong>
                            </div>
                        `;
                    }
                },
                {
                    field: 'notes',
                    label: 'Notes',
                    render: (value) => {
                        if (!value) return '-';
                        return `<div class="transaction-notes" title="${value}">${value}</div>`;
                    }
                },
                {
                    field: 'created_at',
                    label: 'Date',
                    sortable: true,
                    render: (value) => Utils.formatDateTime(value)
                },
            ],
            searchable: true,
            sortable: true,
            pageable: true,
            pageSize: 20,
        });
    },

    /**
     * Attach event listeners
     */
    attachEventListeners() {
        // Create transaction button
        document.getElementById('create-transaction-btn')?.addEventListener('click', () => {
            this.showTypeSelectionModal();
        });

        // Transaction type cards
        document.querySelectorAll('.transaction-type-card').forEach(card => {
            card.addEventListener('click', (e) => {
                this.selectTransactionType(card.dataset.type);
            });
        });

        // Form submits
        document.getElementById('stock-in-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleStockInSubmit();
        });

        document.getElementById('stock-out-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleStockOutSubmit();
        });

        document.getElementById('transfer-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleTransferSubmit();
        });

        document.getElementById('adjustment-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleAdjustmentSubmit();
        });

        // Filter changes
        document.getElementById('filter-type')?.addEventListener('change', () => {
            this.applyFilters();
        });

        document.getElementById('filter-product')?.addEventListener('change', () => {
            this.applyFilters();
        });

        document.getElementById('filter-warehouse')?.addEventListener('change', () => {
            this.applyFilters();
        });

        // Modal close handlers
        document.querySelectorAll('[data-bs-dismiss="modal"]').forEach(btn => {
            btn.addEventListener('click', () => {
                this.closeAllModals();
            });
        });
    },

    /**
     * Show type selection modal
     */
    showTypeSelectionModal() {
        this.currentTransactionType = null;
        
        // Reset selection
        document.querySelectorAll('.transaction-type-card').forEach(card => {
            card.classList.remove('selected');
        });

        const modal = new bootstrap.Modal(document.getElementById('type-selection-modal'));
        modal.show();
    },

    /**
     * Select transaction type
     */
    selectTransactionType(type) {
        this.currentTransactionType = type;

        // Update UI
        document.querySelectorAll('.transaction-type-card').forEach(card => {
            card.classList.toggle('selected', card.dataset.type === type);
        });

        // Close type selection and show form
        const typeModal = bootstrap.Modal.getInstance(document.getElementById('type-selection-modal'));
        if (typeModal) typeModal.hide();

        // Show appropriate form modal
        this.showFormModal(type);
    },

    /**
     * Show form modal for transaction type
     */
    showFormModal(type) {
        const modalMap = {
            'stock-in': 'stock-in-modal',
            'stock-out': 'stock-out-modal',
            'transfer': 'transfer-modal',
            'adjustment': 'adjustment-modal',
        };

        const modalId = modalMap[type];
        if (!modalId) return;

        // Reset form
        const form = document.getElementById(modalId.replace('-modal', '-form'));
        if (form) form.reset();

        const modal = new bootstrap.Modal(document.getElementById(modalId));
        modal.show();
    },

    /**
     * Handle stock-in submit
     */
    async handleStockInSubmit() {
        const form = document.getElementById('stock-in-form');
        const validator = new FormValidator(form);

        if (!validator.validate()) {
            toast.error('Please fix validation errors');
            return;
        }

        const data = validator.getFormData();
        const submitBtn = form.querySelector('button[type="submit"]');

        try {
            Utils.showLoading(submitBtn);

            await apiClient.post('/transactions/stock-in', data);
            toast.success('Stock-in transaction recorded successfully');

            this.closeAllModals();
            await this.loadTransactions();

        } catch (error) {
            console.error('[Transactions] Stock-in error:', error);

            if (error.status === 422 && error.data?.detail) {
                validator.displayBackendErrors(error.data.detail);
            } else if (error.status === 404) {
                toast.error('Product or warehouse not found');
            } else {
                toast.error(`Failed to record transaction: ${error.message}`);
            }
        } finally {
            Utils.hideLoading(submitBtn);
        }
    },

    /**
     * Handle stock-out submit
     */
    async handleStockOutSubmit() {
        const form = document.getElementById('stock-out-form');
        const validator = new FormValidator(form);

        if (!validator.validate()) {
            toast.error('Please fix validation errors');
            return;
        }

        const data = validator.getFormData();
        const submitBtn = form.querySelector('button[type="submit"]');

        try {
            Utils.showLoading(submitBtn);

            await apiClient.post('/transactions/stock-out', data);
            toast.success('Stock-out transaction recorded successfully');

            this.closeAllModals();
            await this.loadTransactions();

        } catch (error) {
            console.error('[Transactions] Stock-out error:', error);

            if (error.status === 422 && error.data?.detail) {
                validator.displayBackendErrors(error.data.detail);
            } else if (error.status === 400 && error.message.includes('Insufficient inventory')) {
                toast.error('Insufficient inventory for this transaction');
            } else if (error.status === 404) {
                toast.error('Product or warehouse not found');
            } else {
                toast.error(`Failed to record transaction: ${error.message}`);
            }
        } finally {
            Utils.hideLoading(submitBtn);
        }
    },

    /**
     * Handle transfer submit
     */
    async handleTransferSubmit() {
        const form = document.getElementById('transfer-form');
        const validator = new FormValidator(form);

        if (!validator.validate()) {
            toast.error('Please fix validation errors');
            return;
        }

        const data = validator.getFormData();

        // Validate source != destination
        if (data.source_warehouse_id === data.destination_warehouse_id) {
            toast.error('Source and destination warehouses must be different');
            return;
        }

        const submitBtn = form.querySelector('button[type="submit"]');

        try {
            Utils.showLoading(submitBtn);

            await apiClient.post('/transactions/transfer', data);
            toast.success('Transfer transaction recorded successfully');

            this.closeAllModals();
            await this.loadTransactions();

        } catch (error) {
            console.error('[Transactions] Transfer error:', error);

            if (error.status === 422 && error.data?.detail) {
                validator.displayBackendErrors(error.data.detail);
            } else if (error.status === 400 && error.message.includes('Insufficient inventory')) {
                toast.error('Insufficient inventory at source warehouse');
            } else if (error.status === 404) {
                toast.error('Product or warehouse not found');
            } else {
                toast.error(`Failed to record transaction: ${error.message}`);
            }
        } finally {
            Utils.hideLoading(submitBtn);
        }
    },

    /**
     * Handle adjustment submit
     */
    async handleAdjustmentSubmit() {
        const form = document.getElementById('adjustment-form');
        const validator = new FormValidator(form);

        if (!validator.validate()) {
            toast.error('Please fix validation errors');
            return;
        }

        const data = validator.getFormData();
        const submitBtn = form.querySelector('button[type="submit"]');

        try {
            Utils.showLoading(submitBtn);

            await apiClient.post('/transactions/adjustment', data);
            toast.success('Adjustment transaction recorded successfully');

            this.closeAllModals();
            await this.loadTransactions();

        } catch (error) {
            console.error('[Transactions] Adjustment error:', error);

            if (error.status === 422 && error.data?.detail) {
                validator.displayBackendErrors(error.data.detail);
            } else if (error.status === 400 && error.message.includes('negative inventory')) {
                toast.error('Adjustment would result in negative inventory');
            } else if (error.status === 404) {
                toast.error('Product or warehouse not found');
            } else {
                toast.error(`Failed to record transaction: ${error.message}`);
            }
        } finally {
            Utils.hideLoading(submitBtn);
        }
    },

    /**
     * Load transactions
     */
    async loadTransactions() {
        try {
            const params = {
                skip: 0,
                limit: 1000,
            };

            // Apply filters
            const typeFilter = document.getElementById('filter-type')?.value;
            const productFilter = document.getElementById('filter-product')?.value;
            const warehouseFilter = document.getElementById('filter-warehouse')?.value;

            if (typeFilter) params.transaction_type = typeFilter;
            if (productFilter) params.product_id = productFilter;
            if (warehouseFilter) params.warehouse_id = warehouseFilter;

            const transactions = await apiClient.get('/transactions', params);
            console.log('[Transactions] Loaded:', transactions);

            // Enrich with product/warehouse details
            const enriched = this.enrichTransactionData(transactions);

            this.table.setData(enriched);
            toast.success(`Loaded ${transactions.length} transactions`);

        } catch (error) {
            console.error('[Transactions] Failed to load:', error);
            toast.error(`Failed to load transactions: ${error.message}`);
        }
    },

    /**
     * Apply filters
     */
    async applyFilters() {
        await this.loadTransactions();
    },

    /**
     * Enrich transaction data with product/warehouse details
     */
    enrichTransactionData(transactions) {
        return transactions.map(txn => {
            const product = this.products.find(p => p.id === txn.product_id);
            const warehouse = this.warehouses.find(w => w.id === txn.warehouse_id);
            
            const enriched = {
                ...txn,
                product_name: product?.name,
                product_sku: product?.sku,
                warehouse_name: warehouse?.name,
            };

            // For transfers, add source/destination warehouse names
            if (txn.transaction_type === 'transfer') {
                const sourceWarehouse = this.warehouses.find(w => w.id === txn.source_warehouse_id);
                const destWarehouse = this.warehouses.find(w => w.id === txn.destination_warehouse_id);
                enriched.source_warehouse_name = sourceWarehouse?.name;
                enriched.destination_warehouse_name = destWarehouse?.name;
            }

            return enriched;
        });
    },

    /**
     * Close all modals
     */
    closeAllModals() {
        const modalIds = [
            'type-selection-modal',
            'stock-in-modal',
            'stock-out-modal',
            'transfer-modal',
            'adjustment-modal',
        ];

        modalIds.forEach(id => {
            const modalEl = document.getElementById(id);
            const modal = bootstrap.Modal.getInstance(modalEl);
            if (modal) modal.hide();
        });

        this.currentTransactionType = null;
    },
};

// Make globally accessible
window.Transactions = Transactions;
```

---

### Step 3: Transactions Page HTML

Create `public/transactions.html`:

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Transactions - Inventory Management</title>
    
    <link rel="icon" href="/assets/images/favicon.ico">
    <link rel="stylesheet" href="/assets/css/tabler.min.css">
    <link rel="stylesheet" href="/assets/css/tabler-icons.min.css">
    <link rel="stylesheet" href="/assets/css/app.css">
    <link rel="stylesheet" href="/assets/css/transactions.css">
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
                        <li class="nav-item">
                            <a class="nav-link" href="/products.html">Products</a>
                        </li>
                        <li class="nav-item">
                            <a class="nav-link" href="/warehouses.html">Warehouses</a>
                        </li>
                        <li class="nav-item">
                            <a class="nav-link" href="/inventory.html">Inventory</a>
                        </li>
                        <li class="nav-item active">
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
                            <h2 class="page-title">Transactions</h2>
                            <div class="text-muted mt-1">Manage stock movements and adjustments</div>
                        </div>
                        <div class="col-auto">
                            <button class="btn btn-primary" id="create-transaction-btn">
                                <svg xmlns="http://www.w3.org/2000/svg" class="icon" width="24" height="24" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round">
                                    <path stroke="none" d="M0 0h24v24H0z" fill="none"/>
                                    <line x1="12" y1="5" x2="12" y2="19" />
                                    <line x1="5" y1="12" x2="19" y2="12" />
                                </svg>
                                Create Transaction
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Page Body -->
            <div class="page-body">
                <div class="container-xl">
                    <div class="card">
                        <div class="card-header">
                            <h3 class="card-title">Filters</h3>
                        </div>
                        <div class="card-body">
                            <div class="row">
                                <div class="col-md-4">
                                    <label class="form-label">Transaction Type</label>
                                    <select id="filter-type" class="form-select">
                                        <option value="">All Types</option>
                                        <option value="stock_in">Stock In</option>
                                        <option value="stock_out">Stock Out</option>
                                        <option value="transfer">Transfer</option>
                                        <option value="adjustment">Adjustment</option>
                                    </select>
                                </div>
                                <div class="col-md-4">
                                    <label class="form-label">Product</label>
                                    <select id="filter-product" class="form-select">
                                        <option value="">All Products</option>
                                    </select>
                                </div>
                                <div class="col-md-4">
                                    <label class="form-label">Warehouse</label>
                                    <select id="filter-warehouse" class="form-select">
                                        <option value="">All Warehouses</option>
                                    </select>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div class="card mt-3">
                        <div class="card-body">
                            <div id="transactions-table"></div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- Type Selection Modal -->
    <div class="modal fade" id="type-selection-modal" tabindex="-1">
        <div class="modal-dialog modal-lg">
            <div class="modal-content">
                <div class="modal-header">
                    <h5 class="modal-title">Select Transaction Type</h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                </div>
                <div class="modal-body">
                    <div class="row">
                        <div class="col-md-6 mb-3">
                            <div class="transaction-type-card card" data-type="stock-in">
                                <div class="card-body text-center">
                                    <div class="transaction-type-icon">📦</div>
                                    <h5>Stock In</h5>
                                    <p class="text-muted">Receive goods into warehouse</p>
                                </div>
                            </div>
                        </div>
                        <div class="col-md-6 mb-3">
                            <div class="transaction-type-card card" data-type="stock-out">
                                <div class="card-body text-center">
                                    <div class="transaction-type-icon">📤</div>
                                    <h5>Stock Out</h5>
                                    <p class="text-muted">Ship or sell products</p>
                                </div>
                            </div>
                        </div>
                        <div class="col-md-6 mb-3">
                            <div class="transaction-type-card card" data-type="transfer">
                                <div class="card-body text-center">
                                    <div class="transaction-type-icon">🔄</div>
                                    <h5>Transfer</h5>
                                    <p class="text-muted">Move between warehouses</p>
                                </div>
                            </div>
                        </div>
                        <div class="col-md-6 mb-3">
                            <div class="transaction-type-card card" data-type="adjustment">
                                <div class="card-body text-center">
                                    <div class="transaction-type-icon">⚙️</div>
                                    <h5>Adjustment</h5>
                                    <p class="text-muted">Manual quantity correction</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- Stock In Modal -->
    <div class="modal fade" id="stock-in-modal" tabindex="-1">
        <div class="modal-dialog">
            <div class="modal-content">
                <div class="modal-header">
                    <h5 class="modal-title">📦 Stock In</h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                </div>
                <form id="stock-in-form">
                    <div class="modal-body">
                        <div class="mb-3">
                            <label class="form-label required">Product</label>
                            <select name="product_id" class="form-select product-select" required>
                                <option value="">Select Product</option>
                            </select>
                        </div>

                        <div class="mb-3">
                            <label class="form-label required">Warehouse</label>
                            <select name="warehouse_id" class="form-select warehouse-select" required>
                                <option value="">Select Warehouse</option>
                            </select>
                        </div>

                        <div class="mb-3">
                            <label class="form-label required">Quantity</label>
                            <input type="number" name="quantity" class="form-control" min="1" required>
                        </div>

                        <div class="mb-3">
                            <label class="form-label">Notes</label>
                            <textarea name="notes" class="form-control" rows="2" placeholder="Optional notes..."></textarea>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                        <button type="submit" class="btn btn-primary">Record Stock In</button>
                    </div>
                </form>
            </div>
        </div>
    </div>

    <!-- Stock Out Modal -->
    <div class="modal fade" id="stock-out-modal" tabindex="-1">
        <div class="modal-dialog">
            <div class="modal-content">
                <div class="modal-header">
                    <h5 class="modal-title">📤 Stock Out</h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                </div>
                <form id="stock-out-form">
                    <div class="modal-body">
                        <div class="mb-3">
                            <label class="form-label required">Product</label>
                            <select name="product_id" class="form-select product-select" required>
                                <option value="">Select Product</option>
                            </select>
                        </div>

                        <div class="mb-3">
                            <label class="form-label required">Warehouse</label>
                            <select name="warehouse_id" class="form-select warehouse-select" required>
                                <option value="">Select Warehouse</option>
                            </select>
                        </div>

                        <div class="mb-3">
                            <label class="form-label required">Quantity</label>
                            <input type="number" name="quantity" class="form-control" min="1" required>
                        </div>

                        <div class="mb-3">
                            <label class="form-label">Notes</label>
                            <textarea name="notes" class="form-control" rows="2" placeholder="Optional notes..."></textarea>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                        <button type="submit" class="btn btn-danger">Record Stock Out</button>
                    </div>
                </form>
            </div>
        </div>
    </div>

    <!-- Transfer Modal -->
    <div class="modal fade" id="transfer-modal" tabindex="-1">
        <div class="modal-dialog">
            <div class="modal-content">
                <div class="modal-header">
                    <h5 class="modal-title">🔄 Transfer</h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                </div>
                <form id="transfer-form">
                    <div class="modal-body">
                        <div class="mb-3">
                            <label class="form-label required">Product</label>
                            <select name="product_id" class="form-select product-select" required>
                                <option value="">Select Product</option>
                            </select>
                        </div>

                        <div class="mb-3">
                            <label class="form-label required">From Warehouse</label>
                            <select name="source_warehouse_id" class="form-select warehouse-select" required>
                                <option value="">Select Source Warehouse</option>
                            </select>
                        </div>

                        <div class="mb-3">
                            <label class="form-label required">To Warehouse</label>
                            <select name="destination_warehouse_id" class="form-select warehouse-select" required>
                                <option value="">Select Destination Warehouse</option>
                            </select>
                        </div>

                        <div class="mb-3">
                            <label class="form-label required">Quantity</label>
                            <input type="number" name="quantity" class="form-control" min="1" required>
                        </div>

                        <div class="mb-3">
                            <label class="form-label">Notes</label>
                            <textarea name="notes" class="form-control" rows="2" placeholder="Optional notes..."></textarea>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                        <button type="submit" class="btn btn-info">Record Transfer</button>
                    </div>
                </form>
            </div>
        </div>
    </div>

    <!-- Adjustment Modal -->
    <div class="modal fade" id="adjustment-modal" tabindex="-1">
        <div class="modal-dialog">
            <div class="modal-content">
                <div class="modal-header">
                    <h5 class="modal-title">⚙️ Adjustment</h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                </div>
                <form id="adjustment-form">
                    <div class="modal-body">
                        <div class="mb-3">
                            <label class="form-label required">Product</label>
                            <select name="product_id" class="form-select product-select" required>
                                <option value="">Select Product</option>
                            </select>
                        </div>

                        <div class="mb-3">
                            <label class="form-label required">Warehouse</label>
                            <select name="warehouse_id" class="form-select warehouse-select" required>
                                <option value="">Select Warehouse</option>
                            </select>
                        </div>

                        <div class="mb-3">
                            <label class="form-label required">Adjustment</label>
                            <input type="number" name="adjustment" class="form-control" placeholder="e.g., +10 or -5" required>
                            <small class="form-hint">Enter positive number to add, negative to subtract</small>
                        </div>

                        <div class="mb-3">
                            <label class="form-label required">Reason</label>
                            <textarea name="notes" class="form-control" rows="2" placeholder="Reason for adjustment..." required></textarea>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                        <button type="submit" class="btn btn-warning">Record Adjustment</button>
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
    <script src="/assets/js/modules/transactions.js"></script>

    <script>
        document.addEventListener('DOMContentLoaded', () => {
            Transactions.init();
        });
    </script>
</body>
</html>
```

---

## Testing Phase 6

### 1. Access Transactions Page
```
http://localhost:9000/transactions.html
```

### 2. Test Features
- ✅ Transaction type selection modal
- ✅ Stock-in creates transaction and updates inventory
- ✅ Stock-out validates available quantity
- ✅ Transfer validates source != destination
- ✅ Adjustment accepts positive/negative values
- ✅ Filters work (type, product, warehouse)
- ✅ Transaction history displays correctly
- ✅ Transfer shows source → destination
- ✅ Quantity indicators (+/-) correct
- ✅ Inventory automatically updated

---

## Verification Checklist

- [ ] Type selection modal shows 4 transaction types
- [ ] Stock-in increases inventory
- [ ] Stock-out decreases inventory and validates quantity
- [ ] Transfer moves stock between warehouses
- [ ] Adjustment allows positive/negative changes
- [ ] Insufficient stock errors handled
- [ ] Filters narrow down results correctly
- [ ] Transaction badges colored by type
- [ ] Notes display in table
- [ ] No console errors

---

## Next Steps

1. ✅ Test all transaction types
2. ✅ Verify inventory auto-updates
3. ✅ Test filters thoroughly
4. ✅ Verify validation logic
5. ✅ Commit changes to Git
6. ➡️ Proceed to **Phase 7: Polish & Optimization**

---

## Phase Navigation

- **Previous**: [Phase 5 - Inventory](./Phase-5-Inventory.md)
- **Current**: Phase 6 - Transactions ✅
- **Next**: [Phase 7 - Polish & Optimization](./Phase-7-Polish.md)

---

**Transactions complete! One more phase to go! 🚀**
