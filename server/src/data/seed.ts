import type { Challan, Customer, Product, ProductMovement, User } from '../types.js';

export const users: User[] = [
  {
    id: 1,
    name: 'Admin User',
    email: 'admin@mini.erp',
    password: '$2a$10$2zh.pJ5gygydZJhFp/MAsucQuRmZiYjozADxs7J5.H.H3JtT0q6Je',
    role: 'Admin'
  },
  {
    id: 2,
    name: 'Sales Executive',
    email: 'sales@mini.erp',
    password: '$2a$10$Map1BFLynMgJe6O.k7S9x.XWbizc7ANC1eDB8zcDI5E403XcKmTzW',
    role: 'Sales'
  },
  {
    id: 3,
    name: 'Warehouse Manager',
    email: 'warehouse@mini.erp',
    password: '$2a$10$T9WETmRJf/98CsiMbIxW5uZJ9lf4ztbfJFEzVaeZ/dyKlu0mzelCq',
    role: 'Warehouse'
  },
  {
    id: 4,
    name: 'Accounts Manager',
    email: 'accounts@mini.erp',
    password: '$2a$10$vyBI2FlRoCPenpcqF5xoKuKWRtO4R2FuhSWP3xCS/Ox128U2Q2GEG',
    role: 'Accounts'
  }
];

export const customers: Customer[] = [
  {
    id: 1,
    name: 'Rahul Mehta',
    mobile: '9876543210',
    email: 'rahul@example.com',
    businessName: 'Mehta Traders',
    gstNumber: '27ABCDE1234F1Z5',
    customerType: 'Wholesale',
    address: 'Andheri East, Mumbai',
    status: 'Active',
    followUpDate: '2026-08-15',
    notes: 'Prefers weekly supply delivery.'
  },
  {
    id: 2,
    name: 'Anita Shah',
    mobile: '9123456780',
    email: 'anita@example.com',
    businessName: 'Shah Retail Mart',
    gstNumber: '',
    customerType: 'Retail',
    address: 'Bandra, Mumbai',
    status: 'Lead',
    followUpDate: '2026-08-18',
    notes: 'Interested in home essentials.'
  }
];

export const products: Product[] = [
  {
    id: 1,
    name: 'Steel Rod 12mm',
    sku: 'STEEL-12MM',
    category: 'Hardware',
    unitPrice: 120,
    currentStock: 24,
    minimumStockAlert: 10,
    location: 'WH-A1'
  },
  {
    id: 2,
    name: 'Cement Bag 50kg',
    sku: 'CEMENT-50KG',
    category: 'Construction',
    unitPrice: 420,
    currentStock: 18,
    minimumStockAlert: 8,
    location: 'WH-B2'
  },
  {
    id: 3,
    name: 'PVC Pipe 1 Inch',
    sku: 'PVC-1IN',
    category: 'Plumbing',
    unitPrice: 260,
    currentStock: 15,
    minimumStockAlert: 6,
    location: 'WH-C3'
  }
];

export const productMovements: ProductMovement[] = [
  {
    id: 1,
    productId: 1,
    quantityChanged: 30,
    movementType: 'IN',
    reason: 'Initial stock entry',
    createdBy: 'Warehouse',
    createdAt: '2026-08-01T09:00:00.000Z'
  }
];

export const challans: Challan[] = [];
