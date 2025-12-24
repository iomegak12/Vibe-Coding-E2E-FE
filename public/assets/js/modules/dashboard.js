/**
 * Dashboard Module
 * Handles dashboard analytics and visualizations
 */

'use strict';

const Dashboard = {
    refreshInterval: null,
    refreshRate: 5 * 60 * 1000, // 5 minutes

    /**
     * Initialize dashboard
     */
    async init() {
        console.log('[Dashboard] Initializing...');

        await this.loadAllData();
        this.startAutoRefresh();

        // Redraw charts on window resize
        window.addEventListener('resize', Utils.debounce(() => {
            this.redrawCharts();
        }, 300));
    },

    /**
     * Load all dashboard data
     */
    async loadAllData() {
        try {
            await Promise.all([
                this.loadSummaryCards(),
                this.loadLowStockAlerts(),
                this.loadWarehouseUtilization(),
                this.loadCategoryValuation(),
                this.loadRecentTransactions(),
            ]);

            console.log('[Dashboard] All data loaded');
        } catch (error) {
            console.error('[Dashboard] Failed to load data:', error);
            toast.error('Failed to load dashboard data');
        }
    },

    /**
     * Load summary cards
     */
    async loadSummaryCards() {
        try {
            const [summary, lowStock] = await Promise.all([
                apiClient.get('/reports/summary'),
                apiClient.get('/reports/low-stock'),
            ]);

            // Total Products
            document.getElementById('total-products').textContent = summary.total_products || 0;

            // Total Warehouses
            document.getElementById('total-warehouses').textContent = summary.total_warehouses || 0;

            // Total Inventory Value
            const totalValue = summary.total_value || 0;
            const valueElement = document.getElementById('total-inventory-value');
            valueElement.textContent = Utils.formatCompactCurrency(totalValue);
            valueElement.title = Utils.formatCurrency(totalValue); // Full value in tooltip

            // Low Stock Items
            document.getElementById('low-stock-count').textContent = lowStock.length;

        } catch (error) {
            console.error('[Dashboard] Failed to load summary cards:', error);
            throw error;
        }
    },

    /**
     * Load low stock alerts
     */
    async loadLowStockAlerts() {
        try {
            const lowStock = await apiClient.get('/reports/low-stock');

            const tbody = document.getElementById('low-stock-table');
            if (!tbody) return;

            if (lowStock.length === 0) {
                tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted">No low stock items</td></tr>';
                return;
            }

            tbody.innerHTML = lowStock.slice(0, 10).map(item => {
                return `
                    <tr>
                        <td>
                            <strong>${item.product_name}</strong><br>
                            <small class="text-muted">${item.product_sku}</small>
                        </td>
                        <td>${item.warehouse_name}</td>
                        <td><span class="badge bg-danger">${Utils.formatNumber(item.current_quantity)}</span></td>
                        <td>${Utils.formatNumber(item.minimum_stock_level)}</td>
                    </tr>
                `;
            }).join('');

        } catch (error) {
            console.error('[Dashboard] Failed to load low stock alerts:', error);
            throw error;
        }
    },

    /**
     * Load warehouse utilization chart
     */
    async loadWarehouseUtilization() {
        try {
            const utilization = await apiClient.get('/reports/warehouse-utilization');

            const chartData = utilization.map(wh => ({
                label: wh.warehouse_name,
                value: parseFloat(wh.total_quantity) || 0,
                color: this.getUtilizationColor(wh.total_quantity, wh.capacity),
            }));

            ChartUtils.drawBarChart('warehouse-chart', chartData, {
                width: 600,
                height: 300,
                barColor: '#206bc4',
                showValues: true,
            });

            // Add tooltip functionality
            const canvas = document.getElementById('warehouse-chart');
            if (canvas && canvas.barData) {
                canvas.title = 'Hover over bars for full warehouse names';
                canvas.style.cursor = 'pointer';
                
                canvas.addEventListener('mousemove', (e) => {
                    const rect = canvas.getBoundingClientRect();
                    const x = e.clientX - rect.left;
                    
                    let tooltipText = '';
                    canvas.barData.forEach(bar => {
                        if (x >= bar.x && x <= bar.x + bar.width) {
                            tooltipText = `${bar.label}: ${Utils.formatNumber(bar.value)}`;
                        }
                    });
                    
                    canvas.title = tooltipText || 'Hover over bars for details';
                });
            }

        } catch (error) {
            console.error('[Dashboard] Failed to load warehouse utilization:', error);
            throw error;
        }
    },

    /**
     * Load category valuation chart
     */
    async loadCategoryValuation() {
        try {
            const valuation = await apiClient.get('/reports/valuation/by-category');

            const chartData = valuation.map(cat => ({
                label: cat.category,
                value: cat.total_value,
            }));

            ChartUtils.drawPieChart('category-chart', chartData, {
                width: 500,
                height: 300,
                showLegend: true,
                showPercentages: true,
            });

        } catch (error) {
            console.error('[Dashboard] Failed to load category valuation:', error);
            throw error;
        }
    },

    /**
     * Load recent transactions
     */
    async loadRecentTransactions() {
        try {
            const transactions = await apiClient.get('/transactions/');
            const products = await apiClient.get('/products/');

            const tbody = document.getElementById('recent-transactions-table');
            if (!tbody) return;

            if (transactions.length === 0) {
                tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted">No recent transactions</td></tr>';
                return;
            }

            // Get the most recent 10 transactions
            const recentTransactions = transactions
                .sort((a, b) => new Date(b.transaction_date) - new Date(a.transaction_date))
                .slice(0, 10);

            tbody.innerHTML = recentTransactions.map(txn => {
                const product = products.find(p => p.id === txn.product_id);
                
                // Badge colors based on transaction type
                const typeBadges = {
                    'IN': '<span class="badge bg-success">Stock In</span>',
                    'OUT': '<span class="badge bg-danger">Stock Out</span>',
                    'TRANSFER': '<span class="badge bg-primary">Transfer</span>',
                    'ADJUSTMENT': '<span class="badge bg-warning">Adjustment</span>'
                };
                const typeBadge = typeBadges[txn.transaction_type] || `<span class="badge bg-secondary">${txn.transaction_type}</span>`;
                
                const sign = txn.quantity >= 0 ? '+' : '';
                const qtyColor = txn.quantity >= 0 ? 'text-success' : 'text-danger';

                return `
                    <tr>
                        <td>${typeBadge}</td>
                        <td>
                            <strong>${product?.name || 'Unknown'}</strong><br>
                            <small class="text-muted">${product?.sku || 'N/A'}</small>
                        </td>
                        <td class="${qtyColor}"><strong>${sign}${Utils.formatNumber(txn.quantity)}</strong></td>
                        <td><small>${new Date(txn.transaction_date).toLocaleString()}</small></td>
                    </tr>
                `;
            }).join('');

        } catch (error) {
            console.error('[Dashboard] Failed to load recent transactions:', error);
            throw error;
        }
    },

    /**
     * Get utilization color based on percentage
     */
    getUtilizationColor(current, capacity) {
        if (capacity === 0) return '#94a3b8';
        const percentage = (current / capacity) * 100;
        if (percentage >= 80) return '#d63939';
        if (percentage >= 60) return '#f59f00';
        return '#2fb344';
    },

    /**
     * Redraw all charts
     */
    redrawCharts() {
        this.loadWarehouseUtilization();
        this.loadCategoryValuation();
    },

    /**
     * Start auto-refresh
     */
    startAutoRefresh() {
        if (this.refreshInterval) {
            clearInterval(this.refreshInterval);
        }

        this.refreshInterval = setInterval(() => {
            console.log('[Dashboard] Auto-refreshing...');
            this.loadAllData();
        }, this.refreshRate);

        console.log(`[Dashboard] Auto-refresh enabled (every ${this.refreshRate / 1000 / 60} minutes)`);
    },

    /**
     * Stop auto-refresh
     */
    stopAutoRefresh() {
        if (this.refreshInterval) {
            clearInterval(this.refreshInterval);
            this.refreshInterval = null;
            console.log('[Dashboard] Auto-refresh disabled');
        }
    },
};

// Make globally accessible
window.Dashboard = Dashboard;
