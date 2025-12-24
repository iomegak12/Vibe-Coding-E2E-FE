# Warehouses API

## Overview

The Warehouses API manages warehouse locations where products are stored. Each warehouse has a unique code, location, capacity, and contact information.

**Base Path**: `/api/v1/warehouses`

---

## Endpoints Summary

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/warehouses/` | Create a new warehouse |
| GET | `/warehouses/` | List all warehouses with filtering |
| GET | `/warehouses/{warehouse_id}` | Get warehouse by ID |
| GET | `/warehouses/code/{code}` | Get warehouse by code |
| PUT | `/warehouses/{warehouse_id}` | Update a warehouse |
| PATCH | `/warehouses/{warehouse_id}/archive` | Archive a warehouse (soft delete) |
| PATCH | `/warehouses/{warehouse_id}/activate` | Activate an archived warehouse |

---

## Create Warehouse

Create a new warehouse location.

### Endpoint
```http
POST /api/v1/warehouses/
```

### Request Body

```json
{
  "code": "WH-MUM-01",
  "name": "Mumbai Main Warehouse",
  "location": "Mumbai",
  "capacity": 10000,
  "address": "Plot 123, MIDC Industrial Area, Andheri East, Mumbai - 400093",
  "contact_person": "Rajesh Kumar",
  "contact_phone": "+91-9876543210",
  "contact_email": "rajesh.kumar@warehouse.com"
}
```

### Field Validations

| Field | Type | Required | Validation Rules |
|-------|------|----------|------------------|
| `code` | string | ✅ Yes | Min: 1 char, Max: 20 chars, Must be unique |
| `name` | string | ✅ Yes | Min: 1 char, Max: 200 chars |
| `location` | string | ✅ Yes | Min: 1 char, Max: 100 chars (City name) |
| `capacity` | integer | ✅ Yes | Must be > 0 |
| `address` | string | ❌ No | Max: 500 chars, can be null |
| `contact_person` | string | ❌ No | Max: 200 chars, can be null |
| `contact_phone` | string | ❌ No | Max: 20 chars, can be null |
| `contact_email` | string | ❌ No | Max: 100 chars, can be null |

### Business Rules

1. **Code Uniqueness**: Warehouse code must be unique across all warehouses (active and archived)
2. **Capacity**: Represents maximum storage capacity (units are business-defined)
3. **Location**: City/region name for filtering and reporting
4. **Auto-Generated Fields**: `id`, `is_active`, `status_desc`, `created_at`, `updated_at` are auto-generated

### Success Response

**Status Code**: `201 Created`

```json
{
  "id": 1,
  "code": "WH-MUM-01",
  "name": "Mumbai Main Warehouse",
  "location": "Mumbai",
  "capacity": 10000,
  "address": "Plot 123, MIDC Industrial Area, Andheri East, Mumbai - 400093",
  "contact_person": "Rajesh Kumar",
  "contact_phone": "+91-9876543210",
  "contact_email": "rajesh.kumar@warehouse.com",
  "is_active": true,
  "status_desc": "active",
  "created_at": "2025-12-23T10:30:45.123456",
  "updated_at": "2025-12-23T10:30:45.123456"
}
```

### Error Responses

**Duplicate Code** - `409 Conflict`
```json
{
  "detail": "Warehouse with code='WH-MUM-01' already exists"
}
```

**Validation Error** - `422 Unprocessable Entity`
```json
{
  "detail": [
    {
      "type": "greater_than",
      "loc": ["body", "capacity"],
      "msg": "Input should be greater than 0",
      "input": -100
    }
  ]
}
```

---

## List Warehouses

Retrieve a list of warehouses with optional filtering and pagination.

### Endpoint
```http
GET /api/v1/warehouses/
```

### Query Parameters

| Parameter | Type | Default | Required | Description |
|-----------|------|---------|----------|-------------|
| `skip` | integer | 0 | ❌ No | Number of records to skip (pagination) |
| `limit` | integer | 100 | ❌ No | Max records to return (1-1000) |
| `location` | string | - | ❌ No | Filter by city/location (exact match) |
| `include_inactive` | boolean | false | ❌ No | Include archived warehouses |

### Example Requests

**Basic listing**:
```http
GET /api/v1/warehouses?skip=0&limit=20
```

**Filter by location**:
```http
GET /api/v1/warehouses?location=Mumbai
```

**Include archived warehouses**:
```http
GET /api/v1/warehouses?include_inactive=true
```

### Success Response

**Status Code**: `200 OK`

```json
[
  {
    "id": 1,
    "code": "WH-MUM-01",
    "name": "Mumbai Main Warehouse",
    "location": "Mumbai",
    "capacity": 10000,
    "address": "Plot 123, MIDC Industrial Area, Andheri East, Mumbai - 400093",
    "contact_person": "Rajesh Kumar",
    "contact_phone": "+91-9876543210",
    "contact_email": "rajesh.kumar@warehouse.com",
    "is_active": true,
    "status_desc": "active",
    "created_at": "2025-12-23T10:30:45.123456",
    "updated_at": "2025-12-23T10:30:45.123456"
  },
  {
    "id": 2,
    "code": "WH-DEL-01",
    "name": "Delhi Distribution Center",
    "location": "Delhi",
    "capacity": 8000,
    "address": "Sector 18, Gurgaon, Haryana - 122015",
    "contact_person": "Priya Sharma",
    "contact_phone": "+91-9123456789",
    "contact_email": "priya.sharma@warehouse.com",
    "is_active": true,
    "status_desc": "active",
    "created_at": "2025-12-23T11:15:30.987654",
    "updated_at": "2025-12-23T11:15:30.987654"
  }
]
```

**Empty Result**:
```json
[]
```

### Business Rules

1. **Default Behavior**: Only active warehouses returned unless `include_inactive=true`
2. **Location Filter**: Case-sensitive exact match on city/location name
3. **Pagination**: Returns empty array `[]` when no more records available

---

## Get Warehouse by ID

Retrieve a specific warehouse by its unique ID.

### Endpoint
```http
GET /api/v1/warehouses/{warehouse_id}
```

### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `warehouse_id` | integer | ✅ Yes | Unique warehouse identifier |

### Example Request
```http
GET /api/v1/warehouses/1
```

### Success Response

**Status Code**: `200 OK`

```json
{
  "id": 1,
  "code": "WH-MUM-01",
  "name": "Mumbai Main Warehouse",
  "location": "Mumbai",
  "capacity": 10000,
  "address": "Plot 123, MIDC Industrial Area, Andheri East, Mumbai - 400093",
  "contact_person": "Rajesh Kumar",
  "contact_phone": "+91-9876543210",
  "contact_email": "rajesh.kumar@warehouse.com",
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
  "detail": "Warehouse with id=999 not found"
}
```

### Business Rules

1. Returns warehouse even if `is_active=false` (archived warehouses are retrievable by ID)
2. Returns 404 if warehouse doesn't exist in database

---

## Get Warehouse by Code

Retrieve a specific warehouse by its unique code.

### Endpoint
```http
GET /api/v1/warehouses/code/{code}
```

### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `code` | string | ✅ Yes | Warehouse code |

### Example Request
```http
GET /api/v1/warehouses/code/WH-MUM-01
```

### Success Response

**Status Code**: `200 OK`

```json
{
  "id": 1,
  "code": "WH-MUM-01",
  "name": "Mumbai Main Warehouse",
  "location": "Mumbai",
  "capacity": 10000,
  "address": "Plot 123, MIDC Industrial Area, Andheri East, Mumbai - 400093",
  "contact_person": "Rajesh Kumar",
  "contact_phone": "+91-9876543210",
  "contact_email": "rajesh.kumar@warehouse.com",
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
  "detail": "Warehouse with code=INVALID-CODE not found"
}
```

### Business Rules

1. **Case Sensitivity**: Code search is case-sensitive
2. **Active Only**: Only returns active warehouses (archived warehouses not returned)
3. **Exact Match**: Must be exact code match (no partial matching)

---

## Update Warehouse

Update an existing warehouse's information.

### Endpoint
```http
PUT /api/v1/warehouses/{warehouse_id}
```

### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `warehouse_id` | integer | ✅ Yes | Unique warehouse identifier |

### Request Body

**All fields are optional** - only include fields you want to update.

```json
{
  "name": "Mumbai Central Warehouse",
  "capacity": 12000,
  "contact_phone": "+91-9876543211",
  "contact_email": "updated.email@warehouse.com"
}
```

### Field Validations

| Field | Type | Validation Rules |
|-------|------|------------------|
| `name` | string | Min: 1 char, Max: 200 chars |
| `location` | string | Min: 1 char, Max: 100 chars |
| `capacity` | integer | Must be > 0 |
| `address` | string | Max: 500 chars, can be null |
| `contact_person` | string | Max: 200 chars, can be null |
| `contact_phone` | string | Max: 20 chars, can be null |
| `contact_email` | string | Max: 100 chars, can be null |

**Note**: `code` field is **not updatable** (omitted from update schema)

### Success Response

**Status Code**: `200 OK`

```json
{
  "id": 1,
  "code": "WH-MUM-01",
  "name": "Mumbai Central Warehouse",
  "location": "Mumbai",
  "capacity": 12000,
  "address": "Plot 123, MIDC Industrial Area, Andheri East, Mumbai - 400093",
  "contact_person": "Rajesh Kumar",
  "contact_phone": "+91-9876543211",
  "contact_email": "updated.email@warehouse.com",
  "is_active": true,
  "status_desc": "active",
  "created_at": "2025-12-23T10:30:45.123456",
  "updated_at": "2025-12-23T16:45:30.321654"
}
```

### Error Responses

**Not Found** - `404 Not Found`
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
      "loc": ["body", "capacity"],
      "msg": "Input should be greater than 0",
      "input": 0
    }
  ]
}
```

