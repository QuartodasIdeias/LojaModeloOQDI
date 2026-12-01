import { sanitizeText } from './security.js';

export const SOCIALBOT_CRITERIA = [
  { id: 'featured_first', label: 'Destaques do Chef primeiro', description: 'Prioriza pratos marcados como destaque no cardápio.' },
  { id: 'best_sellers', label: 'Mais vendidos', description: 'Seleciona os pratos campeões de pedidos na loja.' },
  { id: 'promo_discount', label: 'Maior desconto / Promoções', description: 'Foca em itens com preço promocional ativo.' },
  { id: 'highest_stock', label: 'Maior estoque disponível', description: 'Ajuda a girar pratos e insumos com maior disponibilidade.' },
  { id: 'newest', label: 'Lançamentos / Mais recentes', description: 'Divulga primeiro os pratos recém-cadastrados.' },
  { id: 'quick_prep', label: 'Preparo mais rápido', description: 'Ideal para horários de pico com entrega expressa.' },
  { id: 'random_rotation', label: 'Rodízio inteligente', description: 'Alterna todo o cardápio evitando repetições recentes.' }
];

export const SOCIALBOT_POST_TYPES = [
  { id: 'destaque_chef', label: 'Destaque do Chef', description: 'Valoriza sabor, ingredientes nobres e experiência artesanal.' },
  { id: 'promocao', label: 'Oferta & Cupom', description: 'Foco em desconto, preço especial e cupom MODELO10.' },
  { id: 'bastidores', label: 'Bastidores & Preparo', description: 'Mostra o cuidado da cozinha e tempo de preparo na hora.' },
  { id: 'combo_dia', label: 'Sugestão de Almoço / Jantar', description: 'Convite direto para resolver a refeição do momento.' },
  { id: 'prova_social', label: 'Favorito dos Clientes', description: 'Reforça credibilidade e itens mais pedidos da casa.' },
  { id: 'engajamento', label: 'Enquete & Interação', description: 'Perguntas para gerar comentários e alcance orgânico.' }
];

export const SOCIALBOT_FORMATS = [
  { id: 'feed_post', label: 'Post no Feed (Foto)', description: 'Publicação padrão 1:1 / 4:5 com legenda completa.' },
  { id: 'story', label: 'Stories (9:16)', description: 'Formato rápido com chamada direta e link de pedido.' },
  { id: 'reels', label: 'Reels (Vídeo)', description: 'Ativado automaticamente quando o prato possui vídeo cadastrado.' },
  { id: 'carousel', label: 'Carrossel (Múltiplas Fotos)', description: 'Quando o produto possui 2 ou mais fotos na galeria.' }
];

export const SOCIALBOT_TONES = [
  { id: 'apetitoso_gourmet', label: 'Gourmet & Apetitoso' },
  { id: 'descontraido_jovem', label: 'Descontraído & Próximo' },
  { id: 'urgencia_vendas', label: 'Conversão & Urgência' }
];

export const WEEKDAYS = [
  { id: 'dom', jsDay: 0, label: 'Dom' },
  { id: 'seg', jsDay: 1, label: 'Seg' },
  { id: 'ter', jsDay: 2, label: 'Ter' },
  { id: 'qua', jsDay: 3, label: 'Qua' },
  { id: 'qui', jsDay: 4, label: 'Qui' },
  { id: 'sex', jsDay: 5, label: 'Sex' },
  { id: 'sab', jsDay: 6, label: 'Sáb' }
];

export const DEFAULT_SOCIALBOT_CONFIG = {
  enabled: true,
  posts_per_day: 2,
  posts_per_week: 14,
  active_days: ['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom'],
  post_schedules: ['11:30', '18:30'],
  selection_criteria: 'featured_first',
  allowed_categories: [],
  min_days_between_repeat: 7,
  post_types: ['destaque_chef', 'promocao', 'bastidores', 'combo_dia'],
  preferred_formats: ['feed_post', 'story', 'reels'],
  auto_reels_when_video: true,
  platforms: ['instagram', 'facebook'],
  tone_of_voice: 'apetitoso_gourmet',
  cta_text: 'Peça agora direto pelo nosso cardápio online e acompanhe o preparo ao vivo!',
  default_hashtags: '#gastronomia #delivery #feitoemcasa #comidaboa #labellatavola'
};

