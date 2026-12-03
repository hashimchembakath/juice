import express from 'express';
import crypto from 'node:crypto';
import { db, runTransaction } from '../db.js';
import { optionalAuth, requireAuth } from '../auth.js';
import { evaluateCoupon } from './storeRoutes.js';
import { broadcastOrderEvent } from '../events.js';

const router = express.Router();

export function hydrateOrder(orderRow) {
  if (!orderRow) return null;
  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(orderRow.id);
  const payment = db.prepare('SELECT * FROM payments WHERE order_id = ?').get(orderRow.id);
  return { ...orderRow, items, payment };
}

function generateOrderCode() {
  const rand = crypto.randomInt(1000, 9999);
  const stamp = String(Date.now()).slice(-4);
  return `JCE-${stamp}-${rand}`;
}

router.post('/orders', optionalAuth, (req, res) => {
  const {
    customerName,
    customerPhone,
    deliveryAddress = '',
    orderType,
    paymentMethod,
    couponCode = '',
    notes = '',
    items,
  } = req.body || {};

  if (!customerName || !String(customerName).trim()) {
    return res.status(400).json({ error: 'Customer name is required.' });
  }
  const cleanPhone = String(customerPhone || '').replace(/\D/g, '');
  if (cleanPhone.length < 10) {
    return res.status(400).json({ error: 'Valid 10-digit mobile number is required.' });
  }
  if (!['Pickup', 'Home Delivery'].includes(orderType)) {
    return res.status(400).json({ error: 'Order type must be Pickup or Home Delivery.' });
  }
  if (!['Cash on Delivery', 'UPI'].includes(paymentMethod)) {
    return res.status(400).json({ error: 'Payment method must be Cash on Delivery or UPI.' });
  }
  if (orderType === 'Home Delivery' && (!deliveryAddress || String(deliveryAddress).trim().length < 8)) {
    return res.status(400).json({ error: 'Please enter your complete delivery address.' });
  }
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Your cart is empty.' });
  }

  const sizeColMap = { Small: 'price_small', Medium: 'price_medium', Large: 'price_large' };

  try {
    const createdOrder = runTransaction(() => {
      let subtotal = 0;
      const verifiedItems = [];

      for (const item of items) {
        const productId = Number(item.productId);
        const qty = Math.floor(Number(item.quantity));
        const size = item.size;

        if (!Number.isFinite(productId) || !Number.isFinite(qty) || qty < 1 || qty > 50) {
          throw Object.assign(new Error('Invalid item quantity in cart.'), { status: 400 });
        }
        if (!sizeColMap[size]) {
          throw Object.assign(new Error('Invalid drink size selected.'), { status: 400 });
        }

        const product = db.prepare('SELECT * FROM products WHERE id = ?').get(productId);
        if (!product) {
          throw Object.assign(new Error('One of the drinks in your cart no longer exists.'), { status: 400 });
        }
        if (!product.is_available) {
          throw Object.assign(new Error(`"${product.name}" is currently unavailable.`), { status: 400 });
        }

        const unitPrice = product[sizeColMap[size]];
        const lineTotal = unitPrice * qty;
        subtotal += lineTotal;
        verifiedItems.push({ product, size, qty, unitPrice, lineTotal });
      }

      const deliveryFee = orderType === 'Home Delivery' ? (subtotal >= 499 ? 0 : 30) : 0;

      let discountAmount = 0;
      let appliedCoupon = null;
      if (couponCode && String(couponCode).trim()) {
        const check = evaluateCoupon(couponCode, subtotal);
        if (!check.valid) {
          throw Object.assign(new Error(check.error), { status: 400 });
        }
        discountAmount = check.discount;
        appliedCoupon = check.coupon.code;
      }

      const totalAmount = Math.max(0, subtotal + deliveryFee - discountAmount);
      const orderCode = generateOrderCode();
      const finalAddress =
        orderType === 'Pickup' ? 'Self Pickup — JUICEEE Flagship Bar, Indiranagar' : String(deliveryAddress).trim();

      const orderRes = db
        .prepare(`
          INSERT INTO orders (
            order_code, user_id, customer_name, customer_phone, delivery_address,
            order_type, payment_method, subtotal, delivery_fee, discount_amount,
            coupon_code, total_amount, status, notes
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Received', ?)
        `)
        .run(
          orderCode,
          req.user ? req.user.id : null,
          String(customerName).trim(),
          cleanPhone,
          finalAddress,
          orderType,
          paymentMethod,
          subtotal,
          deliveryFee,
          discountAmount,
          appliedCoupon,
          totalAmount,
          String(notes || '').trim()
        );

      const orderId = Number(orderRes.lastInsertRowid);
      const insertItem = db.prepare(`
        INSERT INTO order_items (order_id, product_id, product_name, image_url, size, unit_price, quantity, line_total)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const bumpPop = db.prepare('UPDATE products SET popularity_score = popularity_score + ? WHERE id = ?');

      for (const vi of verifiedItems) {
        insertItem.run(
          orderId,
          vi.product.id,
          vi.product.name,
          vi.product.image_url,
          vi.size,
          vi.unitPrice,
          vi.qty,
          vi.lineTotal
        );
        bumpPop.run(vi.qty, vi.product.id);
      }

      const paymentStatus = paymentMethod === 'UPI' ? 'Paid' : 'Pending';
      const txRef =
        paymentMethod === 'UPI'
          ? `UPI-${crypto.randomBytes(4).toString('hex').toUpperCase()}`
          : 'COD-ON-DELIVERY';

      db.prepare(`
        INSERT INTO payments (order_id, method, amount, status, transaction_ref)
        VALUES (?, ?, ?, ?, ?)
      `).run(orderId, paymentMethod, totalAmount, paymentStatus, txRef);

      const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
      return hydrateOrder(row);
    });

    broadcastOrderEvent('order:created', createdOrder);
    res.status(201).json({ order: createdOrder });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message || 'Could not place order.' });
  }
});

router.get('/orders/my', requireAuth, (req, res) => {
  const rows = db
    .prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC')
    .all(req.user.id);
  res.json({ orders: rows.map(hydrateOrder) });
});

router.get('/orders/track/:orderCode', optionalAuth, (req, res) => {
  const code = String(req.params.orderCode || '').trim().toUpperCase();
  const row = db.prepare('SELECT * FROM orders WHERE UPPER(order_code) = ?').get(code);
  if (!row) {
    return res.status(404).json({ error: 'Order not found. Please check your Order ID.' });
  }
  res.json({ order: hydrateOrder(row) });
});

// Customer Saved Addresses
router.get('/addresses', requireAuth, (req, res) => {
  const addresses = db
    .prepare('SELECT * FROM customer_addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC')
    .all(req.user.id);
  res.json({ addresses });
});

router.post('/addresses', requireAuth, (req, res) => {
  const { label = 'Home', full_address, landmark = '', pincode = '', is_default = false } = req.body || {};
  if (!full_address || String(full_address).trim().length < 6) {
    return res.status(400).json({ error: 'Please provide a complete delivery address.' });
  }

  const created = runTransaction(() => {
    if (is_default) {
      db.prepare('UPDATE customer_addresses SET is_default = 0 WHERE user_id = ?').run(req.user.id);
    }
    const result = db
      .prepare(`
        INSERT INTO customer_addresses (user_id, label, full_address, landmark, pincode, is_default)
        VALUES (?, ?, ?, ?, ?, ?)
      `)
      .run(req.user.id, String(label).trim(), String(full_address).trim(), String(landmark).trim(), String(pincode).trim(), is_default ? 1 : 0);

    return db.prepare('SELECT * FROM customer_addresses WHERE id = ?').get(Number(result.lastInsertRowid));
  });

  res.status(201).json({ address: created });
});

router.put('/addresses/:id', requireAuth, (req, res) => {
  const existing = db
    .prepare('SELECT * FROM customer_addresses WHERE id = ? AND user_id = ?')
    .get(req.params.id, req.user.id);
  if (!existing) return res.status(404).json({ error: 'Address not found.' });

  const { label, full_address, landmark, pincode, is_default } = req.body || {};
  const updated = runTransaction(() => {
    if (is_default) {
      db.prepare('UPDATE customer_addresses SET is_default = 0 WHERE user_id = ?').run(req.user.id);
    }
    db.prepare(`
      UPDATE customer_addresses
      SET label = ?, full_address = ?, landmark = ?, pincode = ?, is_default = ?
      WHERE id = ? AND user_id = ?
    `).run(
      label ? String(label).trim() : existing.label,
      full_address ? String(full_address).trim() : existing.full_address,
      landmark !== undefined ? String(landmark).trim() : existing.landmark,
      pincode !== undefined ? String(pincode).trim() : existing.pincode,
      is_default !== undefined ? (is_default ? 1 : 0) : existing.is_default,
      existing.id,
      req.user.id
    );
    return db.prepare('SELECT * FROM customer_addresses WHERE id = ?').get(existing.id);
  });

  res.json({ address: updated });
});

router.delete('/addresses/:id', requireAuth, (req, res) => {
  const info = db
    .prepare('DELETE FROM customer_addresses WHERE id = ? AND user_id = ?')
    .run(req.params.id, req.user.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Address not found.' });
  res.json({ ok: true });
});

export default router;
