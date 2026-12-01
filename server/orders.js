import crypto from 'node:crypto';
import QRCode from 'qrcode';
import { FIELD_LIMITS, sanitizeText } from './security.js';

export function calculateShippingDemo(cepRaw, subtotalCents, freeShippingMinCents = 8000) {
  const isFree = Number(subtotalCents) >= Number(freeShippingMinCents);
  const baseDeliveryFee = 790; // R$ 7,90 padrão de delivery de restaurante

  return [
    {
      id: 'delivery_express',
      name: 'Delivery Especial (Entrega Rápida)',
      days: '30 a 45 minutos (estimado)',
      price_cents: isFree ? 0 : baseDeliveryFee,
      free: isFree
    },
    {
      id: 'retirada_balcao',
      name: 'Retirada no Balcão / Take Away',
      days: 'Pronto em 20 a 25 minutos',
      price_cents: 0,
      free: true
    }
  ];
}

export async function createDemoOrder(db, payload, siteUrl) {
  const items = Array.isArray(payload.items) ? payload.items : [];
  if (items.length === 0) {
    throw new Error('O pedido está vazio. Selecione itens do cardápio.');
  }

  const getProduct = db.prepare(`
    SELECT p.id, p.slug, p.sku, p.name, p.price_cents, p.stock, p.prep_time_minutes,
      (SELECT url FROM product_images WHERE product_id = p.id ORDER BY sort_order ASC LIMIT 1) AS image_url
    FROM products p
    WHERE p.id = ? AND p.active = 1
  `);

  const resolvedItems = [];
  let subtotalCents = 0;
  let maxPrepTime = 20;

  for (const item of items) {
    const qty = Math.max(1, Math.min(20, Number.parseInt(item.quantity, 10) || 1));
    const prod = getProduct.get(Number(item.productId));
    if (!prod) throw new Error('Um dos pratos selecionados não está mais disponível no cardápio.');
    
    subtotalCents += prod.price_cents * qty;
    if (prod.prep_time_minutes && prod.prep_time_minutes > maxPrepTime) {
      maxPrepTime = prod.prep_time_minutes;
    }

    resolvedItems.push({
      product_id: prod.id,
      sku: prod.sku,
      name: prod.name,
      unit_price_cents: prod.price_cents,
      quantity: qty,
      selected_options: sanitizeText(item.selectedOptions || item.notes || '', 300),
      image_url: prod.image_url || ''
    });
  }

  // Cupom de desconto
  let discountCents = 0;
  let couponCode = '';
  if (payload.couponCode) {
    const cleanCode = sanitizeText(payload.couponCode, 40).toUpperCase();
    const coupon = db.prepare('SELECT * FROM coupons WHERE code = ? AND active = 1').get(cleanCode);
    if (coupon && subtotalCents >= coupon.min_order_cents) {
      couponCode = coupon.code;
      if (coupon.discount_type === 'percent') {
        discountCents = Math.round((subtotalCents * coupon.discount_value) / 100);
      } else {
        discountCents = Math.min(subtotalCents, coupon.discount_value);
      }
    }
  }

  // Entrega / Retirada
  let shippingCents = 0;
  let shippingMethod = 'Delivery Especial (Entrega Rápida)';
  const deliveryType = payload.shippingMethodId === 'retirada_balcao' ? 'retirada' : 'delivery';
  const cepClean = String(payload.shippingCep || '').replace(/\D/g, '');

  if (deliveryType === 'retirada') {
    shippingCents = 0;
    shippingMethod = 'Retirada no Balcão / Take Away';
  } else {
    const settingRow = db.prepare("SELECT value FROM store_settings WHERE key = 'free_shipping_min_cents'").get();
    const freeMin = Number(settingRow?.value || 8000);
    const quotes = calculateShippingDemo(cepClean, subtotalCents, freeMin);
    const chosen = quotes.find((q) => q.id === payload.shippingMethodId) || quotes[0];
    shippingCents = chosen.price_cents;
    shippingMethod = chosen.name;
  }

  const totalCents = Math.max(0, subtotalCents - discountCents + shippingCents);
  const orderCode = `LMG-${crypto.randomInt(100000, 999999)}`;
  const cleanSiteUrl = String(siteUrl || 'http://localhost:3090').replace(/\/+$/, '');

  // URL de rastreamento do cliente
  const trackingUrl = `${cleanSiteUrl}/rastreio/${orderCode}`;
  const demoQrUrl = `${cleanSiteUrl}/demo/pagamento/${orderCode}`;
  const qrDataUrl = await QRCode.toDataURL(trackingUrl, {
    width: 280,
    margin: 2,
    color: { dark: '#18181b', light: '#ffffff' }
  });

  const paymentMethod = ['pix_demo', 'cartao_demo', 'dinheiro_demo'].includes(payload.paymentMethod)
    ? payload.paymentMethod
    : 'pix_demo';

  const initialStatus = 'recebido';
  const now = Date.now();
  const customerNotes = sanitizeText(payload.notes || '', FIELD_LIMITS.NOTES);

  const info = db.prepare(`
    INSERT INTO orders (
      order_code, is_demo, customer_name, customer_email, customer_phone, customer_cpf,
      shipping_cep, shipping_address, shipping_method, shipping_cents,
      delivery_type, estimated_prep_minutes, notes,
      coupon_code, discount_cents, subtotal_cents, total_cents,
      payment_method, payment_status, order_status, demo_qr_url, tracking_code, unified_contact_id,
      created_at, updated_at
    ) VALUES (?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    orderCode,
    sanitizeText(payload.customerName || 'Cliente Gastrô', FIELD_LIMITS.NAME),
    sanitizeText(payload.customerEmail || 'cliente@lojamodelo.com.br', FIELD_LIMITS.EMAIL),
    sanitizeText(payload.customerPhone || '', FIELD_LIMITS.PHONE),
    sanitizeText(payload.customerCpf || '000.000.000-00', 20),
    cepClean.slice(0, 8),
    sanitizeText(payload.shippingAddress || 'Endereço de Entrega (Demonstração)', FIELD_LIMITS.ADDRESS),
    shippingMethod,
    shippingCents,
    deliveryType,
    maxPrepTime,
    customerNotes,
    couponCode,
    discountCents,
    subtotalCents,
    totalCents,
    paymentMethod,
    paymentMethod === 'cartao_demo' ? 'demo_simulado_aprovado' : 'demo_aguardando',
    initialStatus,
    demoQrUrl,
    orderCode,
    payload.unifiedContactId ? Number(payload.unifiedContactId) : null,
    now,
    now
  );

  const orderId = Number(info.lastInsertRowid);

  // Insere itens do pedido com as opções de customização gastronômicas
  const insertItem = db.prepare(`
    INSERT INTO order_items (order_id, product_id, sku, name, unit_price_cents, quantity, selected_options, image_url)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const it of resolvedItems) {
    insertItem.run(
      orderId,
      it.product_id,
      it.sku,
      it.name,
      it.unit_price_cents,
      it.quantity,
      it.selected_options || '',
      it.image_url
    );
  }

  // Primeiro registro no histórico do pedido
  db.prepare(`
    INSERT INTO order_status_history (order_id, status, notes, updated_by, created_at)
    VALUES (?, 'recebido', 'Pedido registrado na cozinha e aguardando confirmação do Chef.', 'Sistema', ?)
  `).run(orderId, now);

  return {
    id: orderId,
    order_code: orderCode,
    is_demo: true,
    subtotal_cents: subtotalCents,
    discount_cents: discountCents,
    shipping_cents: shippingCents,
    total_cents: totalCents,
    shipping_method: shippingMethod,
    delivery_type: deliveryType,
    estimated_prep_minutes: maxPrepTime,
    notes: customerNotes,
    payment_method: paymentMethod,
    payment_status: paymentMethod === 'cartao_demo' ? 'demo_simulado_aprovado' : 'demo_aguardando',
    order_status: initialStatus,
    demo_qr_url: demoQrUrl,
    tracking_url: trackingUrl,
    qr_data_url: qrDataUrl,
    items: resolvedItems
  };
}
