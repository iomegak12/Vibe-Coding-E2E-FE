# Error Handling Guide

## Overview

This guide covers all error responses, HTTP status codes, and error handling patterns used across the Inventory Management API. Understanding these patterns will help you build robust client applications with proper error handling and user feedback.

**All API endpoints** follow these standardized error response patterns.

---

## HTTP Status Codes

The API uses standard HTTP status codes to indicate the success or failure of requests.

### Success Codes

| Code | Name | Description | When Used |
|------|------|-------------|-----------|
| **200** | OK | Request successful, returning data | GET requests, DELETE operations |
| **201** | Created | Resource created successfully | POST requests creating new resources |

### Client Error Codes (4xx)

| Code | Name | Description | When Used |
|------|------|-------------|-----------|
| **400** | Bad Request | Invalid request format or syntax | Malformed JSON, invalid data types |
| **404** | Not Found | Resource doesn't exist | GET/PUT/DELETE with invalid ID |
| **409** | Conflict | Unique constraint violation | Duplicate SKU, duplicate warehouse code |
| **422** | Unprocessable Entity | Business logic validation failed | Insufficient stock, invalid references, field validation errors |

### Server Error Codes (5xx)

| Code | Name | Description | When Used |
|------|------|-------------|-----------|
| **500** | Internal Server Error | Unexpected server error | Database errors, unhandled exceptions |

---

## Error Response Format

All error responses follow a consistent JSON structure for easy parsing.

### Standard Error Response

```json
{
  "detail": "Error message description"
}
```

**Field Description**:
- `detail`: Human-readable error message explaining what went wrong

### Validation Error Response (422)

When field validation fails (Pydantic validation), the response includes detailed field-level errors:

```json
{
  "detail": [
    {
      "loc": ["body", "price"],
      "msg": "ensure this value is greater than 0",
      "type": "value_error.number.not_gt",
      "ctx": {"limit_value": 0}
    },
    {
      "loc": ["body", "sku"],
      "msg": "field required",
      "type": "value_error.missing"
    }
  ]
}
```

**Validation Error Fields**:
- `loc`: Array indicating error location (`["body", "field_name"]`)
- `msg`: Human-readable validation message
- `type`: Error type identifier (e.g., `value_error.missing`, `type_error.integer`)
- `ctx` (optional): Additional context (e.g., limit values)

---

## Common Error Scenarios by Module

### Products API Errors

#### 404 Not Found
**Scenario**: Product with given ID doesn't exist

```json
{
  "detail": "Product with ID 999 not found"
}
```

**When This Occurs**:
- `GET /products/{id}` - Invalid product ID
- `PUT /products/{id}` - Updating non-existent product
- `POST /products/activate/{id}` - Activating non-existent product

**Client Handling**:
- Show "Product not found" message
- Redirect to products list
- Remove from cache if locally stored

---

#### 404 Not Found (by SKU)
**Scenario**: Product with given SKU doesn't exist

```json
{
  "detail": "Product with SKU 'INVALID-SKU' not found"
}
```

**When This Occurs**:
- `GET /products/sku/{sku}` - Invalid SKU

**Client Handling**:
- Show "Invalid SKU" message
- Clear SKU search input
- Suggest similar SKUs if available

---

#### 409 Conflict
**Scenario**: Duplicate SKU when creating product

```json
{
  "detail": "Product with SKU 'ELEC-001' already exists"
}
```

**When This Occurs**:
- `POST /products` - SKU already in use

**Client Handling**:
- Highlight SKU field in red
- Show "SKU already exists" error near field
- Suggest auto-generating unique SKU (e.g., ELEC-001-2)
- Provide link to existing product

---

#### 422 Validation Error
**Scenario**: Invalid product data

```json
{
  "detail": [
    {
      "loc": ["body", "price"],
      "msg": "ensure this value is greater than 0",
      "type": "value_error.number.not_gt"
    }
  ]
}
```

**Common Validation Failures**:
1. **Price/Cost ≤ 0**: Must be positive numbers
2. **SKU too long**: Max 50 characters
3. **Missing required fields**: name, sku, price, cost
4. **Invalid data types**: String for price, negative numbers

