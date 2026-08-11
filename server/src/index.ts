import cors from 'cors';
import express from 'express';
import { z } from 'zod';
import { env } from './config/env.js';
import { challans, customers, productMovements, products, users } from './data/seed.js';
import { requireAuth, requireRole } from './middleware/auth.js';
import type { AuthRequest } from './middleware/auth.js';
import { comparePassword, signToken } from './utils/auth.js';
import { buildChallanNumber, validateChallanStock } from './utils/stock.js';

const app = express();
app.use(cors());
app.use(express.json());

const authSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6)
});

const customerSchema = z.object({
  name: z.string().min(2),
  mobile: z.string().min(8),
  email: z.string().email(),
  businessName: z.string().min(2),
  gstNumber: z.string().optional().or(z.literal('')),
  customerType: z.enum(['Retail', 'Wholesale', 'Distributor']),
  address: z.string().min(5),
  status: z.enum(['Lead', 'Active', 'Inactive']),
  followUpDate: z.string(),
  notes: z.string().optional().default('')
});

const productSchema = z.object({
  name: z.string().min(2),
  sku: z.string().min(2),
  category: z.string().min(2),
  unitPrice: z.number().min(0),
  currentStock: z.number().min(0),
  minimumStockAlert: z.number().min(0),
  location: z.string().min(2)
});

const stockAdjustmentSchema = z.object({
  quantity: z.number().int().positive(),
  type: z.enum(['IN', 'OUT']),
  reason: z.string().min(2).max(200).default('Manual stock adjustment')
});

const challanItemSchema = z.object({
  productId: z.number().int().positive(),
  quantity: z.number().int().positive()
});

const challanSchema = z.object({
  customerId: z.number().int().positive(),
  status: z.enum(['Draft', 'Confirmed', 'Cancelled']).default('Draft'),
  items: z.array(challanItemSchema).min(1)
});

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.post('/api/auth/login', (req, res) => {
  const parsed = authSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: 'Invalid login payload.', errors: parsed.error.issues });
  }

  const { email, password } = parsed.data;
  const user = users.find((entry) => entry.email.toLowerCase() === email.toLowerCase());

  if (!user || !comparePassword(password, user.password)) {
    return res.status(401).json({ message: 'Invalid email or password.' });
  }

  const token = signToken({ id: user.id, email: user.email, role: user.role });
  return res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});

app.get('/api/customers', requireAuth, requireRole('Admin', 'Sales', 'Accounts'), (req: AuthRequest, res) => {
  const { q, status } = req.query;
  const query = String(q ?? '').trim().toLowerCase();
  const statusFilter = String(status ?? '').trim();

  const filtered = customers.filter((customer) => {
    const matchesQuery = !query || [customer.name, customer.email, customer.businessName, customer.mobile, customer.address].join(' ').toLowerCase().includes(query);
    const matchesStatus = !statusFilter || customer.status === statusFilter;
    return matchesQuery && matchesStatus;
  });

  return res.json(filtered);
});

app.get('/api/customers/:id', requireAuth, requireRole('Admin', 'Sales', 'Accounts'), (req, res) => {
  const customerId = Number(req.params.id);
  const customer = customers.find((entry) => entry.id === customerId);

  if (!customer) {
    return res.status(404).json({ message: 'Customer not found.' });
  }

  return res.json(customer);
});

app.post('/api/customers/:id/follow-up', requireAuth, requireRole('Admin', 'Sales'), (req, res) => {
  const customerId = Number(req.params.id);
  const customer = customers.find((entry) => entry.id === customerId);

  if (!customer) {
    return res.status(404).json({ message: 'Customer not found.' });
  }

  const noteText = String(req.body?.notes ?? '').trim();
  if (!noteText) {
    return res.status(400).json({ message: 'Follow-up note is required.' });
  }

  const timestamp = new Date().toISOString();
  customer.notes = customer.notes
    ? `${customer.notes}\n${timestamp} - ${noteText}`
    : `${timestamp} - ${noteText}`;

  customer.followUpDate = new Date().toISOString().slice(0, 10);
  return res.json(customer);
});

