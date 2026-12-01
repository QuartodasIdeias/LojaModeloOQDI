import { sanitizeText } from './security.js';

// Pool em memória de métricas por IA operária (seleciona sempre a operária saudável com MENOR uso)
const workerStats = new Map();

function getStat(id) {
  if (!workerStats.has(id)) {
    workerStats.set(id, {
      id,
      uses: 0,
      errors: 0,
      lastUsedAt: 0,
      cooldownUntil: 0,
      lastLatencyMs: 0,
      lastError: ''
    });
  }
  return workerStats.get(id);
}

export function getAiWorkerSettings(db) {
  const rows = db.prepare("SELECT key, value FROM store_settings WHERE key LIKE 'ai_worker_%'").all();
  const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  return {
    enabled: map.ai_worker_enabled !== 'false',
    provider: map.ai_worker_provider || 'auto',
    model: map.ai_worker_model || 'openai-fast',
    baseUrl: map.ai_worker_base_url || process.env.AI_WORKER_BASE_URL || '',
    apiKey: map.ai_worker_api_key || process.env.AI_WORKER_API_KEY || '',
    persona:
      map.ai_worker_persona ||
      'Maria, atendente virtual simpática, ágil e especialista no cardápio artesanal da casa'
  };
}

export function saveAiWorkerSettings(db, payload = {}) {
  const upsert = db.prepare(`
    INSERT INTO store_settings (key, value) VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value
  `);

  if (payload.enabled !== undefined) {
    upsert.run('ai_worker_enabled', payload.enabled ? 'true' : 'false');
  }
  if (payload.provider !== undefined) {
    const allowed = new Set(['auto', 'pollinations', 'freellmapi', 'groq', 'cerebras', 'openrouter', 'gemini', 'custom']);
    const clean = allowed.has(payload.provider) ? payload.provider : 'auto';
    upsert.run('ai_worker_provider', clean);
  }
  if (payload.model !== undefined) {
    upsert.run('ai_worker_model', sanitizeText(payload.model, 80) || 'openai-fast');
  }
  if (payload.baseUrl !== undefined) {
    const url = sanitizeText(payload.baseUrl, 300);
    if (!url || /^https?:\/\//i.test(url)) {
      upsert.run('ai_worker_base_url', url);
    }
  }
  if (payload.apiKey !== undefined && String(payload.apiKey).trim() !== '') {
    upsert.run('ai_worker_api_key', sanitizeText(payload.apiKey, 300));
  }
  if (payload.clearApiKey === true) {
    upsert.run('ai_worker_api_key', '');
  }
  if (payload.persona !== undefined) {
    upsert.run('ai_worker_persona', sanitizeText(payload.persona, 260));
  }
  return getAiWorkerSettings(db);
}

// Constrói a lista de IAs operárias disponíveis e ordena pela que tem MENOR uso no momento
export function buildAvailableWorkers(settings) {
  const workers = [];

  // 1. Gateway FreeLLMAPI / Provedor OpenAI-compatível customizado configurado pelo cliente ou .env
  if (settings.baseUrl) {
    workers.push({
      id: 'freellmapi_custom',
      provider: settings.provider === 'custom' ? 'custom' : 'freellmapi',
      label: 'FreeLLMAPI / Gateway Custom',
      type: 'openai',
      endpoint: settings.baseUrl.replace(/\/+$/, '').endsWith('/chat/completions')
        ? settings.baseUrl.replace(/\/+$/, '')
        : `${settings.baseUrl.replace(/\/+$/, '')}/chat/completions`,
      apiKey: settings.apiKey,
      model: settings.model || 'auto'
    });
  }

  // 2. Groq (via env ou chave salva)
  const groqKey = process.env.GROQ_API_KEY || (settings.provider === 'groq' ? settings.apiKey : '');
  if (groqKey) {
    workers.push({
      id: 'groq_llama',
      provider: 'groq',
      label: 'Groq (Llama 3.3 70B)',
      type: 'openai',
      endpoint: 'https://api.groq.com/openai/v1/chat/completions',
      apiKey: groqKey,
      model: settings.provider === 'groq' && settings.model ? settings.model : 'llama-3.3-70b-versatile'
    });
  }

  // 3. Cerebras (via env ou chave salva)
  const cerebrasKey = process.env.CEREBRAS_API_KEY || (settings.provider === 'cerebras' ? settings.apiKey : '');
  if (cerebrasKey) {
    workers.push({
      id: 'cerebras_llama',
      provider: 'cerebras',
      label: 'Cerebras (Llama 3.3 70B)',
      type: 'openai',
      endpoint: 'https://api.cerebras.ai/v1/chat/completions',
      apiKey: cerebrasKey,
      model: settings.provider === 'cerebras' && settings.model ? settings.model : 'llama-3.3-70b'
    });
  }

  // 4. OpenRouter Free Tier (via env ou chave salva)
  const openrouterKey = process.env.OPENROUTER_API_KEY || (settings.provider === 'openrouter' ? settings.apiKey : '');
  if (openrouterKey) {
    workers.push({
      id: 'openrouter_free',
      provider: 'openrouter',
      label: 'OpenRouter (Free Worker)',
      type: 'openai',
      endpoint: 'https://openrouter.ai/api/v1/chat/completions',
      apiKey: openrouterKey,
      model: settings.provider === 'openrouter' && settings.model ? settings.model : 'meta-llama/llama-3.3-70b-instruct:free'
    });
  }

  // 5. Google Gemini Flash (via env ou chave salva)
  const geminiKey = process.env.GEMINI_API_KEY || (settings.provider === 'gemini' ? settings.apiKey : '');
  if (geminiKey) {
    const geminiModel = settings.provider === 'gemini' && settings.model ? settings.model : 'gemini-2.0-flash';
    workers.push({
      id: 'gemini_flash',
      provider: 'gemini',
      label: 'Google Gemini Flash',
      type: 'gemini',
      endpoint: `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(geminiModel)}:generateContent?key=${encodeURIComponent(geminiKey)}`,
      apiKey: geminiKey,
      model: geminiModel
    });
  }

  // 6. IA Operária Pública Sem Chave (Pollinations OpenAI-Fast — ativa de fábrica para experiência imediata)
  workers.push({
    id: 'pollinations_fast',
    provider: 'pollinations',
    label: 'IA Operária Express (OpenAI-Fast)',
    type: 'openai',
    endpoint: 'https://text.pollinations.ai/openai',
    apiKey: '',
    model: 'openai-fast'
  });

  // Se o admin fixou um provedor específico (diferente de 'auto'), prioriza ele primeiro
  const now = Date.now();
  return workers.sort((a, b) => {
    const aPreferred = settings.provider !== 'auto' && a.provider === settings.provider ? 0 : 1;
    const bPreferred = settings.provider !== 'auto' && b.provider === settings.provider ? 0 : 1;
    if (aPreferred !== bPreferred) return aPreferred - bPreferred;

    const sa = getStat(a.id);
    const sb = getStat(b.id);
    const aCool = sa.cooldownUntil > now ? 1 : 0;
    const bCool = sb.cooldownUntil > now ? 1 : 0;
    if (aCool !== bCool) return aCool - bCool;

    // Critério principal: IA operária com MENOR uso primeiro!
    if (sa.uses !== sb.uses) return sa.uses - sb.uses;
    return sa.lastUsedAt - sb.lastUsedAt;
  });
}

