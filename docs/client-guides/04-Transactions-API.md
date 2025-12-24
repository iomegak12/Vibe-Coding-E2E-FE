# Transactions API

## Overview

The Transactions API records all stock movements including stock-in (receiving), stock-out (shipping), transfers between warehouses, and inventory adjustments. All transactions automatically update inventory quantities.

**Base Path**: `/api/v1/transactions`

---

## Transaction Types

| Type | Description | Inventory Impact |
|------|-------------|------------------|
| `IN` | Stock received into warehouse | Increases quantity |
| `OUT` | Stock shipped/removed from warehouse | Decreases quantity |
| `TRANSFER` | Stock moved between warehouses | Decreases source, increases destination |
| `ADJUSTMENT` | Manual correction or adjustment | Increases or decreases based on adjustment value |

---

## Endpoints Summary

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/transactions/stock-in` | Record stock receipt |
| POST | `/transactions/stock-out` | Record stock shipment |
| POST | `/transactions/transfer` | Transfer between warehouses |
| POST | `/transactions/adjustment` | Record inventory adjustment |
| GET | `/transactions/` | List all transactions with filtering |
| GET | `/transactions/{transaction_id}` | Get transaction by ID |
| GET | `/transactions/product/{product_id}` | Get transactions for a product |
| GET | `/transactions/warehouse/{warehouse_id}` | Get transactions for a warehouse |

---

## Stock In (Receive Stock)

Record receipt of stock into a warehouse. Creates or updates inventory automatically.

### Endpoint
```http
POST /api/v1/transactions/stock-in
```

### Request Body

```json
{
  "product_id": 1,
  "warehouse_id": 1,
  "quantity": 100,
  "reference_number": "PO-2025-001",
  "notes": "Purchase order from Tech Supplies Ltd"
}
```

### Field Validations

| Field | Type | Required | Validation Rules |
|-------|------|----------|------------------|
| `product_id` | integer | ✅ Yes | Must be > 0, Product must exist |
| `warehouse_id` | integer | ✅ Yes | Must be > 0, Warehouse must exist |
| `quantity` | integer | ✅ Yes | Must be > 0 |
| `reference_number` | string | ❌ No | Max: 100 chars (e.g., PO number, invoice number) |
| `notes` | string | ❌ No | Free text notes |

### Business Rules

1. **Automatic Inventory Creation**: If no inventory record exists for the product-warehouse combination, one is created automatically
2. **Automatic Inventory Update**: If inventory exists, quantity is increased by the specified amount
3. **Transaction Date**: Automatically set to current UTC time
4. **Quantity Sign**: Always positive for stock-in operations

### Success Response

**Status Code**: `201 Created`

```json
{
  "id": 1,
  "transaction_type": "IN",
  "product_id": 1,
  "warehouse_id": 1,
  "quantity": 100,
  "reference_number": "PO-2025-001",
  "notes": "Purchase order from Tech Supplies Ltd",
  "transaction_date": "2025-12-23T10:30:45.123456",
  "status_desc": "active",
  "created_at": "2025-12-23T10:30:45.123456",
  "updated_at": "2025-12-23T10:30:45.123456"
}
```

### Error Responses

**Product Not Found** - `404 Not Found`
```json
{
  "detail": "Product with id=999 not found"
}
```

**Warehouse Not Found** - `404 Not Found`
```json
{
  "detail": "Warehouse with id=999 not found"
}
```

**Validation Error** - `422 Unprocessable Entity`
```json
{
  "detail": [
    {
      "type": "greater_than",
      "loc": ["body", "quantity"],
      "msg": "Input should be greater than 0",
      "input": 0
    }
  ]
}
```

---

## Stock Out (Ship/Remove Stock)

Record removal of stock from a warehouse. Validates sufficient quantity before processing.

### Endpoint
```http
POST /api/v1/transactions/stock-out
```

### Request Body

```json
{
  "product_id": 1,
  "warehouse_id": 1,
  "quantity": 50,
  "reference_number": "SO-2025-001",
  "notes": "Sales order for customer XYZ"
}
```

### Field Validations

| Field | Type | Required | Validation Rules |
|-------|------|----------|------------------|
| `product_id` | integer | ✅ Yes | Must be > 0, Product must exist |
| `warehouse_id` | integer | ✅ Yes | Must be > 0, Warehouse must exist |
| `quantity` | integer | ✅ Yes | Must be > 0 |
| `reference_number` | string | ❌ No | Max: 100 chars (e.g., SO number, DO number) |
| `notes` | string | ❌ No | Free text notes |

### Business Rules

1. **Inventory Must Exist**: Returns error if no inventory found for product-warehouse combination
2. **Stock Availability Check**: Validates that sufficient quantity is available before processing
3. **Automatic Inventory Update**: Decreases inventory quantity by the specified amount
4. **Quantity Sign**: Stored as negative value in transaction record (to indicate removal)

### Success Response

**Status Code**: `201 Created`

```json
{
  "id": 2,
  "transaction_type": "OUT",
  "product_id": 1,
  "warehouse_id": 1,
  "quantity": -50,
  "reference_number": "SO-2025-001",
  "notes": "Sales order for customer XYZ",
  "transaction_date": "2025-12-23T14:15:30.987654",
  "status_desc": "active",
  "created_at": "2025-12-23T14:15:30.987654",
  "updated_at": "2025-12-23T14:15:30.987654"
}
```

**Note**: `quantity` is negative (-50) to indicate stock removal.

### Error Responses

**No Inventory Found** - `422 Unprocessable Entity`
```json
{
  "detail": "No inventory found for product 1 in warehouse 1"
}
```

**Insufficient Stock** - `422 Unprocessable Entity`
```json
{
  "detail": "Insufficient stock. Available: 30, Requested: 50"
}
```

---

## Transfer Stock Between Warehouses

Transfer stock from one warehouse to another. Creates two transaction records (OUT and IN).

### Endpoint
```http
POST /api/v1/transactions/transfer
```

### Request Body

```json
{
  "product_id": 1,
  "from_warehouse_id": 1,
  "to_warehouse_id": 2,
  "quantity": 25,
  "reference_number": "TR-2025-001",
  "notes": "Rebalancing stock between Mumbai and Delhi"
}
```

### Field Validations

| Field | Type | Required | Validation Rules |
|-------|------|----------|------------------|
| `product_id` | integer | ✅ Yes | Must be > 0, Product must exist |
| `from_warehouse_id` | integer | ✅ Yes | Must be > 0, Warehouse must exist |
| `to_warehouse_id` | integer | ✅ Yes | Must be > 0, Warehouse must exist |
| `quantity` | integer | ✅ Yes | Must be > 0 |
| `reference_number` | string | ❌ No | Max: 100 chars |
| `notes` | string | ❌ No | Free text notes |

### Business Rules

1. **Same Warehouse Check**: Source and destination warehouses must be different
2. **Source Inventory Check**: Validates inventory exists in source warehouse with sufficient quantity
3. **Two Transactions Created**: 
   - One OUT transaction from source warehouse
   - One IN transaction to destination warehouse
4. **Automatic Inventory Management**:
   - Decreases quantity in source warehouse
   - Creates or increases quantity in destination warehouse
5. **Linked Transactions**: Both transactions share the same reference number for traceability

### Success Response

**Status Code**: `201 Created`

Returns an **array of two transactions**:

```json
[
  {
    "id": 3,
    "transaction_type": "TRANSFER",
    "product_id": 1,
    "warehouse_id": 1,
    "quantity": -25,
    "reference_number": "TR-2025-001",
    "notes": "Transfer OUT to warehouse 2. Rebalancing stock between Mumbai and Delhi",
    "transaction_date": "2025-12-23T15:20:15.123456",
    "status_desc": "active",
    "created_at": "2025-12-23T15:20:15.123456",
    "updated_at": "2025-12-23T15:20:15.123456"
  },
  {
    "id": 4,
    "transaction_type": "TRANSFER",
    "product_id": 1,
    "warehouse_id": 2,
    "quantity": 25,
    "reference_number": "TR-2025-001",
    "notes": "Transfer IN from warehouse 1. Rebalancing stock between Mumbai and Delhi",
    "transaction_date": "2025-12-23T15:20:15.123456",
    "status_desc": "active",
    "created_at": "2025-12-23T15:20:15.123456",
    "updated_at": "2025-12-23T15:20:15.123456"
  }
]
```

### Error Responses

**Same Warehouse** - `422 Unprocessable Entity`
```json
{
  "detail": "Cannot transfer to the same warehouse"
}
```

**No Inventory in Source** - `422 Unprocessable Entity`
```json
{
  "detail": "No inventory found for product 1 in warehouse 1"
}
```

**Insufficient Stock** - `422 Unprocessable Entity`
```json
{
  "detail": "Insufficient stock. Available: 10, Requested: 25"
}
```

---

## Stock Adjustment (Manual Correction)

Record manual inventory adjustments for corrections, damage, loss, or found stock.

### Endpoint
```http
POST /api/v1/transactions/adjustment
```

### Request Body

```json
{
  "product_id": 1,
  "warehouse_id": 1,
  "quantity": -5,
  "reason": "Damaged units discovered during inspection",
  "reference_number": "ADJ-2025-001",
  "notes": "5 units damaged in storage"
}
```

### Field Validations

| Field | Type | Required | Validation Rules |
|-------|------|----------|------------------|
| `product_id` | integer | ✅ Yes | Must be > 0, Product must exist |
| `warehouse_id` | integer | ✅ Yes | Must be > 0, Warehouse must exist |
| `quantity` | integer | ✅ Yes | Can be positive or negative |
| `reason` | string | ✅ Yes | Min: 1 char, Required explanation |
| `reference_number` | string | ❌ No | Max: 100 chars |
| `notes` | string | ❌ No | Additional details |

### Business Rules

1. **Requires Reason**: Must provide a reason for the adjustment
2. **Positive or Negative**: 
   - Positive quantity: Found/discovered stock
   - Negative quantity: Lost/damaged/stolen stock
3. **Automatic Inventory Management**:
   - Creates inventory if doesn't exist (for positive adjustments only)
   - Updates existing inventory quantity
4. **Validation**: Cannot create negative inventory if it doesn't exist
5. **Notes Enhancement**: Reason is automatically prepended to notes field

### Success Response

**Status Code**: `201 Created`

**Negative Adjustment Example**:
```json
{
  "id": 5,
  "transaction_type": "ADJUSTMENT",
  "product_id": 1,
  "warehouse_id": 1,
  "quantity": -5,
  "reference_number": "ADJ-2025-001",
  "notes": "Adjustment: Damaged units discovered during inspection. 5 units damaged in storage",
  "transaction_date": "2025-12-23T16:30:00.654321",
  "status_desc": "active",
  "created_at": "2025-12-23T16:30:00.654321",
  "updated_at": "2025-12-23T16:30:00.654321"
}
```

**Positive Adjustment Example** (found stock):
```json
{
  "id": 6,
  "transaction_type": "ADJUSTMENT",
  "product_id": 2,
  "warehouse_id": 1,
  "quantity": 10,
  "reference_number": "ADJ-2025-002",
  "notes": "Adjustment: Stock found during cycle count. Units were miscounted previously",
  "transaction_date": "2025-12-23T16:35:00.987654",
  "status_desc": "active",
  "created_at": "2025-12-23T16:35:00.987654",
  "updated_at": "2025-12-23T16:35:00.987654"
}
```

### Error Responses

**No Inventory for Negative Adjustment** - `422 Unprocessable Entity`
```json
{
  "detail": "No inventory found for product 1 in warehouse 1"
}
```

**Insufficient Stock for Negative Adjustment** - `422 Unprocessable Entity`
```json
{
  "detail": "Cannot adjust quantity. Result would be negative: -3"
}
```

---

## List Transactions

Retrieve transaction history with optional filtering.

### Endpoint
```http
GET /api/v1/transactions/
```

### Query Parameters

| Parameter | Type | Default | Required | Description |
|-----------|------|---------|----------|-------------|
| `skip` | integer | 0 | ❌ No | Number of records to skip |
| `limit` | integer | 100 | ❌ No | Max records to return (1-1000) |
| `product_id` | integer | - | ❌ No | Filter by product ID |
| `warehouse_id` | integer | - | ❌ No | Filter by warehouse ID |
| `transaction_type` | string | - | ❌ No | Filter by type: IN, OUT, TRANSFER, ADJUSTMENT |

### Example Requests

**All transactions**:
```http
GET /api/v1/transactions?skip=0&limit=50
```

**Filter by product**:
```http
GET /api/v1/transactions?product_id=1
```

**Filter by warehouse**:
```http
GET /api/v1/transactions?warehouse_id=1
```

**Filter by type**:
```http
GET /api/v1/transactions?transaction_type=IN
```

### Success Response

**Status Code**: `200 OK`

```json
[
  {
    "id": 1,
    "transaction_type": "IN",
    "product_id": 1,
    "warehouse_id": 1,
    "quantity": 100,
    "reference_number": "PO-2025-001",
    "notes": "Purchase order from Tech Supplies Ltd",
    "transaction_date": "2025-12-23T10:30:45.123456",
    "status_desc": "active",
    "created_at": "2025-12-23T10:30:45.123456",
    "updated_at": "2025-12-23T10:30:45.123456"
  },
  {
    "id": 2,
    "transaction_type": "OUT",
    "product_id": 1,
    "warehouse_id": 1,
    "quantity": -50,
    "reference_number": "SO-2025-001",
    "notes": "Sales order for customer XYZ",
    "transaction_date": "2025-12-23T14:15:30.987654",
    "status_desc": "active",
    "created_at": "2025-12-23T14:15:30.987654",
    "updated_at": "2025-12-23T14:15:30.987654"
  }
]
```

### Business Rules

1. **Ordering**: Transactions are ordered by `transaction_date` descending (newest first)
2. **Filter Priority**: If multiple filters provided, product_id takes precedence

---

## Get Transaction by ID

Retrieve a specific transaction by its unique ID.

### Endpoint
```http
GET /api/v1/transactions/{transaction_id}
```

### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `transaction_id` | integer | ✅ Yes | Unique transaction identifier |

### Example Request
```http
GET /api/v1/transactions/1
```

### Success Response

**Status Code**: `200 OK`

```json
{
  "id": 1,
  "transaction_type": "IN",
  "product_id": 1,
  "warehouse_id": 1,
  "quantity": 100,
  "reference_number": "PO-2025-001",
  "notes": "Purchase order from Tech Supplies Ltd",
  "transaction_date": "2025-12-23T10:30:45.123456",
  "status_desc": "active",
  "created_at": "2025-12-23T10:30:45.123456",
  "updated_at": "2025-12-23T10:30:45.123456"
}
```

### Error Responses

**Not Found** - `404 Not Found`
```json
{
  "detail": "Transaction with id=999 not found"
}
```

---

## Get Transactions by Product

Retrieve all transactions for a specific product.

### Endpoint
```http
GET /api/v1/transactions/product/{product_id}
```

### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `product_id` | integer | ✅ Yes | Product identifier |

### Query Parameters

| Parameter | Type | Default | Required |
|-----------|------|---------|----------|
| `skip` | integer | 0 | ❌ No |
| `limit` | integer | 100 | ❌ No |

### Example Request
```http
GET /api/v1/transactions/product/1?limit=20
```

### Success Response

**Status Code**: `200 OK`

Returns array of transactions (same format as List Transactions).

---

## Get Transactions by Warehouse

Retrieve all transactions for a specific warehouse.

### Endpoint
```http
GET /api/v1/transactions/warehouse/{warehouse_id}
```

### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `warehouse_id` | integer | ✅ Yes | Warehouse identifier |

### Query Parameters

| Parameter | Type | Default | Required |
|-----------|------|---------|----------|
| `skip` | integer | 0 | ❌ No |
| `limit` | integer | 100 | ❌ No |

### Example Request
```http
GET /api/v1/transactions/warehouse/1?limit=20
```

### Success Response

**Status Code**: `200 OK`

Returns array of transactions (same format as List Transactions).

---

## Client-Side Validation Recommendations

### Stock In Form

```
Product:
- Required
- Dropdown/autocomplete with product search
- Display: Product Name (SKU)

