import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useToast } from './ToastContext';

const CART_KEY = 'juiceee_cart_v1';
const CartContext = createContext(null);

export function getPriceForSize(product, size) {
  if (size === 'Small') return Number(product.price_small);
  if (size === 'Large') return Number(product.price_large);
  return Number(product.price_medium);
}

export function CartProvider({ children }) {
  const { showToast } = useToast();
  const [items, setItems] = useState(() => {
    try {
      const raw = localStorage.getItem(CART_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [cartOpen, setCartOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
    } catch {
      // ignore storage errors
    }
  }, [items]);

  const addToCart = (product, size = 'Medium', quantity = 1) => {
    if (!product.is_available) {
      showToast(`${product.name} is currently unavailable.`, 'error');
      return;
    }
    const unitPrice = getPriceForSize(product, size);
    const key = `${product.id}__${size}`;

    setItems((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev.map((item) =>
          item.key === key ? { ...item, quantity: Math.min(50, item.quantity + quantity) } : item
        );
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          name: product.name,
          image_url: product.image_url,
          category_name: product.category_name,
          size,
          unitPrice,
          price_small: product.price_small,
          price_medium: product.price_medium,
          price_large: product.price_large,
          quantity,
        },
      ];
    });
    showToast(`Added ${quantity}× ${product.name} (${size}) to cart`);
  };

  const addComboToCart = (combo) => {
    setItems((prev) => {
      let updated = [...prev];
      for (const p of combo.items) {
        const size = 'Medium';
        const key = `${p.id}__${size}`;
        const existing = updated.find((i) => i.key === key);
        if (existing) {
          updated = updated.map((i) => (i.key === key ? { ...i, quantity: i.quantity + 1 } : i));
        } else {
          updated.push({
            key,
            productId: p.id,
            name: p.name,
            image_url: p.image_url,
            category_name: p.category_name,
            size,
            unitPrice: p.price_medium,
            price_small: p.price_small || p.price_medium - 40,
            price_medium: p.price_medium,
            price_large: p.price_large || p.price_medium + 40,
            quantity: 1,
          });
        }
      }
      return updated;
    });
    showToast(`${combo.title} added to cart! Apply code FRESH20 at checkout.`);
    setCartOpen(true);
  };

  const updateQuantity = (key, nextQty) => {
    if (nextQty <= 0) {
      setItems((prev) => prev.filter((item) => item.key !== key));
      return;
    }
    setItems((prev) =>
      prev.map((item) => (item.key === key ? { ...item, quantity: Math.min(50, nextQty) } : item))
    );
  };

  const changeItemSize = (key, newSize) => {
    setItems((prev) => {
      const target = prev.find((i) => i.key === key);
      if (!target || target.size === newSize) return prev;
      const newKey = `${target.productId}__${newSize}`;
      const newPrice = getPriceForSize(target, newSize);
      const duplicate = prev.find((i) => i.key === newKey);

      if (duplicate) {
        return prev
          .filter((i) => i.key !== key)
          .map((i) => (i.key === newKey ? { ...i, quantity: i.quantity + target.quantity } : i));
      }
      return prev.map((i) =>
        i.key === key ? { ...i, key: newKey, size: newSize, unitPrice: newPrice } : i
      );
    });
  };

  const removeItem = (key) => {
    setItems((prev) => prev.filter((i) => i.key !== key));
  };

  const clearCart = () => setItems([]);

  const itemCount = useMemo(() => items.reduce((sum, item) => sum + item.quantity, 0), [items]);
  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        itemCount,
        subtotal,
        cartOpen,
        setCartOpen,
        addToCart,
        addComboToCart,
        updateQuantity,
        changeItemSize,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