### Business Rules

1. **Partial Update**: Only fields provided in request body are updated
2. **Code Immutable**: Cannot change warehouse code after creation
3. **Timestamps**: `updated_at` is automatically updated to current time
4. **Extra Fields**: Unknown fields in request body are rejected (422 error)

---

## Archive Warehouse

Archive a warehouse (soft delete). Archived warehouses are excluded from default listings.

### Endpoint
```http
PATCH /api/v1/warehouses/{warehouse_id}/archive
```

### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `warehouse_id` | integer | ✅ Yes | Unique warehouse identifier |

### Request Body
**No request body required**

### Example Request
```http
PATCH /api/v1/warehouses/1/archive
```

### Success Response

**Status Code**: `200 OK`

```json
{
  "id": 1,
  "code": "WH-MUM-01",
  "name": "Mumbai Main Warehouse",
  "location": "Mumbai",
  "capacity": 10000,
  "address": "Plot 123, MIDC Industrial Area, Andheri East, Mumbai - 400093",
  "contact_person": "Rajesh Kumar",
  "contact_phone": "+91-9876543210",
  "contact_email": "rajesh.kumar@warehouse.com",
  "is_active": false,
  "status_desc": "inactive",
  "created_at": "2025-12-23T10:30:45.123456",
  "updated_at": "2025-12-23T17:20:15.654321"
}
```

