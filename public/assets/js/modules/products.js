/**
 * Products Module
 * Manages product CRUD operations and UI interactions
 */

'use strict';

const ProductsModule = {
    dataTable: null,
    currentProduct: null,
    productForm: null,
    formValidator: null,
    selectedProductId: null,
    currentView: 'table', // 'table' or 'cards'
    allProducts: [],
    filteredProducts: [],
    categories: [],
    currentPage: 1,
    pageSize: 25,

    /**
     * Initialize module
     */
    async init() {
        console.log('[Products] Initializing...');
        
        this.initModal();
        this.initDetailModal();
        this.initForm();
        this.initDataTable();
        this.attachEventListeners();
        
        await this.loadProducts();
        this.populateCategoryFilter();
        
        console.log('[Products] Initialized successfully');
    },

    /**
     * Initialize detail modal
     */
    initDetailModal() {
        const modalElement = document.getElementById('productDetailModal');
        
        // Close button handlers for detail modal
        const detailCloseButtons = modalElement.querySelectorAll('[data-bs-dismiss="modal"]');
        detailCloseButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                this.closeModal('productDetailModal');
            });
        });
        
        // Edit button in detail modal
        document.getElementById('detailEditBtn').addEventListener('click', () => {
            this.closeModal('productDetailModal');
            if (this.selectedProductId) {
                this.editProduct(this.selectedProductId);
            }
        });
        
        // Archive button in detail modal
        document.getElementById('detailArchiveBtn').addEventListener('click', () => {
            this.closeModal('productDetailModal');
            if (this.selectedProductId) {
                const product = this.allProducts.find(p => p.id === this.selectedProductId);
                if (product && product.is_active) {
                    this.archiveProduct(this.selectedProductId);
                } else {
                    this.activateProduct(this.selectedProductId);
                }
            }
        });
    },

    /**
     * Initialize modal
     */
    initModal() {
        const modalElement = document.getElementById('productModal');
        
        // Close button handlers for create/edit modal
        const closeButtons = modalElement.querySelectorAll('[data-bs-dismiss="modal"]');
        closeButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                this.closeModal('productModal');
                this.resetForm();
            });
        });
    },

    /**
     * Initialize form and validator
     */
    initForm() {
        this.productForm = document.getElementById('productForm');
        
        this.formValidator = new FormValidator(this.productForm, {
            sku: {
                required: true,
                minLength: 1,
                maxLength: 50,
                requiredMessage: 'SKU is required'
            },
            name: {
                required: true,
                minLength: 1,
                maxLength: 200,
                requiredMessage: 'Product name is required'
            },
            category: {
                required: true,
                minLength: 1,
                maxLength: 100,
                requiredMessage: 'Category is required'
            },
            price: {
                required: true,
                number: true,
                min: 0.01,
                requiredMessage: 'Price is required'
            },
            cost: {
                required: true,
                number: true,
                min: 0.01,
                requiredMessage: 'Cost is required'
            },
            minimum_stock_level: {
                number: true,
                min: 0
            }
        });
    },

    /**
     * Initialize DataTable
     */
    initDataTable() {
        this.dataTable = new DataTable('products-table', {
            columns: [
                {
                    label: 'Product Name',
                    field: 'name',
                    sortable: true,
                    render: (row) => {
                        const statusBadge = row.is_active 
                            ? '<span class="badge bg-success ms-2">Active</span>' 
                            : '<span class="badge bg-secondary ms-2">Archived</span>';
                        return `
                            <div>
                                <strong>${row.name}</strong>
                                <div class="text-muted small">SKU: ${row.sku} | Category: ${row.category}</div>
                            </div>
                            ${statusBadge}
                        `;
                    }
                },
                {
                    label: 'Pricing',
                    field: 'price',
                    sortable: true,
                    width: '200px',
                    render: (row) => {
                        return `
                            <div>
                                <div><strong>Price:</strong> ${Utils.formatCurrency(row.price)}</div>
                                <div class="text-muted small">Cost: ${Utils.formatCurrency(row.cost)}</div>
                            </div>
                        `;
                    }
                },
                {
                    label: 'Stock Info',
                    field: 'minimum_stock_level',
                    sortable: true,
                    width: '150px',
                    render: (row) => {
                        return `
                            <div>
                                <div class="text-muted small">Min Stock</div>
                                <div><strong>${Utils.formatNumber(row.minimum_stock_level)}</strong></div>
                            </div>
                        `;
                    }
                },
                {
                    label: 'Actions',
                    field: 'actions',
                    sortable: false,
                    width: '200px',
                    render: (row) => this.renderActions(row)
                }
            ],
            data: [],
            searchable: true,
            sortable: true,
            pageSize: 25,
            searchPlaceholder: 'Search products...',
            onRowClick: (row) => {
                this.selectProduct(row.id);
            }
        });
    },

    /**
     * Render action buttons
     */
    renderActions(product) {
        const detailBtn = `<button class="btn btn-sm btn-info btn-action" onclick="ProductsModule.showProductDetail(${product.id})" title="View Details">
            <i class="ti ti-eye"></i>
        </button>`;
        
        const editBtn = `<button class="btn btn-sm btn-primary btn-action" onclick="ProductsModule.editProduct(${product.id})" title="Edit Product">
            <i class="ti ti-edit"></i>
        </button>`;
        
        const archiveBtn = product.is_active
            ? `<button class="btn btn-sm btn-warning btn-action" onclick="ProductsModule.archiveProduct(${product.id})" title="Archive Product">
                <i class="ti ti-archive"></i>
            </button>`
            : `<button class="btn btn-sm btn-success btn-action" onclick="ProductsModule.activateProduct(${product.id})" title="Activate Product">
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
     * Attach event listeners
     */
    attachEventListeners() {
        // Create product button
        document.getElementById('createProductBtn')?.addEventListener('click', () => {
            this.openCreateModal();
        });
        
        // Save product button
        document.getElementById('saveProductBtn').addEventListener('click', () => {
            this.saveProduct();
        });
        
        // View toggle buttons
        document.getElementById('viewTable').addEventListener('click', () => {
            this.switchView('table');
        });
        
        document.getElementById('viewCards').addEventListener('click', () => {
            this.switchView('cards');
        });
        
        // Category filter
        document.getElementById('categoryFilter').addEventListener('change', (e) => {
            this.filterByCategory(e.target.value);
        });
    },

    /**
     * Load all products
     */
    async loadProducts() {
        try {
            Toast.info('Loading products...');
            const products = await apiClient.get('/products', { limit: 1000 });
            this.allProducts = products;
            this.filteredProducts = products;
            
            // Extract unique categories
            this.categories = [...new Set(products.map(p => p.category))].sort();
            
            this.refreshView();
            Toast.success(`Loaded ${products.length} products`);
        } catch (error) {
            console.error('[Products] Failed to load products:', error);
            Toast.error('Failed to load products');
        }
    },

    /**
     * Open create modal
     */
    openCreateModal() {
        this.currentProduct = null;
        this.resetForm();
        document.getElementById('productModalLabel').textContent = 'Create New Product';
        
        // Enable SKU field for new products
        const skuInput = document.getElementById('sku');
        if (skuInput) {
            skuInput.disabled = false;
            skuInput.classList.remove('bg-secondary-lt');
        }
        
        const modalElement = document.getElementById('productModal');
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
     * Edit product
     */
    async editProduct(productId) {
        try {
            Toast.info('Loading product details...');
            const product = await apiClient.get(`/products/${productId}`);
            this.currentProduct = product;
            
            document.getElementById('productModalLabel').textContent = 'Edit Product';
            this.formValidator.setFormData({
                sku: product.sku,
                name: product.name,
                description: product.description || '',
                category: product.category,
                price: product.price,
                cost: product.cost,
                minimum_stock_level: product.minimum_stock_level || 0,
                supplier_name: product.supplier_name || ''
            });
            
            // Disable SKU field when editing (SKU is immutable)
            const skuInput = document.getElementById('sku');
            if (skuInput) {
                skuInput.disabled = true;
                skuInput.classList.add('bg-secondary-lt');
            }
            
            const modalElement = document.getElementById('productModal');
            if (modalElement) {
                const modalBackdrop = document.createElement('div');
                modalBackdrop.className = 'modal-backdrop fade show';
                document.body.appendChild(modalBackdrop);
                modalElement.classList.add('show');
                modalElement.style.display = 'block';
                document.body.classList.add('modal-open');
            }
        } catch (error) {
            console.error('[Products] Failed to load product:', error);
            Toast.error('Failed to load product details');
        }
    },

    /**
     * Save product (create or update)
     */
    async saveProduct() {
        if (!this.formValidator.validate()) {
            Toast.warning('Please fix validation errors');
            return;
        }
        
        const formData = this.formValidator.getFormData();
        
        try {
            if (this.currentProduct) {
                // Update existing product (SKU cannot be updated)
                const productData = {
                    name: formData.name,
                    description: formData.description || null,
                    category: formData.category,
                    price: parseFloat(formData.price),
                    cost: parseFloat(formData.cost),
                    minimum_stock_level: formData.minimum_stock_level ? parseInt(formData.minimum_stock_level) : 0,
                    supplier_name: formData.supplier_name || null
                };
                await apiClient.put(`/products/${this.currentProduct.id}`, productData);
                Toast.success('Product updated successfully');
            } else {
                // Create new product (requires SKU)
                const productData = {
                    sku: formData.sku,
                    name: formData.name,
                    description: formData.description || null,
                    category: formData.category,
                    price: parseFloat(formData.price),
                    cost: parseFloat(formData.cost),
                    minimum_stock_level: formData.minimum_stock_level ? parseInt(formData.minimum_stock_level) : 0,
                    supplier_name: formData.supplier_name || null
                };
                await apiClient.post('/products', productData);
                Toast.success('Product created successfully');
            }
            
            this.closeModal('productModal');
            
            await this.loadProducts();
        } catch (error) {
            console.error('[Products] Failed to save product:', error);
            // Extract clean error message
            let errorMessage = 'Failed to save product';
            if (error.message) {
                // Remove "Error: " prefix if present
                errorMessage = error.message.replace(/^Error:\s*/, '');
            }
            Toast.error(errorMessage);
        }
    },

    /**
     * Archive product
     */
    async archiveProduct(productId) {
        if (!confirm('Are you sure you want to archive this product?')) {
            return;
        }
        
        try {
            await apiClient.patch(`/products/${productId}/archive`);
            Toast.success('Product archived successfully');
            await this.loadProducts();
        } catch (error) {
            console.error('[Products] Failed to archive product:', error);
            Toast.error('Failed to archive product');
        }
    },

    /**
     * Activate product
     */
    async activateProduct(productId) {
        try {
            await apiClient.patch(`/products/${productId}/activate`);
            Toast.success('Product activated successfully');
            await this.loadProducts();
        } catch (error) {
            console.error('[Products] Failed to activate product:', error);
            Toast.error('Failed to activate product');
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
        this.currentProduct = null;
        this.formValidator.reset();
    },

    /**
     * Switch between table and card view
     */
    switchView(view) {
        this.currentView = view;
        
        // Update button states
        document.getElementById('viewTable').classList.toggle('active', view === 'table');
        document.getElementById('viewCards').classList.toggle('active', view === 'cards');
        
        // Show/hide views
        document.getElementById('products-table-view').style.display = view === 'table' ? 'block' : 'none';
        document.getElementById('products-card-view').style.display = view === 'cards' ? 'block' : 'none';
        
        this.refreshView();
    },

    /**
     * Refresh current view
     */
    refreshView() {
        if (this.currentView === 'table') {
            this.dataTable.setData(this.filteredProducts);
        } else {
            this.renderCards();
        }
    },

    /**
     * Render card view
     */
    renderCards() {
        const container = document.getElementById('products-cards');
        
        if (this.filteredProducts.length === 0) {
            container.innerHTML = '<div class="col-12 text-center text-muted py-5">No products found</div>';
            return;
        }
        
        const startIndex = (this.currentPage - 1) * this.pageSize;
        const endIndex = startIndex + this.pageSize;
        const pageProducts = this.filteredProducts.slice(startIndex, endIndex);
        
        container.innerHTML = pageProducts.map(product => `
            <div class="col-md-6 col-lg-4">
                <div class="card product-card ${this.selectedProductId === product.id ? 'selected' : ''}" data-product-id="${product.id}">
                    <div class="card-body">
                        <div class="d-flex justify-content-between align-items-start mb-2">
                            <h3 class="card-title mb-0">${product.name}</h3>
                            <span class="badge ${product.is_active ? 'bg-success' : 'bg-secondary'}">${product.is_active ? 'Active' : 'Archived'}</span>
                        </div>
                        <div class="text-muted small mb-2">SKU: ${product.sku}</div>
                        <div class="text-muted small mb-2">Category: ${product.category}</div>
                        <hr>
                        <div class="row">
                            <div class="col-6">
                                <div class="text-muted small">Price</div>
                                <div class="h4">${Utils.formatCurrency(product.price)}</div>
                            </div>
                            <div class="col-6">
                                <div class="text-muted small">Min Stock</div>
                                <div class="h4">${Utils.formatNumber(product.minimum_stock_level)}</div>
                            </div>
                        </div>
                        <hr>
                        <div class="btn-group w-100" role="group">
                            <button class="btn btn-sm btn-info" onclick="ProductsModule.showProductDetail(${product.id})" title="View Details">
                                <i class="ti ti-eye"></i> Details
                            </button>
                            <button class="btn btn-sm btn-primary" onclick="ProductsModule.editProduct(${product.id})" title="Edit">
                                <i class="ti ti-edit"></i> Edit
                            </button>
                            ${product.is_active 
                                ? `<button class="btn btn-sm btn-warning" onclick="ProductsModule.archiveProduct(${product.id})" title="Archive"><i class="ti ti-archive"></i> Archive</button>`
                                : `<button class="btn btn-sm btn-success" onclick="ProductsModule.activateProduct(${product.id})" title="Activate"><i class="ti ti-check"></i> Activate</button>`
                            }
                        </div>
                    </div>
                </div>
            </div>
        `).join('');
        
        // Add click handlers for card selection
        container.querySelectorAll('.product-card').forEach(card => {
            card.addEventListener('click', (e) => {
                if (!e.target.closest('button')) {
                    const productId = parseInt(card.dataset.productId);
                    this.selectProduct(productId);
                }
            });
        });
    },

    /**
     * Select a product (highlight)
     */
    selectProduct(productId) {
        this.selectedProductId = productId;
        
        // Update card view selection
        document.querySelectorAll('.product-card').forEach(card => {
            card.classList.toggle('selected', parseInt(card.dataset.productId) === productId);
        });
        
        // Update table view selection (if DataTable supports it)
        document.querySelectorAll('.datatable-table tbody tr').forEach(row => {
            const rowProductId = this.filteredProducts[parseInt(row.dataset.index)]?.id;
            row.classList.toggle('selected', rowProductId === productId);
        });
    },

    /**
     * Show product detail modal
     */
    async showProductDetail(productId) {
        try {
            this.selectedProductId = productId;
            const product = await apiClient.get(`/products/${productId}`);
            
            const content = `
                <div class="row">
                    <div class="col-md-6 mb-3">
                        <label class="form-label fw-bold">SKU</label>
                        <div>${product.sku}</div>
                    </div>
                    <div class="col-md-6 mb-3">
                        <label class="form-label fw-bold">Status</label>
                        <div><span class="badge ${product.is_active ? 'bg-success' : 'bg-secondary'}">${product.is_active ? 'Active' : 'Archived'}</span></div>
                    </div>
                    <div class="col-12 mb-3">
                        <label class="form-label fw-bold">Product Name</label>
                        <div>${product.name}</div>
                    </div>
                    <div class="col-12 mb-3">
                        <label class="form-label fw-bold">Description</label>
                        <div>${product.description || '-'}</div>
                    </div>
                    <div class="col-md-6 mb-3">
                        <label class="form-label fw-bold">Category</label>
                        <div>${product.category}</div>
                    </div>
                    <div class="col-md-6 mb-3">
                        <label class="form-label fw-bold">Supplier</label>
                        <div>${product.supplier_name || '-'}</div>
                    </div>
                    <div class="col-md-4 mb-3">
                        <label class="form-label fw-bold">Price</label>
                        <div class="h4 text-primary">${Utils.formatCurrency(product.price)}</div>
                    </div>
                    <div class="col-md-4 mb-3">
                        <label class="form-label fw-bold">Cost</label>
                        <div class="h4 text-muted">${Utils.formatCurrency(product.cost)}</div>
                    </div>
                    <div class="col-md-4 mb-3">
                        <label class="form-label fw-bold">Minimum Stock Level</label>
                        <div class="h4">${Utils.formatNumber(product.minimum_stock_level)}</div>
                    </div>
                    <div class="col-md-6 mb-3">
                        <label class="form-label fw-bold">Created At</label>
                        <div>${Utils.formatDateTime(product.created_at)}</div>
                    </div>
                    <div class="col-md-6 mb-3">
                        <label class="form-label fw-bold">Updated At</label>
                        <div>${Utils.formatDateTime(product.updated_at)}</div>
                    </div>
                </div>
            `;
            
            document.getElementById('productDetailContent').innerHTML = content;
            document.getElementById('productDetailModalLabel').textContent = product.name;
            
            // Update archive button text
            const archiveBtn = document.getElementById('detailArchiveBtn');
            if (product.is_active) {
                archiveBtn.innerHTML = '<i class="ti ti-archive"></i> Archive';
                archiveBtn.className = 'btn btn-warning';
            } else {
                archiveBtn.innerHTML = '<i class="ti ti-check"></i> Activate';
                archiveBtn.className = 'btn btn-success';
            }
            
            const modalElement = document.getElementById('productDetailModal');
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
                modalBackdrop.setAttribute('data-modal-backdrop', 'productDetailModal');
                document.body.appendChild(modalBackdrop);
                
                // Add modal-open class to body
                document.body.classList.add('modal-open');
            }
        } catch (error) {
            console.error('[Products] Failed to load product details:', error);
            Toast.error('Failed to load product details');
        }
    },

    /**
     * Populate category filter dropdown
     */
    populateCategoryFilter() {
        const select = document.getElementById('categoryFilter');
        select.innerHTML = '<option value="">All Categories</option>' +
            this.categories.map(cat => `<option value="${cat}">${cat}</option>`).join('');
    },

    /**
     * Filter products by category
     */
    filterByCategory(category) {
        if (category) {
            this.filteredProducts = this.allProducts.filter(p => p.category === category);
        } else {
            this.filteredProducts = this.allProducts;
        }
        this.currentPage = 1;
        this.refreshView();
    },
};

// Initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => ProductsModule.init());
} else {
    ProductsModule.init();
}