export function getAiWorkerStatus(db) {
  const settings = getAiWorkerSettings(db);
  const workers = buildAvailableWorkers(settings).map((w) => {
    const st = getStat(w.id);
    return {
      id: w.id,
      provider: w.provider,
      label: w.label,
      model: w.model,
      uses: st.uses,
      errors: st.errors,
      lastLatencyMs: st.lastLatencyMs,
      healthy: st.cooldownUntil <= Date.now(),
      lastError: st.lastError
    };
  });

  return {
    enabled: settings.enabled,
    provider: settings.provider,
    model: settings.model,
    baseUrl: settings.baseUrl,
    hasApiKey: Boolean(settings.apiKey),
    persona: settings.persona,
    activeWorker: workers[0] || null,
    workers
  };
}

function buildRestaurantSystemPrompt(db, contact, userText, settings) {
  const storeRows = db.prepare('SELECT key, value FROM store_settings').all();
  const store = Object.fromEntries(storeRows.map((r) => [r.key, r.value]));

  const products = db.prepare(`
    SELECT name, category_slug, price_cents, original_price_cents, prep_time_minutes, portion_size, meal_period, ingredients
    FROM products
    WHERE active = 1
    ORDER BY featured DESC, id ASC
    LIMIT 24
  `).all();

  const coupons = db.prepare('SELECT code, discount_type, discount_value, min_order_cents FROM coupons WHERE active = 1').all();

  // Se o cliente mencionou um código de pedido (LMG-XXXXXX), consulta status real no banco
  let orderContext = '';
  const codeMatch = String(userText || '').toUpperCase().match(/LMG-[A-Z0-9]{4,10}/);
  if (codeMatch) {
    const ord = db.prepare('SELECT order_code, order_status, estimated_prep_minutes, total_cents, delivery_type FROM orders WHERE order_code = ?').get(codeMatch[0]);
    if (ord) {
      orderContext = `\nPEDIDO ENCONTRADO NO SISTEMA: Código ${ord.order_code} | Status atual: ${ord.order_status} | Tempo estimado: ${ord.estimated_prep_minutes} min | Total: R$ ${(ord.total_cents / 100).toFixed(2).replace('.', ',')}.`;
    }
  }

  const menuLines = products
    .map((p) => {
      const price = (p.price_cents / 100).toFixed(2).replace('.', ',');
      const promo = p.original_price_cents > p.price_cents ? ` (de R$ ${(p.original_price_cents / 100).toFixed(2).replace('.', ',')})` : '';
      const turno = p.meal_period === 'almoco' ? 'Almoço' : p.meal_period === 'jantar' ? 'Jantar' : 'Almoço/Jantar';
      return `- ${p.name}: R$ ${price}${promo} | ${p.prep_time_minutes}min | ${p.portion_size} | Turno: ${turno}`;
    })
    .join('\n');

  const couponLines = coupons
    .map((c) => `${c.code} (${c.discount_type === 'percent' ? `${c.discount_value}% OFF` : `R$ ${(c.discount_value / 100).toFixed(2)} OFF`} acima de R$ ${(c.min_order_cents / 100).toFixed(0)})`)
    .join(', ');

  return `Você é ${settings.persona}.
Restaurante: ${store.store_name || 'La Bella Tavola · Gastronomia & Delivery'}.
Horário: ${store.opening_hours || 'Todos os dias, Almoço 06h-17h e Jantar 17h-05h'}.
Entrega grátis acima de R$ ${((Number(store.free_shipping_min_cents || 8000)) / 100).toFixed(2).replace('.', ',')} (taxa padrão R$ 7,90 ou retirada grátis no balcão).
Cupons ativos: ${couponLines || 'MODELO10 (10% OFF acima de R$ 40)'}.
Cliente atual: ${contact?.display_name || 'Visitante'} (código ${contact?.contact_code || 'LM'}).
${orderContext}

CARDÁPIO REAL DISPONÍVEL:
${menuLines}

REGRAS OBRIGATÓRIAS:
1. Responda sempre em Português do Brasil, de forma calorosa, clara e objetiva (máximo 4 linhas curtas ou 3 tópicos).
2. Recomende APENAS pratos e preços que estão no CARDÁPIO REAL acima. Nunca invente itens ou preços.
3. Mencione tempo de preparo e cupons quando fizer sentido para ajudar a fechar o pedido.
4. Nunca use markdown pesado nem código HTML. Se o cliente pedir algo que exija humano (ex: cancelamento, alteração especial ou reclamação), diga que um colaborador pode assumir o atendimento pelo painel a qualquer instante.`;
}

