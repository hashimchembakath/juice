import React, { useState } from 'react';
import {
  Search,
  ShoppingBag,
  User,
  ShieldCheck,
  Home,
  UtensilsCrossed,
  Phone,
  Sparkles,
  X,
} from 'lucide-react';
import Logo from './Logo';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { formatINR } from '../lib/api';

export default function Navbar({
  onNavigateSection,
  onOpenAccount,
  onOpenAdmin,
  onQuickSearchSelect,
  products = [],
  activeView,
}) {
  const { itemCount, setCartOpen } = useCart();
  const { user } = useAuth();
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');

  const suggestions = query.trim()
    ? products
        .filter(
          (p) =>
            p.name.toLowerCase().includes(query.toLowerCase()) ||
            p.ingredients.toLowerCase().includes(query.toLowerCase())
        )
        .slice(0, 5)
    : [];

  const handleSelectSuggestion = (product) => {
    setSearchOpen(false);
    setQuery('');
    onQuickSearchSelect?.(product);
  };

  return (
    <>
      <header className="sticky top-3 z-40 px-3 sm:px-6">
        <div className="max-w-7xl mx-auto glass-nav rounded-full px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3">
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              onNavigateSection('home');
            }}
            className="shrink-0"
          >
            <Logo size="sm" />
          </a>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1 text-sm font-semibold text-emerald-950">
            {[
              { id: 'home', label: 'Home' },
              { id: 'menu', label: 'Menu' },
              { id: 'about', label: 'About' },
              { id: 'contact', label: 'Contact' },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => onNavigateSection(item.id)}
                className="px-4 py-2 rounded-full hover:bg-white/75 transition-colors cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Right Action Controls */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSearchOpen((v) => !v)}
              className="glass-pill w-10 h-10 rounded-full flex items-center justify-center text-emerald-950 hover:bg-white/90 transition cursor-pointer"
              aria-label="Search juices"
              title="Search juices & ingredients"
            >
              {searchOpen ? <X className="w-4 h-4" /> : <Search className="w-4 h-4" />}
            </button>

            <button
              onClick={() => setCartOpen(true)}
              className="relative glass-pill px-3.5 h-10 rounded-full flex items-center gap-2 text-emerald-950 font-semibold text-sm hover:bg-white/90 transition cursor-pointer"
              aria-label="Open shopping cart"
            >
              <ShoppingBag className="w-4 h-4 text-emerald-700" />
              <span className="hidden sm:inline">Cart</span>
              {itemCount > 0 && (
                <span className="min-w-5 h-5 px-1.5 rounded-full bg-gradient-to-r from-orange-500 to-rose-500 text-white text-xs font-bold flex items-center justify-center shadow">
                  {itemCount}
                </span>
              )}
            </button>

            <button
              onClick={onOpenAccount}
              className="glass-pill h-10 px-3 sm:px-3.5 rounded-full flex items-center gap-2 text-emerald-950 font-semibold text-sm hover:bg-white/90 transition cursor-pointer"
              title={user ? `Signed in as ${user.name}` : 'Login / Track Order'}
            >
              <User className="w-4 h-4 text-emerald-700" />
              <span className="hidden lg:inline max-w-[96px] truncate">
                {user ? user.name.split(' ')[0] : 'Account'}
              </span>
            </button>

            <button
              onClick={onOpenAdmin}
              className={`h-10 px-3 rounded-full flex items-center gap-1.5 text-xs font-bold transition cursor-pointer ${
                activeView === 'admin'
                  ? 'bg-emerald-950 text-white'
                  : 'glass-pill text-emerald-900 hover:bg-white/90'
              }`}
              title="Admin Dashboard"
            >
              <ShieldCheck className="w-4 h-4 text-lime-600" />
              <span className="hidden sm:inline">Admin</span>
            </button>
          </div>
        </div>

        {/* Floating Instant Search Bar */}
        {searchOpen && (
          <div className="max-w-2xl mx-auto mt-2.5 glass-panel rounded-3xl p-3 sm:p-4">
            <div className="relative">
              <Search className="w-4 h-4 text-emerald-800/60 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by juice name or ingredient (e.g., Mango, Mint, Ginger, Falooda)..."
                className="w-full glass-input rounded-2xl pl-11 pr-4 py-3 text-sm text-emerald-950 placeholder:text-emerald-900/45"
              />
            </div>

            {query.trim() && (
              <div className="mt-2.5 space-y-1.5 max-h-72 overflow-y-auto">
                {suggestions.length === 0 ? (
                  <p className="text-xs text-emerald-900/65 px-3 py-2">
                    No drinks matched "{query}". Try mango, lime, berry, or detox.
                  </p>
                ) : (
                  suggestions.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => handleSelectSuggestion(item)}
                      className="w-full flex items-center gap-3 p-2 rounded-2xl hover:bg-white/75 transition text-left cursor-pointer"
                    >
                      <img
                        src={item.image_url}
                        alt={item.name}
                        className="w-11 h-11 rounded-xl object-cover shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-sm text-emerald-950 truncate">{item.name}</p>
                        <p className="text-xs text-emerald-800/70 truncate">
                          {item.category_name} · {item.ingredients}
                        </p>
                      </div>
                      <span className="text-sm font-extrabold text-emerald-900">
                        {formatINR(item.price_medium)}
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        )}
      </header>

      {/* Mobile-Friendly Bottom Navigation */}
      <nav className="md:hidden fixed bottom-3 left-3 right-3 z-40 glass-nav rounded-3xl px-2 py-1.5 flex items-center justify-around">
        {[
          { id: 'home', label: 'Home', icon: Home, action: () => onNavigateSection('home') },
          { id: 'menu', label: 'Menu', icon: UtensilsCrossed, action: () => onNavigateSection('menu') },
          { id: 'search', label: 'Search', icon: Search, action: () => setSearchOpen(true) },
          {
            id: 'cart',
            label: 'Cart',
            icon: ShoppingBag,
            badge: itemCount,
            action: () => setCartOpen(true),
          },
          { id: 'account', label: 'Profile', icon: User, action: onOpenAccount },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={tab.action}
              className="relative flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-2xl text-emerald-950 hover:bg-white/60 transition cursor-pointer"
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-bold">{tab.label}</span>
              {tab.badge > 0 && (
                <span className="absolute top-0.5 right-1.5 min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-extrabold flex items-center justify-center">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </>
  );
}