app.post('/api/customers', requireAuth, requireRole('Admin', 'Sales'), (req, res) => {
  const parsed = customerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: 'Invalid customer payload.', errors: parsed.error.issues });
  }

  const nextId = customers.length ? Math.max(...customers.map((c) => c.id)) + 1 : 1;
  const newCustomer = { id: nextId, ...parsed.data };
  customers.push(newCustomer);
  return res.status(201).json(newCustomer);
});

app.put('/api/customers/:id', requireAuth, requireRole('Admin', 'Sales'), (req, res) => {
  const customerId = Number(req.params.id);
  const index = customers.findIndex((customer) => customer.id === customerId);
  if (index === -1) {
    return res.status(404).json({ message: 'Customer not found.' });
  }

  const parsed = customerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: 'Invalid customer payload.', errors: parsed.error.issues });
  }

  customers[index] = { id: customerId, ...parsed.data };
  return res.json(customers[index]);
});

app.get('/api/products', requireAuth, requireRole('Admin', 'Sales', 'Warehouse', 'Accounts'), (req, res) => {
  const { q, category } = req.query;
  const query = String(q ?? '').trim().toLowerCase();
  const categoryFilter = String(category ?? '').trim();

  const filtered = products.filter((product) => {
    const matchesQuery = !query || [product.name, product.sku, product.category, product.location].join(' ').toLowerCase().includes(query);
    const matchesCategory = !categoryFilter || product.category.toLowerCase() === categoryFilter.toLowerCase();
    return matchesQuery && matchesCategory;
  });

  return res.json(filtered);
});

app.get('/api/products/:id', requireAuth, requireRole('Admin', 'Sales', 'Warehouse', 'Accounts'), (req, res) => {
  const productId = Number(req.params.id);
  const product = products.find((entry) => entry.id === productId);

  if (!product) {
    return res.status(404).json({ message: 'Product not found.' });
  }

  return res.json(product);
});

app.post('/api/products', requireAuth, requireRole('Admin', 'Warehouse'), (req, res) => {
  const parsed = productSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: 'Invalid product payload.', errors: parsed.error.issues });
  }

  const nextId = products.length ? Math.max(...products.map((p) => p.id)) + 1 : 1;
  const newProduct = { id: nextId, ...parsed.data };
  products.push(newProduct);
  return res.status(201).json(newProduct);
});

app.put('/api/products/:id', requireAuth, requireRole('Admin', 'Warehouse'), (req, res) => {
  const productId = Number(req.params.id);
  const index = products.findIndex((product) => product.id === productId);
  if (index === -1) {
    return res.status(404).json({ message: 'Product not found.' });
  }

  const parsed = productSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: 'Invalid product payload.', errors: parsed.error.issues });
  }

  products[index] = { id: productId, ...parsed.data };
  return res.json(products[index]);
});

app.get('/api/products/:id/movements', requireAuth, requireRole('Admin', 'Warehouse', 'Accounts'), (req, res) => {
  const productId = Number(req.params.id);
  const data = productMovements.filter((movement) => movement.productId === productId);
  return res.json(data);
});

app.post('/api/products/:id/stock-adjustment', requireAuth, requireRole('Admin', 'Warehouse'), (req: AuthRequest, res) => {
  const productId = Number(req.params.id);
  const product = products.find((entry) => entry.id === productId);

  if (!product) {
    return res.status(404).json({ message: 'Product not found.' });
  }

  const parsed = stockAdjustmentSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: 'Invalid stock adjustment payload.', errors: parsed.error.issues });
  }

  const nextStock = parsed.data.type === 'IN'
    ? product.currentStock + parsed.data.quantity
    : product.currentStock - parsed.data.quantity;

  if (nextStock < 0) {
    return res.status(400).json({ message: 'Stock adjustment would result in negative inventory.' });
  }

  product.currentStock = nextStock;

  const movement = {
    id: productMovements.length ? Math.max(...productMovements.map((entry) => entry.id)) + 1 : 1,
    productId: product.id,
    quantityChanged: parsed.data.quantity,
    movementType: parsed.data.type,
    reason: parsed.data.reason,
    createdBy: req.user?.email ?? 'system',
    createdAt: new Date().toISOString()
  };

  productMovements.push(movement);

  return res.status(201).json({ product, movement });
});

