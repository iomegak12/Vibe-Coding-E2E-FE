/**
 * DataTable Component
 * Reusable table with sorting, searching, and pagination
 */

'use strict';

class DataTable {
    constructor(containerId, options = {}) {
        this.container = document.getElementById(containerId);
        if (!this.container) {
            throw new Error(`Container element with ID "${containerId}" not found`);
        }

        this.options = {
            columns: options.columns || [],
            data: options.data || [],
            searchable: options.searchable !== false,
            sortable: options.sortable !== false,
            pageSize: options.pageSize || 10,
            pageSizeOptions: options.pageSizeOptions || [10, 25, 50, 100],
            onRowClick: options.onRowClick || null,
            emptyMessage: options.emptyMessage || 'No data available',
            searchPlaceholder: options.searchPlaceholder || 'Search...',
            ...options
        };

        this.currentPage = 1;
        this.sortColumn = null;
        this.sortDirection = 'asc';
        this.searchQuery = '';
        this.filteredData = [];

        this.init();
    }

    init() {
        this.container.innerHTML = `
            <div class="datatable-wrapper">
                ${this.options.searchable ? this.renderSearchBar() : ''}                <div class="datatable-header">
                    <div class="datatable-info-top"></div>
                    <div class="datatable-pagination-top"></div>
                </div>                <div class="datatable-container">
                    <table class="table datatable-table">
                        <thead>${this.renderTableHead()}</thead>
                        <tbody class="datatable-body"></tbody>
                    </table>
                </div>
                <div class="datatable-footer">
                    <div class="datatable-info"></div>
                    <div class="datatable-pagination"></div>
                </div>
            </div>
        `;

        this.attachEventListeners();
        this.refresh();
    }

    renderSearchBar() {
        return `
            <div class="datatable-search mb-3">
                <input 
                    type="text" 
                    class="form-control datatable-search-input" 
                    placeholder="${this.options.searchPlaceholder}"
                />
            </div>
        `;
    }

    renderTableHead() {
        return `
            <tr>
                ${this.options.columns.map(col => {
                    const sortable = this.options.sortable && col.sortable !== false;
                    const sortClass = this.sortColumn === col.field 
                        ? `sorted-${this.sortDirection}` 
                        : '';
                    
                    return `
                        <th 
                            data-field="${col.field}" 
                            class="${sortable ? 'sortable' : ''} ${sortClass}"
                            style="${col.width ? `width: ${col.width}` : ''}"
                        >
                            ${col.label}
                            ${sortable ? '<span class="sort-icon"></span>' : ''}
                        </th>
                    `;
                }).join('')}
            </tr>
        `;
    }

