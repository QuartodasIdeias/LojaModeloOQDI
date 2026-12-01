import express from 'express';
import cookieParser from 'cookie-parser';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getDb } from './db.js';
import {
  createRateLimiter,
  generateSessionToken,
  hashPassword,
  hashToken,
  sanitizeText,
  securityHeaders,
  timingSafeSecretMatch,
  validateStrongPassword,
  verifyPassword
} from './security.js';
import {
  appendMessage,
  buildSignedProductLink,
  getOrCreateSiteContact,
  listMessages,
  resolveCrossChannelToken,
  upsertSocialContact
} from './contacts.js';
import { calculateShippingDemo, createDemoOrder } from './orders.js';
import { buildFinanceCsv, getFinanceDashboard, registerInventoryMovement } from './finance.js';
import {
  SOCIALBOT_CRITERIA,
  SOCIALBOT_FORMATS,
  SOCIALBOT_POST_TYPES,
  SOCIALBOT_TONES,
  WEEKDAYS,
  generateSocialbotQueue,
  getSocialbotConfig,
  publishSocialPostRecord,
  saveSocialbotConfig
} from './socialbot.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.join(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const MEDIA_DIR = path.join(ROOT_DIR, 'public', 'media');

const PORT = Number(process.env.PORT || 3090);
const SITE_URL = process.env.SITE_URL || `http://localhost:${PORT}`;
const LINK_SIGNING_SECRET = process.env.LINK_SIGNING_SECRET || 'dev_link_secret_lojamodelo';
const N8N_WEBHOOK_SECRET = process.env.N8N_WEBHOOK_SECRET || 'dev_n8n_secret_lojamodelo';
const INSTAGRAM_HANDLE = process.env.INSTAGRAM_HANDLE || 'labellatavolamodelo';

// Níveis de Hierarquia
export const ROLE_HIERARCHY = {
  admin: { level: 100, label: 'Administrador Geral (Acesso Total)' },
  gerencia_1: { level: 80, label: 'Gerência 1 — Operações & Geral' },
  gerencia_2: { level: 70, label: 'Gerência 2 — Cozinha & Produção (Chef)' },
  gerencia_3: { level: 60, label: 'Gerência 3 — Atendimento & Marketing' },
  gerencia_4: { level: 50, label: 'Gerência 4 — Salão & Delivery' },
  funcionario: { level: 30, label: 'Funcionário — Balcão & Cozinha' },
  cliente: { level: 10, label: 'Cliente' }
};

// Ordem das etapas do pedido gastronômico
export const ORDER_STAGES = [
  { key: 'recebido', label: 'Pedido Recebido', description: 'Seu pedido foi registrado na cozinha.', icon: 'clipboard' },
  { key: 'confirmado', label: 'Confirmado pela Cozinha', description: 'Chef conferiu e colocou os pratos na fila.', icon: 'check-circle' },
  { key: 'em_preparo', label: 'No Fogo / Em Preparação', description: 'Nossa equipe está preparando com ingredientes frescos.', icon: 'flame' },
  { key: 'pronto', label: 'Pronto na Bancada', description: 'Prato finalizado, embalado e pronto para envio ou retirada.', icon: 'package' },
  { key: 'saiu_entrega', label: 'Saiu para Entrega', description: 'O entregador está a caminho do seu endereço.', icon: 'bike' },
  { key: 'entregue', label: 'Entregue / Concluído', description: 'Bom apetite! Pedido concluído.', icon: 'party' }
];

