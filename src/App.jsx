import React, { useCallback, useEffect, useState } from 'react';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import HomeShowcase from './components/HomeShowcase';
import MenuSection from './components/MenuSection';
import AboutAndContact from './components/AboutAndContact';
import Footer from './components/Footer';
import CartDrawer from './components/CartDrawer';
import CheckoutModal from './components/CheckoutModal';
import CustomerPortalModal from './components/CustomerPortalModal';
import ProductDetailModal from './components/ProductDetailModal';
import AdminDashboard from './components/AdminDashboard';
import { apiRequest } from './lib/api';

function AppShell() {
  const [view, setView] = useState(() =>
    window.location.pathname === '/admin' ? 'admin' : 'store'
  );
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [combos, setCombos] = useState([]);
  const [loadingMenu, setLoadingMenu] = useState(true);

  const [selectedCategory, setSelectedCategory] = useState('all');
  const [inspectProduct, setInspectProduct] = useState(null);
  const [checkoutState, setCheckoutState] = useState({ open: false, coupon: '' });
  const [accountOpen, setAccountOpen] = useState(false);

  const fetchStoreData = useCallback(async () => {
    setLoadingMenu(true);
    try {
      const [catRes, prodRes, coupRes, comboRes] = await Promise.all([
        apiRequest('/api/categories'),
        apiRequest('/api/products?includeUnavailable=true'),
        apiRequest('/api/coupons/public'),
        apiRequest('/api/combos'),
      ]);
      setCategories(catRes.categories || []);
      setProducts(prodRes.products || []);
      setCoupons(coupRes.coupons || []);
      setCombos(comboRes.combos || []);
    } catch (err) {
      console.error('Failed loading storefront data:', err);
    } finally {
      setLoadingMenu(false);
    }
  }, []);

  useEffect(() => {
    fetchStoreData();
  }, [fetchStoreData]);

  const scrollToSection = (id) => {
    if (view !== 'store') {
      setView('store');
      window.history.pushState({}, '', '/');
      setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      }, 80);
    } else {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleSelectCategory = (slug) => {
    setSelectedCategory(slug);
    scrollToSection('menu');
  };

  const openAdmin = () => {
    setView('admin');
    window.history.pushState({}, '', '/admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const exitAdmin = () => {
    setView('store');
    window.history.pushState({}, '', '/');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const bestsellers = products.filter((p) => p.is_bestseller && p.is_available);

  if (view === 'admin') {
    return (
      <div className="liquid-canvas min-h-screen">
        <AdminDashboard onExitAdmin={exitAdmin} onStoreUpdated={fetchStoreData} />
      </div>
    );
  }

  return (
    <div className="liquid-canvas min-h-screen relative">
      <Navbar
        products={products}
        activeView={view}
        onNavigateSection={scrollToSection}
        onOpenAccount={() => setAccountOpen(true)}
        onOpenAdmin={openAdmin}
        onQuickSearchSelect={(prod) => setInspectProduct(prod)}
      />

      <main>
        <HeroSection
          onOrderNow={() => scrollToSection('menu')}
          onExploreMenu={() => scrollToSection('menu')}
        />

        <HomeShowcase
          categories={categories}
          bestsellers={bestsellers.length ? bestsellers : products.slice(0, 4)}
          coupons={coupons}
          combos={combos}
          onSelectCategory={handleSelectCategory}
          onInspectProduct={(p) => setInspectProduct(p)}
        />

        <MenuSection
          categories={categories}
          products={products}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          onInspectProduct={(p) => setInspectProduct(p)}
          loading={loadingMenu}
        />

        <AboutAndContact onNavigateMenu={() => scrollToSection('menu')} />
      </main>

      <Footer
        categories={categories}
        onNavigateSection={scrollToSection}
        onSelectCategory={handleSelectCategory}
        onOpenAdmin={openAdmin}
      />

      <CartDrawer
        coupons={coupons}
        onProceedToCheckout={(coupon) => setCheckoutState({ open: true, coupon })}
      />

      <CheckoutModal
        open={checkoutState.open}
        initialCoupon={checkoutState.coupon}
        onClose={() => setCheckoutState({ open: false, coupon: '' })}
      />

      <CustomerPortalModal open={accountOpen} onClose={() => setAccountOpen(false)} />

      <ProductDetailModal product={inspectProduct} onClose={() => setInspectProduct(null)} />
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <CartProvider>
          <AppShell />
        </CartProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
