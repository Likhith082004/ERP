import { app } from './src/app.js';
import http from 'http';

async function runFullTestSuite() {
  const PORT = 5009;
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(PORT, resolve));
  console.log(`====================================================`);
  console.log(`  ERP BUSINESS RULES & INTEGRATION VALIDATION SUITE`);
  console.log(`====================================================`);
  console.log(`Server running on port ${PORT}\n`);

  let passCount = 0;
  let failCount = 0;

  const assert = (condition: boolean, testName: string, detail?: string) => {
    if (condition) {
      console.log(`  ✅ [PASS] ${testName} ${detail ? `(${detail})` : ''}`);
      passCount++;
    } else {
      console.error(`  ❌ [FAIL] ${testName} ${detail ? `(${detail})` : ''}`);
      failCount++;
    }
  };

  try {
    // 1. System Health
    const healthRes = await fetch(`http://localhost:${PORT}/api/health`);
    assert(healthRes.status === 200, 'Health Endpoint Status 200');

    // 2. Authentication & JWT Token
    const adminLoginRes = await fetch(`http://localhost:${PORT}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@erp.com', password: 'admin123' })
    });
    const adminLoginData: any = await adminLoginRes.json();
    assert(adminLoginRes.status === 200 && adminLoginData.user.role === 'ADMIN', 'Admin Login Success & JWT Signed');
    const adminToken = adminLoginData.token;

    const salesLoginRes = await fetch(`http://localhost:${PORT}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'sales@erp.com', password: 'sales123' })
    });
    const salesLoginData: any = await salesLoginRes.json();
    assert(salesLoginRes.status === 200 && salesLoginData.user.role === 'SALES', 'Sales Login Success');
    const salesToken = salesLoginData.token;

    const badLoginRes = await fetch(`http://localhost:${PORT}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@erp.com', password: 'wrongpassword' })
    });
    assert(badLoginRes.status === 401, 'Invalid Password Rejected (401)');

    // 3. Customer CRM & RBAC
    const createCustRes = await fetch(`http://localhost:${PORT}/api/customers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${salesToken}` },
      body: JSON.stringify({
        name: 'Apex Global Corp',
        company: 'Apex Industries',
        email: 'billing@apexglobal.com',
        phone: '+1 555-4433',
        status: 'LEAD'
      })
    });
    const createCustData: any = await createCustRes.json();
    assert(createCustRes.status === 201, 'Customer Creation (Sales Role Allowed)');
    const testCustomer = createCustData.customer;

    // Sales trying to delete customer -> Should be 403 Forbidden
    const salesDeleteRes = await fetch(`http://localhost:${PORT}/api/customers/${testCustomer.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${salesToken}` }
    });
    assert(salesDeleteRes.status === 403, 'RBAC Rule: Sales cannot delete customer (403 Forbidden)');

    // Add Followup Note
    const followupRes = await fetch(`http://localhost:${PORT}/api/customers/${testCustomer.id}/followups`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${salesToken}` },
      body: JSON.stringify({ note: 'Qualified lead during demo call' })
    });
    assert(followupRes.status === 201, 'Add Customer Follow-up Note');

    // 4. Inventory Product Master & Stock Movements
    const testSku = `SUITE-PROD-${Date.now()}`;
    const createProdRes = await fetch(`http://localhost:${PORT}/api/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        sku: testSku,
        name: 'Enterprise Router Gateway',
        description: 'Multi-WAN gigabit security router',
        price: 899.00,
        stockQuantity: 20,
        minStockLevel: 5
      })
    });
    const createProdData: any = await createProdRes.json();
    assert(createProdRes.status === 201, 'Product Master Creation');
    const testProduct = createProdData.product;

    // Duplicate SKU Rejection Test
    const dupSkuRes = await fetch(`http://localhost:${PORT}/api/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        sku: testSku,
        name: 'Duplicate Product',
        price: 100,
        stockQuantity: 5
      })
    });
    assert(dupSkuRes.status === 400, 'Duplicate SKU Rejection (400)');


    // Manual Stock Movement (OUT 5 units)
    const stockOutRes = await fetch(`http://localhost:${PORT}/api/products/${testProduct.id}/stock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ quantity: 5, type: 'OUT', reference: 'DEMO_DISPATCH', note: 'Test reduction' })
    });
    const stockOutData: any = await stockOutRes.json();
    assert(stockOutRes.status === 201 && stockOutData.product.stockQuantity === 15, 'Manual Stock Deduction OUT (20 -> 15)');

    // 5. Sales Challan Lifecycle & Atomic Transactions
    // Create Draft Challan requesting 3 units
    const draftRes = await fetch(`http://localhost:${PORT}/api/challans`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${salesToken}` },
      body: JSON.stringify({
        customerId: testCustomer.id,
        notes: 'Integration test order',
        items: [{ productId: testProduct.id, quantity: 3 }]
      })
    });
    const draftData: any = await draftRes.json();
    assert(draftRes.status === 201 && draftData.challan.status === 'DRAFT', 'Sales Challan Draft Created');
    const challan = draftData.challan;

    // Over-allocation test (Request 9999 units)
    await fetch(`http://localhost:${PORT}/api/challans/${challan.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${salesToken}` },
      body: JSON.stringify({
        customerId: testCustomer.id,
        items: [{ productId: testProduct.id, quantity: 9999 }]
      })
    });

    const confirmFailRes = await fetch(`http://localhost:${PORT}/api/challans/${challan.id}/confirm`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert(confirmFailRes.status === 400, 'Stock Validation: Over-allocation Confirmation Rejected (400)');

    // Re-set to valid 3 units & Confirm
    await fetch(`http://localhost:${PORT}/api/challans/${challan.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${salesToken}` },
      body: JSON.stringify({
        customerId: testCustomer.id,
        items: [{ productId: testProduct.id, quantity: 3 }]
      })
    });

    const confirmSuccessRes = await fetch(`http://localhost:${PORT}/api/challans/${challan.id}/confirm`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const confirmSuccessData: any = await confirmSuccessRes.json();
    assert(
      confirmSuccessRes.status === 200 &&
      confirmSuccessData.challan.status === 'CONFIRMED' &&
      confirmSuccessData.challan.items[0].product.stockQuantity === 12,
      'Atomic Confirmation: Stock Deducted (15 -> 12)'
    );

    // Cancel Confirmed Challan -> Stock Restoration
    const cancelRes = await fetch(`http://localhost:${PORT}/api/challans/${challan.id}/cancel`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert(cancelRes.status === 200, 'Challan Cancelled & Stock Restored');

    const getProdRes = await fetch(`http://localhost:${PORT}/api/products/${testProduct.id}`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const getProdData: any = await getProdRes.json();
    assert(getProdData.product.stockQuantity === 15, 'Verified Stock Restored Back to 15');

    // 6. Dashboard Analytics Endpoint
    const dashRes = await fetch(`http://localhost:${PORT}/api/dashboard/summary`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert(dashRes.status === 200, 'Dashboard Analytics Summary Endpoint 200 OK');

    console.log(`\n====================================================`);
    console.log(`  VALIDATION SUMMARY: ${passCount} PASSED, ${failCount} FAILED`);
    console.log(`====================================================\n`);

  } catch (err: any) {
    console.error('TEST RUNNER ERROR:', err.message);
  } finally {
    server.close();
  }
}

runFullTestSuite();
