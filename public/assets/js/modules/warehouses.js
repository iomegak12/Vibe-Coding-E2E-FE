/**
 * Warehouses Module
 * Manages warehouse operations including CRUD, filtering, and view switching
 */

const WarehousesModule = {
    allWarehouses: [],
    filteredWarehouses: [],
    locations: [],
    currentWarehouse: null,
    warehouseForm: null,
    formValidator: null,
    dataTable: null,
    viewMode: 'table', // 'table' or 'cards'
    selectedWarehouseId: null,
    currentPage: 1,
    pageSize: 10,

    /**
     * Initialize the module
     */
    async init() {
        console.log('[Warehouses] Initializing...');
        
        this.initForm();
        this.initModal();
        this.initDetailModal();
        this.initEventListeners();
        
        await this.loadWarehouses();
        
        console.log('[Warehouses] Initialized successfully');
    },

    /**
     * Initialize detail modal
     */
    initDetailModal() {
        const modalElement = document.getElementById('warehouseDetailModal');
        
        // Close button handlers for detail modal
        const detailCloseButtons = modalElement.querySelectorAll('[data-bs-dismiss="modal"]');
        detailCloseButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                this.closeModal('warehouseDetailModal');
            });
        });
        
        // Edit button in detail modal
        document.getElementById('detailEditBtn').addEventListener('click', () => {
            this.closeModal('warehouseDetailModal');
            if (this.selectedWarehouseId) {
                this.editWarehouse(this.selectedWarehouseId);
            }
        });
        
        // Archive button in detail modal
        document.getElementById('detailArchiveBtn').addEventListener('click', () => {
            this.closeModal('warehouseDetailModal');
            if (this.selectedWarehouseId) {
                const warehouse = this.allWarehouses.find(w => w.id === this.selectedWarehouseId);
                if (warehouse && warehouse.is_active) {
                    this.archiveWarehouse(this.selectedWarehouseId);
                } else {
                    this.activateWarehouse(this.selectedWarehouseId);
                }
            }
        });
    },

    /**
     * Initialize modal
     */
    initModal() {
        const modalElement = document.getElementById('warehouseModal');
        
        // Close button handlers for create/edit modal
        const closeButtons = modalElement.querySelectorAll('[data-bs-dismiss="modal"]');
        closeButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                this.closeModal('warehouseModal');
                this.resetForm();
            });
        });
    },

    /**
     * Initialize form and validator
     */
    initForm() {
        this.warehouseForm = document.getElementById('warehouseForm');
        
        this.formValidator = new FormValidator(this.warehouseForm, {
            code: {
                required: true,
                minLength: 1,
                maxLength: 20,
                requiredMessage: 'Warehouse code is required'
            },
            name: {
                required: true,
                minLength: 1,
                maxLength: 200,
                requiredMessage: 'Warehouse name is required'
            },
            location: {
                required: true,
                minLength: 1,
                maxLength: 100,
                requiredMessage: 'Location is required'
            },
            capacity: {
                required: true,
                min: 1,
                requiredMessage: 'Capacity is required',
                pattern: /^\d+$/,
                patternMessage: 'Capacity must be a positive integer'
            },
            address: {
                maxLength: 500
            },
            contact_person: {
                maxLength: 200
            },
            contact_phone: {
                maxLength: 20
            },
            contact_email: {
                maxLength: 100,
                pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                patternMessage: 'Invalid email format'
            }
        });
    },

    /**
     * Initialize event listeners
     */
    initEventListeners() {
        // Create warehouse button
        document.getElementById('createWarehouseBtn').addEventListener('click', () => {
            this.openCreateModal();
        });

        // Save warehouse button
        document.getElementById('saveWarehouseBtn').addEventListener('click', () => {
            this.saveWarehouse();
        });

        // Location filter
        document.getElementById('locationFilter').addEventListener('change', (e) => {
            this.filterByLocation(e.target.value);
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
        
        const tableView = document.getElementById('warehouses-table-view');
        const cardView = document.getElementById('warehouses-card-view');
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
     * Render actions column for table view
     */
    renderActions(warehouse) {
        const detailBtn = `<button class="btn btn-sm btn-info btn-action" onclick="WarehousesModule.showWarehouseDetail(${warehouse.id})" title="View Details">
            <i class="ti ti-eye"></i>
        </button>`;
        
        const editBtn = `<button class="btn btn-sm btn-primary btn-action" onclick="WarehousesModule.editWarehouse(${warehouse.id})" title="Edit Warehouse">
            <i class="ti ti-edit"></i>
        </button>`;
        
        const archiveBtn = warehouse.is_active
            ? `<button class="btn btn-sm btn-warning btn-action" onclick="WarehousesModule.archiveWarehouse(${warehouse.id})" title="Archive Warehouse">
                <i class="ti ti-archive"></i>
            </button>`
            : `<button class="btn btn-sm btn-success btn-action" onclick="WarehousesModule.activateWarehouse(${warehouse.id})" title="Activate Warehouse">
                <i class="ti ti-check"></i>
            </button>`;
        
        return `
            <div class="btn-group" role="group">
                ${detailBtn}
                ${editBtn}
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
                field: 'code',
                label: 'Code',
                sortable: true,
                render: (row) => `<span class="badge bg-primary-lt">${row.code}</span>`
            },
            {
                field: 'name',
                label: 'Name',
                sortable: true
            },
            {
                field: 'location',
                label: 'Location',
                sortable: true
            },
            {
                field: 'capacity',
                label: 'Capacity',
                sortable: true,
                render: (row) => Utils.formatNumber(row.capacity)
            },
            {
                field: 'contact_person',
                label: 'Contact',
                render: (row) => row.contact_person || '<span class="text-muted">N/A</span>'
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

        this.dataTable = new DataTable('warehouses-table', {
            data: this.filteredWarehouses,
            columns: columns,
            pageSize: this.pageSize,
            searchable: true,
            searchPlaceholder: 'Search warehouses...',
            onRowClick: (warehouse) => {
                this.selectedWarehouseId = warehouse.id;
                this.refreshView();
            }
        });

        this.dataTable.render();
    },

    /**
     * Render card view
     */
    renderCardView() {
        const container = document.getElementById('warehouses-cards');
        
        const startIndex = (this.currentPage - 1) * this.pageSize;
        const endIndex = startIndex + this.pageSize;
        const pageWarehouses = this.filteredWarehouses.slice(startIndex, endIndex);
        
        container.innerHTML = pageWarehouses.map(warehouse => `
            <div class="col-md-6 col-lg-4">
                <div class="card warehouse-card ${this.selectedWarehouseId === warehouse.id ? 'selected' : ''}" data-warehouse-id="${warehouse.id}">
                    <div class="card-body">
                        <div class="d-flex justify-content-between align-items-start mb-2">
                            <h3 class="card-title mb-0">${warehouse.name}</h3>
                            <span class="badge ${warehouse.is_active ? 'bg-success' : 'bg-secondary'}">${warehouse.is_active ? 'Active' : 'Archived'}</span>
                        </div>
                        <div class="text-muted small mb-2">Code: <span class="badge bg-primary-lt">${warehouse.code}</span></div>
                        <div class="text-muted small mb-2">Location: ${warehouse.location}</div>
                        <hr>
                        <div class="row">
                            <div class="col-6">
                                <div class="text-muted small">Capacity</div>
                                <div class="h4">${Utils.formatNumber(warehouse.capacity)}</div>
                            </div>
                            <div class="col-6">
                                <div class="text-muted small">Contact</div>
                                <div class="small">${warehouse.contact_person || 'N/A'}</div>
                            </div>
                        </div>
                        <hr>
                        <div class="btn-group w-100" role="group">
                            <button class="btn btn-sm btn-info" onclick="WarehousesModule.showWarehouseDetail(${warehouse.id})" title="View Details">
                                <i class="ti ti-eye"></i> Details
                            </button>
                            <button class="btn btn-sm btn-primary" onclick="WarehousesModule.editWarehouse(${warehouse.id})" title="Edit">
                                <i class="ti ti-edit"></i> Edit
                            </button>
                            ${warehouse.is_active 
                                ? `<button class="btn btn-sm btn-warning" onclick="WarehousesModule.archiveWarehouse(${warehouse.id})" title="Archive"><i class="ti ti-archive"></i> Archive</button>`
                                : `<button class="btn btn-sm btn-success" onclick="WarehousesModule.activateWarehouse(${warehouse.id})" title="Activate"><i class="ti ti-check"></i> Activate</button>`
                            }
                        </div>
                    </div>
                </div>
            </div>
        `).join('');

        // Add click handlers for cards
        container.querySelectorAll('.warehouse-card').forEach(card => {
            card.addEventListener('click', (e) => {
                if (!e.target.closest('button')) {
                    const warehouseId = parseInt(card.dataset.warehouseId);
                    this.selectedWarehouseId = warehouseId;
                    this.refreshView();
                }
            });
        });
    },

    /**
     * Load warehouses from API
     */
    async loadWarehouses() {
        try {
            Toast.info('Loading warehouses...');
            const warehouses = await apiClient.get('/warehouses/', { include_inactive: true });
            
            this.allWarehouses = warehouses;
            this.filteredWarehouses = warehouses;
            
            // Extract unique locations
            this.locations = [...new Set(warehouses.map(w => w.location))].sort();
            this.populateLocationFilter();
            
            this.refreshView();
            Toast.success(`Loaded ${warehouses.length} warehouses`);
        } catch (error) {
            console.error('[Warehouses] Failed to load warehouses:', error);
            Toast.error('Failed to load warehouses');
        }
    },

    /**
     * Open create modal
     */
    openCreateModal() {
        this.currentWarehouse = null;
        this.resetForm();
        document.getElementById('warehouseModalLabel').textContent = 'Create New Warehouse';
        
        // Enable code field for new warehouses
        const codeInput = document.getElementById('code');
        if (codeInput) {
            codeInput.disabled = false;
            codeInput.classList.remove('bg-secondary-lt');
        }
        
        const modalElement = document.getElementById('warehouseModal');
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
     * Edit warehouse
     */
    async editWarehouse(warehouseId) {
        try {
            Toast.info('Loading warehouse details...');
            const warehouse = await apiClient.get(`/warehouses/${warehouseId}`);
            this.currentWarehouse = warehouse;
            
            document.getElementById('warehouseModalLabel').textContent = 'Edit Warehouse';
            this.formValidator.setFormData({
                code: warehouse.code,
                name: warehouse.name,
                location: warehouse.location,
                capacity: warehouse.capacity,
                address: warehouse.address || '',
                contact_person: warehouse.contact_person || '',
                contact_phone: warehouse.contact_phone || '',
                contact_email: warehouse.contact_email || ''
            });
            
            // Disable code field when editing (code is immutable)
            const codeInput = document.getElementById('code');
            if (codeInput) {
                codeInput.disabled = true;
                codeInput.classList.add('bg-secondary-lt');
            }
            
            const modalElement = document.getElementById('warehouseModal');
            if (modalElement) {
                const modalBackdrop = document.createElement('div');
                modalBackdrop.className = 'modal-backdrop fade show';
                document.body.appendChild(modalBackdrop);
                modalElement.classList.add('show');
                modalElement.style.display = 'block';
                document.body.classList.add('modal-open');
            }
        } catch (error) {
            console.error('[Warehouses] Failed to load warehouse:', error);
            Toast.error('Failed to load warehouse details');
        }
    },

    /**
     * Save warehouse (create or update)
     */
    async saveWarehouse() {
        if (!this.formValidator.validate()) {
            Toast.warning('Please fix validation errors');
            return;
        }
        
        const formData = this.formValidator.getFormData();
        
        try {
            if (this.currentWarehouse) {
                // Update existing warehouse (code cannot be updated)
                const warehouseData = {
                    name: formData.name,
                    location: formData.location,
                    capacity: parseInt(formData.capacity),
                    address: formData.address || null,
                    contact_person: formData.contact_person || null,
                    contact_phone: formData.contact_phone || null,
                    contact_email: formData.contact_email || null
                };
                await apiClient.put(`/warehouses/${this.currentWarehouse.id}`, warehouseData);
                Toast.success('Warehouse updated successfully');
            } else {
                // Create new warehouse (requires code)
                const warehouseData = {
                    code: formData.code,
                    name: formData.name,
                    location: formData.location,
                    capacity: parseInt(formData.capacity),
                    address: formData.address || null,
                    contact_person: formData.contact_person || null,
                    contact_phone: formData.contact_phone || null,
                    contact_email: formData.contact_email || null
                };
                await apiClient.post('/warehouses/', warehouseData);
                Toast.success('Warehouse created successfully');
            }
            
            this.closeModal('warehouseModal');
            
            await this.loadWarehouses();
        } catch (error) {
            console.error('[Warehouses] Failed to save warehouse:', error);
            // Extract clean error message
            let errorMessage = 'Failed to save warehouse';
            if (error.message) {
                errorMessage = error.message.replace(/^Error:\s*/, '');
            }
            Toast.error(errorMessage);
        }
    },

    /**
     * Archive warehouse
     */
    async archiveWarehouse(warehouseId) {
        if (!confirm('Are you sure you want to archive this warehouse?')) {
            return;
        }
        
        try {
            await apiClient.patch(`/warehouses/${warehouseId}/archive`);
            Toast.success('Warehouse archived successfully');
            await this.loadWarehouses();
        } catch (error) {
            console.error('[Warehouses] Failed to archive warehouse:', error);
            Toast.error('Failed to archive warehouse');
        }
    },

    /**
     * Activate warehouse
     */
    async activateWarehouse(warehouseId) {
        try {
            await apiClient.patch(`/warehouses/${warehouseId}/activate`);
            Toast.success('Warehouse activated successfully');
            await this.loadWarehouses();
        } catch (error) {
            console.error('[Warehouses] Failed to activate warehouse:', error);
            Toast.error('Failed to activate warehouse');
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
        this.currentWarehouse = null;
        this.formValidator.reset();
    },

    /**
     * Show warehouse detail modal
     */
    async showWarehouseDetail(warehouseId) {
        try {
            this.selectedWarehouseId = warehouseId;
            const warehouse = await apiClient.get(`/warehouses/${warehouseId}`);
            
            const detailContent = document.getElementById('warehouseDetailContent');
            detailContent.innerHTML = `
                <div class="row">
                    <div class="col-md-6 mb-3">
                        <label class="form-label text-muted">Warehouse Code</label>
                        <div class="fw-bold"><span class="badge bg-primary-lt">${warehouse.code}</span></div>
                    </div>
                    <div class="col-md-6 mb-3">
                        <label class="form-label text-muted">Status</label>
                        <div><span class="badge ${warehouse.is_active ? 'bg-success' : 'bg-secondary'}">${warehouse.is_active ? 'Active' : 'Archived'}</span></div>
                    </div>
                </div>
                <div class="row">
                    <div class="col-md-12 mb-3">
                        <label class="form-label text-muted">Warehouse Name</label>
                        <div class="fw-bold">${warehouse.name}</div>
                    </div>
                </div>
                <div class="row">
                    <div class="col-md-6 mb-3">
                        <label class="form-label text-muted">Location</label>
                        <div>${warehouse.location}</div>
                    </div>
                    <div class="col-md-6 mb-3">
                        <label class="form-label text-muted">Capacity</label>
                        <div class="fw-bold">${Utils.formatNumber(warehouse.capacity)}</div>
                    </div>
                </div>
                ${warehouse.address ? `
                <div class="row">
                    <div class="col-md-12 mb-3">
                        <label class="form-label text-muted">Address</label>
                        <div>${warehouse.address}</div>
                    </div>
                </div>
                ` : ''}
                <div class="row">
                    <div class="col-md-4 mb-3">
                        <label class="form-label text-muted">Contact Person</label>
                        <div>${warehouse.contact_person || '<span class="text-muted">N/A</span>'}</div>
                    </div>
                    <div class="col-md-4 mb-3">
                        <label class="form-label text-muted">Contact Phone</label>
                        <div>${warehouse.contact_phone || '<span class="text-muted">N/A</span>'}</div>
                    </div>
                    <div class="col-md-4 mb-3">
                        <label class="form-label text-muted">Contact Email</label>
                        <div>${warehouse.contact_email || '<span class="text-muted">N/A</span>'}</div>
                    </div>
                </div>
                <div class="row">
                    <div class="col-md-6 mb-3">
                        <label class="form-label text-muted">Created</label>
                        <div>${new Date(warehouse.created_at).toLocaleString()}</div>
                    </div>
                    <div class="col-md-6 mb-3">
                        <label class="form-label text-muted">Last Updated</label>
                        <div>${new Date(warehouse.updated_at).toLocaleString()}</div>
                    </div>
                </div>
            `;
            
            // Update archive button text based on status
            const archiveBtn = document.getElementById('detailArchiveBtn');
            if (warehouse.is_active) {
                archiveBtn.innerHTML = '<i class="ti ti-archive"></i> Archive';
                archiveBtn.className = 'btn btn-warning';
            } else {
                archiveBtn.innerHTML = '<i class="ti ti-check"></i> Activate';
                archiveBtn.className = 'btn btn-success';
            }
            
            const modalElement = document.getElementById('warehouseDetailModal');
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
                modalBackdrop.setAttribute('data-modal-backdrop', 'warehouseDetailModal');
                document.body.appendChild(modalBackdrop);
                
                // Add modal-open class to body
                document.body.classList.add('modal-open');
            }
        } catch (error) {
            console.error('[Warehouses] Failed to load warehouse details:', error);
            Toast.error('Failed to load warehouse details');
        }
    },

    /**
     * Populate location filter dropdown
     */
    populateLocationFilter() {
        const select = document.getElementById('locationFilter');
        select.innerHTML = '<option value="">All Locations</option>' +
            this.locations.map(loc => `<option value="${loc}">${loc}</option>`).join('');
    },

    /**
     * Filter warehouses by location
     */
    filterByLocation(location) {
        if (location) {
            this.filteredWarehouses = this.allWarehouses.filter(w => w.location === location);
        } else {
            this.filteredWarehouses = this.allWarehouses;
        }
        this.currentPage = 1;
        this.refreshView();
    },
};

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    WarehousesModule.init();
});
