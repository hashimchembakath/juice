import express from 'express';
import { db } from '../db.js';

const router = express.Router();

router.get('/categories', (_req, res) => {
  const rows = db
    .prepare(`
      SELECT c.*, COUNT(p.id) AS product_count
      FROM categories c
      LEFT JOIN products p ON p.category_id = c.id AND p.is_available = 1
      WHERE c.is_active = 1
      GROUP BY c.id
      ORDER BY c.sort_order ASC, c.id ASC
    `)
    .all();
  res.json({ categories: rows });
});

router.get('/products', (req, res) => {
  const { search = '', category = '', minPrice, maxPrice, sort = 'popular', bestseller, includeUnavailable } = req.query;

  const where = [];
  const params = [];

  if (includeUnavailable !== 'true') {
    where.push('c.is_active = 1');
  }

  if (category && category !== 'all') {
    where.push('(c.slug = ? OR CAST(c.id AS TEXT) = ?)');
    params.push(String(category), String(category));
  }

  if (search && String(search).trim()) {
    const term = `%${String(search).trim().toLowerCase()}%`;
    where.push('(LOWER(p.name) LIKE ? OR LOWER(p.ingredients) LIKE ? OR LOWER(p.description) LIKE ? OR LOWER(c.name) LIKE ?)');
    params.push(term, term, term, term);
  }

  if (minPrice !== undefined && minPrice !== '' && !Number.isNaN(Number(minPrice))) {
    where.push('p.price_medium >= ?');
    params.push(Number(minPrice));
  }

  if (maxPrice !== undefined && maxPrice !== '' && !Number.isNaN(Number(maxPrice))) {
    where.push('p.price_medium <= ?');
    params.push(Number(maxPrice));
  }

  if (bestseller === 'true') {
    where.push('p.is_bestseller = 1');
  }

  let orderBy = 'p.is_available DESC, p.popularity_score DESC, p.id DESC';
  if (sort === 'price_asc') orderBy = 'p.is_available DESC, p.price_medium ASC';
  else if (sort === 'price_desc') orderBy = 'p.is_available DESC, p.price_medium DESC';
  else if (sort === 'newest') orderBy = 'p.is_available DESC, p.is_new DESC, p.id DESC';

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const products = db
    .prepare(`
      SELECT p.*, c.name AS category_name, c.slug AS category_slug, c.accent_color AS category_color
      FROM products p
      JOIN categories c ON c.id = p.category_id
      ${whereSql}
      ORDER BY ${orderBy}
    `)
    .all(...params);

  res.json({ products });
});

router.get('/products/:id', (req, res) => {
  const product = db
    .prepare(`
      SELECT p.*, c.name AS category_name, c.slug AS category_slug, c.accent_color AS category_color
      FROM products p
      JOIN categories c ON c.id = p.category_id
      WHERE p.id = ? OR p.slug = ?
    `)
    .get(req.params.id, req.params.id);

  if (!product) {
    return res.status(404).json({ error: 'Drink not found.' });
  }

  const paired = db
    .prepare(`
      SELECT p.*, c.name AS category_name, c.slug AS category_slug
      FROM products p
      JOIN categories c ON c.id = p.category_id
      WHERE p.id != ? AND p.is_available = 1
      ORDER BY CASE WHEN p.category_id != ? THEN 0 ELSE 1 END, p.popularity_score DESC
      LIMIT 3
    `)
    .all(product.id, product.category_id);

  res.json({ product, frequentlyBoughtTogether: paired });
});

router.get('/recommendations', (req, res) => {
  const excludeRaw = String(req.query.exclude || '')
    .split(',')
    .map((x) => Number(x.trim()))
    .filter((n) => Number.isFinite(n) && n > 0);

  const placeholders = excludeRaw.length ? excludeRaw.map(() => '?').join(',') : '0';
  const recommended = db
    .prepare(`
      SELECT p.*, c.name AS category_name, c.slug AS category_slug
      FROM products p
      JOIN categories c ON c.id = p.category_id
      WHERE p.is_available = 1 AND c.is_active = 1 AND p.id NOT IN (${placeholders})
      ORDER BY p.is_bestseller DESC, p.popularity_score DESC
      LIMIT 4
    `)
    .all(...excludeRaw);

  res.json({ recommended });
});

