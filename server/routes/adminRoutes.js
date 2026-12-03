import express from 'express';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { db } from '../db.js';
import { requireAuth, requireAdmin } from '../auth.js';
import { hydrateOrder } from './orderRoutes.js';
import { broadcastOrderEvent } from '../events.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsDir = path.join(__dirname, '..', '..', 'public', 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    const base = path
      .basename(file.originalname, ext)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .slice(0, 32);
    cb(null, `${base || 'juice'}-${Date.now()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok = /^image\/(jpeg|jpg|png|webp|avif)$/i.test(file.mimetype);
    cb(ok ? null : new Error('Only JPG, PNG, WebP, or AVIF images up to 5MB are allowed.'), ok);
  },
});

const router = express.Router();
router.use(requireAuth, requireAdmin);

function slugify(str) {
  return String(str)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

router.get('/overview', (_req, res) => {
  const totalOrders = db.prepare('SELECT COUNT(*) AS count FROM orders').get().count;
  const todaySales = db
    .prepare(
      "SELECT COALESCE(SUM(total_amount), 0) AS total FROM orders WHERE date(created_at, 'localtime') = date('now', 'localtime') AND status != 'Rejected'"
    )
    .get().total;
  const totalRevenue = db
    .prepare("SELECT COALESCE(SUM(total_amount), 0) AS total FROM orders WHERE status != 'Rejected'")
    .get().total;
  const pendingOrders = db
    .prepare("SELECT COUNT(*) AS count FROM orders WHERE status IN ('Received', 'Preparing', 'Ready', 'Out for Delivery')")
    .get().count;
  const completedOrders = db
    .prepare("SELECT COUNT(*) AS count FROM orders WHERE status = 'Completed'")
    .get().count;
  const totalCustomers = db
    .prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'customer'")
    .get().count;
  const totalProducts = db.prepare('SELECT COUNT(*) AS count FROM products').get().count;

  res.json({
    overview: {
      totalOrders,
      todaySales,
      totalRevenue,
      pendingOrders,
      completedOrders,
      totalCustomers,
      totalProducts,
    },
  });
});

router.get('/reports', (_req, res) => {
  const dailySales = db
    .prepare(`
      SELECT date(created_at, 'localtime') AS day,
             COUNT(*) AS orders,
             COALESCE(SUM(CASE WHEN status != 'Rejected' THEN total_amount ELSE 0 END), 0) AS revenue
      FROM orders
      WHERE created_at >= datetime('now', '-14 days')
      GROUP BY day
      ORDER BY day ASC
    `)
    .all();

  const categoryBreakdown = db
    .prepare(`
      SELECT c.name AS category,
             c.accent_color AS color,
             COALESCE(SUM(oi.quantity), 0) AS units_sold,
             COALESCE(SUM(oi.line_total), 0) AS revenue
      FROM categories c
      LEFT JOIN products p ON p.category_id = c.id
      LEFT JOIN order_items oi ON oi.product_id = p.id
      LEFT JOIN orders o ON o.id = oi.order_id AND o.status != 'Rejected'
      GROUP BY c.id
      ORDER BY revenue DESC
    `)
    .all();

  const topProducts = db
    .prepare(`
      SELECT oi.product_name AS name,
             SUM(oi.quantity) AS units,
             SUM(oi.line_total) AS revenue
      FROM order_items oi
      JOIN orders o ON o.id = oi.order_id
      WHERE o.status != 'Rejected'
      GROUP BY oi.product_name
      ORDER BY units DESC
      LIMIT 8
    `)
    .all();

  const paymentSplit = db
    .prepare(`
      SELECT payment_method AS method,
             COUNT(*) AS orders,
             COALESCE(SUM(total_amount), 0) AS revenue
      FROM orders
      WHERE status != 'Rejected'
      GROUP BY payment_method
    `)
    .all();

  res.json({ dailySales, categoryBreakdown, topProducts, paymentSplit });
});

// Upload product image
router.post('/upload', (req, res) => {
  upload.single('image')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: err.message || 'Image upload failed.' });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'Please select an image file.' });
    }
    res.json({ url: `/uploads/${req.file.filename}` });
  });
});

// Products CRUD
router.get('/products', (_req, res) => {
  const products = db
    .prepare(`
      SELECT p.*, c.name AS category_name, c.slug AS category_slug
      FROM products p
      JOIN categories c ON c.id = p.category_id
      ORDER BY p.id DESC
    `)
    .all();
  res.json({ products });
});

router.post('/products', (req, res) => {
  const {
    category_id,
    name,
    description,
    ingredients = '',
    image_url = '/images/juiceee-signature.jpg',
    price_small,
    price_medium,
    price_large,
    calories = 140,
    prep_time_mins = 5,
    is_bestseller = false,
    is_new = false,
    is_available = true,
  } = req.body || {};

  if (!category_id || !name || !description || !price_small || !price_medium || !price_large) {
    return res.status(400).json({ error: 'Name, category, description, and Small/Medium/Large prices are required.' });
  }

  const baseSlug = slugify(name);
  const existing = db.prepare('SELECT id FROM products WHERE slug = ?').get(baseSlug);
  const slug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

  const result = db
    .prepare(`
      INSERT INTO products (
        category_id, name, slug, description, ingredients, image_url,
        price_small, price_medium, price_large, calories, prep_time_mins,
        is_bestseller, is_new, is_available
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      Number(category_id),
      String(name).trim(),
      slug,
      String(description).trim(),
      String(ingredients).trim(),
      String(image_url || '/images/juiceee-signature.jpg').trim(),
      Number(price_small),
      Number(price_medium),
      Number(price_large),
      Number(calories) || 140,
      Number(prep_time_mins) || 5,
      is_bestseller ? 1 : 0,
      is_new ? 1 : 0,
      is_available ? 1 : 0
    );

  const created = db
    .prepare('SELECT p.*, c.name AS category_name FROM products p JOIN categories c ON c.id = p.category_id WHERE p.id = ?')
    .get(Number(result.lastInsertRowid));
  res.status(201).json({ product: created });
});

