# Phase 5: Inventory Management

## Overview

This phase implements inventory management functionality, allowing users to track stock levels of products across different warehouses. This is a critical module that connects products and warehouses together.

**Duration**: ~4-5 hours  
**Complexity**: Medium-High  
**Dependencies**: Phase 0, Phase 1, Phase 2, Phase 3, Phase 4 complete

---

## Objectives

✅ Create inventory listing page with filtering  
✅ Display inventory by product-warehouse combination  
✅ Create new inventory records  
✅ Update inventory quantities  
✅ Adjust inventory with delta values  
✅ Low stock alerts visualization  
✅ Product-warehouse inventory lookup  
✅ Archive/activate inventory records  

---

## Backend API Endpoints Used

| Method | Endpoint | Purpose |
|--------|----------|---------|
| `GET` | `/inventory` | List inventory with filtering |
| `GET` | `/inventory/{id}` | Get single inventory record |
| `GET` | `/inventory/low-stock` | Get low stock items |
| `GET` | `/inventory/product/{product_id}/warehouse/{warehouse_id}` | Get specific inventory |
| `POST` | `/inventory` | Create inventory record |
| `PUT` | `/inventory/{id}` | Update inventory quantity |
| `PATCH` | `/inventory/{id}/adjust` | Adjust quantity by delta |
| `PATCH` | `/inventory/{id}/archive` | Archive inventory |
| `PATCH` | `/inventory/{id}/activate` | Activate inventory |

---

## File Checklist

- [ ] `public/inventory.html` - Inventory page
- [ ] `public/assets/js/modules/inventory.js` - Inventory module logic
- [ ] `public/assets/css/inventory.css` - Inventory-specific styles

---

## Step-by-Step Implementation

### Step 1: Inventory Styles

Create `public/assets/css/inventory.css`:

```css
/**
 * Inventory-specific styles
 */

/* Low Stock Indicator */
.stock-indicator {
    display: inline-block;
    width: 10px;
    height: 10px;
    border-radius: 50%;
    margin-right: 5px;
}

.stock-indicator.low {
    background-color: var(--danger);
}

.stock-indicator.medium {
    background-color: var(--warning);
}

.stock-indicator.good {
    background-color: var(--success);
}

/* Quantity Display */
.quantity-display {
    font-size: 1.25rem;
    font-weight: 600;
}

.quantity-display.low {
    color: var(--danger);
}

.quantity-display.medium {
    color: var(--warning);
}

.quantity-display.good {
    color: var(--success);
}

/* Adjustment Form */
.adjustment-input {
    max-width: 150px;
}

.adjustment-reason {
    font-size: 0.875rem;
    color: var(--text-secondary);
}

/* Filter Pills */
.filter-pills {
    display: flex;
    gap: 0.5rem;
    flex-wrap: wrap;
    margin-bottom: 1rem;
}

.filter-pill {
    padding: 0.25rem 0.75rem;
    border-radius: 1rem;
    font-size: 0.875rem;
    cursor: pointer;
    border: 1px solid var(--border-color);
    background: white;
    transition: var(--transition);
}

.filter-pill.active {
    background: var(--primary-color);
    color: white;
    border-color: var(--primary-color);
}

.filter-pill:hover {
    border-color: var(--primary-color);
}
```

---

### Step 2: Inventory Module

Create `public/assets/js/modules/inventory.js`:

```javascript
/**
 * Inventory Module
 * Handles all inventory-related functionality
 */

'use strict';

const Inventory = {
    table: null,
    currentInventory: null,
    products: [],
    warehouses: [],
    filterMode: 'all', // 'all', 'low-stock', 'by-product', 'by-warehouse'

    /**
     * Initialize inventory page
     */
    async init() {
        console.log('[Inventory] Initializing...');

        // Load reference data first
        await this.loadReferenceData();

        // Initialize data table
        this.initTable();

        // Attach event listeners
        this.attachEventListeners();

        // Load inventory
        await this.loadInventory();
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

            // Populate dropdowns
            this.populateDropdowns();
        } catch (error) {
            console.error('[Inventory] Failed to load reference data:', error);
            toast.error('Failed to load products/warehouses');
        }
    },

    /**
     * Populate product and warehouse dropdowns
     */
    populateDropdowns() {
        // Product dropdown
        const productSelect = document.getElementById('filter-product');
        if (productSelect) {
            productSelect.innerHTML = '<option value="">All Products</option>' +
                this.products.map(p => `<option value="${p.id}">${p.name} (${p.sku})</option>`).join('');
        }

        const formProductSelect = document.getElementById('product_id');
        if (formProductSelect) {
            formProductSelect.innerHTML = '<option value="">Select Product</option>' +
                this.products.map(p => `<option value="${p.id}">${p.name} (${p.sku})</option>`).join('');
        }

        // Warehouse dropdown
        const warehouseSelect = document.getElementById('filter-warehouse');
        if (warehouseSelect) {
            warehouseSelect.innerHTML = '<option value="">All Warehouses</option>' +
                this.warehouses.map(w => `<option value="${w.id}">${w.name} (${w.code})</option>`).join('');
        }

        const formWarehouseSelect = document.getElementById('warehouse_id');
        if (formWarehouseSelect) {
            formWarehouseSelect.innerHTML = '<option value="">Select Warehouse</option>' +
                this.warehouses.map(w => `<option value="${w.id}">${w.name} (${w.code})</option>`).join('');
        }
    },

    /**
     * Initialize data table
     */
    initTable() {
        this.table = new DataTable({
            container: '#inventory-table',
            columns: [
                { 
                    field: 'product_sku', 
                    label: 'Product',
                    sortable: true,
                    render: (value, row) => {
                        return `
                            <div>
                                <strong>${row.product_name || 'Unknown'}</strong><br>
                                <small class="text-muted">${value || 'N/A'}</small>
                            </div>
                        `;
                    }
                },
                { 
                    field: 'warehouse_name', 
                    label: 'Warehouse',
                    sortable: true,
                    render: (value, row) => {
                        return `
                            <div>
                                <strong>${value || 'Unknown'}</strong><br>
                                <small class="text-muted">${row.warehouse_location || ''}</small>
                            </div>
                        `;
                    }
                },
                { 
                    field: 'quantity', 
                    label: 'Quantity', 
                    sortable: true,
                    render: (value, row) => {
                        const minStock = row.minimum_stock_level || 0;
                        const status = value <= minStock ? 'low' : value <= minStock * 1.5 ? 'medium' : 'good';
                        
                        return `
                            <div class="d-flex align-items-center">
                                <span class="stock-indicator ${status}"></span>
                                <span class="quantity-display ${status}">${Utils.formatNumber(value)}</span>
                            </div>
                        `;
                    }
                },
                { 
                    field: 'minimum_stock_level', 
                    label: 'Min Stock',
                    render: (value) => Utils.formatNumber(value || 0)
                },
                {
                    field: 'is_active',
                    label: 'Status',
                    render: (value) => Utils.getStatusBadge(value)
                },
            ],
            actions: [
                {
                    label: 'Update',
                    icon: '📝',
                    variant: 'primary',
                    handler: 'Inventory.handleUpdate',
                },
                {
                    label: 'Adjust',
                    icon: '±',
                    variant: 'info',
                    handler: 'Inventory.handleAdjust',
                },
                {
                    label: 'Archive',
                    icon: '🗄️',
                    variant: 'warning',
                    handler: 'Inventory.handleArchive',
                    visible: (row) => row.is_active,
                },
                {
                    label: 'Activate',
                    icon: '✓',
                    variant: 'success',
                    handler: 'Inventory.handleActivate',
                    visible: (row) => !row.is_active,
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
        // Create button
        document.getElementById('create-inventory-btn')?.addEventListener('click', () => {
            this.showCreateModal();
        });

        // Filter mode buttons
        document.querySelectorAll('.filter-pill').forEach(pill => {
            pill.addEventListener('click', (e) => {
                this.setFilterMode(e.target.dataset.mode);
            });
        });

        // Filter dropdowns
        document.getElementById('filter-product')?.addEventListener('change', () => {
            this.applyFilters();
        });

        document.getElementById('filter-warehouse')?.addEventListener('change', () => {
            this.applyFilters();
        });

        // Form submits
        document.getElementById('inventory-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleCreateSubmit();
        });

        document.getElementById('update-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleUpdateSubmit();
        });

        document.getElementById('adjust-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleAdjustSubmit();
        });

        // Modal close handlers
        document.querySelectorAll('[data-bs-dismiss="modal"]').forEach(btn => {
            btn.addEventListener('click', () => {
                this.closeAllModals();
            });
        });
    },

    /**
     * Set filter mode
     */
    setFilterMode(mode) {
        this.filterMode = mode;
        
        // Update active pill
        document.querySelectorAll('.filter-pill').forEach(pill => {
            pill.classList.toggle('active', pill.dataset.mode === mode);
        });

        // Show/hide filters
        const productFilter = document.getElementById('filter-product');
        const warehouseFilter = document.getElementById('filter-warehouse');

        if (mode === 'by-product') {
            productFilter.parentElement.style.display = 'block';
            warehouseFilter.parentElement.style.display = 'none';
            warehouseFilter.value = '';
        } else if (mode === 'by-warehouse') {
            warehouseFilter.parentElement.style.display = 'block';
            productFilter.parentElement.style.display = 'none';
            productFilter.value = '';
        } else {
            productFilter.parentElement.style.display = 'none';
            warehouseFilter.parentElement.style.display = 'none';
            productFilter.value = '';
            warehouseFilter.value = '';
        }

        this.applyFilters();
    },

    /**
     * Apply filters
     */
    async applyFilters() {
        if (this.filterMode === 'low-stock') {
            await this.loadLowStock();
        } else {
            await this.loadInventory();
        }
    },

    /**
     * Load inventory
     */
    async loadInventory() {
        try {
            const params = {
                skip: 0,
                limit: 1000,
                include_inactive: true,
            };

            // Apply filters
            const productId = document.getElementById('filter-product')?.value;
            const warehouseId = document.getElementById('filter-warehouse')?.value;

            if (productId) params.product_id = productId;
            if (warehouseId) params.warehouse_id = warehouseId;

            const inventory = await apiClient.get('/inventory', params);
            console.log('[Inventory] Loaded:', inventory);

            // Enrich with product/warehouse details
            const enriched = this.enrichInventoryData(inventory);

            this.table.setData(enriched);
            toast.success(`Loaded ${inventory.length} inventory records`);
        } catch (error) {
            console.error('[Inventory] Failed to load:', error);
            toast.error(`Failed to load inventory: ${error.message}`);
        }
    },

    /**
     * Load low stock items
     */
    async loadLowStock() {
        try {
            const inventory = await apiClient.get('/inventory/low-stock');
            console.log('[Inventory] Low stock loaded:', inventory);

            const enriched = this.enrichInventoryData(inventory);

            this.table.setData(enriched);
            toast.info(`Found ${inventory.length} low stock items`);
        } catch (error) {
            console.error('[Inventory] Failed to load low stock:', error);
            toast.error(`Failed to load low stock: ${error.message}`);
        }
    },

    /**
     * Enrich inventory data with product/warehouse details
     */
    enrichInventoryData(inventory) {
        return inventory.map(item => {
            const product = this.products.find(p => p.id === item.product_id);
            const warehouse = this.warehouses.find(w => w.id === item.warehouse_id);

            return {
                ...item,
                product_name: product?.name,
                product_sku: product?.sku,
                warehouse_name: warehouse?.name,
                warehouse_code: warehouse?.code,
                warehouse_location: warehouse?.location,
                minimum_stock_level: product?.minimum_stock_level,
            };
        });
    },

    /**
     * Show create modal
     */
    showCreateModal() {
        document.getElementById('inventory-form').reset();
        const modal = new bootstrap.Modal(document.getElementById('inventory-modal'));
        modal.show();
    },

    /**
     * Show update modal
     */
    showUpdateModal(inventory) {
        this.currentInventory = inventory;
        
        document.getElementById('update-product-name').textContent = inventory.product_name || 'Unknown';
        document.getElementById('update-warehouse-name').textContent = inventory.warehouse_name || 'Unknown';
        document.getElementById('update-current-quantity').textContent = Utils.formatNumber(inventory.quantity);
        document.getElementById('new_quantity').value = inventory.quantity;
        
        const modal = new bootstrap.Modal(document.getElementById('update-modal'));
        modal.show();
    },

    /**
     * Show adjust modal
     */
    showAdjustModal(inventory) {
        this.currentInventory = inventory;
        
        document.getElementById('adjust-product-name').textContent = inventory.product_name || 'Unknown';
        document.getElementById('adjust-warehouse-name').textContent = inventory.warehouse_name || 'Unknown';
        document.getElementById('adjust-current-quantity').textContent = Utils.formatNumber(inventory.quantity);
        document.getElementById('adjustment').value = '';
        
        const modal = new bootstrap.Modal(document.getElementById('adjust-modal'));
        modal.show();
    },

    /**
     * Handle create submit
     */
    async handleCreateSubmit() {
        const form = document.getElementById('inventory-form');
        const validator = new FormValidator(form);

        if (!validator.validate()) {
            toast.error('Please fix validation errors');
            return;
        }

        const data = validator.getFormData();
        const submitBtn = form.querySelector('button[type="submit"]');
        
        try {
            Utils.showLoading(submitBtn);

            await apiClient.post('/inventory', data);
            toast.success('Inventory record created successfully');

            this.closeAllModals();
            await this.loadInventory();

        } catch (error) {
            console.error('[Inventory] Create error:', error);
            
            if (error.status === 422 && error.data?.detail) {
                validator.displayBackendErrors(error.data.detail);
            } else if (error.status === 409) {
                toast.error('Inventory record already exists for this product-warehouse combination');
            } else if (error.status === 404) {
                toast.error('Product or warehouse not found');
            } else {
                toast.error(`Failed to create inventory: ${error.message}`);
            }
        } finally {
            Utils.hideLoading(submitBtn);
        }
    },

    /**
     * Handle update submit
     */
    async handleUpdateSubmit() {
        const form = document.getElementById('update-form');
        const newQuantity = parseInt(document.getElementById('new_quantity').value);

        if (isNaN(newQuantity) || newQuantity < 0) {
            toast.error('Please enter a valid quantity');
            return;
        }

        const submitBtn = form.querySelector('button[type="submit"]');
        
        try {
            Utils.showLoading(submitBtn);

            await apiClient.put(`/inventory/${this.currentInventory.id}`, {
                quantity: newQuantity,
            });
            
            toast.success('Quantity updated successfully');
            this.closeAllModals();
            await this.loadInventory();

        } catch (error) {
            console.error('[Inventory] Update error:', error);
            toast.error(`Failed to update quantity: ${error.message}`);
        } finally {
            Utils.hideLoading(submitBtn);
        }
    },

    /**
     * Handle adjust submit
     */
    async handleAdjustSubmit() {
        const form = document.getElementById('adjust-form');
        const adjustment = parseInt(document.getElementById('adjustment').value);

        if (isNaN(adjustment) || adjustment === 0) {
            toast.error('Please enter a non-zero adjustment value');
            return;
        }

        const newQuantity = this.currentInventory.quantity + adjustment;
        if (newQuantity < 0) {
            toast.error('Adjustment would result in negative quantity');
            return;
        }

        const submitBtn = form.querySelector('button[type="submit"]');
        
        try {
            Utils.showLoading(submitBtn);

            await apiClient.patch(`/inventory/${this.currentInventory.id}/adjust`, {
                adjustment: adjustment,
            });
            
            toast.success(`Quantity adjusted by ${adjustment > 0 ? '+' : ''}${adjustment}`);
            this.closeAllModals();
            await this.loadInventory();

        } catch (error) {
            console.error('[Inventory] Adjust error:', error);
            toast.error(`Failed to adjust quantity: ${error.message}`);
        } finally {
            Utils.hideLoading(submitBtn);
        }
    },

    /**
     * Handle update action
     */
    handleUpdate(inventory) {
        Inventory.showUpdateModal(inventory);
    },

    /**
     * Handle adjust action
     */
    handleAdjust(inventory) {
        Inventory.showAdjustModal(inventory);
    },

    /**
     * Handle archive action
     */
    async handleArchive(inventory) {
        const productName = inventory.product_name || 'Unknown';
        const warehouseName = inventory.warehouse_name || 'Unknown';
        
        if (!Utils.confirm(`Archive inventory record for "${productName}" at "${warehouseName}"?`)) {
            return;
        }

        try {
            await apiClient.patch(`/inventory/${inventory.id}/archive`);
            toast.success('Inventory record archived');
            await Inventory.loadInventory();
        } catch (error) {
            console.error('[Inventory] Archive error:', error);
            toast.error(`Failed to archive: ${error.message}`);
        }
    },

    /**
     * Handle activate action
     */
    async handleActivate(inventory) {
        try {
            await apiClient.patch(`/inventory/${inventory.id}/activate`);
            toast.success('Inventory record activated');
            await Inventory.loadInventory();
        } catch (error) {
            console.error('[Inventory] Activate error:', error);
            toast.error(`Failed to activate: ${error.message}`);
        }
    },

    /**
     * Close all modals
     */
    closeAllModals() {
        ['inventory-modal', 'update-modal', 'adjust-modal'].forEach(id => {
            const modalEl = document.getElementById(id);
            const modal = bootstrap.Modal.getInstance(modalEl);
            if (modal) {
                modal.hide();
            }
        });

        this.currentInventory = null;
    },
};

// Make functions globally accessible for table actions
window.Inventory = Inventory;
```

