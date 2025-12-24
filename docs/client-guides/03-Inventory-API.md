# Inventory API

## Overview

The Inventory API tracks product stock levels across different warehouse locations. It manages the relationship between products and warehouses, including quantity tracking, low stock alerts, and inventory adjustments.

**Base Path**: `/api/v1/inventory`

---

## Endpoints Summary

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/inventory/` | Create a new inventory record |
| GET | `/inventory/` | List all inventory records with filtering |
| GET | `/inventory/{inventory_id}` | Get inventory by ID |
| GET | `/inventory/low-stock` | Get items below minimum stock level |
| GET | `/inventory/product/{product_id}/warehouse/{warehouse_id}` | Get specific product-warehouse inventory |
| PUT | `/inventory/{inventory_id}` | Update inventory quantity |
| PATCH | `/inventory/{inventory_id}/adjust` | Adjust quantity by delta value |
| PATCH | `/inventory/{inventory_id}/archive` | Archive inventory record |
| PATCH | `/inventory/{inventory_id}/activate` | Activate archived inventory |

---

## Create Inventory Record

Create a new inventory record for a product in a specific warehouse.

### Endpoint
```http
POST /api/v1/inventory/
```

### Request Body

```json
{
  "product_id": 1,
  "warehouse_id": 1,
  "quantity": 100
}
```

### Field Validations

| Field | Type | Required | Validation Rules |
|-------|------|----------|------------------|
| `product_id` | integer | ✅ Yes | Must be > 0, Product must exist |
| `warehouse_id` | integer | ✅ Yes | Must be > 0, Warehouse must exist |
| `quantity` | integer | ❌ No | Default: 0, Must be >= 0 |

### Business Rules

1. **Foreign Key Validation**: Both `product_id` and `warehouse_id` must reference existing resources
2. **Uniqueness**: One inventory record per product-warehouse combination (duplicate combination rejected)
3. **Initial Quantity**: Defaults to 0 if not provided
4. **Auto-Generated Fields**: `id`, `is_active`, `status_desc`, `created_at`, `updated_at` are auto-generated

### Success Response

**Status Code**: `201 Created`

```json
{
  "id": 1,
  "product_id": 1,
  "warehouse_id": 1,
  "quantity": 100,
  "is_active": true,
  "status_desc": "active",
  "created_at": "2025-12-23T10:30:45.123456",
  "updated_at": "2025-12-23T10:30:45.123456"
}
```

### Error Responses

**Invalid Product** - `404 Not Found`
```json
{
  "detail": "Product with id=999 not found"
}
```

**Invalid Warehouse** - `404 Not Found`
```json
{
  "detail": "Warehouse with id=999 not found"
}
```

**Duplicate Record** - `409 Conflict`
```json
{
  "detail": "Inventory with product_id and warehouse_id combination='(1, 1)' already exists"
}
```

**Validation Error** - `422 Unprocessable Entity`
```json
{
  "detail": [
    {
      "type": "greater_than",
      "loc": ["body", "product_id"],
      "msg": "Input should be greater than 0",
      "input": 0
    }
  ]
}
```

---

## List Inventory Records

Retrieve inventory records with optional filtering by product or warehouse.

### Endpoint
```http
GET /api/v1/inventory/
```

### Query Parameters

| Parameter | Type | Default | Required | Description |
|-----------|------|---------|----------|-------------|
| `skip` | integer | 0 | ❌ No | Number of records to skip (pagination) |
| `limit` | integer | 100 | ❌ No | Max records to return (1-1000) |
| `product_id` | integer | - | ❌ No | Filter by product ID |
| `warehouse_id` | integer | - | ❌ No | Filter by warehouse ID |
| `include_inactive` | boolean | false | ❌ No | Include archived inventory |

### Example Requests

**All inventory records**:
```http
GET /api/v1/inventory?skip=0&limit=50
```

**Filter by product**:
```http
GET /api/v1/inventory?product_id=1
```

**Filter by warehouse**:
```http
GET /api/v1/inventory?warehouse_id=1
```

**Include archived**:
```http
GET /api/v1/inventory?include_inactive=true
```

### Success Response

**Status Code**: `200 OK`

```json
[
  {
    "id": 1,
    "product_id": 1,
    "warehouse_id": 1,
    "quantity": 100,
    "is_active": true,
    "status_desc": "active",
    "created_at": "2025-12-23T10:30:45.123456",
    "updated_at": "2025-12-23T10:30:45.123456"
  },
  {
    "id": 2,
    "product_id": 1,
    "warehouse_id": 2,
    "quantity": 75,
    "is_active": true,
    "status_desc": "active",
    "created_at": "2025-12-23T10:35:22.987654",
    "updated_at": "2025-12-23T10:35:22.987654"
  },
  {
    "id": 3,
    "product_id": 2,
    "warehouse_id": 1,
    "quantity": 50,
    "is_active": true,
    "status_desc": "active",
    "created_at": "2025-12-23T10:40:15.654321",
    "updated_at": "2025-12-23T10:40:15.654321"
  }
]
```

**Empty Result**:
```json
[]
```

### Business Rules

1. **Default Behavior**: Only active inventory returned unless `include_inactive=true`
2. **Filter Priority**: If both `product_id` and `warehouse_id` provided, `product_id` takes precedence
3. **Pagination**: Returns empty array `[]` when no more records available

---

## Get Inventory by ID

Retrieve a specific inventory record by its unique ID.

### Endpoint
```http
GET /api/v1/inventory/{inventory_id}
```

### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `inventory_id` | integer | ✅ Yes | Unique inventory record identifier |

### Example Request
```http
GET /api/v1/inventory/1
```

### Success Response

**Status Code**: `200 OK`

```json
{
  "id": 1,
  "product_id": 1,
  "warehouse_id": 1,
  "quantity": 100,
  "is_active": true,
  "status_desc": "active",
  "created_at": "2025-12-23T10:30:45.123456",
  "updated_at": "2025-12-23T10:30:45.123456"
}
```

### Error Responses

**Not Found** - `404 Not Found`
```json
{
  "detail": "Inventory with id=999 not found"
}
```

---

## Get Low Stock Items

Retrieve all inventory items where quantity is at or below the product's minimum stock level.

### Endpoint
```http
GET /api/v1/inventory/low-stock
```

### Query Parameters

| Parameter | Type | Default | Required | Description |
|-----------|------|---------|----------|-------------|
| `skip` | integer | 0 | ❌ No | Number of records to skip |
| `limit` | integer | 100 | ❌ No | Max records to return (1-1000) |

### Example Request
```http
GET /api/v1/inventory/low-stock?limit=20
```

### Success Response

**Status Code**: `200 OK`

```json
[
  {
    "id": 5,
    "product_id": 3,
    "warehouse_id": 2,
    "quantity": 8,
    "is_active": true,
    "status_desc": "active",
    "created_at": "2025-12-23T11:00:00.000000",
    "updated_at": "2025-12-23T14:30:00.000000"
  },
  {
    "id": 12,
    "product_id": 7,
    "warehouse_id": 1,
    "quantity": 3,
    "is_active": true,
    "status_desc": "active",
    "created_at": "2025-12-23T11:15:00.000000",
    "updated_at": "2025-12-23T15:00:00.000000"
  }
]
```

### Business Rules

1. **Calculation**: Returns records where `inventory.quantity <= product.minimum_stock_level`
2. **Active Only**: Only active products and inventory records are included
3. **Join Required**: Automatically joins with Product table for minimum stock level comparison
4. **Empty Result**: Returns `[]` if all stock levels are adequate

---

## Get Inventory by Product and Warehouse

Retrieve inventory for a specific product in a specific warehouse.

### Endpoint
```http
GET /api/v1/inventory/product/{product_id}/warehouse/{warehouse_id}
```

### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `product_id` | integer | ✅ Yes | Product identifier |
| `warehouse_id` | integer | ✅ Yes | Warehouse identifier |

### Example Request
```http
GET /api/v1/inventory/product/1/warehouse/1
```

### Success Response

**Status Code**: `200 OK`

```json
{
  "id": 1,
  "product_id": 1,
  "warehouse_id": 1,
  "quantity": 100,
  "is_active": true,
  "status_desc": "active",
  "created_at": "2025-12-23T10:30:45.123456",
  "updated_at": "2025-12-23T10:30:45.123456"
}
```

### Error Responses

**Not Found** - `404 Not Found`
```json
{
  "detail": "Inventory with product_id=1, warehouse_id=999 not found"
}
```

### Business Rules

1. **Unique Combination**: Each product-warehouse pair has at most one inventory record
2. **Active Only**: Only returns active inventory records
3. **Use Case**: Useful for checking stock availability before transactions

---

## Update Inventory Quantity

Update the quantity of an existing inventory record (complete replacement).

### Endpoint
```http
PUT /api/v1/inventory/{inventory_id}
```

### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `inventory_id` | integer | ✅ Yes | Unique inventory record identifier |

### Request Body

```json
{
  "quantity": 150
}
```

### Field Validations

| Field | Type | Required | Validation Rules |
|-------|------|----------|------------------|
| `quantity` | integer | ✅ Yes | Must be >= 0 |

### Success Response

**Status Code**: `200 OK`

```json
{
  "id": 1,
  "product_id": 1,
  "warehouse_id": 1,
  "quantity": 150,
  "is_active": true,
  "status_desc": "active",
  "created_at": "2025-12-23T10:30:45.123456",
  "updated_at": "2025-12-23T16:20:30.987654"
}
```

### Error Responses

**Not Found** - `404 Not Found`
```json
{
  "detail": "Inventory with id=999 not found"
}
```

**Negative Quantity** - `422 Unprocessable Entity`
```json
{
  "detail": "Quantity cannot be negative"
}
```

### Business Rules

1. **Absolute Update**: Replaces the entire quantity value (not an adjustment)
2. **Non-Negative**: Quantity cannot be negative
3. **Timestamp**: `updated_at` is automatically updated

---

## Adjust Inventory Quantity

Adjust inventory quantity by a delta value (increase or decrease).

### Endpoint
```http
PATCH /api/v1/inventory/{inventory_id}/adjust
```

### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `inventory_id` | integer | ✅ Yes | Unique inventory record identifier |

### Request Body

```json
{
  "adjustment": 25
}
```

**Adjustment Values**:
- Positive number: Increase quantity (e.g., `25` adds 25 units)
- Negative number: Decrease quantity (e.g., `-10` removes 10 units)

### Field Validations

| Field | Type | Required | Validation Rules |
|-------|------|----------|------------------|
| `adjustment` | integer | ✅ Yes | Can be positive or negative |

### Success Response

**Status Code**: `200 OK`

**Increase Example** (current: 100, adjustment: +25):
```json
{
  "id": 1,
  "product_id": 1,
  "warehouse_id": 1,
  "quantity": 125,
  "is_active": true,
  "status_desc": "active",
  "created_at": "2025-12-23T10:30:45.123456",
  "updated_at": "2025-12-23T16:30:15.123456"
}
```

**Decrease Example** (current: 125, adjustment: -25):
```json
{
  "id": 1,
  "product_id": 1,
  "warehouse_id": 1,
  "quantity": 100,
  "is_active": true,
  "status_desc": "active",
  "created_at": "2025-12-23T10:30:45.123456",
  "updated_at": "2025-12-23T16:35:20.654321"
}
```

### Error Responses

**Not Found** - `404 Not Found`
```json
{
  "detail": "Inventory with id=999 not found"
}
```

**Result Would Be Negative** - `422 Unprocessable Entity`
```json
{
  "detail": "Cannot adjust quantity. Result would be negative: -15"
}
```

### Business Rules

1. **Relative Update**: Adds/subtracts from current quantity
2. **Non-Negative Result**: Final quantity cannot be negative (validation prevents this)
3. **Use Cases**: 
   - Positive adjustment: Manual stock additions, corrections
   - Negative adjustment: Manual stock reductions, loss/damage
4. **Vs Transactions**: This is for manual adjustments; use Transaction API for formal stock movements

---

## Archive Inventory

Archive an inventory record (soft delete).

### Endpoint
```http
PATCH /api/v1/inventory/{inventory_id}/archive
```

### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `inventory_id` | integer | ✅ Yes | Unique inventory record identifier |

### Request Body
**No request body required**

### Example Request
```http
PATCH /api/v1/inventory/1/archive
```

### Success Response

**Status Code**: `200 OK`

```json
{
  "id": 1,
  "product_id": 1,
  "warehouse_id": 1,
  "quantity": 100,
  "is_active": false,
  "status_desc": "inactive",
  "created_at": "2025-12-23T10:30:45.123456",
  "updated_at": "2025-12-23T17:00:00.123456"
}
```

### Error Responses

**Not Found** - `404 Not Found`
```json
{
  "detail": "Inventory with id=999 not found"
}
```

**Already Archived** - `404 Not Found`
```json
{
  "detail": "Inventory with id=1 not found"
}
```

### Business Rules

1. **Status Change**: Sets `is_active=false` and `status_desc="inactive"`
2. **Quantity Preserved**: Quantity value is retained (not zeroed)
3. **Use Case**: Discontinuing a product at a specific warehouse location

---

## Activate Inventory

Reactivate an archived inventory record.

### Endpoint
```http
PATCH /api/v1/inventory/{inventory_id}/activate
```

### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `inventory_id` | integer | ✅ Yes | Unique inventory record identifier |

### Request Body
**No request body required**

### Example Request
```http
PATCH /api/v1/inventory/1/activate
```

### Success Response

**Status Code**: `200 OK`

```json
{
  "id": 1,
  "product_id": 1,
  "warehouse_id": 1,
  "quantity": 100,
  "is_active": true,
  "status_desc": "active",
  "created_at": "2025-12-23T10:30:45.123456",
  "updated_at": "2025-12-23T17:05:30.987654"
}
```

### Error Responses

**Not Found** - `404 Not Found`
```json
{
  "detail": "Inventory with id=999 not found"
}
```

**Already Active** - `422 Unprocessable Entity`
```json
{
  "detail": "Inventory with id 1 is already active"
}
```

### Business Rules

1. **Status Change**: Sets `is_active=true` and `status_desc="active"`
2. **Immediate Effect**: Inventory becomes visible in default listings immediately

---

## Client-Side Validation Recommendations

Implement the following validations on the frontend before submitting requests:

### Create Inventory Form

```
Product:
- Required
- Use dropdown/autocomplete with product search
- Display: Product Name (SKU) - e.g., "Smartphone X1 (ELEC-001)"
- Validate product exists before submission

