import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, 'data');
fs.mkdirSync(dataDir, { recursive: true });

const dbPath = path.join(dataDir, 'juiceee.db');
export const db = new DatabaseSync(dbPath);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function runTransaction(fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer' CHECK(role IN ('customer', 'admin')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      slug TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL DEFAULT '',
      accent_color TEXT NOT NULL DEFAULT '#65D01E',
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL,
      ingredients TEXT NOT NULL DEFAULT '',
      image_url TEXT NOT NULL,
      price_small INTEGER NOT NULL,
      price_medium INTEGER NOT NULL,
      price_large INTEGER NOT NULL,
      calories INTEGER NOT NULL DEFAULT 140,
      prep_time_mins INTEGER NOT NULL DEFAULT 5,
      is_bestseller INTEGER NOT NULL DEFAULT 0,
      is_new INTEGER NOT NULL DEFAULT 0,
      is_available INTEGER NOT NULL DEFAULT 1,
      popularity_score INTEGER NOT NULL DEFAULT 50,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS customer_addresses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      label TEXT NOT NULL DEFAULT 'Home',
      full_address TEXT NOT NULL,
      landmark TEXT NOT NULL DEFAULT '',
      pincode TEXT NOT NULL DEFAULT '',
      is_default INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS coupons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL DEFAULT '',
      discount_type TEXT NOT NULL CHECK(discount_type IN ('percent', 'flat')),
      discount_value INTEGER NOT NULL,
      min_order_amount INTEGER NOT NULL DEFAULT 0,
      max_discount INTEGER DEFAULT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      expires_at TEXT DEFAULT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_code TEXT NOT NULL UNIQUE,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      delivery_address TEXT NOT NULL DEFAULT '',
      order_type TEXT NOT NULL CHECK(order_type IN ('Pickup', 'Home Delivery')),
      payment_method TEXT NOT NULL CHECK(payment_method IN ('Cash on Delivery', 'UPI')),
      subtotal INTEGER NOT NULL,
      delivery_fee INTEGER NOT NULL DEFAULT 0,
      discount_amount INTEGER NOT NULL DEFAULT 0,
      coupon_code TEXT DEFAULT NULL,
      total_amount INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'Received' CHECK(status IN ('Received', 'Preparing', 'Ready', 'Out for Delivery', 'Completed', 'Rejected')),
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
      product_name TEXT NOT NULL,
      image_url TEXT NOT NULL DEFAULT '',
      size TEXT NOT NULL CHECK(size IN ('Small', 'Medium', 'Large')),
      unit_price INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      line_total INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      method TEXT NOT NULL,
      amount INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'Pending' CHECK(status IN ('Pending', 'Paid', 'Failed', 'Refunded')),
      transaction_ref TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS contact_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      subject TEXT NOT NULL DEFAULT 'Feedback',
      message TEXT NOT NULL,
      rating INTEGER NOT NULL DEFAULT 5,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  seedInitialData();
}

