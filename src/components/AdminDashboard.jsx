import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  Bot,
  Boxes,
  CheckCircle2,
  ChefHat,
  Clock,
  DollarSign,
  Download,
  Edit3,
  ExternalLink,
  Flame,
  Globe,
  Image as ImageIcon,
  Instagram,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  Plus,
  Send,
  Settings,
  Share2,
  ShoppingBag,
  Sparkles,
  Tag,
  Trash2,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
  Utensils,
  Video,
  X
} from 'lucide-react';
import { apiRequest, formatCurrency } from '../lib/api.js';
import { FIELD_LIMITS } from '../lib/limits.js';
import { SocialbotPanel } from './SocialbotPanel.jsx';

function centsFromReaisInput(val) {
  const num = Number.parseFloat(String(val || '0').replace(',', '.'));
  return Number.isFinite(num) ? Math.round(num * 100) : 0;
}

function reaisFromCents(cents) {
  return (Number(cents || 0) / 100).toFixed(2);
}

const HIERARCHY_OPTIONS = [
  { value: 'admin', label: '1. Administrador Geral (Acesso Total)' },
  { value: 'gerencia_1', label: '2. Gerência 1 — Operações & Geral' },
  { value: 'gerencia_2', label: '3. Gerência 2 — Cozinha & Produção (Chef)' },
  { value: 'gerencia_3', label: '4. Gerência 3 — Atendimento & Marketing' },
  { value: 'gerencia_4', label: '5. Gerência 4 — Salão & Delivery' },
  { value: 'funcionario', label: '6. Funcionário — Balcão & Cozinha' },
  { value: 'cliente', label: '7. Cliente Final' }
];

const BANNER_SLOT_OPTIONS = [
  { value: 'hero_top', label: 'Slot 1: Carrossel Destaques do Mês (Topo)', desc: 'Slides com bolinhas no topo do cardápio (novidades, combos e cupons).' },
  { value: 'promo_strip', label: 'Slot 2: Faixa Promocional', desc: 'Mensagem rápida de oferta especial ou entrega grátis.' },
  { value: 'video_showcase', label: 'Slot 3: Vitrine de Vídeo da Cozinha', desc: 'Vídeo institucional ou bastidores (YouTube, Vimeo ou MP4).' },
  { value: 'footer_callout', label: 'Slot 4: Chamada VIP de Rodapé', desc: 'Card final para pedidos WhatsApp ou clube de fidelidade.' }
];

const ADMIN_NAV_GROUPS = [
  {
    group: 'Operação',
    items: [
      { id: 'overview', label: 'Visão Geral & Turnos', icon: LayoutDashboard },
      { id: 'kds', label: 'Cozinha (KDS)', icon: ChefHat },
      { id: 'orders', label: 'Pedidos & Entregas', icon: ShoppingBag }
    ]
  },
  {
    group: 'Catálogo & Estoque',
    items: [
      { id: 'products', label: 'Cardápio & Turnos', icon: Utensils },
      { id: 'inventory', label: 'Estoque & Insumos', icon: Boxes },
      { id: 'coupons', label: 'Cupons de Desconto', icon: Tag }
    ]
  },
  {
    group: 'Contabilidade & CRM',
    items: [
      { id: 'finance', label: 'Contabilidade & DRE', icon: DollarSign },
      { id: 'crm', label: 'Ranking & Clientes', icon: Award }
    ]
  },
  {
    group: 'Marketing & Canais',
    items: [
      { id: 'banners', label: 'Banners & Vídeos', icon: ImageIcon },
      { id: 'socialbot', label: 'Comandos Socialbot', icon: Bot },
      { id: 'social', label: 'Redes Sociais (Meta)', icon: Instagram },
      { id: 'chat', label: 'Atendimento Unificado', icon: MessageCircle }
    ]
  },
  {
    group: 'Gestão',
    items: [
      { id: 'users', label: 'Hierarquia & Equipe', icon: Users },
      { id: 'settings', label: 'Configurações & Horários', icon: Settings }
    ]
  }
];

const ALL_NAV_ITEMS = ADMIN_NAV_GROUPS.flatMap((g) => g.items);