Warehouse:
- Required
- Dropdown with warehouse list
- Display: Warehouse Name (Location)

Quantity:
- Required
- Positive integer only
- Min: 1

Reference Number:
- Optional
- Max 100 characters
- Placeholder: "PO-2025-001"

Notes:
- Optional
- Multiline text area
```

### Stock Out Form

```
Product + Warehouse Selection:
- Same as Stock In
- Show current available quantity before submission
- Warning if quantity exceeds available stock

Quantity:
- Required
- Positive integer
- Max: Current available quantity
- Real-time validation against inventory

Reference Number:
- Placeholder: "SO-2025-001" or "DO-2025-001"
```

### Transfer Form

```
Product:
- Required
- Show current quantities across all warehouses

From Warehouse:
- Required
- Show available quantity at selected warehouse
- Disable if quantity is 0

To Warehouse:
- Required
- Exclude source warehouse from dropdown

Quantity:
- Required
- Max: Available quantity in source warehouse
- Show preview: "From: 100 → 75, To: 50 → 75"
```

### Adjustment Form

```
Reason:
- Required
- Dropdown with common reasons:
  - "Damaged goods"
  - "Found during cycle count"
  - "Lost/stolen"
  - "System correction"
  - "Other (specify in notes)"

Adjustment Type:
- Radio buttons: "Increase" or "Decrease"
- Changes quantity field sign automatically

