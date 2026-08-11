import { useEffect, useMemo, useState } from 'react';

type Role = 'Admin' | 'Sales' | 'Warehouse' | 'Accounts';

type User = {
  id: number;
  name: string;
  email: string;
  role: Role;
};

type Customer = {
  id: number;
  name: string;
  mobile: string;
  email: string;
  businessName: string;
  gstNumber?: string;
  customerType: 'Retail' | 'Wholesale' | 'Distributor';
  address: string;
  status: 'Lead' | 'Active' | 'Inactive';
  followUpDate: string;
  notes: string;
};

type Product = {
  id: number;
  name: string;
  sku: string;
  category: string;
  unitPrice: number;
  currentStock: number;
  minimumStockAlert: number;
  location: string;
};

type ProductMovement = {
  id: number;
  productId: number;
  quantityChanged: number;
  movementType: 'IN' | 'OUT';
  reason: string;
  createdBy: string;
  createdAt: string;
};

type Challan = {
  id: number;
  challanNumber: string;
  customerName: string;
  items: Array<{ productId: number; name: string; quantity: number; unitPrice: number; lineTotal: number; sku: string }>;
  totalQuantity: number;
  totalAmount: number;
  status: 'Draft' | 'Confirmed' | 'Cancelled';
  createdBy: string;
  createdAt: string;
};

type DashboardSummary = {
  customers: number;
  products: number;
  challans: number;
  stockAlerts: number;
  totalRevenue: number;
  activeCustomers: number;
  followUpsDue: number;
};

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

const defaultLogin = {
  email: 'admin@mini.erp',
  password: 'admin123'
};

