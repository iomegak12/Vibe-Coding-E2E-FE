# Products API

## Overview

The Products API manages electronic product catalog information including SKU, pricing, categories, and supplier details.

**Base Path**: `/api/v1/products`

---

## Endpoints Summary

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/products/` | Create a new product |
| GET | `/products/` | List all products with filtering |
| GET | `/products/{product_id}` | Get product by ID |
| GET | `/products/sku/{sku}` | Get product by SKU |
| PUT | `/products/{product_id}` | Update a product |
| PATCH | `/products/{product_id}/archive` | Archive a product (soft delete) |
| PATCH | `/products/{product_id}/activate` | Activate an archived product |

---

## Create Product

Create a new product in the system.

### Endpoint
```http
POST /api/v1/products/
```

### Request Body

```json
{
  "sku": "ELEC-001",
  "name": "Smartphone X1",
  "description": "Latest model smartphone with 5G connectivity",
  "category": "Electronics",
  "price": 25000.00,
  "cost": 18000.00,
  "minimum_stock_level": 10,
  "supplier_name": "Tech Supplies Ltd",
  "technical_specs": {
    "ram": "8GB",
    "storage": "128GB",
    "screen": "6.5 inch OLED"
  }
}
```

### Field Validations

| Field | Type | Required | Validation Rules |
|-------|------|----------|------------------|
| `sku` | string | ✅ Yes | Min: 1 char, Max: 50 chars, Must be unique |
| `name` | string | ✅ Yes | Min: 1 char, Max: 200 chars |
| `description` | string | ❌ No | Free text, can be null |
| `category` | string | ✅ Yes | Min: 1 char, Max: 100 chars |
| `price` | number | ✅ Yes | Must be > 0 |
| `cost` | number | ✅ Yes | Must be > 0 |
| `minimum_stock_level` | integer | ❌ No | Default: 0, Must be >= 0 |
| `supplier_name` | string | ❌ No | Max: 200 chars, can be null |
| `technical_specs` | object | ❌ No | JSON object, can be null |

### Business Rules

1. **SKU Uniqueness**: SKU must be unique across all products (active and archived)
2. **Positive Pricing**: Both `price` and `cost` must be positive numbers
3. **Cost vs Price**: No validation enforced (cost can be greater than price)
4. **Auto-Generated Fields**: `id`, `is_active`, `status_desc`, `created_at`, `updated_at` are auto-generated

### Success Response

**Status Code**: `201 Created`

```json
{
  "id": 1,
  "sku": "ELEC-001",
  "name": "Smartphone X1",
  "description": "Latest model smartphone with 5G connectivity",
  "category": "Electronics",
  "price": 25000.00,
  "cost": 18000.00,
  "minimum_stock_level": 10,
  "supplier_name": "Tech Supplies Ltd",
  "technical_specs": {
    "ram": "8GB",
    "storage": "128GB",
    "screen": "6.5 inch OLED"
  },
  "is_active": true,
  "status_desc": "active",
  "created_at": "2025-12-23T10:30:45.123456",
  "updated_at": "2025-12-23T10:30:45.123456"
}
```

### Error Responses

**Duplicate SKU** - `409 Conflict`
```json
{
  "detail": "Product with sku='ELEC-001' already exists"
}
```

**Validation Error** - `422 Unprocessable Entity`
```json
{
  "detail": [
    {
      "type": "greater_than",
      "loc": ["body", "price"],
      "msg": "Input should be greater than 0",
      "input": -100
    }
  ]
}
```

---

## List Products

Retrieve a list of products with optional filtering and pagination.

### Endpoint
```http
GET /api/v1/products/
```

### Query Parameters

| Parameter | Type | Default | Required | Description |
|-----------|------|---------|----------|-------------|
| `skip` | integer | 0 | ❌ No | Number of records to skip (pagination) |
| `limit` | integer | 100 | ❌ No | Max records to return (1-1000) |
| `category` | string | - | ❌ No | Filter by category (exact match) |
| `include_inactive` | boolean | false | ❌ No | Include archived products |

### Example Requests

**Basic listing**:
```http
GET /api/v1/products?skip=0&limit=20
```

**Filter by category**:
```http
GET /api/v1/products?category=Electronics&skip=0&limit=50
```

**Include archived products**:
```http
GET /api/v1/products?include_inactive=true
```

### Success Response

**Status Code**: `200 OK`

```json
[
  {
    "id": 1,
    "sku": "ELEC-001",
    "name": "Smartphone X1",
    "description": "Latest model smartphone with 5G connectivity",
    "category": "Electronics",
    "price": 25000.00,
    "cost": 18000.00,
    "minimum_stock_level": 10,
    "supplier_name": "Tech Supplies Ltd",
    "technical_specs": {
      "ram": "8GB",
      "storage": "128GB",
      "screen": "6.5 inch OLED"
    },
    "is_active": true,
    "status_desc": "active",
    "created_at": "2025-12-23T10:30:45.123456",
    "updated_at": "2025-12-23T10:30:45.123456"
  },
  {
    "id": 2,
    "sku": "ELEC-002",
    "name": "Laptop Pro 15",
    "description": "Professional laptop for business",
    "category": "Electronics",
    "price": 65000.00,
    "cost": 48000.00,
    "minimum_stock_level": 5,
    "supplier_name": "Computer Distributors Inc",
    "technical_specs": {
      "processor": "Intel i7",
      "ram": "16GB",
      "storage": "512GB SSD"
    },
    "is_active": true,
    "status_desc": "active",
    "created_at": "2025-12-23T10:35:22.987654",
    "updated_at": "2025-12-23T10:35:22.987654"
  }
]
```

**Empty Result**:
```json
[]
```

### Business Rules

1. **Default Behavior**: Only active products returned unless `include_inactive=true`
2. **Category Filter**: Case-sensitive exact match
3. **Pagination**: Returns empty array `[]` when no more records available

---

## Get Product by ID

Retrieve a specific product by its unique ID.

### Endpoint
```http
GET /api/v1/products/{product_id}
```

### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `product_id` | integer | ✅ Yes | Unique product identifier |

### Example Request
```http
GET /api/v1/products/1
```

### Success Response

**Status Code**: `200 OK`

```json
{
  "id": 1,
  "sku": "ELEC-001",
  "name": "Smartphone X1",
  "description": "Latest model smartphone with 5G connectivity",
  "category": "Electronics",
  "price": 25000.00,
  "cost": 18000.00,
  "minimum_stock_level": 10,
  "supplier_name": "Tech Supplies Ltd",
  "technical_specs": {
    "ram": "8GB",
    "storage": "128GB",
    "screen": "6.5 inch OLED"
  },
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
  "detail": "Product with id=999 not found"
}
```

### Business Rules

1. Returns product even if `is_active=false` (archived products are retrievable by ID)
2. Returns 404 if product doesn't exist in database

---

## Get Product by SKU

Retrieve a specific product by its SKU code.

### Endpoint
```http
GET /api/v1/products/sku/{sku}
```

### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `sku` | string | ✅ Yes | Product SKU code |

### Example Request
```http
GET /api/v1/products/sku/ELEC-001
```

### Success Response

**Status Code**: `200 OK`

```json
{
  "id": 1,
  "sku": "ELEC-001",
  "name": "Smartphone X1",
  "description": "Latest model smartphone with 5G connectivity",
  "category": "Electronics",
  "price": 25000.00,
  "cost": 18000.00,
  "minimum_stock_level": 10,
  "supplier_name": "Tech Supplies Ltd",
  "technical_specs": {
    "ram": "8GB",
    "storage": "128GB",
    "screen": "6.5 inch OLED"
  },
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
  "detail": "Product with sku=INVALID-SKU not found"
}
```

### Business Rules

1. **Case Sensitivity**: SKU search is case-sensitive
2. **Active Only**: Only returns active products (archived products not returned)
3. **Exact Match**: Must be exact SKU match (no partial matching)

---

## Update Product

Update an existing product's information.

### Endpoint
```http
PUT /api/v1/products/{product_id}
```

### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `product_id` | integer | ✅ Yes | Unique product identifier |

### Request Body

**All fields are optional** - only include fields you want to update.

```json
{
  "name": "Smartphone X1 Pro",
  "price": 27000.00,
  "cost": 19500.00,
  "description": "Updated description with new features",
  "minimum_stock_level": 15
}
```

### Field Validations

| Field | Type | Validation Rules |
|-------|------|------------------|
| `name` | string | Min: 1 char, Max: 200 chars |
| `description` | string | Free text, can be null |
| `category` | string | Min: 1 char, Max: 100 chars |
| `price` | number | Must be > 0 |
| `cost` | number | Must be > 0 |
| `minimum_stock_level` | integer | Must be >= 0 |
| `supplier_name` | string | Max: 200 chars, can be null |
| `technical_specs` | object | JSON object, can be null |

**Note**: `sku` field is **not updatable** (omitted from update schema)

### Success Response

**Status Code**: `200 OK`

```json
{
  "id": 1,
  "sku": "ELEC-001",
  "name": "Smartphone X1 Pro",
  "description": "Updated description with new features",
  "category": "Electronics",
  "price": 27000.00,
  "cost": 19500.00,
  "minimum_stock_level": 15,
  "supplier_name": "Tech Supplies Ltd",
  "technical_specs": {
    "ram": "8GB",
    "storage": "128GB",
    "screen": "6.5 inch OLED"
  },
  "is_active": true,
  "status_desc": "active",
  "created_at": "2025-12-23T10:30:45.123456",
  "updated_at": "2025-12-23T14:22:18.654321"
}
```

### Error Responses

**Not Found** - `404 Not Found`
```json
{
  "detail": "Product with id=999 not found"
}
```

**Validation Error** - `422 Unprocessable Entity`
```json
{
  "detail": [
    {
      "type": "greater_than",
      "loc": ["body", "price"],
      "msg": "Input should be greater than 0",
      "input": -100
    }
  ]
}
```

### Business Rules

1. **Partial Update**: Only fields provided in request body are updated
2. **SKU Immutable**: Cannot change SKU after product creation
3. **Timestamps**: `updated_at` is automatically updated to current time
4. **Extra Fields**: Unknown fields in request body are rejected (422 error)

---

## Archive Product

Archive a product (soft delete). Archived products are excluded from default listings.

### Endpoint
```http
PATCH /api/v1/products/{product_id}/archive
```

### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `product_id` | integer | ✅ Yes | Unique product identifier |

### Request Body
**No request body required**

### Example Request
```http
PATCH /api/v1/products/1/archive
```

### Success Response

**Status Code**: `200 OK`

```json
{
  "id": 1,
  "sku": "ELEC-001",
  "name": "Smartphone X1",
  "description": "Latest model smartphone with 5G connectivity",
  "category": "Electronics",
  "price": 25000.00,
  "cost": 18000.00,
  "minimum_stock_level": 10,
  "supplier_name": "Tech Supplies Ltd",
  "technical_specs": {
    "ram": "8GB",
    "storage": "128GB",
    "screen": "6.5 inch OLED"
  },
  "is_active": false,
  "status_desc": "inactive",
  "created_at": "2025-12-23T10:30:45.123456",
  "updated_at": "2025-12-23T15:10:30.123456"
}
```

### Error Responses

**Not Found** - `404 Not Found`
```json
{
  "detail": "Product with id=999 not found"
}
```

**Already Archived** - `404 Not Found`
```json
{
  "detail": "Product with id=1 not found"
}
```

### Business Rules

1. **Status Change**: Sets `is_active=false` and `status_desc="inactive"`
2. **Idempotent**: Attempting to archive an already archived product returns 404
3. **Not Permanent**: Archived products can be reactivated
4. **Inventory Impact**: Does not affect existing inventory records (inventory remains but is excluded from reports by default)

---

## Activate Product

Reactivate an archived product.

### Endpoint
```http
PATCH /api/v1/products/{product_id}/activate
```

### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `product_id` | integer | ✅ Yes | Unique product identifier |

### Request Body
**No request body required**

### Example Request
```http
PATCH /api/v1/products/1/activate
```

### Success Response

**Status Code**: `200 OK`

```json
{
  "id": 1,
  "sku": "ELEC-001",
  "name": "Smartphone X1",
  "description": "Latest model smartphone with 5G connectivity",
  "category": "Electronics",
  "price": 25000.00,
  "cost": 18000.00,
  "minimum_stock_level": 10,
  "supplier_name": "Tech Supplies Ltd",
  "technical_specs": {
    "ram": "8GB",
    "storage": "128GB",
    "screen": "6.5 inch OLED"
  },
  "is_active": true,
  "status_desc": "active",
  "created_at": "2025-12-23T10:30:45.123456",
  "updated_at": "2025-12-23T15:20:15.987654"
}
```

### Error Responses

**Not Found** - `404 Not Found`
```json
{
  "detail": "Product with id=999 not found"
}
```

**Already Active** - `422 Unprocessable Entity`
```json
{
  "detail": "Product with id 1 is already active"
}
```

### Business Rules

1. **Status Change**: Sets `is_active=true` and `status_desc="active"`
2. **Already Active**: Returns 422 error if product is already active
3. **Immediate Effect**: Product becomes visible in default listings immediately

---

## Client-Side Validation Recommendations

Implement the following validations on the frontend before submitting requests:

### Create/Update Product Form

```
SKU (Create only):
- Required
- Max length: 50 characters
- Pattern: Alphanumeric + hyphens recommended (e.g., ELEC-001)