Warehouse:
- Required
- Use dropdown with warehouse list
- Display: Warehouse Name (Code) - e.g., "Mumbai Main (WH-MUM-01)"
- Validate warehouse exists before submission

Initial Quantity:
- Optional (defaults to 0)
- Must be non-negative integer
- Min: 0
- Display with thousand separators: 1,000 units

Duplicate Check:
- Before creating, check if combination already exists
- API call: GET /inventory/product/{product_id}/warehouse/{warehouse_id}
- If exists, show error or redirect to update
```

### Update/Adjust Inventory Form

```
Update Quantity (Absolute):
- Required
- Non-negative integer
- Show current quantity for reference
- Confirmation: "Change from 100 to 150 units?"

Adjust Quantity (Delta):
- Required
- Can be positive or negative
- Show calculation preview: "Current: 100, Adjustment: +25, New: 125"
- Prevent negative result on client side
- Warning if decrease causes low stock
```

### User Experience Tips

1. **Product-Warehouse Selector**: 
   - Cascading dropdowns (select product, then warehouse)
   - Or combined search: "Product @ Warehouse"
   
2. **Stock Level Indicators**:
   - Green: Above minimum stock level
   - Yellow: At minimum stock level
   - Red: Below minimum stock level
   
3. **Quantity Formatting**: Display with thousand separators (1,000)

4. **Low Stock Badge**: Visual indicator when `quantity <= minimum_stock_level`

5. **Adjustment Helper**: 
   - Quick buttons: +10, +50, +100, -10, -50, -100
   - Manual input for custom amounts
   
6. **Validation Messages**:
   - "Product already has inventory in this warehouse"
   - "Adjustment would result in negative quantity"
   - "Product not found"
   - "Warehouse not found"

---

## Integration with Other APIs

### Required Data from Other APIs

**To create inventory, you'll need**:
1. Valid product IDs from Products API
2. Valid warehouse IDs from Warehouses API

**To display inventory with details**:
1. Product name and SKU (from Products API)
2. Warehouse name and location (from Warehouses API)

### Example: Display Inventory with Details

**Step 1**: Get inventory records
```http
GET /api/v1/inventory?skip=0&limit=20
```

**Step 2**: For each inventory record, fetch related data:
```http
GET /api/v1/products/{product_id}
GET /api/v1/warehouses/{warehouse_id}
```

**Step 3**: Combine data on client-side:
```javascript
// Pseudo-code example
inventoryDisplay = {
  id: inventory.id,
  productName: product.name,
  productSku: product.sku,
  warehouseName: warehouse.name,
  warehouseLocation: warehouse.location,
  quantity: inventory.quantity,
  minimumStock: product.minimum_stock_level,
  isLowStock: inventory.quantity <= product.minimum_stock_level
}
```

**Alternative**: Use Reports API which provides pre-joined inventory data with product and warehouse details.

---

## Summary

### Key Points

- **9 endpoints** covering full CRUD and specialized operations
- **Foreign key validation** ensures referential integrity
- **Unique constraint** on product-warehouse combination
- **Low stock alerts** via dedicated endpoint
- **Quantity adjustments** support both absolute and relative updates
- **Soft delete** pattern for archiving

### Common Use Cases

1. **Initialize Inventory**: POST /inventory (when receiving first stock)
2. **Check Stock Level**: GET /inventory/product/{id}/warehouse/{id}
3. **Low Stock Monitoring**: GET /inventory/low-stock
4. **Manual Stock Correction**: PATCH /inventory/{id}/adjust
5. **Update Stock Count**: PUT /inventory/{id}
6. **View by Product**: GET /inventory?product_id={id}
7. **View by Warehouse**: GET /inventory?warehouse_id={id}
8. **Discontinue at Location**: PATCH /inventory/{id}/archive

---

**Document Version**: 1.0.0  
**Last Updated**: December 23, 2025