**Client Handling**:
- Parse `loc` array to identify field
- Display `msg` next to respective field
- Highlight invalid fields in red
- Prevent form submission until fixed

---

### Warehouses API Errors

#### 404 Not Found
**Scenario**: Warehouse with given ID doesn't exist

```json
{
  "detail": "Warehouse with ID 999 not found"
}
```

**When This Occurs**:
- `GET /warehouses/{id}` - Invalid warehouse ID
- `PUT /warehouses/{id}` - Updating non-existent warehouse

**Client Handling**:
- Show "Warehouse not found" message
- Redirect to warehouses list

---

#### 409 Conflict
**Scenario**: Duplicate warehouse code

```json
{
  "detail": "Warehouse with code 'WH-MUM-01' already exists"
}
```

**When This Occurs**:
- `POST /warehouses` - Code already in use

**Client Handling**:
- Highlight code field
- Show "Code already exists" error
- Suggest incrementing code (WH-MUM-01 → WH-MUM-02)

---

#### 422 Validation Error
**Common Failures**:
1. **Code too long**: Max 20 characters
2. **Capacity ≤ 0**: Must be positive
3. **Missing fields**: name, code, location, capacity

```json
{
  "detail": [
    {
      "loc": ["body", "capacity"],
      "msg": "ensure this value is greater than 0",
      "type": "value_error.number.not_gt"
    }
  ]
}
```

---

### Inventory API Errors

#### 404 Not Found
**Scenario**: Inventory record doesn't exist

```json
{
  "detail": "Inventory item with ID 999 not found"
}
```

**When This Occurs**:
- `GET /inventory/{id}` - Invalid inventory ID
- `PUT /inventory/{id}` - Updating non-existent record

---

#### 404 Not Found (Product-Warehouse Combination)
**Scenario**: No inventory for specific product-warehouse pair

```json
{
  "detail": "Inventory not found for product ID 5 in warehouse ID 3"
}
```

**When This Occurs**:
- `GET /inventory/product/{product_id}/warehouse/{warehouse_id}` - No stock record

**Client Handling**:
- Show "No inventory record" message
- Offer to create initial stock via Stock-In transaction

---

#### 422 Foreign Key Validation
**Scenario 1**: Invalid product_id

```json
{
  "detail": "Product with ID 999 does not exist"
}
```

**Scenario 2**: Invalid warehouse_id

```json
{
  "detail": "Warehouse with ID 999 does not exist"
}
```

**When This Occurs**:
- `POST /inventory` - Creating inventory with non-existent product/warehouse
- `PUT /inventory/{id}` - Updating with invalid references

**Client Handling**:
- Use dropdowns with validated product/warehouse lists
- Disable manual ID entry
- Refresh dropdown data if validation fails
- Show "Product/Warehouse no longer exists" message

---

#### 409 Conflict
**Scenario**: Duplicate product-warehouse combination

```json
{
  "detail": "Inventory already exists for this product-warehouse combination"
}
```

**When This Occurs**:
- `POST /inventory` - Attempting to create duplicate record

**Client Handling**:
- Show "Inventory already exists" message
- Provide link to existing inventory record
- Offer to update existing record instead

---

#### 422 Validation Error
**Common Failures**:
1. **Negative quantity**: Must be ≥ 0
2. **Negative minimum_stock_level**: Must be ≥ 0

```json
{
  "detail": [
    {
      "loc": ["body", "quantity"],
      "msg": "ensure this value is greater than or equal to 0",
      "type": "value_error.number.not_ge"
    }
  ]
}
```

---

### Transactions API Errors

#### 404 Not Found
**Scenario**: Transaction doesn't exist

```json
{
  "detail": "Transaction with ID 999 not found"
}
```

**When This Occurs**:
- `GET /transactions/{id}` - Invalid transaction ID

---

#### 404 Product Not Found
**Scenario**: Product doesn't exist

```json
{
  "detail": "Product with ID 999 not found"
}
```

**When This Occurs**:
- All transaction endpoints (stock-in, stock-out, transfer, adjustment)

**Client Handling**:
- Use product dropdown with validation
- Show "Product no longer exists" if deleted after form load

---

#### 404 Warehouse Not Found
**Scenario**: Warehouse doesn't exist