router.get('/coupons/public', (_req, res) => {
  const coupons = db
    .prepare(`
      SELECT code, description, discount_type, discount_value, min_order_amount, max_discount
      FROM coupons
      WHERE is_active = 1 AND (expires_at IS NULL OR expires_at >= date('now'))
      ORDER BY id ASC
    `)
    .all();
  res.json({ coupons });
});

export function evaluateCoupon(code, subtotal) {
  if (!code || !String(code).trim()) return { valid: false, error: 'Enter a coupon code.' };
  const cleanCode = String(code).trim().toUpperCase();
  const coupon = db.prepare('SELECT * FROM coupons WHERE UPPER(code) = ?').get(cleanCode);
  if (!coupon || !coupon.is_active) {
    return { valid: false, error: 'Invalid or inactive coupon code.' };
  }
  if (coupon.expires_at && coupon.expires_at < new Date().toISOString().slice(0, 10)) {
    return { valid: false, error: 'This coupon has expired.' };
  }
  if (subtotal < coupon.min_order_amount) {
    return {
      valid: false,
      error: `Minimum order of ₹${coupon.min_order_amount} required for ${coupon.code}.`,
    };
  }

  let discount = 0;
  if (coupon.discount_type === 'percent') {
    discount = Math.round((subtotal * coupon.discount_value) / 100);
    if (coupon.max_discount && discount > coupon.max_discount) {
      discount = coupon.max_discount;
    }
  } else {
    discount = coupon.discount_value;
  }
  discount = Math.min(discount, subtotal);

  return { valid: true, coupon, discount };
}

router.post('/coupons/validate', (req, res) => {
  const { code, subtotal = 0 } = req.body || {};
  const result = evaluateCoupon(code, Number(subtotal) || 0);
  if (!result.valid) {
    return res.status(400).json({ error: result.error });
  }
  res.json({
    valid: true,
    code: result.coupon.code,
    description: result.coupon.description,
    discount: result.discount,
  });
});

router.get('/combos', (_req, res) => {
  const items = db
    .prepare(`
      SELECT p.id, p.name, p.image_url, p.price_medium, c.name AS category_name
      FROM products p
      JOIN categories c ON c.id = p.category_id
      WHERE p.is_available = 1
      ORDER BY p.popularity_score DESC
      LIMIT 6
    `)
    .all();

  if (items.length < 4) {
    return res.json({ combos: [] });
  }

  const combos = [
    {
      id: 'combo-morning-glow',
      title: 'Morning Glow Duo',
      badge: 'Save ₹60',
      subtitle: `${items[0].name} + ${items[1].name} (Medium)`,
      items: [items[0], items[1]],
      originalPrice: items[0].price_medium + items[1].price_medium,
      comboPrice: items[0].price_medium + items[1].price_medium - 60,
      accent: 'from-amber-400/30 to-lime-400/30',
    },
    {
      id: 'combo-squad-chill',
      title: 'Weekend Chill Pack',
      badge: 'Save ₹85',
      subtitle: `${items[2].name} + ${items[3].name} (Medium)`,
      items: [items[2], items[3]],
      originalPrice: items[2].price_medium + items[3].price_medium,
      comboPrice: items[2].price_medium + items[3].price_medium - 85,
      accent: 'from-rose-400/30 to-orange-400/30',
    },
  ];
  res.json({ combos });
});

router.post('/contact', (req, res) => {
  const { name, email = '', phone = '', subject = 'Customer Feedback', message, rating = 5 } = req.body || {};
  if (!name || !message) {
    return res.status(400).json({ error: 'Name and message are required.' });
  }
  const cleanRating = Math.min(5, Math.max(1, Number(rating) || 5));
  const result = db
    .prepare('INSERT INTO contact_messages (name, email, phone, subject, message, rating) VALUES (?, ?, ?, ?, ?, ?)')
    .run(String(name).trim(), String(email).trim(), String(phone).trim(), String(subject).trim(), String(message).trim(), cleanRating);

  res.status(201).json({
    id: Number(result.lastInsertRowid),
    message: 'Thank you! Your message has been received by the JUICEEE team.',
  });
});

export default router;
