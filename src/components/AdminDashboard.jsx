import React, { useCallback, useEffect, useState } from 'react';
import {
  ShieldCheck,
  LayoutDashboard,
  ShoppingBag,
  CupSoda,
  Tags,
  Users,
  TicketPercent,
  BarChart3,
  MessageSquare,
  ArrowLeft,
  Plus,
  Trash2,
  Edit3,
  Upload,
  Check,
  X,
  Radio,
  Download,
  LogOut,
  Star,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiRequest, formatINR, subscribeOrderEvents } from '../lib/api';
import Logo from './Logo';

const ORDER_STATUSES = ['Received', 'Preparing', 'Ready', 'Out for Delivery', 'Completed', 'Rejected'];

const STATUS_PILL = {
  Received: 'bg-sky-100 text-sky-800',
  Preparing: 'bg-amber-100 text-amber-800',
  Ready: 'bg-lime-100 text-lime-800',
  'Out for Delivery': 'bg-orange-100 text-orange-800',
  Completed: 'bg-emerald-100 text-emerald-800',
  Rejected: 'bg-rose-100 text-rose-800',
};

const EMPTY_PRODUCT = {
  name: '',
  category_id: '',
  description: '',
  ingredients: '',
  image_url: '/images/juiceee-signature.jpg',
  price_small: 119,
  price_medium: 159,
  price_large: 199,
  calories: 140,
  prep_time_mins: 5,
  is_bestseller: false,
  is_new: true,
  is_available: true,
};