```json
{
  "detail": "Warehouse with ID 999 not found"
}
```

**When This Occurs**:
- All transaction endpoints

**Client Handling**:
- Use warehouse dropdown with validation
- Refresh warehouse list if validation fails

---

#### 422 No Inventory Found (Stock-Out)
**Scenario**: Attempting to remove stock from product that has no inventory record

```json
{
  "detail": "No inventory found for product ID 5 in warehouse ID 3"
}
```

**When This Occurs**:
- `POST /transactions/stock-out` - Product never stocked at warehouse

**Client Handling**:
- Show "No inventory exists" message
- Suggest checking product-warehouse combination
- Offer to view available warehouses for product

---

#### 422 Insufficient Stock (Stock-Out)
**Scenario**: Attempting to remove more stock than available

```json
{
  "detail": "Insufficient stock. Available: 10, Requested: 50"
}
```

**When This Occurs**:
- `POST /transactions/stock-out` - Requested quantity > current quantity

**Client Handling**:
- Show "Insufficient stock" error prominently
- Display current available quantity
- Auto-adjust quantity field to maximum available
- Suggest alternative warehouses with stock

**Example UI**:
```
❌ Cannot remove 50 units
   Only 10 units available in stock

Current Stock: 10 units
Requested: 50 units
Maximum Allowed: 10 units

[Auto-fill Max] button
```

---

#### 422 Same Warehouse Transfer
**Scenario**: Transfer source and destination are the same

```json
{
  "detail": "Source and destination warehouses cannot be the same"
}
```

**When This Occurs**:
- `POST /transactions/transfer` - from_warehouse_id == to_warehouse_id

**Client Handling**:
- Validate on client side before submission
- Disable same warehouse selection in dropdowns
- Show error if somehow selected

---

#### 422 Validation Errors
**Common Failures**:

**1. Missing required fields**:
```json
{
  "detail": [
    {
      "loc": ["body", "reference_number"],
      "msg": "field required",
      "type": "value_error.missing"
    }
  ]
}
```

**2. Invalid quantity (must be > 0)**:
```json
{
  "detail": [
    {
      "loc": ["body", "quantity"],
      "msg": "ensure this value is greater than 0",
      "type": "value_error.number.not_gt"
    }
  ]
}
```

**3. Missing reason (Adjustment)**:
```json
{
  "detail": [
    {
      "loc": ["body", "reason"],
      "msg": "field required",
      "type": "value_error.missing"
    }
  ]
}
```

**Required Fields by Transaction Type**:

| Transaction Type | Required Fields |
|------------------|-----------------|
| Stock-In | product_id, warehouse_id, quantity, reference_number |
| Stock-Out | product_id, warehouse_id, quantity, reference_number |
| Transfer | product_id, from_warehouse_id, to_warehouse_id, quantity, reference_number |
| Adjustment | product_id, warehouse_id, quantity, reason |

---

### Reports API Errors

Reports endpoints are **read-only** and generally have fewer errors.

#### 404 Product Not Found
**Scenario**: Filtering by non-existent product

```json
{
  "detail": "Product with ID 999 not found"
}
```

**When This Occurs**:
- Any report endpoint with `?product_id=999`

---

#### 404 Warehouse Not Found
**Scenario**: Filtering by non-existent warehouse

```json
{
  "detail": "Warehouse with ID 999 not found"
}
```

**When This Occurs**:
- Any report endpoint with `?warehouse_id=999`

---

#### Empty Results (Not an Error)
**Scenario**: Query returns no data

**Status**: `200 OK`
```json
[]
```

**When This Occurs**:
- Low stock alerts with no low stock items
- Reports for warehouses with no inventory

**Client Handling**:
- Show "No data available" message
- Display empty state with helpful suggestions
- Don't treat as error condition

---

## Client-Side Error Handling Patterns

### Basic Error Handler