router.put('/products/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Product not found.' });

  const {
    category_id = existing.category_id,
    name = existing.name,
    description = existing.description,
    ingredients = existing.ingredients,
    image_url = existing.image_url,
    price_small = existing.price_small,
    price_medium = existing.price_medium,
    price_large = existing.price_large,
    calories = existing.calories,
    prep_time_mins = existing.prep_time_mins,
    is_bestseller = existing.is_bestseller,
    is_new = existing.is_new,
    is_available = existing.is_available,
  } = req.body || {};

  db.prepare(`
    UPDATE products
    SET category_id = ?, name = ?, description = ?, ingredients = ?, image_url = ?,
        price_small = ?, price_medium = ?, price_large = ?, calories = ?, prep_time_mins = ?,
        is_bestseller = ?, is_new = ?, is_available = ?
    WHERE id = ?
  `).run(
    Number(category_id),
    String(name).trim(),
    String(description).trim(),
    String(ingredients).trim(),
    String(image_url).trim(),
    Number(price_small),
    Number(price_medium),
    Number(price_large),
    Number(calories),
    Number(prep_time_mins),
    is_bestseller ? 1 : 0,
    is_new ? 1 : 0,
    is_available ? 1 : 0,
    existing.id
  );

  const updated = db
    .prepare('SELECT p.*, c.name AS category_name FROM products p JOIN categories c ON c.id = p.category_id WHERE p.id = ?')
    .get(existing.id);
  res.json({ product: updated });
});

router.patch('/products/:id/availability', (req, res) => {
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Product not found.' });
  const nextVal = req.body?.is_available !== undefined ? (req.body.is_available ? 1 : 0) : existing.is_available ? 0 : 1;
  db.prepare('UPDATE products SET is_available = ? WHERE id = ?').run(nextVal, existing.id);
  res.json({ id: existing.id, is_available: nextVal });
});

router.delete('/products/:id', (req, res) => {
  const info = db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Product not found.' });
  res.json({ ok: true });
});

// Categories CRUD
router.get('/categories', (_req, res) => {
  const categories = db
    .prepare(`
      SELECT c.*, COUNT(p.id) AS product_count
      FROM categories c
      LEFT JOIN products p ON p.category_id = c.id
      GROUP BY c.id
      ORDER BY c.sort_order ASC, c.id ASC
    `)
    .all();
  res.json({ categories });
});

router.post('/categories', (req, res) => {
  const { name, description = '', accent_color = '#65D01E', sort_order = 10, is_active = true } = req.body || {};
  if (!name || !String(name).trim()) {
    return res.status(400).json({ error: 'Category name is required.' });
  }
  const slug = slugify(name);
  const existing = db.prepare('SELECT id FROM categories WHERE slug = ? OR LOWER(name) = LOWER(?)').get(slug, name);
  if (existing) return res.status(409).json({ error: 'Category already exists.' });

  const result = db
    .prepare('INSERT INTO categories (name, slug, description, accent_color, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?)')
    .run(String(name).trim(), slug, String(description).trim(), String(accent_color).trim(), Number(sort_order) || 10, is_active ? 1 : 0);

  const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(Number(result.lastInsertRowid));
  res.status(201).json({ category });
});

router.put('/categories/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM categories WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Category not found.' });

  const {
    name = existing.name,
    description = existing.description,
    accent_color = existing.accent_color,
    sort_order = existing.sort_order,
    is_active = existing.is_active,
  } = req.body || {};

  db.prepare('UPDATE categories SET name = ?, description = ?, accent_color = ?, sort_order = ?, is_active = ? WHERE id = ?').run(
    String(name).trim(),
    String(description).trim(),
    String(accent_color).trim(),
    Number(sort_order),
    is_active ? 1 : 0,
    existing.id
  );
  const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(existing.id);
  res.json({ category });
});

