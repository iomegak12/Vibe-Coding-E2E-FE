# Reports & Analytics API

## Overview

The Reports & Analytics API provides comprehensive business intelligence and analytics endpoints for inventory management. These read-only endpoints aggregate data across products, warehouses, and inventory to provide insights for decision-making.

**Base Path**: `/api/v1/reports`

---

## Endpoints Summary

| Endpoint | Description |
|----------|-------------|
| GET `/reports/stock-levels/by-product` | Stock levels aggregated by product |
| GET `/reports/stock-levels/by-warehouse` | Stock levels aggregated by warehouse |
| GET `/reports/low-stock` | Products below minimum stock threshold |
| GET `/reports/valuation/by-product` | Inventory valuation by product |
| GET `/reports/valuation/by-warehouse` | Inventory valuation by warehouse |
| GET `/reports/valuation/by-category` | Inventory valuation by category |
| GET `/reports/summary` | Overall system summary |
| GET `/reports/product-availability` | Product availability across warehouses |
| GET `/reports/warehouse-utilization` | Warehouse capacity and utilization metrics |

---

## Stock Levels by Product

Get current stock levels aggregated by product, showing distribution across all warehouses.

### Endpoint
```http
GET /api/v1/reports/stock-levels/by-product
```

### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `product_id` | integer | ❌ No | Filter by specific product ID |

### Example Requests

**All products**:
```http
GET /api/v1/reports/stock-levels/by-product
```

**Single product**:
```http
GET /api/v1/reports/stock-levels/by-product?product_id=1
```

### Success Response

**Status Code**: `200 OK`

```json
[
  {
    "product_id": 1,
    "product_sku": "ELEC-001",
    "product_name": "Smartphone X1",
    "category": "Electronics",
    "total_quantity": 175,
    "warehouse_count": 2,
    "warehouses": [
      {
        "warehouse_id": 1,
        "warehouse_name": "Mumbai Main Warehouse",
        "location": "Mumbai",
        "quantity": 100
      },
      {
        "warehouse_id": 2,
        "warehouse_name": "Delhi Distribution Center",
        "location": "Delhi",
        "quantity": 75
      }
    ]
  },
  {
    "product_id": 2,
    "product_sku": "ELEC-002",
    "product_name": "Laptop Pro 15",
    "category": "Electronics",
    "total_quantity": 50,
    "warehouse_count": 1,
    "warehouses": [
      {
        "warehouse_id": 1,
        "warehouse_name": "Mumbai Main Warehouse",
        "location": "Mumbai",
        "quantity": 50
      }
    ]
  }
]
```

### Use Cases

- **Inventory Dashboard**: Display total stock for each product
- **Stock Distribution View**: Show which warehouses have specific products
- **Product Selector**: When planning transfers, see where products are located

---

## Stock Levels by Warehouse

Get current stock levels aggregated by warehouse, showing all products in each location.

### Endpoint
```http
GET /api/v1/reports/stock-levels/by-warehouse
```

### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `warehouse_id` | integer | ❌ No | Filter by specific warehouse ID |

### Example Requests

**All warehouses**:
```http
GET /api/v1/reports/stock-levels/by-warehouse
```

**Single warehouse**:
```http
GET /api/v1/reports/stock-levels/by-warehouse?warehouse_id=1
```

### Success Response

**Status Code**: `200 OK`

```json
[
  {
    "warehouse_id": 1,
    "warehouse_name": "Mumbai Main Warehouse",
    "location": "Mumbai",
    "total_products": 3,
    "total_quantity": 225,
    "products": [
      {
        "product_id": 1,
        "sku": "ELEC-001",
        "name": "Smartphone X1",
        "quantity": 100
      },
      {
        "product_id": 2,
        "sku": "ELEC-002",
        "name": "Laptop Pro 15",
        "quantity": 50
      },
      {
        "product_id": 3,
        "sku": "ELEC-003",
        "name": "Tablet Air 10",
        "quantity": 75
      }
    ]
  },
  {
    "warehouse_id": 2,
    "warehouse_name": "Delhi Distribution Center",
    "location": "Delhi",
    "total_products": 1,
    "total_quantity": 75,
    "products": [
      {
        "product_id": 1,
        "sku": "ELEC-001",
        "name": "Smartphone X1",
        "quantity": 75
      }
    ]
  }
]
```

### Use Cases

- **Warehouse Dashboard**: Overview of each warehouse's inventory
- **Location Management**: See what's stocked at each location
- **Capacity Planning**: Compare quantities across warehouses

---

## Low Stock Alerts

Get products where current quantity is below the minimum stock level threshold.

### Endpoint
```http
GET /api/v1/reports/low-stock
```

### Query Parameters

**No query parameters**

### Example Request
```http
GET /api/v1/reports/low-stock
```