app.post('/api/challans', requireAuth, requireRole('Admin', 'Sales'), (req: AuthRequest, res) => {
  const parsed = challanSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: 'Invalid challan payload.', errors: parsed.error.issues });
  }

  const customer = customers.find((entry) => entry.id === parsed.data.customerId);
  if (!customer) {
    return res.status(404).json({ message: 'Customer not found.' });
  }

  const missingProduct = parsed.data.items.find((item) => !products.some((entry) => entry.id === item.productId));
  if (missingProduct) {
    return res.status(404).json({ message: `Product ${missingProduct.productId} not found.` });
  }

  const productChecklist = parsed.data.items.map((item) => {
    const product = products.find((entry) => entry.id === item.productId)!;
    return {
      productId: product.id,
      quantity: item.quantity,
      currentStock: product.currentStock
    };
  });

  const validation = validateChallanStock(productChecklist);

  if (parsed.data.status === 'Confirmed' && !validation.isValid) {
    return res.status(400).json({ message: 'Stock validation failed.', errors: validation.errors });
  }

  const totalQuantity = parsed.data.items.reduce((sum, item) => sum + item.quantity, 0);
  const snapshots = parsed.data.items.map((item) => {
    const product = products.find((entry) => entry.id === item.productId)!;
    return {
      productId: product.id,
      name: product.name,
      sku: product.sku,
      quantity: item.quantity,
      unitPrice: product.unitPrice,
      lineTotal: product.unitPrice * item.quantity
    };
  });

  const totalAmount = snapshots.reduce((sum, snapshot) => sum + snapshot.lineTotal, 0);
  const challanNumber = buildChallanNumber(challans.length + 1, new Date().toISOString().slice(0, 10));

  const challan = {
    id: challans.length ? Math.max(...challans.map((item) => item.id)) + 1 : 1,
    challanNumber,
    customerId: customer.id,
    customerName: customer.name,
    items: snapshots,
    totalQuantity,
    totalAmount,
    status: parsed.data.status,
    createdBy: req.user?.email ?? 'system',
    createdAt: new Date().toISOString()
  };

  challans.push(challan);

  if (parsed.data.status === 'Confirmed') {
    for (const item of parsed.data.items) {
      const product = products.find((entry) => entry.id === item.productId);
      if (!product) continue;
      product.currentStock -= item.quantity;
      productMovements.push({
        id: productMovements.length ? Math.max(...productMovements.map((entry) => entry.id)) + 1 : 1,
        productId: product.id,
        quantityChanged: item.quantity,
        movementType: 'OUT',
        reason: `Confirmed challan ${challanNumber}`,
        createdBy: req.user?.email ?? 'system',
        createdAt: new Date().toISOString()
      });
    }
  }

  return res.status(201).json(challan);
});

app.get('/api/challans', requireAuth, requireRole('Admin', 'Sales', 'Accounts', 'Warehouse'), (req, res) => {
  const { status, q } = req.query;
  const statusFilter = String(status ?? '').trim();
  const query = String(q ?? '').trim().toLowerCase();

  const filtered = challans.filter((challan) => {
    const matchesStatus = !statusFilter || challan.status === statusFilter;
    const matchesQuery = !query || [challan.challanNumber, challan.customerName].join(' ').toLowerCase().includes(query);
    return matchesStatus && matchesQuery;
  });

  return res.json(filtered);
});

app.get('/api/dashboard/summary', requireAuth, requireRole('Admin', 'Sales', 'Accounts', 'Warehouse'), (_req, res) => {
  const totalRevenue = challans
    .filter((challan) => challan.status === 'Confirmed')
    .reduce((sum, challan) => sum + challan.totalAmount, 0);

  const activeCustomers = customers.filter((customer) => customer.status === 'Active').length;
  const followUpsDue = customers.filter((customer) => customer.status !== 'Inactive' && customer.followUpDate).filter((customer) => {
    const date = new Date(customer.followUpDate);
    return !Number.isNaN(date.getTime()) && date <= new Date();
  }).length;

  return res.json({
    customers: customers.length,
    products: products.length,
    challans: challans.length,
    stockAlerts: products.filter((product) => product.currentStock <= product.minimumStockAlert).length,
    totalRevenue,
    activeCustomers,
    followUpsDue
  });
});

const port = env.port;
app.listen(port, () => {
  console.log(`Mini ERP API running on http://localhost:${port}`);
});
