import React, { useEffect, useState } from 'react';
import { X, ShoppingBag, Sparkles, Flame, Plus } from 'lucide-react';
import { apiRequest, formatINR } from '../lib/api';
import { useCart, getPriceForSize } from '../context/CartContext';

export default function ProductDetailModal({ product, onClose }) {
  const { addToCart } = useCart();
  const [size, setSize] = useState('Medium');
  const [paired, setPaired] = useState([]);

  useEffect(() => {
    if (!product) return;
    let active = true;
    apiRequest(`/api/products/${product.id}`)
      .then((data) => {
        if (active) setPaired(data.frequentlyBoughtTogether || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [product]);

  if (!product) return null;

  const ingredients = String(product.ingredients || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-emerald-950/35 backdrop-blur-md">
      <div className="glass-panel rounded-[2rem] max-w-3xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-8 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 glass-pill w-10 h-10 rounded-full flex items-center justify-center text-emerald-950 hover:bg-white cursor-pointer"
          aria-label="Close details"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid md:grid-cols-2 gap-6 items-start">
          <div className="rounded-3xl overflow-hidden aspect-square border border-white/80 shadow-lg">
            <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="glass-pill px-3 py-1 rounded-full text-xs font-bold text-emerald-800">
                {product.category_name}
              </span>
              {Boolean(product.is_bestseller) && (
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-orange-500 text-white inline-flex items-center gap-1">
                  <Flame className="w-3 h-3" /> Bestseller
                </span>
              )}
              {Boolean(product.is_new) && (
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-lime-400 text-emerald-950 inline-flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> New
                </span>
              )}
            </div>

            <h2 className="font-display text-2xl sm:text-3xl font-black text-emerald-950">
              {product.name}
            </h2>
            <p className="text-sm text-emerald-900/80 leading-relaxed">{product.description}</p>

            {ingredients.length > 0 && (
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-900/60 mb-2">
                  Fresh Ingredients
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {ingredients.map((ing) => (
                    <span
                      key={ing}
                      className="glass-pill px-2.5 py-1 rounded-full text-xs font-semibold text-emerald-950"
                    >
                      {ing}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-900/60 mb-2">
                Select Size
              </p>
              <div className="grid grid-cols-3 gap-2">
                {['Small', 'Medium', 'Large'].map((s) => (
                  <button
                    key={s}
                    onClick={() => setSize(s)}
                    className={`p-2.5 rounded-2xl border text-center transition cursor-pointer ${
                      size === s
                        ? 'bg-emerald-950 text-white border-emerald-950 shadow'
                        : 'glass-pill text-emerald-950 hover:bg-white'
                    }`}
                  >
                    <span className="block text-xs font-bold">{s}</span>
                    <span className="block text-sm font-black mt-0.5">
                      {formatINR(getPriceForSize(product, s))}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <button
              disabled={!product.is_available}
              onClick={() => {
                addToCart(product, size, 1);
                onClose();
              }}
              className="w-full btn-liquid-primary py-3.5 rounded-2xl font-display font-extrabold text-base inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <ShoppingBag className="w-5 h-5" />
              Add {size} · {formatINR(getPriceForSize(product, size))}
            </button>
          </div>
        </div>

        {/* Frequently Bought Together */}
        {paired.length > 0 && (
          <div className="mt-7 pt-5 border-t border-white/70">
            <h3 className="font-display font-extrabold text-base text-emerald-950 mb-3">
              Frequently Bought Together
            </h3>
            <div className="grid sm:grid-cols-3 gap-3">
              {paired.map((p) => (
                <div key={p.id} className="glass-card rounded-2xl p-3 flex items-center gap-3">
                  <img src={p.image_url} alt={p.name} className="w-12 h-12 rounded-xl object-cover shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-emerald-950 truncate">{p.name}</p>
                    <p className="text-xs font-extrabold text-emerald-700">{formatINR(p.price_medium)}</p>
                  </div>
                  <button
                    onClick={() => addToCart(p, 'Medium', 1)}
                    className="w-8 h-8 rounded-xl btn-liquid-primary flex items-center justify-center shrink-0 cursor-pointer"
                    title={`Add ${p.name}`}
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
