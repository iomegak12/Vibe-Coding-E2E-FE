/**
 * Inventory Module
 * Manages inventory tracking across products and warehouses
 */

const InventoryModule = {
    allInventory: [],
    filteredInventory: [],
    products: [],
    warehouses: [],
    currentInventory: null,
    inventoryForm: null,
    formValidator: null,
    adjustValidator: null,
    dataTable: null,
    viewMode: 'table', // 'table' or 'cards'
    selectedInventoryId: null,
    currentPage: 1,
    pageSize: 10,
    filters: {
        productId: null,
        warehouseId: null,
        lowStock: false
    },

    /**
     * Initialize the module
     */
    async init() {
        console.log('[Inventory] Initializing...');
        
        await this.loadReferenceData();
        this.initForm();
        this.initModal();
        this.initDetailModal();
        this.initAdjustModal();
        this.initEventListeners();
        
        await this.loadInventory();
        
        console.log('[Inventory] Initialized successfully');
    },

    /**
     * Load reference data (products and warehouses)
     */
    async loadReferenceData() {
        try {
            const [products, warehouses] = await Promise.all([
                apiClient.get('/products/', { include_inactive: false }),
                apiClient.get('/warehouses/', { include_inactive: false })
            ]);
            
            this.products = products;
            this.warehouses = warehouses;
            
            this.populateProductFilter();
            this.populateWarehouseFilter();
            this.populateProductSelect();
            this.populateWarehouseSelect();
        } catch (error) {
            console.error('[Inventory] Failed to load reference data:', error);
            Toast.error('Failed to load products and warehouses');
        }
    },

    /**
     * Initialize detail modal
     */
    initDetailModal() {
        const modalElement = document.getElementById('inventoryDetailModal');
        
        // Close button handlers for detail modal
        const detailCloseButtons = modalElement.querySelectorAll('[data-bs-dismiss="modal"]');
        detailCloseButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                this.closeModal('inventoryDetailModal');
            });
        });
        
        // Edit button in detail modal
        document.getElementById('detailEditBtn').addEventListener('click', () => {
            this.closeModal('inventoryDetailModal');
            if (this.selectedInventoryId) {
                this.editInventory(this.selectedInventoryId);
            }
        });
        
        // Archive button in detail modal
        document.getElementById('detailArchiveBtn').addEventListener('click', () => {
            this.closeModal('inventoryDetailModal');
            if (this.selectedInventoryId) {
                const inventory = this.allInventory.find(i => i.id === this.selectedInventoryId);
                if (inventory && inventory.is_active) {
                    this.archiveInventory(this.selectedInventoryId);
                } else {
                    this.activateInventory(this.selectedInventoryId);
                }
            }
        });
    },

    /**
     * Initialize modal
     */
    initModal() {
        const modalElement = document.getElementById('inventoryModal');
        
        // Close button handlers for create/edit modal
        const closeButtons = modalElement.querySelectorAll('[data-bs-dismiss="modal"]');
        closeButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                this.closeModal('inventoryModal');
                this.resetForm();
            });
        });
    },

    /**
     * Initialize adjust modal
     */
    initAdjustModal() {
        const modalElement = document.getElementById('adjustModal');
        
        // Close button handlers
        const closeButtons = modalElement.querySelectorAll('[data-bs-dismiss="modal"]');
        closeButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                this.closeModal('adjustModal');
            });
        });

        // Initialize adjust form validator
        const adjustForm = document.getElementById('adjustForm');
        this.adjustValidator = new FormValidator(adjustForm, {
            adjustment: {
                required: true,
                pattern: /^[+-]?\d+$/,
                requiredMessage: 'Adjustment value is required',
                patternMessage: 'Must be a valid number (e.g., +50 or -20)'
            }
        });
    },

    /**
     * Initialize form and validator
     */
    initForm() {
        this.inventoryForm = document.getElementById('inventoryForm');
        
        this.formValidator = new FormValidator(this.inventoryForm, {
            product_id: {
                required: true,
                requiredMessage: 'Please select a product'
            },
            warehouse_id: {
                required: true,
                requiredMessage: 'Please select a warehouse'
            },
            quantity: {
                required: true,
                min: 0,
                requiredMessage: 'Quantity is required',
                pattern: /^\d+$/,
                patternMessage: 'Quantity must be a positive integer'
            }
        });
    },

    /**
     * Initialize event listeners
     */
    initEventListeners() {
        // Create inventory button
        document.getElementById('createInventoryBtn').addEventListener('click', () => {
            this.openCreateModal();
        });

        // Save inventory button
        document.getElementById('saveInventoryBtn').addEventListener('click', () => {
            this.saveInventory();
        });

        // Save adjustment button
        document.getElementById('saveAdjustmentBtn').addEventListener('click', () => {
            this.saveAdjustment();
        });

        // Product filter
        document.getElementById('productFilter').addEventListener('change', (e) => {
            this.filters.productId = e.target.value ? parseInt(e.target.value) : null;
            this.applyFilters();
        });

        // Warehouse filter
        document.getElementById('warehouseFilter').addEventListener('change', (e) => {
            this.filters.warehouseId = e.target.value ? parseInt(e.target.value) : null;
            this.applyFilters();
        });

        // Low stock filter
        document.getElementById('lowStockFilter').addEventListener('change', (e) => {
            this.filters.lowStock = e.target.checked;
            this.applyFilters();
        });

        // View toggle buttons
        document.getElementById('viewTable').addEventListener('click', () => {
            this.switchView('table');
        });

        document.getElementById('viewCards').addEventListener('click', () => {
            this.switchView('cards');
        });
    },

    /**
     * Switch between table and card views
     */
    switchView(mode) {
        this.viewMode = mode;
        
        const tableView = document.getElementById('inventory-table-view');
        const cardView = document.getElementById('inventory-card-view');
        const tableBtn = document.getElementById('viewTable');
        const cardBtn = document.getElementById('viewCards');
        
        if (mode === 'table') {
            tableView.style.display = 'block';
            cardView.style.display = 'none';
            tableBtn.classList.add('active');
            cardBtn.classList.remove('active');
        } else {
            tableView.style.display = 'none';
            cardView.style.display = 'block';
            tableBtn.classList.remove('active');
            cardBtn.classList.add('active');
        }
        
        this.refreshView();
    },

    /**
     * Refresh current view
     */
    refreshView() {
        if (this.viewMode === 'table') {
            this.renderTableView();
        } else {
            this.renderCardView();
        }
    },

    /**
     * Get product by ID
     */
    getProduct(productId) {
        return this.products.find(p => p.id === productId);
    },

    /**
     * Get warehouse by ID
     */
    getWarehouse(warehouseId) {
        return this.warehouses.find(w => w.id === warehouseId);
    },

    /**
     * Render actions column for table view
     */
    renderActions(inventory) {
        const detailBtn = `<button class="btn btn-sm btn-info btn-action" onclick="InventoryModule.showInventoryDetail(${inventory.id})" title="View Details">
            <i class="ti ti-eye"></i>
        </button>`;
        
        const adjustBtn = `<button class="btn btn-sm btn-primary btn-action" onclick="InventoryModule.openAdjustModal(${inventory.id})" title="Adjust Quantity">
            <i class="ti ti-adjustments"></i>
        </button>`;
        
        const archiveBtn = inventory.is_active
            ? `<button class="btn btn-sm btn-warning btn-action" onclick="InventoryModule.archiveInventory(${inventory.id})" title="Archive">
                <i class="ti ti-archive"></i>
            </button>`
            : `<button class="btn btn-sm btn-success btn-action" onclick="InventoryModule.activateInventory(${inventory.id})" title="Activate">
                <i class="ti ti-check"></i>
            </button>`;
        
        return `
            <div class="btn-group" role="group">
                ${detailBtn}
                ${adjustBtn}
                ${archiveBtn}
            </div>
        `;
    },

    /**
     * Render table view using DataTable component
     */
    renderTableView() {
        const columns = [
            {
                field: 'product_id',
                label: 'Product',
                sortable: true,
                render: (row) => {
                    const product = this.getProduct(row.product_id);
                    if (!product) return '<span class="text-muted">Unknown Product</span>';
                    return `
                        <div>
                            <strong>${product.name}</strong>
                            <div class="text-muted small">SKU: ${product.sku}</div>
                        </div>
                    `;
                }
            },
            {
                field: 'warehouse_id',
                label: 'Warehouse',
                sortable: true,
                render: (row) => {
                    const warehouse = this.getWarehouse(row.warehouse_id);
                    if (!warehouse) return '<span class="text-muted">Unknown Warehouse</span>';
                    return `
                        <div>
                            <strong>${warehouse.name}</strong>
                            <div class="text-muted small">${warehouse.location}</div>
                        </div>
                    `;
                }
            },
            {
                field: 'quantity',
                label: 'Quantity',
                sortable: true,
                render: (row) => {
                    const product = this.getProduct(row.product_id);
                    const isLowStock = product && row.quantity < product.minimum_stock_level;
                    return `
                        <div>
                            <strong class="${isLowStock ? 'text-danger' : ''}">${Utils.formatNumber(row.quantity)}</strong>
                            ${isLowStock ? '<i class="ti ti-alert-triangle text-warning ms-1" title="Low Stock"></i>' : ''}
                            ${product ? `<div class="text-muted small">Min: ${Utils.formatNumber(product.minimum_stock_level)}</div>` : ''}
                        </div>
                    `;
                }
            },
            {
                field: 'is_active',
                label: 'Status',
                sortable: true,
                render: (row) => row.is_active 
                    ? '<span class="badge bg-success">Active</span>' 
                    : '<span class="badge bg-secondary">Archived</span>'
            },
            {
                field: 'actions',
                label: 'Actions',
                render: (row) => this.renderActions(row)
            }
        ];

        this.dataTable = new DataTable('inventory-table', {
            data: this.filteredInventory,
            columns: columns,
            pageSize: this.pageSize,
            searchable: true,
            searchPlaceholder: 'Search inventory...',
            onRowClick: (inventory) => {
                this.selectedInventoryId = inventory.id;
                this.refreshView();
            }
        });

        this.dataTable.render();
    },

    /**
     * Render card view
     */
    renderCardView() {
        const container = document.getElementById('inventory-cards');
        
        const startIndex = (this.currentPage - 1) * this.pageSize;
        const endIndex = startIndex + this.pageSize;
        const pageInventory = this.filteredInventory.slice(startIndex, endIndex);
        
        container.innerHTML = pageInventory.map(inventory => {
            const product = this.getProduct(inventory.product_id);
            const warehouse = this.getWarehouse(inventory.warehouse_id);
            const isLowStock = product && inventory.quantity < product.minimum_stock_level;
            
            return `
            <div class="col-md-6 col-lg-4">
                <div class="card inventory-card ${this.selectedInventoryId === inventory.id ? 'selected' : ''}" data-inventory-id="${inventory.id}">
                    <div class="card-body">
                        <div class="d-flex justify-content-between align-items-start mb-2">
                            <h3 class="card-title mb-0">${product ? product.name : 'Unknown Product'}</h3>
                            <span class="badge ${inventory.is_active ? 'bg-success' : 'bg-secondary'}">${inventory.is_active ? 'Active' : 'Archived'}</span>
                        </div>
                        <div class="text-muted small mb-2">SKU: ${product ? product.sku : 'N/A'}</div>
                        <div class="text-muted small mb-2">Warehouse: ${warehouse ? warehouse.name : 'Unknown'}</div>
                        ${warehouse ? `<div class="text-muted small mb-2">Location: ${warehouse.location}</div>` : ''}
                        <hr>
                        <div class="row">
                            <div class="col-6">
                                <div class="text-muted small">Current Stock</div>
                                <div class="h4 ${isLowStock ? 'text-danger' : ''}">${Utils.formatNumber(inventory.quantity)}</div>
                                ${isLowStock ? '<span class="badge bg-warning-lt"><i class="ti ti-alert-triangle"></i> Low Stock</span>' : ''}
                            </div>
                            <div class="col-6">
                                <div class="text-muted small">Min Stock Level</div>
                                <div class="h4">${product ? Utils.formatNumber(product.minimum_stock_level) : 'N/A'}</div>
                            </div>
                        </div>
                        <hr>
                        <div class="btn-group w-100" role="group">
                            <button class="btn btn-sm btn-info" onclick="InventoryModule.showInventoryDetail(${inventory.id})" title="View Details">
                                <i class="ti ti-eye"></i> Details
                            </button>
                            <button class="btn btn-sm btn-primary" onclick="InventoryModule.openAdjustModal(${inventory.id})" title="Adjust">
                                <i class="ti ti-adjustments"></i> Adjust
                            </button>
                            ${inventory.is_active 
                                ? `<button class="btn btn-sm btn-warning" onclick="InventoryModule.archiveInventory(${inventory.id})" title="Archive"><i class="ti ti-archive"></i> Archive</button>`
                                : `<button class="btn btn-sm btn-success" onclick="InventoryModule.activateInventory(${inventory.id})" title="Activate"><i class="ti ti-check"></i> Activate</button>`
                            }
                        </div>
                    </div>
                </div>
            </div>
        `;
        }).join('');

        // Add click handlers for cards
        container.querySelectorAll('.inventory-card').forEach(card => {
            card.addEventListener('click', (e) => {
                if (!e.target.closest('button')) {
                    const inventoryId = parseInt(card.dataset.inventoryId);
                    this.selectedInventoryId = inventoryId;
                    this.refreshView();
                }
            });
        });
    },

    /**
     * Load inventory from API
     */
    async loadInventory() {
        try {
            Toast.info('Loading inventory...');
            const inventory = await apiClient.get('/inventory/', { include_inactive: true });
            
            this.allInventory = inventory;
            this.applyFilters();
            
            Toast.success(`Loaded ${inventory.length} inventory records`);
        } catch (error) {
            console.error('[Inventory] Failed to load inventory:', error);
            Toast.error('Failed to load inventory');
        }
    },

    /**
     * Apply filters
     */
    applyFilters() {
        let filtered = this.allInventory;

        // Filter by product
        if (this.filters.productId) {
            filtered = filtered.filter(i => i.product_id === this.filters.productId);
        }

        // Filter by warehouse
        if (this.filters.warehouseId) {
            filtered = filtered.filter(i => i.warehouse_id === this.filters.warehouseId);
        }

        // Filter by low stock
        if (this.filters.lowStock) {
            filtered = filtered.filter(i => {
                const product = this.getProduct(i.product_id);
                return product && i.quantity < product.minimum_stock_level;
            });
        }

        this.filteredInventory = filtered;
        this.currentPage = 1;
        this.refreshView();
    },

    /**
     * Open create modal
     */
    openCreateModal() {
        this.currentInventory = null;
        this.resetForm();
        document.getElementById('inventoryModalLabel').textContent = 'Add Inventory';
        
        // Enable all fields for new inventory
        document.getElementById('product_id').disabled = false;
        document.getElementById('warehouse_id').disabled = false;
        
        const modalElement = document.getElementById('inventoryModal');
        if (modalElement) {
            const modalBackdrop = document.createElement('div');
            modalBackdrop.className = 'modal-backdrop fade show';
            document.body.appendChild(modalBackdrop);
            modalElement.classList.add('show');
            modalElement.style.display = 'block';
            document.body.classList.add('modal-open');
        }
    },

    /**
     * Edit inventory
     */
    async editInventory(inventoryId) {
        try {
            Toast.info('Loading inventory details...');
            const inventory = await apiClient.get(`/inventory/${inventoryId}`);
            this.currentInventory = inventory;
            
            document.getElementById('inventoryModalLabel').textContent = 'Edit Inventory';
            this.formValidator.setFormData({
                product_id: inventory.product_id,
                warehouse_id: inventory.warehouse_id,
                quantity: inventory.quantity
            });
            
            // Disable product and warehouse fields when editing (immutable)
            document.getElementById('product_id').disabled = true;
            document.getElementById('warehouse_id').disabled = true;
            
            const modalElement = document.getElementById('inventoryModal');
            if (modalElement) {
                const modalBackdrop = document.createElement('div');
                modalBackdrop.className = 'modal-backdrop fade show';
                document.body.appendChild(modalBackdrop);
                modalElement.classList.add('show');
                modalElement.style.display = 'block';
                document.body.classList.add('modal-open');
            }
        } catch (error) {
            console.error('[Inventory] Failed to load inventory:', error);
            Toast.error('Failed to load inventory details');
        }
    },

    /**
     * Save inventory (create or update)
     */
    async saveInventory() {
        if (!this.formValidator.validate()) {
            Toast.warning('Please fix validation errors');
            return;
        }
        
        const formData = this.formValidator.getFormData();
        
        try {
            if (this.currentInventory) {
                // Update existing inventory (only quantity can be updated)
                const inventoryData = {
                    quantity: parseInt(formData.quantity)
                };
                await apiClient.put(`/inventory/${this.currentInventory.id}`, inventoryData);
                Toast.success('Inventory updated successfully');
            } else {
                // Create new inventory
                const inventoryData = {
                    product_id: parseInt(formData.product_id),
                    warehouse_id: parseInt(formData.warehouse_id),
                    quantity: parseInt(formData.quantity)
                };
                await apiClient.post('/inventory/', inventoryData);
                Toast.success('Inventory created successfully');
            }
            
            this.closeModal('inventoryModal');
            
            await this.loadInventory();
        } catch (error) {
            console.error('[Inventory] Failed to save inventory:', error);
            // Extract clean error message
            let errorMessage = 'Failed to save inventory';
            if (error.message) {
                errorMessage = error.message.replace(/^Error:\s*/, '');
            }
            Toast.error(errorMessage);
        }
    },

    /**
     * Open adjust modal
     */
    async openAdjustModal(inventoryId) {
        try {
            const inventory = await apiClient.get(`/inventory/${inventoryId}`);
            const product = this.getProduct(inventory.product_id);
            const warehouse = this.getWarehouse(inventory.warehouse_id);
            
            this.currentInventory = inventory;
            
            const infoDiv = document.getElementById('adjustProductInfo');
            infoDiv.innerHTML = `
                <div class="alert alert-info">
                    <strong>Product:</strong> ${product ? product.name : 'Unknown'}<br>
                    <strong>Warehouse:</strong> ${warehouse ? warehouse.name : 'Unknown'}<br>
                    <strong>Current Quantity:</strong> ${Utils.formatNumber(inventory.quantity)}
                </div>
            `;
            
            // Reset adjustment field
            document.getElementById('adjustment').value = '';
            
            const modalElement = document.getElementById('adjustModal');
            if (modalElement) {
                const modalBackdrop = document.createElement('div');
                modalBackdrop.className = 'modal-backdrop fade show';
                document.body.appendChild(modalBackdrop);
                modalElement.classList.add('show');
                modalElement.style.display = 'block';
                document.body.classList.add('modal-open');
            }
        } catch (error) {
            console.error('[Inventory] Failed to load inventory:', error);
            Toast.error('Failed to load inventory details');
        }
    },

    /**
     * Save adjustment
     */
    async saveAdjustment() {
        if (!this.adjustValidator.validate()) {
            Toast.warning('Please enter a valid adjustment value');
            return;
        }
        
        const formData = this.adjustValidator.getFormData();
        const delta = parseInt(formData.adjustment);
        
        try {
            await apiClient.patch(`/inventory/${this.currentInventory.id}/adjust`, { delta });
            Toast.success(`Inventory adjusted by ${delta > 0 ? '+' : ''}${delta}`);
            
            this.closeModal('adjustModal');
            await this.loadInventory();
        } catch (error) {
            console.error('[Inventory] Failed to adjust inventory:', error);
            let errorMessage = 'Failed to adjust inventory';
            if (error.message) {
                errorMessage = error.message.replace(/^Error:\s*/, '');
            }
            Toast.error(errorMessage);
        }
    },

    /**
     * Archive inventory
     */
    async archiveInventory(inventoryId) {
        if (!confirm('Are you sure you want to archive this inventory record?')) {
            return;
        }
        
        try {
            await apiClient.patch(`/inventory/${inventoryId}/archive`);
            Toast.success('Inventory archived successfully');
            await this.loadInventory();
        } catch (error) {
            console.error('[Inventory] Failed to archive inventory:', error);
            Toast.error('Failed to archive inventory');
        }
    },

    /**
     * Activate inventory
     */
    async activateInventory(inventoryId) {
        try {
            await apiClient.patch(`/inventory/${inventoryId}/activate`);
            Toast.success('Inventory activated successfully');
            await this.loadInventory();
        } catch (error) {
            console.error('[Inventory] Failed to activate inventory:', error);
            Toast.error('Failed to activate inventory');
        }
    },

    /**
     * Close modal
     */
    closeModal(modalId) {
        const modalElement = document.getElementById(modalId);
        if (modalElement) {
            modalElement.classList.remove('show');
            modalElement.style.display = 'none';
            modalElement.setAttribute('aria-hidden', 'true');
            modalElement.removeAttribute('aria-modal');
            modalElement.removeAttribute('role');
            
            // Remove all backdrops
            const backdrops = document.querySelectorAll('.modal-backdrop');
            backdrops.forEach(backdrop => backdrop.remove());
            
            // Remove modal-open class from body
            document.body.classList.remove('modal-open');
            document.body.style.overflow = '';
            document.body.style.paddingRight = '';
        }
    },

    /**
     * Reset form
     */
    resetForm() {
        this.currentInventory = null;
        this.formValidator.reset();
    },

    /**
     * Show inventory detail modal
     */
    async showInventoryDetail(inventoryId) {
        try {
            this.selectedInventoryId = inventoryId;
            const inventory = await apiClient.get(`/inventory/${inventoryId}`);
            const product = this.getProduct(inventory.product_id);
            const warehouse = this.getWarehouse(inventory.warehouse_id);
            const isLowStock = product && inventory.quantity < product.minimum_stock_level;
            
            const detailContent = document.getElementById('inventoryDetailContent');
            detailContent.innerHTML = `
                <div class="row">
                    <div class="col-md-6 mb-3">
                        <label class="form-label text-muted">Product</label>
                        <div class="fw-bold">${product ? product.name : 'Unknown Product'}</div>
                        ${product ? `<div class="text-muted small">SKU: ${product.sku} | Category: ${product.category}</div>` : ''}
                    </div>
                    <div class="col-md-6 mb-3">
                        <label class="form-label text-muted">Status</label>
                        <div><span class="badge ${inventory.is_active ? 'bg-success' : 'bg-secondary'}">${inventory.is_active ? 'Active' : 'Archived'}</span></div>
                    </div>
                </div>
                <div class="row">
                    <div class="col-md-12 mb-3">
                        <label class="form-label text-muted">Warehouse</label>
                        <div class="fw-bold">${warehouse ? warehouse.name : 'Unknown Warehouse'}</div>
                        ${warehouse ? `<div class="text-muted small">Location: ${warehouse.location} | Code: ${warehouse.code}</div>` : ''}
                    </div>
                </div>
                <div class="row">
                    <div class="col-md-6 mb-3">
                        <label class="form-label text-muted">Current Quantity</label>
                        <div class="h3 ${isLowStock ? 'text-danger' : 'text-success'}">${Utils.formatNumber(inventory.quantity)}</div>
                        ${isLowStock ? '<span class="badge bg-warning"><i class="ti ti-alert-triangle"></i> Below Minimum Stock</span>' : ''}
                    </div>
                    <div class="col-md-6 mb-3">
                        <label class="form-label text-muted">Minimum Stock Level</label>
                        <div class="h3">${product ? Utils.formatNumber(product.minimum_stock_level) : 'N/A'}</div>
                    </div>
                </div>
                ${product ? `
                <div class="row">
                    <div class="col-md-6 mb-3">
                        <label class="form-label text-muted">Product Price</label>
                        <div>${Utils.formatCurrency(product.price)}</div>
                    </div>
                    <div class="col-md-6 mb-3">
                        <label class="form-label text-muted">Product Cost</label>
                        <div>${Utils.formatCurrency(product.cost)}</div>
                    </div>
                </div>
                ` : ''}
                <div class="row">
                    <div class="col-md-6 mb-3">
                        <label class="form-label text-muted">Created</label>
                        <div>${new Date(inventory.created_at).toLocaleString()}</div>
                    </div>
                    <div class="col-md-6 mb-3">
                        <label class="form-label text-muted">Last Updated</label>
                        <div>${new Date(inventory.updated_at).toLocaleString()}</div>
                    </div>
                </div>
            `;
            
            // Update archive button text based on status
            const archiveBtn = document.getElementById('detailArchiveBtn');
            if (inventory.is_active) {
                archiveBtn.innerHTML = '<i class="ti ti-archive"></i> Archive';
                archiveBtn.className = 'btn btn-warning';
            } else {
                archiveBtn.innerHTML = '<i class="ti ti-check"></i> Activate';
                archiveBtn.className = 'btn btn-success';
            }
            
            const modalElement = document.getElementById('inventoryDetailModal');
            if (modalElement) {
                // Show modal manually
                modalElement.classList.add('show');
                modalElement.style.display = 'block';
                modalElement.setAttribute('aria-modal', 'true');
                modalElement.setAttribute('role', 'dialog');
                modalElement.removeAttribute('aria-hidden');
                
                // Add backdrop
                const modalBackdrop = document.createElement('div');
                modalBackdrop.className = 'modal-backdrop fade show';
                modalBackdrop.setAttribute('data-modal-backdrop', 'inventoryDetailModal');
                document.body.appendChild(modalBackdrop);
                
                // Add modal-open class to body
                document.body.classList.add('modal-open');
            }
        } catch (error) {
            console.error('[Inventory] Failed to load inventory details:', error);
            Toast.error('Failed to load inventory details');
        }
    },

    /**
     * Populate product filter dropdown
     */
    populateProductFilter() {
        const select = document.getElementById('productFilter');
        select.innerHTML = '<option value="">All Products</option>' +
            this.products.map(p => `<option value="${p.id}">${p.name} (${p.sku})</option>`).join('');
    },

    /**
     * Populate warehouse filter dropdown
     */
    populateWarehouseFilter() {
        const select = document.getElementById('warehouseFilter');
        select.innerHTML = '<option value="">All Warehouses</option>' +
            this.warehouses.map(w => `<option value="${w.id}">${w.name} (${w.location})</option>`).join('');
    },

    /**
     * Populate product select in form
     */
    populateProductSelect() {
        const select = document.getElementById('product_id');
        select.innerHTML = '<option value="">Select Product</option>' +
            this.products.map(p => `<option value="${p.id}">${p.name} (${p.sku})</option>`).join('');
    },

    /**
     * Populate warehouse select in form
     */
    populateWarehouseSelect() {
        const select = document.getElementById('warehouse_id');
        select.innerHTML = '<option value="">Select Warehouse</option>' +
            this.warehouses.map(w => `<option value="${w.id}">${w.name} (${w.location})</option>`).join('');
    },
};

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    InventoryModule.init();
});
