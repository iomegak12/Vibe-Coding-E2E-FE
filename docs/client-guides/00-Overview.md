# Inventory Management System - API Overview

## Introduction

Welcome to the Inventory Management System API documentation. This system provides comprehensive REST APIs for managing inventory of electronic products across multiple warehouses in India.

This documentation is designed for frontend developers to integrate with the backend services seamlessly.

---

## Base Information

### Base URL
```
http://localhost:8000
```

**Production URL**: *To be provided*

### API Version
- **Current Version**: v1
- **API Prefix**: `/api/v1`

### Documentation URLs
- **Swagger UI**: `http://localhost:8000/api/docs`
- **ReDoc**: `http://localhost:8000/api/redoc`
- **OpenAPI Specification**: `http://localhost:8000/api/openapi.json`

---

## Authentication

### Current Status
**No authentication required** - All endpoints are currently open.

### Future Implementation
**JWT (JSON Web Token)** authentication will be implemented in future releases. Once enabled:
- Clients will need to obtain a JWT token through a login endpoint
- All API requests will require an `Authorization` header
- Header format: `Authorization: Bearer <token>`

**Recommendation**: Design your frontend application to support adding authentication headers easily when JWT is implemented.

---

## Common Concepts

### HTTP Methods

| Method | Purpose | Idempotent |
|--------|---------|------------|
| `GET` | Retrieve resource(s) | Yes |
| `POST` | Create new resource | No |
| `PUT` | Update entire resource | Yes |
| `PATCH` | Partial update or status change | Yes |
| `DELETE` | *Not used - we use soft deletes via PATCH* | - |

### Soft Delete Pattern

This API uses **soft deletes** instead of permanent deletion:
- Resources are marked as inactive rather than removed from database
- Archived/inactive resources are excluded from default listings
- Use `include_inactive=true` query parameter to retrieve archived resources
- Endpoints: `PATCH /{resource_id}/archive` and `PATCH /{resource_id}/activate`

### Status Fields

Every resource includes these status fields:

```json
{
  "is_active": true,
  "status_desc": "active"
}
```

**Possible Values for `status_desc`**:
- `"active"` - Resource is active and available
- `"inactive"` - Resource has been archived/soft-deleted
- `"archived"` - Same as inactive (used interchangeably)

---

## Pagination

### Query Parameters

All list endpoints support pagination:

| Parameter | Type | Default | Validation | Description |
|-----------|------|---------|------------|-------------|
| `skip` | integer | 0 | >= 0 | Number of records to skip |
| `limit` | integer | 100 | 1-1000 | Maximum records to return |

### Example Request
```
GET /api/v1/products?skip=0&limit=20
```

### Response Structure
List endpoints return an array of resources (not a paginated wrapper object):

```json
[
  { "id": 1, "name": "Product 1", ... },
  { "id": 2, "name": "Product 2", ... }
]
```

**Client-side Pagination Logic**:
- If the response contains fewer items than `limit`, you've reached the last page
- To fetch the next page, increment `skip` by `limit`
- Example: Page 1: `skip=0&limit=20`, Page 2: `skip=20&limit=20`, Page 3: `skip=40&limit=20`

---

## Filtering

### Include Inactive Resources

Most GET endpoints support an `include_inactive` query parameter:

```
GET /api/v1/products?include_inactive=true
```

- **Default**: `false` (only active resources returned)
- **Type**: boolean
- **Values**: `true`, `false`

### Category/Type Filtering

Resource-specific filters are available on certain endpoints. Refer to individual API documentation for details.

---

## Date/Time Format

### ISO 8601 Format

All timestamps are returned in **ISO 8601** format:

```json
{
  "created_at": "2025-12-23T10:30:45.123456",
  "updated_at": "2025-12-23T14:22:18.654321"
}
```

**Format**: `YYYY-MM-DDTHH:MM:SS.ffffff`

**Frontend Handling**:
- JavaScript: Use `new Date(timestamp)` to parse
- Display formatting should be done client-side based on user locale

