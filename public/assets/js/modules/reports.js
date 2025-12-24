/**
 * Reports Module
 * Analytics and reporting for inventory management
 */

const ReportsModule = {
    summary: null,
    lowStock: [],
    stockByProduct: [],
    stockByWarehouse: [],
    valuationByProduct: [],
    valuationByWarehouse: [],
    valuationByCategory: [],

    /**
     * Initialize the module
     */
    async init() {
        console.log('[Reports] Initializing...');
        
        this.initEventListeners();
        await this.loadAllReports();
        
        console.log('[Reports] Initialized successfully');
    },

    /**
     * Initialize event listeners
     */
    initEventListeners() {
        document.getElementById('refreshAllBtn').addEventListener('click', () => this.loadAllReports());
        document.getElementById('refreshLowStockBtn').addEventListener('click', () => this.loadLowStock());
        document.getElementById('refreshStockByProductBtn').addEventListener('click', () => this.loadStockByProduct());
        document.getElementById('refreshStockByWarehouseBtn').addEventListener('click', () => this.loadStockByWarehouse());
        document.getElementById('refreshValuationByProductBtn').addEventListener('click', () => this.loadValuationByProduct());
        document.getElementById('refreshValuationByWarehouseBtn').addEventListener('click', () => this.loadValuationByWarehouse());
        document.getElementById('refreshValuationByCategoryBtn').addEventListener('click', () => this.loadValuationByCategory());
    },

    /**
     * Load all reports
     */
    async loadAllReports() {
        toast.info('Loading all reports...');
        
        await Promise.all([
            this.loadSummary(),
            this.loadLowStock(),
            this.loadStockByProduct(),
            this.loadStockByWarehouse(),
            this.loadValuationByProduct(),
            this.loadValuationByWarehouse(),
            this.loadValuationByCategory()
        ]);
        
        toast.success('All reports loaded successfully');
    },

    /**
     * Load summary
     */
    async loadSummary() {
        try {
            this.summary = await apiClient.get('/reports/summary');
            this.renderSummary();
        } catch (error) {
            console.error('[Reports] Failed to load summary:', error);
            toast.error('Failed to load summary');
        }
    },

    /**
     * Render summary cards
     */
    renderSummary() {
        if (!this.summary) return;

        document.getElementById('summaryTotalProducts').textContent = Utils.formatNumber(this.summary.total_products || 0);
        document.getElementById('summaryActiveProducts').textContent = Utils.formatNumber(this.summary.active_products || 0);
        document.getElementById('summaryTotalWarehouses').textContent = Utils.formatNumber(this.summary.total_warehouses || 0);
        document.getElementById('summaryActiveWarehouses').textContent = Utils.formatNumber(this.summary.total_warehouses || 0);
        document.getElementById('summaryTotalQuantity').textContent = Utils.formatNumber(this.summary.total_stock_quantity || 0);
        document.getElementById('summaryTotalValue').textContent = Utils.formatCurrency(this.summary.total_inventory_value || 0);
    },

    /**
     * Load low stock alerts
     */
    async loadLowStock() {
        const container = document.getElementById('lowStockContainer');
        
        try {
            container.innerHTML = `
                <div class="text-center text-muted py-4">
                    <div class="spinner-border spinner-border-sm me-2" role="status"></div>
                    Loading low stock alerts...
                </div>
            `;
            
            this.lowStock = await apiClient.get('/reports/low-stock');
            this.renderLowStock();
        } catch (error) {
            console.error('[Reports] Failed to load low stock:', error);
            container.innerHTML = `
                <div class="alert alert-danger">
                    Failed to load low stock alerts
                </div>
            `;
        }
    },

    /**
     * Render low stock alerts
     */
    renderLowStock() {
        const container = document.getElementById('lowStockContainer');
        
        if (this.lowStock.length === 0) {
            container.innerHTML = `
                <div class="alert alert-success mb-0">
                    <i class="ti ti-check me-2"></i>
                    All products are at or above minimum stock levels!
                </div>
            `;
            return;
        }

        container.innerHTML = `
            <div class="table-responsive">
                <table class="table table-sm table-hover">
                    <thead>
                        <tr>
                            <th>Product</th>
                            <th>Warehouse</th>
                            <th>Current</th>
                            <th>Minimum</th>
                            <th>Deficit</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${this.lowStock.map(item => `
                            <tr>
                                <td>
                                    <strong>${item.product_name}</strong>
                                    <div class="text-muted small">SKU: ${item.product_sku}</div>
                                </td>
                                <td>
                                    ${item.warehouse_name}
                                    <div class="text-muted small">${item.location}</div>
                                </td>
                                <td>
                                    <span class="badge bg-danger">${Utils.formatNumber(item.current_quantity)}</span>
                                </td>
                                <td>${Utils.formatNumber(item.minimum_stock_level)}</td>
                                <td>
                                    <strong class="text-danger">-${Utils.formatNumber(item.deficit)}</strong>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
    },

    /**
     * Load stock by product
     */
    async loadStockByProduct() {
        const container = document.getElementById('stockByProductContainer');
        
        try {
            container.innerHTML = `
                <div class="text-center text-muted py-4">
                    <div class="spinner-border spinner-border-sm me-2" role="status"></div>
                    Loading...
                </div>
            `;
            
            this.stockByProduct = await apiClient.get('/reports/stock-levels/by-product');
            this.renderStockByProduct();
        } catch (error) {
            console.error('[Reports] Failed to load stock by product:', error);
            container.innerHTML = `
                <div class="alert alert-danger">Failed to load stock data</div>
            `;
        }
    },

    /**
     * Render stock by product
     */
    renderStockByProduct() {
        const container = document.getElementById('stockByProductContainer');
        
        if (this.stockByProduct.length === 0) {
            container.innerHTML = `<div class="text-muted">No stock data available</div>`;
            return;
        }

        container.innerHTML = this.stockByProduct.map(product => `
            <div class="mb-3 pb-3 border-bottom">
                <div class="d-flex justify-content-between align-items-start mb-2">
                    <div>
                        <strong>${product.product_name}</strong>
                        <div class="text-muted small">SKU: ${product.product_sku} | ${product.category}</div>
                    </div>
                    <div class="text-end">
                        <div class="h3 mb-0">${Utils.formatNumber(product.total_quantity)}</div>
                        <div class="text-muted small">${product.warehouse_count} location${product.warehouse_count !== 1 ? 's' : ''}</div>
                    </div>
                </div>
                ${product.warehouses && product.warehouses.length > 0 ? `
                    <div class="small">
                        ${product.warehouses.map(wh => `
                            <div class="d-flex justify-content-between py-1">
                                <span class="text-muted">${wh.warehouse_name} (${wh.location})</span>
                                <strong>${Utils.formatNumber(wh.quantity)}</strong>
                            </div>
                        `).join('')}
                    </div>
                ` : ''}
            </div>
        `).join('');
    },

    /**
     * Load stock by warehouse
     */
    async loadStockByWarehouse() {
        const container = document.getElementById('stockByWarehouseContainer');
        
        try {
            container.innerHTML = `
                <div class="text-center text-muted py-4">
                    <div class="spinner-border spinner-border-sm me-2" role="status"></div>
                    Loading...
                </div>
            `;
            
            this.stockByWarehouse = await apiClient.get('/reports/stock-levels/by-warehouse');
            this.renderStockByWarehouse();
        } catch (error) {
            console.error('[Reports] Failed to load stock by warehouse:', error);
            container.innerHTML = `
                <div class="alert alert-danger">Failed to load stock data</div>
            `;
        }
    },

    /**
     * Render stock by warehouse
     */
    renderStockByWarehouse() {
        const container = document.getElementById('stockByWarehouseContainer');
        
        if (this.stockByWarehouse.length === 0) {
            container.innerHTML = `<div class="text-muted">No stock data available</div>`;
            return;
        }

        container.innerHTML = this.stockByWarehouse.map(warehouse => `
            <div class="mb-3 pb-3 border-bottom">
                <div class="d-flex justify-content-between align-items-start mb-2">
                    <div>
                        <strong>${warehouse.warehouse_name}</strong>
                        <div class="text-muted small">${warehouse.location}</div>
                    </div>
                    <div class="text-end">
                        <div class="h3 mb-0">${Utils.formatNumber(warehouse.total_quantity)}</div>
                        <div class="text-muted small">${warehouse.total_products} product${warehouse.total_products !== 1 ? 's' : ''}</div>
                    </div>
                </div>
                ${warehouse.products && warehouse.products.length > 0 ? `
                    <div class="small">
                        ${warehouse.products.map(prod => `
                            <div class="d-flex justify-content-between py-1">
                                <span class="text-muted">${prod.name} (${prod.sku})</span>
                                <strong>${Utils.formatNumber(prod.quantity)}</strong>
                            </div>
                        `).join('')}
                    </div>
                ` : ''}
            </div>
        `).join('');
    },

    /**
     * Load valuation by product
     */
    async loadValuationByProduct() {
        const container = document.getElementById('valuationByProductContainer');
        
        try {
            container.innerHTML = `
                <div class="text-center text-muted py-4">
                    <div class="spinner-border spinner-border-sm me-2" role="status"></div>
                    Loading...
                </div>
            `;
            
            this.valuationByProduct = await apiClient.get('/reports/valuation/by-product');
            this.renderValuationByProduct();
        } catch (error) {
            console.error('[Reports] Failed to load valuation by product:', error);
            container.innerHTML = `
                <div class="alert alert-danger">Failed to load valuation</div>
            `;
        }
    },

    /**
     * Render valuation by product
     */
    renderValuationByProduct() {
        const container = document.getElementById('valuationByProductContainer');
        
        if (this.valuationByProduct.length === 0) {
            container.innerHTML = `<div class="text-muted">No valuation data available</div>`;
            return;
        }

        // Sort by value descending
        const sorted = [...this.valuationByProduct].sort((a, b) => b.total_value - a.total_value);

        container.innerHTML = sorted.map(product => `
            <div class="mb-3 pb-3 border-bottom">
                <div class="d-flex justify-content-between align-items-start mb-1">
                    <div>
                        <strong>${product.product_name}</strong>
                        <div class="text-muted small">SKU: ${product.product_sku}</div>
                    </div>
                    <div class="text-end">
                        <div class="h4 mb-0 text-success">${Utils.formatCurrency(product.total_value)}</div>
                    </div>
                </div>
                <div class="small text-muted">
                    ${Utils.formatNumber(product.total_quantity)} units × ${Utils.formatCurrency(product.unit_price)}
                </div>
            </div>
        `).join('');
    },

    /**
     * Load valuation by warehouse
     */
    async loadValuationByWarehouse() {
        const container = document.getElementById('valuationByWarehouseContainer');
        
        try {
            container.innerHTML = `
                <div class="text-center text-muted py-4">
                    <div class="spinner-border spinner-border-sm me-2" role="status"></div>
                    Loading...
                </div>
            `;
            
            this.valuationByWarehouse = await apiClient.get('/reports/valuation/by-warehouse');
            this.renderValuationByWarehouse();
        } catch (error) {
            console.error('[Reports] Failed to load valuation by warehouse:', error);
            container.innerHTML = `
                <div class="alert alert-danger">Failed to load valuation</div>
            `;
        }
    },

    /**
     * Render valuation by warehouse
     */
    renderValuationByWarehouse() {
        const container = document.getElementById('valuationByWarehouseContainer');
        
        if (this.valuationByWarehouse.length === 0) {
            container.innerHTML = `<div class="text-muted">No valuation data available</div>`;
            return;
        }

        // Sort by value descending
        const sorted = [...this.valuationByWarehouse].sort((a, b) => b.total_value - a.total_value);

        container.innerHTML = sorted.map(warehouse => `
            <div class="mb-3 pb-3 border-bottom">
                <div class="d-flex justify-content-between align-items-start mb-1">
                    <div>
                        <strong>${warehouse.warehouse_name}</strong>
                        <div class="text-muted small">${warehouse.location}</div>
                    </div>
                    <div class="text-end">
                        <div class="h4 mb-0 text-success">${Utils.formatCurrency(warehouse.total_value)}</div>
                    </div>
                </div>
                <div class="small text-muted">
                    ${Utils.formatNumber(warehouse.total_products)} products | ${Utils.formatNumber(warehouse.total_quantity)} total units
                </div>
            </div>
        `).join('');
    },

    /**
     * Load valuation by category
     */
    async loadValuationByCategory() {
        const container = document.getElementById('valuationByCategoryContainer');
        
        try {
            container.innerHTML = `
                <div class="text-center text-muted py-4">
                    <div class="spinner-border spinner-border-sm me-2" role="status"></div>
                    Loading...
                </div>
            `;
            
            this.valuationByCategory = await apiClient.get('/reports/valuation/by-category');
            this.renderValuationByCategory();
        } catch (error) {
            console.error('[Reports] Failed to load valuation by category:', error);
            container.innerHTML = `
                <div class="alert alert-danger">Failed to load valuation</div>
            `;
        }
    },

    /**
     * Render valuation by category
     */
    renderValuationByCategory() {
        const container = document.getElementById('valuationByCategoryContainer');
        
        if (this.valuationByCategory.length === 0) {
            container.innerHTML = `<div class="text-muted">No valuation data available</div>`;
            return;
        }

        // Sort by value descending
        const sorted = [...this.valuationByCategory].sort((a, b) => b.total_value - a.total_value);

        // Calculate total for percentage
        const grandTotal = sorted.reduce((sum, cat) => sum + cat.total_value, 0);

        container.innerHTML = sorted.map(category => {
            const percentage = grandTotal > 0 ? (category.total_value / grandTotal * 100).toFixed(1) : 0;
            
            return `
                <div class="mb-3 pb-3 border-bottom">
                    <div class="d-flex justify-content-between align-items-start mb-2">
                        <div>
                            <strong>${category.category}</strong>
                            <div class="text-muted small">${Utils.formatNumber(category.product_count)} product${category.product_count !== 1 ? 's' : ''}</div>
                        </div>
                        <div class="text-end">
                            <div class="h4 mb-0 text-success">${Utils.formatCurrency(category.total_value)}</div>
                            <div class="text-muted small">${percentage}%</div>
                        </div>
                    </div>
                    <div class="progress" style="height: 8px;">
                        <div class="progress-bar bg-success" role="progressbar" style="width: ${percentage}%"></div>
                    </div>
                    <div class="small text-muted mt-1">
                        ${Utils.formatNumber(category.total_quantity)} units
                    </div>
                </div>
            `;
        }).join('');
    }
};

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    ReportsModule.init();
});