export function AdminDashboard({ onNavigate, authUser = null, onAuthChange }) {
  const [user, setUser] = useState(authUser);
  const [checking, setChecking] = useState(!authUser);
  const [email, setEmail] = useState('Contateste@gmail.com');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  const [tab, setTab] = useState('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mealFilter, setMealFilter] = useState('todos');

  const [overview, setOverview] = useState(null);
  const [finance, setFinance] = useState(null);
  const [kdsOrders, setKdsOrders] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [selectedContact, setSelectedContact] = useState(null);
  const [convMessages, setConvMessages] = useState([]);
  const [replyText, setReplyText] = useState('');

  // Modal / Form Prato
  const [showProdForm, setShowProdForm] = useState(false);
  const [editingProdId, setEditingProdId] = useState(null);
  const [prodForm, setProdForm] = useState({
    name: '',
    sku: '',
    brand: 'Cozinha Artesanal',
    category_slug: 'burgers',
    price: '',
    original_price: '',
    cost: '',
    stock: '30',
    prep_time_minutes: '20',
    portion_size: 'Individual (400g)',
    ingredients: '',
    dietary_tags: 'Artesanal, Favorito do Chef',
    image_url: '',
    video_url: '',
    meal_period: 'ambos',
    short_description: '',
    featured: true
  });
  const [newCategoryName, setNewCategoryName] = useState('');

  // Cupons, Estoque & Contabilidade
  const [couponForm, setCouponForm] = useState({ code: '', discount_type: 'percent', discount_value: '10', min_order: '40.00' });
  const [invForm, setInvForm] = useState({ productId: '', type: 'entrada', quantity: '10', unitCost: '', reason: 'Reposição de insumos' });
  const [txForm, setTxForm] = useState({ type: 'despesa', category: 'Insumos / Mercado', description: '', amount: '', payment_method: 'pix' });

  // Modal / Form Banner
  const [showBannerForm, setShowBannerForm] = useState(false);
  const [editingBannerId, setEditingBannerId] = useState(null);
  const [bannerForm, setBannerForm] = useState({
    slot: 'hero_top',
    title: '',
    subtitle: '',
    media_type: 'image',
    media_url: '',
    link_url: '#promocoes',
    button_text: 'Ver Oferta',
    badge_text: 'Destaque',
    active: true,
    sort_order: '1'
  });

  // Meta / Redes Sociais
  const [socialConfig, setSocialConfig] = useState({
    meta_app_id: '',
    meta_app_secret: '',
    meta_access_token: '',
    meta_ig_account_id: '',
    meta_fb_page_id: ''
  });
  const [socialPostForm, setSocialPostForm] = useState({
    platforms: ['instagram', 'facebook'],
    caption: 'Conheça nosso prato especial feito na hora com ingredientes selecionados! 🍕🍔 Peça direto pelo site.',
    media_url: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80'
  });
  const [publishingSocial, setPublishingSocial] = useState(false);
  const [socialPosts, setSocialPosts] = useState([]);
  const [socialConnected, setSocialConnected] = useState(false);
  const [socialTestResult, setSocialTestResult] = useState('');
  const [testingSocial, setTestingSocial] = useState(false);

  // IA Operária (Chatbot Maria — Pool de Menor Uso)
  const [aiStatus, setAiStatus] = useState(null);
  const [aiForm, setAiForm] = useState({
    enabled: true,
    provider: 'auto',
    model: 'openai-fast',
    baseUrl: '',
    apiKey: '',
    persona: ''
  });
  const [testingAi, setTestingAi] = useState(false);
  const [aiTestResult, setAiTestResult] = useState(null);

  // Hierarquia / Usuários
  const [userForm, setUserForm] = useState({ name: '', email: '', phone: '', role: 'funcionario', password: '' });
  const [userFormError, setUserFormError] = useState('');

  // Configurações Gerais & Horários Almoço/Jantar + Google Login
  const [settingsForm, setSettingsForm] = useState({
    store_name: '',
    store_tagline: '',
    whatsapp_number: '',
    instagram_handle: '',
    free_shipping_min: '80.00',
    prep_time_avg: '20-30 min',
    delivery_fee: '7.90',
    opening_hours: 'Seg a Dom: 11h30 às 23h30',
    store_address: 'Av. das Delícias, 1500 — Polo Gastronômico',
    google_client_id: '',
    lunch_start_hour: '06:00',
    lunch_end_hour: '16:59',
    dinner_start_hour: '17:00',
    dinner_end_hour: '05:59',
    active_mode_override: 'auto'
  });

  const [feedbackMsg, setFeedbackMsg] = useState('');

  useEffect(() => {
    apiRequest('/api/auth/me')
      .then((res) => {
        setUser(res.user);
        onAuthChange?.(res.user || null);
        if (res.user && res.user.role !== 'cliente') loadAllData();
      })
      .finally(() => setChecking(false));
  }, []);

  useEffect(() => {
    if (!user || user.role === 'cliente' || tab !== 'kds') return;
    const interval = setInterval(() => {
      apiRequest('/api/admin/kds/orders').then((res) => {
        if (res.orders) setKdsOrders(res.orders);
      }).catch(() => {});
    }, 7000);
    return () => clearInterval(interval);
  }, [user, tab]);

  async function loadAllData() {
    try {
      const [ov, fin, kds, conv, social, ai] = await Promise.all([
        apiRequest('/api/admin/overview'),
        apiRequest('/api/admin/finance/dashboard').catch(() => null),
        apiRequest('/api/admin/kds/orders').catch(() => ({ orders: [] })),
        apiRequest('/api/admin/conversations').catch(() => ({ contacts: [] })),
        apiRequest('/api/admin/social/config').catch(() => ({ config: {}, recentPosts: [] })),
        apiRequest('/api/admin/ai-worker/status').catch(() => null)
      ]);

      setOverview(ov);
      setFinance(fin);
      setKdsOrders(kds.orders || []);
      setContacts(conv.contacts || []);
      setSocialPosts(social.recentPosts || []);
      setSocialConnected(Boolean(social.config?.meta_connected));

      if (ai) {
        setAiStatus(ai);
        setAiForm({
          enabled: ai.enabled !== false,
          provider: ai.provider || 'auto',
          model: ai.model || 'openai-fast',
          baseUrl: ai.baseUrl || '',
          apiKey: '',
          persona: ai.persona || ''
        });
      }

      if (social.config) {
        setSocialConfig((prev) => ({
          ...prev,
          meta_app_id: social.config.meta_app_id || '',
          meta_ig_account_id: social.config.meta_ig_account_id || '',
          meta_fb_page_id: social.config.meta_fb_page_id || ''
        }));
      }

      if (ov.settings) {
        setSettingsForm({
          store_name: ov.settings.store_name || '',
          store_tagline: ov.settings.store_tagline || '',
          whatsapp_number: ov.settings.whatsapp_number || '',
          instagram_handle: ov.settings.instagram_handle || '',
          free_shipping_min: reaisFromCents(ov.settings.free_shipping_min_cents || 8000),
          prep_time_avg: ov.settings.prep_time_avg || '20-30 min',
          delivery_fee: reaisFromCents(ov.settings.delivery_fee_cents || 790),
          opening_hours: ov.settings.opening_hours || 'Seg a Dom: 11h30 às 23h30',
          store_address: ov.settings.store_address || 'Av. das Delícias, 1500',
          google_client_id: ov.settings.google_client_id || '',
          lunch_start_hour: ov.settings.lunch_start_hour || '06:00',
          lunch_end_hour: ov.settings.lunch_end_hour || '16:59',
          dinner_start_hour: ov.settings.dinner_start_hour || '17:00',
          dinner_end_hour: ov.settings.dinner_end_hour || '05:59',
          active_mode_override: ov.settings.active_mode_override || 'auto'
        });
      }

      if (ov.products?.[0]) {
        setInvForm((f) => (f.productId ? f : { ...f, productId: String(ov.products[0].id) }));
      }
    } catch (err) {
      notify('Erro ao carregar dados: ' + err.message);
    }
  }

  function notify(msg) {
    setFeedbackMsg(msg);
    setTimeout(() => setFeedbackMsg(''), 4000);
  }

  function switchTab(nextTab) {
    setTab(nextTab);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleLogin(e) {
    e.preventDefault();
    setLoginError('');
    try {
      const res = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });
      setUser(res.user);
      onAuthChange?.(res.user);
      if (res.user?.role === 'cliente') {
        setLoginError('Esta conta tem perfil Cliente. Entre com uma conta de Administrador, Gerência ou Funcionário.');
        return;
      }
      loadAllData();
    } catch (err) {
      setLoginError(err.message || 'Falha no login.');
    }
  }

  async function handleLogout() {
    await apiRequest('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setUser(null);
    onAuthChange?.(null);
  }

  // ===== KDS =====
  async function handleAdvanceStage(orderId) {
    try {
      const res = await apiRequest(`/api/admin/orders/${orderId}/advance-stage`, {
        method: 'POST',
        body: JSON.stringify({})
      });
      notify(`Pedido #${res.order.order_code} avançado para "${res.nextStage.label}"!`);
      const kds = await apiRequest('/api/admin/kds/orders');
      setKdsOrders(kds.orders || []);
      if (overview?.orders) {
        setOverview((prev) => ({
          ...prev,
          orders: prev.orders.map((o) => (o.id === orderId ? res.order : o))
        }));
      }
    } catch (err) {
      notify('Erro ao avançar etapa: ' + err.message);
    }
  }

  // ===== Chat Handover =====
  async function handleTakeover(contactId) {
    try {
      const res = await apiRequest(`/api/admin/conversations/${contactId}/takeover`, { method: 'POST' });
      setSelectedContact(res.contact);
      setConvMessages(res.messages || []);
      notify('Você assumiu o atendimento! Mensagem de transição enviada.');
      const conv = await apiRequest('/api/admin/conversations');
      setContacts(conv.contacts || []);
    } catch (err) {
      notify('Erro ao assumir atendimento: ' + err.message);
    }
  }

  async function handleResumeBot(contactId) {
    try {
      const res = await apiRequest(`/api/admin/conversations/${contactId}/resume-bot`, { method: 'POST' });
      setSelectedContact(res.contact);
      setConvMessages(res.messages || []);
      notify('Atendimento devolvido para a IA Maria!');
      const conv = await apiRequest('/api/admin/conversations');
      setContacts(conv.contacts || []);
    } catch (err) {
      notify('Erro: ' + err.message);
    }
  }

  async function handleSendReply(e) {
    e.preventDefault();
    if (!selectedContact || !replyText.trim()) return;
    try {
      await apiRequest(`/api/admin/conversations/${selectedContact.id}/reply`, {
        method: 'POST',
        body: JSON.stringify({ message: replyText.trim() })
      });
      setReplyText('');
      const msgs = await apiRequest(`/api/admin/conversations/${selectedContact.id}`);
      setConvMessages(msgs.messages || []);
      notify('Mensagem enviada!');
    } catch (err) {
      notify('Erro ao responder: ' + err.message);
    }
  }

  // ===== Banners =====
  async function handleSaveBanner(e) {
    e.preventDefault();
    try {
      if (editingBannerId) {
        await apiRequest(`/api/admin/banners/${editingBannerId}`, { method: 'PATCH', body: JSON.stringify(bannerForm) });
        notify('Banner atualizado!');
      } else {
        await apiRequest('/api/admin/banners', { method: 'POST', body: JSON.stringify(bannerForm) });
        notify('Novo banner publicado no slot!');
      }
      setShowBannerForm(false);
      setEditingBannerId(null);
      loadAllData();
    } catch (err) {
      notify('Erro ao salvar banner: ' + err.message);
    }
  }

  async function handleDeleteBanner(id) {
    if (!confirm('Remover este banner?')) return;
    await apiRequest(`/api/admin/banners/${id}`, { method: 'DELETE' });
    notify('Banner excluído.');
    loadAllData();
  }

  // ===== Produtos & Categorias =====
  async function handleSaveProduct(e) {
    e.preventDefault();
    try {
      const tagsArray = prodForm.dietary_tags.split(',').map((t) => t.trim()).filter(Boolean);
      const payload = {
        name: prodForm.name,
        sku: prodForm.sku,
        brand: prodForm.brand,
        category_slug: prodForm.category_slug,
        price_cents: centsFromReaisInput(prodForm.price),
        original_price_cents: centsFromReaisInput(prodForm.original_price),
        cost_cents: centsFromReaisInput(prodForm.cost),
        stock: Number.parseInt(prodForm.stock, 10) || 30,
        prep_time_minutes: Number.parseInt(prodForm.prep_time_minutes, 10) || 20,
        portion_size: prodForm.portion_size,
        ingredients: prodForm.ingredients,
        dietary_tags: tagsArray,
        image_url: prodForm.image_url,
        video_url: prodForm.video_url || '',
        meal_period: prodForm.meal_period || 'ambos',
        short_description: prodForm.short_description,
        featured: prodForm.featured
      };
      if (editingProdId) {
        await apiRequest(`/api/admin/products/${editingProdId}`, { method: 'PATCH', body: JSON.stringify(payload) });
        notify('Prato atualizado!');
      } else {
        await apiRequest('/api/admin/products', { method: 'POST', body: JSON.stringify(payload) });
        notify('Novo prato cadastrado!');
      }
      setShowProdForm(false);
      setEditingProdId(null);
      loadAllData();
    } catch (err) {
      notify('Erro ao salvar prato: ' + err.message);
    }
  }

  async function handleDeleteProduct(id) {
    if (!confirm('Excluir este prato do cardápio?')) return;
    await apiRequest(`/api/admin/products/${id}`, { method: 'DELETE' });
    notify('Prato removido.');
    loadAllData();
  }

  async function handleAddCategory(e) {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    try {
      await apiRequest('/api/admin/categories', { method: 'POST', body: JSON.stringify({ name: newCategoryName.trim() }) });
      setNewCategoryName('');
      notify('Categoria adicionada!');
      loadAllData();
    } catch (err) {
      notify('Erro: ' + err.message);
    }
  }

  // ===== Cupons, Estoque & Contabilidade =====
  async function handleSaveCoupon(e) {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/coupons', {
        method: 'POST',
        body: JSON.stringify({
          code: couponForm.code,
          discount_type: couponForm.discount_type,
          discount_value: Number(couponForm.discount_value) || 10,
          min_order_cents: centsFromReaisInput(couponForm.min_order)
        })
      });
      setCouponForm({ code: '', discount_type: 'percent', discount_value: '10', min_order: '40.00' });
      notify('Cupom salvo!');
      loadAllData();
    } catch (err) {
      notify('Erro: ' + err.message);
    }
  }

  async function handleDeleteCoupon(id) {
    await apiRequest(`/api/admin/coupons/${id}`, { method: 'DELETE' });
    notify('Cupom excluído.');
    loadAllData();
  }

  async function handleInventoryMove(e) {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/finance/inventory-move', {
        method: 'POST',
        body: JSON.stringify({
          productId: Number(invForm.productId),
          type: invForm.type,
          quantity: Number(invForm.quantity) || 1,
          unitCostCents: centsFromReaisInput(invForm.unitCost),
          reason: invForm.reason
        })
      });
      notify('Movimentação de estoque registrada!');
      loadAllData();
    } catch (err) {
      notify('Erro no estoque: ' + err.message);
    }
  }

  async function handleAddTransaction(e) {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/finance/transactions', {
        method: 'POST',
        body: JSON.stringify({
          type: txForm.type,
          category: txForm.category,
          description: txForm.description,
          amount_cents: centsFromReaisInput(txForm.amount),
          payment_method: txForm.payment_method
        })
      });
      setTxForm({ type: 'despesa', category: 'Insumos / Mercado', description: '', amount: '', payment_method: 'pix' });
      notify('Lançamento contábil salvo!');
      loadAllData();
    } catch (err) {
      notify('Erro no lançamento: ' + err.message);
    }
  }

  async function handleDeleteTransaction(id) {
    await apiRequest(`/api/admin/finance/transactions/${id}`, { method: 'DELETE' });
    notify('Lançamento removido.');
    loadAllData();
  }

  // ===== Redes Sociais Meta =====
  async function handleSaveSocialConfig(e) {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/social/config', { method: 'POST', body: JSON.stringify(socialConfig) });
      notify('Credenciais Meta salvas!');
    } catch (err) {
      notify('Erro: ' + err.message);
    }
  }

  async function handlePublishSocial(e) {
    e.preventDefault();
    setPublishingSocial(true);
    try {
      const res = await apiRequest('/api/admin/social/publish', { method: 'POST', body: JSON.stringify(socialPostForm) });
      notify(res.message);
      const updated = await apiRequest('/api/admin/social/config');
      setSocialPosts(updated.recentPosts || []);
    } catch (err) {
      notify('Falha: ' + err.message);
    } finally {
      setPublishingSocial(false);
    }
  }

  // ===== Equipe & Hierarquia =====
  async function handleCreateUser(e) {
    e.preventDefault();
    setUserFormError('');
    try {
      await apiRequest('/api/admin/users', { method: 'POST', body: JSON.stringify(userForm) });
      notify(`Usuário ${userForm.name} criado!`);
      setUserForm({ name: '', email: '', phone: '', role: 'funcionario', password: '' });
      loadAllData();
    } catch (err) {
      setUserFormError(err.message);
    }
  }

  async function handleChangeUserRole(userId, newRole) {
    try {
      await apiRequest(`/api/admin/users/${userId}/role`, { method: 'PATCH', body: JSON.stringify({ role: newRole }) });
      notify('Perfil atualizado!');
      loadAllData();
    } catch (err) {
      notify('Erro: ' + err.message);
    }
  }

  async function handleToggleUserActive(userId) {
    try {
      await apiRequest(`/api/admin/users/${userId}/active`, { method: 'PATCH' });
      notify('Status do colaborador atualizado!');
      loadAllData();
    } catch (err) {
      notify('Erro: ' + err.message);
    }
  }

  async function handleSaveAiConfig(e) {
    e?.preventDefault();
    try {
      const res = await apiRequest('/api/admin/ai-worker/config', {
        method: 'PUT',
        body: JSON.stringify(aiForm)
      });
      setAiStatus(res);
      setAiForm((f) => ({ ...f, apiKey: '' }));
      notify(res.message || 'IA operária atualizada!');
    } catch (err) {
      notify('Erro IA: ' + err.message);
    }
  }

  async function handleTestAiWorker() {
    setTestingAi(true);
    setAiTestResult(null);
    try {
      const res = await apiRequest('/api/admin/ai-worker/test', {
        method: 'POST',
        body: JSON.stringify({ message: 'Olá Maria! Quais pratos você recomenda para hoje e qual cupom está ativo?' })
      });
      setAiTestResult(res);
      if (res.status) setAiStatus(res.status);
      notify(`Teste respondido por ${res.workerLabel}!`);
    } catch (err) {
      notify('Erro ao testar IA: ' + err.message);
    } finally {
      setTestingAi(false);
    }
  }

  async function handleTestSocialConnection() {
    setTestingSocial(true);
    setSocialTestResult('');
    try {
      const res = await apiRequest('/api/admin/social/test-connection', { method: 'POST' });
      setSocialConnected(Boolean(res.connected));
      setSocialTestResult(res.message || 'Verificação concluída.');
      notify(res.message || 'Conexão verificada!');
    } catch (err) {
      setSocialTestResult(err.message || 'Falha ao validar conexão Meta.');
      notify('Aviso Meta: ' + err.message);
    } finally {
      setTestingSocial(false);
    }
  }

  // ===== Configurações =====
  async function handleSaveSettings(e, overridePatch = null) {
    e?.preventDefault();
    try {
      const merged = overridePatch ? { ...settingsForm, ...overridePatch } : settingsForm;
      await apiRequest('/api/admin/settings', {
        method: 'PATCH',
        body: JSON.stringify({
          store_name: merged.store_name,
          store_tagline: merged.store_tagline,
          whatsapp_number: merged.whatsapp_number,
          instagram_handle: merged.instagram_handle,
          free_shipping_min_cents: centsFromReaisInput(merged.free_shipping_min),
          prep_time_avg: merged.prep_time_avg,
          delivery_fee_cents: centsFromReaisInput(merged.delivery_fee),
          opening_hours: merged.opening_hours,
          store_address: merged.store_address,
          google_client_id: merged.google_client_id,
          lunch_start_hour: merged.lunch_start_hour,
          lunch_end_hour: merged.lunch_end_hour,
          dinner_start_hour: merged.dinner_start_hour,
          dinner_end_hour: merged.dinner_end_hour,
          active_mode_override: merged.active_mode_override
        })
      });
      if (overridePatch) setSettingsForm(merged);
      notify('Configurações e turnos atualizados!');
    } catch (err) {
      notify('Erro ao salvar: ' + err.message);
    }
  }

  // ========================================================
  // LOADING & TELA DE LOGIN CLEAN (PC & MOBILE)
  // ========================================================
  if (checking) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-[#5A5D64]">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#5E3B1E] border-t-transparent" />
        <p className="mt-3 text-xs font-semibold">Carregando área administrativa...</p>
      </div>
    );
  }

  if (!user || user.role === 'cliente') {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-3xl border border-[#CFCAC0] bg-[#FAF8F5] p-7 sm:p-8 shadow-2xl space-y-6 text-[#26272B]">
          <div className="text-center space-y-2">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#5E3B1E] to-[#3A2416] text-[#F5EDE2] shadow-lg ring-2 ring-[#DFB98B]/40">
              <ChefHat className="h-7 w-7" />
            </div>
            <h1 className="font-display text-2xl font-bold text-[#2A2018]">Área Administrativa</h1>
            <p className="text-xs text-[#5A5D64]">
              Contabilidade, KDS da Cozinha, Estoque, Cardápio, Socialbot e Atendimento
            </p>
          </div>

          {loginError && (
            <div className="rounded-2xl border border-red-300 bg-red-50 p-3 text-xs text-red-800 font-semibold">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-[#5A5D64]">E-mail</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-2xl border border-[#CBC5BA] bg-white px-4 py-2.5 text-xs text-[#26272B] focus:border-[#7A5130] focus:outline-none"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-[#5A5D64]">Senha</label>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-2xl border border-[#CBC5BA] bg-white px-4 py-2.5 text-xs text-[#26272B] focus:border-[#7A5130] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-2xl bg-gradient-to-r from-[#5E3B1E] to-[#3A2416] py-3.5 text-xs font-extrabold text-white shadow-lg hover:opacity-95 transition cursor-pointer"
            >
              Entrar no Painel
            </button>
          </form>

          <div className="rounded-2xl border border-[#DDD7CC] bg-[#F2EFE9] p-3.5 text-[11px] text-[#555860] space-y-1">
            <div className="font-bold text-[#6E4427]">Contas de teste:</div>
            <div>• <strong>Admin Geral:</strong> Contateste@gmail.com / oquartodasideias</div>
            <div>• <strong>Chef Cozinha (KDS):</strong> chefcarmelo@lojamodelo.com.br / Cozinha@2026!</div>
            <div>• <strong>Funcionário:</strong> funcionario1@lojamodelo.com.br / Equipe@2026!</div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-bold text-[#5E3B1E] hover:underline cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar para a Vitrine Pública
          </button>
        </div>
      </div>
    );
  }

  const currentTabMeta = ALL_NAV_ITEMS.find((i) => i.id === tab) || ALL_NAV_ITEMS[0];
  const dre = finance?.dre || {};
  const stockVal = finance?.stockValuation || {};

  return (
    <div className="min-h-screen flex flex-col lg:flex-row text-[#26272B] overflow-x-hidden">
      {/* Toast Feedback */}
      {feedbackMsg && (
        <div className="fixed top-4 right-4 z-[60] rounded-2xl border border-[#DFB98B]/50 surface-wood-steel px-5 py-3 text-xs font-bold text-[#FAF6F0] shadow-2xl">
          {feedbackMsg}
        </div>
      )}

      {/* ========================================================
          DESKTOP ADMIN LEFT SIDEBAR (PC — CLEAN AÇO & MADEIRA)
          ======================================================== */}
      <aside className="hidden lg:flex lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:w-64 lg:flex-col border-r border-[#C9C3B8] bg-[#FAF8F5]">
        <div className="p-5 border-b border-[#DFD9CE]">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#5E3B1E] to-[#3A2416] text-[#DFB98B] shadow">
              <ChefHat className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="font-display text-base font-bold text-[#2A2018] truncate">La Bella Gestão</div>
              <div className="text-[10px] font-bold text-[#7A5130] truncate">{user.role_label || user.role}</div>
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {ADMIN_NAV_GROUPS.map((grp) => (
            <div key={grp.group} className="space-y-1">
              <div className="px-3 text-[10px] font-extrabold uppercase tracking-widest text-[#7E8087]">
                {grp.group}
              </div>
              {grp.items.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => switchTab(item.id)}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold transition cursor-pointer ${
                      active
                        ? 'bg-[#5E3B1E] text-[#FAF6F0] shadow-xs'
                        : 'text-[#45484F] hover:bg-[#EFECE5] hover:text-[#2A2018]'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                    {item.id === 'kds' && kdsOrders.length > 0 && (
                      <span className="ml-auto rounded-full bg-[#DFB98B] px-1.5 py-0.2 text-[9px] font-black text-[#26170D]">
                        {kdsOrders.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="p-4 border-t border-[#DFD9CE] space-y-2 bg-[#F4F1EB]">
          <div className="text-[11px] text-[#555860] truncate font-semibold">{user.name}</div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="rounded-xl border border-[#C6C0B5] bg-white py-2 text-[11px] font-bold text-[#3C3E44] hover:bg-[#EFECE5] cursor-pointer"
            >
              Ver Vitrine
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center justify-center gap-1 rounded-xl border border-red-200 bg-red-50 py-2 text-[11px] font-bold text-red-800 hover:bg-red-100 cursor-pointer"
            >
              <LogOut className="h-3 w-3" />
              Sair
            </button>
          </div>
        </div>
      </aside>

      {/* ========================================================
          MOBILE ADMIN TOP BAR + DRAWER DE TODOS OS MÓDULOS
          ======================================================== */}
      <header className="sticky top-0 z-40 lg:hidden flex items-center justify-between gap-2 border-b border-[#CFCAC0] bg-[#FAF8F5]/95 backdrop-blur-xl px-4 py-3 shadow-xs">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#CFCAC0] bg-white text-[#3A2416] cursor-pointer"
            aria-label="Menu Admin"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <div className="font-display text-sm font-bold text-[#2A2018] truncate">{currentTabMeta.label}</div>
            <div className="text-[10px] text-[#7A5130] font-semibold truncate">{user.name}</div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="rounded-full border border-[#C6C0B5] bg-white px-3 py-1.5 text-[11px] font-bold text-[#3C3E44]"
          >
            Vitrine
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-red-200 bg-red-50 text-red-700"
            title="Sair"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      {/* Drawer Mobile Completo com Todos os 14 Módulos */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden bg-[#1F1B18]/60 backdrop-blur-xs">
          <div className="flex h-full w-72 max-w-[85vw] flex-col bg-[#FAF8F5] shadow-2xl border-r border-[#CFCAC0]">
            <div className="flex items-center justify-between p-4 border-b border-[#DFD9CE]">
              <div className="font-display font-bold text-[#2A2018]">Módulos de Gestão</div>
              <button type="button" onClick={() => setMobileMenuOpen(false)} className="rounded-full p-1 text-[#5A5D64]">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-4">
              {ADMIN_NAV_GROUPS.map((grp) => (
                <div key={grp.group} className="space-y-1">
                  <div className="px-3 text-[10px] font-extrabold uppercase tracking-widest text-[#7E8087]">
                    {grp.group}
                  </div>
                  {grp.items.map((item) => {
                    const Icon = item.icon;
                    const active = tab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => switchTab(item.id)}
                        className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-bold ${
                          active ? 'bg-[#5E3B1E] text-white' : 'text-[#45484F] hover:bg-[#EFECE5]'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
          <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* ========================================================
          MOBILE ADMIN BOTTOM QUICK DOCK
          ======================================================== */}
      <div className="fixed bottom-3 left-3 right-3 z-40 lg:hidden pointer-events-none">
        <nav className="pointer-events-auto mx-auto flex max-w-sm items-center justify-around rounded-full border border-[#CFCAC0] bg-[#FAF8F5]/95 px-2 py-2 shadow-2xl backdrop-blur-xl">
          {[
            { id: 'overview', label: 'Geral', icon: LayoutDashboard },
            { id: 'kds', label: 'Cozinha', icon: ChefHat },
            { id: 'finance', label: 'Contab.', icon: DollarSign },
            { id: 'socialbot', label: 'Bot', icon: Bot }
          ].map((b) => {
            const Icon = b.icon;
            const active = tab === b.id;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => switchTab(b.id)}
                className={`flex flex-col items-center gap-0.5 px-2.5 py-1 text-[10px] font-bold ${
                  active ? 'text-[#5E3B1E]' : 'text-[#6B6E75]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{b.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="flex flex-col items-center gap-0.5 px-2.5 py-1 text-[10px] font-bold text-[#6B6E75]"
          >
            <Menu className="h-4 w-4" />
            <span>Mais</span>
          </button>
        </nav>
      </div>

      {/* ========================================================
          CONTEÚDO PRINCIPAL CLEAN DO ADMIN (PC + MOBILE)
          ======================================================== */}
      <main className="flex-1 lg:pl-64 pb-24 lg:pb-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-6 space-y-6">
          {/* 1. VISÃO GERAL & TURNOS */}
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="rounded-3xl border border-[#C6BBAE] surface-wood-steel brushed-sheen p-6 text-[#FAF6F0] shadow-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl font-bold text-white">Visão Geral da Operação</h1>
                  <p className="text-xs text-[#E2DAD0] mt-1">
                    Controle completo de turnos (Almoço & Jantar), cozinha, contabilidade e automações.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <a href="/?turno=almoco" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF6F0] px-4 py-2 text-xs font-extrabold text-[#5E3B1E] hover:bg-white shadow">
                    ☀️ Prévia Almoço <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <a href="/?turno=jantar" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-[#DFB98B] px-4 py-2 text-xs font-extrabold text-[#26170D] hover:bg-[#ECCBA2] shadow">
                    🌙 Prévia Jantar <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>

              <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-[#CFCAC0] bg-[#FAF8F5] p-4 shadow-xs">
                  <div className="text-[10px] font-bold uppercase text-[#6B6E75]">Receita Bruta (DRE)</div>
                  <div className="mt-1 font-mono text-xl font-extrabold text-[#2B593F]">{formatCurrency(dre.gross_revenue_cents || 0)}</div>
                </div>
                <div className="rounded-2xl border border-[#CFCAC0] bg-[#FAF8F5] p-4 shadow-xs">
                  <div className="text-[10px] font-bold uppercase text-[#6B6E75]">Lucro Líquido</div>
                  <div className="mt-1 font-mono text-xl font-extrabold text-[#6E4427]">{formatCurrency(dre.net_profit_cents || 0)}</div>
                </div>
                <div className="rounded-2xl border border-[#CFCAC0] bg-[#FAF8F5] p-4 shadow-xs">
                  <div className="text-[10px] font-bold uppercase text-[#6B6E75]">Cozinha (KDS Ativos)</div>
                  <div className="mt-1 font-mono text-xl font-extrabold text-[#2A2018]">{kdsOrders.length} pedidos</div>
                </div>
                <div className="rounded-2xl border border-[#CFCAC0] bg-[#FAF8F5] p-4 shadow-xs">
                  <div className="text-[10px] font-bold uppercase text-[#6B6E75]">Pratos por Turno</div>
                  <div className="mt-1 font-mono text-sm font-extrabold text-[#5E3B1E]">
                    ☀️ {(overview?.products || []).filter((p) => p.meal_period === 'almoco').length} · 🌙 {(overview?.products || []).filter((p) => p.meal_period === 'jantar').length} · 🔄 {(overview?.products || []).filter((p) => !p.meal_period || p.meal_period === 'ambos').length}
                  </div>
                </div>
              </div>

              <div className="rounded-3xl border border-[#CFCAC0] bg-[#FAF8F5] p-6 space-y-4 shadow-sm">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#2A2018]">Controle da Roupagem Ativa (Almoço vs Jantar)</h2>
                  <p className="text-xs text-[#5A5D64] mt-0.5">
                    Horário configurado: Almoço ({settingsForm.lunch_start_hour} às {settingsForm.lunch_end_hour}) · Jantar ({settingsForm.dinner_start_hour} às {settingsForm.dinner_end_hour}).
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: 'auto', label: '⏱️ Automático pelo Horário' },
                    { id: 'almoco', label: '☀️ Forçar Almoço' },
                    { id: 'jantar', label: '🌙 Forçar Jantar' }
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleSaveSettings(null, { active_mode_override: m.id })}
                      className={`rounded-full px-4 py-2 text-xs font-extrabold transition cursor-pointer ${
                        settingsForm.active_mode_override === m.id
                          ? 'bg-[#5E3B1E] text-white shadow'
                          : 'border border-[#CBC5BA] bg-white text-[#45484F] hover:bg-[#EFECE5]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Atalhos Rápidos */}
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { id: 'kds', title: 'Controle da Cozinha (KDS)', desc: 'Avançar pedidos em preparo ao vivo', icon: ChefHat },
                  { id: 'finance', title: 'Contabilidade & DRE', desc: 'Receitas, despesas, CMV e CSV', icon: DollarSign },
                  { id: 'inventory', title: 'Estoque & Insumos', desc: 'Entradas, saídas e alertas', icon: Boxes },
                  { id: 'socialbot', title: 'Comandos Socialbot', desc: 'Posts, Stories e Reels automáticos', icon: Bot }
                ].map((card) => {
                  const Icon = card.icon;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => switchTab(card.id)}
                      className="rounded-2xl border border-[#CFCAC0] bg-[#FAF8F5] p-4 text-left hover:border-[#8B5A2B] hover:bg-white transition shadow-xs cursor-pointer space-y-1.5"
                    >
                      <Icon className="h-5 w-5 text-[#6E4427]" />
                      <div className="text-sm font-bold text-[#2A2018]">{card.title}</div>
                      <div className="text-[11px] text-[#5A5D64]">{card.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 2. CONTROLE DA COZINHA (KDS AO VIVO) */}
          {tab === 'kds' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#2A2018] flex items-center gap-2">
                    <ChefHat className="h-6 w-6 text-[#6E4427]" />
                    Controle da Cozinha — KDS ao Vivo
                  </h2>
                  <p className="text-xs text-[#5A5D64]">Atualização automática a cada 7s. Avance o preparo com 1 toque e o cliente vê na hora.</p>
                </div>
                <span className="inline-flex items-center gap-2 rounded-full border border-emerald-700/25 bg-emerald-50 px-3.5 py-1.5 text-xs font-bold text-emerald-800">
                  <span className="h-2 w-2 rounded-full bg-emerald-600 animate-ping" />
                  {kdsOrders.length} em produção
                </span>
              </div>

              {kdsOrders.length === 0 ? (
                <div className="rounded-3xl border border-[#CFCAC0] bg-[#FAF8F5] p-14 text-center space-y-2">
                  <CheckCircle2 className="mx-auto h-11 w-11 text-emerald-600" />
                  <h3 className="text-base font-bold text-[#2A2018]">Cozinha em dia!</h3>
                  <p className="text-xs text-[#5A5D64]">Nenhum pedido pendente na fila de preparo no momento.</p>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {kdsOrders.map((o) => {
                    const stageMap = {
                      recebido: { label: 'Recebido', next: 'Confirmar Pedido', cls: 'bg-[#EFECE5] text-[#45484F]' },
                      confirmado: { label: 'Confirmado', next: 'Iniciar Preparo (No Fogo)', cls: 'bg-[#F5E9DA] text-[#754720]' },
                      em_preparo: { label: 'No Fogo', next: 'Marcar como Pronto', cls: 'bg-orange-100 text-orange-800' },
                      pronto: { label: 'Pronto na Bancada', next: 'Despachar Entrega', cls: 'bg-emerald-100 text-emerald-800' },
                      saiu_entrega: { label: 'Saiu para Entrega', next: 'Marcar como Entregue', cls: 'bg-blue-100 text-blue-800' }
                    };
                    const info = stageMap[o.order_status] || { label: o.order_status, next: 'Avançar Etapa', cls: 'bg-[#EFECE5]' };
                    return (
                      <div key={o.id} className="flex flex-col justify-between rounded-3xl border border-[#CFCAC0] bg-[#FAF8F5] p-5 shadow-md space-y-4">
                        <div className="space-y-3">
                          <div className="flex items-center justify-between border-b border-[#E3DFD7] pb-2.5">
                            <div>
                              <span className="font-mono text-sm font-extrabold text-[#6E4427]">#{o.order_code}</span>
                              <span className="ml-2 rounded-full bg-[#EFECE5] px-2 py-0.5 text-[10px] font-bold text-[#45484F]">
                                {o.delivery_type === 'retirada' ? 'Balcão' : 'Delivery'}
                              </span>
                            </div>
                            <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-[#7A5130]">
                              <Clock className="h-3.5 w-3.5" /> {o.elapsedMinutes || 0}m
                            </span>
                          </div>
                          <span className={`inline-block rounded-full px-3 py-1 text-xs font-extrabold ${info.cls}`}>
                            Etapa: {info.label}
                          </span>
                          <div className="space-y-1.5">
                            {o.items?.map((it) => (
                              <div key={it.id} className="rounded-xl border border-[#E3DFD7] bg-white p-2.5 text-xs">
                                <div className="font-bold text-[#2A2018]">{it.quantity}x {it.name}</div>
                                {it.selected_options && <div className="text-[10px] text-[#7A5130] mt-0.5">{it.selected_options}</div>}
                              </div>
                            ))}
                          </div>
                          {o.notes && (
                            <div className="rounded-xl border border-[#D7C3AA] bg-[#F5E9DA] p-2.5 text-xs text-[#5E3B1E]">
                              <strong>Obs:</strong> {o.notes}
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleAdvanceStage(o.id)}
                          className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#5E3B1E] py-3 text-xs font-extrabold text-white hover:bg-[#70462A] transition shadow cursor-pointer"
                        >
                          <Flame className="h-4 w-4 text-[#DFB98B]" />
                          {info.next}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 3. PEDIDOS & ENTREGAS */}
          {tab === 'orders' && (
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-bold text-[#2A2018]">Histórico de Pedidos</h2>
              <div className="overflow-x-auto rounded-3xl border border-[#CFCAC0] bg-[#FAF8F5] shadow-sm">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#DFD9CE] bg-[#F1EEE8] text-[10px] uppercase tracking-wider text-[#5A5D64]">
                    <tr>
                      <th className="p-3.5">Código</th>
                      <th className="p-3.5">Cliente</th>
                      <th className="p-3.5">Tipo</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5">Total</th>
                      <th className="p-3.5">Rastreio</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6E2DA]">
                    {(overview?.orders || []).map((ord) => (
                      <tr key={ord.id} className="hover:bg-white">
                        <td className="p-3.5 font-mono font-bold text-[#6E4427]">#{ord.order_code}</td>
                        <td className="p-3.5">
                          <div className="font-bold text-[#2A2018]">{ord.customer_name}</div>
                          <div className="text-[10px] text-[#6B6E75]">{ord.customer_phone || ord.customer_email}</div>
                        </td>
                        <td className="p-3.5 capitalize">{ord.delivery_type}</td>
                        <td className="p-3.5">
                          <span className="rounded-full bg-[#EFE7DC] px-2.5 py-0.5 text-[10px] font-extrabold text-[#6E4427] uppercase">
                            {ord.order_status}
                          </span>
                        </td>
                        <td className="p-3.5 font-mono font-bold text-[#2B593F]">{formatCurrency(ord.total_cents)}</td>
                        <td className="p-3.5">
                          <button
                            type="button"
                            onClick={() => onNavigate(`/rastreio/${ord.order_code}`)}
                            className="rounded-full border border-[#C6C0B5] bg-white px-3 py-1 text-[11px] font-bold text-[#3C3E44] hover:border-[#6E4427]"
                          >
                            Acompanhar
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 4. CARDÁPIO & TURNOS */}
          {tab === 'products' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#2A2018]">Cardápio & Classificação por Turno</h2>
                  <p className="text-xs text-[#5A5D64]">Defina preço, custo (CMV), tempo de preparo, vídeo para Reels e turno (Almoço / Jantar / Ambos).</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingProdId(null);
                    setProdForm({
                      name: '', sku: `SKU-${Date.now().toString().slice(-4)}`, brand: 'Cozinha Artesanal',
                      category_slug: overview?.categories?.[0]?.slug || 'burgers', price: '', original_price: '',
                      cost: '', stock: '30', prep_time_minutes: '20', portion_size: 'Individual (400g)',
                      ingredients: '', dietary_tags: 'Artesanal', image_url: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80',
                      video_url: '', meal_period: 'ambos', short_description: '', featured: true
                    });
                    setShowProdForm(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#5E3B1E] px-5 py-2.5 text-xs font-extrabold text-white hover:bg-[#70462A] shadow cursor-pointer"
                >
                  <Plus className="h-4 w-4" /> Cadastrar Prato
                </button>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border border-[#CFCAC0] bg-[#FAF8F5] p-3.5">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'todos', label: 'Todos' },
                    { id: 'almoco', label: '☀️ Almoço' },
                    { id: 'jantar', label: '🌙 Jantar' },
                    { id: 'ambos', label: '☀️🌙 Ambos' }
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setMealFilter(f.id)}
                      className={`rounded-full px-3 py-1 text-xs font-bold cursor-pointer ${
                        mealFilter === f.id ? 'bg-[#5E3B1E] text-white' : 'border border-[#CBC5BA] bg-white text-[#45484F]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <form onSubmit={handleAddCategory} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Nova categoria..."
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    className="rounded-full border border-[#CBC5BA] bg-white px-3 py-1 text-xs focus:outline-none"
                  />
                  <button type="submit" className="rounded-full bg-[#EFECE5] border border-[#C6C0B5] px-3 py-1 text-xs font-bold text-[#3C3E44] cursor-pointer">
                    + Categoria
                  </button>
                </form>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {(overview?.products || [])
                  .filter((p) => mealFilter === 'todos' || (p.meal_period || 'ambos') === mealFilter)
                  .map((p) => (
                    <div key={p.id} className="flex flex-col justify-between rounded-3xl border border-[#CFCAC0] bg-[#FAF8F5] p-4 shadow-xs space-y-3">
                      <div className="space-y-2.5">
                        <div className="aspect-16/9 overflow-hidden rounded-2xl bg-[#EFECE5]">
                          <img src={p.image_url} alt={p.name} className="h-full w-full object-cover" />
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-full bg-[#EFE7DC] px-2 py-0.5 text-[10px] font-extrabold text-[#6E4427] uppercase">{p.category_slug}</span>
                          <span className="rounded-full border border-[#CBC5BA] bg-white px-2 py-0.5 text-[10px] font-bold">
                            {p.meal_period === 'almoco' ? '☀️ Almoço' : p.meal_period === 'jantar' ? '🌙 Jantar' : '☀️🌙 Ambos'}
                          </span>
                          {p.video_url && <span className="rounded-full bg-[#F7E7EB] px-2 py-0.5 text-[10px] font-bold text-[#8B2942]">🎬 Reels</span>}
                        </div>
                        <h3 className="font-display font-bold text-base text-[#2A2018] line-clamp-1">{p.name}</h3>
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono font-extrabold text-[#2B593F]">{formatCurrency(p.price_cents)}</span>
                          <span className="text-[#6B6E75]">Est.: <strong>{p.stock}</strong> · ⏱️ {p.prep_time_minutes}m</span>
                        </div>
                      </div>
                      <div className="flex gap-2 pt-2 border-t border-[#E3DFD7]">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProdId(p.id);
                            setProdForm({
                              name: p.name, sku: p.sku, brand: p.brand || '', category_slug: p.category_slug,
                              price: reaisFromCents(p.price_cents), original_price: reaisFromCents(p.original_price_cents),
                              cost: reaisFromCents(p.cost_cents), stock: String(p.stock),
                              prep_time_minutes: String(p.prep_time_minutes || 20), portion_size: p.portion_size || '',
                              ingredients: p.ingredients || '', dietary_tags: Array.isArray(p.dietary_tags) ? p.dietary_tags.join(', ') : (p.dietary_tags || ''),
                              image_url: p.image_url || '', video_url: p.video_url || '', meal_period: p.meal_period || 'ambos',
                              short_description: p.short_description || '', featured: Boolean(p.featured)
                            });
                            setShowProdForm(true);
                          }}
                          className="flex-1 rounded-xl border border-[#C6C0B5] bg-white py-2 text-xs font-bold text-[#3C3E44] hover:bg-[#EFECE5] cursor-pointer"
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p.id)}
                          className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-red-700 hover:bg-red-100 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* 5. CONTROLE DE ESTOQUE & INSUMOS (COMPLETO) */}
          {tab === 'inventory' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#2A2018]">Controle de Estoque & Insumos</h2>
                <p className="text-xs text-[#5A5D64]">Valoração de estoque, alertas de reposição e histórico completo de entradas/saídas.</p>
              </div>

              <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-[#CFCAC0] bg-[#FAF8F5] p-4">
                  <div className="text-[10px] font-bold uppercase text-[#6B6E75]">Unidades em Estoque</div>
                  <div className="mt-1 font-mono text-xl font-extrabold text-[#2A2018]">{stockVal.total_units || 0} un.</div>
                </div>
                <div className="rounded-2xl border border-[#CFCAC0] bg-[#FAF8F5] p-4">
                  <div className="text-[10px] font-bold uppercase text-[#6B6E75]">Valor em Custo (CMV)</div>
                  <div className="mt-1 font-mono text-xl font-extrabold text-[#6E4427]">{formatCurrency(stockVal.total_cost_cents || 0)}</div>
                </div>
                <div className="rounded-2xl border border-[#CFCAC0] bg-[#FAF8F5] p-4">
                  <div className="text-[10px] font-bold uppercase text-[#6B6E75]">Potencial de Venda</div>
                  <div className="mt-1 font-mono text-xl font-extrabold text-[#2B593F]">{formatCurrency(stockVal.total_sale_cents || 0)}</div>
                </div>
                <div className="rounded-2xl border border-[#CFCAC0] bg-[#FAF8F5] p-4">
                  <div className="text-[10px] font-bold uppercase text-[#6B6E75]">Itens c/ Estoque Baixo</div>
                  <div className="mt-1 font-mono text-xl font-extrabold text-rose-700">{stockVal.low_stock_count || 0}</div>
                </div>
              </div>

              {(finance?.lowStockProducts || []).length > 0 && (
                <div className="rounded-2xl border border-amber-400/60 bg-amber-50 p-4 text-xs text-amber-950 space-y-1.5">
                  <div className="font-extrabold flex items-center gap-1.5"><AlertTriangle className="h-4 w-4 text-amber-700" /> Alerta de Estoque Baixo (≤ 5 unidades):</div>
                  <div className="flex flex-wrap gap-2">
                    {finance.lowStockProducts.map((lp) => (
                      <span key={lp.id} className="rounded-full bg-white border border-amber-300 px-2.5 py-0.5 font-bold">
                        {lp.name}: {lp.stock} un.
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid gap-6 lg:grid-cols-12">
                <form onSubmit={handleInventoryMove} className="lg:col-span-5 rounded-3xl border border-[#CFCAC0] bg-[#FAF8F5] p-6 space-y-3 shadow-xs">
                  <h3 className="font-display text-base font-bold text-[#2A2018]">Registrar Movimentação</h3>
                  <select
                    value={invForm.productId}
                    onChange={(e) => setInvForm((f) => ({ ...f, productId: e.target.value }))}
                    className="w-full rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs"
                  >
                    {(overview?.products || []).map((p) => (
                      <option key={p.id} value={p.id}>{p.name} (Atual: {p.stock} un.)</option>
                    ))}
                  </select>
                  <div className="grid grid-cols-2 gap-2">
                    <select value={invForm.type} onChange={(e) => setInvForm((f) => ({ ...f, type: e.target.value }))} className="rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs">
                      <option value="entrada">Entrada (+)</option>
                      <option value="saida">Saída (-)</option>
                      <option value="ajuste">Ajuste Exato (=)</option>
                    </select>
                    <input type="number" min="1" required value={invForm.quantity} onChange={(e) => setInvForm((f) => ({ ...f, quantity: e.target.value }))} className="rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs" placeholder="Qtd" />
                  </div>
                  <input type="text" placeholder="Custo unitário opcional (R$)" value={invForm.unitCost} onChange={(e) => setInvForm((f) => ({ ...f, unitCost: e.target.value }))} className="w-full rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs" />
                  <input type="text" placeholder="Motivo (ex: Compra fornecedor, perda)" value={invForm.reason} onChange={(e) => setInvForm((f) => ({ ...f, reason: e.target.value }))} className="w-full rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs" />
                  <button type="submit" className="w-full rounded-xl bg-[#5E3B1E] py-2.5 text-xs font-extrabold text-white hover:bg-[#70462A] cursor-pointer">
                    Salvar Movimentação
                  </button>
                </form>

                <div className="lg:col-span-7 rounded-3xl border border-[#CFCAC0] bg-[#FAF8F5] p-6 space-y-3 shadow-xs">
                  <h3 className="font-display text-base font-bold text-[#2A2018]">Histórico de Movimentações</h3>
                  {(finance?.movements || []).length === 0 ? (
                    <p className="text-xs text-[#6B6E75]">Nenhuma movimentação registrada ainda.</p>
                  ) : (
                    <div className="space-y-2 max-h-80 overflow-y-auto">
                      {finance.movements.map((m) => (
                        <div key={m.id} className="flex items-center justify-between rounded-xl border border-[#E3DFD7] bg-white p-3 text-xs">
                          <div>
                            <span className={`font-extrabold uppercase ${m.type === 'entrada' ? 'text-emerald-700' : m.type === 'saida' ? 'text-rose-700' : 'text-[#6E4427]'}`}>
                              {m.type} ({m.quantity} un.)
                            </span>
                            <span className="ml-2 font-bold text-[#2A2018]">{m.product_name}</span>
                            <div className="text-[10px] text-[#6B6E75]">{m.reason} · por {m.user_name}</div>
                          </div>
                          <span className="text-[10px] text-[#7E8087]">{new Date(m.created_at).toLocaleDateString('pt-BR')}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 6. CONTABILIDADE & DRE COMPLETO */}
          {tab === 'finance' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#2A2018]">Contabilidade & DRE Gastronômico</h2>
                  <p className="text-xs text-[#5A5D64]">Demonstrativo de Resultado, CMV, despesas por categoria, lançamentos manuais e exportação CSV.</p>
                </div>
                <a
                  href="/api/admin/finance/export.csv"
                  download
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#5E3B1E] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#70462A] shadow"
                >
                  <Download className="h-4 w-4" /> Exportar CSV Contábil
                </a>
              </div>

              <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-[#CFCAC0] bg-[#FAF8F5] p-4">
                  <div className="text-[10px] font-bold uppercase text-[#6B6E75]">Receita Bruta Total</div>
                  <div className="mt-1 font-mono text-xl font-extrabold text-[#2A2018]">{formatCurrency(dre.gross_revenue_cents || 0)}</div>
                  <div className="text-[10px] text-[#6B6E75] mt-0.5">Pedidos: {formatCurrency(dre.orders_revenue_cents || 0)}</div>
                </div>
                <div className="rounded-2xl border border-[#CFCAC0] bg-[#FAF8F5] p-4">
                  <div className="text-[10px] font-bold uppercase text-[#6B6E75]">CMV (Custo Pratos)</div>
                  <div className="mt-1 font-mono text-xl font-extrabold text-rose-700">{formatCurrency(dre.cmv_cents || 0)}</div>
                  <div className="text-[10px] text-[#6B6E75] mt-0.5">Descontos: {formatCurrency(dre.discounts_cents || 0)}</div>
                </div>
                <div className="rounded-2xl border border-[#CFCAC0] bg-[#FAF8F5] p-4">
                  <div className="text-[10px] font-bold uppercase text-[#6B6E75]">Despesas Operacionais</div>
                  <div className="mt-1 font-mono text-xl font-extrabold text-orange-700">{formatCurrency(dre.expenses_cents || 0)}</div>
                </div>
                <div className="rounded-2xl border border-[#CFCAC0] bg-[#FAF8F5] p-4">
                  <div className="text-[10px] font-bold uppercase text-[#6B6E75]">Lucro Líquido ({dre.margin_percent || 0}%)</div>
                  <div className="mt-1 font-mono text-xl font-extrabold text-[#2B593F]">{formatCurrency(dre.net_profit_cents || 0)}</div>
                </div>
              </div>

              {/* Despesas por Categoria + Lançamento */}
              <div className="grid gap-6 lg:grid-cols-12">
                <form onSubmit={handleAddTransaction} className="lg:col-span-5 rounded-3xl border border-[#CFCAC0] bg-[#FAF8F5] p-6 space-y-3 shadow-xs">
                  <h3 className="font-display text-base font-bold text-[#2A2018]">Novo Lançamento Contábil</h3>
                  <div className="grid grid-cols-2 gap-2">
                    <select value={txForm.type} onChange={(e) => setTxForm((f) => ({ ...f, type: e.target.value }))} className="rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs">
                      <option value="despesa">Despesa (-)</option>
                      <option value="receita">Receita (+)</option>
                    </select>
                    <input type="text" required placeholder="Valor (R$)" value={txForm.amount} onChange={(e) => setTxForm((f) => ({ ...f, amount: e.target.value }))} className="rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs" />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input type="text" placeholder="Categoria (Insumos, Gás, Aluguel)" value={txForm.category} onChange={(e) => setTxForm((f) => ({ ...f, category: e.target.value }))} className="rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs" />
                    <select value={txForm.payment_method} onChange={(e) => setTxForm((f) => ({ ...f, payment_method: e.target.value }))} className="rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs">
                      <option value="pix">Pix</option>
                      <option value="cartao">Cartão</option>
                      <option value="dinheiro">Dinheiro</option>
                      <option value="boleto">Boleto</option>
                    </select>
                  </div>
                  <input type="text" required placeholder="Descrição (ex: Compra de queijos artesanais)" value={txForm.description} onChange={(e) => setTxForm((f) => ({ ...f, description: e.target.value }))} className="w-full rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs" />
                  <button type="submit" className="w-full rounded-xl bg-[#5E3B1E] py-2.5 text-xs font-extrabold text-white hover:bg-[#70462A] cursor-pointer">
                    Registrar Lançamento
                  </button>
                </form>

                <div className="lg:col-span-7 rounded-3xl border border-[#CFCAC0] bg-[#FAF8F5] p-6 space-y-4 shadow-xs">
                  <h3 className="font-display text-base font-bold text-[#2A2018]">Livro Caixa & Despesas por Categoria</h3>
                  {(finance?.expensesByCategory || []).length > 0 && (
                    <div className="flex flex-wrap gap-2 pb-2 border-b border-[#E3DFD7]">
                      {finance.expensesByCategory.map((c) => (
                        <span key={c.category} className="rounded-full bg-[#EFE7DC] px-3 py-1 text-[11px] font-bold text-[#6E4427]">
                          {c.category}: {formatCurrency(c.total_cents)}
                        </span>
                      ))}
                    </div>
                  )}
                  {(finance?.transactions || []).length === 0 ? (
                    <p className="text-xs text-[#6B6E75]">Nenhum lançamento manual registrado.</p>
                  ) : (
                    <div className="space-y-2 max-h-72 overflow-y-auto">
                      {finance.transactions.map((tx) => (
                        <div key={tx.id} className="flex items-center justify-between rounded-xl border border-[#E3DFD7] bg-white px-3.5 py-2.5 text-xs">
                          <div>
                            <span className={`font-mono font-extrabold ${tx.type === 'receita' ? 'text-emerald-700' : 'text-rose-700'}`}>
                              {tx.type === 'receita' ? '+' : '-'}{formatCurrency(tx.amount_cents)}
                            </span>
                            <span className="ml-2 font-bold text-[#2A2018]">{tx.description}</span>
                            <span className="ml-2 text-[10px] text-[#6B6E75]">({tx.category} · {tx.payment_method})</span>
                          </div>
                          <button type="button" onClick={() => handleDeleteTransaction(tx.id)} className="text-red-700 hover:text-red-900 cursor-pointer">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 7. RANKING DE PRATOS & CRM DE CLIENTES */}
          {tab === 'crm' && (
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-3xl border border-[#CFCAC0] bg-[#FAF8F5] p-6 space-y-4 shadow-xs">
                <h3 className="font-display text-lg font-bold text-[#2A2018]">🏆 Pratos Mais Vendidos</h3>
                {(finance?.productRanking || []).length === 0 ? (
                  <p className="text-xs text-[#6B6E75]">Faça pedidos na vitrine para alimentar o ranking em tempo real.</p>
                ) : (
                  <div className="space-y-2.5">
                    {finance.productRanking.map((r, i) => (
                      <div key={r.product_id || i} className="flex items-center justify-between rounded-2xl border border-[#E3DFD7] bg-white p-3 text-xs">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#EFE7DC] font-mono font-black text-[#6E4427]">#{i + 1}</span>
                          <div className="min-w-0">
                            <div className="font-bold text-[#2A2018] truncate">{r.name}</div>
                            <div className="text-[10px] text-[#6B6E75]">{r.units_sold} vendidos · {r.orders_count} pedido(s)</div>
                          </div>
                        </div>
                        <span className="font-mono font-extrabold text-[#2B593F] shrink-0">{formatCurrency(r.revenue_cents)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-3xl border border-[#CFCAC0] bg-[#FAF8F5] p-6 space-y-4 shadow-xs">
                <h3 className="font-display text-lg font-bold text-[#2A2018]">👥 CRM — Clientes Frequentes</h3>
                {(finance?.customerPurchases || []).length === 0 ? (
                  <p className="text-xs text-[#6B6E75]">Os clientes que fizerem pedidos aparecerão aqui automaticamente.</p>
                ) : (
                  <div className="space-y-2.5">
                    {finance.customerPurchases.map((c) => (
                      <div key={c.customer_email} className="flex items-center justify-between rounded-2xl border border-[#E3DFD7] bg-white p-3 text-xs">
                        <div className="min-w-0">
                          <div className="font-bold text-[#2A2018] truncate">{c.customer_name}</div>
                          <div className="text-[10px] text-[#6B6E75] truncate">{c.customer_email} {c.customer_phone ? `· ${c.customer_phone}` : ''}</div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-mono font-extrabold text-[#2B593F]">{formatCurrency(c.total_spent_cents)}</div>
                          <div className="text-[10px] text-[#6B6E75]">{c.orders_count} pedido(s)</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 8. CUPONS */}
          {tab === 'coupons' && (
            <div className="rounded-3xl border border-[#CFCAC0] bg-[#FAF8F5] p-6 space-y-5 shadow-xs max-w-3xl">
              <h2 className="font-display text-xl font-bold text-[#2A2018]">🏷️ Cupons de Desconto</h2>
              <form onSubmit={handleSaveCoupon} className="grid gap-3 sm:grid-cols-2">
                <input type="text" required placeholder="Código (ex: ALMOCO15)" value={couponForm.code} onChange={(e) => setCouponForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))} className="rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs font-mono uppercase" />
                <select value={couponForm.discount_type} onChange={(e) => setCouponForm((f) => ({ ...f, discount_type: e.target.value }))} className="rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs">
                  <option value="percent">Percentual (%)</option>
                  <option value="fixed">Valor Fixo (centavos)</option>
                </select>
                <input type="number" required placeholder="Valor desconto" value={couponForm.discount_value} onChange={(e) => setCouponForm((f) => ({ ...f, discount_value: e.target.value }))} className="rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs" />
                <input type="text" placeholder="Pedido mínimo (R$)" value={couponForm.min_order} onChange={(e) => setCouponForm((f) => ({ ...f, min_order: e.target.value }))} className="rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs" />
                <button type="submit" className="sm:col-span-2 rounded-xl bg-[#5E3B1E] py-2.5 text-xs font-extrabold text-white hover:bg-[#70462A] cursor-pointer">
                  Salvar Cupom
                </button>
              </form>
              <div className="space-y-2 pt-2 border-t border-[#E3DFD7]">
                {(overview?.coupons || []).map((c) => (
                  <div key={c.id} className="flex items-center justify-between rounded-xl border border-[#E3DFD7] bg-white px-4 py-2.5 text-xs">
                    <div>
                      <span className="font-mono font-extrabold text-[#6E4427]">{c.code}</span>
                      <span className="ml-2 font-bold">{c.discount_type === 'percent' ? `${c.discount_value}% OFF` : formatCurrency(c.discount_value)}</span>
                      <span className="ml-2 text-[10px] text-[#6B6E75]">(mín. {formatCurrency(c.min_order_cents)})</span>
                    </div>
                    <button type="button" onClick={() => handleDeleteCoupon(c.id)} className="text-red-700 hover:text-red-900 cursor-pointer"><Trash2 className="h-4 w-4" /></button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 9. BANNERS & VÍDEOS (SLOTS FIXOS) */}
          {tab === 'banners' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#2A2018]">Banners & Vídeos (Slots Pré-determinados)</h2>
                  <p className="text-xs text-[#5A5D64]">Gerencie destaques do mês, ofertas e vídeos sem quebrar o layout.</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingBannerId(null);
                    setBannerForm({ slot: 'hero_top', title: '', subtitle: '', media_type: 'image', media_url: '', link_url: '#promocoes', button_text: 'Ver Oferta', badge_text: 'Destaque', active: true, sort_order: '1' });
                    setShowBannerForm(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#5E3B1E] px-5 py-2.5 text-xs font-extrabold text-white cursor-pointer"
                >
                  <Plus className="h-4 w-4" /> Adicionar Banner
                </button>
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                {BANNER_SLOT_OPTIONS.map((slot) => {
                  const list = (overview?.banners || []).filter((b) => b.slot === slot.value);
                  return (
                    <div key={slot.value} className="rounded-3xl border border-[#CFCAC0] bg-[#FAF8F5] p-5 space-y-3 shadow-xs">
                      <div className="border-b border-[#E3DFD7] pb-2">
                        <div className="font-bold text-sm text-[#6E4427]">{slot.label}</div>
                        <div className="text-[11px] text-[#6B6E75]">{slot.desc}</div>
                      </div>
                      {list.length === 0 ? (
                        <p className="text-xs text-[#7E8087] italic py-3">Nenhum banner neste slot.</p>
                      ) : (
                        list.map((b) => (
                          <div key={b.id} className="flex items-center gap-3 rounded-2xl border border-[#E3DFD7] bg-white p-3">
                            {b.media_type === 'video' ? (
                              <div className="flex h-12 w-16 shrink-0 items-center justify-center rounded-xl bg-[#EFE7DC] text-[#6E4427]"><Video className="h-5 w-5" /></div>
                            ) : (
                              <img src={b.media_url} alt={b.title} className="h-12 w-16 shrink-0 rounded-xl object-cover" />
                            )}
                            <div className="flex-1 min-w-0">
                              <div className="font-bold text-xs text-[#2A2018] truncate">{b.title}</div>
                              <div className="text-[10px] text-[#6B6E75] truncate">{b.subtitle}</div>
                            </div>
                            <button type="button" onClick={() => { setEditingBannerId(b.id); setBannerForm({ ...b, active: Boolean(b.active), sort_order: String(b.sort_order || 1) }); setShowBannerForm(true); }} className="rounded-lg border border-[#CBC5BA] p-1.5 text-[#45484F]"><Edit3 className="h-3.5 w-3.5" /></button>
                            <button type="button" onClick={() => handleDeleteBanner(b.id)} className="rounded-lg border border-red-200 bg-red-50 p-1.5 text-red-700"><Trash2 className="h-3.5 w-3.5" /></button>
                          </div>
                        ))
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 10. COMANDOS DO SOCIALBOT */}
          {tab === 'socialbot' && (
            <SocialbotPanel categories={overview?.categories || []} onNotify={notify} />
          )}

          {/* 11. REDES SOCIAIS META */}
          {tab === 'social' && (
            <div className="space-y-6">
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="lg:col-span-7 rounded-3xl border border-[#CFCAC0] bg-[#FAF8F5] p-6 space-y-4 shadow-xs">
                  <h2 className="font-display text-lg font-bold text-[#2A2018] flex items-center gap-2">
                    <Share2 className="h-5 w-5 text-[#6E4427]" /> Publicar Manualmente no Instagram & Facebook
                  </h2>
                  <form onSubmit={handlePublishSocial} className="space-y-3">
                    <input type="url" required maxLength={FIELD_LIMITS.URL} value={socialPostForm.media_url} onChange={(e) => setSocialPostForm((p) => ({ ...p, media_url: e.target.value }))} placeholder="URL da foto (https://...)" className="w-full rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs" />
                    <div>
                      <textarea rows={4} required maxLength={FIELD_LIMITS.SOCIAL_CAPTION} value={socialPostForm.caption} onChange={(e) => setSocialPostForm((p) => ({ ...p, caption: e.target.value }))} className="w-full rounded-xl border border-[#CBC5BA] bg-white p-3 text-xs" />
                      <div className="text-right text-[10px] font-mono text-[#7E8087]">{socialPostForm.caption.length}/{FIELD_LIMITS.SOCIAL_CAPTION}</div>
                    </div>
                    <button type="submit" disabled={publishingSocial} className="w-full rounded-xl bg-[#5E3B1E] py-3 text-xs font-extrabold text-white cursor-pointer disabled:opacity-50">
                      {publishingSocial ? 'Publicando...' : 'Publicar Agora'}
                    </button>
                  </form>
                </div>

                <div className="lg:col-span-5 rounded-3xl border border-[#CFCAC0] bg-[#FAF8F5] p-6 space-y-3 shadow-xs">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-[#2A2018]">Conexão Meta (IG & FB)</h3>
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${socialConnected ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                      {socialConnected ? '● Conectada' : '● Modo Demo'}
                    </span>
                  </div>
                  <form onSubmit={handleSaveSocialConfig} className="space-y-2.5">
                    <input type="text" maxLength={120} placeholder="Meta App ID" value={socialConfig.meta_app_id} onChange={(e) => setSocialConfig((p) => ({ ...p, meta_app_id: e.target.value }))} className="w-full rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs" />
                    <input type="text" maxLength={120} placeholder="Instagram Business Account ID" value={socialConfig.meta_ig_account_id} onChange={(e) => setSocialConfig((p) => ({ ...p, meta_ig_account_id: e.target.value }))} className="w-full rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs" />
                    <input type="text" maxLength={120} placeholder="Facebook Page ID" value={socialConfig.meta_fb_page_id} onChange={(e) => setSocialConfig((p) => ({ ...p, meta_fb_page_id: e.target.value }))} className="w-full rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs" />
                    <input type="password" maxLength={500} placeholder="Page Access Token (cole para atualizar)" value={socialConfig.meta_access_token} onChange={(e) => setSocialConfig((p) => ({ ...p, meta_access_token: e.target.value }))} className="w-full rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs" />
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button type="submit" className="rounded-xl bg-[#5E3B1E] py-2.5 text-xs font-extrabold text-white cursor-pointer">Salvar Conta</button>
                      <button type="button" disabled={testingSocial} onClick={handleTestSocialConnection} className="rounded-xl border border-[#5E3B1E]/40 bg-white py-2.5 text-xs font-bold text-[#5E3B1E] hover:bg-[#EFE7DC] cursor-pointer disabled:opacity-50">
                        {testingSocial ? 'Testando...' : 'Testar Conexão'}
                      </button>
                    </div>
                  </form>
                  {socialTestResult && (
                    <div className="rounded-xl border border-[#D7C3AA] bg-[#EFE7DC]/70 p-2.5 text-[11px] text-[#3A2416]">
                      {socialTestResult}
                    </div>
                  )}
                </div>
              </div>

              {socialPosts.length > 0 && (
                <div className="rounded-3xl border border-[#CFCAC0] bg-[#FAF8F5] p-5 space-y-3 shadow-xs">
                  <h3 className="font-display text-sm font-bold text-[#2A2018]">Histórico de Publicações ({socialPosts.length})</h3>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {socialPosts.slice(0, 6).map((sp) => (
                      <div key={sp.id} className="flex items-center gap-3 rounded-2xl border border-[#E3DFD7] bg-white p-3 text-xs">
                        <img src={sp.media_url} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover bg-[#EFECE5]" />
                        <div className="min-w-0 flex-1">
                          <div className="font-bold text-[#2A2018] truncate">{sp.caption}</div>
                          <div className="text-[10px] text-[#6B6E75] mt-0.5">Status: <strong>{sp.status}</strong> · {sp.format || 'feed'}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 12. ATENDIMENTO UNIFICADO (ASSUMIR ATENDIMENTO + IA OPERÁRIA) */}
          {tab === 'chat' && (
            <div className="space-y-5">
              <h2 className="font-display text-2xl font-bold text-[#2A2018]">Atendimento Unificado &amp; IA Operária</h2>

              {/* Painel da IA Operária (Pool de Menor Uso) */}
              <div className="rounded-3xl border border-[#CFCAC0] bg-[#FAF8F5] p-5 space-y-4 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-[#6E4427]" />
                      <h3 className="font-display text-base font-bold text-[#2A2018]">Motor de IA Operária (Atendente Maria)</h3>
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-800">
                        {aiStatus?.enabled !== false ? `● Ativa: ${aiStatus?.activeWorker?.label || 'OpenAI-Fast'}` : '● Pausada'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#5A5D64] mt-0.5">
                      Seleciona automaticamente a IA operária saudável com <strong>menor uso</strong>. Compatível com FreeLLMAPI, Groq, Cerebras, OpenRouter, Gemini e IA Express sem chave.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={testingAi}
                    onClick={handleTestAiWorker}
                    className="rounded-full bg-[#5E3B1E] px-4 py-2 text-xs font-extrabold text-white shadow cursor-pointer disabled:opacity-50"
                  >
                    {testingAi ? 'Consultando IA...' : '⚡ Testar IA Agora'}
                  </button>
                </div>

                {(aiStatus?.workers || []).length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {aiStatus.workers.map((w) => (
                      <span key={w.id} className="inline-flex items-center gap-1.5 rounded-full border border-[#D7D2C8] bg-white px-3 py-1 text-[11px] font-semibold text-[#3C3E44]">
                        <span className={`h-2 w-2 rounded-full ${w.healthy ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                        <span>{w.label}</span>
                        <span className="font-mono text-[10px] text-[#7A5130]">({w.uses} usos)</span>
                      </span>
                    ))}
                  </div>
                )}

                {aiTestResult && (
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-3.5 text-xs text-emerald-950 space-y-1">
                    <div className="text-[10px] font-extrabold uppercase text-emerald-800">
                      Resposta ao vivo · {aiTestResult.workerLabel} {aiTestResult.latencyMs ? `(${aiTestResult.latencyMs}ms)` : ''}
                    </div>
                    <p className="whitespace-pre-line leading-relaxed">{aiTestResult.reply}</p>
                  </div>
                )}

                {user.role === 'admin' && (
                  <form onSubmit={handleSaveAiConfig} className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4 pt-2 border-t border-[#E3DFD7]">
                    <select
                      value={aiForm.provider}
                      onChange={(e) => setAiForm((p) => ({ ...p, provider: e.target.value }))}
                      className="rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs font-semibold"
                    >
                      <option value="auto">Auto (IA com Menor Uso)</option>
                      <option value="pollinations">IA Operária Express (Sem Chave)</option>
                      <option value="freellmapi">FreeLLMAPI (Gateway Próprio)</option>
                      <option value="groq">Groq (Llama 3.3)</option>
                      <option value="cerebras">Cerebras (Llama 3.3)</option>
                      <option value="openrouter">OpenRouter (Free Tier)</option>
                      <option value="gemini">Google Gemini Flash</option>
                    </select>
                    <input
                      type="text"
                      maxLength={80}
                      placeholder="Modelo (ex: openai-fast)"
                      value={aiForm.model}
                      onChange={(e) => setAiForm((p) => ({ ...p, model: e.target.value }))}
                      className="rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs"
                    />
                    <input
                      type="url"
                      maxLength={300}
                      placeholder="URL Gateway FreeLLMAPI (opcional)"
                      value={aiForm.baseUrl}
                      onChange={(e) => setAiForm((p) => ({ ...p, baseUrl: e.target.value }))}
                      className="rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs"
                    />
                    <input
                      type="password"
                      maxLength={300}
                      placeholder={aiStatus?.hasApiKey ? 'Chave salva (digite p/ trocar)' : 'API Key (opcional)'}
                      value={aiForm.apiKey}
                      onChange={(e) => setAiForm((p) => ({ ...p, apiKey: e.target.value }))}
                      className="rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs"
                    />
                    <input
                      type="text"
                      maxLength={240}
                      placeholder="Personalidade da atendente Maria..."
                      value={aiForm.persona}
                      onChange={(e) => setAiForm((p) => ({ ...p, persona: e.target.value }))}
                      className="sm:col-span-2 lg:col-span-3 rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs"
                    />
                    <button type="submit" className="rounded-xl bg-[#5E3B1E] py-2 text-xs font-extrabold text-white cursor-pointer">
                      Salvar IA Operária
                    </button>
                  </form>
                )}
              </div>

              <div className="grid gap-4 lg:grid-cols-12 min-h-[520px] rounded-3xl border border-[#CFCAC0] bg-[#FAF8F5] overflow-hidden shadow-sm">
                <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#DFD9CE] flex flex-col min-w-0">
                  <div className="p-3.5 border-b border-[#DFD9CE] bg-[#F2EFE9] text-xs font-bold uppercase text-[#5A5D64]">
                    Conversas ({contacts.length})
                  </div>
                  <div className="divide-y divide-[#EAE6DE] max-h-60 lg:max-h-[470px] overflow-y-auto">
                    {contacts.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={async () => {
                          setSelectedContact(c);
                          const msgs = await apiRequest(`/api/admin/conversations/${c.id}`);
                          setConvMessages(msgs.messages || []);
                        }}
                        className={`w-full p-3.5 text-left transition cursor-pointer ${
                          selectedContact?.id === c.id ? 'bg-[#EFE7DC] border-l-4 border-[#5E3B1E]' : 'hover:bg-white'
                        }`}
                      >
                        <div className="flex justify-between gap-2 text-xs font-bold text-[#2A2018]">
                          <span className="truncate">{c.display_name}</span>
                          <span className="uppercase text-[9px] text-[#7A5130] shrink-0">{c.last_channel}</span>
                        </div>
                        <div className="text-[11px] text-[#6B6E75] truncate mt-0.5">{c.last_message || 'Nova conversa'}</div>
                        <div className="flex justify-between text-[10px] mt-1">
                          <span className="font-mono font-bold text-[#6E4427]">{c.contact_code}</span>
                          <span className={c.bot_paused ? 'text-[#8B5A2B] font-bold' : 'text-emerald-700 font-bold'}>
                            {c.bot_paused ? '● Humano' : '● IA Ativa'}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-8 flex flex-col justify-between bg-[#F6F4EF] min-w-0">
                  {selectedContact ? (
                    <>
                      <div className="p-4 border-b border-[#DFD9CE] bg-[#FAF8F5] flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-bold text-sm text-[#2A2018] truncate">{selectedContact.display_name} ({selectedContact.contact_code})</div>
                          <div className="text-[11px] text-[#6B6E75]">Canal: {selectedContact.last_channel}</div>
                        </div>
                        {!selectedContact.bot_paused ? (
                          <button type="button" onClick={() => handleTakeover(selectedContact.id)} className="inline-flex items-center gap-1.5 rounded-full bg-[#5E3B1E] px-4 py-2 text-xs font-extrabold text-white shadow cursor-pointer shrink-0">
                            <UserCheck className="h-4 w-4 text-[#DFB98B]" /> Assumir Atendimento
                          </button>
                        ) : (
                          <button type="button" onClick={() => handleResumeBot(selectedContact.id)} className="inline-flex items-center gap-1.5 rounded-full border border-emerald-600/40 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800 cursor-pointer shrink-0">
                            <Sparkles className="h-4 w-4" /> Devolver para a IA
                          </button>
                        )}
                      </div>
                      <div className="flex-1 overflow-y-auto p-4 space-y-2.5 max-h-[360px]">
                        {convMessages.map((m) => (
                          <div key={m.id} className={`flex flex-col ${m.direction === 'in' ? 'items-start' : 'items-end'}`}>
                            <span className="text-[10px] text-[#7E8087] mb-0.5">{m.sender_name}</span>
                            <div className={`max-w-[82%] whitespace-pre-line break-words rounded-2xl px-3.5 py-2 text-xs ${
                              m.direction === 'in' ? 'bg-white border border-[#D7D2C8] text-[#26272B]' : 'bg-[#5E3B1E] text-white'
                            }`}>
                              {m.body}
                            </div>
                          </div>
                        ))}
                      </div>
                      <form onSubmit={handleSendReply} className="p-3 border-t border-[#DFD9CE] bg-[#FAF8F5] flex gap-2">
                        <input type="text" maxLength={FIELD_LIMITS.CHAT_MSG} value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder="Responder ao cliente..." className="flex-1 min-w-0 rounded-full border border-[#CBC5BA] bg-white px-4 py-2 text-xs focus:outline-none" />
                        <button type="submit" className="shrink-0 rounded-full bg-[#5E3B1E] px-5 py-2 text-xs font-bold text-white cursor-pointer">Enviar</button>
                      </form>
                    </>
                  ) : (
                    <div className="flex-1 flex items-center justify-center p-10 text-xs text-[#6B6E75]">
                      Selecione uma conversa para atender ou pausar o robô.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 13. HIERARQUIA & EQUIPE */}
          {tab === 'users' && (
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="lg:col-span-8 overflow-x-auto rounded-3xl border border-[#CFCAC0] bg-[#FAF8F5] shadow-xs">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#DFD9CE] bg-[#F1EEE8] text-[10px] uppercase text-[#5A5D64]">
                    <tr>
                      <th className="p-3.5">Colaborador</th>
                      <th className="p-3.5">Hierarquia</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5">Ação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6E2DA]">
                    {(overview?.users || []).map((u) => (
                      <tr key={u.id}>
                        <td className="p-3.5">
                          <div className="font-bold text-[#2A2018]">{u.name}</div>
                          <div className="text-[10px] text-[#6B6E75]">{u.email}</div>
                        </td>
                        <td className="p-3.5">
                          <select
                            value={u.role}
                            disabled={user.role !== 'admin' || u.id === user.id}
                            onChange={(e) => handleChangeUserRole(u.id, e.target.value)}
                            className="rounded-xl border border-[#CBC5BA] bg-white px-2.5 py-1 text-xs"
                          >
                            {HIERARCHY_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>{opt.label}</option>
                            ))}
                          </select>
                        </td>
                        <td className="p-3.5">
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${u.active ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>
                            {u.active ? 'Ativo' : 'Inativo'}
                          </span>
                        </td>
                        <td className="p-3.5">
                          {u.id !== user.id && user.role === 'admin' && (
                            <button type="button" onClick={() => handleToggleUserActive(u.id)} className="rounded-full border border-[#C6C0B5] bg-white px-3 py-1 text-[11px] font-semibold">
                              {u.active ? 'Desativar' : 'Ativar'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <form onSubmit={handleCreateUser} className="lg:col-span-4 rounded-3xl border border-[#CFCAC0] bg-[#FAF8F5] p-6 space-y-3 shadow-xs h-fit">
                <h3 className="font-display text-base font-bold text-[#2A2018] flex items-center gap-2"><UserPlus className="h-4 w-4 text-[#6E4427]" /> Novo Usuário</h3>
                {userFormError && <div className="rounded-xl border border-red-300 bg-red-50 p-2.5 text-xs text-red-800">{userFormError}</div>}
                <input type="text" required placeholder="Nome completo" value={userForm.name} onChange={(e) => setUserForm((p) => ({ ...p, name: e.target.value }))} className="w-full rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs" />
                <input type="email" required placeholder="E-mail" value={userForm.email} onChange={(e) => setUserForm((p) => ({ ...p, email: e.target.value }))} className="w-full rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs" />
                <select value={userForm.role} onChange={(e) => setUserForm((p) => ({ ...p, role: e.target.value }))} className="w-full rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs">
                  {HIERARCHY_OPTIONS.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                </select>
                <input type="password" required placeholder="Senha forte (8+ caract.)" value={userForm.password} onChange={(e) => setUserForm((p) => ({ ...p, password: e.target.value }))} className="w-full rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs" />
                <button type="submit" className="w-full rounded-xl bg-[#5E3B1E] py-2.5 text-xs font-extrabold text-white cursor-pointer">Criar Conta</button>
              </form>
            </div>
          )}

          {/* 14. CONFIGURAÇÕES & HORÁRIOS */}
          {tab === 'settings' && (
            <div className="rounded-3xl border border-[#CFCAC0] bg-[#FAF8F5] p-6 sm:p-8 shadow-xs max-w-3xl space-y-5">
              <h2 className="font-display text-xl font-bold text-[#2A2018]">Configurações da Loja & Turnos</h2>
              <form onSubmit={handleSaveSettings} className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-[10px] font-bold uppercase text-[#5A5D64]">Nome da Loja</label>
                    <input type="text" required value={settingsForm.store_name} onChange={(e) => setSettingsForm((p) => ({ ...p, store_name: e.target.value }))} className="mt-1 w-full rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs" />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase text-[#5A5D64]">Slogan</label>
                    <input type="text" value={settingsForm.store_tagline} onChange={(e) => setSettingsForm((p) => ({ ...p, store_tagline: e.target.value }))} className="mt-1 w-full rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs" />
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="text-[10px] font-bold uppercase text-[#5A5D64]">Preparo Médio</label>
                    <input type="text" value={settingsForm.prep_time_avg} onChange={(e) => setSettingsForm((p) => ({ ...p, prep_time_avg: e.target.value }))} className="mt-1 w-full rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs" />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase text-[#5A5D64]">Taxa Entrega (R$)</label>
                    <input type="text" value={settingsForm.delivery_fee} onChange={(e) => setSettingsForm((p) => ({ ...p, delivery_fee: e.target.value }))} className="mt-1 w-full rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs" />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase text-[#5A5D64]">Frete Grátis (R$)</label>
                    <input type="text" value={settingsForm.free_shipping_min} onChange={(e) => setSettingsForm((p) => ({ ...p, free_shipping_min: e.target.value }))} className="mt-1 w-full rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs" />
                  </div>
                </div>
                <div className="rounded-2xl border border-[#D7C3AA] bg-[#F5E9DA]/60 p-4 space-y-3">
                  <div className="text-xs font-extrabold text-[#6E4427]">☀️🌙 Horários das Roupagens Almoço & Jantar</div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <label className="text-[10px] font-bold uppercase text-[#5A5D64]">Início Almoço</label>
                      <input type="time" value={settingsForm.lunch_start_hour} onChange={(e) => setSettingsForm((p) => ({ ...p, lunch_start_hour: e.target.value }))} className="mt-1 w-full rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs" />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase text-[#5A5D64]">Fim Almoço</label>
                      <input type="time" value={settingsForm.lunch_end_hour} onChange={(e) => setSettingsForm((p) => ({ ...p, lunch_end_hour: e.target.value }))} className="mt-1 w-full rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs" />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase text-[#5A5D64]">Modo</label>
                      <select value={settingsForm.active_mode_override} onChange={(e) => setSettingsForm((p) => ({ ...p, active_mode_override: e.target.value }))} className="mt-1 w-full rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs">
                        <option value="auto">Automático</option>
                        <option value="almoco">Forçar Almoço</option>
                        <option value="jantar">Forçar Jantar</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-[#CBD5E1] bg-white p-4 space-y-2">
                  <div className="text-xs font-extrabold text-[#1E4FBF]">🔐 Login &amp; Cadastro com Google (OAuth Oficial)</div>
                  <p className="text-[11px] text-[#5A5D64]">
                    Deixe vazio para usar o seletor rápido de demonstração ou cole seu <strong>Google Client ID</strong> (Google Cloud Console) para ativar o botão nativo do Google.
                  </p>
                  <input
                    type="text"
                    maxLength={220}
                    placeholder="xxxxxxxxxxxx-xxxxxxxxxxxxxxxx.apps.googleusercontent.com"
                    value={settingsForm.google_client_id || ''}
                    onChange={(e) => setSettingsForm((p) => ({ ...p, google_client_id: e.target.value }))}
                    className="w-full rounded-xl border border-[#CBC5BA] bg-[#FAF8F5] px-3 py-2 text-xs font-mono"
                  />
                </div>
                <button type="submit" className="rounded-2xl bg-[#5E3B1E] px-8 py-3 text-xs font-extrabold text-white shadow cursor-pointer">
                  Salvar Configurações
                </button>
              </form>
            </div>
          )}
        </div>
      </main>

      {/* MODAL PRATO */}
      {showProdForm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#1F1B18]/70 p-3 sm:p-4 backdrop-blur-sm overflow-y-auto">
          <div className="w-full max-w-2xl max-h-[calc(100dvh-24px)] overflow-y-auto rounded-3xl border border-[#CFCAC0] bg-[#FAF8F5] p-5 sm:p-6 shadow-2xl my-auto space-y-4">
            <div className="flex items-center justify-between border-b border-[#DFD9CE] pb-3">
              <h3 className="font-display text-lg font-bold text-[#2A2018]">{editingProdId ? 'Editar Prato' : 'Novo Prato'}</h3>
              <button type="button" onClick={() => setShowProdForm(false)} className="p-1 text-[#5A5D64]"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleSaveProduct} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <input type="text" required maxLength={FIELD_LIMITS.PRODUCT_NAME} placeholder="Nome do prato" value={prodForm.name} onChange={(e) => setProdForm((p) => ({ ...p, name: e.target.value }))} className="rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs" />
                <select value={prodForm.category_slug} onChange={(e) => setProdForm((p) => ({ ...p, category_slug: e.target.value }))} className="rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs">
                  {(overview?.categories || []).map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                </select>
              </div>
              <select value={prodForm.meal_period} onChange={(e) => setProdForm((p) => ({ ...p, meal_period: e.target.value }))} className="w-full rounded-xl border border-[#D7C3AA] bg-[#F5E9DA]/50 px-3 py-2 text-xs font-bold text-[#5E3B1E]">
                <option value="ambos">☀️🌙 Almoço e Jantar (Dia todo)</option>
                <option value="almoco">☀️ Somente Almoço</option>
                <option value="jantar">🌙 Somente Jantar</option>
              </select>
              <div className="grid gap-3 sm:grid-cols-3">
                <input type="text" required maxLength={16} placeholder="Preço (R$)" value={prodForm.price} onChange={(e) => setProdForm((p) => ({ ...p, price: e.target.value }))} className="rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs" />
                <input type="text" maxLength={16} placeholder="Preço De (R$)" value={prodForm.original_price} onChange={(e) => setProdForm((p) => ({ ...p, original_price: e.target.value }))} className="rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs" />
                <input type="text" maxLength={16} placeholder="Custo CMV (R$)" value={prodForm.cost} onChange={(e) => setProdForm((p) => ({ ...p, cost: e.target.value }))} className="rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs" />
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <input type="number" min={1} max={240} placeholder="Preparo (min)" value={prodForm.prep_time_minutes} onChange={(e) => setProdForm((p) => ({ ...p, prep_time_minutes: e.target.value }))} className="rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs" />
                <input type="text" maxLength={FIELD_LIMITS.PORTION} placeholder="Porção (ex: 400g)" value={prodForm.portion_size} onChange={(e) => setProdForm((p) => ({ ...p, portion_size: e.target.value }))} className="rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs" />
                <input type="number" min={0} max={99999} placeholder="Estoque" value={prodForm.stock} onChange={(e) => setProdForm((p) => ({ ...p, stock: e.target.value }))} className="rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs" />
              </div>
              <input type="url" required maxLength={FIELD_LIMITS.URL} placeholder="URL da foto do prato" value={prodForm.image_url} onChange={(e) => setProdForm((p) => ({ ...p, image_url: e.target.value }))} className="w-full rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs" />
              <input type="url" maxLength={FIELD_LIMITS.URL} placeholder="🎬 URL do vídeo MP4 (opcional — ativa Reels no Socialbot)" value={prodForm.video_url} onChange={(e) => setProdForm((p) => ({ ...p, video_url: e.target.value }))} className="w-full rounded-xl border border-[#D9A7B3] bg-white px-3 py-2 text-xs" />
              <textarea rows={2} maxLength={FIELD_LIMITS.PRODUCT_INGREDIENTS} placeholder="Ingredientes..." value={prodForm.ingredients} onChange={(e) => setProdForm((p) => ({ ...p, ingredients: e.target.value }))} className="w-full rounded-xl border border-[#CBC5BA] bg-white p-2.5 text-xs" />
              <textarea rows={2} maxLength={FIELD_LIMITS.PRODUCT_DESC} placeholder="Descrição curta..." value={prodForm.short_description} onChange={(e) => setProdForm((p) => ({ ...p, short_description: e.target.value }))} className="w-full rounded-xl border border-[#CBC5BA] bg-white p-2.5 text-xs" />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowProdForm(false)} className="rounded-xl border border-[#C6C0B5] bg-white px-4 py-2 text-xs font-bold">Cancelar</button>
                <button type="submit" className="rounded-xl bg-[#5E3B1E] px-6 py-2 text-xs font-extrabold text-white cursor-pointer">Salvar Prato</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL BANNER */}
      {showBannerForm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#1F1B18]/70 p-3 sm:p-4 backdrop-blur-sm overflow-y-auto">
          <div className="w-full max-w-lg max-h-[calc(100dvh-24px)] overflow-y-auto rounded-3xl border border-[#CFCAC0] bg-[#FAF8F5] p-5 sm:p-6 shadow-2xl my-auto space-y-4">
            <div className="flex items-center justify-between border-b border-[#DFD9CE] pb-3">
              <h3 className="font-display text-lg font-bold text-[#2A2018]">{editingBannerId ? 'Editar Banner' : 'Novo Banner'}</h3>
              <button type="button" onClick={() => setShowBannerForm(false)} className="p-1 text-[#5A5D64]"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleSaveBanner} className="space-y-3">
              <select value={bannerForm.slot} onChange={(e) => setBannerForm((p) => ({ ...p, slot: e.target.value }))} className="w-full rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs font-bold">
                {BANNER_SLOT_OPTIONS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
              <input type="text" required maxLength={FIELD_LIMITS.BANNER_TITLE} placeholder="Título" value={bannerForm.title} onChange={(e) => setBannerForm((p) => ({ ...p, title: e.target.value }))} className="w-full rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs" />
              <input type="text" maxLength={FIELD_LIMITS.BANNER_SUBTITLE} placeholder="Subtítulo" value={bannerForm.subtitle} onChange={(e) => setBannerForm((p) => ({ ...p, subtitle: e.target.value }))} className="w-full rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs" />
              <div className="grid grid-cols-2 gap-2">
                <select value={bannerForm.media_type} onChange={(e) => setBannerForm((p) => ({ ...p, media_type: e.target.value }))} className="rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs">
                  <option value="image">Imagem</option>
                  <option value="video">Vídeo</option>
                </select>
                <input type="text" maxLength={FIELD_LIMITS.BANNER_BADGE} placeholder="Badge" value={bannerForm.badge_text} onChange={(e) => setBannerForm((p) => ({ ...p, badge_text: e.target.value }))} className="rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs" />
              </div>
              <input type="url" required maxLength={FIELD_LIMITS.URL} placeholder="URL da imagem ou vídeo" value={bannerForm.media_url} onChange={(e) => setBannerForm((p) => ({ ...p, media_url: e.target.value }))} className="w-full rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs" />
              <div className="grid grid-cols-2 gap-2">
                <input type="text" maxLength={FIELD_LIMITS.BANNER_BTN} placeholder="Texto do botão" value={bannerForm.button_text} onChange={(e) => setBannerForm((p) => ({ ...p, button_text: e.target.value }))} className="rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs" />
                <input type="text" maxLength={FIELD_LIMITS.URL} placeholder="Link (#promocoes)" value={bannerForm.link_url} onChange={(e) => setBannerForm((p) => ({ ...p, link_url: e.target.value }))} className="rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowBannerForm(false)} className="rounded-xl border border-[#C6C0B5] bg-white px-4 py-2 text-xs font-bold">Cancelar</button>
                <button type="submit" className="rounded-xl bg-[#5E3B1E] px-6 py-2 text-xs font-extrabold text-white cursor-pointer">Salvar Banner</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
