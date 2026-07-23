import express from 'express';
import path from 'path';
import cors from 'cors';
import { errorHandler } from './middleware/errorHandler';
import { notFound } from './middleware/notFound';
import authRoutes from './modules/auth/auth.routes';
import userRoutes from './modules/users/user.routes';
import productRoutes from './modules/products/product.routes';
import partyRoutes from './modules/parties/party.routes';
import rfqRoutes from './modules/rfqs/rfq.routes';
import quotationRoutes from './modules/quotations/quotation.routes';
import poRoutes from './modules/purchase-orders/po.routes';
import deliveryRoutes from './modules/deliveries/delivery.routes';
import challanRoutes from './modules/challans/challan.routes';
import invoiceRoutes from './modules/invoices/invoice.routes';
import paymentRoutes from './modules/payments/payment.routes';

const app = express();

app.use(cors({
  origin: [
    'http://localhost:5173',
    'http://localhost:3000',
    'http://localhost:8000',
    'http://localhost:5000',
    'http://147.79.67.221:8000',
    'http://147.79.67.221:5000',
    'http://localhost:7500',
  ],
}));
app.use(express.json());

app.use(express.static(path.join(__dirname, '..', 'public')));

app.get('/api', (_req, res) => {
  res.json({
    message: 'NOOR ERP API is running',
    version: '2.0.0',
    workflow: 'RFQ → Quotation → PO → Delivery → Challan → Invoice → Payment',
  });
});

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Auth & Users
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);

// Master Data
app.use('/api/products', productRoutes);
app.use('/api/parties', partyRoutes);

// Workflow Chain
app.use('/api/rfqs', rfqRoutes);
app.use('/api/quotations', quotationRoutes);
app.use('/api/purchase-orders', poRoutes);
app.use('/api/deliveries', deliveryRoutes);
app.use('/api/challans', challanRoutes);
app.use('/api/invoices', invoiceRoutes);
app.use('/api/payments', paymentRoutes);

// Admin
app.get('/admin', (_req, res) => { res.redirect('/admin/login.html'); });

app.use(notFound);
app.use(errorHandler);

export default app;