export default function AdminDashboard({ onExitAdmin, onStoreUpdated }) {
  const { user, login, logout } = useAuth();
  const { showToast } = useToast();

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [activeTab, setActiveTab] = useState('overview');

  const [overview, setOverview] = useState(null);
  const [orders, setOrders] = useState([]);
  const [orderFilter, setOrderFilter] = useState('all');
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [messages, setMessages] = useState([]);
  const [reports, setReports] = useState(null);

  // Product modal state
  const [prodModalOpen, setProdModalOpen] = useState(false);
  const [editingProdId, setEditingProdId] = useState(null);
  const [prodForm, setProdForm] = useState(EMPTY_PRODUCT);
  const [uploadingImg, setUploadingImg] = useState(false);

  // Category & Coupon forms
  const [catForm, setCatForm] = useState({ name: '', description: '', accent_color: '#65D01E', sort_order: 10 });
  const [editingCatId, setEditingCatId] = useState(null);
  const [couponForm, setCouponForm] = useState({
    code: '',
    description: '',
    discount_type: 'percent',
    discount_value: 15,
    min_order_amount: 199,
    max_discount: 100,
    expires_at: '2027-12-31',
  });

  const isAdmin = user && user.role === 'admin';

  const loadAll = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const [ov, ord, prod, cat, cust, coup, msg, rep] = await Promise.all([
        apiRequest('/api/admin/overview'),
        apiRequest('/api/admin/orders'),
        apiRequest('/api/admin/products'),
        apiRequest('/api/admin/categories'),
        apiRequest('/api/admin/customers'),
        apiRequest('/api/admin/coupons'),
        apiRequest('/api/admin/messages'),
        apiRequest('/api/admin/reports'),
      ]);
      setOverview(ov.overview);
      setOrders(ord.orders || []);
      setProducts(prod.products || []);
      setCategories(cat.categories || []);
      setCustomers(cust.customers || []);
      setCoupons(coup.coupons || []);
      setMessages(msg.messages || []);
      setReports(rep);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }, [isAdmin, showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Real-time SSE live order feed for admin
  useEffect(() => {
    if (!isAdmin) return;
    const unsub = subscribeOrderEvents({
      onEvent: (type, payload) => {
        if (!payload?.order) return;
        if (type === 'order:created') {
          showToast(`New incoming order: ${payload.order.order_code}!`, 'info');
        }
        loadAll();
      },
    });
    return unsub;
  }, [isAdmin, loadAll, showToast]);

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    try {
      const logged = await login(loginEmail, loginPass);
      if (logged.role !== 'admin') {
        showToast('This account does not have admin privileges.', 'error');
        return;
      }
      showToast('Admin dashboard unlocked!');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="glass-panel rounded-[2.25rem] max-w-md w-full p-7 sm:p-9 space-y-6">
          <div className="flex items-center justify-between">
            <Logo size="sm" />
            <button
              onClick={onExitAdmin}
              className="glass-pill px-3.5 py-2 rounded-xl text-xs font-bold text-emerald-950 inline-flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Storefront
            </button>
          </div>

          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-950 text-white text-xs font-bold mb-2">
              <ShieldCheck className="w-3.5 h-3.5 text-lime-400" /> Admin Portal
            </div>
            <h1 className="font-display text-2xl font-black text-emerald-950">Secure Admin Login</h1>
            <p className="text-xs text-emerald-900/70 mt-1">
              Sign in with your administrator credentials to manage juices, orders, coupons & reports.
            </p>
          </div>

          <form onSubmit={handleAdminLogin} className="space-y-3.5">
            <input
              required
              type="email"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              placeholder="Admin Email"
              className="w-full glass-input rounded-xl px-4 py-3 text-sm"
            />
            <input
              required
              type="password"
              value={loginPass}
              onChange={(e) => setLoginPass(e.target.value)}
              placeholder="Password"
              className="w-full glass-input rounded-xl px-4 py-3 text-sm"
            />
            <button
              type="submit"
              className="w-full btn-liquid-primary py-3.5 rounded-2xl font-display font-extrabold text-sm cursor-pointer"
            >
              Sign In to Dashboard
            </button>
          </form>

          <button
            type="button"
            onClick={() => {
              setLoginEmail('admin@juiceee.in');
              setLoginPass('Admin@123');
            }}
            className="w-full glass-pill py-2.5 rounded-xl text-xs font-bold text-emerald-900 hover:bg-white cursor-pointer"
          >
            Fill Demo Admin Credentials
          </button>
        </div>
      </div>
    );
  }

  const handleStatusChange = async (orderId, status) => {
    try {
      await apiRequest(`/api/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        body: { status },
      });
      showToast(`Order updated to "${status}"`);
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const data = await apiRequest('/api/admin/upload', { method: 'POST', body: fd });
      setProdForm((p) => ({ ...p, image_url: data.url }));
      showToast('Image uploaded!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUploadingImg(false);
    }
  };

  const openNewProduct = () => {
    setEditingProdId(null);
    setProdForm({ ...EMPTY_PRODUCT, category_id: categories[0]?.id || '' });
    setProdModalOpen(true);
  };

  const openEditProduct = (p) => {
    setEditingProdId(p.id);
    setProdForm({
      name: p.name,
      category_id: p.category_id,
      description: p.description,
      ingredients: p.ingredients,
      image_url: p.image_url,
      price_small: p.price_small,
      price_medium: p.price_medium,
      price_large: p.price_large,
      calories: p.calories,
      prep_time_mins: p.prep_time_mins,
      is_bestseller: Boolean(p.is_bestseller),
      is_new: Boolean(p.is_new),
      is_available: Boolean(p.is_available),
    });
    setProdModalOpen(true);
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    try {
      if (editingProdId) {
        await apiRequest(`/api/admin/products/${editingProdId}`, { method: 'PUT', body: prodForm });
        showToast('Product updated!');
      } else {
        await apiRequest('/api/admin/products', { method: 'POST', body: prodForm });
        showToast('New juice added to menu!');
      }
      setProdModalOpen(false);
      await loadAll();
      onStoreUpdated?.();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteProduct = async (id) => {
    try {
      await apiRequest(`/api/admin/products/${id}`, { method: 'DELETE' });
      showToast('Product deleted');
      await loadAll();
      onStoreUpdated?.();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleToggleAvail = async (p) => {
    try {
      await apiRequest(`/api/admin/products/${p.id}/availability`, {
        method: 'PATCH',
        body: { is_available: !p.is_available },
      });
      await loadAll();
      onStoreUpdated?.();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    try {
      if (editingCatId) {
        await apiRequest(`/api/admin/categories/${editingCatId}`, { method: 'PUT', body: catForm });
        showToast('Category updated');
      } else {
        await apiRequest('/api/admin/categories', { method: 'POST', body: catForm });
        showToast('Category created');
      }
      setCatForm({ name: '', description: '', accent_color: '#65D01E', sort_order: 10 });
      setEditingCatId(null);
      await loadAll();
      onStoreUpdated?.();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteCategory = async (id) => {
    try {
      await apiRequest(`/api/admin/categories/${id}`, { method: 'DELETE' });
      showToast('Category deleted');
      await loadAll();
      onStoreUpdated?.();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSaveCoupon = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/coupons', { method: 'POST', body: couponForm });
      showToast('Coupon created!');
      setCouponForm({
        code: '',
        description: '',
        discount_type: 'percent',
        discount_value: 15,
        min_order_amount: 199,
        max_discount: 100,
        expires_at: '2027-12-31',
      });
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleToggleCoupon = async (c) => {
    try {
      await apiRequest(`/api/admin/coupons/${c.id}`, {
        method: 'PUT',
        body: { is_active: !c.is_active },
      });
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteCoupon = async (id) => {
    try {
      await apiRequest(`/api/admin/coupons/${id}`, { method: 'DELETE' });
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const exportCsv = () => {
    const header = 'OrderCode,Customer,Phone,OrderType,Payment,TotalINR,Status,CreatedAt\n';
    const rows = orders
      .map(
        (o) =>
          `"${o.order_code}","${o.customer_name}","${o.customer_phone}","${o.order_type}","${o.payment_method}",${o.total_amount},"${o.status}","${o.created_at}"`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `juiceee-sales-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredOrders = orderFilter === 'all' ? orders : orders.filter((o) => o.status === orderFilter);
  const maxDailyRev = Math.max(1, ...(reports?.dailySales || []).map((d) => d.revenue));

  return (
    <div className="min-h-screen p-4 sm:p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Top Admin Header */}
        <header className="glass-nav rounded-3xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Logo size="sm" />
            <span className="glass-pill px-3 py-1 rounded-full text-xs font-extrabold text-emerald-800 inline-flex items-center gap-1.5">
              <Radio className="w-3.5 h-3.5 text-emerald-600 animate-pulse" /> Live Admin
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onExitAdmin}
              className="glass-pill px-4 py-2 rounded-xl text-xs font-bold text-emerald-950 inline-flex items-center gap-1.5 cursor-pointer hover:bg-white"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> View Storefront
            </button>
            <button
              onClick={() => {
                logout();
                showToast('Signed out of Admin');
              }}
              className="glass-pill px-3.5 py-2 rounded-xl text-xs font-bold text-rose-600 inline-flex items-center gap-1 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" /> Logout
            </button>
          </div>
        </header>

        {/* Admin Navigation Pills */}
        <nav className="flex items-center gap-2 overflow-x-auto pb-1">
          {[
            { id: 'overview', label: 'Overview', icon: LayoutDashboard },
            { id: 'orders', label: `Orders (${orders.filter((o) => ['Received', 'Preparing', 'Ready', 'Out for Delivery'].includes(o.status)).length})`, icon: ShoppingBag },
            { id: 'products', label: `Products (${products.length})`, icon: CupSoda },
            { id: 'categories', label: 'Categories', icon: Tags },
            { id: 'coupons', label: 'Coupons', icon: TicketPercent },
            { id: 'customers', label: 'Customers', icon: Users },
            { id: 'reports', label: 'Sales Reports', icon: BarChart3 },
            { id: 'messages', label: `Inbox (${messages.length})`, icon: MessageSquare },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`shrink-0 px-4 py-2.5 rounded-2xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition ${
                  activeTab === t.id ? 'btn-liquid-primary' : 'glass-pill text-emerald-950 hover:bg-white'
                }`}
              >
                <Icon className="w-4 h-4" /> {t.label}
              </button>
            );
          })}
        </nav>

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && overview && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              {[
                { label: 'Total Orders', value: overview.totalOrders, accent: 'text-emerald-950' },
                { label: "Today's Sales", value: formatINR(overview.todaySales), accent: 'text-orange-600' },
                { label: 'Total Revenue', value: formatINR(overview.totalRevenue), accent: 'text-emerald-700' },
                { label: 'Pending Orders', value: overview.pendingOrders, accent: 'text-amber-600' },
                { label: 'Completed Orders', value: overview.completedOrders, accent: 'text-lime-700' },
              ].map((kpi) => (
                <div key={kpi.label} className="glass-panel rounded-3xl p-5">
                  <p className="text-xs font-bold text-emerald-900/65">{kpi.label}</p>
                  <p className={`font-display text-2xl sm:text-3xl font-black mt-1 ${kpi.accent}`}>
                    {kpi.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="glass-panel rounded-3xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-black text-emerald-950">Recent Live Orders</h2>
                <button
                  onClick={() => setActiveTab('orders')}
                  className="glass-pill px-4 py-2 rounded-xl text-xs font-bold text-emerald-950 cursor-pointer"
                >
                  Manage All Orders
                </button>
              </div>
              <div className="space-y-2.5">
                {orders.slice(0, 5).map((o) => (
                  <div key={o.id} className="glass-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-display font-black text-sm text-emerald-950">
                        {o.order_code} · {o.customer_name}
                      </p>
                      <p className="text-xs text-emerald-800/75">
                        {o.items?.map((i) => `${i.quantity}× ${i.product_name}`).join(', ')}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-display font-black text-sm text-emerald-950">
                        {formatINR(o.total_amount)}
                      </span>
                      <span className={`px-3 py-1 rounded-full text-xs font-extrabold ${STATUS_PILL[o.status] || ''}`}>
                        {o.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ORDERS TAB */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {['all', ...ORDER_STATUSES].map((st) => (
                <button
                  key={st}
                  onClick={() => setOrderFilter(st)}
                  className={`px-3.5 py-2 rounded-full text-xs font-extrabold cursor-pointer ${
                    orderFilter === st ? 'bg-emerald-950 text-white' : 'glass-pill text-emerald-950'
                  }`}
                >
                  {st === 'all' ? 'All Orders' : st}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              {filteredOrders.map((ord) => (
                <div key={ord.id} className="glass-panel rounded-3xl p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-display font-black text-lg text-emerald-950">{ord.order_code}</span>
                        <span className={`px-3 py-1 rounded-full text-xs font-extrabold ${STATUS_PILL[ord.status] || ''}`}>
                          {ord.status}
                        </span>
                      </div>
                      <p className="text-xs text-emerald-900/75 mt-1">
                        <strong>{ord.customer_name}</strong> ({ord.customer_phone}) · {ord.order_type} · {ord.payment_method}
                      </p>
                      <p className="text-xs text-emerald-800/70">{ord.delivery_address}</p>
                    </div>

                    <div className="text-right">
                      <p className="font-display text-2xl font-black text-emerald-950">
                        {formatINR(ord.total_amount)}
                      </p>
                      <p className="text-[11px] font-semibold text-emerald-800/65">{ord.created_at}</p>
                    </div>
                  </div>

                  <div className="glass-pill rounded-2xl p-3 flex flex-wrap gap-3 text-xs font-semibold text-emerald-950">
                    {ord.items?.map((it) => (
                      <span key={it.id} className="bg-white/75 px-2.5 py-1 rounded-lg">
                        {it.quantity}× {it.product_name} ({it.size}) — {formatINR(it.line_total)}
                      </span>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap gap-1.5">
                      {ord.status === 'Received' && (
                        <>
                          <button
                            onClick={() => handleStatusChange(ord.id, 'Preparing')}
                            className="btn-liquid-primary px-3.5 py-1.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" /> Accept & Prepare
                          </button>
                          <button
                            onClick={() => handleStatusChange(ord.id, 'Rejected')}
                            className="px-3.5 py-1.5 rounded-xl bg-rose-500 text-white text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" /> Reject
                          </button>
                        </>
                      )}
                    </div>

                    <select
                      value={ord.status}
                      onChange={(e) => handleStatusChange(ord.id, e.target.value)}
                      className="glass-input rounded-xl px-3 py-2 text-xs font-extrabold text-emerald-950 cursor-pointer"
                    >
                      {ORDER_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          Status: {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* PRODUCTS TAB */}
        {activeTab === 'products' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-black text-emerald-950">Juice Menu Inventory</h2>
              <button
                onClick={openNewProduct}
                className="btn-liquid-primary px-5 py-2.5 rounded-2xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Add New Juice
              </button>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {products.map((p) => (
                <div key={p.id} className="glass-panel rounded-3xl p-4 flex flex-col justify-between gap-3">
                  <div className="flex gap-3">
                    <img src={p.image_url} alt={p.name} className="w-20 h-20 rounded-2xl object-cover shrink-0" />
                    <div className="min-w-0 flex-1">
                      <span className="text-[10px] font-extrabold uppercase text-emerald-700">{p.category_name}</span>
                      <h3 className="font-display font-extrabold text-base text-emerald-950 truncate">{p.name}</h3>
                      <p className="text-xs font-bold text-emerald-900 mt-1">
                        S {formatINR(p.price_small)} · M {formatINR(p.price_medium)} · L {formatINR(p.price_large)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-white/60">
                    <button
                      onClick={() => handleToggleAvail(p)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer ${
                        p.is_available ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {p.is_available ? 'Available' : 'Unavailable'}
                    </button>

                    <div className="flex gap-1.5">
                      <button
                        onClick={() => openEditProduct(p)}
                        className="glass-pill p-2 rounded-xl text-emerald-950 hover:bg-white cursor-pointer"
                        title="Edit product"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteProduct(p.id)}
                        className="glass-pill p-2 rounded-xl text-rose-600 hover:bg-white cursor-pointer"
                        title="Delete product"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* CATEGORIES TAB */}
        {activeTab === 'categories' && (
          <div className="grid lg:grid-cols-12 gap-6">
            <form onSubmit={handleSaveCategory} className="lg:col-span-5 glass-panel rounded-3xl p-6 space-y-3 self-start">
              <h3 className="font-display text-xl font-black text-emerald-950">
                {editingCatId ? 'Edit Category' : 'Add Menu Category'}
              </h3>
              <input
                required
                type="text"
                value={catForm.name}
                onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                placeholder="Category Name"
                className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
              />
              <textarea
                rows={2}
                value={catForm.description}
                onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
                placeholder="Short description"
                className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold block mb-1">Accent Color</label>
                  <input
                    type="color"
                    value={catForm.accent_color}
                    onChange={(e) => setCatForm({ ...catForm, accent_color: e.target.value })}
                    className="w-full h-10 rounded-xl cursor-pointer"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold block mb-1">Sort Order</label>
                  <input
                    type="number"
                    value={catForm.sort_order}
                    onChange={(e) => setCatForm({ ...catForm, sort_order: Number(e.target.value) })}
                    className="w-full glass-input rounded-xl px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <button type="submit" className="btn-liquid-primary px-5 py-2.5 rounded-xl text-xs font-extrabold cursor-pointer">
                  {editingCatId ? 'Update Category' : 'Create Category'}
                </button>
                {editingCatId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCatId(null);
                      setCatForm({ name: '', description: '', accent_color: '#65D01E', sort_order: 10 });
                    }}
                    className="glass-pill px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <div className="lg:col-span-7 space-y-3">
              {categories.map((cat) => (
                <div key={cat.id} className="glass-panel rounded-2xl p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="w-5 h-5 rounded-full shrink-0" style={{ backgroundColor: cat.accent_color }} />
                    <div>
                      <p className="font-display font-extrabold text-sm text-emerald-950">{cat.name}</p>
                      <p className="text-xs text-emerald-800/70">{cat.product_count} products · Order #{cat.sort_order}</p>
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => {
                        setEditingCatId(cat.id);
                        setCatForm({
                          name: cat.name,
                          description: cat.description,
                          accent_color: cat.accent_color,
                          sort_order: cat.sort_order,
                        });
                      }}
                      className="glass-pill p-2 rounded-xl cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteCategory(cat.id)}
                      className="glass-pill p-2 rounded-xl text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* COUPONS TAB */}
        {activeTab === 'coupons' && (
          <div className="grid lg:grid-cols-12 gap-6">
            <form onSubmit={handleSaveCoupon} className="lg:col-span-5 glass-panel rounded-3xl p-6 space-y-3 self-start">
              <h3 className="font-display text-xl font-black text-emerald-950">Create Discount Coupon</h3>
              <input
                required
                type="text"
                value={couponForm.code}
                onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })}
                placeholder="Code (e.g. SUMMER25)"
                className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm uppercase font-bold"
              />
              <input
                type="text"
                value={couponForm.description}
                onChange={(e) => setCouponForm({ ...couponForm, description: e.target.value })}
                placeholder="Description"
                className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={couponForm.discount_type}
                  onChange={(e) => setCouponForm({ ...couponForm, discount_type: e.target.value })}
                  className="glass-input rounded-xl px-3 py-2.5 text-xs font-bold"
                >
                  <option value="percent">Percentage (%)</option>
                  <option value="flat">Flat Amount (₹)</option>
                </select>
                <input
                  required
                  type="number"
                  value={couponForm.discount_value}
                  onChange={(e) => setCouponForm({ ...couponForm, discount_value: Number(e.target.value) })}
                  placeholder="Value"
                  className="glass-input rounded-xl px-3 py-2.5 text-xs font-bold"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  value={couponForm.min_order_amount}
                  onChange={(e) => setCouponForm({ ...couponForm, min_order_amount: Number(e.target.value) })}
                  placeholder="Min Order (₹)"
                  className="glass-input rounded-xl px-3 py-2.5 text-xs"
                />
                <input
                  type="date"
                  value={couponForm.expires_at}
                  onChange={(e) => setCouponForm({ ...couponForm, expires_at: e.target.value })}
                  className="glass-input rounded-xl px-3 py-2.5 text-xs"
                />
              </div>
              <button type="submit" className="w-full btn-liquid-primary py-3 rounded-2xl text-xs font-extrabold cursor-pointer">
                Create Coupon
              </button>
            </form>

            <div className="lg:col-span-7 space-y-3">
              {coupons.map((c) => (
                <div key={c.id} className="glass-panel rounded-2xl p-4 flex items-center justify-between gap-3">
                  <div>
                    <span className="font-display font-black text-base text-orange-600">{c.code}</span>
                    <span className="ml-2 text-xs font-bold text-emerald-950">
                      ({c.discount_type === 'percent' ? `${c.discount_value}% OFF` : `${formatINR(c.discount_value)} OFF`})
                    </span>
                    <p className="text-xs text-emerald-800/75">{c.description} · Min ₹{c.min_order_amount}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleToggleCoupon(c)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer ${
                        c.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {c.is_active ? 'Active' : 'Paused'}
                    </button>
                    <button
                      onClick={() => handleDeleteCoupon(c.id)}
                      className="glass-pill p-2 rounded-xl text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* CUSTOMERS TAB */}
        {activeTab === 'customers' && (
          <div className="glass-panel rounded-3xl p-6 overflow-x-auto">
            <h2 className="font-display text-xl font-black text-emerald-950 mb-4">Registered Customers</h2>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/70 text-emerald-800/70 uppercase">
                  <th className="py-2.5 pr-4">Customer</th>
                  <th className="py-2.5 pr-4">Contact</th>
                  <th className="py-2.5 pr-4">Orders</th>
                  <th className="py-2.5 pr-4">Total Spent</th>
                  <th className="py-2.5">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/50">
                {customers.map((cu) => (
                  <tr key={cu.id} className="font-semibold text-emerald-950">
                    <td className="py-3 pr-4 font-bold">{cu.name}</td>
                    <td className="py-3 pr-4">{cu.email} · {cu.phone}</td>
                    <td className="py-3 pr-4">{cu.order_count}</td>
                    <td className="py-3 pr-4 font-black text-emerald-700">{formatINR(cu.total_spent)}</td>
                    <td className="py-3 text-emerald-800/70">{cu.created_at.slice(0, 10)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* SALES REPORTS TAB */}
        {activeTab === 'reports' && reports && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-black text-emerald-950">Sales Analytics & Reports</h2>
              <button
                onClick={exportCsv}
                className="btn-liquid-primary px-4 py-2.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" /> Export CSV
              </button>
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              {/* Daily Revenue Chart */}
              <div className="glass-panel rounded-3xl p-6 space-y-4">
                <h3 className="font-display font-black text-lg text-emerald-950">Daily Revenue (Last 14 Days)</h3>
                <div className="flex items-end gap-3 h-48 pt-4">
                  {reports.dailySales.map((d) => (
                    <div key={d.day} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                      <span className="text-[10px] font-extrabold text-emerald-900">{formatINR(d.revenue)}</span>
                      <div
                        className="w-full max-w-[44px] rounded-t-xl bg-gradient-to-t from-emerald-600 to-lime-400 transition-all"
                        style={{ height: `${Math.max(12, Math.round((d.revenue / maxDailyRev) * 100))}%` }}
                      />
                      <span className="text-[10px] font-bold text-emerald-800/70">{d.day.slice(5)}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Top Products */}
              <div className="glass-panel rounded-3xl p-6 space-y-3">
                <h3 className="font-display font-black text-lg text-emerald-950">Top Selling Drinks</h3>
                {reports.topProducts.map((tp, idx) => (
                  <div key={tp.name} className="glass-pill rounded-2xl px-4 py-2.5 flex items-center justify-between text-xs">
                    <span className="font-bold text-emerald-950">
                      #{idx + 1} {tp.name}
                    </span>
                    <span className="font-extrabold text-emerald-700">
                      {tp.units} sold · {formatINR(tp.revenue)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              <div className="glass-panel rounded-3xl p-6 space-y-3">
                <h3 className="font-display font-black text-lg text-emerald-950">Category Performance</h3>
                {reports.categoryBreakdown.map((cb) => (
                  <div key={cb.category} className="space-y-1">
                    <div className="flex justify-between text-xs font-bold">
                      <span>{cb.category}</span>
                      <span>{cb.units_sold} cups · {formatINR(cb.revenue)}</span>
                    </div>
                    <div className="h-2 rounded-full bg-white/60 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          backgroundColor: cb.color || '#22c55e',
                          width: `${Math.min(100, Math.max(8, (cb.revenue / Math.max(1, overview?.totalRevenue || 1)) * 100))}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="glass-panel rounded-3xl p-6 space-y-3">
                <h3 className="font-display font-black text-lg text-emerald-950">Payment Method Split</h3>
                {reports.paymentSplit.map((pm) => (
                  <div key={pm.method} className="glass-card rounded-2xl p-4 flex items-center justify-between">
                    <div>
                      <p className="font-display font-extrabold text-sm text-emerald-950">{pm.method}</p>
                      <p className="text-xs text-emerald-800/70">{pm.orders} orders</p>
                    </div>
                    <span className="font-display text-lg font-black text-emerald-700">{formatINR(pm.revenue)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* MESSAGES TAB */}
        {activeTab === 'messages' && (
          <div className="space-y-3">
            {messages.length === 0 ? (
              <div className="glass-panel rounded-3xl p-8 text-center text-sm text-emerald-900/70">
                No customer messages yet.
              </div>
            ) : (
              messages.map((m) => (
                <div key={m.id} className="glass-panel rounded-2xl p-4 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <p className="font-display font-extrabold text-sm text-emerald-950">
                      {m.name} · <span className="text-orange-600">{m.subject}</span>
                    </p>
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: m.rating }).map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      ))}
                    </div>
                  </div>
                  <p className="text-xs text-emerald-900/85">{m.message}</p>
                  <p className="text-[11px] text-emerald-800/60">
                    {m.email} {m.phone && `· ${m.phone}`} · {m.created_at}
                  </p>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Add/Edit Product Modal */}
      {prodModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-emerald-950/40 backdrop-blur-md">
          <form
            onSubmit={handleSaveProduct}
            className="glass-panel rounded-[2rem] max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-4 relative"
          >
            <button
              type="button"
              onClick={() => setProdModalOpen(false)}
              className="absolute top-4 right-4 glass-pill w-9 h-9 rounded-full flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="font-display text-2xl font-black text-emerald-950">
              {editingProdId ? 'Edit Drink' : 'Add New Juice Drink'}
            </h3>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold block mb-1">Drink Name *</label>
                <input
                  required
                  type="text"
                  value={prodForm.name}
                  onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
                  className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold block mb-1">Category *</label>
                <select
                  required
                  value={prodForm.category_id}
                  onChange={(e) => setProdForm({ ...prodForm, category_id: Number(e.target.value) })}
                  className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm font-semibold"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold block mb-1">Short Description *</label>
              <textarea
                required
                rows={2}
                value={prodForm.description}
                onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })}
                className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-bold block mb-1">Ingredients (comma separated)</label>
              <input
                type="text"
                value={prodForm.ingredients}
                onChange={(e) => setProdForm({ ...prodForm, ingredients: e.target.value })}
                placeholder="Alphonso Mango, A2 Milk, Pistachio"
                className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-bold block mb-1">Small (₹) *</label>
                <input
                  required
                  type="number"
                  value={prodForm.price_small}
                  onChange={(e) => setProdForm({ ...prodForm, price_small: Number(e.target.value) })}
                  className="w-full glass-input rounded-xl px-3 py-2 text-sm font-bold"
                />
              </div>
              <div>
                <label className="text-xs font-bold block mb-1">Medium (₹) *</label>
                <input
                  required
                  type="number"
                  value={prodForm.price_medium}
                  onChange={(e) => setProdForm({ ...prodForm, price_medium: Number(e.target.value) })}
                  className="w-full glass-input rounded-xl px-3 py-2 text-sm font-bold"
                />
              </div>
              <div>
                <label className="text-xs font-bold block mb-1">Large (₹) *</label>
                <input
                  required
                  type="number"
                  value={prodForm.price_large}
                  onChange={(e) => setProdForm({ ...prodForm, price_large: Number(e.target.value) })}
                  className="w-full glass-input rounded-xl px-3 py-2 text-sm font-bold"
                />
              </div>
            </div>

            {/* Image Upload & Preview */}
            <div className="glass-pill rounded-2xl p-3.5 flex flex-wrap items-center gap-4">
              <img src={prodForm.image_url} alt="Preview" className="w-16 h-16 rounded-xl object-cover" />
              <div className="flex-1 min-w-[200px] space-y-2">
                <input
                  type="text"
                  value={prodForm.image_url}
                  onChange={(e) => setProdForm({ ...prodForm, image_url: e.target.value })}
                  placeholder="/images/fresh-orange.jpg"
                  className="w-full glass-input rounded-xl px-3 py-1.5 text-xs"
                />
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-950 text-white text-xs font-bold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  {uploadingImg ? 'Uploading...' : 'Upload Image File'}
                  <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                </label>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 text-xs font-bold text-emerald-950">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={prodForm.is_bestseller}
                  onChange={(e) => setProdForm({ ...prodForm, is_bestseller: e.target.checked })}
                />
                Bestseller Badge
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={prodForm.is_new}
                  onChange={(e) => setProdForm({ ...prodForm, is_new: e.target.checked })}
                />
                New Badge
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={prodForm.is_available}
                  onChange={(e) => setProdForm({ ...prodForm, is_available: e.target.checked })}
                />
                Available in Menu
              </label>
            </div>

            <button type="submit" className="w-full btn-liquid-primary py-3.5 rounded-2xl font-display font-extrabold text-sm cursor-pointer">
              {editingProdId ? 'Save Product Changes' : 'Add Product to Menu'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