const VALID_CRITERIA = new Set(SOCIALBOT_CRITERIA.map((c) => c.id));
const VALID_POST_TYPES = new Set(SOCIALBOT_POST_TYPES.map((t) => t.id));
const VALID_FORMATS = new Set(SOCIALBOT_FORMATS.map((f) => f.id));
const VALID_TONES = new Set(SOCIALBOT_TONES.map((t) => t.id));
const VALID_DAYS = new Set(WEEKDAYS.map((d) => d.id));
const VALID_PLATFORMS = new Set(['instagram', 'facebook']);

export function getSocialbotConfig(db) {
  const row = db.prepare("SELECT value FROM store_settings WHERE key = 'socialbot_config'").get();
  if (!row?.value) return { ...DEFAULT_SOCIALBOT_CONFIG };
  try {
    const parsed = JSON.parse(row.value);
    return normalizeSocialbotConfig(parsed);
  } catch {
    return { ...DEFAULT_SOCIALBOT_CONFIG };
  }
}

export function normalizeSocialbotConfig(input = {}) {
  const postsPerDay = Math.max(1, Math.min(10, Number.parseInt(input.posts_per_day, 10) || DEFAULT_SOCIALBOT_CONFIG.posts_per_day));
  const postsPerWeek = Math.max(1, Math.min(70, Number.parseInt(input.posts_per_week, 10) || postsPerDay * 7));
  const minDays = Math.max(0, Math.min(60, Number.parseInt(input.min_days_between_repeat, 10) ?? DEFAULT_SOCIALBOT_CONFIG.min_days_between_repeat));

  const activeDays = Array.isArray(input.active_days)
    ? input.active_days.filter((d) => VALID_DAYS.has(d))
    : DEFAULT_SOCIALBOT_CONFIG.active_days;

  const schedulesRaw = Array.isArray(input.post_schedules) ? input.post_schedules : DEFAULT_SOCIALBOT_CONFIG.post_schedules;
  const schedules = [...new Set(
    schedulesRaw
      .map((s) => String(s || '').trim())
      .filter((s) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s))
  )].sort();

  const criteria = VALID_CRITERIA.has(input.selection_criteria)
    ? input.selection_criteria
    : DEFAULT_SOCIALBOT_CONFIG.selection_criteria;

  const allowedCategories = Array.isArray(input.allowed_categories)
    ? input.allowed_categories.map((c) => sanitizeText(c, 80)).filter(Boolean)
    : [];

  const postTypes = Array.isArray(input.post_types)
    ? input.post_types.filter((t) => VALID_POST_TYPES.has(t))
    : DEFAULT_SOCIALBOT_CONFIG.post_types;

  const preferredFormats = Array.isArray(input.preferred_formats)
    ? input.preferred_formats.filter((f) => VALID_FORMATS.has(f))
    : DEFAULT_SOCIALBOT_CONFIG.preferred_formats;

  const platforms = Array.isArray(input.platforms)
    ? input.platforms.filter((p) => VALID_PLATFORMS.has(p))
    : DEFAULT_SOCIALBOT_CONFIG.platforms;

  const tone = VALID_TONES.has(input.tone_of_voice)
    ? input.tone_of_voice
    : DEFAULT_SOCIALBOT_CONFIG.tone_of_voice;

  return {
    enabled: input.enabled !== undefined ? Boolean(input.enabled) : DEFAULT_SOCIALBOT_CONFIG.enabled,
    posts_per_day: postsPerDay,
    posts_per_week: postsPerWeek,
    active_days: activeDays.length > 0 ? activeDays : ['seg', 'qua', 'sex'],
    post_schedules: schedules.length > 0 ? schedules : ['11:30', '18:30'],
    selection_criteria: criteria,
    allowed_categories: allowedCategories,
    min_days_between_repeat: minDays,
    post_types: postTypes.length > 0 ? postTypes : ['destaque_chef'],
    preferred_formats: preferredFormats.length > 0 ? preferredFormats : ['feed_post'],
    auto_reels_when_video: input.auto_reels_when_video !== undefined ? Boolean(input.auto_reels_when_video) : true,
    platforms: platforms.length > 0 ? platforms : ['instagram', 'facebook'],
    tone_of_voice: tone,
    cta_text: sanitizeText(input.cta_text ?? DEFAULT_SOCIALBOT_CONFIG.cta_text, 240),
    default_hashtags: sanitizeText(input.default_hashtags ?? DEFAULT_SOCIALBOT_CONFIG.default_hashtags, 300)
  };
}

