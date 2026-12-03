import React, { useEffect, useState } from 'react';
import {
  X,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  Tag,
  ArrowRight,
  MessageCircle,
  Sparkles,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { apiRequest, formatINR } from '../lib/api';

export default function CartDrawer({ onProceedToCheckout, coupons = [] }) {
  const {
    items,
    itemCount,
    subtotal,
    cartOpen,
    setCartOpen,
    updateQuantity,
    changeItemSize,
    removeItem,
    addToCart,
  } = useCart();
  const { showToast } = useToast();

  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [applying, setApplying] = useState(false);
  const [recommended, setRecommended] = useState([]);

  useEffect(() => {
    if (!cartOpen) return;
    const ids = items.map((i) => i.productId).join(',');
    apiRequest(`/api/recommendations?exclude=${ids}`)
      .then((d) => setRecommended(d.recommended || []))
      .catch(() => {});
  }, [cartOpen, items]);

  useEffect(() => {
    if (!appliedCoupon) return;
    if (subtotal === 0) {
      setAppliedCoupon(null);
      return;
    }
    apiRequest('/api/coupons/validate', {
      method: 'POST',
      body: { code: appliedCoupon.code, subtotal },
    })
      .then((res) => setAppliedCoupon(res))
      .catch(() => setAppliedCoupon(null));
  }, [subtotal]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!cartOpen) return null;

  const deliveryFee = items.length === 0 ? 0 : subtotal >= 499 ? 0 : 30;
  const discount = appliedCoupon ? appliedCoupon.discount : 0;
  const finalTotal = Math.max(0, subtotal + deliveryFee - discount);

  const handleApplyCoupon = async (codeOverride) => {
    const codeToTry = (codeOverride || couponCode).trim().toUpperCase();
    if (!codeToTry) return;
    setApplying(true);
    try {
      const res = await apiRequest('/api/coupons/validate', {
        method: 'POST',
        body: { code: codeToTry, subtotal },
      });
      setAppliedCoupon(res);
      setCouponCode(res.code);
      showToast(`Coupon ${res.code} applied — you saved ${formatINR(res.discount)}!`);
    } catch (err) {
      setAppliedCoupon(null);
      showToast(err.message, 'error');
    } finally {
      setApplying(false);
    }
  };

  const whatsappText = encodeURIComponent(
    `Hi JUICEEE! I'd like to order:\n${items
      .map((i) => `• ${i.quantity}x ${i.name} (${i.size}) - ₹${i.unitPrice * i.quantity}`)
      .join('\n')}\nEstimated Total: ₹${finalTotal}`
  );

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-emerald-950/35 backdrop-blur-sm">
      <div className="w-full max-w-md h-full glass-panel rounded-l-[2rem] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/60 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-lime-400 to-emerald-500 flex items-center justify-center text-emerald-950 shadow">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-black text-lg text-emerald-950">Your Juice Cart</h2>
              <p className="text-xs font-semibold text-emerald-800/70">
                {itemCount} {itemCount === 1 ? 'drink' : 'drinks'} selected
              </p>
            </div>
          </div>
          <button
            onClick={() => setCartOpen(false)}
            className="glass-pill w-9 h-9 rounded-full flex items-center justify-center text-emerald-950 cursor-pointer"
            aria-label="Close cart"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Cart Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {items.length === 0 ? (
            <div className="text-center py-12 space-y-3">
              <div className="text-5xl">🥤</div>
              <h3 className="font-display text-xl font-black text-emerald-950">Your cart is empty</h3>
              <p className="text-xs text-emerald-900/70 max-w-xs mx-auto">
                Add freshly pressed juices, thick shakes, or royal faloodas to begin your order.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((item) => (
                <div key={item.key} className="glass-card rounded-2xl p-3 flex gap-3 items-center">
                  <img
                    src={item.image_url}
                    alt={item.name}
                    className="w-16 h-16 rounded-xl object-cover shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-display font-bold text-sm text-emerald-950 truncate">{item.name}</p>
                      <button
                        onClick={() => removeItem(item.key)}
                        className="text-rose-500/80 hover:text-rose-600 p-1 cursor-pointer"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5 mt-1">
                      {['Small', 'Medium', 'Large'].map((sz) => (
                        <button
                          key={sz}
                          onClick={() => changeItemSize(item.key, sz)}
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold cursor-pointer ${
                            item.size === sz
                              ? 'bg-emerald-950 text-white'
                              : 'bg-white/70 text-emerald-900/70'
                          }`}
                        >
                          {sz}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center justify-between mt-2">
                      <div className="flex items-center glass-pill rounded-lg px-1 py-0.5">
                        <button
                          onClick={() => updateQuantity(item.key, item.quantity - 1)}
                          className="w-6 h-6 flex items-center justify-center text-emerald-950 cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-6 text-center text-xs font-extrabold">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.key, item.quantity + 1)}
                          className="w-6 h-6 flex items-center justify-center text-emerald-950 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <span className="font-display font-black text-sm text-emerald-950">
                        {formatINR(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Recommended Juices / Frequently Bought Together */}
          {recommended.length > 0 && (
            <div className="pt-2">
              <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-800/75 flex items-center gap-1.5 mb-2.5">
                <Sparkles className="w-3.5 h-3.5 text-orange-500" /> Recommended Add-Ons
              </p>
              <div className="space-y-2">
                {recommended.slice(0, 2).map((p) => (
                  <div key={p.id} className="glass-pill rounded-2xl p-2.5 flex items-center gap-2.5">
                    <img src={p.image_url} alt={p.name} className="w-10 h-10 rounded-xl object-cover" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-emerald-950 truncate">{p.name}</p>
                      <p className="text-[11px] font-bold text-emerald-700">{formatINR(p.price_medium)} · Medium</p>
                    </div>
                    <button
                      onClick={() => addToCart(p, 'Medium', 1)}
                      className="btn-liquid-primary px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer"
                    >
                      + Add
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Coupon Box */}
          {items.length > 0 && (
            <div className="glass-pill rounded-2xl p-3 space-y-2">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="w-3.5 h-3.5 text-orange-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    placeholder="Coupon code (e.g. FRESH20)"
                    className="w-full glass-input rounded-xl pl-8 pr-3 py-2 text-xs font-bold text-emerald-950 uppercase"
                  />
                </div>
                <button
                  disabled={applying}
                  onClick={() => handleApplyCoupon()}
                  className="px-3.5 py-2 rounded-xl bg-emerald-950 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  Apply
                </button>
              </div>
              {coupons.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {coupons.slice(0, 3).map((c) => (
                    <button
                      key={c.code}
                      onClick={() => handleApplyCoupon(c.code)}
                      className="text-[10px] font-extrabold px-2 py-1 rounded-lg bg-white/80 text-orange-600 hover:bg-white cursor-pointer"
                    >
                      {c.code}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Totals */}
        {items.length > 0 && (
          <div className="p-5 border-t border-white/65 bg-white/35 space-y-3">
            <div className="space-y-1.5 text-xs font-semibold text-emerald-900">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>{formatINR(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Delivery Charges {subtotal >= 499 ? '(Free ≥ ₹499)' : ''}</span>
                <span>{deliveryFee === 0 ? 'FREE' : formatINR(deliveryFee)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-700 font-bold">
                  <span>Coupon ({appliedCoupon.code})</span>
                  <span>-{formatINR(discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-display font-black text-emerald-950 pt-1.5 border-t border-white/60">
                <span>Payable Total</span>
                <span>{formatINR(finalTotal)}</span>
              </div>
            </div>

            <div className="grid grid-cols-5 gap-2">
              <a
                href={`https://wa.me/919876543210?text=${whatsappText}`}
                target="_blank"
                rel="noreferrer"
                className="col-span-2 glass-pill py-3 rounded-2xl font-bold text-xs text-emerald-900 flex items-center justify-center gap-1.5 hover:bg-white"
              >
                <MessageCircle className="w-4 h-4 text-emerald-600" />
                WhatsApp
              </a>
              <button
                onClick={() => {
                  setCartOpen(false);
                  onProceedToCheckout(appliedCoupon?.code || '');
                }}
                className="col-span-3 btn-liquid-primary py-3 rounded-2xl font-display font-extrabold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
              >
                Checkout <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