export function createApp(customDbPath) {
  const db = getDb(customDbPath);
  const app = express();

  app.set('trust proxy', 1);
  app.use(securityHeaders);
  app.use(cookieParser());
  app.use(express.json({ limit: '5mb' }));

  app.use('/media', express.static(MEDIA_DIR, { maxAge: '7d' }));

  const authLimiter = createRateLimiter({ windowMs: 60_000, max: 20 });
  const chatLimiter = createRateLimiter({ windowMs: 60_000, max: 50 });

  // ===== Middlewares de Autenticação & Hierarquia =====
  function getAuthUser(req) {
    const rawToken = req.cookies?.lm_session;
    if (!rawToken) return null;
    const tokenHash = hashToken(rawToken);
    const session = db.prepare(`
      SELECT s.user_id, s.expires_at, u.id, u.name, u.email, u.role, u.active
      FROM user_sessions s
      JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ?
    `).get(tokenHash);
    if (!session || !session.active || Date.now() > session.expires_at) {
      return null;
    }
    return session;
  }

  function requireStaff(req, res, next) {
    const user = getAuthUser(req);
    if (!user || user.role === 'cliente') {
      return res.status(401).json({ error: 'Acesso restrito à equipe interna.' });
    }
    req.user = user;
    next();
  }

  function requireManagerOrAdmin(req, res, next) {
    const user = getAuthUser(req);
    const roleInfo = ROLE_HIERARCHY[user?.role];
    if (!user || !roleInfo || roleInfo.level < 50) {
      return res.status(403).json({ error: 'Acesso restrito à gerência ou administrador.' });
    }
    req.user = user;
    next();
  }

  function requireAdmin(req, res, next) {
    const user = getAuthUser(req);
    if (!user || user.role !== 'admin') {
      return res.status(403).json({ error: 'Acesso restrito ao Administrador Geral.' });
    }
    req.user = user;
    next();
  }

  function requireN8nSecret(req, res, next) {
    const provided = req.headers['x-n8n-secret'] || req.headers['x-internal-key'] || '';
    if (!timingSafeSecretMatch(provided, N8N_WEBHOOK_SECRET)) {
      return res.status(401).json({ error: 'Segredo n8n inválido.' });
    }
    next();
  }

  // ===== Auth Routes =====
  app.get('/api/auth/me', (req, res) => {
    const user = getAuthUser(req);
    if (!user) return res.json({ user: null });
    const hierarchyInfo = ROLE_HIERARCHY[user.role] || { level: 10, label: user.role };
    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        role_label: hierarchyInfo.label,
        role_level: hierarchyInfo.level
      }
    });
  });

  app.post('/api/auth/login', authLimiter, (req, res) => {
    const email = sanitizeText(req.body?.email, 120).toLowerCase();
    const password = String(req.body?.password || '');
    const user = db.prepare('SELECT * FROM users WHERE email = ? AND active = 1').get(email);
    if (!user || !verifyPassword(password, user.password_hash, user.password_salt)) {
      return res.status(401).json({ error: 'E-mail ou senha incorretos.' });
    }
    const { raw, hash } = generateSessionToken();
    const now = Date.now();
    const expiresAt = now + 7 * 24 * 3600_000;
    db.prepare('INSERT INTO user_sessions (user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?)')
      .run(user.id, hash, expiresAt, now);

    res.cookie('lm_session', raw, {
      httpOnly: true,
      sameSite: 'lax',
      secure: req.secure || req.headers['x-forwarded-proto'] === 'https',
      maxAge: 7 * 24 * 3600_000
    });

    const hierarchyInfo = ROLE_HIERARCHY[user.role] || { level: 10, label: user.role };
    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        role_label: hierarchyInfo.label,
        role_level: hierarchyInfo.level
      }
    });
  });

  app.post('/api/auth/logout', (req, res) => {
    const rawToken = req.cookies?.lm_session;
    if (rawToken) {
      db.prepare('DELETE FROM user_sessions WHERE token_hash = ?').run(hashToken(rawToken));
    }
    res.clearCookie('lm_session');
    res.json({ ok: true });
  });

  // Helper: determina automaticamente se o cardápio exibido é Almoço ou Jantar pelo horário
  function resolveActiveMealPeriod(settings, reqQuery = {}) {
    const requested = sanitizeText(reqQuery.meal_period || reqQuery.turno || '', 20).toLowerCase();
    if (requested === 'almoco' || requested === 'jantar') return requested;

    const override = String(settings.active_mode_override || 'auto').toLowerCase();
    if (override === 'almoco' || override === 'jantar') return override;

    // Aceita ?local_hour=HH:MM do navegador ou usa horário de Brasília (UTC-3)
    let minutesNow = null;
    const localHour = sanitizeText(reqQuery.local_hour || '', 10);
    if (/^([01]\d|2[0-3]):[0-5]\d$/.test(localHour)) {
      const [h, m] = localHour.split(':').map(Number);
      minutesNow = h * 60 + m;
    } else {
      const brDate = new Date(Date.now() - 3 * 3600_000);
      minutesNow = brDate.getUTCHours() * 60 + brDate.getUTCMinutes();
    }

    const parseMin = (hhmm, fallback) => {
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(String(hhmm || ''))) return fallback;
      const [h, m] = String(hhmm).split(':').map(Number);
      return h * 60 + m;
    };
    const lunchStart = parseMin(settings.lunch_start_hour, 6 * 60);
    const lunchEnd = parseMin(settings.lunch_end_hour, 16 * 60 + 59);

    return minutesNow >= lunchStart && minutesNow <= lunchEnd ? 'almoco' : 'jantar';
  }

  // ===== Public Storefront & Banners APIs =====
  app.get('/api/public/bootstrap', (req, res) => {
    const settingsRows = db.prepare('SELECT key, value FROM store_settings').all();
    const settings = Object.fromEntries(settingsRows.map((r) => [r.key, r.value]));
    const activeMealPeriod = resolveActiveMealPeriod(settings, req.query);

    const categories = db.prepare(`
      SELECT c.slug, c.name, c.description, COUNT(p.id) AS product_count,
        (
          SELECT pi.url FROM product_images pi
          JOIN products p2 ON p2.id = pi.product_id
          WHERE p2.category_slug = c.slug AND p2.active = 1 AND p2.meal_period IN (?, 'ambos')
          ORDER BY p2.featured DESC, pi.sort_order ASC
          LIMIT 1
        ) AS image_url
      FROM categories c
      LEFT JOIN products p ON p.category_slug = c.slug AND p.active = 1 AND p.meal_period IN (?, 'ambos')
      GROUP BY c.id
      HAVING product_count > 0
      ORDER BY c.sort_order ASC, c.name ASC
    `).all(activeMealPeriod, activeMealPeriod);

    const featured = db.prepare(`
      SELECT p.id, p.slug, p.sku, p.name, p.brand, p.category_slug, p.short_description,
        p.original_price_cents, p.price_cents, p.stock, p.featured, p.meal_period, p.video_url,
        p.prep_time_minutes, p.portion_size, p.ingredients, p.dietary_tags, p.customization_options,
        (SELECT url FROM product_images WHERE product_id = p.id ORDER BY sort_order ASC LIMIT 1) AS image_url,
        (SELECT url FROM product_images WHERE product_id = p.id ORDER BY sort_order ASC LIMIT 1 OFFSET 1) AS hover_image_url
      FROM products p
      WHERE p.active = 1 AND p.meal_period IN (?, 'ambos')
      ORDER BY p.featured DESC, p.id ASC
      LIMIT 10
    `).all(activeMealPeriod);

    const promotions = db.prepare(`
      SELECT p.id, p.slug, p.sku, p.name, p.brand, p.category_slug, p.short_description,
        p.original_price_cents, p.price_cents, p.stock, p.featured, p.meal_period, p.video_url,
        p.prep_time_minutes, p.portion_size, p.ingredients, p.dietary_tags, p.customization_options,
        (SELECT url FROM product_images WHERE product_id = p.id ORDER BY sort_order ASC LIMIT 1) AS image_url
      FROM products p
      WHERE p.active = 1 AND p.meal_period IN (?, 'ambos') AND p.original_price_cents > p.price_cents
      ORDER BY (p.original_price_cents - p.price_cents) DESC, p.id ASC
      LIMIT 10
    `).all(activeMealPeriod);

    // Banners ativos por slot pré-determinado
    const banners = db.prepare(`
      SELECT id, slot, title, subtitle, media_type, media_url, link_url, button_text, badge_text, sort_order
      FROM banners
      WHERE active = 1
      ORDER BY sort_order ASC, id ASC
    `).all();

    const totalProducts = db.prepare(
      "SELECT COUNT(*) AS total FROM products WHERE active = 1 AND meal_period IN (?, 'ambos')"
    ).get(activeMealPeriod).total;

    res.json({
      activeMealPeriod,
      settings,
      categories,
      featured,
      promotions,
      banners,
      totalProducts
    });
  });

  app.get('/api/products', (req, res) => {
    const q = sanitizeText(req.query.q || '', 120).toLowerCase();
    const category = sanitizeText(req.query.category || '', 80);
    const sort = sanitizeText(req.query.sort || 'featured', 30);
    const mealPeriod = sanitizeText(req.query.meal_period || '', 20).toLowerCase();

    const conditions = ['p.active = 1'];
    const params = [];

    if (mealPeriod === 'almoco' || mealPeriod === 'jantar') {
      conditions.push("p.meal_period IN (?, 'ambos')");
      params.push(mealPeriod);
    }
    if (category && category !== 'todos') {
      conditions.push('p.category_slug = ?');
      params.push(category);
    }
    if (q) {
      conditions.push('(LOWER(p.name) LIKE ? OR LOWER(p.short_description) LIKE ? OR LOWER(p.ingredients) LIKE ?)');
      const like = `%${q}%`;
      params.push(like, like, like);
    }

    let orderBy = 'p.featured DESC, p.id ASC';
    if (sort === 'price_asc') orderBy = 'p.price_cents ASC';
    else if (sort === 'price_desc') orderBy = 'p.price_cents DESC';
    else if (sort === 'prep_asc') orderBy = 'p.prep_time_minutes ASC';
    else if (sort === 'newest') orderBy = 'p.id DESC';

    const products = db.prepare(`
      SELECT p.id, p.slug, p.sku, p.name, p.brand, p.category_slug, p.short_description,
        p.original_price_cents, p.price_cents, p.stock, p.featured, p.meal_period, p.video_url,
        p.prep_time_minutes, p.portion_size, p.ingredients, p.dietary_tags, p.customization_options,
        (SELECT url FROM product_images WHERE product_id = p.id ORDER BY sort_order ASC LIMIT 1) AS image_url,
        (SELECT url FROM product_images WHERE product_id = p.id ORDER BY sort_order ASC LIMIT 1 OFFSET 1) AS hover_image_url
      FROM products p
      WHERE ${conditions.join(' AND ')}
      ORDER BY ${orderBy}
    `).all(...params);

    res.json({ products });
  });

  app.get('/api/products/:slug', (req, res) => {
    const slug = sanitizeText(req.params.slug, 180);
    const product = db.prepare(`
      SELECT p.*, c.name AS category_name
      FROM products p
      LEFT JOIN categories c ON c.slug = p.category_slug
      WHERE p.slug = ? AND p.active = 1
    `).get(slug);

    if (!product) {
      return res.status(404).json({ error: 'Item não encontrado no cardápio.' });
    }

    const images = db.prepare(`
      SELECT id, url, sort_order FROM product_images WHERE product_id = ? ORDER BY sort_order ASC
    `).all(product.id);

    const related = db.prepare(`
      SELECT p.id, p.slug, p.name, p.brand, p.original_price_cents, p.price_cents, p.prep_time_minutes, p.portion_size,
        (SELECT url FROM product_images WHERE product_id = p.id ORDER BY sort_order ASC LIMIT 1) AS image_url
      FROM products p
      WHERE p.active = 1 AND p.category_slug = ? AND p.id != ?
      ORDER BY p.featured DESC, p.id ASC
      LIMIT 4
    `).all(product.category_slug, product.id);

    res.json({ product, images, related });
  });

  // ===== Shipping & Checkout =====
  app.post('/api/shipping/quote', (req, res) => {
    try {
      const subtotalCents = Number(req.body?.subtotalCents || 0);
      const freeRow = db.prepare("SELECT value FROM store_settings WHERE key = 'free_shipping_min_cents'").get();
      const quotes = calculateShippingDemo(req.body?.cep, subtotalCents, Number(freeRow?.value || 8000));
      res.json({ quotes });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  app.post('/api/coupons/validate', (req, res) => {
    const code = sanitizeText(req.body?.code, 40).toUpperCase();
    const subtotalCents = Number(req.body?.subtotalCents || 0);
    const coupon = db.prepare('SELECT * FROM coupons WHERE code = ? AND active = 1').get(code);
    if (!coupon) {
      return res.status(404).json({ error: 'Cupom inválido. Experimente MODELO10.' });
    }
    if (subtotalCents < coupon.min_order_cents) {
      return res.status(400).json({
        error: `Cupom válido para pedidos acima de R$ ${(coupon.min_order_cents / 100).toFixed(2).replace('.', ',')}.`
      });
    }
    const discountCents = coupon.discount_type === 'percent'
      ? Math.round((subtotalCents * coupon.discount_value) / 100)
      : Math.min(subtotalCents, coupon.discount_value);
    res.json({ valid: true, code: coupon.code, discountCents });
  });

  app.post('/api/orders/demo', async (req, res) => {
    try {
      const siteSid = req.cookies?.lm_site_sid;
      let unifiedContactId = null;
      if (siteSid) {
        const contact = db.prepare('SELECT id FROM unified_contacts WHERE site_session_id = ?').get(siteSid);
        if (contact) unifiedContactId = contact.id;
      }

      const baseOrigin = `${req.headers['x-forwarded-proto'] || req.protocol}://${req.get('host')}` || SITE_URL;
      const order = await createDemoOrder(db, { ...req.body, unifiedContactId }, baseOrigin);

      if (unifiedContactId) {
        appendMessage(db, {
          contactId: unifiedContactId,
          channel: 'site',
          direction: 'system',
          senderName: 'Cozinha',
          body: `Pedido gastronômico ${order.order_code} recebido com sucesso! Tempo estimado de preparo: ${order.estimated_prep_minutes} minutos. Você pode acompanhar o preparo ao vivo no link: ${baseOrigin}/rastreio/${order.order_code}`
        });
      }

      if (process.env.N8N_EVENT_WEBHOOK_URL) {
        fetch(process.env.N8N_EVENT_WEBHOOK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-n8n-secret': N8N_WEBHOOK_SECRET },
          body: JSON.stringify({ event: 'food_order_created', order })
        }).catch(() => {});
      }

      res.status(201).json({ order });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  // ===== Real-time Order Tracking (Acompanhamento do Pedido pelo Cliente) =====
  app.get('/api/orders/track/:orderCode', (req, res) => {
    const code = sanitizeText(req.params.orderCode, 40).toUpperCase();
    const order = db.prepare('SELECT * FROM orders WHERE order_code = ?').get(code);
    if (!order) {
      return res.status(404).json({ error: 'Pedido não encontrado. Verifique o código informado.' });
    }

    const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);
    const history = db.prepare(`
      SELECT id, status, notes, updated_by, created_at
      FROM order_status_history
      WHERE order_id = ?
      ORDER BY created_at ASC, id ASC
    `).all(order.id);

    // Identifica índice da etapa atual
    const currentStageIndex = ORDER_STAGES.findIndex((s) => s.key === order.order_status);
    const stageIndex = currentStageIndex >= 0 ? currentStageIndex : 0;

    // Cálculo do tempo restante estimado em minutos
    const elapsedMinutes = Math.floor((Date.now() - order.created_at) / 60000);
    const totalEstimatedMinutes = (order.estimated_prep_minutes || 25) + (order.delivery_type === 'delivery' ? 15 : 0);
    const remainingMinutes = order.order_status === 'entregue'
      ? 0
      : Math.max(2, totalEstimatedMinutes - elapsedMinutes);

    res.json({
      order,
      items,
      history,
      stages: ORDER_STAGES,
      currentStageIndex: stageIndex,
      elapsedMinutes,
      totalEstimatedMinutes,
      remainingMinutes
    });
  });

  // ===== KDS (Kitchen Display System) & Gerenciamento de Pedidos =====
  app.get('/api/admin/kds/orders', requireStaff, (_req, res) => {
    // Retorna pedidos ativos na cozinha ou expedição
    const activeOrders = db.prepare(`
      SELECT o.*,
        (SELECT COUNT(*) FROM order_items WHERE order_id = o.id) AS total_items
      FROM orders o
      WHERE o.order_status IN ('recebido', 'confirmado', 'em_preparo', 'pronto', 'saiu_entrega')
      ORDER BY o.created_at ASC
    `).all();

    const getItems = db.prepare('SELECT * FROM order_items WHERE order_id = ?');
    for (const o of activeOrders) {
      o.items = getItems.all(o.id);
      o.elapsedMinutes = Math.floor((Date.now() - o.created_at) / 60000);
    }

    res.json({ orders: activeOrders });
  });

  app.post('/api/admin/orders/:id/advance-stage', requireStaff, (req, res) => {
    const id = Number(req.params.id);
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    if (!order) return res.status(404).json({ error: 'Pedido não encontrado.' });

    const currentIndex = ORDER_STAGES.findIndex((s) => s.key === order.order_status);
    if (currentIndex < 0 || currentIndex >= ORDER_STAGES.length - 1) {
      return res.status(400).json({ error: 'O pedido já está na etapa final ou cancelado.' });
    }

    const nextStage = ORDER_STAGES[currentIndex + 1];
    const now = Date.now();
    const notes = sanitizeText(req.body?.notes || nextStage.description, 300);

    db.prepare('UPDATE orders SET order_status = ?, updated_at = ? WHERE id = ?')
      .run(nextStage.key, now, id);

    db.prepare(`
      INSERT INTO order_status_history (order_id, status, notes, updated_by, created_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(id, nextStage.key, notes, req.user.name, now);

    // Se o pedido tiver contato no chat unificado, envia aviso automático da mudança de status
    if (order.unified_contact_id) {
      appendMessage(db, {
        contactId: order.unified_contact_id,
        channel: 'site',
        direction: 'system',
        senderName: 'Cozinha',
        body: `Atualização do Pedido ${order.order_code}: ${nextStage.label}! ${notes}`
      });
    }

    const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    const history = db.prepare('SELECT * FROM order_status_history WHERE order_id = ? ORDER BY created_at ASC').all(id);

    res.json({ order: updated, history, nextStage });
  });

  app.patch('/api/admin/orders/:id/status', requireStaff, (req, res) => {
    const id = Number(req.params.id);
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    if (!order) return res.status(404).json({ error: 'Pedido não encontrado.' });

    const orderStatus = sanitizeText(req.body?.order_status, 60);
    const trackingCode = sanitizeText(req.body?.tracking_code || order.tracking_code, 60);
    const notes = sanitizeText(req.body?.notes || `Status alterado para ${orderStatus}`, 300);
    const now = Date.now();

    db.prepare('UPDATE orders SET order_status = ?, tracking_code = ?, updated_at = ? WHERE id = ?')
      .run(orderStatus, trackingCode, now, id);

    db.prepare(`
      INSERT INTO order_status_history (order_id, status, notes, updated_by, created_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(id, orderStatus, notes, req.user.name, now);

    if (order.unified_contact_id) {
      appendMessage(db, {
        contactId: order.unified_contact_id,
        channel: 'site',
        direction: 'system',
        senderName: 'Cozinha',
        body: `Aviso sobre o pedido ${order.order_code}: status atualizado para "${orderStatus}".`
      });
    }

    res.json({ order: db.prepare('SELECT * FROM orders WHERE id = ?').get(id) });
  });

  // ===== Pre-determined Banner Slots CRUD =====
  app.get('/api/admin/banners', requireManagerOrAdmin, (_req, res) => {
    const banners = db.prepare('SELECT * FROM banners ORDER BY slot ASC, sort_order ASC, id ASC').all();
    res.json({ banners });
  });

  app.post('/api/admin/banners', requireManagerOrAdmin, (req, res) => {
    const slot = sanitizeText(req.body?.slot, 40);
    const validSlots = ['hero_top', 'promo_strip', 'video_showcase', 'footer_callout'];
    if (!validSlots.includes(slot)) {
      return res.status(400).json({ error: 'Slot de banner inválido. Opções: hero_top, promo_strip, video_showcase, footer_callout.' });
    }

    const title = sanitizeText(req.body?.title, 200);
    const mediaUrl = sanitizeText(req.body?.media_url, 600);
    if (!title || !mediaUrl) {
      return res.status(400).json({ error: 'Título e URL da mídia são obrigatórios.' });
    }

    const subtitle = sanitizeText(req.body?.subtitle || '', 400);
    const mediaType = req.body?.media_type === 'video' ? 'video' : 'image';
    const linkUrl = sanitizeText(req.body?.link_url || '', 500);
    const buttonText = sanitizeText(req.body?.button_text || '', 80);
    const badgeText = sanitizeText(req.body?.badge_text || '', 60);
    const active = req.body?.active !== undefined ? (req.body.active ? 1 : 0) : 1;
    const sortOrder = Number.parseInt(req.body?.sort_order, 10) || 0;

    const info = db.prepare(`
      INSERT INTO banners (slot, title, subtitle, media_type, media_url, link_url, button_text, badge_text, active, sort_order, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(slot, title, subtitle, mediaType, mediaUrl, linkUrl, buttonText, badgeText, active, sortOrder, Date.now());

    res.status(201).json({ banner: db.prepare('SELECT * FROM banners WHERE id = ?').get(info.lastInsertRowid) });
  });

  app.patch('/api/admin/banners/:id', requireManagerOrAdmin, (req, res) => {
    const id = Number(req.params.id);
    const banner = db.prepare('SELECT * FROM banners WHERE id = ?').get(id);
    if (!banner) return res.status(404).json({ error: 'Banner não encontrado.' });

    const title = sanitizeText(req.body?.title ?? banner.title, 200);
    const subtitle = sanitizeText(req.body?.subtitle ?? banner.subtitle, 400);
    const mediaType = req.body?.media_type ?? banner.media_type;
    const mediaUrl = sanitizeText(req.body?.media_url ?? banner.media_url, 600);
    const linkUrl = sanitizeText(req.body?.link_url ?? banner.link_url, 500);
    const buttonText = sanitizeText(req.body?.button_text ?? banner.button_text, 80);
    const badgeText = sanitizeText(req.body?.badge_text ?? banner.badge_text, 60);
    const active = req.body?.active !== undefined ? (req.body.active ? 1 : 0) : banner.active;
    const sortOrder = req.body?.sort_order !== undefined ? Number(req.body.sort_order) : banner.sort_order;

    db.prepare(`
      UPDATE banners
      SET title = ?, subtitle = ?, media_type = ?, media_url = ?, link_url = ?, button_text = ?, badge_text = ?, active = ?, sort_order = ?
      WHERE id = ?
    `).run(title, subtitle, mediaType, mediaUrl, linkUrl, buttonText, badgeText, active, sortOrder, id);

    res.json({ banner: db.prepare('SELECT * FROM banners WHERE id = ?').get(id) });
  });

  app.delete('/api/admin/banners/:id', requireManagerOrAdmin, (req, res) => {
    const id = Number(req.params.id);
    db.prepare('DELETE FROM banners WHERE id = ?').run(id);
    res.json({ ok: true });
  });

  // ===== Meta Integration & Social Media Studio (Instagram & Facebook) =====
  app.get('/api/admin/social/config', requireManagerOrAdmin, (_req, res) => {
    const rows = db.prepare(`
      SELECT key, value FROM store_settings
      WHERE key IN ('meta_app_id', 'meta_app_secret', 'meta_access_token', 'meta_ig_account_id', 'meta_fb_page_id', 'meta_connected')
    `).all();
    const config = Object.fromEntries(rows.map((r) => [r.key, r.value]));
    const recentPosts = db.prepare('SELECT * FROM social_posts ORDER BY created_at DESC LIMIT 30').all();

    res.json({
      config: {
        meta_app_id: config.meta_app_id || '',
        meta_app_secret_masked: config.meta_app_secret ? '••••••••' + config.meta_app_secret.slice(-4) : '',
        meta_access_token_masked: config.meta_access_token ? '••••••••' + config.meta_access_token.slice(-6) : '',
        meta_ig_account_id: config.meta_ig_account_id || '',
        meta_fb_page_id: config.meta_fb_page_id || '',
        meta_connected: config.meta_connected === 'true'
      },
      recentPosts
    });
  });

  app.post('/api/admin/social/config', requireAdmin, (req, res) => {
    const upsert = db.prepare(`
      INSERT INTO store_settings (key, value) VALUES (?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value
    `);

    const fields = ['meta_app_id', 'meta_app_secret', 'meta_access_token', 'meta_ig_account_id', 'meta_fb_page_id'];
    for (const f of fields) {
      if (req.body?.[f] !== undefined) {
        upsert.run(f, sanitizeText(String(req.body[f]), 600));
      }
    }

    const hasTokens = Boolean(req.body?.meta_access_token || db.prepare("SELECT value FROM store_settings WHERE key = 'meta_access_token'").get()?.value);
    upsert.run('meta_connected', hasTokens ? 'true' : 'false');

    res.json({ ok: true });
  });

  app.post('/api/admin/social/publish', requireManagerOrAdmin, async (req, res) => {
    const caption = sanitizeText(req.body?.caption, 2200);
    const mediaUrl = sanitizeText(req.body?.media_url, 600);
    const platforms = Array.isArray(req.body?.platforms) && req.body.platforms.length > 0
      ? req.body.platforms
      : ['instagram', 'facebook'];

    if (!caption || !mediaUrl) {
      return res.status(400).json({ error: 'Legenda e URL da imagem do prato são obrigatórias.' });
    }

    const tokenRow = db.prepare("SELECT value FROM store_settings WHERE key = 'meta_access_token'").get();
    const igAccRow = db.prepare("SELECT value FROM store_settings WHERE key = 'meta_ig_account_id'").get();
    const fbPageRow = db.prepare("SELECT value FROM store_settings WHERE key = 'meta_fb_page_id'").get();

    const accessToken = tokenRow?.value || '';
    const igAccountId = igAccRow?.value || '';
    const fbPageId = fbPageRow?.value || '';

    let publishStatus = 'simulated';
    let errorMessage = '';
    const externalIds = {};

    // Se houver credenciais reais da Meta Graph API, executa a chamada real
    if (accessToken && (igAccountId || fbPageId)) {
      try {
        if (platforms.includes('instagram') && igAccountId) {
          // 1. Criar container de mídia
          const createUrl = `https://graph.facebook.com/v20.0/${igAccountId}/media?image_url=${encodeURIComponent(mediaUrl)}&caption=${encodeURIComponent(caption)}&access_token=${encodeURIComponent(accessToken)}`;
          const cRes = await fetch(createUrl, { method: 'POST' });
          const cData = await cRes.json();
          if (cData.id) {
            // 2. Publicar container criado
            const pubUrl = `https://graph.facebook.com/v20.0/${igAccountId}/media_publish?creation_id=${cData.id}&access_token=${encodeURIComponent(accessToken)}`;
            const pRes = await fetch(pubUrl, { method: 'POST' });
            const pData = await pRes.json();
            externalIds.instagram = pData.id || cData.id;
          } else {
            errorMessage += `Instagram: ${cData.error?.message || 'Falha ao criar mídia.'} `;
          }
        }

        if (platforms.includes('facebook') && fbPageId) {
          const fbPhotoUrl = `https://graph.facebook.com/v20.0/${fbPageId}/photos?url=${encodeURIComponent(mediaUrl)}&caption=${encodeURIComponent(caption)}&access_token=${encodeURIComponent(accessToken)}`;
          const fRes = await fetch(fbPhotoUrl, { method: 'POST' });
          const fData = await fRes.json();
          if (fData.id) {
            externalIds.facebook = fData.id;
          } else {
            errorMessage += `Facebook: ${fData.error?.message || 'Falha na publicação.'} `;
          }
        }

        if (Object.keys(externalIds).length > 0) {
          publishStatus = 'published';
        } else if (errorMessage) {
          publishStatus = 'failed';
        }
      } catch (err) {
        publishStatus = 'failed';
        errorMessage = err.message;
      }
    } else {
      // Modo simulação / assistente de postagem com preview pronto
      publishStatus = 'simulated';
    }

    const now = Date.now();
    const info = db.prepare(`
      INSERT INTO social_posts (platforms, caption, media_url, status, external_post_ids, error_message, created_by, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      JSON.stringify(platforms),
      caption,
      mediaUrl,
      publishStatus,
      JSON.stringify(externalIds),
      errorMessage,
      req.user.name,
      now
    );

    const savedPost = db.prepare('SELECT * FROM social_posts WHERE id = ?').get(info.lastInsertRowid);
    res.status(201).json({
      post: savedPost,
      simulated: publishStatus === 'simulated',
      message: publishStatus === 'published'
        ? 'Publicado com sucesso no Instagram e Facebook via Meta API!'
        : (publishStatus === 'simulated'
          ? 'Publicação gerada em modo demonstração. As credenciais do Meta podem ser configuradas no menu de Redes Sociais.'
          : `Erro ao publicar: ${errorMessage}`)
    });
  });

  // ===== Socialbot — Central de Comandos & Automação de Postagens =====
  app.get('/api/admin/socialbot/config', requireManagerOrAdmin, (_req, res) => {
    const config = getSocialbotConfig(db);
    const queue = db.prepare(`
      SELECT sp.*, p.name AS product_name, p.slug AS product_slug, p.video_url AS product_video_url
      FROM social_posts sp
      LEFT JOIN products p ON p.id = sp.product_id
      WHERE sp.status = 'queued'
      ORDER BY sp.id ASC
      LIMIT 30
    `).all();
    const recentPosts = db.prepare(`
      SELECT sp.*, p.name AS product_name, p.slug AS product_slug
      FROM social_posts sp
      LEFT JOIN products p ON p.id = sp.product_id
      WHERE sp.status != 'queued'
      ORDER BY sp.created_at DESC
      LIMIT 30
    `).all();
    const productsWithVideo = db.prepare("SELECT COUNT(*) AS c FROM products WHERE active = 1 AND video_url != ''").get().c;
    const totalActiveProducts = db.prepare('SELECT COUNT(*) AS c FROM products WHERE active = 1').get().c;

    res.json({
      config,
      options: {
        criteria: SOCIALBOT_CRITERIA,
        postTypes: SOCIALBOT_POST_TYPES,
        formats: SOCIALBOT_FORMATS,
        tones: SOCIALBOT_TONES,
        weekdays: WEEKDAYS
      },
      queue,
      recentPosts,
      stats: {
        queuedCount: queue.length,
        publishedCount: recentPosts.length,
        productsWithVideo,
        totalActiveProducts
      }
    });
  });

  app.put('/api/admin/socialbot/config', requireManagerOrAdmin, (req, res) => {
    const saved = saveSocialbotConfig(db, req.body || {});
    if (process.env.N8N_EVENT_WEBHOOK_URL) {
      fetch(process.env.N8N_EVENT_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-n8n-secret': N8N_WEBHOOK_SECRET },
        body: JSON.stringify({ event: 'socialbot_config_updated', config: saved })
      }).catch(() => {});
    }
    res.json({ config: saved, message: 'Regras do Socialbot salvas com sucesso!' });
  });

  app.post('/api/admin/socialbot/generate-queue', requireManagerOrAdmin, (req, res) => {
    try {
      if (req.body?.config && typeof req.body.config === 'object') {
        saveSocialbotConfig(db, req.body.config);
      }
      const baseOrigin = `${req.headers['x-forwarded-proto'] || req.protocol}://${req.get('host')}` || SITE_URL;
      const count = req.body?.count ? Number(req.body.count) : null;
      const result = generateSocialbotQueue(db, req.user.name, baseOrigin, count);
      const productsWithVideo = db.prepare("SELECT COUNT(*) AS c FROM products WHERE active = 1 AND video_url != ''").get().c;
      const totalActiveProducts = db.prepare('SELECT COUNT(*) AS c FROM products WHERE active = 1').get().c;
      const publishedCount = db.prepare("SELECT COUNT(*) AS c FROM social_posts WHERE status != 'queued'").get().c;

      res.status(201).json({
        ...result,
        queue: result.generated,
        stats: {
          queuedCount: result.generated.length,
          publishedCount,
          productsWithVideo,
          totalActiveProducts
        },
        message: `${result.generated.length} postagem(ns) planejadas automaticamente pelo Socialbot!`
      });
    } catch (err) {
      res.status(500).json({ error: `Falha ao gerar fila do Socialbot: ${err.message}` });
    }
  });

  app.post('/api/admin/socialbot/dispatch/:id', requireManagerOrAdmin, async (req, res) => {
    const idParam = req.params.id;
    let postRow = null;
    if (idParam === 'next') {
      postRow = db.prepare("SELECT * FROM social_posts WHERE status = 'queued' ORDER BY id ASC LIMIT 1").get();
      if (!postRow) {
        const baseOrigin = `${req.headers['x-forwarded-proto'] || req.protocol}://${req.get('host')}` || SITE_URL;
        const { generated } = generateSocialbotQueue(db, req.user.name, baseOrigin, 1);
        postRow = generated[0] || null;
      }
    } else {
      postRow = db.prepare('SELECT * FROM social_posts WHERE id = ?').get(Number(idParam));
    }

    if (!postRow) {
      return res.status(404).json({ error: 'Nenhuma postagem encontrada na fila do Socialbot.' });
    }

    const updated = await publishSocialPostRecord(db, postRow, {
      n8nEventUrl: process.env.N8N_EVENT_WEBHOOK_URL || '',
      n8nSecret: N8N_WEBHOOK_SECRET
    });

    res.json({
      post: updated,
      message: updated.status === 'published'
        ? `Post #${updated.id} (${updated.format.toUpperCase()}) disparado com sucesso pelo Socialbot!`
        : (updated.status === 'simulated'
          ? `Post #${updated.id} (${updated.format.toUpperCase()}) executado em modo demonstração pelo Socialbot!`
          : `Falha ao disparar post: ${updated.error_message}`)
    });
  });

  app.delete('/api/admin/socialbot/posts/:id', requireManagerOrAdmin, (req, res) => {
    db.prepare('DELETE FROM social_posts WHERE id = ?').run(Number(req.params.id));
    res.json({ ok: true });
  });

  // Endpoints do Socialbot para integração direta com n8n
  app.get('/api/integrations/n8n/socialbot-config', requireN8nSecret, (_req, res) => {
    const config = getSocialbotConfig(db);
    res.json({ config });
  });

  app.post('/api/integrations/n8n/socialbot-next-post', requireN8nSecret, (req, res) => {
    const config = getSocialbotConfig(db);
    if (!config.enabled) {
      return res.json({ enabled: false, post: null, message: 'Socialbot pausado no painel administrativo.' });
    }
    let next = db.prepare(`
      SELECT sp.*, p.name AS product_name, p.slug AS product_slug, p.video_url AS product_video_url
      FROM social_posts sp
      LEFT JOIN products p ON p.id = sp.product_id
      WHERE sp.status = 'queued'
      ORDER BY sp.id ASC
      LIMIT 1
    `).get();

    if (!next) {
      const { generated } = generateSocialbotQueue(db, 'n8n-cron', SITE_URL, 1);
      next = generated[0] || null;
    }
    res.json({ enabled: true, config, post: next });
  });

  // ===== Chat Unificado & Assumir Atendimento (Human Handover) =====
  app.get('/api/chat/session', (req, res) => {
    let sid = req.cookies?.lm_site_sid;
    if (!sid) {
      sid = crypto.randomBytes(16).toString('hex');
      res.cookie('lm_site_sid', sid, {
        httpOnly: true,
        sameSite: 'lax',
        secure: req.secure || req.headers['x-forwarded-proto'] === 'https',
        maxAge: 30 * 24 * 3600_000
      });
    }

    const crossToken = sanitizeText(req.query.c || '', 500);
    let contact = null;
    let linkedFromSocial = false;

    if (crossToken) {
      contact = resolveCrossChannelToken(db, crossToken, sid, LINK_SIGNING_SECRET);
      if (contact) linkedFromSocial = true;
    }
    if (!contact) {
      contact = getOrCreateSiteContact(db, sid, 'Visitante Gastrô');
    }

    const messages = listMessages(db, contact.id, 60);
    if (messages.length === 0) {
      const welcome = appendMessage(db, {
        contactId: contact.id,
        channel: 'site',
        direction: 'out',
        senderName: 'Maria (Atendente Virtual)',
        body: `Olá! Bem-vindo à La Bella Tavola! 🍕🍔\nEu sou a Maria, atendente virtual da casa. Posso te ajudar a escolher um prato, tirar dúvidas sobre ingredientes ou acompanhar o status do seu pedido. Como posso te servir hoje?`
      });
      if (welcome) messages.push(welcome);
    }

    const igRefLink = `https://ig.me/m/${INSTAGRAM_HANDLE}?ref=${encodeURIComponent(contact.contact_code)}`;
    res.json({ contact, messages, linkedFromSocial, igRefLink });
  });

  app.post('/api/chat/send', chatLimiter, async (req, res) => {
    let sid = req.cookies?.lm_site_sid;
    if (!sid) {
      sid = crypto.randomBytes(16).toString('hex');
      res.cookie('lm_site_sid', sid, { httpOnly: true, sameSite: 'lax', maxAge: 30 * 24 * 3600_000 });
    }
    const contact = getOrCreateSiteContact(db, sid);
    const body = sanitizeText(req.body?.message, 1500);
    if (!body) return res.status(400).json({ error: 'Mensagem vazia.' });

    const userMsg = appendMessage(db, {
      contactId: contact.id,
      channel: 'site',
      direction: 'in',
      senderName: contact.display_name,
      body
    });

    // Se o bot estiver pausado (atendimento humano assumido), não responde com IA
    if (contact.bot_paused) {
      return res.json({ userMsg, botMsg: null, paused: true, assignedHuman: contact.assigned_human });
    }

    const history = listMessages(db, contact.id, 20);
    let replyText = '';

    if (process.env.N8N_CHAT_WEBHOOK_URL) {
      try {
        const resp = await fetch(process.env.N8N_CHAT_WEBHOOK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-n8n-secret': N8N_WEBHOOK_SECRET },
          body: JSON.stringify({
            channel: 'site',
            contact,
            message: body,
            history: history.map((m) => ({ role: m.direction === 'in' ? 'user' : 'assistant', channel: m.channel, content: m.body }))
          }),
          signal: AbortSignal.timeout(12000)
        });
        if (resp.ok) {
          const data = await resp.json();
          replyText = sanitizeText(data?.reply || data?.text || '', 2000);
        }
      } catch {
        // Fallback local
      }
    }

    if (!replyText) {
      replyText = buildFoodAssistantReply(db, body, contact);
    }

    const botMsg = appendMessage(db, {
      contactId: contact.id,
      channel: 'site',
      direction: 'out',
      senderName: 'Maria (Atendente Virtual)',
      body: replyText
    });

    res.json({ userMsg, botMsg, contact });
  });

  // BOTÃO: "Assumir Atendimento" (Pausa o bot e envia a mensagem de transição exata)
  app.post('/api/admin/conversations/:id/takeover', requireStaff, (req, res) => {
    const id = Number(req.params.id);
    const contact = db.prepare('SELECT * FROM unified_contacts WHERE id = ?').get(id);
    if (!contact) return res.status(404).json({ error: 'Contato não encontrado.' });

    // Mensagem de transição solicitada pelo usuário
    const handoverMessage = 'a partir daqui, um dos nossos colaboradores vai atender voce, foi um praze conversar contigo.';

    db.prepare('UPDATE unified_contacts SET bot_paused = 1, assigned_human = ?, last_seen_at = ? WHERE id = ?')
      .run(req.user.name, Date.now(), id);

    appendMessage(db, {
      contactId: id,
      channel: contact.last_channel || 'site',
      direction: 'out',
      senderName: 'Maria (IA)',
      body: handoverMessage
    });

    const updatedContact = db.prepare('SELECT * FROM unified_contacts WHERE id = ?').get(id);
    const messages = listMessages(db, id, 100);

    res.json({ contact: updatedContact, messages, bot_paused: true });
  });

  // BOTÃO: "Devolver para o Robô / Reativar Bot"
  app.post('/api/admin/conversations/:id/resume-bot', requireStaff, (req, res) => {
    const id = Number(req.params.id);
    const contact = db.prepare('SELECT * FROM unified_contacts WHERE id = ?').get(id);
    if (!contact) return res.status(404).json({ error: 'Contato não encontrado.' });

    db.prepare('UPDATE unified_contacts SET bot_paused = 0, assigned_human = "", last_seen_at = ? WHERE id = ?')
      .run(Date.now(), id);

    appendMessage(db, {
      contactId: id,
      channel: contact.last_channel || 'site',
      direction: 'out',
      senderName: 'Sistema',
      body: 'O atendimento humano foi finalizado. Nossa atendente virtual Maria está de volta para ajudar você!'
    });

    const updatedContact = db.prepare('SELECT * FROM unified_contacts WHERE id = ?').get(id);
    const messages = listMessages(db, id, 100);

    res.json({ contact: updatedContact, messages, bot_paused: false });
  });

  app.get('/api/admin/conversations', requireStaff, (_req, res) => {
    const contacts = db.prepare(`
      SELECT uc.*,
        (SELECT body FROM unified_messages WHERE contact_id = uc.id ORDER BY created_at DESC LIMIT 1) AS last_message
      FROM unified_contacts uc
      ORDER BY uc.last_seen_at DESC
      LIMIT 60
    `).all();
    res.json({ contacts });
  });

  app.get('/api/admin/conversations/:id', requireStaff, (req, res) => {
    const contact = db.prepare('SELECT * FROM unified_contacts WHERE id = ?').get(Number(req.params.id));
    if (!contact) return res.status(404).json({ error: 'Contato não encontrado.' });
    const messages = listMessages(db, contact.id, 100);
    res.json({ contact, messages });
  });

  app.post('/api/admin/conversations/:id/reply', requireStaff, (req, res) => {
    const contact = db.prepare('SELECT * FROM unified_contacts WHERE id = ?').get(Number(req.params.id));
    if (!contact) return res.status(404).json({ error: 'Contato não encontrado.' });
    const body = sanitizeText(req.body?.message, 1500);
    if (!body) return res.status(400).json({ error: 'Mensagem vazia.' });

    const msg = appendMessage(db, {
      contactId: contact.id,
      channel: contact.last_channel || 'site',
      direction: 'out',
      senderName: req.user.name,
      body
    });
    res.json({ message: msg });
  });

  // ===== Socialbot / n8n Cross-channel APIs =====
  app.post('/api/integrations/n8n/social-message', requireN8nSecret, (req, res) => {
    const { channel = 'instagram', externalId, username, displayName, refCode, direction = 'in', body, productSlug } = req.body || {};
    if (!externalId && !refCode) {
      return res.status(400).json({ error: 'externalId ou refCode é obrigatório.' });
    }
    const contact = upsertSocialContact(db, { channel, externalId, username, displayName, refCode });
    let savedMsg = null;
    if (body) {
      savedMsg = appendMessage(db, {
        contactId: contact.id,
        channel,
        direction: direction === 'out' ? 'out' : 'in',
        senderName: direction === 'out' ? 'Maria (IA)' : (displayName || username || 'Cliente'),
        body
      });
    }
    const recentMessages = listMessages(db, contact.id, 20);
    const signedProductLink = productSlug
      ? buildSignedProductLink(contact, productSlug, SITE_URL, LINK_SIGNING_SECRET)
      : null;

    res.json({ contact, savedMsg, recentMessages, signedProductLink });
  });

  // Feed de produtos gastronômicos para Meta Catalog / Instagram Shopping
  app.get('/feed/produtos.json', (_req, res) => {
    const products = db.prepare(`
      SELECT p.id, p.slug, p.sku, p.name, p.brand, p.category_slug, c.name AS category_name,
        p.short_description, p.original_price_cents, p.price_cents, p.stock, p.prep_time_minutes, p.portion_size,
        p.ingredients, p.dietary_tags, p.video_url, p.active, p.updated_at,
        (SELECT url FROM product_images WHERE product_id = p.id ORDER BY sort_order ASC LIMIT 1) AS image_url
      FROM products p
      LEFT JOIN categories c ON c.slug = p.category_slug
      WHERE p.active = 1
      ORDER BY p.id ASC
    `).all();
    res.json({
      store: 'La Bella Tavola Gastronomia',
      demo_mode: true,
      generated_at: new Date().toISOString(),
      total: products.length,
      items: products.map((p) => ({
        ...p,
        price_brl: (p.price_cents / 100).toFixed(2),
        url: `${SITE_URL}/produto/${p.slug}`,
        full_image_url: p.image_url?.startsWith('http') ? p.image_url : `${SITE_URL}${p.image_url || ''}`
      }))
    });
  });

  // ===== Admin Overview & Gastronomy Management =====
  app.get('/api/admin/overview', requireStaff, (_req, res) => {
    const totalProducts = db.prepare('SELECT COUNT(*) AS c FROM products WHERE active = 1').get().c;
    const totalOrders = db.prepare('SELECT COUNT(*) AS c FROM orders').get().c;
    const totalContacts = db.prepare('SELECT COUNT(*) AS c FROM unified_contacts').get().c;
    const linkedContacts = db.prepare("SELECT COUNT(*) AS c FROM unified_contacts WHERE (ig_user_id != '' OR fb_user_id != '') AND site_session_id != ''").get().c;
    const simulatedRevenueCents = db.prepare('SELECT COALESCE(SUM(total_cents), 0) AS s FROM orders').get().s;

    const orders = db.prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT 60').all();
    const getOrderItems = db.prepare('SELECT * FROM order_items WHERE order_id = ?');
    for (const o of orders) {
      o.items = getOrderItems.all(o.id);
    }

    const products = db.prepare(`
      SELECT p.*, (SELECT url FROM product_images WHERE product_id = p.id ORDER BY sort_order ASC LIMIT 1) AS image_url
      FROM products p ORDER BY p.id DESC
    `).all();

    const categories = db.prepare('SELECT * FROM categories ORDER BY sort_order ASC, name ASC').all();
    const coupons = db.prepare('SELECT * FROM coupons ORDER BY id DESC').all();
    const banners = db.prepare('SELECT * FROM banners ORDER BY slot ASC, sort_order ASC').all();

    const settingsRows = db.prepare('SELECT key, value FROM store_settings').all();
    const settings = Object.fromEntries(settingsRows.map((r) => [r.key, r.value]));

    const users = db.prepare('SELECT id, name, email, phone, role, active, created_at FROM users ORDER BY id ASC').all();
    for (const u of users) {
      const h = ROLE_HIERARCHY[u.role] || { level: 10, label: u.role };
      u.role_label = h.label;
      u.role_level = h.level;
    }

    res.json({
      metrics: { totalProducts, totalOrders, totalContacts, linkedContacts, simulatedRevenueCents },
      orders,
      products,
      categories,
      coupons,
      banners,
      settings,
      users,
      hierarchyRoles: ROLE_HIERARCHY
    });
  });

  // Cadastro de Pratos com Informações do Nicho Gastronômico
  app.post('/api/admin/products', requireManagerOrAdmin, (req, res) => {
    const name = sanitizeText(req.body?.name, 180);
    if (!name) return res.status(400).json({ error: 'Nome do prato é obrigatório.' });

    const baseSlug = name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || `item-${Date.now()}`;
    const existingSlug = db.prepare('SELECT id FROM products WHERE slug = ?').get(baseSlug);
    const slug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const sku = sanitizeText(req.body?.sku || `SKU-${Date.now().toString().slice(-5)}`, 60);
    const brand = sanitizeText(req.body?.brand || 'Cozinha Artesanal', 80);
    const categorySlug = sanitizeText(req.body?.category_slug || 'burgers', 80);
    const shortDesc = sanitizeText(req.body?.short_description || name, 400);
    const descHtml = String(req.body?.description_html || `<p>${shortDesc}</p>`).slice(0, 20000);
    const priceCents = Math.max(0, Number.parseInt(req.body?.price_cents, 10) || 0);
    const origCents = Math.max(0, Number.parseInt(req.body?.original_price_cents, 10) || 0);
    const costCents = Math.max(0, Number.parseInt(req.body?.cost_cents, 10) || 0);
    const stock = Math.max(0, Number.parseInt(req.body?.stock, 10) || 30);
    const prepTimeMinutes = Math.max(1, Number.parseInt(req.body?.prep_time_minutes, 10) || 20);
    const portionSize = sanitizeText(req.body?.portion_size || 'Individual', 100);
    const ingredients = sanitizeText(req.body?.ingredients || '', 1000);
    const dietaryTags = typeof req.body?.dietary_tags === 'string'
      ? req.body.dietary_tags
      : JSON.stringify(Array.isArray(req.body?.dietary_tags) ? req.body.dietary_tags : []);
    const customizationOptions = typeof req.body?.customization_options === 'string'
      ? req.body.customization_options
      : JSON.stringify(Array.isArray(req.body?.customization_options) ? req.body.customization_options : []);
    const videoUrl = sanitizeText(req.body?.video_url || '', 600);
    const mealPeriod = ['almoco', 'jantar', 'ambos'].includes(req.body?.meal_period) ? req.body.meal_period : 'ambos';

    const featured = req.body?.featured ? 1 : 0;
    const now = Date.now();

    db.prepare(`INSERT OR IGNORE INTO categories (slug, name, description, sort_order) VALUES (?, ?, '', 5)`)
      .run(categorySlug, categorySlug.charAt(0).toUpperCase() + categorySlug.slice(1));

    const info = db.prepare(`
      INSERT INTO products (
        slug, sku, name, brand, category_slug, short_description, description_html,
        original_price_cents, price_cents, cost_cents, stock,
        prep_time_minutes, portion_size, ingredients, dietary_tags, customization_options, video_url, meal_period,
        active, featured, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
    `).run(
      slug, sku, name, brand, categorySlug, shortDesc, descHtml,
      origCents, priceCents, costCents, stock,
      prepTimeMinutes, portionSize, ingredients, dietaryTags, customizationOptions, videoUrl, mealPeriod,
      featured, now, now
    );

    const pid = Number(info.lastInsertRowid);
    const imageUrls = Array.isArray(req.body?.images)
      ? req.body.images.map((u) => sanitizeText(u, 600)).filter(Boolean)
      : (req.body?.image_url ? [sanitizeText(req.body.image_url, 600)] : ['https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80']);

    const insImg = db.prepare('INSERT INTO product_images (product_id, url, sort_order) VALUES (?, ?, ?)');
    imageUrls.forEach((url, idx) => insImg.run(pid, url, idx));

    res.status(201).json({ product: db.prepare('SELECT * FROM products WHERE id = ?').get(pid) });
  });

  app.patch('/api/admin/products/:id', requireManagerOrAdmin, (req, res) => {
    const id = Number(req.params.id);
    const prod = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
    if (!prod) return res.status(404).json({ error: 'Item não encontrado no cardápio.' });

    const name = sanitizeText(req.body?.name ?? prod.name, 180);
    const sku = sanitizeText(req.body?.sku ?? prod.sku, 60);
    const brand = sanitizeText(req.body?.brand ?? prod.brand, 80);
    const categorySlug = sanitizeText(req.body?.category_slug ?? prod.category_slug, 80);
    const shortDesc = sanitizeText(req.body?.short_description ?? prod.short_description, 400);
    const priceCents = Number.isFinite(Number(req.body?.price_cents)) ? Number(req.body.price_cents) : prod.price_cents;
    const origCents = Number.isFinite(Number(req.body?.original_price_cents)) ? Number(req.body.original_price_cents) : prod.original_price_cents;
    const costCents = Number.isFinite(Number(req.body?.cost_cents)) ? Number(req.body.cost_cents) : prod.cost_cents;
    const stock = Number.isFinite(Number(req.body?.stock)) ? Number(req.body.stock) : prod.stock;
    const prepTimeMinutes = req.body?.prep_time_minutes ? Number(req.body.prep_time_minutes) : prod.prep_time_minutes;
    const portionSize = sanitizeText(req.body?.portion_size ?? prod.portion_size, 100);
    const ingredients = sanitizeText(req.body?.ingredients ?? prod.ingredients, 1000);
    const dietaryTags = req.body?.dietary_tags ? (typeof req.body.dietary_tags === 'string' ? req.body.dietary_tags : JSON.stringify(req.body.dietary_tags)) : prod.dietary_tags;
    const videoUrl = req.body?.video_url !== undefined ? sanitizeText(req.body.video_url, 600) : (prod.video_url || '');
    const mealPeriod = ['almoco', 'jantar', 'ambos'].includes(req.body?.meal_period) ? req.body.meal_period : (prod.meal_period || 'ambos');
    const active = req.body?.active !== undefined ? (req.body.active ? 1 : 0) : prod.active;
    const featured = req.body?.featured !== undefined ? (req.body.featured ? 1 : 0) : prod.featured;

    db.prepare(`
      UPDATE products
      SET name = ?, sku = ?, brand = ?, category_slug = ?, short_description = ?,
          original_price_cents = ?, price_cents = ?, cost_cents = ?, stock = ?,
          prep_time_minutes = ?, portion_size = ?, ingredients = ?, dietary_tags = ?, video_url = ?, meal_period = ?,
          active = ?, featured = ?, updated_at = ?
      WHERE id = ?
    `).run(
      name, sku, brand, categorySlug, shortDesc,
      origCents, priceCents, costCents, stock,
      prepTimeMinutes, portionSize, ingredients, dietaryTags, videoUrl, mealPeriod,
      active, featured, Date.now(), id
    );

    if (req.body?.image_url) {
      const imgUrl = sanitizeText(req.body.image_url, 600);
      const firstImg = db.prepare('SELECT id FROM product_images WHERE product_id = ? ORDER BY sort_order ASC LIMIT 1').get(id);
      if (firstImg) {
        db.prepare('UPDATE product_images SET url = ? WHERE id = ?').run(imgUrl, firstImg.id);
      } else {
        db.prepare('INSERT INTO product_images (product_id, url, sort_order) VALUES (?, ?, 0)').run(id, imgUrl);
      }
    }

    res.json({ product: db.prepare('SELECT * FROM products WHERE id = ?').get(id) });
  });

  app.delete('/api/admin/products/:id', requireManagerOrAdmin, (req, res) => {
    const id = Number(req.params.id);
    db.prepare('DELETE FROM products WHERE id = ?').run(id);
    res.json({ ok: true });
  });

  // Categorias do Cardápio
  app.post('/api/admin/categories', requireManagerOrAdmin, (req, res) => {
    const name = sanitizeText(req.body?.name, 80);
    if (!name) return res.status(400).json({ error: 'Nome da categoria é obrigatório.' });
    const slug = name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    db.prepare(`
      INSERT INTO categories (slug, name, description, sort_order)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(slug) DO UPDATE SET name = excluded.name, description = excluded.description
    `).run(slug, name, sanitizeText(req.body?.description || '', 200), Number(req.body?.sort_order || 5));
    res.status(201).json({ categories: db.prepare('SELECT * FROM categories ORDER BY sort_order ASC, name ASC').all() });
  });

  // Gestão de Configurações da Loja (inclui horários e roupagem Almoço / Jantar)
  app.patch('/api/admin/settings', requireAdmin, (req, res) => {
    const allowed = [
      'store_name', 'store_tagline', 'whatsapp_number', 'instagram_handle',
      'free_shipping_min_cents', 'prep_time_avg', 'delivery_fee_cents',
      'opening_hours', 'store_address', 'demo_banner_text',
      'lunch_start_hour', 'lunch_end_hour', 'dinner_start_hour', 'dinner_end_hour', 'active_mode_override'
    ];
    const upsert = db.prepare(`
      INSERT INTO store_settings (key, value) VALUES (?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value
    `);
    for (const k of allowed) {
      if (req.body?.[k] !== undefined) {
        upsert.run(k, sanitizeText(String(req.body[k]), 400));
      }
    }
    const settingsRows = db.prepare('SELECT key, value FROM store_settings').all();
    res.json({ settings: Object.fromEntries(settingsRows.map((r) => [r.key, r.value])) });
  });

  // Gestão de Hierarquia de Usuários (Admin > Gerência 1-4 > Funcionário > Cliente)
  app.post('/api/admin/users', requireAdmin, (req, res) => {
    const name = sanitizeText(req.body?.name, 100);
    const email = sanitizeText(req.body?.email, 120).toLowerCase();
    const phone = sanitizeText(req.body?.phone || '', 40);
    const role = Object.keys(ROLE_HIERARCHY).includes(req.body?.role) ? req.body.role : 'funcionario';
    const password = String(req.body?.password || '');

    if (!name || !email) return res.status(400).json({ error: 'Nome e e-mail são obrigatórios.' });
    const pwdCheck = validateStrongPassword(password, email);
    if (!pwdCheck.valid) return res.status(400).json({ error: pwdCheck.issues.join(', ') });

    const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (exists) return res.status(409).json({ error: 'Já existe uma conta com este e-mail.' });

    const { hash, salt } = hashPassword(password);
    const info = db.prepare(`
      INSERT INTO users (name, email, phone, role, password_hash, password_salt, active, created_at)
      VALUES (?, ?, ?, ?, ?, ?, 1, ?)
    `).run(name, email, phone, role, hash, salt, Date.now());

    const created = db.prepare('SELECT id, name, email, phone, role, active, created_at FROM users WHERE id = ?').get(info.lastInsertRowid);
    created.role_label = ROLE_HIERARCHY[created.role]?.label;
    res.status(201).json({ user: created });
  });

  app.patch('/api/admin/users/:id/role', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const role = Object.keys(ROLE_HIERARCHY).includes(req.body?.role) ? req.body.role : null;
    if (!role) return res.status(400).json({ error: 'Perfil de hierarquia inválido.' });
    if (id === req.user.id && role !== 'admin') {
      return res.status(400).json({ error: 'Você não pode rebaixar seu próprio perfil de Administrador Geral.' });
    }
    db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, id);
    const user = db.prepare('SELECT id, name, email, phone, role, active, created_at FROM users WHERE id = ?').get(id);
    user.role_label = ROLE_HIERARCHY[user.role]?.label;
    res.json({ user });
  });

  app.patch('/api/admin/users/:id/active', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (id === req.user.id) {
      return res.status(400).json({ error: 'Você não pode desativar seu próprio acesso.' });
    }
    const target = db.prepare('SELECT active FROM users WHERE id = ?').get(id);
    if (!target) return res.status(404).json({ error: 'Conta não encontrada.' });
    const nextActive = target.active ? 0 : 1;
    db.prepare('UPDATE users SET active = ? WHERE id = ?').run(nextActive, id);
    res.json({ active: Boolean(nextActive) });
  });

  // Cupons
  app.post('/api/admin/coupons', requireManagerOrAdmin, (req, res) => {
    const code = sanitizeText(req.body?.code, 40).toUpperCase();
    if (!code) return res.status(400).json({ error: 'Código do cupom obrigatório.' });
    const discountType = req.body?.discount_type === 'fixed' ? 'fixed' : 'percent';
    const discountValue = Math.max(1, Number.parseInt(req.body?.discount_value, 10) || 10);
    const minOrderCents = Math.max(0, Number.parseInt(req.body?.min_order_cents, 10) || 0);
    db.prepare(`
      INSERT INTO coupons (code, discount_type, discount_value, min_order_cents, active, created_at)
      VALUES (?, ?, ?, ?, 1, ?)
      ON CONFLICT(code) DO UPDATE SET discount_type = excluded.discount_type, discount_value = excluded.discount_value, min_order_cents = excluded.min_order_cents, active = 1
    `).run(code, discountType, discountValue, minOrderCents, Date.now());
    res.status(201).json({ coupons: db.prepare('SELECT * FROM coupons ORDER BY id DESC').all() });
  });

  app.delete('/api/admin/coupons/:id', requireManagerOrAdmin, (req, res) => {
    const id = Number(req.params.id);
    db.prepare('DELETE FROM coupons WHERE id = ?').run(id);
    res.json({ ok: true });
  });

  // Finanças & Estoque
  app.get('/api/admin/finance/dashboard', requireManagerOrAdmin, (_req, res) => {
    res.json(getFinanceDashboard(db));
  });

  app.get('/api/admin/finance/export.csv', requireManagerOrAdmin, (_req, res) => {
    const csv = buildFinanceCsv(db);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="financeiro-gastronomia.csv"');
    res.send(csv);
  });

  app.post('/api/admin/finance/inventory-move', requireStaff, (req, res) => {
    try {
      const result = registerInventoryMovement(db, {
        productId: req.body?.productId,
        type: req.body?.type,
        quantity: req.body?.quantity,
        unitCostCents: req.body?.unitCostCents || 0,
        reason: req.body?.reason || '',
        userName: req.user.name
      });
      res.status(201).json(result);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  app.post('/api/admin/finance/transactions', requireManagerOrAdmin, (req, res) => {
    const type = req.body?.type === 'receita' ? 'receita' : 'despesa';
    const category = sanitizeText(req.body?.category || 'Geral', 60);
    const description = sanitizeText(req.body?.description, 200);
    const amountCents = Math.max(1, Number.parseInt(req.body?.amount_cents, 10) || 0);
    const paymentMethod = sanitizeText(req.body?.payment_method || 'pix', 40);
    if (!description) return res.status(400).json({ error: 'Descrição obrigatória.' });
    const now = Date.now();
    const info = db.prepare(`
      INSERT INTO financial_transactions (type, category, description, amount_cents, payment_method, is_demo, occurred_at, created_at)
      VALUES (?, ?, ?, ?, ?, 0, ?, ?)
    `).run(type, category, description, amountCents, paymentMethod, now, now);
    res.status(201).json({ transaction: db.prepare('SELECT * FROM financial_transactions WHERE id = ?').get(info.lastInsertRowid) });
  });

  app.delete('/api/admin/finance/transactions/:id', requireManagerOrAdmin, (req, res) => {
    db.prepare('DELETE FROM financial_transactions WHERE id = ?').run(Number(req.params.id));
    res.json({ ok: true });
  });

  // ===== SPA Route Serving =====
  if (fs.existsSync(DIST_DIR)) {
    app.use(express.static(DIST_DIR, { index: false }));
  }

  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/') || req.path.startsWith('/media/') || req.path.startsWith('/feed/')) {
      return next();
    }
    const indexPath = fs.existsSync(path.join(DIST_DIR, 'index.html'))
      ? path.join(DIST_DIR, 'index.html')
      : path.join(ROOT_DIR, 'index.html');

    if (!fs.existsSync(indexPath)) {
      return res.status(404).send('Build do frontend não encontrado. Execute npm run build.');
    }

    let html = fs.readFileSync(indexPath, 'utf8');
    const prodMatch = req.path.match(/^\/produto\/([^/]+)/);
    if (prodMatch) {
      const slug = sanitizeText(prodMatch[1], 180);
      const prod = db.prepare(`
        SELECT p.*, (SELECT url FROM product_images WHERE product_id = p.id ORDER BY sort_order ASC LIMIT 1) AS image_url
        FROM products p WHERE p.slug = ? AND p.active = 1
      `).get(slug);
      if (prod) {
        const fullImg = prod.image_url?.startsWith('http') ? prod.image_url : `${SITE_URL}${prod.image_url || ''}`;
        const priceStr = (prod.price_cents / 100).toFixed(2);
        const ldJson = JSON.stringify({
          '@context': 'https://schema.org/',
          '@type': 'MenuItem',
          name: prod.name,
          image: [fullImg],
          description: prod.short_description,
          offers: {
            '@type': 'Offer',
            priceCurrency: 'BRL',
            price: priceStr
          }
        });
        const headInject = `
          <title>${escapeHtml(prod.name)} — La Bella Tavola</title>
          <meta property="og:title" content="${escapeHtml(prod.name)}" />
          <meta property="og:description" content="${escapeHtml(prod.short_description || prod.name)}" />
          <meta property="og:image" content="${escapeHtml(fullImg)}" />
          <meta itemprop="price" content="${priceStr}" />
          <script type="application/ld+json">${ldJson}</script>
        `;
        html = html.replace(/<title>[\s\S]*?<\/title>/i, headInject);
      }
    }
    res.send(html);
  });

  return app;
}