### Success Response

**Status Code**: `200 OK`

```json
[
  {
    "product_id": 3,
    "product_sku": "ELEC-003",
    "product_name": "Tablet Air 10",
    "warehouse_id": 2,
    "warehouse_name": "Delhi Distribution Center",
    "location": "Delhi",
    "current_quantity": 5,
    "minimum_stock_level": 10,
    "deficit": 5
  },
  {
    "product_id": 7,
    "product_sku": "ELEC-007",
    "product_name": "Wireless Earbuds Pro",
    "warehouse_id": 1,
    "warehouse_name": "Mumbai Main Warehouse",
    "location": "Mumbai",
    "current_quantity": 8,
    "minimum_stock_level": 20,
    "deficit": 12
  }
]
```

**Empty Result**:
```json
[]
```

### Response Fields

| Field | Description |
|-------|-------------|
| `current_quantity` | Actual stock on hand |
| `minimum_stock_level` | Threshold defined in product settings |
| `deficit` | How many units below minimum (`minimum - current`) |

### Business Rules

1. **Calculation**: Returns records where `current_quantity < minimum_stock_level`
2. **Active Only**: Only includes active products and warehouses
3. **Per Location**: Same product may appear multiple times if low in different warehouses

### Use Cases

- **Replenishment Alerts**: Identify what needs to be reordered
- **Dashboard Widget**: Red alert section for low stock items
- **Purchasing Planning**: Generate purchase orders based on deficits
- **Email Notifications**: Automated alerts for procurement team

---

## Inventory Valuation by Product

Calculate total inventory value (quantity × price) for each product across all warehouses.

### Endpoint
```http
GET /api/v1/reports/valuation/by-product
```

### Query Parameters

**No query parameters**

### Example Request
```http
GET /api/v1/reports/valuation/by-product
```

### Success Response

**Status Code**: `200 OK`

```json
[
  {
    "product_id": 1,
    "product_sku": "ELEC-001",
    "product_name": "Smartphone X1",
    "category": "Electronics",
    "unit_price": 25000.00,
    "total_quantity": 175,
    "total_value": 4375000.00
  },
  {
    "product_id": 2,
    "product_sku": "ELEC-002",
    "product_name": "Laptop Pro 15",
    "category": "Electronics",
    "unit_price": 65000.00,
    "total_quantity": 50,
    "total_value": 3250000.00
  }
]
```

### Calculation

```
total_value = total_quantity × unit_price
```

**Example**: 175 units × ₹25,000 = ₹43,75,000

### Use Cases

- **Financial Reporting**: Total asset value tied up in inventory
- **Insurance Valuation**: Determining coverage requirements
- **Product ROI Analysis**: Which products have highest inventory value
- **Working Capital Analysis**: Understanding cash tied in stock

---

## Inventory Valuation by Warehouse

Calculate total inventory value at each warehouse location.

### Endpoint
```http
GET /api/v1/reports/valuation/by-warehouse
```

### Query Parameters

**No query parameters**

### Example Request
```http
GET /api/v1/reports/valuation/by-warehouse
```

### Success Response

**Status Code**: `200 OK`

```json
[
  {
    "warehouse_id": 1,
    "warehouse_name": "Mumbai Main Warehouse",
    "location": "Mumbai",
    "total_products": 3,
    "total_quantity": 225,
    "total_value": 9125000.00
  },
  {
    "warehouse_id": 2,
    "warehouse_name": "Delhi Distribution Center",
    "location": "Delhi",
    "total_products": 1,
    "total_quantity": 75,
    "total_value": 1875000.00
  }
]
```

### Use Cases

- **Warehouse Comparison**: Which locations hold the most value
- **Security Planning**: High-value warehouses need better security
- **Insurance by Location**: Location-specific coverage amounts
- **Investment Distribution**: How capital is distributed geographically

---

## Inventory Valuation by Category

Calculate total inventory value grouped by product category.

### Endpoint
```http
GET /api/v1/reports/valuation/by-category
```

### Query Parameters

**No query parameters**

### Example Request
```http
GET /api/v1/reports/valuation/by-category
```

### Success Response

**Status Code**: `200 OK`

```json
[
  {
    "category": "Electronics",
    "product_count": 5,
    "total_quantity": 450,
    "total_value": 15750000.00
  },
  {
    "category": "Accessories",
    "product_count": 3,
    "total_quantity": 800,
    "total_value": 2400000.00
  }
]
```

### Use Cases

- **Category Performance**: Which categories hold most value
- **Portfolio Analysis**: Diversification of inventory investment
- **Trend Analysis**: Category-wise growth over time
- **Strategic Planning**: Focus areas for expansion or reduction

---

## Overall Summary

Get high-level system-wide statistics and metrics.

### Endpoint
```http
GET /api/v1/reports/summary
```

