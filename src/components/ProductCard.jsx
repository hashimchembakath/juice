import React, { useState } from 'react';
import { Plus, Minus, ShoppingBag, Flame, Sparkles, Clock, Eye } from 'lucide-react';
import { useCart, getPriceForSize } from '../context/CartContext';
import { formatINR } from '../lib/api';

const SIZES = ['Small', 'Medium', 'Large'];

export default function ProductCard({ product, onInspect }) {
  const { addToCart } = useCart();
  const [size, setSize] = useState('Medium');
  const [qty, setQty] = useState(1);

  const price = getPriceForSize(product, size);
  const unavailable = !product.is_available;

  const handleAdd = () => {
    if (unavailable) return;
    addToCart(product, size, qty);
    setQty(1);
  };

  return (
    <article
      className={`glass-card rounded-[1.75rem] p-4 flex flex-col justify-between relative overflow-hidden ${
        unavailable ? 'opacity-70' : ''
      }`}
    >
      <div>
        {/* Image & Badges */}
        <div
          onClick={() => onInspect?.(product)}
          className="relative rounded-2xl overflow-hidden aspect-square bg-white/60 cursor-pointer group"
        >
          <img
            src={product.image_url}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />

          <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
            {Boolean(product.is_bestseller) && (
              <span className="px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-gradient-to-r from-orange-500 to-rose-500 text-white shadow inline-flex items-center gap-1">
                <Flame className="w-3 h-3" /> Bestseller
              </span>
            )}
            {Boolean(product.is_new) && (
              <span className="px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-gradient-to-r from-lime-400 to-emerald-500 text-emerald-950 shadow inline-flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> New
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onInspect?.(product);
            }}
            className="absolute bottom-2.5 right-2.5 glass-pill w-8 h-8 rounded-full flex items-center justify-center text-emerald-950 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
            title="View ingredients & pairings"
          >
            <Eye className="w-4 h-4" />
          </button>

          {unavailable && (
            <div className="absolute inset-0 bg-emerald-950/45 backdrop-blur-xs flex items-center justify-center">
              <span className="glass-panel px-4 py-1.5 rounded-full text-xs font-extrabold text-rose-700">
                Currently Sold Out
              </span>
            </div>
          )}
        </div>

        {/* Details */}
        <div className="mt-3.5 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700/80">
              {product.category_name}
            </span>
            <span className="text-[11px] font-semibold text-emerald-800/65 inline-flex items-center gap-1">
              <Clock className="w-3 h-3" /> {product.prep_time_mins}m · {product.calories} kcal
            </span>
          </div>

          <h3
            onClick={() => onInspect?.(product)}
            className="font-display font-extrabold text-lg text-emerald-950 leading-snug cursor-pointer hover:text-emerald-700 transition-colors"
          >
            {product.name}
          </h3>

          <p className="text-xs text-emerald-900/75 line-clamp-2 leading-relaxed">
            {product.description}
          </p>
        </div>
      </div>

      {/* Size Selector, Price, Qty & Add to Cart */}
      <div className="mt-4 pt-3 border-t border-white/60 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 bg-white/55 p-1 rounded-xl border border-white/70">
            {SIZES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSize(s)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition cursor-pointer ${
                  size === s
                    ? 'bg-emerald-950 text-white shadow-sm'
                    : 'text-emerald-900/75 hover:bg-white/70'
                }`}
              >
                {s[0]}
              </button>
            ))}
          </div>
          <div className="text-right">
            <span className="font-display text-xl font-black text-emerald-950">{formatINR(price)}</span>
            <span className="block text-[10px] font-semibold text-emerald-800/60">{size}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center glass-pill rounded-xl px-1.5 py-1">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-white/80 text-emerald-950 cursor-pointer"
              aria-label="Decrease quantity"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="w-6 text-center text-xs font-extrabold text-emerald-950">{qty}</span>
            <button
              type="button"
              onClick={() => setQty((q) => Math.min(20, q + 1))}
              className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-white/80 text-emerald-950 cursor-pointer"
              aria-label="Increase quantity"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            disabled={unavailable}
            onClick={handleAdd}
            className={`flex-1 py-2.5 px-3 rounded-xl font-display font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer ${
              unavailable
                ? 'bg-emerald-950/15 text-emerald-950/40 cursor-not-allowed'
                : 'btn-liquid-primary'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            {unavailable ? 'Unavailable' : 'Add to Cart'}
          </button>
        </div>
      </div>
    </article>
  );
}