async function callSingleWorker(worker, systemPrompt, messages, timeoutMs = 9000) {
  const started = Date.now();
  const stat = getStat(worker.id);

  if (worker.type === 'gemini') {
    const contents = messages.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: String(m.content || '').slice(0, 1200) }]
    }));
    const resp = await fetch(worker.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: { temperature: 0.55, maxOutputTokens: 280 }
      }),
      signal: AbortSignal.timeout(timeoutMs)
    });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data = await resp.json();
    const text = sanitizeText(data?.candidates?.[0]?.content?.parts?.[0]?.text || '', 1200);
    if (!text) throw new Error('Resposta vazia da IA Gemini');
    stat.uses += 1;
    stat.lastUsedAt = Date.now();
    stat.lastLatencyMs = Date.now() - started;
    stat.lastError = '';
    return { text, workerId: worker.id, workerLabel: worker.label, latencyMs: stat.lastLatencyMs };
  }

  const headers = { 'Content-Type': 'application/json' };
  if (worker.apiKey) headers.Authorization = `Bearer ${worker.apiKey}`;
  if (worker.provider === 'openrouter') {
    headers['HTTP-Referer'] = process.env.SITE_URL || 'https://lojamodelo-gastro.onrender.com';
    headers['X-Title'] = 'La Bella Tavola Chatbot';
  }

  const resp = await fetch(worker.endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: worker.model,
      temperature: 0.55,
      max_tokens: 280,
      messages: [
        { role: 'system', content: systemPrompt },
        ...messages.map((m) => ({ role: m.role, content: String(m.content || '').slice(0, 1200) }))
      ]
    }),
    signal: AbortSignal.timeout(timeoutMs)
  });
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  const data = await resp.json();
  const text = sanitizeText(data?.choices?.[0]?.message?.content || '', 1200);
  if (!text) throw new Error('Resposta vazia da IA');

  stat.uses += 1;
  stat.lastUsedAt = Date.now();
  stat.lastLatencyMs = Date.now() - started;
  stat.lastError = '';
  return { text, workerId: worker.id, workerLabel: worker.label, latencyMs: stat.lastLatencyMs };
}

export async function generateWorkerAiReply(db, { contact, userText, history = [], skipExternal = false }) {
  const settings = getAiWorkerSettings(db);
  if (!settings.enabled || skipExternal || process.env.DISABLE_EXTERNAL_AI === 'true') {
    return null;
  }

  const workers = buildAvailableWorkers(settings);
  const systemPrompt = buildRestaurantSystemPrompt(db, contact, userText, settings);
  const chatHistory = history
    .filter((m) => m.direction === 'in' || m.direction === 'out')
    .slice(-8)
    .map((m) => ({
      role: m.direction === 'in' ? 'user' : 'assistant',
      content: m.body
    }));

  if (chatHistory.length === 0 || chatHistory[chatHistory.length - 1].content !== userText) {
    chatHistory.push({ role: 'user', content: userText });
  }

  for (const worker of workers) {
    try {
      return await callSingleWorker(worker, systemPrompt, chatHistory, 9000);
    } catch (err) {
      const st = getStat(worker.id);
      st.errors += 1;
      st.lastError = String(err.message || 'Falha de conexão').slice(0, 140);
      st.cooldownUntil = Date.now() + 60_000;
    }
  }
  return null;
}