### Error Responses

**Not Found** - `404 Not Found`
```json
{
  "detail": "Warehouse with id=999 not found"
}
```

**Already Archived** - `404 Not Found`
```json
{
  "detail": "Warehouse with id=1 not found"
}
```

### Business Rules

1. **Status Change**: Sets `is_active=false` and `status_desc="inactive"`
2. **Idempotent**: Attempting to archive an already archived warehouse returns 404
3. **Not Permanent**: Archived warehouses can be reactivated
4. **Inventory Impact**: Does not affect existing inventory records in that warehouse

---

## Activate Warehouse

Reactivate an archived warehouse.

### Endpoint
```http
PATCH /api/v1/warehouses/{warehouse_id}/activate
```

### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `warehouse_id` | integer | ✅ Yes | Unique warehouse identifier |

### Request Body
**No request body required**

### Example Request
```http
PATCH /api/v1/warehouses/1/activate
```

### Success Response

**Status Code**: `200 OK`

```json
{
  "id": 1,
  "code": "WH-MUM-01",
  "name": "Mumbai Main Warehouse",
  "location": "Mumbai",
  "capacity": 10000,
  "address": "Plot 123, MIDC Industrial Area, Andheri East, Mumbai - 400093",
  "contact_person": "Rajesh Kumar",
  "contact_phone": "+91-9876543210",
  "contact_email": "rajesh.kumar@warehouse.com",
  "is_active": true,
  "status_desc": "active",
  "created_at": "2025-12-23T10:30:45.123456",
  "updated_at": "2025-12-23T17:30:45.987654"
}
```

