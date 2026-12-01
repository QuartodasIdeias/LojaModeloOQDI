import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashPassword } from './security.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
let dbInstance = null;

export function getDb(customPath) {
  if (dbInstance && !customPath) return dbInstance;
  const dbPath = customPath || process.env.DB_PATH || path.join(__dirname, '..', 'data', 'lojamodelo.sqlite');
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA busy_timeout = 5000;');
  initSchema(db);
  seedDefaults(db);
  if (!customPath) dbInstance = db;
  return db;
}

function initSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT DEFAULT '',
      role TEXT NOT NULL DEFAULT 'cliente' CHECK (role IN ('admin','gerencia_1','gerencia_2','gerencia_3','gerencia_4','funcionario','cliente')),
      password_hash TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at INTEGER NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      description TEXT DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      sku TEXT NOT NULL DEFAULT '',
      name TEXT NOT NULL,
      brand TEXT NOT NULL DEFAULT '',
      category_slug TEXT NOT NULL DEFAULT 'geral',
      short_description TEXT DEFAULT '',
      description_html TEXT DEFAULT '',
      original_price_cents INTEGER NOT NULL DEFAULT 0,
      price_cents INTEGER NOT NULL DEFAULT 0,
      cost_cents INTEGER NOT NULL DEFAULT 0,
      stock INTEGER NOT NULL DEFAULT 10,
      prep_time_minutes INTEGER NOT NULL DEFAULT 25,
      portion_size TEXT NOT NULL DEFAULT '1 a 2 pessoas',
      ingredients TEXT DEFAULT '',
      dietary_tags TEXT DEFAULT '[]',
      customization_options TEXT DEFAULT '[]',
      video_url TEXT DEFAULT '',
      meal_period TEXT NOT NULL DEFAULT 'ambos',
      weight_grams INTEGER NOT NULL DEFAULT 500,
      height_cm INTEGER NOT NULL DEFAULT 12,
      width_cm INTEGER NOT NULL DEFAULT 18,
      length_cm INTEGER NOT NULL DEFAULT 24,
      active INTEGER NOT NULL DEFAULT 1,
      featured INTEGER NOT NULL DEFAULT 0,
      source_url TEXT DEFAULT '',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS product_images (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      url TEXT NOT NULL,
      local_path TEXT DEFAULT '',
      source_url TEXT DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS coupons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      discount_type TEXT NOT NULL DEFAULT 'percent' CHECK (discount_type IN ('percent','fixed')),
      discount_value INTEGER NOT NULL DEFAULT 10,
      min_order_cents INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_code TEXT NOT NULL UNIQUE,
      is_demo INTEGER NOT NULL DEFAULT 1,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      customer_phone TEXT DEFAULT '',
      customer_cpf TEXT DEFAULT '',
      shipping_cep TEXT DEFAULT '',
      shipping_address TEXT DEFAULT '',
      shipping_method TEXT NOT NULL DEFAULT 'Delivery Rápido',
      shipping_cents INTEGER NOT NULL DEFAULT 0,
      delivery_type TEXT NOT NULL DEFAULT 'delivery',
      estimated_prep_minutes INTEGER NOT NULL DEFAULT 25,
      notes TEXT DEFAULT '',
      coupon_code TEXT DEFAULT '',
      discount_cents INTEGER NOT NULL DEFAULT 0,
      subtotal_cents INTEGER NOT NULL DEFAULT 0,
      total_cents INTEGER NOT NULL DEFAULT 0,
      payment_method TEXT NOT NULL DEFAULT 'pix_demo',
      payment_status TEXT NOT NULL DEFAULT 'demo_aguardando',
      order_status TEXT NOT NULL DEFAULT 'recebido',
      demo_qr_url TEXT DEFAULT '',
      tracking_code TEXT DEFAULT '',
      unified_contact_id INTEGER DEFAULT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL,
      sku TEXT DEFAULT '',
      name TEXT NOT NULL,
      unit_price_cents INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      selected_options TEXT DEFAULT '',
      image_url TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS order_status_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      status TEXT NOT NULL,
      notes TEXT DEFAULT '',
      updated_by TEXT DEFAULT 'Sistema',
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS banners (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slot TEXT NOT NULL CHECK (slot IN ('hero_top','promo_strip','video_showcase','footer_callout')),
      title TEXT NOT NULL,
      subtitle TEXT DEFAULT '',
      media_type TEXT NOT NULL DEFAULT 'image' CHECK (media_type IN ('image','video')),
      media_url TEXT NOT NULL,
      link_url TEXT DEFAULT '',
      button_text TEXT DEFAULT '',
      badge_text TEXT DEFAULT '',
      active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS social_posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      platforms TEXT NOT NULL DEFAULT '["instagram","facebook"]',
      format TEXT NOT NULL DEFAULT 'feed_post',
      post_type TEXT NOT NULL DEFAULT 'destaque_chef',
      product_id INTEGER DEFAULT NULL,
      media_type TEXT NOT NULL DEFAULT 'image',
      caption TEXT NOT NULL,
      media_url TEXT NOT NULL,
      scheduled_for TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'published',
      external_post_ids TEXT DEFAULT '{}',
      error_message TEXT DEFAULT '',
      created_by TEXT DEFAULT 'Admin',
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS unified_contacts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      contact_code TEXT NOT NULL UNIQUE,
      display_name TEXT NOT NULL DEFAULT 'Cliente Visitante',
      email TEXT DEFAULT '',
      phone TEXT DEFAULT '',
      ig_user_id TEXT DEFAULT '',
      ig_username TEXT DEFAULT '',
      fb_user_id TEXT DEFAULT '',
      site_session_id TEXT DEFAULT '',
      bot_paused INTEGER NOT NULL DEFAULT 0,
      assigned_human TEXT DEFAULT '',
      last_channel TEXT NOT NULL DEFAULT 'site',
      last_seen_at INTEGER NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS unified_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      contact_id INTEGER NOT NULL REFERENCES unified_contacts(id) ON DELETE CASCADE,
      channel TEXT NOT NULL DEFAULT 'site' CHECK (channel IN ('site','instagram','facebook','whatsapp')),
      direction TEXT NOT NULL DEFAULT 'in' CHECK (direction IN ('in','out','system')),
      sender_name TEXT DEFAULT '',
      body TEXT NOT NULL,
      metadata_json TEXT DEFAULT '{}',
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS store_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS inventory_movements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      type TEXT NOT NULL CHECK (type IN ('entrada','saida','ajuste')),
      quantity INTEGER NOT NULL,
      unit_cost_cents INTEGER NOT NULL DEFAULT 0,
      reason TEXT DEFAULT '',
      user_name TEXT DEFAULT '',
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS financial_transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL CHECK (type IN ('receita','despesa')),
      category TEXT NOT NULL DEFAULT 'Geral',
      description TEXT NOT NULL,
      amount_cents INTEGER NOT NULL,
      payment_method TEXT DEFAULT 'pix',
      order_id INTEGER DEFAULT NULL,
      is_demo INTEGER NOT NULL DEFAULT 0,
      occurred_at INTEGER NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_products_cat ON products(category_slug, active);
    CREATE INDEX IF NOT EXISTS idx_product_images_pid ON product_images(product_id, sort_order);
    CREATE INDEX IF NOT EXISTS idx_banners_slot ON banners(slot, active, sort_order);
    CREATE INDEX IF NOT EXISTS idx_order_hist_oid ON order_status_history(order_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_unified_contacts_ig ON unified_contacts(ig_user_id);
    CREATE INDEX IF NOT EXISTS idx_unified_contacts_site ON unified_contacts(site_session_id);
    CREATE INDEX IF NOT EXISTS idx_unified_messages_cid ON unified_messages(contact_id, created_at);
  `);

  // Migrações seguras de colunas em bancos existentes
  const prodCols = db.prepare("PRAGMA table_info(products)").all().map((c) => c.name);
  if (!prodCols.includes('cost_cents')) {
    db.exec('ALTER TABLE products ADD COLUMN cost_cents INTEGER NOT NULL DEFAULT 0;');
  }
  if (!prodCols.includes('prep_time_minutes')) {
    db.exec('ALTER TABLE products ADD COLUMN prep_time_minutes INTEGER NOT NULL DEFAULT 25;');
  }
  if (!prodCols.includes('portion_size')) {
    db.exec("ALTER TABLE products ADD COLUMN portion_size TEXT NOT NULL DEFAULT '1 a 2 pessoas';");
  }
  if (!prodCols.includes('ingredients')) {
    db.exec("ALTER TABLE products ADD COLUMN ingredients TEXT DEFAULT '';");
  }
  if (!prodCols.includes('dietary_tags')) {
    db.exec("ALTER TABLE products ADD COLUMN dietary_tags TEXT DEFAULT '[]';");
  }
  if (!prodCols.includes('customization_options')) {
    db.exec("ALTER TABLE products ADD COLUMN customization_options TEXT DEFAULT '[]';");
  }
  if (!prodCols.includes('video_url')) {
    db.exec("ALTER TABLE products ADD COLUMN video_url TEXT DEFAULT '';");
  }
  if (!prodCols.includes('meal_period')) {
    db.exec("ALTER TABLE products ADD COLUMN meal_period TEXT NOT NULL DEFAULT 'ambos';");
  }

  const spCols = db.prepare("PRAGMA table_info(social_posts)").all().map((c) => c.name);
  if (!spCols.includes('format')) {
    db.exec("ALTER TABLE social_posts ADD COLUMN format TEXT NOT NULL DEFAULT 'feed_post';");
  }
  if (!spCols.includes('post_type')) {
    db.exec("ALTER TABLE social_posts ADD COLUMN post_type TEXT NOT NULL DEFAULT 'destaque_chef';");
  }
  if (!spCols.includes('product_id')) {
    db.exec('ALTER TABLE social_posts ADD COLUMN product_id INTEGER DEFAULT NULL;');
  }
  if (!spCols.includes('media_type')) {
    db.exec("ALTER TABLE social_posts ADD COLUMN media_type TEXT NOT NULL DEFAULT 'image';");
  }
  if (!spCols.includes('scheduled_for')) {
    db.exec("ALTER TABLE social_posts ADD COLUMN scheduled_for TEXT DEFAULT '';");
  }

  const orderCols = db.prepare("PRAGMA table_info(orders)").all().map((c) => c.name);
  if (!orderCols.includes('delivery_type')) {
    db.exec("ALTER TABLE orders ADD COLUMN delivery_type TEXT NOT NULL DEFAULT 'delivery';");
  }
  if (!orderCols.includes('estimated_prep_minutes')) {
    db.exec('ALTER TABLE orders ADD COLUMN estimated_prep_minutes INTEGER NOT NULL DEFAULT 25;');
  }
  if (!orderCols.includes('notes')) {
    db.exec("ALTER TABLE orders ADD COLUMN notes TEXT DEFAULT '';");
  }

  const userCols = db.prepare("PRAGMA table_info(users)").all().map((c) => c.name);
  if (!userCols.includes('google_sub')) {
    db.exec("ALTER TABLE users ADD COLUMN google_sub TEXT DEFAULT '';");
  }
  if (!userCols.includes('avatar_url')) {
    db.exec("ALTER TABLE users ADD COLUMN avatar_url TEXT DEFAULT '';");
  }
  if (!userCols.includes('auth_provider')) {
    db.exec("ALTER TABLE users ADD COLUMN auth_provider TEXT NOT NULL DEFAULT 'local';");
  }
}

function seedDefaults(db) {
  const now = Date.now();
  const settings = {
    store_name: 'La Bella Tavola · Gastronomia & Delivery',
    store_tagline: 'Comida artesanal, feita na hora com ingredientes frescos e amor',
    demo_mode: 'true',
    demo_banner_text: 'CARDÁPIO DEMONSTRATIVO — Nenhuma cobrança real é realizada. Acompanhe o pedido e teste em tempo real!',
    whatsapp_number: process.env.WHATSAPP_QUARTODASIDEIAS || '5581979050217',
    instagram_handle: process.env.INSTAGRAM_HANDLE || 'labellatavolamodelo',
    free_shipping_min_cents: '8000',
    prep_time_avg: '20-30 min',
    delivery_fee_cents: '790',
    opening_hours: 'Seg a Dom: 11h30 às 23h30',
    store_address: 'Av. das Delícias, 1500 — Polo Gastronômico',
    lunch_start_hour: '06:00',
    lunch_end_hour: '16:59',
    dinner_start_hour: '17:00',
    dinner_end_hour: '05:59',
    active_mode_override: 'auto',
    google_client_id: process.env.GOOGLE_CLIENT_ID || '',
    ai_worker_enabled: 'true',
    ai_worker_provider: 'auto',
    ai_worker_model: 'openai-fast',
    ai_worker_base_url: process.env.AI_WORKER_BASE_URL || '',
    ai_worker_api_key: process.env.AI_WORKER_API_KEY || '',
    ai_worker_persona: 'Maria, atendente virtual simpática, ágil e especialista no cardápio artesanal da casa',
    meta_app_id: '',
    meta_app_secret: '',
    meta_access_token: '',
    meta_ig_account_id: '',
    meta_fb_page_id: '',
    meta_connected: 'false'
  };

  const upsertSetting = db.prepare(`INSERT OR IGNORE INTO store_settings (key, value) VALUES (?, ?)`);
  for (const [k, v] of Object.entries(settings)) {
    upsertSetting.run(k, v);
  }

  // Usuários padrão da hierarquia (Admin > Gerência 1 a 4 > Funcionário > Cliente)
  const defaultUsers = [
    {
      name: 'Administrador Teste (Acesso Total)',
      email: (process.env.ADMIN_EMAIL || 'contateste@gmail.com').toLowerCase(),
      phone: '558179050217',
      role: 'admin',
      pass: process.env.ADMIN_INITIAL_PASSWORD || 'oquartodasideias'
    },
    {
      name: 'Conta Teste Admin',
      email: 'contateste@gmail.com',
      phone: '558179050217',
      role: 'admin',
      pass: 'oquartodasideias'
    },
    {
      name: 'Juliana Costa (Gerente Geral)',
      email: 'gerente1@lojamodelo.com.br',
      phone: '5581990001111',
      role: 'gerencia_1',
      pass: 'Gerente@2026!'
    },
    {
      name: 'Chef Carmelo (Gerente de Cozinha / KDS)',
      email: 'chefcarmelo@lojamodelo.com.br',
      phone: '5581990002222',
      role: 'gerencia_2',
      pass: 'Cozinha@2026!'
    },
    {
      name: 'Beatriz Lima (Gerente Atendimento & Mkt)',
      email: 'gerente3@lojamodelo.com.br',
      phone: '5581990003333',
      role: 'gerencia_3',
      pass: 'Atendimento@2026!'
    },
    {
      name: 'Rodrigo Santos (Gerente de Salão & Turno)',
      email: 'gerente4@lojamodelo.com.br',
      phone: '5581990004444',
      role: 'gerencia_4',
      pass: 'Turno@2026!'
    },
    {
      name: 'Lucas Silva (Funcionário Cozinha / Balcão)',
      email: 'funcionario1@lojamodelo.com.br',
      phone: '5581990005555',
      role: 'funcionario',
      pass: 'Equipe@2026!'
    },
    {
      name: 'Cliente Modelo (Visitante)',
      email: 'cliente@lojamodelo.com.br',
      phone: '5581990006666',
      role: 'cliente',
      pass: 'Cliente@2026!'
    }
  ];

  const checkUser = db.prepare('SELECT id FROM users WHERE email = ?');
  const insUser = db.prepare(`
    INSERT INTO users (name, email, phone, role, password_hash, password_salt, active, created_at)
    VALUES (?, ?, ?, ?, ?, ?, 1, ?)
  `);

  for (const u of defaultUsers) {
    if (!checkUser.get(u.email)) {
      const { hash, salt } = hashPassword(u.pass);
      insUser.run(u.name, u.email, u.phone, u.role, hash, salt, now);
    }
  }

  // Cupom padrão de 10%
  const existingCoupon = db.prepare('SELECT id FROM coupons WHERE code = ?').get('MODELO10');
  if (!existingCoupon) {
    db.prepare(`
      INSERT INTO coupons (code, discount_type, discount_value, min_order_cents, active, created_at)
      VALUES ('MODELO10', 'percent', 10, 4000, 1, ?)
    `).run(now);
  }

  // Auto-seed do catálogo gastronômico e banners se banco estiver vazio ou sem produtos de comida
  const productCount = db.prepare('SELECT COUNT(*) AS c FROM products').get().c;
  const seedFile = path.join(__dirname, '..', 'data', 'catalog-seed.json');

  if (fs.existsSync(seedFile) && !process.env.SKIP_CATALOG_SEED) {
    try {
      const seed = JSON.parse(fs.readFileSync(seedFile, 'utf8'));

      // Se não há banners, insere os banners pré-determinados
      const bannerCount = db.prepare('SELECT COUNT(*) AS c FROM banners').get().c;
      if (bannerCount === 0 && Array.isArray(seed.banners)) {
        const insBanner = db.prepare(`
          INSERT INTO banners (slot, title, subtitle, media_type, media_url, link_url, button_text, badge_text, active, sort_order, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);
        for (const b of seed.banners) {
          insBanner.run(
            b.slot,
            b.title,
            b.subtitle || '',
            b.media_type || 'image',
            b.media_url,
            b.link_url || '',
            b.button_text || '',
            b.badge_text || '',
            b.active ?? 1,
            b.sort_order || 0,
            now
          );
        }
      }

      // Se o catálogo estiver vazio, insere categorias e produtos gastronômicos
      if (productCount === 0) {
        const insCat = db.prepare(`
          INSERT OR IGNORE INTO categories (slug, name, description, sort_order)
          VALUES (?, ?, ?, ?)
        `);
        for (const c of seed.categories || []) {
          insCat.run(c.slug, c.name, c.description || '', c.sort_order || 0);
        }

        const insProd = db.prepare(`
          INSERT OR IGNORE INTO products (
            slug, sku, name, brand, category_slug, short_description, description_html,
            original_price_cents, price_cents, cost_cents, stock,
            prep_time_minutes, portion_size, ingredients, dietary_tags, customization_options, video_url, meal_period,
            weight_grams, height_cm, width_cm, length_cm,
            active, featured, source_url, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        const getProdId = db.prepare('SELECT id FROM products WHERE slug = ?');
        const insImg = db.prepare('INSERT INTO product_images (product_id, url, sort_order) VALUES (?, ?, ?)');

        for (const p of seed.products || []) {
          insProd.run(
            p.slug,
            p.sku,
            p.name,
            p.brand || 'Cozinha Artesanal',
            p.category_slug || 'burgers',
            p.short_description || '',
            p.description_html || '',
            p.original_price_cents || 0,
            p.price_cents || 0,
            p.cost_cents || 0,
            p.stock ?? 30,
            p.prep_time_minutes || 20,
            p.portion_size || 'Individual',
            p.ingredients || '',
            typeof p.dietary_tags === 'string' ? p.dietary_tags : JSON.stringify(p.dietary_tags || []),
            typeof p.customization_options === 'string' ? p.customization_options : JSON.stringify(p.customization_options || []),
            p.video_url || '',
            ['almoco', 'jantar', 'ambos'].includes(p.meal_period) ? p.meal_period : 'ambos',
            p.weight_grams || 450,
            p.height_cm || 10,
            p.width_cm || 15,
            p.length_cm || 15,
            p.active ?? 1,
            p.featured ?? 0,
            p.source_url || '',
            now,
            now
          );

          const row = getProdId.get(p.slug);
          if (row && Array.isArray(p.images)) {
            p.images.forEach((url, idx) => {
              insImg.run(row.id, url, idx);
            });
          }
        }
      }
    } catch (err) {
      console.error('Aviso: falha ao carregar seed gastronômico:', err.message);
    }
  }
}