export function saveSocialbotConfig(db, input) {
  const normalized = normalizeSocialbotConfig(input);
  db.prepare(`
    INSERT INTO store_settings (key, value) VALUES ('socialbot_config', ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value
  `).run(JSON.stringify(normalized));
  return normalized;
}

function formatPriceBRL(cents) {
  return `R$ ${(Number(cents || 0) / 100).toFixed(2).replace('.', ',')}`;
}

export function selectProductsForSocialbot(db, config, count = 4) {
  const products = db.prepare(`
    SELECT p.*,
      (SELECT url FROM product_images WHERE product_id = p.id ORDER BY sort_order ASC LIMIT 1) AS image_url,
      (SELECT COUNT(*) FROM product_images WHERE product_id = p.id) AS image_count,
      (SELECT COALESCE(SUM(oi.quantity), 0) FROM order_items oi WHERE oi.product_id = p.id) AS total_sold
    FROM products p
    WHERE p.active = 1
  `).all();

  if (products.length === 0) return [];

  let pool = products;
  if (config.allowed_categories?.length > 0) {
    const allowedSet = new Set(config.allowed_categories);
    const filtered = products.filter((p) => allowedSet.has(p.category_slug));
    if (filtered.length > 0) pool = filtered;
  }

  // Verifica quais produtos foram postados recentemente para evitar repetição
  const cutoffMs = Date.now() - (config.min_days_between_repeat || 0) * 24 * 3600_000;
  const recentRows = db.prepare(`
    SELECT DISTINCT product_id FROM social_posts
    WHERE product_id IS NOT NULL AND created_at >= ?
  `).all(cutoffMs);
  const recentIds = new Set(recentRows.map((r) => Number(r.product_id)));

  const scoreProduct = (p) => {
    const discountCents = Math.max(0, (p.original_price_cents || 0) - (p.price_cents || 0));
    const discountPct = p.original_price_cents > 0 ? discountCents / p.original_price_cents : 0;
    switch (config.selection_criteria) {
      case 'best_sellers':
        return (p.total_sold || 0) * 100 + (p.featured ? 10 : 0);
      case 'promo_discount':
        return discountPct * 1000 + discountCents / 100;
      case 'highest_stock':
        return p.stock || 0;
      case 'newest':
        return p.created_at || p.id;
      case 'quick_prep':
        return 1000 - (p.prep_time_minutes || 25);
      case 'random_rotation':
        return Math.random();
      case 'featured_first':
      default:
        return (p.featured ? 1000 : 0) + (p.video_url ? 200 : 0) + discountPct * 100;
    }
  };

  // Ordena priorizando não-repetidos + critério selecionado
  const sorted = [...pool].sort((a, b) => {
    const aRecent = recentIds.has(a.id) ? 1 : 0;
    const bRecent = recentIds.has(b.id) ? 1 : 0;
    if (aRecent !== bRecent) return aRecent - bRecent;
    return scoreProduct(b) - scoreProduct(a);
  });

  const selected = [];
  for (let i = 0; i < count; i += 1) {
    selected.push(sorted[i % sorted.length]);
  }
  return selected;
}