---

### Step 3: Inventory Page HTML

Create `public/inventory.html`:

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Inventory - Inventory Management</title>
    
    <link rel="icon" href="/assets/images/favicon.ico">
    <link rel="stylesheet" href="/assets/css/tabler.min.css">
    <link rel="stylesheet" href="/assets/css/tabler-icons.min.css">
    <link rel="stylesheet" href="/assets/css/app.css">
    <link rel="stylesheet" href="/assets/css/inventory.css">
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
                        <li class="nav-item active">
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
                            <h2 class="page-title">Inventory</h2>
                            <div class="text-muted mt-1">Track stock levels across warehouses</div>
                        </div>
                        <div class="col-auto">
                            <button class="btn btn-primary" id="create-inventory-btn">
                                <svg xmlns="http://www.w3.org/2000/svg" class="icon" width="24" height="24" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round">
                                    <path stroke="none" d="M0 0h24v24H0z" fill="none"/>
                                    <line x1="12" y1="5" x2="12" y2="19" />
                                    <line x1="5" y1="12" x2="19" y2="12" />
                                </svg>
                                Create Inventory Record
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
                            <!-- Filter Pills -->
                            <div class="filter-pills">
                                <div class="filter-pill active" data-mode="all">All Inventory</div>
                                <div class="filter-pill" data-mode="low-stock">Low Stock</div>
                                <div class="filter-pill" data-mode="by-product">By Product</div>
                                <div class="filter-pill" data-mode="by-warehouse">By Warehouse</div>
                            </div>

                            <!-- Dynamic Filters -->
                            <div class="row">
                                <div class="col-md-6" style="display: none;">
                                    <label class="form-label">Product</label>
                                    <select id="filter-product" class="form-select">
                                        <option value="">All Products</option>
                                    </select>
                                </div>
                                <div class="col-md-6" style="display: none;">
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
                            <div id="inventory-table"></div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- Create Inventory Modal -->
    <div class="modal fade" id="inventory-modal" tabindex="-1">
        <div class="modal-dialog">
            <div class="modal-content">
                <div class="modal-header">
                    <h5 class="modal-title">Create Inventory Record</h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                </div>
                <form id="inventory-form">
                    <div class="modal-body">
                        <div class="mb-3">
                            <label class="form-label required">Product</label>
                            <select name="product_id" id="product_id" class="form-select" required>
                                <option value="">Select Product</option>
                            </select>
                        </div>

                        <div class="mb-3">
                            <label class="form-label required">Warehouse</label>
                            <select name="warehouse_id" id="warehouse_id" class="form-select" required>
                                <option value="">Select Warehouse</option>
                            </select>
                        </div>

                        <div class="mb-3">
                            <label class="form-label">Initial Quantity</label>
                            <input type="number" name="quantity" class="form-control" min="0" value="0">
                            <small class="form-hint">Optional: Leave as 0 and use transactions to add stock</small>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                        <button type="submit" class="btn btn-primary">Create Record</button>
                    </div>
                </form>
            </div>
        </div>
    </div>

    <!-- Update Quantity Modal -->
    <div class="modal fade" id="update-modal" tabindex="-1">
        <div class="modal-dialog">
            <div class="modal-content">
                <div class="modal-header">
                    <h5 class="modal-title">Update Quantity</h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                </div>
                <form id="update-form">
                    <div class="modal-body">
                        <div class="mb-3">
                            <label class="form-label">Product</label>
                            <div id="update-product-name" class="fw-bold"></div>
                        </div>

                        <div class="mb-3">
                            <label class="form-label">Warehouse</label>
                            <div id="update-warehouse-name" class="fw-bold"></div>
                        </div>

                        <div class="mb-3">
                            <label class="form-label">Current Quantity</label>
                            <div id="update-current-quantity" class="fw-bold text-primary"></div>
                        </div>

                        <div class="mb-3">
                            <label class="form-label required">New Quantity</label>
                            <input type="number" id="new_quantity" class="form-control" min="0" required>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                        <button type="submit" class="btn btn-primary">Update</button>
                    </div>
                </form>
            </div>
        </div>
    </div>

    <!-- Adjust Quantity Modal -->
    <div class="modal fade" id="adjust-modal" tabindex="-1">
        <div class="modal-dialog">
            <div class="modal-content">
                <div class="modal-header">
                    <h5 class="modal-title">Adjust Quantity</h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                </div>
                <form id="adjust-form">
                    <div class="modal-body">
                        <div class="mb-3">
                            <label class="form-label">Product</label>
                            <div id="adjust-product-name" class="fw-bold"></div>
                        </div>

                        <div class="mb-3">
                            <label class="form-label">Warehouse</label>
                            <div id="adjust-warehouse-name" class="fw-bold"></div>
                        </div>

                        <div class="mb-3">
                            <label class="form-label">Current Quantity</label>
                            <div id="adjust-current-quantity" class="fw-bold text-primary"></div>
                        </div>

                        <div class="mb-3">
                            <label class="form-label required">Adjustment</label>
                            <input type="number" id="adjustment" class="form-control" placeholder="e.g., +10 or -5" required>
                            <small class="form-hint">Enter positive number to add, negative to subtract</small>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                        <button type="submit" class="btn btn-primary">Apply Adjustment</button>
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
    <script src="/assets/js/modules/inventory.js"></script>

    <script>
        document.addEventListener('DOMContentLoaded', () => {
            Inventory.init();
        });
    </script>
