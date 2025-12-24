# Phase 4: Warehouses Management

## Overview

This phase implements complete CRUD operations for warehouses. The implementation follows the same patterns as Products (Phase 3), making it easier to build and maintain.

**Duration**: ~3-4 hours  
**Complexity**: Medium  
**Dependencies**: Phase 0, Phase 1, Phase 2, Phase 3 complete

---

## Objectives

✅ Create warehouses listing page with search, filter, and pagination  
✅ Build create warehouse form with validation  
✅ Implement edit warehouse functionality  
✅ Add archive/activate warehouse actions  
✅ Warehouse code lookup functionality  
✅ Display validation errors from backend  
✅ Reuse DataTable and FormValidator components  

---

## Backend API Endpoints Used

| Method | Endpoint | Purpose |
|--------|----------|---------|
| `GET` | `/warehouses` | List warehouses with pagination |
| `GET` | `/warehouses/{id}` | Get single warehouse by ID |
| `GET` | `/warehouses/code/{code}` | Get warehouse by code |
| `POST` | `/warehouses` | Create new warehouse |
| `PUT` | `/warehouses/{id}` | Update warehouse |
| `PATCH` | `/warehouses/{id}/archive` | Archive warehouse |
| `PATCH` | `/warehouses/{id}/activate` | Activate warehouse |

---

## File Checklist

- [ ] `public/warehouses.html` - Warehouses page
- [ ] `public/assets/js/modules/warehouses.js` - Warehouses module logic

**Note**: We'll reuse `table.js` and `form-validator.js` from Phase 3.

---

## Step-by-Step Implementation

### Step 1: Warehouses Module

Create `public/assets/js/modules/warehouses.js`:

```javascript
/**
 * Warehouses Module
 * Handles all warehouse-related functionality
 */

'use strict';

const Warehouses = {
    table: null,
    currentWarehouse: null,

    /**
     * Initialize warehouses page
     */
    async init() {
        console.log('[Warehouses] Initializing...');

        // Initialize data table
        this.initTable();

        // Attach event listeners
        this.attachEventListeners();

        // Load warehouses
        await this.loadWarehouses();
    },

    /**
     * Initialize data table
     */
    initTable() {
        this.table = new DataTable({
            container: '#warehouses-table',
            columns: [
                { field: 'code', label: 'Code', sortable: true },
                { field: 'name', label: 'Warehouse Name', sortable: true },
                { field: 'location', label: 'Location', sortable: true },
                { 
                    field: 'capacity', 
                    label: 'Capacity', 
                    sortable: true,
                    render: (value) => Utils.formatNumber(value)
                },
                { 
                    field: 'contact_person', 
                    label: 'Contact Person',
                    render: (value) => value || '-'
                },
                { 
                    field: 'contact_phone', 
                    label: 'Phone',
                    render: (value) => value || '-'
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
                    handler: 'Warehouses.handleEdit',
                },
                {
                    label: 'Archive',
                    icon: '🗄️',
                    variant: 'warning',
                    handler: 'Warehouses.handleArchive',
                    visible: (row) => row.is_active,
                },
                {
                    label: 'Activate',
                    icon: '✓',
                    variant: 'success',
                    handler: 'Warehouses.handleActivate',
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
        document.getElementById('create-warehouse-btn')?.addEventListener('click', () => {
            this.showCreateModal();
        });

        // Form submit
        document.getElementById('warehouse-form')?.addEventListener('submit', (e) => {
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
     * Load warehouses
     */
    async loadWarehouses() {
        try {
            const params = {
                skip: 0,
                limit: 1000,
                include_inactive: true,
            };

            const warehouses = await apiClient.get('/warehouses', params);
            console.log('[Warehouses] Loaded:', warehouses);

            this.table.setData(warehouses);
            toast.success(`Loaded ${warehouses.length} warehouses`);
        } catch (error) {
            console.error('[Warehouses] Failed to load:', error);
            toast.error(`Failed to load warehouses: ${error.message}`);
        }
    },

    /**
     * Show create modal
     */
    showCreateModal() {
        this.currentWarehouse = null;
        document.getElementById('modal-title').textContent = 'Create Warehouse';
        document.getElementById('warehouse-form').reset();
        
        const modal = new bootstrap.Modal(document.getElementById('warehouse-modal'));
        modal.show();
    },

    /**
     * Show edit modal
     */
    showEditModal(warehouse) {
        this.currentWarehouse = warehouse;
        document.getElementById('modal-title').textContent = 'Edit Warehouse';
        
        const form = document.getElementById('warehouse-form');
        const validator = new FormValidator(form);
        validator.setFormData(warehouse);
        
        const modal = new bootstrap.Modal(document.getElementById('warehouse-modal'));
        modal.show();
    },

    /**
     * Handle form submit
     */
    async handleSubmit() {
        const form = document.getElementById('warehouse-form');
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
            if (this.currentWarehouse) {
                // Update existing
                result = await apiClient.put(`/warehouses/${this.currentWarehouse.id}`, data);
                toast.success('Warehouse updated successfully');
            } else {
                // Create new
                result = await apiClient.post('/warehouses', data);
                toast.success('Warehouse created successfully');
            }

            this.closeModal();
            await this.loadWarehouses();

        } catch (error) {
            console.error('[Warehouses] Submit error:', error);
            
            if (error.status === 422 && error.data?.detail) {
                validator.displayBackendErrors(error.data.detail);
                toast.error('Validation failed');
            } else if (error.status === 409) {
                toast.error(error.data?.detail || 'Warehouse with this code already exists');
            } else {
                toast.error(`Failed to save warehouse: ${error.message}`);
            }
        } finally {
            Utils.hideLoading(submitBtn);
        }
    },

    /**
     * Handle edit action
     */
    handleEdit(warehouse) {
        Warehouses.showEditModal(warehouse);
    },

    /**
     * Handle archive action
     */
    async handleArchive(warehouse) {
        if (!Utils.confirm(`Archive warehouse "${warehouse.name}"?`)) {
            return;
        }

        try {
            await apiClient.patch(`/warehouses/${warehouse.id}/archive`);
            toast.success('Warehouse archived successfully');
            await Warehouses.loadWarehouses();
        } catch (error) {
            console.error('[Warehouses] Archive error:', error);
            toast.error(`Failed to archive warehouse: ${error.message}`);
        }
    },

    /**
     * Handle activate action
     */
    async handleActivate(warehouse) {
        try {
            await apiClient.patch(`/warehouses/${warehouse.id}/activate`);
            toast.success('Warehouse activated successfully');
            await Warehouses.loadWarehouses();
        } catch (error) {
            console.error('[Warehouses] Activate error:', error);
            toast.error(`Failed to activate warehouse: ${error.message}`);
        }
    },

    /**
     * Close modal
     */
    closeModal() {
        const modal = bootstrap.Modal.getInstance(document.getElementById('warehouse-modal'));
        if (modal) {
            modal.hide();
        }
        document.getElementById('warehouse-form').reset();
        this.currentWarehouse = null;
    },
};

// Make functions globally accessible for table actions
window.Warehouses = Warehouses;
```

---

### Step 2: Warehouses Page HTML

