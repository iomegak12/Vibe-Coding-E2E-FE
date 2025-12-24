# Data Models & Schema Reference

## Overview

This document provides a comprehensive reference for all data models (schemas) used in the Inventory Management API. Each model includes field definitions, data types, validation rules, and JSON examples.

**Schema Categories**:
- Product Models
- Warehouse Models
- Inventory Models
- Transaction Models
- Report Models

---

## Table of Contents

1. [Product Models](#product-models)
2. [Warehouse Models](#warehouse-models)
3. [Inventory Models](#inventory-models)
4. [Transaction Models](#transaction-models)
5. [Report Models](#report-models)
6. [Enumerations](#enumerations)
7. [Common Fields](#common-fields)

---

## Product Models

### ProductCreate

Used when creating a new product.

**Fields**:

| Field | Type | Required | Constraints | Description |
|-------|------|----------|-------------|-------------|
| `name` | string | ✅ Yes | Max 255 chars | Product name |
| `sku` | string | ✅ Yes | Max 50 chars, unique | Stock Keeping Unit |
| `description` | string | ❌ No | - | Product description |
| `category` | string | ❌ No | Max 100 chars | Product category |
| `price` | decimal | ✅ Yes | > 0 | Selling price |
| `cost` | decimal | ✅ Yes | > 0 | Cost price |
| `minimum_stock_level` | integer | ❌ No | ≥ 0, default: 0 | Reorder threshold |

**Example**:
```json
{
  "name": "Smartphone X1",
  "sku": "ELEC-001",
  "description": "Latest flagship smartphone with 5G",
  "category": "Electronics",
  "price": 25000.00,
  "cost": 18000.00,
  "minimum_stock_level": 10
}
```

**Validation Rules**:
- `sku` must be unique across all products
- `price` and `cost` must be positive numbers
- `minimum_stock_level` defaults to 0 if not provided

---

### ProductUpdate

Used when updating an existing product. All fields are optional except those being updated.

**Fields**:

| Field | Type | Required | Constraints | Description |
|-------|------|----------|-------------|-------------|
| `name` | string | ❌ No | Max 255 chars | Product name |
| `description` | string | ❌ No | - | Product description |
| `category` | string | ❌ No | Max 100 chars | Product category |
| `price` | decimal | ❌ No | > 0 | Selling price |
| `cost` | decimal | ❌ No | > 0 | Cost price |
| `minimum_stock_level` | integer | ❌ No | ≥ 0 | Reorder threshold |

**Example**:
```json
{
  "price": 23999.00,
  "minimum_stock_level": 15
}
```

**Important Notes**:
- ❌ `sku` **cannot be updated** (immutable after creation)
- Only include fields you want to update
- `price` and `cost` must still be > 0 if provided

---

### ProductResponse

Returned when retrieving product information.

**Fields**:

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | Unique product identifier |
| `name` | string | Product name |
| `sku` | string | Stock Keeping Unit |
| `description` | string \| null | Product description |
| `category` | string \| null | Product category |
| `price` | decimal | Selling price |
| `cost` | decimal | Cost price |
| `minimum_stock_level` | integer | Reorder threshold |
| `status` | string | Enum: "active", "inactive" |
| `status_desc` | string | Human-readable status |
| `created_at` | datetime | Creation timestamp (ISO 8601) |
| `updated_at` | datetime | Last update timestamp (ISO 8601) |

**Example**:
```json
{
  "id": 1,
  "name": "Smartphone X1",
  "sku": "ELEC-001",
  "description": "Latest flagship smartphone with 5G",
  "category": "Electronics",
  "price": 25000.00,
  "cost": 18000.00,
  "minimum_stock_level": 10,
  "status": "active",
  "status_desc": "active",
  "created_at": "2025-01-15T10:30:00.000000",
  "updated_at": "2025-01-15T10:30:00.000000"
}
```

**Status Values**:
- `"active"`: Product is available for transactions
- `"inactive"`: Product is archived/disabled

---

## Warehouse Models

### WarehouseCreate

Used when creating a new warehouse.

**Fields**:

| Field | Type | Required | Constraints | Description |
|-------|------|----------|-------------|-------------|
| `name` | string | ✅ Yes | Max 255 chars | Warehouse name |
| `code` | string | ✅ Yes | Max 20 chars, unique | Warehouse code |
| `location` | string | ✅ Yes | Max 255 chars | Physical location |
| `capacity` | integer | ✅ Yes | > 0 | Storage capacity |
| `manager_name` | string | ❌ No | Max 100 chars | Manager's name |
| `contact_email` | string | ❌ No | Valid email format | Contact email |
| `contact_phone` | string | ❌ No | Max 20 chars | Contact phone |

**Example**:
```json
{
  "name": "Mumbai Main Warehouse",
  "code": "WH-MUM-01",
  "location": "Mumbai, Maharashtra",
  "capacity": 10000,
  "manager_name": "Rajesh Kumar",
  "contact_email": "rajesh.kumar@company.com",
  "contact_phone": "+91-9876543210"
}
```

**Validation Rules**:
- `code` must be unique across all warehouses
- `capacity` must be a positive integer
- `contact_email` must be valid email format if provided

---

### WarehouseUpdate

Used when updating an existing warehouse. All fields are optional.

**Fields**:

| Field | Type | Required | Constraints | Description |
|-------|------|----------|-------------|-------------|
| `name` | string | ❌ No | Max 255 chars | Warehouse name |
| `location` | string | ❌ No | Max 255 chars | Physical location |
| `capacity` | integer | ❌ No | > 0 | Storage capacity |
| `manager_name` | string | ❌ No | Max 100 chars | Manager's name |
| `contact_email` | string | ❌ No | Valid email format | Contact email |
| `contact_phone` | string | ❌ No | Max 20 chars | Contact phone |

**Example**:
```json
{
  "capacity": 12000,
  "manager_name": "Priya Sharma"
}
```

**Important Notes**:
- ❌ `code` **cannot be updated** (immutable after creation)
- Only include fields you want to update

---

### WarehouseResponse

Returned when retrieving warehouse information.

**Fields**:

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | Unique warehouse identifier |
| `name` | string | Warehouse name |
| `code` | string | Warehouse code |
| `location` | string | Physical location |
| `capacity` | integer | Storage capacity |
| `manager_name` | string \| null | Manager's name |
| `contact_email` | string \| null | Contact email |
| `contact_phone` | string \| null | Contact phone |
| `status` | string | Enum: "active", "inactive" |
| `status_desc` | string | Human-readable status |
| `created_at` | datetime | Creation timestamp (ISO 8601) |
| `updated_at` | datetime | Last update timestamp (ISO 8601) |

**Example**:
```json
{
  "id": 1,
  "name": "Mumbai Main Warehouse",
  "code": "WH-MUM-01",
  "location": "Mumbai, Maharashtra",
  "capacity": 10000,
  "manager_name": "Rajesh Kumar",
  "contact_email": "rajesh.kumar@company.com",
  "contact_phone": "+91-9876543210",
  "status": "active",
  "status_desc": "active",
  "created_at": "2025-01-10T09:00:00.000000",
  "updated_at": "2025-01-10T09:00:00.000000"
}
```

---

## Inventory Models

### InventoryCreate

Used when creating a new inventory record.

**Fields**:

| Field | Type | Required | Constraints | Description |
|-------|------|----------|-------------|-------------|
| `product_id` | integer | ✅ Yes | Must exist | Product ID |
| `warehouse_id` | integer | ✅ Yes | Must exist | Warehouse ID |
| `quantity` | integer | ✅ Yes | ≥ 0 | Current stock quantity |
| `minimum_stock_level` | integer | ❌ No | ≥ 0, default: 0 | Reorder threshold |

**Example**:
```json
{
  "product_id": 1,
  "warehouse_id": 1,
  "quantity": 100,
  "minimum_stock_level": 20
}
```

**Validation Rules**:
- `product_id` must reference an existing product
- `warehouse_id` must reference an existing warehouse
- Combination of `product_id` + `warehouse_id` must be unique
- `quantity` must be ≥ 0

---

### InventoryUpdate

Used when updating an existing inventory record.

**Fields**:

| Field | Type | Required | Constraints | Description |
|-------|------|----------|-------------|-------------|
| `quantity` | integer | ❌ No | ≥ 0 | Current stock quantity |
| `minimum_stock_level` | integer | ❌ No | ≥ 0 | Reorder threshold |

**Example**:
```json
{
  "quantity": 150,
  "minimum_stock_level": 25
}
```

**Important Notes**:
- ❌ `product_id` and `warehouse_id` **cannot be updated**
- `quantity` sets absolute value (not delta)
- For stock adjustments, use Transaction endpoints instead

---

### InventoryResponse

Returned when retrieving inventory information.

**Fields**:

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | Unique inventory record identifier |
| `product_id` | integer | Product ID |
| `warehouse_id` | integer | Warehouse ID |
| `quantity` | integer | Current stock quantity |
| `minimum_stock_level` | integer | Reorder threshold |
| `status` | string | Enum: "active", "inactive" |
| `status_desc` | string | Human-readable status |
| `created_at` | datetime | Creation timestamp (ISO 8601) |
| `updated_at` | datetime | Last update timestamp (ISO 8601) |

**Example**:
```json
{
  "id": 1,
  "product_id": 1,
  "warehouse_id": 1,
  "quantity": 100,
  "minimum_stock_level": 20,
  "status": "active",
  "status_desc": "active",
  "created_at": "2025-01-15T11:00:00.000000",
  "updated_at": "2025-01-20T14:30:00.000000"
}
```

---

### InventoryWithDetails

Extended inventory response including related product and warehouse details.

**Fields**: All `InventoryResponse` fields plus:

| Field | Type | Description |
|-------|------|-------------|
| `product` | ProductResponse | Complete product object |
| `warehouse` | WarehouseResponse | Complete warehouse object |

**Example**:
```json
{
  "id": 1,
  "product_id": 1,
  "warehouse_id": 1,
  "quantity": 100,
  "minimum_stock_level": 20,
  "status": "active",
  "status_desc": "active",
  "created_at": "2025-01-15T11:00:00.000000",
  "updated_at": "2025-01-20T14:30:00.000000",
  "product": {
    "id": 1,
    "name": "Smartphone X1",
    "sku": "ELEC-001",
    "description": "Latest flagship smartphone with 5G",
    "category": "Electronics",
    "price": 25000.00,
    "cost": 18000.00,
    "minimum_stock_level": 10,
    "status": "active",
    "status_desc": "active",
    "created_at": "2025-01-15T10:30:00.000000",
    "updated_at": "2025-01-15T10:30:00.000000"
  },
  "warehouse": {
    "id": 1,
    "name": "Mumbai Main Warehouse",
    "code": "WH-MUM-01",
    "location": "Mumbai, Maharashtra",
    "capacity": 10000,
    "manager_name": "Rajesh Kumar",
    "contact_email": "rajesh.kumar@company.com",
    "contact_phone": "+91-9876543210",
    "status": "active",
    "status_desc": "active",
    "created_at": "2025-01-10T09:00:00.000000",
    "updated_at": "2025-01-10T09:00:00.000000"
  }
}
```

---

## Transaction Models

### StockInRequest

Used for stock-in (receiving) transactions.

**Fields**:

| Field | Type | Required | Constraints | Description |
|-------|------|----------|-------------|-------------|
| `product_id` | integer | ✅ Yes | Must exist | Product ID |
| `warehouse_id` | integer | ✅ Yes | Must exist | Warehouse ID |
| `quantity` | integer | ✅ Yes | > 0 | Quantity received |
| `reference_number` | string | ✅ Yes | Max 100 chars | PO/Reference number |
| `notes` | string | ❌ No | - | Additional notes |

**Example**:
```json
{
  "product_id": 1,
  "warehouse_id": 1,
  "quantity": 100,
  "reference_number": "PO-2025-001",
  "notes": "Received from Supplier ABC"
}
```

**Business Logic**:
- Creates or updates inventory record automatically
- Transaction type set to `"IN"`
- Quantity stored as positive value

---

### StockOutRequest

Used for stock-out (shipping/sales) transactions.

**Fields**:

| Field | Type | Required | Constraints | Description |
|-------|------|----------|-------------|-------------|
| `product_id` | integer | ✅ Yes | Must exist | Product ID |
| `warehouse_id` | integer | ✅ Yes | Must exist | Warehouse ID |
| `quantity` | integer | ✅ Yes | > 0 | Quantity removed |
| `reference_number` | string | ✅ Yes | Max 100 chars | SO/Invoice number |
| `notes` | string | ❌ No | - | Additional notes |

**Example**:
```json
{
  "product_id": 1,
  "warehouse_id": 1,
  "quantity": 50,
  "reference_number": "SO-2025-045",
  "notes": "Shipped to Customer XYZ"
}
```

**Business Logic**:
- Validates sufficient stock is available
- Returns 422 error if insufficient stock
- Transaction type set to `"OUT"`
- Quantity stored as negative value (e.g., -50)
- Updates inventory by reducing quantity

---

### TransferRequest

Used for warehouse-to-warehouse transfers.

**Fields**:

| Field | Type | Required | Constraints | Description |
|-------|------|----------|-------------|-------------|
| `product_id` | integer | ✅ Yes | Must exist | Product ID |
| `from_warehouse_id` | integer | ✅ Yes | Must exist | Source warehouse ID |
| `to_warehouse_id` | integer | ✅ Yes | Must exist, ≠ from_warehouse_id | Destination warehouse ID |
| `quantity` | integer | ✅ Yes | > 0 | Quantity transferred |
| `reference_number` | string | ✅ Yes | Max 100 chars | Transfer reference |
| `notes` | string | ❌ No | - | Additional notes |

**Example**:
```json
{
  "product_id": 1,
  "from_warehouse_id": 1,
  "to_warehouse_id": 2,
  "quantity": 25,
  "reference_number": "TR-2025-010",
  "notes": "Rebalancing stock"
}
```

**Business Logic**:
- Creates **2 transactions**: OUT from source, IN to destination
- Validates sufficient stock at source warehouse
- Validates `from_warehouse_id` ≠ `to_warehouse_id`
- Both transactions share same reference number

---

### AdjustmentRequest

Used for inventory adjustments (corrections).

**Fields**:

| Field | Type | Required | Constraints | Description |
|-------|------|----------|-------------|-------------|
| `product_id` | integer | ✅ Yes | Must exist | Product ID |
| `warehouse_id` | integer | ✅ Yes | Must exist | Warehouse ID |
| `quantity` | integer | ✅ Yes | ≠ 0 | Adjustment amount (+/-) |
| `reason` | string | ✅ Yes | Max 500 chars | **Mandatory** reason |
| `notes` | string | ❌ No | - | Additional notes |

**Example (Positive Adjustment)**:
```json
{
  "product_id": 1,
  "warehouse_id": 1,
  "quantity": 10,
  "reason": "Found 10 units during physical count",
  "notes": "Annual stocktake 2025"
}
```

**Example (Negative Adjustment)**:
```json
{
  "product_id": 1,
  "warehouse_id": 1,
  "quantity": -5,
  "reason": "Damaged units removed from inventory",
  "notes": "Water damage during monsoon"
}
```

**Business Logic**:
- Transaction type set to `"ADJUSTMENT"`
- `quantity` can be positive or negative
- `reason` field is **mandatory** (for audit trail)
- Updates inventory quantity accordingly

---

### TransactionResponse

Returned for all transaction types.

**Fields**:

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | Unique transaction identifier |
| `product_id` | integer | Product ID |
| `warehouse_id` | integer | Warehouse ID |
| `transaction_type` | string | Enum: "IN", "OUT", "TRANSFER", "ADJUSTMENT" |
| `quantity` | integer | Transaction quantity (positive or negative) |
| `reference_number` | string | Reference/PO/SO number |
| `notes` | string \| null | Additional notes |
| `reason` | string \| null | Adjustment reason (for ADJUSTMENT type) |
| `created_at` | datetime | Transaction timestamp (ISO 8601) |

**Example (Stock-In)**:
```json
{
  "id": 1,
  "product_id": 1,
  "warehouse_id": 1,
  "transaction_type": "IN",
  "quantity": 100,
  "reference_number": "PO-2025-001",
  "notes": "Received from Supplier ABC",
  "reason": null,
  "created_at": "2025-01-20T10:00:00.000000"
}
```

**Example (Stock-Out)**:
```json
{
  "id": 2,
  "product_id": 1,
  "warehouse_id": 1,
  "transaction_type": "OUT",
  "quantity": -50,
  "reference_number": "SO-2025-045",
  "notes": "Shipped to Customer XYZ",
  "reason": null,
  "created_at": "2025-01-21T14:30:00.000000"
}
```

**Example (Adjustment)**:
```json
{
  "id": 5,
  "product_id": 1,
  "warehouse_id": 1,
  "transaction_type": "ADJUSTMENT",
  "quantity": -5,
  "reference_number": "ADJ-2025-003",
  "notes": "Annual stocktake 2025",
  "reason": "Damaged units removed from inventory",
  "created_at": "2025-01-25T09:15:00.000000"
}
```

**Quantity Sign Convention**:
- `IN`: Always positive (e.g., `100`)
- `OUT`: Always negative (e.g., `-50`)
- `TRANSFER`: Negative for OUT transaction, positive for IN transaction
- `ADJUSTMENT`: Can be positive or negative

---

### TransactionWithDetails

Extended transaction response including related product and warehouse details.

**Fields**: All `TransactionResponse` fields plus:

| Field | Type | Description |
|-------|------|-------------|
| `product` | ProductResponse | Complete product object |
| `warehouse` | WarehouseResponse | Complete warehouse object |

**Example**:
```json
{
  "id": 1,
  "product_id": 1,
  "warehouse_id": 1,
  "transaction_type": "IN",
  "quantity": 100,
  "reference_number": "PO-2025-001",
  "notes": "Received from Supplier ABC",
  "reason": null,
  "created_at": "2025-01-20T10:00:00.000000",
  "product": {
    "id": 1,
    "name": "Smartphone X1",
    "sku": "ELEC-001",
    "price": 25000.00,
    "cost": 18000.00,
    "category": "Electronics",
    "status": "active"
  },
  "warehouse": {
    "id": 1,
    "name": "Mumbai Main Warehouse",
    "code": "WH-MUM-01",
    "location": "Mumbai, Maharashtra",
    "status": "active"
  }
}
```

---

## Report Models

Report models have flexible structures based on aggregations and calculations.

### StockByProductReport

**Fields**:

| Field | Type | Description |
|-------|------|-------------|
| `product_id` | integer | Product ID |
| `product_sku` | string | Product SKU |
| `product_name` | string | Product name |
| `category` | string \| null | Product category |
| `total_quantity` | integer | Total across all warehouses |
| `warehouse_count` | integer | Number of warehouses with stock |
| `warehouses` | array | List of warehouse details |

**Warehouse Object**:

| Field | Type | Description |
|-------|------|-------------|
| `warehouse_id` | integer | Warehouse ID |
| `warehouse_name` | string | Warehouse name |
| `location` | string | Warehouse location |
| `quantity` | integer | Quantity in this warehouse |

**Example**:
```json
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
}
```

---

### StockByWarehouseReport

**Fields**:

| Field | Type | Description |
|-------|------|-------------|
| `warehouse_id` | integer | Warehouse ID |
| `warehouse_name` | string | Warehouse name |
| `location` | string | Warehouse location |
| `total_products` | integer | Number of different products |
| `total_quantity` | integer | Total quantity across all products |
| `products` | array | List of product details |

**Product Object**:

| Field | Type | Description |
|-------|------|-------------|
| `product_id` | integer | Product ID |
| `sku` | string | Product SKU |
| `name` | string | Product name |
| `quantity` | integer | Quantity in this warehouse |

**Example**:
```json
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
}
```

---

### LowStockAlertReport

**Fields**:

| Field | Type | Description |
|-------|------|-------------|
| `product_id` | integer | Product ID |
| `product_sku` | string | Product SKU |
| `product_name` | string | Product name |
| `warehouse_id` | integer | Warehouse ID |
| `warehouse_name` | string | Warehouse name |
| `location` | string | Warehouse location |
| `current_quantity` | integer | Current stock quantity |
| `minimum_stock_level` | integer | Minimum threshold |
| `deficit` | integer | How many units below minimum |

**Example**:
```json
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
}
```

**Calculation**:
```
deficit = minimum_stock_level - current_quantity
```

---

### ValuationReport

**Fields**:

| Field | Type | Description |
|-------|------|-------------|
| `product_id` | integer | Product ID (by-product only) |
| `warehouse_id` | integer | Warehouse ID (by-warehouse only) |
| `category` | string | Category name (by-category only) |
| `product_sku` | string | Product SKU |
| `product_name` | string | Product name |
| `warehouse_name` | string | Warehouse name |
| `location` | string | Warehouse location |
| `product_count` | integer | Number of products (by-category/warehouse) |
| `unit_price` | decimal | Product price |
| `total_quantity` | integer | Total quantity |
| `total_value` | decimal | Calculated value (quantity × price) |

**Example (By Product)**:
```json
{
  "product_id": 1,
  "product_sku": "ELEC-001",
  "product_name": "Smartphone X1",
  "category": "Electronics",
  "unit_price": 25000.00,
  "total_quantity": 175,
  "total_value": 4375000.00
}
```

**Example (By Warehouse)**:
```json
{
  "warehouse_id": 1,
  "warehouse_name": "Mumbai Main Warehouse",
  "location": "Mumbai",
  "total_products": 3,
  "total_quantity": 225,
  "total_value": 9125000.00
}
```

**Example (By Category)**:
```json
{
  "category": "Electronics",
  "product_count": 5,
  "total_quantity": 450,
  "total_value": 15750000.00
}
```

---

### OverallSummaryReport

**Fields**:

| Field | Type | Description |
|-------|------|-------------|
| `total_products` | integer | Total products (all statuses) |
| `total_warehouses` | integer | Total active warehouses |
| `total_inventory_records` | integer | Active inventory records |
| `total_stock_quantity` | integer | Sum of all quantities |
| `total_inventory_value` | decimal | Total value (₹) |
| `active_products` | integer | Active products count |
| `inactive_products` | integer | Inactive products count |
| `archived_products` | integer | Archived products count |
| `categories` | array[string] | List of unique categories |

**Example**:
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

---

### ProductAvailabilityReport

**Fields**:

| Field | Type | Description |
|-------|------|-------------|
| `product_id` | integer | Product ID |
| `product_sku` | string | Product SKU |
| `product_name` | string | Product name |
| `category` | string \| null | Product category |
| `total_quantity` | integer | Total across all warehouses |
| `available_in_warehouses` | integer | Count with stock (qty > 0) |
| `out_of_stock_in_warehouses` | integer | Count without stock (qty = 0) |
| `availability_details` | array | Per-warehouse availability |

**Availability Detail Object**:

| Field | Type | Description |
|-------|------|-------------|
| `warehouse_name` | string | Warehouse name |
| `location` | string | Warehouse location |
| `quantity` | integer | Quantity in warehouse |
| `in_stock` | boolean | True if quantity > 0 |

**Example**:
```json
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
```

---

### WarehouseUtilizationReport

**Fields**:

| Field | Type | Description |
|-------|------|-------------|
| `warehouse_id` | integer | Warehouse ID |
| `warehouse_name` | string | Warehouse name |
| `location` | string | Warehouse location |
| `capacity` | integer | Maximum capacity |
| `unique_products` | integer | Number of different products |
| `total_quantity` | integer | Total units stored |
| `total_value` | decimal | Total inventory value (₹) |
| `utilization_percentage` | decimal | Capacity usage % |
| `top_products` | array | Top 5 products by quantity |
| `category_distribution` | array | Products/quantities per category |

**Top Product Object**:

| Field | Type | Description |
|-------|------|-------------|
| `name` | string | Product name |
| `sku` | string | Product SKU |
| `quantity` | integer | Quantity in warehouse |

**Category Distribution Object**:

| Field | Type | Description |
|-------|------|-------------|
| `category` | string | Category name |
| `product_count` | integer | Number of products |
| `quantity` | integer | Total quantity |

**Example**:
```json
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
```

**Calculation**:
```
utilization_percentage = (total_quantity / capacity) × 100
```

---

## Enumerations

### TransactionType

Transaction types for inventory movements.

**Values**:

| Value | Description | Quantity Sign |
|-------|-------------|---------------|
| `IN` | Stock received/added | Positive |
| `OUT` | Stock removed/shipped | Negative |
| `TRANSFER` | Warehouse-to-warehouse transfer | Negative (OUT), Positive (IN) |
| `ADJUSTMENT` | Inventory correction | Positive or Negative |

**Usage**:
```json
{
  "transaction_type": "IN"
}
```

---

### Status

Entity status (products, warehouses, inventory).

**Values**:

| Value | Description |
|-------|-------------|
| `active` | Entity is active and available |
| `inactive` | Entity is archived/disabled |

**Usage**:
```json
{
  "status": "active"
}
```

**Related Field**:
- `status_desc`: Human-readable status description (mirrors status value)

---

## Common Fields

These fields appear across multiple models.

### Timestamp Fields

All entities include automatic timestamp fields:

| Field | Type | Description |
|-------|------|-------------|
| `created_at` | datetime | ISO 8601 format (YYYY-MM-DDTHH:MM:SS.ffffff) |
| `updated_at` | datetime | ISO 8601 format (YYYY-MM-DDTHH:MM:SS.ffffff) |

**Example**:
```json
{
  "created_at": "2025-01-15T10:30:00.000000",
  "updated_at": "2025-01-20T14:45:30.123456"
}
```

**Important Notes**:
- ✅ Automatically managed by the system
- ❌ Cannot be set or updated by clients
- ⏰ Always in UTC timezone
- 📅 Microsecond precision (6 decimal places)

---

### ID Fields

Primary key identifiers:

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | Auto-incrementing unique identifier |

**Properties**:
- Automatically assigned on creation
- Cannot be updated
- Guaranteed unique within entity type
- Used in URLs: `/products/{id}`, `/warehouses/{id}`, etc.

---

### Status Fields

Status tracking:

| Field | Type | Description |
|-------|------|-------------|
| `status` | string | Enum: "active", "inactive" |
| `status_desc` | string | Human-readable status |

**Default Value**: `"active"` for all new entities

**Status Changes**:
- Products: Use `/products/archive/{id}` or `/products/activate/{id}`
- Warehouses: Use `/warehouses/archive/{id}` or `/warehouses/activate/{id}`
- Inventory: Use `/inventory/archive/{id}` or `/inventory/activate/{id}`

---

## Data Type Reference

### Supported Data Types

| Type | Description | Example |
|------|-------------|---------|
| `string` | Text data | `"Smartphone X1"` |
| `integer` | Whole numbers | `100` |
| `decimal` | Decimal numbers | `25000.00` |
| `boolean` | True/false | `true`, `false` |
| `datetime` | ISO 8601 timestamp | `"2025-01-15T10:30:00.000000"` |
| `array` | List of items | `["Electronics", "Accessories"]` |
| `object` | Nested JSON object | `{"name": "Product", "id": 1}` |
| `null` | Null value | `null` |

---

### Decimal Precision

All monetary values use decimal with **2 decimal places**:

| Field | Precision | Example |
|-------|-----------|---------|
| `price` | 2 decimals | `25000.00` |
| `cost` | 2 decimals | `18000.00` |
| `total_value` | 2 decimals | `4375000.00` |

**Client Formatting**:
```javascript
// Format as Indian Rupees
const price = 25000.00;
const formatted = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR'
}).format(price);
// Result: "₹25,000.00"
```

---

## Validation Summary

### Common Validations

| Rule | Description | Example |
|------|-------------|---------|
| Required | Field must be provided | `name`, `sku`, `price` |
| Max Length | String maximum length | `sku`: 50 chars |
| Min Value | Minimum numeric value | `price` > 0 |
| Unique | Value must be unique | `sku`, `code` |
| Foreign Key | Must reference existing record | `product_id`, `warehouse_id` |
| Email Format | Valid email address | `contact_email` |

### Product Validations

| Field | Rule |
|-------|------|
| `sku` | Required, max 50 chars, unique, immutable |
| `name` | Required, max 255 chars |
| `price` | Required, > 0 |
| `cost` | Required, > 0 |
| `minimum_stock_level` | Optional, ≥ 0, default 0 |
| `category` | Optional, max 100 chars |
| `description` | Optional |

### Warehouse Validations

| Field | Rule |
|-------|------|
| `code` | Required, max 20 chars, unique, immutable |
| `name` | Required, max 255 chars |
| `location` | Required, max 255 chars |
| `capacity` | Required, > 0 |
| `manager_name` | Optional, max 100 chars |
| `contact_email` | Optional, valid email |
| `contact_phone` | Optional, max 20 chars |

### Inventory Validations

| Field | Rule |
|-------|------|
| `product_id` | Required, must exist |
| `warehouse_id` | Required, must exist |
| `quantity` | Required, ≥ 0 |
| `minimum_stock_level` | Optional, ≥ 0, default 0 |
| Product-Warehouse combo | Must be unique |

### Transaction Validations

| Field | Rule |
|-------|------|
| `product_id` | Required, must exist |
| `warehouse_id` | Required, must exist |
| `quantity` | Required, > 0 (request), can be negative (response) |
| `reference_number` | Required, max 100 chars |
| `reason` | Required for ADJUSTMENT, max 500 chars |
| `from_warehouse_id` | Required for TRANSFER, must exist, ≠ to_warehouse_id |
| `to_warehouse_id` | Required for TRANSFER, must exist |

---

## Relationship Diagram

```
┌─────────────┐
│   Product   │
│  - id       │
│  - sku      │───┐
│  - name     │   │
│  - price    │   │
│  - cost     │   │
└─────────────┘   │
                  │ Many-to-Many
                  │ (via Inventory)
                  │
                  ▼
            ┌─────────────┐
            │  Inventory  │
            │  - id       │
            │  - product_id  ├──► Foreign Key
            │  - warehouse_id├──┐
            │  - quantity │   │
            └─────────────┘   │
                  │           │
                  │           │
                  ▼           ▼
            ┌─────────────┐ ┌─────────────┐
            │ Transaction │ │  Warehouse  │
            │  - id       │ │  - id       │
            │  - product_id  ├► │  - code     │
            │  - warehouse_id├► │  - name     │
            │  - type     │ │  - location │
            │  - quantity │ │  - capacity │
            └─────────────┘ └─────────────┘
```

**Relationships**:
- Product ↔ Inventory: One-to-Many
- Warehouse ↔ Inventory: One-to-Many
- Product ↔ Transaction: One-to-Many
- Warehouse ↔ Transaction: One-to-Many

---

## Sample API Workflows

### Create Product and Add Stock

**Step 1**: Create Product
```http
POST /api/v1/products
Content-Type: application/json

{
  "name": "Smartphone X1",
  "sku": "ELEC-001",
  "description": "Latest flagship smartphone",
  "category": "Electronics",
  "price": 25000.00,
  "cost": 18000.00,
  "minimum_stock_level": 10
}
```

**Response**: ProductResponse with `id: 1`

**Step 2**: Add Stock via Transaction
```http
POST /api/v1/transactions/stock-in
Content-Type: application/json

{
  "product_id": 1,
  "warehouse_id": 1,
  "quantity": 100,
  "reference_number": "PO-2025-001",
  "notes": "Initial stock"
}
```

**Result**: Inventory automatically created with quantity 100

---

### Transfer Stock Between Warehouses

```http
POST /api/v1/transactions/transfer
Content-Type: application/json

{
  "product_id": 1,
  "from_warehouse_id": 1,
  "to_warehouse_id": 2,
  "quantity": 25,
  "reference_number": "TR-2025-010",
  "notes": "Rebalancing stock"
}
```

**Result**: 
- 2 transactions created (OUT from WH-1, IN to WH-2)
- Inventory at WH-1: -25 units
- Inventory at WH-2: +25 units (created if doesn't exist)

---

## Summary

### Key Takeaways

1. **Immutable Fields**: `sku`, `code` cannot be changed after creation
2. **Automatic Inventory**: Stock-in creates/updates inventory automatically
3. **Transaction Types**: IN (positive), OUT (negative), TRANSFER (2 transactions), ADJUSTMENT (±)
4. **Validation**: Client-side validation recommended before API calls
5. **Foreign Keys**: Always validate product_id and warehouse_id exist
6. **Timestamps**: All in ISO 8601 format with microsecond precision
7. **Soft Deletes**: Status-based (active/inactive) instead of hard deletes
8. **Unique Constraints**: SKU, Code, Product-Warehouse combination

### Quick Reference

**Create Operations**: Use `*Create` schemas (all required fields)  
**Update Operations**: Use `*Update` schemas (partial updates)  
**Read Operations**: Returns `*Response` schemas (includes ID, timestamps, status)  
**Extended Reads**: Returns `*WithDetails` schemas (includes related objects)  
**Reports**: Return custom schemas with aggregated/calculated data

---

**Document Version**: 1.0.0  
**Last Updated**: December 23, 2025
