import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { initDatabase } from './db.js';
import { optionalAuth } from './auth.js';
import { addSseClient } from './events.js';
import authRoutes from './routes/authRoutes.js';
import storeRoutes from './routes/storeRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.join(__dirname, '..');

initDatabase();

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.use(cors());
app.use(express.json({ limit: '4mb' }));

// Static assets & uploaded images
app.use('/images', express.static(path.join(rootDir, 'public', 'images')));
app.use('/uploads', express.static(path.join(rootDir, 'public', 'uploads')));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, brand: 'JUICEEE', timestamp: new Date().toISOString() });
});

// Real-time SSE stream for order updates
app.get('/api/events', optionalAuth, (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  addSseClient(res, {
    role: req.user?.role || 'guest',
    userId: req.user?.id || null,
    orderCode: req.query.orderCode ? String(req.query.orderCode).trim().toUpperCase() : null,
  });
});

app.use('/api/auth', authRoutes);
app.use('/api', storeRoutes);
app.use('/api', orderRoutes);
app.use('/api/admin', adminRoutes);

// Serve built production frontend if dist exists
const distDir = path.join(rootDir, 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`JUICEEE API & Server running at http://localhost:${PORT}`);
});