export function resolveFormatForProduct(product, config, index = 0) {
  const formats = config.preferred_formats?.length > 0 ? config.preferred_formats : ['feed_post'];
  const hasVideo = Boolean(product.video_url && product.video_url.trim());
  const hasMultipleImages = Number(product.image_count || 0) > 1;

  // Regra principal: se o produto tem vídeo e auto_reels_when_video está ativo (e reels está nos preferidos)
  if (hasVideo && config.auto_reels_when_video && formats.includes('reels')) {
    return {
      format: 'reels',
      media_type: 'video',
      media_url: product.video_url.trim(),
      reason: 'Produto possui vídeo cadastrado — promovido automaticamente para Reels'
    };
  }

  // Se tiver múltiplas imagens e carrossel estiver entre os formatos preferidos
  const nonVideoFormats = formats.filter((f) => f !== 'reels');
  if (hasMultipleImages && nonVideoFormats.includes('carousel') && index % 2 === 1) {
    return {
      format: 'carousel',
      media_type: 'image',
      media_url: product.image_url || 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
      reason: 'Produto com múltiplas fotos na galeria — formato Carrossel'
    };
  }

  const fallbackList = nonVideoFormats.filter((f) => f !== 'carousel');
  const chosenFormat = fallbackList.length > 0
    ? fallbackList[index % fallbackList.length]
    : (formats.includes('story') ? 'story' : 'feed_post');

  return {
    format: chosenFormat,
    media_type: 'image',
    media_url: product.image_url || 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
    reason: chosenFormat === 'story' ? 'Formato Story (9:16) conforme rodízio preferido' : 'Post padrão no Feed com foto do prato'
  };
}

export function generateCaptionForProduct(product, postType, format, config, siteUrl = '') {
  const price = formatPriceBRL(product.price_cents);
  const hasDiscount = product.original_price_cents > product.price_cents;
  const origPrice = hasDiscount ? formatPriceBRL(product.original_price_cents) : '';
  const discountPct = hasDiscount
    ? Math.round(((product.original_price_cents - product.price_cents) / product.original_price_cents) * 100)
    : 0;
  const prep = product.prep_time_minutes || 20;
  const portion = product.portion_size || 'Individual';
  const cleanSite = String(siteUrl || '').replace(/\/+$/, '');
  const productLink = cleanSite ? `${cleanSite}/produto/${product.slug}` : `/produto/${product.slug}`;

  const tonePrefix = {
    apetitoso_gourmet: '✨ Experiência artesanal feita na hora:',
    descontraido_jovem: '😋 Bateu aquela fome? Olha só o que acabou de sair:',
    urgencia_vendas: '🔥 Atenção! Hoje é dia de pedir sem culpa:'
  }[config.tone_of_voice] || '🍽️ Direto da nossa cozinha:';

  let body = '';
  switch (postType) {
    case 'promocao':
      body = hasDiscount
        ? `${tonePrefix}\n\n🏷️ ${product.name} com ${discountPct}% OFF!\nDe ${origPrice} por apenas ${price}! Use o cupom MODELO10 para aproveitar ainda mais.`
        : `${tonePrefix}\n\n🏷️ Oferta especial no nosso ${product.name} por ${price}! Use o cupom MODELO10 no carrinho.`;
      break;
    case 'bastidores':
      body = `${tonePrefix}\n\n👨‍🍳 Nos bastidores da nossa cozinha: o ${product.name} leva cerca de ${prep} min de preparo artesanal (${portion}).\n${product.ingredients ? `Ingredientes: ${product.ingredients}` : product.short_description}`;
      break;
    case 'combo_dia':
      body = `${tonePrefix}\n\n🍔 A pedida perfeita para a sua próxima refeição: ${product.name} (${portion}) por ${price}. Pronto em ~${prep} minutos!`;
      break;
    case 'prova_social':
      body = `${tonePrefix}\n\n⭐ Um dos queridinhos dos nossos clientes: ${product.name}!\n${product.short_description}\nPor ${price} (${portion}).`;
      break;
    case 'engajamento':
      body = `${tonePrefix}\n\n🤔 Se você pudesse pedir agora mesmo, você encarava o nosso ${product.name} (${price}) sozinho ou dividia com alguém especial? Marca nos comentários! 👇`;
      break;
    case 'destaque_chef':
    default:
      body = `${tonePrefix}\n\n🍽️ Destaque do Chef: ${product.name}\n${product.short_description}\n⏱️ Preparo: ${prep} min | 👥 ${portion} | 💰 ${price}`;
      break;
  }

  const formatNote = format === 'reels'
    ? '\n🎬 [REELS EM VÍDEO — Áudio/Corte dinâmico do preparo]'
    : (format === 'story' ? '\n📲 [STORY — Sticker de Link Direto para o Cardápio]' : '');

  const cta = config.cta_text ? `\n\n👉 ${config.cta_text}\n🔗 ${productLink}` : `\n\n🔗 ${productLink}`;
  const hashtags = config.default_hashtags ? `\n\n${config.default_hashtags}` : '';

  return `${body}${formatNote}${cta}${hashtags}`.slice(0, 2200);
}

