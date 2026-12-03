import React from 'react';
import { Flame, Sparkles, Tag, Copy, Gift, ArrowRight } from 'lucide-react';
import ProductCard from './ProductCard';
import { formatINR } from '../lib/api';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';

export default function HomeShowcase({
  categories = [],
  bestsellers = [],
  coupons = [],
  combos = [],
  onSelectCategory,
  onInspectProduct,
}) {
  const { addComboToCart } = useCart();
  const { showToast } = useToast();

  const copyCoupon = (code) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    showToast(`Coupon "${code}" copied! Apply it in your cart.`);
  };

  return (
    <div className="space-y-14 pb-12">
      {/* Featured Juice Collections */}
      <section className="px-4 sm:px-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-emerald-700">
                Curated Pourings
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-black text-emerald-950 mt-1">
                Featured Collections
              </h2>
            </div>
            <button
              onClick={() => onSelectCategory('all')}
              className="glass-pill px-4 py-2 rounded-full text-xs font-bold text-emerald-950 hover:bg-white/90 inline-flex items-center gap-1.5 cursor-pointer"
            >
              View All <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => onSelectCategory(cat.slug)}
                className="glass-card rounded-3xl p-4 text-left flex flex-col justify-between min-h-[126px] cursor-pointer group"
              >
                <div
                  className="w-10 h-10 rounded-2xl flex items-center justify-center text-white font-black text-lg shadow-sm"
                  style={{
                    background: `linear-gradient(135deg, ${cat.accent_color || '#65D01E'}, #14532d)`,
                  }}
                >
                  {cat.name.slice(0, 1)}
                </div>
                <div className="mt-3">
                  <p className="font-display font-extrabold text-sm text-emerald-950 leading-tight group-hover:text-emerald-700">
                    {cat.name}
                  </p>
                  <p className="text-[11px] font-semibold text-emerald-800/65 mt-1">
                    {cat.product_count} drinks
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Best-Selling Drinks */}
      <section className="px-4 sm:px-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.2em] text-orange-600">
                <Flame className="w-3.5 h-3.5" /> Crowd Favorites
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-black text-emerald-950 mt-1">
                Best-Selling Drinks
              </h2>
            </div>
            <button
              onClick={() => onSelectCategory('all')}
              className="glass-pill px-4 py-2 rounded-full text-xs font-bold text-emerald-950 hover:bg-white/90 inline-flex items-center gap-1.5 cursor-pointer"
            >
              Full Menu <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {bestsellers.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} onInspect={onInspectProduct} />
            ))}
          </div>
        </div>
      </section>

      {/* Special Offers, Combos & Promo Coupons */}
      <section className="px-4 sm:px-6">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-5">
          {/* Special Combo Offers */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center gap-2">
              <Gift className="w-5 h-5 text-rose-500" />
              <h2 className="font-display text-2xl font-black text-emerald-950">
                Special Combo Offers
              </h2>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              {combos.map((combo) => (
                <div
                  key={combo.id}
                  className={`glass-panel rounded-3xl p-5 bg-gradient-to-br ${combo.accent} flex flex-col justify-between`}
                >
                  <div>
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/85 text-rose-600 text-xs font-black shadow-xs">
                      <Sparkles className="w-3 h-3" /> {combo.badge}
                    </span>
                    <h3 className="font-display text-xl font-black text-emerald-950 mt-3">
                      {combo.title}
                    </h3>
                    <p className="text-xs text-emerald-900/75 font-medium mt-1">{combo.subtitle}</p>
                    <div className="flex -space-x-3 mt-4">
                      {combo.items.map((item) => (
                        <img
                          key={item.id}
                          src={item.image_url}
                          alt={item.name}
                          className="w-14 h-14 rounded-2xl object-cover border-2 border-white shadow"
                        />
                      ))}
                    </div>
                  </div>
                  <div className="mt-5 pt-3 border-t border-white/60 flex items-center justify-between">
                    <div>
                      <span className="text-xs line-through text-emerald-900/50 font-bold mr-2">
                        {formatINR(combo.originalPrice)}
                      </span>
                      <span className="font-display text-xl font-black text-emerald-950">
                        {formatINR(combo.comboPrice)}
                      </span>
                    </div>
                    <button
                      onClick={() => addComboToCart(combo)}
                      className="btn-liquid-citrus px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer"
                    >
                      Add Combo
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Promotional Coupon Banner */}
          <div className="lg:col-span-5 glass-panel rounded-3xl p-6 flex flex-col justify-between bg-gradient-to-br from-lime-300/35 via-white/55 to-amber-200/40">
            <div>
              <div className="inline-flex items-center gap-1.5 glass-pill px-3 py-1 rounded-full text-xs font-extrabold text-emerald-900">
                <Tag className="w-3.5 h-3.5 text-orange-500" /> Live Juice Perks
              </div>
              <h3 className="font-display text-2xl font-black text-emerald-950 mt-3">
                Fresh Savings on Every Sip
              </h3>
              <p className="text-xs text-emerald-900/75 mt-1">
                Tap any code below to copy and unlock instant savings at checkout. Free delivery above ₹499!
              </p>

              <div className="mt-4 space-y-2.5">
                {coupons.slice(0, 3).map((c) => (
                  <button
                    key={c.code}
                    onClick={() => copyCoupon(c.code)}
                    className="w-full glass-card rounded-2xl px-4 py-3 flex items-center justify-between gap-3 text-left cursor-pointer"
                  >
                    <div>
                      <span className="font-display font-black text-sm text-orange-600 tracking-wide">
                        {c.code}
                      </span>
                      <p className="text-xs text-emerald-900/75 font-medium">{c.description}</p>
                    </div>
                    <span className="glass-pill px-2.5 py-1.5 rounded-xl text-[11px] font-bold text-emerald-950 inline-flex items-center gap-1 shrink-0">
                      <Copy className="w-3 h-3" /> Copy
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