</body>
</html>
```

---

## Testing Phase 5

### 1. Access Inventory Page
```
http://localhost:9000/inventory.html
```

### 2. Test Features
- ✅ Inventory list loads
- ✅ Filter pills switch modes correctly
- ✅ Low stock filter shows only low items
- ✅ Product/warehouse filters work
- ✅ Create inventory validates product/warehouse
- ✅ Duplicate product-warehouse rejected
- ✅ Update quantity works
- ✅ Adjust quantity (positive/negative) works
- ✅ Low stock indicators show correctly
- ✅ Archive/activate actions work

---

## Verification Checklist

- [ ] Inventory table displays with product/warehouse names
- [ ] Stock indicators (low/medium/good) show correctly
- [ ] Filter modes work (all, low-stock, by-product, by-warehouse)
- [ ] Create inventory validates correctly
- [ ] Update quantity saves successfully
- [ ] Adjust quantity handles positive/negative values
- [ ] Cannot create duplicate product-warehouse combination
- [ ] Low stock items highlighted
- [ ] Archive/activate works
- [ ] No console errors

---

## Next Steps

1. ✅ Test all inventory operations
2. ✅ Verify low stock alerts
3. ✅ Test filters thoroughly
4. ✅ Commit changes to Git
5. ➡️ Proceed to **Phase 6: Transactions Management**

---

## Phase Navigation

- **Previous**: [Phase 4 - Warehouses](./Phase-4-Warehouses.md)
- **Current**: Phase 5 - Inventory ✅
- **Next**: [Phase 6 - Transactions Management](./Phase-6-Transactions.md)

---

**Inventory management complete! Ready for transactions! 🔄**
