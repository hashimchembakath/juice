import React, { useEffect, useState } from 'react';
import {
  X,
  MapPin,
  Store,
  Truck,
  Banknote,
  Smartphone,
  CheckCircle2,
  Tag,
  MessageCircle,
  Radio,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiRequest, formatINR, subscribeOrderEvents } from '../lib/api';

const ORDER_STEPS = ['Received', 'Preparing', 'Ready', 'Out for Delivery', 'Completed'];

export default function CheckoutModal({ open, initialCoupon = '', onClose }) {
  const { items, subtotal, clearCart } = useCart();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [orderType, setOrderType] = useState('Home Delivery');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [couponCode, setCouponCode] = useState(initialCoupon);
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [notes, setNotes] = useState('');
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  useEffect(() => {
    if (!open) return;
    setCouponCode(initialCoupon || '');
    if (user) {
      setCustomerName((prev) => prev || user.name || '');
      setCustomerPhone((prev) => prev || user.phone || '');
      apiRequest('/api/addresses')
        .then((d) => {
          const addrs = d.addresses || [];
          setSavedAddresses(addrs);
          const def = addrs.find((a) => a.is_default) || addrs[0];
          if (def && !deliveryAddress) {
            setDeliveryAddress(`${def.full_address}${def.landmark ? ` (${def.landmark})` : ''}${def.pincode ? ` - ${def.pincode}` : ''}`);
          }
        })
        .catch(() => {});
    }
  }, [open, user, initialCoupon]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open || !couponCode || subtotal <= 0) {
      setAppliedCoupon(null);
      return;
    }
    apiRequest('/api/coupons/validate', {
      method: 'POST',
      body: { code: couponCode, subtotal },
    })
      .then((res) => setAppliedCoupon(res))
      .catch(() => setAppliedCoupon(null));
  }, [open, couponCode, subtotal]);

  // Real-time SSE updates once order is confirmed
  useEffect(() => {
    if (!confirmedOrder) return;
    const unsub = subscribeOrderEvents({
      orderCode: confirmedOrder.order_code,
      onEvent: (_type, payload) => {
        if (payload?.order?.order_code === confirmedOrder.order_code) {
          setConfirmedOrder(payload.order);
          showToast(`Order ${payload.order.order_code} status: ${payload.order.status}`, 'info');
        }
      },
    });
    return unsub;
  }, [confirmedOrder?.order_code, showToast]);

  if (!open) return null;

  const deliveryFee = orderType === 'Home Delivery' ? (subtotal >= 499 ? 0 : 30) : 0;
  const discount = appliedCoupon ? appliedCoupon.discount : 0;
  const totalPayable = Math.max(0, subtotal + deliveryFee - discount);

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    try {
      const res = await apiRequest('/api/coupons/validate', {
        method: 'POST',
        body: { code: couponCode.trim(), subtotal },
      });
      setAppliedCoupon(res);
      showToast(`Coupon ${res.code} applied!`);
    } catch (err) {
      setAppliedCoupon(null);
      showToast(err.message, 'error');
    }
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        customerName,
        customerPhone,
        deliveryAddress,
        orderType,
        paymentMethod,
        couponCode: appliedCoupon?.code || '',
        notes,
        items: items.map((i) => ({
          productId: i.productId,
          size: i.size,
          quantity: i.quantity,
        })),
      };
      const data = await apiRequest('/api/orders', { method: 'POST', body: payload });
      setConfirmedOrder(data.order);
      clearCart();
      showToast(`Order ${data.order.order_code} placed!`);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setConfirmedOrder(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-emerald-950/40 backdrop-blur-md">
      <div className="glass-panel rounded-[2.25rem] max-w-4xl w-full max-h-[92vh] overflow-y-auto p-5 sm:p-8 relative">
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 glass-pill w-10 h-10 rounded-full flex items-center justify-center text-emerald-950 cursor-pointer"
          aria-label="Close checkout"
        >
          <X className="w-5 h-5" />
        </button>

        {confirmedOrder ? (
          <div className="space-y-6 py-2">
            <div className="text-center space-y-2">
              <div className="w-16 h-16 mx-auto rounded-3xl bg-gradient-to-br from-lime-400 to-emerald-500 flex items-center justify-center text-emerald-950 shadow-lg">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <span className="inline-flex items-center gap-1.5 glass-pill px-3 py-1 rounded-full text-xs font-extrabold text-emerald-800">
                <Radio className="w-3.5 h-3.5 text-emerald-600 animate-pulse" /> Live Real-Time Tracking Active
              </span>
              <h2 className="font-display text-3xl font-black text-emerald-950">Order Confirmed!</h2>
              <p className="text-sm text-emerald-900/75">
                Order ID:{' '}
                <span className="font-display font-black text-orange-600 text-base">
                  {confirmedOrder.order_code}
                </span>
              </p>
            </div>

            {/* Live Status Stepper */}
            <div className="glass-card rounded-3xl p-5">
              {confirmedOrder.status === 'Rejected' ? (
                <div className="text-center text-rose-600 font-bold">
                  This order was rejected by the store. Any UPI payment is refunded automatically.
                </div>
              ) : (
                <div className="grid grid-cols-5 gap-2">
                  {ORDER_STEPS.map((step, idx) => {
                    const activeIdx = ORDER_STEPS.indexOf(confirmedOrder.status);
                    const done = idx <= activeIdx;
                    return (
                      <div key={step} className="text-center">
                        <div
                          className={`h-2 rounded-full mb-2 transition-all ${
                            done ? 'bg-gradient-to-r from-lime-400 to-emerald-500' : 'bg-emerald-950/10'
                          }`}
                        />
                        <span
                          className={`text-[11px] font-bold block ${
                            done ? 'text-emerald-950' : 'text-emerald-900/45'
                          }`}
                        >
                          {step}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="glass-pill rounded-2xl p-4 space-y-1.5 text-xs">
                <p className="font-extrabold uppercase tracking-wider text-emerald-800/65">Order Details</p>
                <p className="font-bold text-emerald-950">{confirmedOrder.customer_name} · {confirmedOrder.customer_phone}</p>
                <p className="text-emerald-900/80">{confirmedOrder.order_type} — {confirmedOrder.delivery_address}</p>
                <p className="text-emerald-900/80">
                  Payment: <span className="font-bold">{confirmedOrder.payment_method}</span> ({confirmedOrder.payment?.status})
                </p>
              </div>
              <div className="glass-pill rounded-2xl p-4 space-y-1.5 text-xs">
                <p className="font-extrabold uppercase tracking-wider text-emerald-800/65">Items Summary</p>
                {confirmedOrder.items?.map((it) => (
                  <div key={it.id} className="flex justify-between font-semibold text-emerald-950">
                    <span>
                      {it.quantity}× {it.product_name} ({it.size})
                    </span>
                    <span>{formatINR(it.line_total)}</span>
                  </div>
                ))}
                <div className="flex justify-between font-black text-sm text-emerald-950 pt-1.5 border-t border-white/60">
                  <span>Total Paid / Due</span>
                  <span>{formatINR(confirmedOrder.total_amount)}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-3">
              <a
                href={`https://wa.me/919876543210?text=${encodeURIComponent(
                  `Hi JUICEEE, checking on my order ${confirmedOrder.order_code} (${formatINR(confirmedOrder.total_amount)}).`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="glass-pill px-5 py-3 rounded-2xl text-sm font-bold text-emerald-950 inline-flex items-center gap-2"
              >
                <MessageCircle className="w-4 h-4 text-emerald-600" /> Track via WhatsApp
              </a>
              <button
                onClick={handleClose}
                className="btn-liquid-primary px-7 py-3 rounded-2xl font-display font-extrabold text-sm cursor-pointer"
              >
                Back to Storefront
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handlePlaceOrder} className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-4">
              <div>
                <h2 className="font-display text-2xl font-black text-emerald-950">Complete Your Order</h2>
                <p className="text-xs text-emerald-900/70">
                  {user ? `Ordering as ${user.name}` : 'Guest checkout enabled — no account required.'}
                </p>
              </div>

              {/* Order Type */}
              <div className="grid grid-cols-2 gap-3">
                {[
                  { id: 'Home Delivery', icon: Truck, sub: 'Free ≥ ₹499 (else ₹30)' },
                  { id: 'Pickup', icon: Store, sub: 'Ready in 10 mins · ₹0 fee' },
                ].map((opt) => {
                  const Icon = opt.icon;
                  return (
                    <button
                      type="button"
                      key={opt.id}
                      onClick={() => setOrderType(opt.id)}
                      className={`p-3.5 rounded-2xl text-left border transition cursor-pointer ${
                        orderType === opt.id
                          ? 'bg-emerald-950 text-white border-emerald-950 shadow'
                          : 'glass-pill text-emerald-950 hover:bg-white'
                      }`}
                    >
                      <Icon className="w-5 h-5 mb-1.5" />
                      <p className="font-display font-extrabold text-sm">{opt.id}</p>
                      <p className={`text-[11px] ${orderType === opt.id ? 'text-white/75' : 'text-emerald-800/70'}`}>
                        {opt.sub}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Customer Info */}
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-emerald-900 block mb-1">Full Name *</label>
                  <input
                    required
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Aarav Sharma"
                    className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-emerald-900 block mb-1">Mobile Number *</label>
                  <input
                    required
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="10-digit mobile number"
                    className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              {/* Saved Addresses & Delivery Address */}
              {orderType === 'Home Delivery' && (
                <div className="space-y-2">
                  {savedAddresses.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {savedAddresses.map((addr) => (
                        <button
                          type="button"
                          key={addr.id}
                          onClick={() =>
                            setDeliveryAddress(
                              `${addr.full_address}${addr.landmark ? ` (${addr.landmark})` : ''}${addr.pincode ? ` - ${addr.pincode}` : ''}`
                            )
                          }
                          className="glass-pill px-3 py-1.5 rounded-xl text-xs font-bold text-emerald-950 inline-flex items-center gap-1 hover:bg-white cursor-pointer"
                        >
                          <MapPin className="w-3.5 h-3.5 text-orange-500" /> Use {addr.label}
                        </button>
                      ))}
                    </div>
                  )}
                  <label className="text-xs font-bold text-emerald-900 block">Delivery Address *</label>
                  <textarea
                    required
                    rows={2}
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="House/Flat No, Street, Landmark, Pincode"
                    className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
              )}

              {/* Payment Method */}
              <div>
                <label className="text-xs font-bold text-emerald-900 block mb-2">Payment Method</label>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { id: 'UPI', label: 'UPI (GPay / PhonePe)', icon: Smartphone },
                    { id: 'Cash on Delivery', label: 'Cash on Delivery', icon: Banknote },
                  ].map((pm) => {
                    const Icon = pm.icon;
                    return (
                      <button
                        type="button"
                        key={pm.id}
                        onClick={() => setPaymentMethod(pm.id)}
                        className={`p-3 rounded-2xl flex items-center gap-2.5 border text-left cursor-pointer ${
                          paymentMethod === pm.id
                            ? 'bg-emerald-950 text-white border-emerald-950'
                            : 'glass-pill text-emerald-950'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="text-xs font-bold">{pm.label}</span>
                      </button>
                    );
                  })}
                </div>
                {paymentMethod === 'UPI' && (
                  <div className="mt-2 glass-pill rounded-xl px-3.5 py-2 text-xs text-emerald-900/80">
                    Instant UPI payment to <span className="font-extrabold text-emerald-950">juiceee@upi</span> verified upon order placement.
                  </div>
                )}
              </div>

              <div>
                <label className="text-xs font-bold text-emerald-900 block mb-1">Special Instructions (Optional)</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Less ice, extra mint, ring bell..."
                  className="w-full glass-input rounded-xl px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            {/* Order Summary Right Column */}
            <div className="lg:col-span-5 glass-card rounded-3xl p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <h3 className="font-display font-black text-lg text-emerald-950">Order Summary</h3>
                <div className="max-h-52 overflow-y-auto space-y-2 pr-1">
                  {items.map((item) => (
                    <div key={item.key} className="flex items-center justify-between text-xs gap-2">
                      <span className="font-semibold text-emerald-950">
                        {item.quantity}× {item.name} <span className="text-emerald-700">({item.size})</span>
                      </span>
                      <span className="font-bold text-emerald-950 shrink-0">
                        {formatINR(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex gap-2 pt-2">
                  <div className="relative flex-1">
                    <Tag className="w-3.5 h-3.5 text-orange-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                      placeholder="Coupon code"
                      className="w-full glass-input rounded-xl pl-8 pr-2 py-2 text-xs font-bold uppercase"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    className="px-3 py-2 rounded-xl bg-emerald-950 text-white text-xs font-bold cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
              </div>

              <div className="space-y-2 pt-3 border-t border-white/65 text-xs font-semibold">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>{formatINR(subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Delivery Fee</span>
                  <span>{deliveryFee === 0 ? 'FREE' : formatINR(deliveryFee)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-bold">
                    <span>Discount ({appliedCoupon?.code})</span>
                    <span>-{formatINR(discount)}</span>
                  </div>
                )}
                <div className="flex justify-between font-display text-xl font-black text-emerald-950 pt-2 border-t border-white/65">
                  <span>Total</span>
                  <span>{formatINR(totalPayable)}</span>
                </div>

                <button
                  disabled={submitting || items.length === 0}
                  type="submit"
                  className="w-full mt-2 btn-liquid-primary py-3.5 rounded-2xl font-display font-extrabold text-base cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Placing Order...' : `Place Order · ${formatINR(totalPayable)}`}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
