export type Role = 'Admin' | 'Sales' | 'Warehouse' | 'Accounts';

export type User = {
  id: number;
  name: string;
  email: string;
  password: string;
  role: Role;
};

export type CustomerStatus = 'Lead' | 'Active' | 'Inactive';
export type CustomerType = 'Retail' | 'Wholesale' | 'Distributor';

export type Customer = {
  id: number;
  name: string;
  mobile: string;
  email: string;
  businessName: string;
  gstNumber?: string;
  customerType: CustomerType;
  address: string;
  status: CustomerStatus;
  followUpDate: string;
  notes: string;
};

export type Product = {
  id: number;
  name: string;
  sku: string;
  category: string;
  unitPrice: number;
  currentStock: number;
  minimumStockAlert: number;
  location: string;
};

export type ProductMovementType = 'IN' | 'OUT';

export type ProductMovement = {
  id: number;
  productId: number;
  quantityChanged: number;
  movementType: ProductMovementType;
  reason: string;
  createdBy: string;
  createdAt: string;
};

export type ChallanItemSnapshot = {
  productId: number;
  name: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
};

export type ChallanStatus = 'Draft' | 'Confirmed' | 'Cancelled';

export type Challan = {
  id: number;
  challanNumber: string;
  customerId: number;
  customerName: string;
  items: ChallanItemSnapshot[];
  totalQuantity: number;
  totalAmount: number;
  status: ChallanStatus;
  createdBy: string;
  createdAt: string;
};