### Error Responses

**Not Found** - `404 Not Found`
```json
{
  "detail": "Warehouse with id=999 not found"
}
```

**Already Active** - `422 Unprocessable Entity`
```json
{
  "detail": "Warehouse with id 1 is already active"
}
```

### Business Rules

1. **Status Change**: Sets `is_active=true` and `status_desc="active"`
2. **Already Active**: Returns 422 error if warehouse is already active
3. **Immediate Effect**: Warehouse becomes visible in default listings immediately

---

## Client-Side Validation Recommendations

Implement the following validations on the frontend before submitting requests:

### Create/Update Warehouse Form

```
Warehouse Code (Create only):
- Required
- Max length: 20 characters
- Pattern: Uppercase letters, numbers, hyphens recommended (e.g., WH-MUM-01)
- Format suggestion: WH-{CITY_CODE}-{NUMBER}

Name:
- Required
- Max length: 200 characters

Location (City):
- Required
- Max length: 100 characters
- Consider using a dropdown with Indian cities
- Examples: Mumbai, Delhi, Bangalore, Chennai, Kolkata

Capacity:
- Required
- Must be a positive integer
- Display with thousand separators: 10,000 units

Address:
- Optional
- Max length: 500 characters
- Multiline text area

Contact Person:
- Optional
- Max length: 200 characters

Contact Phone:
- Optional
- Max length: 20 characters
- Pattern: Indian phone format (+91-XXXXXXXXXX)
- Client-side formatting: Add country code automatically

Contact Email:
- Optional
- Max length: 100 characters
- Email format validation
```

### User Experience Tips

1. **Code Format**: Auto-format warehouse code to uppercase (WH-MUM-01)
2. **Location Dropdown**: Provide dropdown of major Indian cities for consistency
3. **Phone Formatting**: Auto-format phone numbers with +91 prefix
4. **Email Validation**: Validate email format before submission
5. **Archive Confirmation**: Show confirmation dialog with inventory count before archiving
6. **Capacity Display**: Show current utilization vs capacity (requires inventory data)

---

## Summary

### Key Points

- **7 endpoints** covering full CRUD operations
- **Soft delete** pattern (archive/activate instead of delete)
- **Code uniqueness** enforced across all warehouses
- **Pagination** support on list endpoint
- **Location filtering** available
- **Contact information** for warehouse management

### Common Use Cases

1. **Warehouse Directory**: GET /warehouses with pagination
2. **Warehouse Lookup by Code**: GET /warehouses/code/{code}
3. **Filter by City**: GET /warehouses?location=Mumbai
4. **Create New Warehouse**: POST /warehouses
5. **Update Capacity**: PUT /warehouses/{id} with capacity field
6. **Close Warehouse**: PATCH /warehouses/{id}/archive
7. **Reopen Warehouse**: PATCH /warehouses/{id}/activate

---

**Document Version**: 1.0.0  
**Last Updated**: December 23, 2025