function escapeHtml(s = '') {
  return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function buildFoodAssistantReply(db, userText, contact) {
  const q = userText.toLowerCase();

  // Dúvidas de pratos, burgers, pizzas, ingredientes
  if (/card[aá]pio|burger|hamb[uú]rguer|pizza|massa|fettuccine|risoto|sobremesa|doce|bebida|suco|cerveja/i.test(q)) {
    const terms = q.replace(/[^\w\sáéíóúâêôãõç]/gi, ' ').split(/\s+/).filter((w) => w.length >= 3);
    let matches = [];
    for (const t of terms) {
      matches = db.prepare(`
        SELECT slug, name, price_cents, prep_time_minutes, portion_size FROM products
        WHERE active = 1 AND (LOWER(name) LIKE ? OR LOWER(category_slug) LIKE ?)
        LIMIT 3
      `).all(`%${t}%`, `%${t}%`);
      if (matches.length > 0) break;
    }
    if (matches.length > 0) {
      const list = matches
        .map((m) => `• ${m.name} — R$ ${(m.price_cents / 100).toFixed(2).replace('.', ',')} (${m.prep_time_minutes} min de preparo)`)
        .join('\n');
      return `Aqui estão algumas delícias do nosso cardápio que combinam com o que você procura:\n${list}\n\nVocê pode clicar no prato para ver ingredientes e pedir agora mesmo! Quer que eu te indique um combo promocional?`;
    }
  }

  // Dúvidas sobre tempo de preparo ou entrega
  if (/tempo|demora|quanto tempo|preparo|entrega|frete/i.test(q)) {
    return `Nosso tempo médio de preparo artesanal é de 20 a 30 minutos! Assim que você finaliza o pedido, pode acompanhar cada etapa ao vivo na nossa tela de rastreamento do pedido. Entregamos quentinho na sua porta ou você pode retirar no balcão.`;
  }

  // Acompanhamento / Rastreio
  if (/rastre|onde est[aá]|status|meu pedido/i.test(q)) {
    return `Você pode acompanhar seu pedido em tempo real digitando o código do pedido (ex: LMG-123456) ou clicando em "Acompanhar Pedido" logo após finalizar sua sacola!`;
  }

  // Cupom e pagamento
  if (/cupom|desconto|pagamento|pix|cart[aã]o/i.test(q)) {
    return `Aceitamos Pix, Cartão de Crédito e Débito! Temos o cupom MODELO10 que dá 10% de desconto em pedidos acima de R$ 40. Pode testar no carrinho!`;
  }

  return `Perfeito! Estou à disposição para tirar qualquer dúvida sobre nossos pratos artesanais, ingredientes, tempo de produção ou acompanhar seu pedido. Se precisar de ajuda especial, um dos nossos atendentes pode assumir a qualquer instante!`;
}

// Inicia servidor se executado diretamente
const isDirect = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirect) {
  const app = createApp();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Loja Modelo Gastronomia rodando em http://0.0.0.0:${PORT}`);
  });
}