export function buildUpcomingScheduleSlots(config, totalPosts) {
  const activeJsDays = new Set(
    WEEKDAYS.filter((d) => config.active_days.includes(d.id)).map((d) => d.jsDay)
  );
  const times = config.post_schedules?.length > 0 ? config.post_schedules : ['11:30', '18:30'];
  const slots = [];
  const now = new Date();

  for (let dayOffset = 0; dayOffset < 30 && slots.length < totalPosts; dayOffset += 1) {
    const d = new Date(now.getTime() + dayOffset * 24 * 3600_000);
    if (!activeJsDays.has(d.getDay())) continue;

    let countToday = 0;
    for (const hhmm of times) {
      if (countToday >= config.posts_per_day || slots.length >= totalPosts) break;
      const [hh, mm] = hhmm.split(':').map(Number);
      const slotDate = new Date(d.getFullYear(), d.getMonth(), d.getDate(), hh, mm, 0);
      if (slotDate.getTime() <= now.getTime() + 60_000) continue;

      const dd = String(slotDate.getDate()).padStart(2, '0');
      const mo = String(slotDate.getMonth() + 1).padStart(2, '0');
      const yyyy = slotDate.getFullYear();
      slots.push(`${yyyy}-${mo}-${dd} ${hhmm}`);
      countToday += 1;
    }
  }

  // Fallback caso hoje já tenha passado de todos os horários
  while (slots.length < totalPosts) {
    const idx = slots.length;
    slots.push(`Próximo horário #${idx + 1} (${times[idx % times.length]})`);
  }
  return slots;
}

export function generateSocialbotQueue(db, createdBy = 'Socialbot', siteUrl = '', countOverride = null) {
  const config = getSocialbotConfig(db);
  const targetCount = Math.max(
    1,
    Math.min(14, Number.parseInt(countOverride, 10) || Math.min(config.posts_per_week, config.posts_per_day * 3))
  );

  const selectedProducts = selectProductsForSocialbot(db, config, targetCount);
  if (selectedProducts.length === 0) {
    return { config, generated: [] };
  }

  const scheduleSlots = buildUpcomingScheduleSlots(config, selectedProducts.length);
  const now = Date.now();

  // Limpa fila antiga pendente ('queued') para regenerar com as novas regras
  db.prepare("DELETE FROM social_posts WHERE status = 'queued'").run();

  const ins = db.prepare(`
    INSERT INTO social_posts (
      platforms, format, post_type, product_id, media_type, caption, media_url,
      scheduled_for, status, external_post_ids, error_message, created_by, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'queued', '{}', '', ?, ?)
  `);

  const generated = [];
  selectedProducts.forEach((prod, idx) => {
    const postType = config.post_types[idx % config.post_types.length] || 'destaque_chef';
    const resolved = resolveFormatForProduct(prod, config, idx);
    const caption = generateCaptionForProduct(prod, postType, resolved.format, config, siteUrl);
    const scheduledFor = scheduleSlots[idx] || '';

    const info = ins.run(
      JSON.stringify(config.platforms),
      resolved.format,
      postType,
      prod.id,
      resolved.media_type,
      caption,
      resolved.media_url,
      scheduledFor,
      `${createdBy} (Socialbot)`,
      now + idx
    );

    const row = db.prepare('SELECT * FROM social_posts WHERE id = ?').get(info.lastInsertRowid);
    generated.push({
      ...row,
      product_name: prod.name,
      product_slug: prod.slug,
      has_video: Boolean(prod.video_url),
      format_reason: resolved.reason
    });
  });

  return { config, generated };
}