```javascript
async function handleApiCall(endpoint, options = {}) {
  try {
    const response = await fetch(endpoint, options);
    
    if (!response.ok) {
      const errorData = await response.json();
      
      switch (response.status) {
        case 400:
          showError('Invalid request format');
          break;
        case 404:
          showError(errorData.detail || 'Resource not found');
          break;
        case 409:
          showConflictError(errorData.detail);
          break;
        case 422:
          handleValidationErrors(errorData.detail);
          break;
        case 500:
          showError('Server error. Please try again later.');
          break;
        default:
          showError('An unexpected error occurred');
      }
      
      return null;
    }
    
    return await response.json();
    
  } catch (error) {
    console.error('API Error:', error);
    showError('Network error. Please check your connection.');
    return null;
  }
}
```

### Validation Error Handler

```javascript
function handleValidationErrors(errors) {
  // errors is array of validation error objects
  if (Array.isArray(errors)) {
    errors.forEach(error => {
      // error.loc is like ["body", "price"]
      const fieldName = error.loc[error.loc.length - 1];
      const message = error.msg;
      
      // Find form field and show error
      const field = document.querySelector(`[name="${fieldName}"]`);
      if (field) {
        showFieldError(field, message);
      }
    });
  } else {
    // Single error message
    showError(errors.detail || errors);
  }
}

function showFieldError(field, message) {
  // Add error class to field
  field.classList.add('error');
  
  // Create or update error message
  let errorEl = field.nextElementSibling;
  if (!errorEl || !errorEl.classList.contains('field-error')) {
    errorEl = document.createElement('span');
    errorEl.classList.add('field-error');
    field.parentNode.insertBefore(errorEl, field.nextSibling);
  }
  errorEl.textContent = message;
}
```

### Insufficient Stock Handler

```javascript
function handleInsufficientStock(errorMessage) {
  // Parse: "Insufficient stock. Available: 10, Requested: 50"
  const match = errorMessage.match(/Available: (\d+), Requested: (\d+)/);
  
  if (match) {
    const available = parseInt(match[1]);
    const requested = parseInt(match[2]);
    
    // Show custom error with helpful actions
    showInsufficientStockDialog({
      available,
      requested,
      actions: [
        { label: 'Use Maximum Available', action: () => setQuantity(available) },
        { label: 'Check Other Warehouses', action: () => showAlternativeWarehouses() },
        { label: 'Cancel', action: () => closeDialog() }
      ]
    });
  }
}
```

### Conflict Error Handler

```javascript
function handleConflictError(errorMessage) {
  // Extract SKU/Code from error message
  const skuMatch = errorMessage.match(/SKU '([^']+)'/);
  const codeMatch = errorMessage.match(/code '([^']+)'/);
  
  if (skuMatch) {
    const existingSku = skuMatch[1];
    showConflictDialog({
      message: `SKU "${existingSku}" already exists`,
      actions: [
        { label: 'View Existing Product', action: () => viewProduct(existingSku) },
        { label: 'Generate New SKU', action: () => generateUniqueSku(existingSku) },
        { label: 'Edit SKU', action: () => focusField('sku') }
      ]
    });
  }
}
```

---

## Form Validation Best Practices

### Client-Side Pre-Validation

**Validate BEFORE sending to API** to reduce unnecessary requests:

```javascript
function validateProductForm(data) {
  const errors = [];
  
  // Required fields
  if (!data.name || data.name.trim() === '') {
    errors.push({ field: 'name', message: 'Product name is required' });
  }
  
  if (!data.sku || data.sku.trim() === '') {
    errors.push({ field: 'sku', message: 'SKU is required' });
  }
  
  // SKU length
  if (data.sku && data.sku.length > 50) {
    errors.push({ field: 'sku', message: 'SKU must be 50 characters or less' });
  }
  
  // Positive numbers
  if (data.price <= 0) {
    errors.push({ field: 'price', message: 'Price must be greater than 0' });
  }
  
  if (data.cost <= 0) {
    errors.push({ field: 'cost', message: 'Cost must be greater than 0' });
  }
  
  return errors;
}
```

### Real-Time Validation

```javascript
// Validate as user types
document.querySelector('[name="price"]').addEventListener('input', (e) => {
  const value = parseFloat(e.target.value);
  
  if (isNaN(value) || value <= 0) {
    showFieldError(e.target, 'Price must be greater than 0');
  } else {
    clearFieldError(e.target);
  }
});
```

---

## Error Display Recommendations

