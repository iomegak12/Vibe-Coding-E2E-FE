/**
 * Transactions Module
 * Manages stock transactions (IN, OUT, TRANSFER, ADJUSTMENT)
 */

const TransactionsModule = {
    allTransactions: [],
    filteredTransactions: [],
    products: [],
    warehouses: [],
    dataTable: null,
    viewMode: 'table',
    selectedTransactionId: null,
    currentPage: 1,
    pageSize: 10,
    filters: {
        type: null,
        productId: null,
        warehouseId: null
    },
    validators: {},

    /**
     * Initialize the module
     */
    async init() {
        console.log('[Transactions] Initializing...');
        
        await this.loadReferenceData();
        this.initForms();
        this.initModals();
        this.initEventListeners();
        
        await this.loadTransactions();
        
        console.log('[Transactions] Initialized successfully');
    },

    /**
     * Load reference data
     */
    async loadReferenceData() {
        try {
            const [products, warehouses] = await Promise.all([
                apiClient.get('/products/', { include_inactive: false }),
                apiClient.get('/warehouses/', { include_inactive: false })
            ]);
            
            this.products = products;
            this.warehouses = warehouses;
            
            this.populateFilters();
            this.populateFormSelects();
        } catch (error) {
            console.error('[Transactions] Failed to load reference data:', error);
            Toast.error('Failed to load products and warehouses');
        }
    },

    /**
     * Initialize all forms and validators
     */
    initForms() {
        // Stock In Validator
        this.validators.stockIn = new FormValidator(document.getElementById('stockInForm'), {
            product_id: { required: true, requiredMessage: 'Please select a product' },
            warehouse_id: { required: true, requiredMessage: 'Please select a warehouse' },
            quantity: { required: true, min: 1, requiredMessage: 'Quantity is required', pattern: /^\d+$/, patternMessage: 'Must be a positive number' },
            reference_number: { maxLength: 100 },
            notes: {}
        });

        // Stock Out Validator
        this.validators.stockOut = new FormValidator(document.getElementById('stockOutForm'), {
            product_id: { required: true, requiredMessage: 'Please select a product' },
            warehouse_id: { required: true, requiredMessage: 'Please select a warehouse' },
            quantity: { required: true, min: 1, requiredMessage: 'Quantity is required', pattern: /^\d+$/, patternMessage: 'Must be a positive number' },
            reference_number: { maxLength: 100 },
            notes: {}
        });

        // Transfer Validator
        this.validators.transfer = new FormValidator(document.getElementById('transferForm'), {
            product_id: { required: true, requiredMessage: 'Please select a product' },
            from_warehouse_id: { required: true, requiredMessage: 'Please select source warehouse' },
            to_warehouse_id: { required: true, requiredMessage: 'Please select destination warehouse' },
            quantity: { required: true, min: 1, requiredMessage: 'Quantity is required', pattern: /^\d+$/, patternMessage: 'Must be a positive number' },
            reference_number: { maxLength: 100 },
            notes: {}
        });

        // Adjustment Validator
        this.validators.adjustment = new FormValidator(document.getElementById('adjustmentForm'), {
            product_id: { required: true, requiredMessage: 'Please select a product' },
            warehouse_id: { required: true, requiredMessage: 'Please select a warehouse' },
            quantity: { required: true, requiredMessage: 'Adjustment quantity is required', pattern: /^[+-]?\d+$/, patternMessage: 'Must be a number with +/- sign' },
            reason: { required: true, minLength: 1, requiredMessage: 'Reason is required' },
            reference_number: { maxLength: 100 },
            notes: {}
        });
    },

    /**
     * Initialize all modals
     */
    initModals() {
        const modalIds = ['stockInModal', 'stockOutModal', 'transferModal', 'adjustmentModal', 'transactionDetailModal'];
        
        modalIds.forEach(modalId => {
            const modalElement = document.getElementById(modalId);
            if (modalElement) {
                const closeButtons = modalElement.querySelectorAll('[data-bs-dismiss="modal"]');
                closeButtons.forEach(btn => {
                    btn.addEventListener('click', (e) => {
                        e.preventDefault();
                        this.closeModal(modalId);
                    });
                });
            }
        });
    },

    /**
     * Initialize event listeners
     */
    initEventListeners() {
        // Transaction type buttons
        document.getElementById('stockInBtn').addEventListener('click', () => this.openStockInModal());
        document.getElementById('stockOutBtn').addEventListener('click', () => this.openStockOutModal());
        document.getElementById('transferBtn').addEventListener('click', () => this.openTransferModal());
        document.getElementById('adjustmentBtn').addEventListener('click', () => this.openAdjustmentModal());

        // Save buttons
        document.getElementById('saveStockInBtn').addEventListener('click', () => this.saveStockIn());
        document.getElementById('saveStockOutBtn').addEventListener('click', () => this.saveStockOut());
        document.getElementById('saveTransferBtn').addEventListener('click', () => this.saveTransfer());
        document.getElementById('saveAdjustmentBtn').addEventListener('click', () => this.saveAdjustment());

        // Filters
        document.getElementById('typeFilter').addEventListener('change', (e) => {
            this.filters.type = e.target.value || null;
            this.applyFilters();
        });
        document.getElementById('productFilter').addEventListener('change', (e) => {
            this.filters.productId = e.target.value ? parseInt(e.target.value) : null;
            this.applyFilters();
        });
        document.getElementById('warehouseFilter').addEventListener('change', (e) => {
            this.filters.warehouseId = e.target.value ? parseInt(e.target.value) : null;
            this.applyFilters();
        });

        // View toggle
        document.getElementById('viewTable').addEventListener('click', () => this.switchView('table'));
        document.getElementById('viewCards').addEventListener('click', () => this.switchView('cards'));
    },

    /**
     * Switch between table and card views
     */
    switchView(mode) {
        this.viewMode = mode;
        
        const tableView = document.getElementById('transactions-table-view');
        const cardView = document.getElementById('transactions-card-view');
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
     * Get transaction type badge
     */
    getTypeBadge(type) {
        const badges = {
            'IN': '<span class="badge bg-success">Stock In</span>',
            'OUT': '<span class="badge bg-danger">Stock Out</span>',
            'TRANSFER': '<span class="badge bg-primary">Transfer</span>',
            'ADJUSTMENT': '<span class="badge bg-warning">Adjustment</span>'
        };
        return badges[type] || '<span class="badge bg-secondary">Unknown</span>';
    },

    /**
     * Render table view
     */
    renderTableView() {
        const columns = [
            {
                field: 'transaction_date',
                label: 'Date',
                sortable: true,
                render: (row) => new Date(row.transaction_date).toLocaleString()
            },
            {
                field: 'transaction_type',
                label: 'Type',
                sortable: true,
                render: (row) => this.getTypeBadge(row.transaction_type)
            },
            {
                field: 'product_id',
                label: 'Product',
                sortable: true,
                render: (row) => {
                    const product = this.getProduct(row.product_id);
                    return product ? `
                        <div>
                            <strong>${product.name}</strong>
                            <div class="text-muted small">SKU: ${product.sku}</div>
                        </div>
                    ` : '<span class="text-muted">Unknown</span>';
                }
            },
            {
                field: 'warehouse_id',
                label: 'Warehouse',
                sortable: true,
                render: (row) => {
                    const warehouse = this.getWarehouse(row.warehouse_id);
                    return warehouse ? `
                        <div>
                            <strong>${warehouse.name}</strong>
                            <div class="text-muted small">${warehouse.location}</div>
                        </div>
                    ` : '<span class="text-muted">Unknown</span>';
                }
            },
            {
                field: 'quantity',
                label: 'Quantity',
                sortable: true,
                render: (row) => {
                    const sign = row.quantity >= 0 ? '+' : '';
                    const color = row.quantity >= 0 ? 'text-success' : 'text-danger';
                    return `<strong class="${color}">${sign}${Utils.formatNumber(row.quantity)}</strong>`;
                }
            },
            {
                field: 'reference_number',
                label: 'Reference',
                render: (row) => row.reference_number || '<span class="text-muted">-</span>'
            },
            {
                field: 'actions',
                label: 'Actions',
                render: (row) => `
                    <button class="btn btn-sm btn-info btn-action" onclick="TransactionsModule.showTransactionDetail(${row.id})" title="View Details">
                        <i class="ti ti-eye"></i>
                    </button>
                `
            }
        ];

        this.dataTable = new DataTable('transactions-table', {
            data: this.filteredTransactions,
            columns: columns,
            pageSize: this.pageSize,
            searchable: true,
            searchPlaceholder: 'Search transactions...',
            onRowClick: (transaction) => {
                this.selectedTransactionId = transaction.id;
                this.refreshView();
            }
        });

        this.dataTable.render();
    },

    /**
     * Render card view
     */
    renderCardView() {
        const container = document.getElementById('transactions-cards');
        
        const startIndex = (this.currentPage - 1) * this.pageSize;
        const endIndex = startIndex + this.pageSize;
        const pageTransactions = this.filteredTransactions.slice(startIndex, endIndex);
        
        container.innerHTML = pageTransactions.map(transaction => {
            const product = this.getProduct(transaction.product_id);
            const warehouse = this.getWarehouse(transaction.warehouse_id);
            const sign = transaction.quantity >= 0 ? '+' : '';
            const color = transaction.quantity >= 0 ? 'text-success' : 'text-danger';
            
            return `
            <div class="col-md-6 col-lg-4">
                <div class="card transaction-card ${this.selectedTransactionId === transaction.id ? 'selected' : ''}" data-transaction-id="${transaction.id}">
                    <div class="card-body">
                        <div class="d-flex justify-content-between align-items-start mb-2">
                            <div>
                                ${this.getTypeBadge(transaction.transaction_type)}
                                <div class="text-muted small mt-1">${new Date(transaction.transaction_date).toLocaleString()}</div>
                            </div>
                            <div class="h3 mb-0 ${color}">${sign}${Utils.formatNumber(transaction.quantity)}</div>
                        </div>
                        <hr>
                        <div class="mb-2">
                            <div class="text-muted small">Product</div>
                            <div class="fw-bold">${product ? product.name : 'Unknown'}</div>
                            ${product ? `<div class="text-muted small">SKU: ${product.sku}</div>` : ''}
                        </div>
                        <div class="mb-2">
                            <div class="text-muted small">Warehouse</div>
                            <div>${warehouse ? warehouse.name : 'Unknown'}</div>
                            ${warehouse ? `<div class="text-muted small">${warehouse.location}</div>` : ''}
                        </div>
                        ${transaction.reference_number ? `
                        <div class="mb-2">
                            <div class="text-muted small">Reference</div>
                            <div>${transaction.reference_number}</div>
                        </div>
                        ` : ''}
                        <hr>
                        <button class="btn btn-sm btn-info w-100" onclick="TransactionsModule.showTransactionDetail(${transaction.id})">
                            <i class="ti ti-eye"></i> View Details
                        </button>
                    </div>
                </div>
            </div>
        `;
        }).join('');

        // Add click handlers for cards
        container.querySelectorAll('.transaction-card').forEach(card => {
            card.addEventListener('click', (e) => {
                if (!e.target.closest('button')) {
                    const transactionId = parseInt(card.dataset.transactionId);
                    this.selectedTransactionId = transactionId;
                    this.refreshView();
                }
            });
        });
    },

    /**
     * Load transactions
     */
    async loadTransactions() {
        try {
            Toast.info('Loading transactions...');
            const transactions = await apiClient.get('/transactions/');
            
            this.allTransactions = transactions;
            this.applyFilters();
            
            Toast.success(`Loaded ${transactions.length} transactions`);
        } catch (error) {
            console.error('[Transactions] Failed to load transactions:', error);
            Toast.error('Failed to load transactions');
        }
    },

    /**
     * Apply filters
     */
    applyFilters() {
        let filtered = this.allTransactions;

        if (this.filters.type) {
            filtered = filtered.filter(t => t.transaction_type === this.filters.type);
        }

        if (this.filters.productId) {
            filtered = filtered.filter(t => t.product_id === this.filters.productId);
        }

        if (this.filters.warehouseId) {
            filtered = filtered.filter(t => t.warehouse_id === this.filters.warehouseId);
        }

        this.filteredTransactions = filtered;
        this.currentPage = 1;
        this.refreshView();
    },

    /**
     * Populate filter dropdowns
     */
    populateFilters() {
        const productFilter = document.getElementById('productFilter');
        productFilter.innerHTML = '<option value="">All Products</option>' +
            this.products.map(p => `<option value="${p.id}">${p.name} (${p.sku})</option>`).join('');

        const warehouseFilter = document.getElementById('warehouseFilter');
        warehouseFilter.innerHTML = '<option value="">All Warehouses</option>' +
            this.warehouses.map(w => `<option value="${w.id}">${w.name} (${w.location})</option>`).join('');
    },

    /**
     * Populate form select dropdowns
     */
    populateFormSelects() {
        const productOptions = '<option value="">Select Product</option>' +
            this.products.map(p => `<option value="${p.id}">${p.name} (${p.sku})</option>`).join('');

        const warehouseOptions = '<option value="">Select Warehouse</option>' +
            this.warehouses.map(w => `<option value="${w.id}">${w.name} (${w.location})</option>`).join('');

        // Stock In
        document.getElementById('stockin_product_id').innerHTML = productOptions;
        document.getElementById('stockin_warehouse_id').innerHTML = warehouseOptions;

        // Stock Out
        document.getElementById('stockout_product_id').innerHTML = productOptions;
        document.getElementById('stockout_warehouse_id').innerHTML = warehouseOptions;

        // Transfer
        document.getElementById('transfer_product_id').innerHTML = productOptions;
        document.getElementById('transfer_from_warehouse_id').innerHTML = warehouseOptions;
        document.getElementById('transfer_to_warehouse_id').innerHTML = warehouseOptions;

        // Adjustment
        document.getElementById('adjustment_product_id').innerHTML = productOptions;
        document.getElementById('adjustment_warehouse_id').innerHTML = warehouseOptions;
    },

    /**
     * Open Stock In modal
     */
    openStockInModal() {
        this.validators.stockIn.reset();
        this.showModal('stockInModal');
    },

    /**
     * Open Stock Out modal
     */
    openStockOutModal() {
        this.validators.stockOut.reset();
        this.showModal('stockOutModal');
    },

    /**
     * Open Transfer modal
     */
    openTransferModal() {
        this.validators.transfer.reset();
        this.showModal('transferModal');
    },

    /**
     * Open Adjustment modal
     */
    openAdjustmentModal() {
        this.validators.adjustment.reset();
        this.showModal('adjustmentModal');
    },

    /**
     * Save Stock In
     */
    async saveStockIn() {
        if (!this.validators.stockIn.validate()) {
            Toast.warning('Please fix validation errors');
            return;
        }

        const formData = this.validators.stockIn.getFormData();
        const data = {
            product_id: parseInt(formData.product_id),
            warehouse_id: parseInt(formData.warehouse_id),
            quantity: parseInt(formData.quantity),
            reference_number: formData.reference_number || null,
            notes: formData.notes || null
        };

        try {
            await apiClient.post('/transactions/stock-in', data);
            Toast.success('Stock in recorded successfully');
            this.closeModal('stockInModal');
            await this.loadTransactions();
        } catch (error) {
            console.error('[Transactions] Failed to record stock in:', error);
            Toast.error(error.message?.replace(/^Error:\s*/, '') || 'Failed to record stock in');
        }
    },

    /**
     * Save Stock Out
     */
    async saveStockOut() {
        if (!this.validators.stockOut.validate()) {
            Toast.warning('Please fix validation errors');
            return;
        }

        const formData = this.validators.stockOut.getFormData();
        const data = {
            product_id: parseInt(formData.product_id),
            warehouse_id: parseInt(formData.warehouse_id),
            quantity: parseInt(formData.quantity),
            reference_number: formData.reference_number || null,
            notes: formData.notes || null
        };

        try {
            await apiClient.post('/transactions/stock-out', data);
            Toast.success('Stock out recorded successfully');
            this.closeModal('stockOutModal');
            await this.loadTransactions();
        } catch (error) {
            console.error('[Transactions] Failed to record stock out:', error);
            Toast.error(error.message?.replace(/^Error:\s*/, '') || 'Failed to record stock out');
        }
    },

    /**
     * Save Transfer
     */
    async saveTransfer() {
        if (!this.validators.transfer.validate()) {
            Toast.warning('Please fix validation errors');
            return;
        }

        const formData = this.validators.transfer.getFormData();
        
        // Validate same warehouse
        if (formData.from_warehouse_id === formData.to_warehouse_id) {
            Toast.error('Cannot transfer to the same warehouse');
            return;
        }

        const data = {
            product_id: parseInt(formData.product_id),
            from_warehouse_id: parseInt(formData.from_warehouse_id),
            to_warehouse_id: parseInt(formData.to_warehouse_id),
            quantity: parseInt(formData.quantity),
            reference_number: formData.reference_number || null,
            notes: formData.notes || null
        };

        try {
            await apiClient.post('/transactions/transfer', data);
            Toast.success('Transfer recorded successfully');
            this.closeModal('transferModal');
            await this.loadTransactions();
        } catch (error) {
            console.error('[Transactions] Failed to record transfer:', error);
            Toast.error(error.message?.replace(/^Error:\s*/, '') || 'Failed to record transfer');
        }
    },

    /**
     * Save Adjustment
     */
    async saveAdjustment() {
        if (!this.validators.adjustment.validate()) {
            Toast.warning('Please fix validation errors');
            return;
        }

        const formData = this.validators.adjustment.getFormData();
        const data = {
            product_id: parseInt(formData.product_id),
            warehouse_id: parseInt(formData.warehouse_id),
            quantity: parseInt(formData.quantity),
            reason: formData.reason,
            reference_number: formData.reference_number || null,
            notes: formData.notes || null
        };

        try {
            await apiClient.post('/transactions/adjustment', data);
            Toast.success('Adjustment recorded successfully');
            this.closeModal('adjustmentModal');
            await this.loadTransactions();
        } catch (error) {
            console.error('[Transactions] Failed to record adjustment:', error);
            Toast.error(error.message?.replace(/^Error:\s*/, '') || 'Failed to record adjustment');
        }
    },

    /**
     * Show transaction detail modal
     */
    async showTransactionDetail(transactionId) {
        try {
            this.selectedTransactionId = transactionId;
            const transaction = await apiClient.get(`/transactions/${transactionId}`);
            const product = this.getProduct(transaction.product_id);
            const warehouse = this.getWarehouse(transaction.warehouse_id);
            
            const detailContent = document.getElementById('transactionDetailContent');
            detailContent.innerHTML = `
                <div class="row">
                    <div class="col-md-6 mb-3">
                        <label class="form-label text-muted">Transaction Type</label>
                        <div>${this.getTypeBadge(transaction.transaction_type)}</div>
                    </div>
                    <div class="col-md-6 mb-3">
                        <label class="form-label text-muted">Transaction Date</label>
                        <div class="fw-bold">${new Date(transaction.transaction_date).toLocaleString()}</div>
                    </div>
                </div>
                <div class="row">
                    <div class="col-md-12 mb-3">
                        <label class="form-label text-muted">Product</label>
                        <div class="fw-bold">${product ? product.name : 'Unknown Product'}</div>
                        ${product ? `<div class="text-muted small">SKU: ${product.sku} | Category: ${product.category}</div>` : ''}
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
                        <label class="form-label text-muted">Quantity</label>
                        <div class="h3 ${transaction.quantity >= 0 ? 'text-success' : 'text-danger'}">
                            ${transaction.quantity >= 0 ? '+' : ''}${Utils.formatNumber(transaction.quantity)}
                        </div>
                    </div>
                    <div class="col-md-6 mb-3">
                        <label class="form-label text-muted">Reference Number</label>
                        <div>${transaction.reference_number || '<span class="text-muted">N/A</span>'}</div>
                    </div>
                </div>
                ${transaction.notes ? `
                <div class="row">
                    <div class="col-md-12 mb-3">
                        <label class="form-label text-muted">Notes</label>
                        <div class="alert alert-info">${transaction.notes}</div>
                    </div>
                </div>
                ` : ''}
                <div class="row">
                    <div class="col-md-6 mb-3">
                        <label class="form-label text-muted">Created</label>
                        <div>${new Date(transaction.created_at).toLocaleString()}</div>
                    </div>
                    <div class="col-md-6 mb-3">
                        <label class="form-label text-muted">Last Updated</label>
                        <div>${new Date(transaction.updated_at).toLocaleString()}</div>
                    </div>
                </div>
            `;
            
            this.showModal('transactionDetailModal');
        } catch (error) {
            console.error('[Transactions] Failed to load transaction details:', error);
            Toast.error('Failed to load transaction details');
        }
    },

    /**
     * Show modal
     */
    showModal(modalId) {
        const modalElement = document.getElementById(modalId);
        if (modalElement) {
            const modalBackdrop = document.createElement('div');
            modalBackdrop.className = 'modal-backdrop fade show';
            document.body.appendChild(modalBackdrop);
            modalElement.classList.add('show');
            modalElement.style.display = 'block';
            modalElement.setAttribute('aria-modal', 'true');
            modalElement.setAttribute('role', 'dialog');
            modalElement.removeAttribute('aria-hidden');
            document.body.classList.add('modal-open');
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
            
            const backdrops = document.querySelectorAll('.modal-backdrop');
            backdrops.forEach(backdrop => backdrop.remove());
            
            document.body.classList.remove('modal-open');
            document.body.style.overflow = '';
            document.body.style.paddingRight = '';
        }
    },
};

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    TransactionsModule.init();
});