    renderTableBody() {
        const tbody = this.container.querySelector('.datatable-body');
        
        if (this.filteredData.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="${this.options.columns.length}" class="text-center text-muted py-4">
                        ${this.emptyMessage}
                    </td>
                </tr>
            `;
            return;
        }

        const startIndex = (this.currentPage - 1) * this.options.pageSize;
        const endIndex = startIndex + this.options.pageSize;
        const pageData = this.filteredData.slice(startIndex, endIndex);

        tbody.innerHTML = pageData.map((row, index) => {
            const rowClass = this.options.onRowClick ? 'clickable-row' : '';
            return `
                <tr class="${rowClass}" data-index="${startIndex + index}">
                    ${this.options.columns.map(col => {
                        const value = this.getCellValue(row, col);
                        return `<td>${value}</td>`;
                    }).join('')}
                </tr>
            `;
        }).join('');
    }

    getCellValue(row, column) {
        if (column.render) {
            return column.render(row, column.field);
        }
        
        const value = column.field.split('.').reduce((obj, key) => obj?.[key], row);
        
        if (value === null || value === undefined) {
            return '-';
        }
        
        return value;
    }

    renderPagination() {
        const totalPages = Math.ceil(this.filteredData.length / this.options.pageSize);
        const paginationEl = this.container.querySelector('.datatable-pagination');
        
        if (totalPages <= 1) {
            paginationEl.innerHTML = '';
            return;
        }

        const maxButtons = 5;
        let startPage = Math.max(1, this.currentPage - Math.floor(maxButtons / 2));
        let endPage = Math.min(totalPages, startPage + maxButtons - 1);
        
        if (endPage - startPage < maxButtons - 1) {
            startPage = Math.max(1, endPage - maxButtons + 1);
        }

        let html = '<ul class="pagination mb-0">';
        
        // Previous button
        html += `
            <li class="page-item ${this.currentPage === 1 ? 'disabled' : ''}">
                <a class="page-link" href="#" data-page="${this.currentPage - 1}">Previous</a>
            </li>
        `;
        
        // First page
        if (startPage > 1) {
            html += `<li class="page-item"><a class="page-link" href="#" data-page="1">1</a></li>`;
            if (startPage > 2) {
                html += `<li class="page-item disabled"><span class="page-link">...</span></li>`;
            }
        }
        
        // Page numbers
        for (let i = startPage; i <= endPage; i++) {
            html += `
                <li class="page-item ${i === this.currentPage ? 'active' : ''}">
                    <a class="page-link" href="#" data-page="${i}">${i}</a>
                </li>
            `;
        }
        
        // Last page
        if (endPage < totalPages) {
            if (endPage < totalPages - 1) {
                html += `<li class="page-item disabled"><span class="page-link">...</span></li>`;
            }
            html += `<li class="page-item"><a class="page-link" href="#" data-page="${totalPages}">${totalPages}</a></li>`;
        }
        
        // Next button
        html += `
            <li class="page-item ${this.currentPage === totalPages ? 'disabled' : ''}">
                <a class="page-link" href="#" data-page="${this.currentPage + 1}">Next</a>
            </li>
        `;
        
        html += '</ul>';
        paginationEl.innerHTML = html;
    }

    renderInfo() {
        const infoElBottom = this.container.querySelector('.datatable-info');
        const infoElTop = this.container.querySelector('.datatable-info-top');
        const startIndex = (this.currentPage - 1) * this.options.pageSize + 1;
        const endIndex = Math.min(this.currentPage * this.options.pageSize, this.filteredData.length);
        
        const infoText = this.filteredData.length > 0
            ? `Showing ${startIndex} to ${endIndex} of ${this.filteredData.length} entries`
            : 'No entries to show';
        
        if (infoElBottom) infoElBottom.textContent = infoText;
        if (infoElTop) infoElTop.textContent = infoText;
    }

    attachEventListeners() {
        // Search
        if (this.options.searchable) {
            const searchInput = this.container.querySelector('.datatable-search-input');
            let searchTimeout;
            searchInput.addEventListener('input', (e) => {
                clearTimeout(searchTimeout);
                searchTimeout = setTimeout(() => {
                    this.searchQuery = e.target.value.toLowerCase();
                    this.currentPage = 1;
                    this.refresh();
                }, 300);
            });
        }

        // Sort
        if (this.options.sortable) {
            this.container.querySelector('thead').addEventListener('click', (e) => {
                const th = e.target.closest('th.sortable');
                if (th) {
                    const field = th.dataset.field;
                    if (this.sortColumn === field) {
                        this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
                    } else {
                        this.sortColumn = field;
                        this.sortDirection = 'asc';
                    }
                    this.refresh();
                }
            });
        }

        // Pagination
        this.container.addEventListener('click', (e) => {
            if (e.target.closest('.page-link')) {
                e.preventDefault();
                const page = parseInt(e.target.closest('.page-link').dataset.page);
                if (page && page !== this.currentPage) {
                    this.currentPage = page;
                    this.refresh();
                }
            }
        });

        // Row click
        if (this.options.onRowClick) {
            this.container.querySelector('.datatable-body').addEventListener('click', (e) => {
                const row = e.target.closest('tr.clickable-row');
                if (row) {
                    const index = parseInt(row.dataset.index);
                    this.options.onRowClick(this.filteredData[index], index);
                }
            });
        }
    }

    filterData() {
        let data = [...this.options.data];

        // Apply search
        if (this.searchQuery) {
            data = data.filter(row => {
                return this.options.columns.some(col => {
                    const value = this.getCellValue(row, col);
                    return String(value).toLowerCase().includes(this.searchQuery);
                });
            });
        }

        // Apply sort
        if (this.sortColumn) {
            data.sort((a, b) => {
                const aVal = this.sortColumn.split('.').reduce((obj, key) => obj?.[key], a);
                const bVal = this.sortColumn.split('.').reduce((obj, key) => obj?.[key], b);
                
                let comparison = 0;
                if (aVal > bVal) comparison = 1;
                if (aVal < bVal) comparison = -1;
                
                return this.sortDirection === 'asc' ? comparison : -comparison;
            });
        }

        this.filteredData = data;
    }

    refresh() {
        this.filterData();
        this.renderTableBody();
        this.renderPagination();
        this.renderInfo();
        
        // Update sort indicators
        this.container.querySelectorAll('th.sortable').forEach(th => {
            th.classList.remove('sorted-asc', 'sorted-desc');
            if (th.dataset.field === this.sortColumn) {
                th.classList.add(`sorted-${this.sortDirection}`);
            }
        });
    }

    setData(data) {
        this.options.data = data;
        this.currentPage = 1;
        this.refresh();
    }

    getData() {
        return this.options.data;
    }

    destroy() {
        this.container.innerHTML = '';
    }
}