export async function publishSocialPostRecord(db, postRow, { n8nEventUrl = '', n8nSecret = '' } = {}) {
  const platforms = (() => {
    try {
      const arr = JSON.parse(postRow.platforms || '[]');
      return Array.isArray(arr) && arr.length > 0 ? arr : ['instagram', 'facebook'];
    } catch {
      return ['instagram', 'facebook'];
    }
  })();

  const tokenRow = db.prepare("SELECT value FROM store_settings WHERE key = 'meta_access_token'").get();
  const igAccRow = db.prepare("SELECT value FROM store_settings WHERE key = 'meta_ig_account_id'").get();
  const fbPageRow = db.prepare("SELECT value FROM store_settings WHERE key = 'meta_fb_page_id'").get();

  const accessToken = tokenRow?.value || '';
  const igAccountId = igAccRow?.value || '';
  const fbPageId = fbPageRow?.value || '';

  let publishStatus = 'simulated';
  let errorMessage = '';
  const externalIds = {};

  if (accessToken && (igAccountId || fbPageId)) {
    try {
      if (platforms.includes('instagram') && igAccountId) {
        const params = new URLSearchParams({ access_token: accessToken, caption: postRow.caption });
        if (postRow.format === 'reels' && postRow.media_type === 'video') {
          params.set('media_type', 'REELS');
          params.set('video_url', postRow.media_url);
        } else if (postRow.format === 'story') {
          params.set('media_type', 'STORIES');
          params.set(postRow.media_type === 'video' ? 'video_url' : 'image_url', postRow.media_url);
        } else {
          params.set('image_url', postRow.media_url);
        }

        const cRes = await fetch(`https://graph.facebook.com/v20.0/${igAccountId}/media?${params.toString()}`, { method: 'POST' });
        const cData = await cRes.json();
        if (cData.id) {
          const pubRes = await fetch(
            `https://graph.facebook.com/v20.0/${igAccountId}/media_publish?creation_id=${encodeURIComponent(cData.id)}&access_token=${encodeURIComponent(accessToken)}`,
            { method: 'POST' }
          );
          const pubData = await pubRes.json();
          externalIds.instagram = pubData.id || cData.id;
        } else {
          errorMessage += `Instagram: ${cData.error?.message || 'Falha ao criar mídia.'} `;
        }
      }

      if (platforms.includes('facebook') && fbPageId) {
        const endpoint = postRow.media_type === 'video' ? 'videos' : 'photos';
        const paramKey = postRow.media_type === 'video' ? 'file_url' : 'url';
        const captionKey = postRow.media_type === 'video' ? 'description' : 'caption';
        const fbParams = new URLSearchParams({
          [paramKey]: postRow.media_url,
          [captionKey]: postRow.caption,
          access_token: accessToken
        });
        const fRes = await fetch(`https://graph.facebook.com/v20.0/${fbPageId}/${endpoint}?${fbParams.toString()}`, { method: 'POST' });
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
  } else if (n8nEventUrl) {
    // Dispara para o Socialbot no n8n se a ponte webhook estiver configurada
    try {
      const resp = await fetch(n8nEventUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-n8n-secret': n8nSecret },
        body: JSON.stringify({ event: 'socialbot_publish', post: postRow }),
        signal: AbortSignal.timeout(10000)
      });
      publishStatus = resp.ok ? 'published' : 'simulated';
    } catch {
      publishStatus = 'simulated';
    }
  }

  db.prepare(`
    UPDATE social_posts
    SET status = ?, external_post_ids = ?, error_message = ?
    WHERE id = ?
  `).run(publishStatus, JSON.stringify(externalIds), errorMessage, postRow.id);

  return db.prepare('SELECT * FROM social_posts WHERE id = ?').get(postRow.id);
}
