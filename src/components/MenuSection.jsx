import React, { useMemo, useState } from 'react';
import { Search, SlidersHorizontal, X, Sparkles, RefreshCw } from 'lucide-react';
import ProductCard from './ProductCard';
import { formatINR } from '../lib/api';

export default function MenuSection({
  categories = [],
  products = [],
  selectedCategory,
  onSelectCategory,
  onInspectProduct,
  loading,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [priceBucket, setPriceBucket] = useState('all');
  const [maxPrice, setMaxPrice] = useState(300);
  const [sortBy, setSortBy] = useState('popular');

  const suggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.ingredients.toLowerCase().includes(q) ||
          p.category_name.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [products, searchQuery]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = products.filter((p) => {
      if (selectedCategory !== 'all' && p.category_slug !== selectedCategory) return false;
      if (q) {
        const hit =
          p.name.toLowerCase().includes(q) ||
          p.ingredients.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.category_name.toLowerCase().includes(q);
        if (!hit) return false;
      }
      if (priceBucket === 'under150' && p.price_medium >= 150) return false;
      if (priceBucket === '150to200' && (p.price_medium < 150 || p.price_medium > 200)) return false;
      if (priceBucket === 'above200' && p.price_medium <= 200) return false;
      if (p.price_medium > maxPrice) return false;
      return true;
    });

    list = [...list].sort((a, b) => {
      if (a.is_available !== b.is_available) return b.is_available - a.is_available;
      if (sortBy === 'price_asc') return a.price_medium - b.price_medium;
      if (sortBy === 'price_desc') return b.price_medium - a.price_medium;
      if (sortBy === 'newest') return (b.is_new - a.is_new) || (b.id - a.id);
      return b.popularity_score - a.popularity_score;
    });

    return list;
  }, [products, selectedCategory, searchQuery, priceBucket, maxPrice, sortBy]);

  const resetFilters = () => {
    setSearchQuery('');
    onSelectCategory('all');
    setPriceBucket('all');
    setMaxPrice(300);
    setSortBy('popular');
  };

  return (
    <section id="menu" className="py-10 sm:py-14 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.2em] text-emerald-700">
              <Sparkles className="w-3.5 h-3.5 text-lime-600" /> Handcrafted Menu
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-black text-emerald-950 mt-1">
              Explore Our Fresh Menu
            </h2>
          </div>
          <p className="text-sm text-emerald-900/75 max-w-md">
            Choose your size (Small, Medium, Large), customize quantities, and taste cold-pressed perfection.
          </p>
        </div>

        {/* Search & Filter Liquid Glass Bar */}
        <div className="glass-panel rounded-[2rem] p-4 sm:p-5 space-y-4">
          <div className="grid lg:grid-cols-12 gap-3 items-center">
            {/* Search input with instant suggestions */}
            <div className="lg:col-span-5 relative">
              <Search className="w-4 h-4 text-emerald-800/60 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowSuggestions(true);
                }}
                placeholder="Search juice name or ingredient (mango, mint, ginger)..."
                className="w-full glass-input rounded-2xl pl-11 pr-9 py-3 text-sm text-emerald-950 placeholder:text-emerald-900/45"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-white/80 text-emerald-900/60 cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}

              {showSuggestions && suggestions.length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-2 z-30 glass-panel rounded-2xl p-2 space-y-1 shadow-xl">
                  {suggestions.map((item) => (
                    <button
                      key={item.id}
                      onMouseDown={() => {
                        setSearchQuery(item.name);
                        setShowSuggestions(false);
                      }}
                      className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-white/80 text-left cursor-pointer"
                    >
                      <img src={item.image_url} alt={item.name} className="w-9 h-9 rounded-lg object-cover" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-emerald-950 truncate">{item.name}</p>
                        <p className="text-[11px] text-emerald-800/70 truncate">{item.ingredients}</p>
                      </div>
                      <span className="text-xs font-black text-emerald-900">{formatINR(item.price_medium)}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Price Filter Chips */}
            <div className="lg:col-span-4 flex flex-wrap items-center gap-1.5">
              {[
                { id: 'all', label: 'All Prices' },
                { id: 'under150', label: 'Under ₹150' },
                { id: '150to200', label: '₹150–₹200' },
                { id: 'above200', label: '₹200+' },
              ].map((b) => (
                <button
                  key={b.id}
                  onClick={() => setPriceBucket(b.id)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                    priceBucket === b.id
                      ? 'bg-emerald-950 text-white shadow'
                      : 'glass-pill text-emerald-900 hover:bg-white/90'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>

            {/* Max Price Slider + Sort */}
            <div className="lg:col-span-3 flex items-center gap-3">
              <div className="flex-1">
                <div className="flex justify-between text-[11px] font-bold text-emerald-900/75 mb-1">
                  <span>Max</span>
                  <span>{formatINR(maxPrice)}</span>
                </div>
                <input
                  type="range"
                  min={100}
                  max={300}
                  step={10}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                  className="w-full accent-emerald-600 cursor-pointer"
                />
              </div>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="glass-input rounded-xl px-3 py-2.5 text-xs font-bold text-emerald-950 cursor-pointer"
                aria-label="Sort juices"
              >
                <option value="popular">Popular</option>
                <option value="price_asc">Price: Low → High</option>
                <option value="price_desc">Price: High → Low</option>
                <option value="newest">Newest</option>
              </select>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <SlidersHorizontal className="w-4 h-4 text-emerald-800/60 shrink-0 mr-1" />
            <button
              onClick={() => onSelectCategory('all')}
              className={`shrink-0 px-4 py-2 rounded-full text-xs font-extrabold transition cursor-pointer ${
                selectedCategory === 'all'
                  ? 'btn-liquid-primary'
                  : 'glass-pill text-emerald-950 hover:bg-white/90'
              }`}
            >
              All Drinks ({products.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => onSelectCategory(cat.slug)}
                className={`shrink-0 px-4 py-2 rounded-full text-xs font-extrabold transition cursor-pointer ${
                  selectedCategory === cat.slug
                    ? 'btn-liquid-primary'
                    : 'glass-pill text-emerald-950 hover:bg-white/90'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        {/* Product Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="glass-panel rounded-[1.75rem] h-80 animate-pulse" />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="glass-panel rounded-[2rem] p-10 text-center max-w-lg mx-auto">
            <p className="text-4xl mb-3">🍹</p>
            <h3 className="font-display text-xl font-black text-emerald-950">
              No refreshing drinks matched your filter
            </h3>
            <p className="text-sm text-emerald-900/70 mt-1.5">
              Try clearing your search or widening your price range to explore all freshly squeezed options.
            </p>
            <button
              onClick={resetFilters}
              className="mt-5 btn-liquid-primary px-5 py-2.5 rounded-xl text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" /> Reset All Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} onInspect={onInspectProduct} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