router.delete('/categories/:id', (req, res) => {
  const count = db.prepare('SELECT COUNT(*) AS c FROM products WHERE category_id = ?').get(req.params.id).c;
  if (count > 0) {
    return res.status(400).json({ error: `Cannot delete category with ${count} active products. Move or delete products first.` });
  }
  const info = db.prepare('DELETE FROM categories WHERE id = ?').run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Category not found.' });
  res.json({ ok: true });
});

// Orders Management
router.get('/orders', (req, res) => {
  const { status } = req.query;
  const rows = status && status !== 'all'
    ? db.prepare('SELECT * FROM orders WHERE status = ? ORDER BY id DESC').all(status)
    : db.prepare('SELECT * FROM orders ORDER BY id DESC').all();
  res.json({ orders: rows.map(hydrateOrder) });
});

const VALID_STATUSES = ['Received', 'Preparing', 'Ready', 'Out for Delivery', 'Completed', 'Rejected'];

router.patch('/orders/:id/status', (req, res) => {
  const { status } = req.body || {};
  if (!VALID_STATUSES.includes(status)) {
    return res.status(400).json({ error: `Status must be one of: ${VALID_STATUSES.join(', ')}` });
  }
  const existing = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Order not found.' });

  db.prepare("UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, existing.id);

  if (status === 'Completed') {
    db.prepare("UPDATE payments SET status = 'Paid' WHERE order_id = ?").run(existing.id);
  } else if (status === 'Rejected') {
    db.prepare("UPDATE payments SET status = CASE WHEN method = 'UPI' THEN 'Refunded' ELSE 'Failed' END WHERE order_id = ?").run(existing.id);
  }

  const updated = hydrateOrder(db.prepare('SELECT * FROM orders WHERE id = ?').get(existing.id));
  broadcastOrderEvent('order:updated', updated);
  res.json({ order: updated });
});

// Customers Management
router.get('/customers', (_req, res) => {
  const customers = db
    .prepare(`
      SELECT u.id, u.name, u.email, u.phone, u.created_at,
             COUNT(o.id) AS order_count,
             COALESCE(SUM(CASE WHEN o.status != 'Rejected' THEN o.total_amount ELSE 0 END), 0) AS total_spent,
             MAX(o.created_at) AS last_order_at
      FROM users u
      LEFT JOIN orders o ON o.user_id = u.id
      WHERE u.role = 'customer'
      GROUP BY u.id
      ORDER BY u.id DESC
    `)
    .all();
  res.json({ customers });
});

// Coupons CRUD
router.get('/coupons', (_req, res) => {
  const coupons = db.prepare('SELECT * FROM coupons ORDER BY id DESC').all();
  res.json({ coupons });
});

router.post('/coupons', (req, res) => {
  const {
    code,
    description = '',
    discount_type = 'percent',
    discount_value,
    min_order_amount = 0,
    max_discount = null,
    is_active = true,
    expires_at = null,
  } = req.body || {};

  if (!code || !discount_value || !['percent', 'flat'].includes(discount_type)) {
    return res.status(400).json({ error: 'Valid code, discount type, and discount value are required.' });
  }
  const cleanCode = String(code).trim().toUpperCase();
  const exists = db.prepare('SELECT id FROM coupons WHERE UPPER(code) = ?').get(cleanCode);
  if (exists) return res.status(409).json({ error: 'Coupon code already exists.' });

  const result = db
    .prepare(`
      INSERT INTO coupons (code, description, discount_type, discount_value, min_order_amount, max_discount, is_active, expires_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      cleanCode,
      String(description).trim(),
      discount_type,
      Number(discount_value),
      Number(min_order_amount) || 0,
      max_discount ? Number(max_discount) : null,
      is_active ? 1 : 0,
      expires_at || null
    );
  const coupon = db.prepare('SELECT * FROM coupons WHERE id = ?').get(Number(result.lastInsertRowid));
  res.status(201).json({ coupon });
});

router.put('/coupons/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM coupons WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Coupon not found.' });
  const {
    description = existing.description,
    discount_type = existing.discount_type,
    discount_value = existing.discount_value,
    min_order_amount = existing.min_order_amount,
    max_discount = existing.max_discount,
    is_active = existing.is_active,
    expires_at = existing.expires_at,
  } = req.body || {};

  db.prepare(`
    UPDATE coupons
    SET description = ?, discount_type = ?, discount_value = ?, min_order_amount = ?, max_discount = ?, is_active = ?, expires_at = ?
    WHERE id = ?
  `).run(
    String(description).trim(),
    discount_type,
    Number(discount_value),
    Number(min_order_amount) || 0,
    max_discount ? Number(max_discount) : null,
    is_active ? 1 : 0,
    expires_at || null,
    existing.id
  );
  const coupon = db.prepare('SELECT * FROM coupons WHERE id = ?').get(existing.id);
  res.json({ coupon });
});

router.delete('/coupons/:id', (req, res) => {
  const info = db.prepare('DELETE FROM coupons WHERE id = ?').run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Coupon not found.' });
  res.json({ ok: true });
});

// Contact messages
router.get('/messages', (_req, res) => {
  const messages = db.prepare('SELECT * FROM contact_messages ORDER BY id DESC').all();
  res.json({ messages });
});

export default router;