### Toast Notifications
**Use for**:
- Success messages
- Non-critical errors
- Temporary feedback

**Examples**:
- ✅ "Product created successfully"
- ❌ "Failed to delete product"
- ⚠️ "Network error. Retrying..."

### Inline Field Errors
**Use for**:
- Validation errors (422)
- Field-specific issues

**Display**:
- Red border on invalid field
- Error message below field
- Clear on field change

### Modal Dialogs
**Use for**:
- Critical errors requiring action
- Conflict resolution
- Insufficient stock errors

**Examples**:
- "Insufficient stock. Available: 10"
- "SKU already exists. View product or change SKU?"

### Banner Messages
**Use for**:
- Global errors
- Server errors (500)
- Network connectivity issues

**Examples**:
- "Server error. Please try again later."
- "You are offline. Changes will sync when online."

---

## HTTP Status Code Reference Summary

| Status | Meaning | User Action | Retry? |
|--------|---------|-------------|--------|
| **200** | Success | None | N/A |
| **201** | Created | None | N/A |
| **400** | Bad Request | Fix request format | No |
| **404** | Not Found | Check ID/SKU/Code | No |
| **409** | Conflict | Change unique field | No |
| **422** | Validation Failed | Fix validation errors | No |
| **500** | Server Error | Contact support | Yes (after delay) |

---

## Common Error Messages Reference

### Products

| Error | Status | Cause | Solution |
|-------|--------|-------|----------|
| Product with ID X not found | 404 | Invalid product_id | Verify ID, refresh product list |
| Product with SKU 'X' already exists | 409 | Duplicate SKU | Change SKU to unique value |
| Product with SKU 'X' not found | 404 | Invalid SKU | Verify SKU spelling |
| ensure this value is greater than 0 | 422 | price or cost ≤ 0 | Enter positive number |

### Warehouses

| Error | Status | Cause | Solution |
|-------|--------|-------|----------|
| Warehouse with ID X not found | 404 | Invalid warehouse_id | Verify ID, refresh warehouse list |
| Warehouse with code 'X' already exists | 409 | Duplicate code | Change code to unique value |
| ensure this value is greater than 0 | 422 | capacity ≤ 0 | Enter positive capacity |

### Inventory

| Error | Status | Cause | Solution |
|-------|--------|-------|----------|
| Inventory item with ID X not found | 404 | Invalid inventory_id | Verify ID |
| Product with ID X does not exist | 422 | Invalid product_id | Select valid product |
| Warehouse with ID X does not exist | 422 | Invalid warehouse_id | Select valid warehouse |
| Inventory already exists for this product-warehouse combination | 409 | Duplicate record | Update existing record |

### Transactions

| Error | Status | Cause | Solution |
|-------|--------|-------|----------|
| Transaction with ID X not found | 404 | Invalid transaction_id | Verify ID |
| No inventory found for product ID X in warehouse ID Y | 422 | No stock record | Create initial stock via Stock-In |
| Insufficient stock. Available: X, Requested: Y | 422 | Quantity > available | Reduce quantity or check other warehouses |
| Source and destination warehouses cannot be the same | 422 | Same warehouse transfer | Select different destination |
| field required | 422 | Missing required field | Fill all required fields |

### Reports

| Error | Status | Cause | Solution |
|-------|--------|-------|----------|
| Product with ID X not found | 404 | Invalid product_id filter | Verify product_id parameter |
| Warehouse with ID X not found | 404 | Invalid warehouse_id filter | Verify warehouse_id parameter |

---

## Testing Error Handling

### Recommended Test Scenarios

1. **404 Errors**:
   - Try to access product with ID 99999
   - Try to access warehouse with ID 99999
   - Search for SKU that doesn't exist

2. **409 Conflicts**:
   - Create product with existing SKU
   - Create warehouse with existing code
   - Create duplicate inventory record

3. **422 Validation**:
   - Submit product with price = 0
   - Submit warehouse with capacity = -10
   - Submit stock-out with quantity > available
   - Submit transfer with same source and destination

4. **Network Errors**:
   - Disconnect network and submit form
   - Simulate timeout
   - Test retry logic

---

**Document Version**: 1.0.0  
**Last Updated**: December 23, 2025