function seedInitialData() {
  const userCount = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
  if (userCount === 0) {
    const adminHash = bcrypt.hashSync('Admin@123', 10);
    const customerHash = bcrypt.hashSync('Fresh@123', 10);

    const insertUser = db.prepare(
      'INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)'
    );
    insertUser.run('JUICEEE Admin', 'admin@juiceee.in', '9876500001', adminHash, 'admin');
    const customerRes = insertUser.run('Aarav Sharma', 'aarav@example.com', '9876543210', customerHash, 'customer');
    const customerId = Number(customerRes.lastInsertRowid);

    const insertAddr = db.prepare(
      'INSERT INTO customer_addresses (user_id, label, full_address, landmark, pincode, is_default) VALUES (?, ?, ?, ?, ?, ?)'
    );
    insertAddr.run(customerId, 'Home', 'Flat 402, Palm Grove Residences, 12th Main Indiranagar, Bengaluru', 'Near Metro Station', '560038', 1);
    insertAddr.run(customerId, 'Studio', '2nd Floor, Glasshouse Co-Work, Koramangala 4th Block, Bengaluru', 'Opposite Sony Signal', '560034', 0);
  }

  const catCount = db.prepare('SELECT COUNT(*) AS count FROM categories').get().count;
  if (catCount === 0) {
    const categories = [
      ['Fresh Fruit Juices', 'fresh-fruit-juices', '100% cold-pressed seasonal & citrus juices with zero added sugar.', '#FF7A1A', 1],
      ['Milkshakes', 'milkshakes', 'Velvety thick shakes spun with organic milk, real fruit pulp & gelato.', '#F43F5E', 2],
      ['Mojitos', 'mojitos', 'Sparkling crushed-ice coolers muddled with garden mint & zesty lime.', '#65D01E', 3],
      ['Smoothies', 'smoothies', 'Nutrient-dense antioxidant blends topped with superfoods & seeds.', '#A855F7', 4],
      ['Falooda', 'falooda', 'Royal layered dessert drinks with rose milk, sabja seeds, vermicelli & kulfi.', '#EC4899', 5],
      ['Special JUICEEE Drinks', 'special-juiceee-drinks', 'Signature multi-layered house elixirs crafted by our juice mixologists.', '#FACC15', 6],
      ['Seasonal Specials', 'seasonal-specials', 'Limited-harvest orchard blends pressed fresh while in peak season.', '#10B981', 7],
    ];
    const insertCat = db.prepare(
      'INSERT INTO categories (name, slug, description, accent_color, sort_order) VALUES (?, ?, ?, ?, ?)'
    );
    for (const c of categories) insertCat.run(...c);
  }

  const prodCount = db.prepare('SELECT COUNT(*) AS count FROM products').get().count;
  if (prodCount === 0) {
    const catRows = db.prepare('SELECT id, slug FROM categories').all();
    const catMap = Object.fromEntries(catRows.map((c) => [c.slug, c.id]));

    const products = [
      // Fresh Fruit Juices
      [
        catMap['fresh-fruit-juices'],
        'Valencia Sunburst Orange',
        'valencia-sunburst-orange',
        'Cold-pressed sun-ripened Valencia oranges bursting with crisp vitamin C brightness.',
        'Valencia Oranges, Zest Oil, Himalayan Pink Salt',
        '/images/fresh-orange.jpg',
        99, 139, 179, 120, 4, 1, 0, 1, 98,
      ],
      [
        catMap['fresh-fruit-juices'],
        'Emerald Green Detox',
        'emerald-green-detox',
        'Crisp green apple, kiwi, baby kale, cucumber, and fresh lime cold-pressed to order.',
        'Green Apple, Kiwi, Cucumber, Kale, Lime, Ginger',
        '/images/green-detox.jpg',
        129, 169, 209, 95, 5, 1, 0, 1, 94,
      ],
      [
        catMap['fresh-fruit-juices'],
        'Watermelon Mint Cooler',
        'watermelon-mint-cooler',
        'Hydrating ruby watermelon cold-pressed with crushed garden mint and black salt.',
        'Red Watermelon, Garden Mint, Lime, Black Salt',
        '/images/pomegranate-ruby.jpg',
        89, 119, 149, 85, 4, 0, 0, 1, 88,
      ],
      [
        catMap['fresh-fruit-juices'],
        'Golden Pineapple Ginger Zing',
        'golden-pineapple-ginger-zing',
        'Sweet Mauritius pineapple balanced with a fiery fresh ginger root kick.',
        'Sweet Pineapple, Fresh Ginger, Turmeric, Lime',
        '/images/pineapple-juice.jpg',
        109, 149, 189, 115, 5, 0, 1, 1, 82,
      ],
      [
        catMap['fresh-fruit-juices'],
        'Ruby Pomegranate Elixir',
        'ruby-pomegranate-elixir',
        'Pure hand-shelled Bhagwa pomegranate arils pressed slowly for antioxidant richness.',
        'Bhagwa Pomegranate, Lemon Drop, Mint',
        '/images/pomegranate-ruby.jpg',
        149, 199, 249, 135, 6, 1, 0, 1, 91,
      ],

      // Milkshakes
      [
        catMap['milkshakes'],
        'Alphonso Gold Mango Shake',
        'alphonso-gold-mango-shake',
        'Thick Ratnagiri Alphonso mango blended with chilled cream, vanilla gelato & pistachio.',
        'Alphonso Mango, A2 Milk, Vanilla Gelato, Pistachio',
        '/images/mango-shake.jpg',
        149, 189, 229, 280, 6, 1, 0, 1, 99,
      ],
      [
        catMap['milkshakes'],
        'Velvet Strawberry Cream',
        'velvet-strawberry-cream',
        'Mahabaleshwar strawberries whipped into silky chilled cream with berry compote.',
        'Fresh Strawberries, Whipped Cream, Milk, Berry Compote',
        '/images/strawberry-shake.jpg',
        139, 179, 219, 260, 5, 1, 0, 1, 92,
      ],
      [
        catMap['milkshakes'],
        'Belgian Dark Choco Hazelnut',
        'belgian-dark-choco-hazelnut',
        '70% dark Belgian cocoa spun with roasted hazelnut praline and chocolate curls.',
        'Belgian Dark Chocolate, Hazelnut Praline, Milk, Cocoa',
        '/images/royal-falooda.jpg',
        159, 199, 249, 340, 6, 0, 1, 1, 89,
      ],

      // Mojitos
      [
        catMap['mojitos'],
        'Classic Lime Mint Mojito',
        'classic-lime-mint-mojito',
        'Effervescent sparkling cooler muddled with Gondhoraj lime, crushed ice & fresh mint.',
        'Fresh Lime, Garden Mint, Sparkling Soda, Cane Syrup',
        '/images/mojito-lime.jpg',
        99, 129, 159, 90, 4, 1, 0, 1, 95,
      ],
      [
        catMap['mojitos'],
        'Wild Berry Blast Mojito',
        'wild-berry-blast-mojito',
        'Blackberries, strawberries, and muddled lime topped with fizzy berry sparkle.',
        'Blackberry, Strawberry, Lime, Mint, Sparkling Water',
        '/images/mojito-berry.jpg',
        119, 149, 189, 110, 5, 0, 1, 1, 86,
      ],

      // Smoothies
      [
        catMap['smoothies'],
        'Acai & Wild Berry Smoothie',
        'acai-wild-berry-smoothie',
        'Organic Brazilian acai, blueberries, raspberries, Greek yogurt & chia super-seeds.',
        'Acai Berry, Blueberry, Raspberry, Greek Yogurt, Chia Seeds',
        '/images/smoothie-berry.jpg',
        169, 219, 269, 210, 6, 1, 0, 1, 93,
      ],
      [
        catMap['smoothies'],
        'Tropical Pina Coconut Bowl-Sip',
        'tropical-pina-coconut-sip',
        'Creamy tender coconut meat blended with golden pineapple, banana & toasted coconut.',
        'Tender Coconut, Pineapple, Banana, Almond Milk, Chia',
        '/images/smoothie-tropical.jpg',
        149, 189, 239, 225, 6, 0, 1, 1, 84,
      ],

      // Falooda
      [
        catMap['falooda'],
        'Royal Rose Shahi Falooda',
        'royal-rose-shahi-falooda',
        'Iconic layered rose milk, silky sev vermicelli, sabja basil seeds, ruby jelly & kulfi scoop.',
        'Damask Rose Syrup, Sabja Seeds, Vermicelli, Jelly, Vanilla Ice Cream, Pistachio',
        '/images/royal-falooda.jpg',
        159, 199, 249, 360, 7, 1, 0, 1, 96,
      ],
      [
        catMap['falooda'],
        'Kesar Mango Royal Falooda',
        'kesar-mango-royal-falooda',
        'Saffron-infused mango cream layered with chilled vermicelli, sabja & mango gelato.',
        'Saffron, Alphonso Mango, Sabja Seeds, Vermicelli, Almond Flakes',
        '/images/mango-shake.jpg',
        169, 209, 259, 380, 7, 0, 1, 1, 87,
      ],

      // Special JUICEEE Drinks
      [
        catMap['special-juiceee-drinks'],
        'JUICEEE Sunset Elixir',
        'juiceee-sunset-elixir',
        'Our flagship tri-layer creation: Alphonso mango, blood orange, passionfruit & pomegranate.',
        'Alphonso Mango, Blood Orange, Passionfruit, Pomegranate, Mint',
        '/images/juiceee-signature.jpg',
        159, 199, 249, 145, 6, 1, 1, 1, 100,
      ],
      [
        catMap['special-juiceee-drinks'],
        'Citrus Glow Immunity Shot Pack',
        'citrus-glow-immunity',
        'Concentrated cold-pressed orange, raw turmeric, ginger, cayenne & raw forest honey.',
        'Valencia Orange, Raw Turmeric, Ginger, Lemon, Raw Honey',
        '/images/fresh-orange.jpg',
        119, 159, 199, 95, 4, 0, 1, 1, 85,
      ],

      // Seasonal Specials
      [
        catMap['seasonal-specials'],
        'Pearl Lychee & Rose Sparkler',
        'pearl-lychee-rose-sparkler',
        'Juicy Muzaffarpur lychees muddled with organic rosewater and crushed crystal ice.',
        'Fresh Lychee, Rosewater, Lime Juice, Sparkling Mint',
        '/images/smoothie-tropical.jpg',
        139, 179, 219, 125, 5, 1, 1, 1, 90,
      ],
      [
        catMap['seasonal-specials'],
        'Spiced Jamun & Lime Cooler',
        'spiced-jamun-lime-cooler',
        'Tangy orchard jamun pulp whisked with roasted cumin, mint & chilled citrus.',
        'Black Jamun, Lime, Mint, Himalayan Salt, Roasted Cumin',
        '/images/mojito-berry.jpg',
        129, 169, 209, 105, 5, 0, 1, 1, 83,
      ],
    ];

    const insertProd = db.prepare(`
      INSERT INTO products (
        category_id, name, slug, description, ingredients, image_url,
        price_small, price_medium, price_large, calories, prep_time_mins,
        is_bestseller, is_new, is_available, popularity_score
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const p of products) insertProd.run(...p);
  }

  const couponCount = db.prepare('SELECT COUNT(*) AS count FROM coupons').get().count;
  if (couponCount === 0) {
    const insertCoupon = db.prepare(`
      INSERT INTO coupons (code, description, discount_type, discount_value, min_order_amount, max_discount, is_active, expires_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertCoupon.run('FRESH20', '20% off on orders above ₹299 (up to ₹120)', 'percent', 20, 299, 120, 1, '2027-12-31');
    insertCoupon.run('JUICEEE50', 'Flat ₹50 off on orders above ₹249', 'flat', 50, 249, null, 1, '2027-12-31');
    insertCoupon.run('SIP100', 'Flat ₹100 off on party orders above ₹599', 'flat', 100, 599, null, 1, '2027-12-31');
    insertCoupon.run('WELCOME15', '15% off on your first sip (up to ₹90)', 'percent', 15, 0, 90, 1, '2027-12-31');
  }

  const orderCount = db.prepare('SELECT COUNT(*) AS count FROM orders').get().count;
  if (orderCount === 0) {
    const customer = db.prepare("SELECT id, name, phone FROM users WHERE role = 'customer' LIMIT 1").get();
    const prods = db.prepare('SELECT id, name, image_url, price_medium, price_large FROM products LIMIT 6').all();
    if (customer && prods.length >= 4) {
      const insertOrder = db.prepare(`
        INSERT INTO orders (
          order_code, user_id, customer_name, customer_phone, delivery_address,
          order_type, payment_method, subtotal, delivery_fee, discount_amount,
          coupon_code, total_amount, status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now', ?), datetime('now', ?))
      `);
      const insertItem = db.prepare(`
        INSERT INTO order_items (order_id, product_id, product_name, image_url, size, unit_price, quantity, line_total)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const insertPay = db.prepare(`
        INSERT INTO payments (order_id, method, amount, status, transaction_ref, created_at)
        VALUES (?, ?, ?, ?, ?, datetime('now', ?))
      `);

      // Order 1 - Completed 2 days ago
      const o1 = Number(
        insertOrder.run(
          'JCE-2026-1001',
          customer.id,
          customer.name,
          customer.phone,
          'Flat 402, Palm Grove Residences, 12th Main Indiranagar, Bengaluru',
          'Home Delivery',
          'UPI',
          prods[0].price_medium * 2 + prods[1].price_large,
          30,
          50,
          'JUICEEE50',
          prods[0].price_medium * 2 + prods[1].price_large + 30 - 50,
          'Completed',
          '-2 days',
          '-2 days'
        ).lastInsertRowid
      );
      insertItem.run(o1, prods[0].id, prods[0].name, prods[0].image_url, 'Medium', prods[0].price_medium, 2, prods[0].price_medium * 2);
      insertItem.run(o1, prods[1].id, prods[1].name, prods[1].image_url, 'Large', prods[1].price_large, 1, prods[1].price_large);
      insertPay.run(o1, 'UPI', prods[0].price_medium * 2 + prods[1].price_large + 30 - 50, 'Paid', 'UPI-99384210', '-2 days');

      // Order 2 - Completed yesterday
      const o2Sub = prods[2].price_medium + prods[3].price_large;
      const o2 = Number(
        insertOrder.run(
          'JCE-2026-1002',
          customer.id,
          customer.name,
          customer.phone,
          'Pickup at JUICEEE Flagship Bar',
          'Pickup',
          'UPI',
          o2Sub,
          0,
          0,
          null,
          o2Sub,
          'Completed',
          '-1 days',
          '-1 days'
        ).lastInsertRowid
      );
      insertItem.run(o2, prods[2].id, prods[2].name, prods[2].image_url, 'Medium', prods[2].price_medium, 1, prods[2].price_medium);
      insertItem.run(o2, prods[3].id, prods[3].name, prods[3].image_url, 'Large', prods[3].price_large, 1, prods[3].price_large);
      insertPay.run(o2, 'UPI', o2Sub, 'Paid', 'UPI-88421094', '-1 days');

      // Order 3 - Active Preparing today
      const o3Sub = prods[4].price_large * 2;
      const o3 = Number(
        insertOrder.run(
          'JCE-2026-1003',
          null,
          'Meera Nair',
          '9900112233',
          '88 Church Street, Ashok Nagar, Bengaluru',
          'Home Delivery',
          'Cash on Delivery',
          o3Sub,
          30,
          0,
          null,
          o3Sub + 30,
          'Preparing',
          '-15 minutes',
          '-10 minutes'
        ).lastInsertRowid
      );
      insertItem.run(o3, prods[4].id, prods[4].name, prods[4].image_url, 'Large', prods[4].price_large, 2, o3Sub);
      insertPay.run(o3, 'Cash on Delivery', o3Sub + 30, 'Pending', 'COD-PENDING', '-15 minutes');
    }
  }
}