Quantity:
- Required
- Positive integer (sign determined by adjustment type)
- For decrease: Max = current quantity
```

### User Experience Tips

1. **Quantity Indicators**: Show before/after quantities for all operations
2. **Confirmation Dialogs**: Require confirmation for stock-out and adjustments
3. **Reference Number Suggestions**: Auto-generate based on type (PO-, SO-, TR-, ADJ-)
4. **Transaction History**: Display recent transactions for context
5. **Audit Trail**: Show who made the transaction (when authentication is added)
6. **Color Coding**:
   - Green: Stock IN, positive adjustments
   - Red: Stock OUT, negative adjustments
   - Blue: Transfers

---

## Summary

### Key Points

- **4 transaction types** for different stock movements
- **8 endpoints** covering transaction creation and history
- **Automatic inventory updates** for all transaction types
- **Stock validation** prevents over-shipping
- **Transfer tracking** with linked transaction records
- **Audit trail** with reference numbers and notes
- **Immutable records** (no delete/update endpoints - transactions are permanent)

### Common Use Cases

1. **Receive Purchase Order**: POST /transactions/stock-in
2. **Ship Sales Order**: POST /transactions/stock-out
3. **Rebalance Stock**: POST /transactions/transfer
4. **Record Damage**: POST /transactions/adjustment (negative)
5. **Record Found Stock**: POST /transactions/adjustment (positive)
6. **View Product History**: GET /transactions/product/{id}
7. **Audit Warehouse Activity**: GET /transactions/warehouse/{id}
8. **Filter by Type**: GET /transactions?transaction_type=IN

---

**Document Version**: 1.0.0  
**Last Updated**: December 23, 2025