---

## Common Response Fields

All resources include these standard fields:

```json
{
  "id": 1,
  "is_active": true,
  "status_desc": "active",
  "created_at": "2025-12-23T10:30:45.123456",
  "updated_at": "2025-12-23T14:22:18.654321"
}
```

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | Unique identifier (auto-generated) |
| `is_active` | boolean | Active status flag |
| `status_desc` | string | Human-readable status (`active`, `inactive`, `archived`) |
| `created_at` | string | Resource creation timestamp (ISO 8601) |
| `updated_at` | string | Last modification timestamp (ISO 8601) |

---

## Request/Response Content Type

### Headers

**Request Headers**:
```
Content-Type: application/json
Accept: application/json
```

**Response Headers**:
```
Content-Type: application/json
```

All request bodies must be valid JSON. All responses are returned as JSON.

---

## Feature Modules

The API is organized into the following feature modules:

### 1. Products API
- Create, read, update, archive products
- Filter by category
- Search by SKU
- **Documentation**: `01-Products-API.md`

### 2. Warehouses API
- Manage warehouse locations
- CRUD operations for warehouses
- Filter by location
- **Documentation**: `02-Warehouses-API.md`

### 3. Inventory API
- Track product stock levels across warehouses
- Adjust inventory quantities
- Low stock alerts
- **Documentation**: `03-Inventory-API.md`

### 4. Transactions API
- Stock-in (receive products)
- Stock-out (ship products)
- Stock transfer (between warehouses)
- Stock adjustment (corrections)
- Transaction history
- **Documentation**: `04-Transactions-API.md`

### 5. Reports & Analytics API
- Stock level reports
- Low stock alerts
- Inventory valuation
- Warehouse utilization
- Product availability
- **Documentation**: `05-Reports-API.md`

---

## Error Handling

All error responses follow a consistent structure. Detailed information is available in:
- **Documentation**: `06-Error-Handling.md`

### Quick Reference

| Status Code | Meaning | When It Occurs |
|-------------|---------|----------------|
| 200 | OK | Successful GET/PUT/PATCH |
| 201 | Created | Successful POST |
| 400 | Bad Request | Invalid request format |
| 404 | Not Found | Resource doesn't exist or is archived |
| 409 | Conflict | Duplicate resource (e.g., SKU already exists) |
| 422 | Unprocessable Entity | Validation error or business rule violation |
| 500 | Internal Server Error | Server-side error |

---

## Data Models Reference

Complete schema definitions for all request/response models are available in:
- **Documentation**: `07-Data-Models.md`

---

## Health Check

### Endpoint
```
GET /health
```

### Response
```json
{
  "status": "healthy",
  "service": "Inventory Management System",
  "version": "0.1.0",
  "environment": "development"
}
```

Use this endpoint to verify API availability and monitor service health.

---

## Getting Started

### Recommended Reading Order

1. **00-Overview.md** (this document) - Understand common concepts
2. **06-Error-Handling.md** - Learn error response structures
3. **07-Data-Models.md** - Review data schemas
4. **01-Products-API.md** → **05-Reports-API.md** - Feature-specific APIs

### Quick Start Example

**Create a Product**:
```http
POST /api/v1/products
Content-Type: application/json

{
  "sku": "ELEC-001",
  "name": "Smartphone X1",
  "description": "Latest model smartphone",
  "category": "Electronics",
  "price": 25000.00,
  "cost": 18000.00,
  "minimum_stock_level": 10,
  "supplier_name": "Tech Supplies Ltd"
}
```

**List Products**:
```http
GET /api/v1/products?skip=0&limit=20
```

---

## Support & Feedback

For questions, issues, or feedback regarding this API:
- **Backend Team**: [Contact Information]
- **API Issues**: [Issue Tracker URL]

---

**Document Version**: 1.0.0  
**Last Updated**: December 23, 2025  
**API Version**: v1