function App() {
  const [token, setToken] = useState<string | null>(localStorage.getItem('mini-erp-token'));
  const [user, setUser] = useState<User | null>(JSON.parse(localStorage.getItem('mini-erp-user') ?? 'null'));
  const [loginForm, setLoginForm] = useState(defaultLogin);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [challans, setChallans] = useState<Challan[]>([]);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [customerForm, setCustomerForm] = useState<Partial<Customer>>({ status: 'Lead' });
  const [productForm, setProductForm] = useState<Partial<Product>>({});
  const [followUpText, setFollowUpText] = useState('');
  const [customerSearch, setCustomerSearch] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const [challanStatusFilter, setChallanStatusFilter] = useState('All');
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null);
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
  const [productMovements, setProductMovements] = useState<ProductMovement[]>([]);
  const [challanForm, setChallanForm] = useState({ customerId: '', status: 'Draft', items: [{ productId: '', quantity: 1 }] });
  const [stockAdjustmentForm, setStockAdjustmentForm] = useState({ productId: '', quantity: 1, type: 'IN' as 'IN' | 'OUT', reason: 'Manual stock adjustment' });

  const canManage = useMemo(() => user && ['Admin', 'Sales'].includes(user.role), [user]);
  const canWarehouse = useMemo(() => user && ['Admin', 'Warehouse'].includes(user.role), [user]);

  const selectedCustomer = useMemo(
    () => customers.find((customer) => customer.id === selectedCustomerId) ?? customers[0] ?? null,
    [customers, selectedCustomerId]
  );

  const selectedProduct = useMemo(
    () => products.find((product) => product.id === selectedProductId) ?? products[0] ?? null,
    [products, selectedProductId]
  );

  const lowStockProducts = useMemo(
    () => products.filter((product) => product.currentStock <= product.minimumStockAlert).slice(0, 5),
    [products]
  );

  const dueFollowUps = useMemo(
    () => customers
      .filter((customer) => customer.status !== 'Inactive' && customer.followUpDate)
      .filter((customer) => {
        const date = new Date(customer.followUpDate);
        return !Number.isNaN(date.getTime()) && date <= new Date();
      })
      .slice(0, 5),
    [customers]
  );

  const authHeaders = () => ({
    'Content-Type': 'application/json',
    Authorization: token ? `Bearer ${token}` : ''
  });

  useEffect(() => {
    if (token) {
      fetchSummary();
      fetchCustomers();
      fetchProducts();
      fetchChallans();
    }
  }, [token]);

  useEffect(() => {
    if (selectedProductId) {
      fetchProductMovements(selectedProductId);
    }
  }, [selectedProductId]);

  const fetchSummary = async () => {
    const response = await fetch(`${API_URL}/dashboard/summary`, { headers: authHeaders() });
    if (response.ok) {
      setSummary(await response.json());
    }
  };

  const fetchCustomers = async () => {
    const url = new URL(`${API_URL}/customers`);
    if (customerSearch.trim()) url.searchParams.set('q', customerSearch.trim());
    const response = await fetch(url.toString(), { headers: authHeaders() });
    if (response.ok) {
      const data = await response.json();
      setCustomers(data);
      if (!selectedCustomerId && data.length) setSelectedCustomerId(data[0].id);
    }
  };

  const fetchProducts = async () => {
    const url = new URL(`${API_URL}/products`);
    if (productSearch.trim()) url.searchParams.set('q', productSearch.trim());
    const response = await fetch(url.toString(), { headers: authHeaders() });
    if (response.ok) {
      const data = await response.json();
      setProducts(data);
      if (!selectedProductId && data.length) setSelectedProductId(data[0].id);
    }
  };

  const fetchChallans = async () => {
    const url = new URL(`${API_URL}/challans`);
    if (challanStatusFilter !== 'All') url.searchParams.set('status', challanStatusFilter);
    const response = await fetch(url.toString(), { headers: authHeaders() });
    if (response.ok) {
      setChallans(await response.json());
    }
  };

  const fetchProductMovements = async (productId: number) => {
    const response = await fetch(`${API_URL}/products/${productId}/movements`, { headers: authHeaders() });
    if (response.ok) {
      setProductMovements(await response.json());
    }
  };

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loginForm)
      });

      const data = await response.json();
      if (!response.ok) {
        setMessage(data.message || 'Login failed');
        return;
      }

      localStorage.setItem('mini-erp-token', data.token);
      localStorage.setItem('mini-erp-user', JSON.stringify(data.user));
      setToken(data.token);
      setUser(data.user);
      setMessage(`Welcome ${data.user.name}`);
    } catch (error) {
      setMessage('Unable to reach the API server.');
    } finally {
      setLoading(false);
    }
  }

  async function handleCustomerSubmit(e: React.FormEvent) {
    e.preventDefault();
    const response = await fetch(`${API_URL}/customers`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        ...customerForm,
        gstNumber: customerForm.gstNumber ?? '',
        notes: customerForm.notes ?? ''
      })
    });

    if (response.ok) {
      setCustomerForm({ status: 'Lead' });
      await fetchCustomers();
      await fetchSummary();
      setMessage('Customer created successfully.');
    } else {
      const data = await response.json();
      setMessage(data.message || 'Customer creation failed');
    }
  }

  async function handleFollowUpSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCustomer || !followUpText.trim()) {
      setMessage('Add a follow-up note before saving.');
      return;
    }

    const response = await fetch(`${API_URL}/customers/${selectedCustomer.id}/follow-up`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ notes: followUpText.trim() })
    });

    if (response.ok) {
      setFollowUpText('');
      await fetchCustomers();
      setMessage('Follow-up note added.');
    } else {
      const data = await response.json();
      setMessage(data.message || 'Unable to add note');
    }
  }

  async function handleProductSubmit(e: React.FormEvent) {
    e.preventDefault();
    const response = await fetch(`${API_URL}/products`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        ...productForm,
        unitPrice: Number(productForm.unitPrice || 0),
        currentStock: Number(productForm.currentStock || 0),
        minimumStockAlert: Number(productForm.minimumStockAlert || 0)
      })
    });

    if (response.ok) {
      setProductForm({});
      await fetchProducts();
      await fetchSummary();
      setMessage('Product added successfully.');
    } else {
      const data = await response.json();
      setMessage(data.message || 'Product creation failed');
    }
  }

  async function handleStockAdjustment(e: React.FormEvent) {
    e.preventDefault();

    const targetProductId = Number(stockAdjustmentForm.productId || selectedProductId);
    if (!targetProductId) {
      setMessage('Select a product before applying stock adjustment.');
      return;
    }

    const response = await fetch(`${API_URL}/products/${targetProductId}/stock-adjustment`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        quantity: Number(stockAdjustmentForm.quantity),
        type: stockAdjustmentForm.type,
        reason: stockAdjustmentForm.reason || 'Manual stock adjustment'
      })
    });

    const data = await response.json();
    if (!response.ok) {
      setMessage(data.message || 'Stock adjustment failed');
      return;
    }

    setStockAdjustmentForm({ productId: '', quantity: 1, type: 'IN', reason: 'Manual stock adjustment' });
    await fetchProducts();
    await fetchProductMovements(targetProductId);
    await fetchSummary();
    setMessage(`Stock ${data.movement.movementType} recorded for ${data.product.name}.`);
  }

  async function handleChallanSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanItems = challanForm.items
      .filter((item) => item.productId && Number(item.quantity) > 0)
      .map((item) => ({ productId: Number(item.productId), quantity: Number(item.quantity) }));

    const response = await fetch(`${API_URL}/challans`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        customerId: Number(challanForm.customerId),
        status: challanForm.status,
        items: cleanItems
      })
    });

    const data = await response.json();
    if (!response.ok) {
      setMessage(data.message || 'Failed to save challan');
      return;
    }

    setChallanForm({ customerId: '', status: 'Draft', items: [{ productId: '', quantity: 1 }] });
    await fetchChallans();
    await fetchSummary();
    setMessage(`Challan ${data.challanNumber} recorded.`);
  }

  function logout() {
    localStorage.removeItem('mini-erp-token');
    localStorage.removeItem('mini-erp-user');
    setToken(null);
    setUser(null);
  }

  if (!token || !user) {
    return (
      <div className="auth-shell">
        <div className="auth-card">
          <h1>Mini ERP + CRM</h1>
          <p>Operations Portal</p>
          <form onSubmit={handleLogin}>
            <label>
              Email
              <input value={loginForm.email} onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })} />
            </label>
            <label>
              Password
              <input type="password" value={loginForm.password} onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })} />
            </label>
            <button type="submit" disabled={loading}>{loading ? 'Signing in...' : 'Login'}</button>
          </form>
          {message && <div className="message-box">{message}</div>}
          <div className="demo-users">
            <strong>Demo roles:</strong>
            <span>Admin</span>
            <span>Sales</span>
            <span>Warehouse</span>
            <span>Accounts</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div>
          <h2>Mini ERP + CRM</h2>
          <small>{user.role} Workspace</small>
        </div>
        <div className="topbar-actions">
          <span>{user.name}</span>
          <button onClick={logout}>Logout</button>
        </div>
      </header>

      {message && <div className="message-box">{message}</div>}

      <section className="stats-grid">
        <div className="stat-card">
          <label>Customers</label>
          <strong>{summary?.customers ?? customers.length}</strong>
        </div>
        <div className="stat-card">
          <label>Products</label>
          <strong>{summary?.products ?? products.length}</strong>
        </div>
        <div className="stat-card">
          <label>Challans</label>
          <strong>{summary?.challans ?? challans.length}</strong>
        </div>
        <div className="stat-card warning">
          <label>Low Stock Alerts</label>
          <strong>{summary?.stockAlerts ?? 0}</strong>
        </div>
        <div className="stat-card success">
          <label>Revenue</label>
          <strong>₹{(summary?.totalRevenue ?? challans.reduce((sum, challan) => sum + challan.totalAmount, 0)).toLocaleString('en-IN')}</strong>
        </div>
      </section>

      <section className="summary-grid">
        <div className="mini-panel">
          <span>Active customers</span>
          <strong>{summary?.activeCustomers ?? customers.filter((customer) => customer.status === 'Active').length}</strong>
        </div>
        <div className="mini-panel">
          <span>Due follow-ups</span>
          <strong>{summary?.followUpsDue ?? dueFollowUps.length}</strong>
        </div>
        <div className="mini-panel warning">
          <span>Low stock items</span>
          <strong>{lowStockProducts.length}</strong>
        </div>
      </section>

      <main className="layout-grid">
        <section className="panel">
          <h3>Customers</h3>
          <input
            placeholder="Search customers"
            value={customerSearch}
            onChange={(e) => {
              setCustomerSearch(e.target.value);
              const query = e.target.value.trim();
              const url = new URL(`${API_URL}/customers`);
              if (query) url.searchParams.set('q', query);
              fetch(url.toString(), { headers: authHeaders() })
                .then((res) => res.ok ? res.json() : [])
                .then((data) => {
                  setCustomers(data);
                  if (data.length && !selectedCustomerId) setSelectedCustomerId(data[0].id);
                });
            }}
          />
          <form onSubmit={handleCustomerSubmit} className="stack-form">
            <div className="field-row">
              <input placeholder="Customer name" value={customerForm.name ?? ''} onChange={(e) => setCustomerForm({ ...customerForm, name: e.target.value })} />
              <input placeholder="Mobile" value={customerForm.mobile ?? ''} onChange={(e) => setCustomerForm({ ...customerForm, mobile: e.target.value })} />
            </div>
            <div className="field-row">
              <input placeholder="Email" value={customerForm.email ?? ''} onChange={(e) => setCustomerForm({ ...customerForm, email: e.target.value })} />
              <input placeholder="Business name" value={customerForm.businessName ?? ''} onChange={(e) => setCustomerForm({ ...customerForm, businessName: e.target.value })} />
            </div>
            <div className="field-row">
              <input placeholder="GST number" value={customerForm.gstNumber ?? ''} onChange={(e) => setCustomerForm({ ...customerForm, gstNumber: e.target.value })} />
              <select value={customerForm.customerType ?? 'Retail'} onChange={(e) => setCustomerForm({ ...customerForm, customerType: e.target.value as any })}>
                <option>Retail</option>
                <option>Wholesale</option>
                <option>Distributor</option>
              </select>
            </div>
            <div className="field-row">
              <select value={customerForm.status ?? 'Lead'} onChange={(e) => setCustomerForm({ ...customerForm, status: e.target.value as any })}>
                <option>Lead</option>
                <option>Active</option>
                <option>Inactive</option>
              </select>
              <input type="date" value={customerForm.followUpDate ?? ''} onChange={(e) => setCustomerForm({ ...customerForm, followUpDate: e.target.value })} />
            </div>
            <textarea placeholder="Address" value={customerForm.address ?? ''} onChange={(e) => setCustomerForm({ ...customerForm, address: e.target.value })} />
            <textarea placeholder="Notes" value={customerForm.notes ?? ''} onChange={(e) => setCustomerForm({ ...customerForm, notes: e.target.value })} />
            <button type="submit" disabled={!canManage}>Add Customer</button>
          </form>

          <div className="list-box">
            {customers.map((customer) => (
              <button
                key={customer.id}
                type="button"
                className={`list-item-button ${selectedCustomer?.id === customer.id ? 'selected' : ''}`}
                onClick={() => setSelectedCustomerId(customer.id)}
              >
                <div>
                  <strong>{customer.name}</strong>
                  <small>{customer.businessName}</small>
                </div>
                <span className="tag">{customer.status}</span>
              </button>
            ))}
          </div>

          {selectedCustomer && (
            <div className="detail-card">
              <h4>{selectedCustomer.name}</h4>
              <div className="detail-grid">
                <span><strong>Mobile:</strong> {selectedCustomer.mobile}</span>
                <span><strong>Email:</strong> {selectedCustomer.email}</span>
                <span><strong>Type:</strong> {selectedCustomer.customerType}</span>
                <span><strong>Status:</strong> {selectedCustomer.status}</span>
              </div>
              <p><strong>Business:</strong> {selectedCustomer.businessName}</p>
              <p><strong>Address:</strong> {selectedCustomer.address}</p>
              <p><strong>Follow-up:</strong> {selectedCustomer.followUpDate || 'Not set'}</p>
              <p><strong>Notes:</strong> {selectedCustomer.notes || 'No notes yet'}</p>

              <form onSubmit={handleFollowUpSubmit} className="stack-form compact">
                <textarea
                  placeholder="Add follow-up note"
                  value={followUpText}
                  onChange={(e) => setFollowUpText(e.target.value)}
                />
                <button type="submit" className="secondary" disabled={!canManage}>Save Follow-up</button>
              </form>
            </div>
          )}
        </section>

        <section className="panel">
          <h3>Products & Stock</h3>
          <input
            placeholder="Search products"
            value={productSearch}
            onChange={(e) => {
              setProductSearch(e.target.value);
              const query = e.target.value.trim();
              const url = new URL(`${API_URL}/products`);
              if (query) url.searchParams.set('q', query);
              fetch(url.toString(), { headers: authHeaders() })
                .then((res) => res.ok ? res.json() : [])
                .then((data) => {
                  setProducts(data);
                  if (data.length && !selectedProductId) setSelectedProductId(data[0].id);
                });
            }}
          />
          <form onSubmit={handleProductSubmit} className="stack-form">
            <div className="field-row">
              <input placeholder="Product name" value={productForm.name ?? ''} onChange={(e) => setProductForm({ ...productForm, name: e.target.value })} />
              <input placeholder="SKU" value={productForm.sku ?? ''} onChange={(e) => setProductForm({ ...productForm, sku: e.target.value })} />
            </div>
            <div className="field-row">
              <input placeholder="Category" value={productForm.category ?? ''} onChange={(e) => setProductForm({ ...productForm, category: e.target.value })} />
              <input placeholder="Location" value={productForm.location ?? ''} onChange={(e) => setProductForm({ ...productForm, location: e.target.value })} />
            </div>
            <div className="field-row">
              <input placeholder="Unit price" type="number" value={productForm.unitPrice ?? 0} onChange={(e) => setProductForm({ ...productForm, unitPrice: Number(e.target.value) })} />
              <input placeholder="Current stock" type="number" value={productForm.currentStock ?? 0} onChange={(e) => setProductForm({ ...productForm, currentStock: Number(e.target.value) })} />
            </div>
            <div className="field-row">
              <input placeholder="Min alert qty" type="number" value={productForm.minimumStockAlert ?? 0} onChange={(e) => setProductForm({ ...productForm, minimumStockAlert: Number(e.target.value) })} />
            </div>
            <button type="submit" disabled={!canWarehouse}>Add Product</button>
          </form>

          <form onSubmit={handleStockAdjustment} className="stack-form compact">
            <div className="field-row">
              <select value={stockAdjustmentForm.productId || String(selectedProductId ?? '')} onChange={(e) => setStockAdjustmentForm({ ...stockAdjustmentForm, productId: e.target.value })}>
                <option value="">Select product</option>
                {products.map((product) => (
                  <option key={product.id} value={product.id}>{product.name}</option>
                ))}
              </select>
              <select value={stockAdjustmentForm.type} onChange={(e) => setStockAdjustmentForm({ ...stockAdjustmentForm, type: e.target.value as 'IN' | 'OUT' })}>
                <option value="IN">Stock In</option>
                <option value="OUT">Stock Out</option>
              </select>
            </div>
            <div className="field-row">
              <input type="number" min={1} value={stockAdjustmentForm.quantity} onChange={(e) => setStockAdjustmentForm({ ...stockAdjustmentForm, quantity: Number(e.target.value) })} />
              <input placeholder="Reason" value={stockAdjustmentForm.reason} onChange={(e) => setStockAdjustmentForm({ ...stockAdjustmentForm, reason: e.target.value })} />
            </div>
            <button type="submit" className="secondary" disabled={!canWarehouse}>Apply Stock Adjustment</button>
          </form>

          <div className="list-box">
            {products.map((product) => (
              <button
                key={product.id}
                type="button"
                className={`list-item-button ${selectedProduct?.id === product.id ? 'selected' : ''}`}
                onClick={() => setSelectedProductId(product.id)}
              >
                <div>
                  <strong>{product.name}</strong>
                  <small>{product.sku} · {product.currentStock} in stock</small>
                </div>
                <span className="tag">{product.location}</span>
              </button>
            ))}
          </div>

          {selectedProduct && (
            <div className="detail-card">
              <h4>{selectedProduct.name}</h4>
              <div className="detail-grid">
                <span><strong>SKU:</strong> {selectedProduct.sku}</span>
                <span><strong>Category:</strong> {selectedProduct.category}</span>
                <span><strong>Price:</strong> ₹{selectedProduct.unitPrice}</span>
                <span><strong>Stock:</strong> {selectedProduct.currentStock}</span>
                <span><strong>Min Alert:</strong> {selectedProduct.minimumStockAlert}</span>
                <span><strong>Location:</strong> {selectedProduct.location}</span>
              </div>
              <h5>Movement Log</h5>
              <div className="movement-log">
                {productMovements.length ? productMovements.map((movement) => (
                  <div key={movement.id} className="movement-row">
                    <strong>{movement.movementType}</strong>
                    <span>{movement.reason}</span>
                    <small>{movement.quantityChanged} units • {movement.createdBy}</small>
                  </div>
                )) : <p>No movement history yet.</p>}
              </div>
            </div>
          )}
        </section>

        <section className="panel full-span">
          <h3>Sales Challan</h3>
          <div className="filter-row">
            <select value={challanStatusFilter} onChange={(e) => { setChallanStatusFilter(e.target.value); }}>
              <option>All</option>
              <option>Draft</option>
              <option>Confirmed</option>
              <option>Cancelled</option>
            </select>
            <button type="button" className="secondary" onClick={() => fetchChallans()}>Apply</button>
          </div>

          <form onSubmit={handleChallanSubmit} className="stack-form">
            <div className="field-row">
              <select value={challanForm.customerId} onChange={(e) => setChallanForm({ ...challanForm, customerId: e.target.value })}>
                <option value="">Select customer</option>
                {customers.map((customer) => (
                  <option key={customer.id} value={customer.id}>{customer.name}</option>
                ))}
              </select>
              <select value={challanForm.status} onChange={(e) => setChallanForm({ ...challanForm, status: e.target.value as 'Draft' | 'Confirmed' | 'Cancelled' })}>
                <option>Draft</option>
                <option>Confirmed</option>
                <option>Cancelled</option>
              </select>
            </div>

            {challanForm.items.map((item, index) => (
              <div key={index} className="field-row item-row-input">
                <select value={item.productId} onChange={(e) => {
                  const nextItems = [...challanForm.items];
                  nextItems[index].productId = e.target.value;
                  setChallanForm({ ...challanForm, items: nextItems });
                }}>
                  <option value="">Select product</option>
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>{product.name}</option>
                  ))}
                </select>
                <input type="number" min={1} value={item.quantity} onChange={(e) => {
                  const nextItems = [...challanForm.items];
                  nextItems[index].quantity = Number(e.target.value);
                  setChallanForm({ ...challanForm, items: nextItems });
                }} />
                <button type="button" className="small-button" onClick={() => setChallanForm({ ...challanForm, items: challanForm.items.filter((_, itemIndex) => itemIndex !== index) })}>Remove</button>
              </div>
            ))}

            <div className="button-row">
              <button type="button" className="secondary" onClick={() => setChallanForm({ ...challanForm, items: [...challanForm.items, { productId: '', quantity: 1 }] })}>Add Product</button>
              <button type="submit" disabled={!canManage}>Save Challan</button>
            </div>
          </form>

          <div className="list-box">
            {challans.map((challan) => (
              <div key={challan.id} className="item-row vertical">
                <div className="row-head">
                  <strong>{challan.challanNumber}</strong>
                  <span className="tag">{challan.status}</span>
                </div>
                <small>{challan.customerName}</small>
                <small>{challan.items.length} product(s) • Qty {challan.totalQuantity} • ₹{challan.totalAmount}</small>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;