Name:
- Required
- Max length: 200 characters

Category:
- Required
- Max length: 100 characters
- Consider using a dropdown with predefined categories

Price:
- Required
- Must be a positive number
- Format: Decimal with 2 decimal places
- Display with currency symbol: ₹25,000.00

Cost:
- Required
- Must be a positive number
- Format: Decimal with 2 decimal places

Minimum Stock Level:
- Optional (defaults to 0)
- Must be non-negative integer
- Min: 0

Supplier Name:
- Optional
- Max length: 200 characters

Description:
- Optional
- Multiline text area

Technical Specs:
- Optional
- JSON object (key-value pairs)
- Consider using a dynamic field builder
```

### User Experience Tips

1. **SKU Uniqueness**: Show real-time SKU availability check (API call to GET /products/sku/{sku})
2. **Category Autocomplete**: Fetch existing categories from product list and suggest them
3. **Price Formatting**: Display prices in Indian Rupee format (₹)
4. **Profit Margin**: Calculate and display profit margin: `((price - cost) / cost) * 100`
5. **Archive Confirmation**: Show confirmation dialog before archiving
6. **Technical Specs**: Provide a user-friendly interface for adding key-value pairs

---

## Summary

### Key Points

- **7 endpoints** covering full CRUD operations
- **Soft delete** pattern (archive/activate instead of delete)
- **SKU uniqueness** enforced across all products
- **Pagination** support on list endpoint
- **Category filtering** available
- **Flexible technical specs** using JSON object

### Common Use Cases

1. **Product Catalog Display**: GET /products with pagination
2. **Product Search by SKU**: GET /products/sku/{sku}
3. **Filter by Category**: GET /products?category=Electronics
4. **Create New Product**: POST /products
5. **Update Pricing**: PUT /products/{id} with price/cost fields
6. **Discontinue Product**: PATCH /products/{id}/archive
7. **Restore Product**: PATCH /products/{id}/activate

---

**Document Version**: 1.0.0  
**Last Updated**: December 23, 2025
