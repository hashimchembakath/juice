import React, { useEffect, useState } from 'react';
import {
  X,
  User,
  Package,
  MapPin,
  Search,
  LogOut,
  Plus,
  Trash2,
  CheckCircle2,
  Radio,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiRequest, formatINR, subscribeOrderEvents } from '../lib/api';

const STATUS_BADGE = {
  Received: 'bg-sky-100 text-sky-800',
  Preparing: 'bg-amber-100 text-amber-800',
  Ready: 'bg-lime-100 text-lime-800',
  'Out for Delivery': 'bg-orange-100 text-orange-800',
  Completed: 'bg-emerald-100 text-emerald-800',
  Rejected: 'bg-rose-100 text-rose-800',
};

export default function CustomerPortalModal({ open, onClose }) {
  const { user, login, register, logout, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState('orders'); // orders | addresses | profile | track
  const [authMode, setAuthMode] = useState('login'); // login | register | track
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [regForm, setRegForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [orders, setOrders] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [newAddr, setNewAddr] = useState({ label: 'Home', full_address: '', landmark: '', pincode: '', is_default: true });
  const [profileForm, setProfileForm] = useState({ name: '', phone: '', currentPassword: '', newPassword: '' });
  const [trackCode, setTrackCode] = useState('');
  const [trackedOrder, setTrackedOrder] = useState(null);

  useEffect(() => {
    if (!open || !user) return;
    setProfileForm({ name: user.name, phone: user.phone, currentPassword: '', newPassword: '' });
    apiRequest('/api/orders/my').then((d) => setOrders(d.orders || [])).catch(() => {});
    apiRequest('/api/addresses').then((d) => setAddresses(d.addresses || [])).catch(() => {});
  }, [open, user]);

  // Real-time order updates for logged-in customer or tracked order
  useEffect(() => {
    if (!open) return;
    const unsub = subscribeOrderEvents({
      orderCode: trackedOrder?.order_code,
      onEvent: (_type, payload) => {
        const updated = payload?.order;
        if (!updated) return;
        setOrders((prev) =>
          prev.some((o) => o.id === updated.id)
            ? prev.map((o) => (o.id === updated.id ? updated : o))
            : [updated, ...prev]
        );
        if (trackedOrder && trackedOrder.order_code === updated.order_code) {
          setTrackedOrder(updated);
        }
      },
    });
    return unsub;
  }, [open, trackedOrder?.order_code]);

  if (!open) return null;

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      await login(loginForm.email, loginForm.password);
      showToast('Welcome back to JUICEEE!');
      setTab('orders');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    try {
      await register(regForm);
      showToast('Account created! Sip fresh.');
      setTab('orders');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleTrackOrder = async (e) => {
    e.preventDefault();
    if (!trackCode.trim()) return;
    try {
      const data = await apiRequest(`/api/orders/track/${encodeURIComponent(trackCode.trim())}`);
      setTrackedOrder(data.order);
    } catch (err) {
      setTrackedOrder(null);
      showToast(err.message, 'error');
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    try {
      const data = await apiRequest('/api/addresses', { method: 'POST', body: newAddr });
      const list = await apiRequest('/api/addresses');
      setAddresses(list.addresses || [data.address]);
      setNewAddr({ label: 'Home', full_address: '', landmark: '', pincode: '', is_default: false });
      showToast('Address saved!');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteAddress = async (id) => {
    try {
      await apiRequest(`/api/addresses/${id}`, { method: 'DELETE' });
      setAddresses((prev) => prev.filter((a) => a.id !== id));
      showToast('Address deleted');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/api/auth/profile', { method: 'PUT', body: profileForm });
      await refreshUser();
      setProfileForm((p) => ({ ...p, currentPassword: '', newPassword: '' }));
      showToast('Profile updated successfully!');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-emerald-950/35 backdrop-blur-md">
      <div className="glass-panel rounded-[2.25rem] max-w-3xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-8 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 glass-pill w-10 h-10 rounded-full flex items-center justify-center text-emerald-950 cursor-pointer"
          aria-label="Close portal"
        >
          <X className="w-5 h-5" />
        </button>

        {!user ? (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'login', label: 'Customer Login' },
                { id: 'register', label: 'Create Account' },
                { id: 'track', label: 'Track Guest Order' },
              ].map((m) => (
                <button
                  key={m.id}
                  onClick={() => setAuthMode(m.id)}
                  className={`px-4 py-2 rounded-full text-xs font-extrabold cursor-pointer ${
                    authMode === m.id ? 'btn-liquid-primary' : 'glass-pill text-emerald-950'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {authMode === 'login' && (
              <form onSubmit={handleLogin} className="space-y-4 max-w-md">
                <div>
                  <h2 className="font-display text-2xl font-black text-emerald-950">Welcome Back</h2>
                  <p className="text-xs text-emerald-900/70">
                    Sign in to view order history, track live deliveries & manage saved addresses.
                  </p>
                </div>
                <input
                  required
                  type="email"
                  value={loginForm.email}
                  onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                  placeholder="Email address"
                  className="w-full glass-input rounded-xl px-4 py-3 text-sm"
                />
                <input
                  required
                  type="password"
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                  placeholder="Password"
                  className="w-full glass-input rounded-xl px-4 py-3 text-sm"
                />
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    className="btn-liquid-primary px-6 py-3 rounded-2xl font-display font-extrabold text-sm cursor-pointer"
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => setLoginForm({ email: 'aarav@example.com', password: 'Fresh@123' })}
                    className="glass-pill px-4 py-2.5 rounded-2xl text-xs font-bold text-emerald-900 cursor-pointer"
                  >
                    Fill Demo Customer
                  </button>
                </div>
              </form>
            )}

            {authMode === 'register' && (
              <form onSubmit={handleRegister} className="space-y-3 max-w-md">
                <h2 className="font-display text-2xl font-black text-emerald-950">Join JUICEEE</h2>
                <input
                  required
                  type="text"
                  value={regForm.name}
                  onChange={(e) => setRegForm({ ...regForm, name: e.target.value })}
                  placeholder="Full Name"
                  className="w-full glass-input rounded-xl px-4 py-2.5 text-sm"
                />
                <input
                  required
                  type="email"
                  value={regForm.email}
                  onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                  placeholder="Email Address"
                  className="w-full glass-input rounded-xl px-4 py-2.5 text-sm"
                />
                <input
                  required
                  type="tel"
                  value={regForm.phone}
                  onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                  placeholder="10-digit Mobile Number"
                  className="w-full glass-input rounded-xl px-4 py-2.5 text-sm"
                />
                <input
                  required
                  type="password"
                  value={regForm.password}
                  onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                  placeholder="Create Password (min 6 chars)"
                  className="w-full glass-input rounded-xl px-4 py-2.5 text-sm"
                />
                <button
                  type="submit"
                  className="btn-liquid-primary px-6 py-3 rounded-2xl font-display font-extrabold text-sm cursor-pointer"
                >
                  Create Account
                </button>
              </form>
            )}

            {authMode === 'track' && (
              <div className="space-y-4">
                <h2 className="font-display text-2xl font-black text-emerald-950">Track Any Order Live</h2>
                <form onSubmit={handleTrackOrder} className="flex gap-2 max-w-md">
                  <input
                    type="text"
                    value={trackCode}
                    onChange={(e) => setTrackCode(e.target.value.toUpperCase())}
                    placeholder="Enter Order ID (e.g. JCE-2026-1003)"
                    className="flex-1 glass-input rounded-xl px-4 py-2.5 text-sm uppercase font-bold"
                  />
                  <button
                    type="submit"
                    className="btn-liquid-primary px-5 py-2.5 rounded-xl font-bold text-sm inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Search className="w-4 h-4" /> Track
                  </button>
                </form>
                {trackedOrder && (
                  <div className="glass-card rounded-2xl p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-display font-black text-base text-emerald-950">
                        {trackedOrder.order_code}
                      </span>
                      <span className={`px-3 py-1 rounded-full text-xs font-extrabold ${STATUS_BADGE[trackedOrder.status] || ''}`}>
                        {trackedOrder.status}
                      </span>
                    </div>
                    <p className="text-xs text-emerald-900/75">
                      {trackedOrder.customer_name} · {trackedOrder.order_type} · {formatINR(trackedOrder.total_amount)}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            {/* Signed In Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 pr-10">
              <div>
                <h2 className="font-display text-2xl font-black text-emerald-950">
                  Hi, {user.name}
                </h2>
                <p className="text-xs text-emerald-900/70">{user.email} · {user.phone}</p>
              </div>
              <button
                onClick={() => {
                  logout();
                  showToast('Logged out');
                }}
                className="glass-pill px-4 py-2 rounded-xl text-xs font-bold text-rose-600 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" /> Logout
              </button>
            </div>

            {/* Tabs */}
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'orders', label: 'Order History', icon: Package },
                { id: 'addresses', label: 'Saved Addresses', icon: MapPin },
                { id: 'profile', label: 'Profile Settings', icon: User },
                { id: 'track', label: 'Track Order ID', icon: Radio },
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    onClick={() => setTab(t.id)}
                    className={`px-4 py-2 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer ${
                      tab === t.id ? 'btn-liquid-primary' : 'glass-pill text-emerald-950'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" /> {t.label}
                  </button>
                );
              })}
            </div>

            {tab === 'orders' && (
              <div className="space-y-3">
                {orders.length === 0 ? (
                  <p className="text-sm text-emerald-900/70">No orders placed yet.</p>
                ) : (
                  orders.map((ord) => (
                    <div key={ord.id} className="glass-card rounded-2xl p-4 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-display font-black text-emerald-950">{ord.order_code}</span>
                          <span className="text-xs text-emerald-800/65 ml-2">{ord.created_at}</span>
                        </div>
                        <span className={`px-3 py-1 rounded-full text-xs font-extrabold ${STATUS_BADGE[ord.status] || ''}`}>
                          {ord.status}
                        </span>
                      </div>
                      <div className="text-xs text-emerald-900/80 space-y-0.5">
                        {ord.items?.map((it) => (
                          <div key={it.id} className="flex justify-between">
                            <span>
                              {it.quantity}× {it.product_name} ({it.size})
                            </span>
                            <span>{formatINR(it.line_total)}</span>
                          </div>
                        ))}
                      </div>
                      <div className="pt-2 border-t border-white/60 flex justify-between text-xs font-bold text-emerald-950">
                        <span>{ord.order_type} · {ord.payment_method}</span>
                        <span className="text-sm font-black">{formatINR(ord.total_amount)}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === 'addresses' && (
              <div className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-3">
                  {addresses.map((addr) => (
                    <div key={addr.id} className="glass-card rounded-2xl p-4 flex justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-display font-extrabold text-sm text-emerald-950">{addr.label}</span>
                          {Boolean(addr.is_default) && (
                            <span className="px-2 py-0.5 rounded-full bg-lime-200 text-emerald-900 text-[10px] font-bold">
                              Default
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-emerald-900/80 mt-1">{addr.full_address}</p>
                        <p className="text-[11px] text-emerald-800/65">
                          {addr.landmark} {addr.pincode && `· ${addr.pincode}`}
                        </p>
                      </div>
                      <button
                        onClick={() => handleDeleteAddress(addr.id)}
                        className="text-rose-500 p-1 self-start cursor-pointer"
                        aria-label="Delete address"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleAddAddress} className="glass-pill rounded-2xl p-4 space-y-3">
                  <p className="text-xs font-extrabold text-emerald-950 flex items-center gap-1.5">
                    <Plus className="w-4 h-4" /> Add New Delivery Address
                  </p>
                  <div className="grid sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={newAddr.label}
                      onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })}
                      placeholder="Label (Home/Work)"
                      className="glass-input rounded-xl px-3 py-2 text-xs"
                    />
                    <input
                      type="text"
                      value={newAddr.landmark}
                      onChange={(e) => setNewAddr({ ...newAddr, landmark: e.target.value })}
                      placeholder="Landmark"
                      className="glass-input rounded-xl px-3 py-2 text-xs"
                    />
                    <input
                      type="text"
                      value={newAddr.pincode}
                      onChange={(e) => setNewAddr({ ...newAddr, pincode: e.target.value })}
                      placeholder="Pincode"
                      className="glass-input rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <input
                    required
                    type="text"
                    value={newAddr.full_address}
                    onChange={(e) => setNewAddr({ ...newAddr, full_address: e.target.value })}
                    placeholder="Complete street address"
                    className="w-full glass-input rounded-xl px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    className="btn-liquid-primary px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer"
                  >
                    Save Address
                  </button>
                </form>
              </div>
            )}

            {tab === 'profile' && (
              <form onSubmit={handleSaveProfile} className="space-y-3 max-w-md">
                <div>
                  <label className="text-xs font-bold text-emerald-900 block mb-1">Full Name</label>
                  <input
                    required
                    type="text"
                    value={profileForm.name}
                    onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                    className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-emerald-900 block mb-1">Mobile Number</label>
                  <input
                    required
                    type="tel"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div className="pt-2 border-t border-white/60 grid sm:grid-cols-2 gap-2">
                  <input
                    type="password"
                    value={profileForm.currentPassword}
                    onChange={(e) => setProfileForm({ ...profileForm, currentPassword: e.target.value })}
                    placeholder="Current password (optional)"
                    className="glass-input rounded-xl px-3 py-2 text-xs"
                  />
                  <input
                    type="password"
                    value={profileForm.newPassword}
                    onChange={(e) => setProfileForm({ ...profileForm, newPassword: e.target.value })}
                    placeholder="New password"
                    className="glass-input rounded-xl px-3 py-2 text-xs"
                  />
                </div>
                <button
                  type="submit"
                  className="btn-liquid-primary px-5 py-2.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" /> Save Profile
                </button>
              </form>
            )}

            {tab === 'track' && (
              <div className="space-y-4">
                <form onSubmit={handleTrackOrder} className="flex gap-2 max-w-md">
                  <input
                    type="text"
                    value={trackCode}
                    onChange={(e) => setTrackCode(e.target.value.toUpperCase())}
                    placeholder="Order ID (e.g. JCE-2026-1003)"
                    className="flex-1 glass-input rounded-xl px-4 py-2.5 text-sm uppercase font-bold"
                  />
                  <button
                    type="submit"
                    className="btn-liquid-primary px-5 py-2.5 rounded-xl font-bold text-sm cursor-pointer"
                  >
                    Track
                  </button>
                </form>
                {trackedOrder && (
                  <div className="glass-card rounded-2xl p-4 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-display font-black text-emerald-950">{trackedOrder.order_code}</span>
                      <span className={`px-3 py-1 rounded-full text-xs font-extrabold ${STATUS_BADGE[trackedOrder.status] || ''}`}>
                        {trackedOrder.status}
                      </span>
                    </div>
                    <p className="text-xs text-emerald-900/75">
                      {trackedOrder.customer_name} · {trackedOrder.delivery_address}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
