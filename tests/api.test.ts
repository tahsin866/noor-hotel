import { initDB, initializeDatabase, getDb } from '../src/config/database';
import app from '../src/app';

beforeAll(async () => {
  process.env.DATABASE_PATH = ':memory:';
  process.env.JWT_SECRET = 'test-secret';
  await initDB();
  initializeDatabase();
});

afterAll(() => {
  const db = getDb();
  db.close();
});

import request from 'supertest';

let token: string;

describe('API Status', () => {
  it('should return API info with workflow', async () => {
    const res = await request(app).get('/api');
    expect(res.status).toBe(200);
    expect(res.body.workflow).toContain('RFQ');
    expect(res.body.workflow).toContain('Payment');
  });
});

describe('Auth', () => {
  const admin = { name: 'Test Admin', email: 'admin@test.com', password: 'password123', role: 'admin' };

  it('should register', async () => {
    const res = await request(app).post('/api/auth/register').send(admin);
    expect(res.status).toBe(201);
    token = res.body.data.token;
  });

  it('should login', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: admin.email, password: admin.password });
    expect(res.status).toBe(200);
  });
});

describe('Products', () => {
  it('should create a product', async () => {
    const res = await request(app).post('/api/products').set('Authorization', `Bearer ${token}`).send({ name: 'Test Item', code: 'TST-001', unit: 'pcs', unit_price: 1000, vat_rate: 15 });
    expect(res.status).toBe(201);
    expect(res.body.data.code).toBe('TST-001');
  });

  it('should list products', async () => {
    const res = await request(app).get('/api/products').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
  });
});

describe('Parties', () => {
  it('should create a party', async () => {
    const res = await request(app).post('/api/parties').set('Authorization', `Bearer ${token}`).send({ name: 'Test Supplier', type: 'supplier' });
    expect(res.status).toBe(201);
  });
});

describe('Full Workflow Chain', () => {
  let rfqId: number;
  let quotationId: number;
  let poId: number;
  let deliveryId: number;
  let challanId: number;
  let invoiceId: number;

  it('1. Create RFQ', async () => {
    const res = await request(app).post('/api/rfqs').set('Authorization', `Bearer ${token}`).send({
      party_id: 1, date: '2025-01-15',
      items: [{ product_id: 1, quantity: 10, unit_price: 0 }],
    });
    expect(res.status).toBe(201);
    rfqId = res.body.data.id;
  });

  it('2. Create Quotation from RFQ', async () => {
    const res = await request(app).post('/api/quotations').set('Authorization', `Bearer ${token}`).send({
      rfq_id: rfqId, party_id: 1, date: '2025-01-16',
      items: [{ product_id: 1, quantity: 10, unit_price: 5000, vat_rate: 15 }],
    });
    expect(res.status).toBe(201);
    quotationId = res.body.data.id;
    expect(res.body.data.total_amount).toBeGreaterThan(0);
  });

  it('3. Accept Quotation', async () => {
    const res = await request(app).patch(`/api/quotations/${quotationId}/status`).set('Authorization', `Bearer ${token}`).send({ status: 'accepted' });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('accepted');
  });

  it('4. Create PO from Quotation', async () => {
    const res = await request(app).post('/api/purchase-orders').set('Authorization', `Bearer ${token}`).send({
      quotation_id: quotationId, party_id: 1, date: '2025-01-17',
    });
    expect(res.status).toBe(201);
    poId = res.body.data.id;
    expect(res.body.data.items.length).toBeGreaterThan(0);
  });

  it('5. Create Delivery (split shipment)', async () => {
    const res = await request(app).post('/api/deliveries').set('Authorization', `Bearer ${token}`).send({
      po_id: poId, date: '2025-01-20',
      items: [{ po_item_id: 1, quantity: 5 }],
    });
    expect(res.status).toBe(201);
    deliveryId = res.body.data.id;
  });

  it('6. Create Challan from Delivery', async () => {
    const res = await request(app).post('/api/challans').set('Authorization', `Bearer ${token}`).send({
      delivery_id: deliveryId, date: '2025-01-20',
      items: [{ po_item_id: 1, quantity: 5 }],
    });
    expect(res.status).toBe(201);
    challanId = res.body.data.id;
  });

  it('7. Confirm Challan', async () => {
    const res = await request(app).patch(`/api/challans/${challanId}/status`).set('Authorization', `Bearer ${token}`).send({ status: 'confirmed' });
    expect(res.status).toBe(200);
  });

  it('8. Create Invoice from Challan', async () => {
    const res = await request(app).post('/api/invoices').set('Authorization', `Bearer ${token}`).send({
      party_id: 1, date: '2025-01-21', due_date: '2025-02-21',
      challan_ids: [challanId],
    });
    expect(res.status).toBe(201);
    invoiceId = res.body.data.id;
    expect(res.body.data.total_vat).toBeGreaterThan(0);
    expect(res.body.data.amount_due).toBe(res.body.data.total_amount);
  });

  it('9. Record Payment', async () => {
    const inv = await request(app).get(`/api/invoices/${invoiceId}`).set('Authorization', `Bearer ${token}`);
    const due = inv.body.data.amount_due;
    const res = await request(app).post('/api/payments').set('Authorization', `Bearer ${token}`).send({
      invoice_id: invoiceId, amount: due, method: 'bank_transfer', date: '2025-01-22',
    });
    expect(res.status).toBe(201);
    expect(res.body.data.amount).toBe(due);
  });

  it('10. Invoice should be fully paid', async () => {
    const res = await request(app).get(`/api/invoices/${invoiceId}`).set('Authorization', `Bearer ${token}`);
    expect(res.body.data.status).toBe('paid');
    expect(res.body.data.amount_due).toBe(0);
  });
});

describe('Validation Rules', () => {
  it('should reject PO without accepted quotation', async () => {
    const rfqRes = await request(app).post('/api/rfqs').set('Authorization', `Bearer ${token}`).send({
      party_id: 1, date: '2025-02-01', items: [{ product_id: 1, quantity: 5, unit_price: 0 }],
    });
    const quoteRes = await request(app).post('/api/quotations').set('Authorization', `Bearer ${token}`).send({
      rfq_id: rfqRes.body.data.id, party_id: 1, date: '2025-02-02',
      items: [{ product_id: 1, quantity: 5, unit_price: 5000, vat_rate: 15 }],
    });
    // Don't accept - try to create PO
    const poRes = await request(app).post('/api/purchase-orders').set('Authorization', `Bearer ${token}`).send({
      quotation_id: quoteRes.body.data.id, party_id: 1, date: '2025-02-03',
    });
    expect(poRes.status).toBe(400);
  });
});