### Query Parameters

**No query parameters**

### Example Request
```http
GET /api/v1/reports/summary
```

### Success Response

**Status Code**: `200 OK`

```json
{
  "total_products": 25,
  "total_warehouses": 3,
  "total_inventory_records": 45,
  "total_stock_quantity": 1500,
  "total_inventory_value": 45000000.00,
  "active_products": 20,
  "inactive_products": 3,
  "archived_products": 2,
  "categories": [
    "Electronics",
    "Accessories",
    "Components"
  ]
}
```

### Response Fields Explained

| Field | Description |
|-------|-------------|
| `total_products` | All products in system (active + inactive + archived) |
| `total_warehouses` | Active warehouse locations |
| `total_inventory_records` | Active inventory records (product-warehouse pairs) |
| `total_stock_quantity` | Sum of all quantities across all inventory |
| `total_inventory_value` | Total value of all inventory (₹) |
| `active_products` | Products available for transactions |
| `inactive_products` | Temporarily disabled products |
| `archived_products` | Permanently discontinued products |
| `categories` | List of unique product categories |

### Use Cases

- **Executive Dashboard**: High-level KPIs at a glance
- **Home Page Stats**: System overview for users
- **Health Check**: Quick validation of data integrity
- **Reports Header**: Context for detailed reports

---

## Product Availability

Show which warehouses have stock for each product (availability matrix).

### Endpoint
```http
GET /api/v1/reports/product-availability
```

### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `product_id` | integer | ❌ No | Filter by specific product ID |

### Example Requests

**All products**:
```http
GET /api/v1/reports/product-availability
```

**Single product**:
```http
GET /api/v1/reports/product-availability?product_id=1
```

### Success Response

**Status Code**: `200 OK`

```json
[
  {
    "product_id": 1,
    "product_sku": "ELEC-001",
    "product_name": "Smartphone X1",
    "category": "Electronics",
    "total_quantity": 175,
    "available_in_warehouses": 2,
    "out_of_stock_in_warehouses": 1,
    "availability_details": [
      {
        "warehouse_name": "Mumbai Main Warehouse",
        "location": "Mumbai",
        "quantity": 100,
        "in_stock": true
      },
      {
        "warehouse_name": "Delhi Distribution Center",
        "location": "Delhi",
        "quantity": 75,
        "in_stock": true
      },
      {
        "warehouse_name": "Bangalore Depot",
        "location": "Bangalore",
        "quantity": 0,
        "in_stock": false
      }
    ]
  }
]
```

### Response Fields

| Field | Description |
|-------|-------------|
| `available_in_warehouses` | Count of warehouses with stock (quantity > 0) |
| `out_of_stock_in_warehouses` | Count of warehouses without stock |
| `in_stock` | Boolean indicating if warehouse has stock |

### Use Cases

- **Product Availability Check**: Which locations have a product
- **Transfer Planning**: Identify source warehouses for transfers
- **Customer Service**: "Available at these locations..."
- **Stock Distribution Map**: Visual representation of product spread

---

## Warehouse Utilization

Comprehensive warehouse analytics including capacity utilization, top products, and category distribution.

### Endpoint
```http
GET /api/v1/reports/warehouse-utilization
```

### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `warehouse_id` | integer | ❌ No | Filter by specific warehouse ID |

### Example Requests

**All warehouses**:
```http
GET /api/v1/reports/warehouse-utilization
```

**Single warehouse**:
```http
GET /api/v1/reports/warehouse-utilization?warehouse_id=1
```

### Success Response

**Status Code**: `200 OK`

```json
[
  {
    "warehouse_id": 1,
    "warehouse_name": "Mumbai Main Warehouse",
    "location": "Mumbai",
    "capacity": 10000,
    "unique_products": 15,
    "total_quantity": 2250,
    "total_value": 9125000.00,
    "utilization_percentage": 22.5,
    "top_products": [
      {
        "name": "Smartphone X1",
        "sku": "ELEC-001",
        "quantity": 500
      },
      {
        "name": "Laptop Pro 15",
        "sku": "ELEC-002",
        "quantity": 400
      },
      {
        "name": "Tablet Air 10",
        "sku": "ELEC-003",
        "quantity": 350
      },
      {
        "name": "Wireless Mouse",
        "sku": "ACC-001",
        "quantity": 300
      },
      {
        "name": "USB-C Cable",
        "sku": "ACC-002",
        "quantity": 250
      }
    ],
    "category_distribution": [
      {
        "category": "Electronics",
        "product_count": 8,
        "quantity": 1500
      },
      {
        "category": "Accessories",
        "product_count": 7,
        "quantity": 750
      }
    ]
  }
]
```

### Response Fields Explained