Create `public/warehouses.html`:

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Warehouses - Inventory Management</title>
    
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
                        <li class="nav-item">
                            <a class="nav-link" href="/products.html">Products</a>
                        </li>
                        <li class="nav-item active">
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
                            <h2 class="page-title">Warehouses</h2>
                            <div class="text-muted mt-1">Manage warehouse locations</div>
                        </div>
                        <div class="col-auto">
                            <button class="btn btn-primary" id="create-warehouse-btn">
                                <svg xmlns="http://www.w3.org/2000/svg" class="icon" width="24" height="24" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round">
                                    <path stroke="none" d="M0 0h24v24H0z" fill="none"/>
                                    <line x1="12" y1="5" x2="12" y2="19" />
                                    <line x1="5" y1="12" x2="19" y2="12" />
                                </svg>
                                Create Warehouse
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
                            <div id="warehouses-table"></div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- Warehouse Modal -->
    <div class="modal fade" id="warehouse-modal" tabindex="-1">
        <div class="modal-dialog modal-lg">
            <div class="modal-content">
                <div class="modal-header">
                    <h5 class="modal-title" id="modal-title">Create Warehouse</h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                </div>
                <form id="warehouse-form">
                    <div class="modal-body">
                        <div class="row">
                            <div class="col-md-6 mb-3">
                                <label class="form-label required">Warehouse Code</label>
                                <input type="text" name="code" class="form-control" required maxlength="20" 
                                       placeholder="e.g., WH-MUM-01">
                            </div>
                            <div class="col-md-6 mb-3">
                                <label class="form-label required">Warehouse Name</label>
                                <input type="text" name="name" class="form-control" required maxlength="200"
                                       placeholder="e.g., Mumbai Main Warehouse">
                            </div>
                        </div>

                        <div class="row">
                            <div class="col-md-6 mb-3">
                                <label class="form-label required">Location (City)</label>
                                <input type="text" name="location" class="form-control" required maxlength="100"
                                       placeholder="e.g., Mumbai">
                            </div>
                            <div class="col-md-6 mb-3">
                                <label class="form-label required">Capacity (Units)</label>
                                <input type="number" name="capacity" class="form-control" required min="1"
                                       placeholder="e.g., 10000">
                            </div>
                        </div>

                        <div class="mb-3">
                            <label class="form-label">Address</label>
                            <textarea name="address" class="form-control" rows="2" maxlength="500"
                                      placeholder="Full address"></textarea>
                        </div>

                        <div class="row">
                            <div class="col-md-4 mb-3">
                                <label class="form-label">Contact Person</label>
                                <input type="text" name="contact_person" class="form-control" maxlength="200"
                                       placeholder="Name">
                            </div>
                            <div class="col-md-4 mb-3">
                                <label class="form-label">Contact Phone</label>
                                <input type="tel" name="contact_phone" class="form-control" maxlength="20"
                                       placeholder="+91-9876543210">
                            </div>
                            <div class="col-md-4 mb-3">
                                <label class="form-label">Contact Email</label>
                                <input type="email" name="contact_email" class="form-control" maxlength="100"
                                       placeholder="email@example.com">
                            </div>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                        <button type="submit" class="btn btn-primary">Save Warehouse</button>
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
    <script src="/assets/js/modules/warehouses.js"></script>

    <script>
        document.addEventListener('DOMContentLoaded', () => {
            Warehouses.init();
        });
    </script>
</body>
</html>
```

---

## Testing Phase 4

### 1. Access Warehouses Page
```
http://localhost:9000/warehouses.html
```

### 2. Test Features
- ✅ Warehouses list loads
- ✅ Search functionality works
- ✅ Sorting columns works
- ✅ Pagination works
- ✅ Create warehouse form validates
- ✅ Create warehouse saves successfully
- ✅ Edit warehouse loads data and saves
- ✅ Archive warehouse works
- ✅ Activate warehouse works
- ✅ Backend validation errors display
- ✅ Duplicate warehouse code error shows

### 3. Test Validation
- ✅ Required fields validated
- ✅ Email format validated
- ✅ Phone format validated (optional)
- ✅ Capacity must be positive number
- ✅ Max length constraints enforced

---

## Verification Checklist

- [ ] Warehouses table displays all warehouses
- [ ] Search filters warehouses correctly
- [ ] Column sorting works
- [ ] Pagination navigates correctly
- [ ] Create modal opens and closes
- [ ] Form validation works (client-side)
- [ ] Warehouses save successfully
- [ ] Backend errors display in form
- [ ] Archive/activate actions work
- [ ] Contact information optional fields work
- [ ] Toast notifications show
- [ ] No console errors

---

## Common Issues

### Issue 1: Code Field Shows "Already Exists"
**Solution**: Normal when editing - code should be immutable after creation. Consider disabling code field during edit.

### Issue 2: Capacity Shows Decimal Places
**Solution**: Add `step="1"` to capacity input to enforce integers.

### Issue 3: Phone/Email Validation Too Strict
**Solution**: These are optional fields, validation only applies if filled.

---

## Enhancement Ideas (Optional)

1. **Location Autocomplete**: Add dropdown with common Indian cities
2. **Code Auto-generation**: Button to generate code based on location
3. **Capacity Visualization**: Show capacity as progress bar in table
4. **Map Integration**: Link to Google Maps for address

---

## Next Steps

1. ✅ Test all CRUD operations
2. ✅ Verify validation (client + server)
3. ✅ Test with different locations
4. ✅ Commit changes to Git
5. ➡️ Proceed to **Phase 5: Inventory Management**

---

## Phase Navigation

- **Previous**: [Phase 3 - Products](./Phase-3-Products.md)
- **Current**: Phase 4 - Warehouses ✅
- **Next**: [Phase 5 - Inventory Management](./Phase-5-Inventory.md)

---

**Warehouses management complete! Ready for inventory! 📦**