| Field | Description | Calculation |
|-------|-------------|-------------|
| `capacity` | Maximum storage capacity (from warehouse settings) | - |
| `unique_products` | Number of different products stocked | Count distinct products |
| `total_quantity` | Sum of all quantities | Sum of inventory.quantity |
| `total_value` | Total inventory value | Sum of (quantity × price) |
| `utilization_percentage` | Capacity usage | (total_quantity / capacity) × 100 |
| `top_products` | Top 5 products by quantity | Order by quantity DESC |
| `category_distribution` | Products and quantities per category | Group by category |

### Utilization Percentage Interpretation

- **0-50%**: Under-utilized (potential to consolidate)
- **50-75%**: Good utilization
- **75-90%**: Well-utilized
- **90-100%**: Near capacity (may need expansion)
- **>100%**: Over capacity (safety concern)

### Use Cases

- **Capacity Planning**: Determine if expansion needed
- **Warehouse Optimization**: Identify under-utilized warehouses
- **Product Distribution**: See which products dominate each warehouse
- **Category Analysis**: Category-wise distribution per location
- **Performance Metrics**: Track utilization trends over time

---

## Client-Side Implementation Tips

### Dashboard Layout Suggestions

**Executive Dashboard**:
```
┌─────────────────────────────────────────┐
│  Overall Summary (KPI Cards)            │
│  - Total Products  - Total Value        │
│  - Total Warehouses - Stock Quantity    │
└─────────────────────────────────────────┘
┌─────────────────────────────────────────┐
│  Low Stock Alerts (Table/List)          │
│  - Show top 10 critical items           │
└─────────────────────────────────────────┘
┌──────────────────┬──────────────────────┐
│ Valuation by     │ Warehouse            │
│ Category (Pie)   │ Utilization (Bar)    │
└──────────────────┴──────────────────────┘
```

**Product Analytics Page**:
- Stock Levels by Product (Table with expandable warehouse details)
- Valuation by Product (Sortable table)
- Product Availability Matrix (Heatmap/Grid)

**Warehouse Analytics Page**:
- Stock Levels by Warehouse (Cards or List)
- Warehouse Utilization (Detailed cards with charts)
- Valuation by Warehouse (Comparison bar chart)

### Visualization Recommendations

1. **Overall Summary**: KPI Cards with icons
2. **Low Stock Alerts**: Red-highlighted table with "Reorder" action buttons
3. **Valuation by Category**: Pie or Donut chart
4. **Warehouse Utilization**: Gauge charts for utilization percentage
5. **Product Availability**: Color-coded matrix (Green=in stock, Red=out of stock)
6. **Stock Distribution**: Stacked bar charts showing warehouse breakdown

### Data Refresh Strategy

```javascript
// Pseudo-code example
// Dashboard - refresh every 5 minutes
setInterval(() => fetchSummary(), 300000);

// Low Stock Alerts - refresh every 2 minutes
setInterval(() => fetchLowStockAlerts(), 120000);

// Detailed reports - on-demand (user action)
// No auto-refresh to reduce server load
```

### Performance Optimization

1. **Caching**: Cache report data for 1-5 minutes on client side
2. **Lazy Loading**: Load detailed reports only when tab/section is viewed
3. **Progressive Loading**: Show summary first, then load details
4. **Export Options**: Provide CSV/Excel export for large datasets

### Color Coding Standards

**Stock Levels**:
- Green: > minimum_stock_level
- Yellow: = minimum_stock_level
- Red: < minimum_stock_level

**Utilization**:
- Green: 50-90%
- Yellow: 90-100%
- Red: > 100% or < 20%

**Valuation**:
- Use gradient based on value (higher = darker/warmer color)

---

## Summary

### Key Points

- **9 analytics endpoints** providing comprehensive business insights
- **Read-only operations** (no data modification)
- **Aggregated data** across products, warehouses, and categories
- **Financial metrics** including valuations and totals
- **Operational metrics** including utilization and availability
- **Alert systems** for low stock situations

### Common Use Cases

1. **Executive Dashboard**: GET /reports/summary + /reports/valuation/by-category
2. **Low Stock Monitoring**: GET /reports/low-stock
3. **Warehouse Performance**: GET /reports/warehouse-utilization
4. **Product Analysis**: GET /reports/stock-levels/by-product + /reports/valuation/by-product
5. **Availability Check**: GET /reports/product-availability?product_id={id}
6. **Financial Reports**: All /reports/valuation/* endpoints
7. **Capacity Planning**: GET /reports/warehouse-utilization

### Integration with Frontend

These endpoints are designed to power:
- **Dashboards** with real-time KPIs
- **Charts and Visualizations** for trend analysis
- **Alert Systems** for low stock notifications
- **Reports** for management and stakeholders
- **Decision Support** for inventory planning

---

**Document Version**: 1.0.0  
**Last Updated**: December 23, 2025
