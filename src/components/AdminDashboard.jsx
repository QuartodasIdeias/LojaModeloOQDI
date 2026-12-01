import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bike,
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
  Layers,
  LogOut,
  MessageCircle,
  Package,
  PauseCircle,
  Play,
  PlayCircle,
  Plus,
  Radio,
  Send,
  Settings,
  Share2,
  ShieldCheck,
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
  { value: 'hero_top', label: 'Slot 1: Hero Principal (Banner de Abertura Topo)', desc: 'Largura total no topo, com imagem ou vídeo, título e botão de ação.' },
  { value: 'promo_strip', label: 'Slot 2: Faixa Promocional (Oferta Especial / Cupom)', desc: 'Faixa logo abaixo do hero destacando descontos e ofertas.' },
  { value: 'video_showcase', label: 'Slot 3: Vitrine de Vídeo (Cozinha & Processo Artesanal)', desc: 'Espaço para vídeo institucional (YouTube, Vimeo ou MP4).' },
  { value: 'footer_callout', label: 'Slot 4: Chamada Rodapé (Clube VIP / WhatsApp Delivery)', desc: 'Card elegante antes do rodapé para fidelidade ou pedidos VIP.' }
];

export function AdminDashboard({ onNavigate }) {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [email, setEmail] = useState('Contateste@gmail.com');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  const [tab, setTab] = useState('overview');
  const [mealFilter, setMealFilter] = useState('todos'); // 'todos' | 'almoco' | 'jantar' | 'ambos'
  const [overview, setOverview] = useState(null);
  const [finance, setFinance] = useState(null);
  const [kdsOrders, setKdsOrders] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [selectedContact, setSelectedContact] = useState(null);
  const [convMessages, setConvMessages] = useState([]);
  const [replyText, setReplyText] = useState('');

  // Modal / Form Produto Gastronômico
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
    portion_size: 'Individual (aprox. 400g)',
    ingredients: '',
    dietary_tags: 'Artesanal, Favorito do Chef',
    image_url: '',
    video_url: '',
    meal_period: 'ambos',
    short_description: '',
    featured: true
  });
  const [newCategoryName, setNewCategoryName] = useState('');
  const [couponForm, setCouponForm] = useState({ code: '', discount_type: 'percent', discount_value: '10', min_order: '40.00' });
  const [invForm, setInvForm] = useState({ productId: '', type: 'entrada', quantity: '10', reason: 'Reposição de insumos' });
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
    link_url: '#cardapio',
    button_text: 'Ver Cardápio',
    badge_text: 'Destaque',
    active: true,
    sort_order: '1'
  });

  // Central de Redes Sociais (Meta)
  const [socialConfig, setSocialConfig] = useState({
    meta_app_id: '',
    meta_app_secret: '',
    meta_access_token: '',
    meta_ig_account_id: '',
    meta_fb_page_id: ''
  });
  const [socialPostForm, setSocialPostForm] = useState({
    platforms: ['instagram', 'facebook'],
    caption: 'Conheça nosso prato especial feito na hora com ingredientes selecionados! 🍕🍔 Peça direto pelo site ou pelo WhatsApp.',
    media_url: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80'
  });
  const [publishingSocial, setPublishingSocial] = useState(false);
  const [socialPosts, setSocialPosts] = useState([]);

  // Form Nova Conta / Hierarquia
  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'funcionario',
    password: ''
  });
  const [userFormError, setUserFormError] = useState('');

  // Form Configurações da Loja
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
        if (res.user) loadAllData();
      })
      .finally(() => setChecking(false));
  }, []);

  // Polling no KDS para atualizar a tela da cozinha a cada 7 segundos
  useEffect(() => {
    if (!user || tab !== 'kds') return;
    const interval = setInterval(() => {
      apiRequest('/api/admin/kds/orders').then((res) => {
        if (res.orders) setKdsOrders(res.orders);
      }).catch(() => {});
    }, 7000);
    return () => clearInterval(interval);
  }, [user, tab]);

  async function loadAllData() {
    try {
      const [ov, fin, kds, conv, social] = await Promise.all([
        apiRequest('/api/admin/overview'),
        apiRequest('/api/admin/finance/dashboard').catch(() => null),
        apiRequest('/api/admin/kds/orders').catch(() => ({ orders: [] })),
        apiRequest('/api/admin/conversations').catch(() => ({ contacts: [] })),
        apiRequest('/api/admin/social/config').catch(() => ({ config: {}, recentPosts: [] }))
      ]);

      setOverview(ov);
      setFinance(fin);
      setKdsOrders(kds.orders || []);
      setContacts(conv.contacts || []);
      setSocialPosts(social.recentPosts || []);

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

  async function handleLogin(e) {
    e.preventDefault();
    setLoginError('');
    try {
      const res = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });
      setUser(res.user);
      loadAllData();
    } catch (err) {
      setLoginError(err.message || 'Falha no login.');
    }
  }

  async function handleLogout() {
    await apiRequest('/api/auth/logout', { method: 'POST' });
    setUser(null);
  }

  // ===== KDS: Avançar Etapa do Pedido com 1 Clique =====
  async function handleAdvanceStage(orderId, currentStage) {
    try {
      const res = await apiRequest(`/api/admin/orders/${orderId}/advance-stage`, {
        method: 'POST',
        body: JSON.stringify({})
      });
      notify(`Pedido #${res.order.order_code} avançado para "${res.nextStage.label}"!`);
      // Atualiza lista do KDS
      const kds = await apiRequest('/api/admin/kds/orders');
      setKdsOrders(kds.orders || []);
      // Atualiza overview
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

  // ===== Chat: Assumir Atendimento Humano (Transição Exata) =====
  async function handleTakeover(contactId) {
    try {
      const res = await apiRequest(`/api/admin/conversations/${contactId}/takeover`, {
        method: 'POST'
      });
      setSelectedContact(res.contact);
      setConvMessages(res.messages || []);
      notify('Você assumiu o atendimento! Mensagem de transição enviada.');
      // Atualiza lista de conversas
      const conv = await apiRequest('/api/admin/conversations');
      setContacts(conv.contacts || []);
    } catch (err) {
      notify('Erro ao assumir atendimento: ' + err.message);
    }
  }

  async function handleResumeBot(contactId) {
    try {
      const res = await apiRequest(`/api/admin/conversations/${contactId}/resume-bot`, {
        method: 'POST'
      });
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
      notify('Mensagem enviada com sucesso!');
    } catch (err) {
      notify('Erro ao responder: ' + err.message);
    }
  }

  // ===== Banners CRUD =====
  async function handleSaveBanner(e) {
    e.preventDefault();
    try {
      const payload = {
        slot: bannerForm.slot,
        title: bannerForm.title,
        subtitle: bannerForm.subtitle,
        media_type: bannerForm.media_type,
        media_url: bannerForm.media_url,
        link_url: bannerForm.link_url,
        button_text: bannerForm.button_text,
        badge_text: bannerForm.badge_text,
        active: bannerForm.active,
        sort_order: bannerForm.sort_order
      };

      if (editingBannerId) {
        await apiRequest(`/api/admin/banners/${editingBannerId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload)
        });
        notify('Banner atualizado com sucesso!');
      } else {
        await apiRequest('/api/admin/banners', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
        notify('Novo banner publicado no slot pré-determinado!');
      }

      setShowBannerForm(false);
      setEditingBannerId(null);
      const ov = await apiRequest('/api/admin/overview');
      setOverview(ov);
    } catch (err) {
      notify('Erro ao salvar banner: ' + err.message);
    }
  }

  async function handleDeleteBanner(id) {
    if (!confirm('Deseja realmente remover este banner?')) return;
    try {
      await apiRequest(`/api/admin/banners/${id}`, { method: 'DELETE' });
      notify('Banner excluído com sucesso.');
      const ov = await apiRequest('/api/admin/overview');
      setOverview(ov);
    } catch (err) {
      notify('Erro ao excluir banner: ' + err.message);
    }
  }

  // ===== Produtos / Cardápio CRUD =====
  async function handleSaveProduct(e) {
    e.preventDefault();
    try {
      const tagsArray = prodForm.dietary_tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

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
        await apiRequest(`/api/admin/products/${editingProdId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload)
        });
        notify('Prato atualizado no cardápio!');
      } else {
        await apiRequest('/api/admin/products', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
        notify('Novo prato cadastrado com sucesso!');
      }

      setShowProdForm(false);
      setEditingProdId(null);
      const ov = await apiRequest('/api/admin/overview');
      setOverview(ov);
    } catch (err) {
      notify('Erro ao salvar prato: ' + err.message);
    }
  }

  async function handleDeleteProduct(id) {
    if (!confirm('Excluir este prato do cardápio?')) return;
    try {
      await apiRequest(`/api/admin/products/${id}`, { method: 'DELETE' });
      notify('Prato removido do cardápio.');
      const ov = await apiRequest('/api/admin/overview');
      setOverview(ov);
    } catch (err) {
      notify('Erro ao excluir: ' + err.message);
    }
  }

  // ===== Central de Redes Sociais (Meta / Instagram & Facebook) =====
  async function handleSaveSocialConfig(e) {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/social/config', {
        method: 'POST',
        body: JSON.stringify(socialConfig)
      });
      notify('Credenciais da Meta Graph API salvas com sucesso!');
    } catch (err) {
      notify('Erro ao salvar credenciais: ' + err.message);
    }
  }

  async function handlePublishSocial(e) {
    e.preventDefault();
    setPublishingSocial(true);
    try {
      const res = await apiRequest('/api/admin/social/publish', {
        method: 'POST',
        body: JSON.stringify(socialPostForm)
      });
      notify(res.message);
      const updated = await apiRequest('/api/admin/social/config');
      setSocialPosts(updated.recentPosts || []);
    } catch (err) {
      notify('Falha na publicação: ' + err.message);
    } finally {
      setPublishingSocial(false);
    }
  }

  // ===== Hierarquia de Usuários =====
  async function handleCreateUser(e) {
    e.preventDefault();
    setUserFormError('');
    try {
      await apiRequest('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify(userForm)
      });
      notify(`Conta de ${userForm.name} criada com perfil "${userForm.role}"!`);
      setUserForm({ name: '', email: '', phone: '', role: 'funcionario', password: '' });
      const ov = await apiRequest('/api/admin/overview');
      setOverview(ov);
    } catch (err) {
      setUserFormError(err.message);
    }
  }

  async function handleChangeUserRole(userId, newRole) {
    try {
      await apiRequest(`/api/admin/users/${userId}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role: newRole })
      });
      notify('Perfil alterado com sucesso!');
      const ov = await apiRequest('/api/admin/overview');
      setOverview(ov);
    } catch (err) {
      notify('Erro ao alterar perfil: ' + err.message);
    }
  }

  async function handleToggleUserActive(userId) {
    try {
      await apiRequest(`/api/admin/users/${userId}/active`, { method: 'PATCH' });
      notify('Status do usuário atualizado!');
      const ov = await apiRequest('/api/admin/overview');
      setOverview(ov);
    } catch (err) {
      notify('Erro: ' + err.message);
    }
  }

  // ===== Salvar Configurações Gerais (inclui Horários Almoço/Jantar) =====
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
          lunch_start_hour: merged.lunch_start_hour,
          lunch_end_hour: merged.lunch_end_hour,
          dinner_start_hour: merged.dinner_start_hour,
          dinner_end_hour: merged.dinner_end_hour,
          active_mode_override: merged.active_mode_override
        })
      });
      if (overridePatch) setSettingsForm(merged);
      notify('Configurações e regras de turno atualizadas!');
    } catch (err) {
      notify('Erro ao salvar: ' + err.message);
    }
  }

  async function handleAddCategory(e) {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    try {
      await apiRequest('/api/admin/categories', {
        method: 'POST',
        body: JSON.stringify({ name: newCategoryName.trim() })
      });
      setNewCategoryName('');
      notify('Categoria criada com sucesso!');
      loadAllData();
    } catch (err) {
      notify('Erro: ' + err.message);
    }
  }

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
      notify('Cupom salvo com sucesso!');
      loadAllData();
    } catch (err) {
      notify('Erro: ' + err.message);
    }
  }

  async function handleDeleteCoupon(id) {
    try {
      await apiRequest(`/api/admin/coupons/${id}`, { method: 'DELETE' });
      notify('Cupom removido.');
      loadAllData();
    } catch (err) {
      notify('Erro: ' + err.message);
    }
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
      notify('Lançamento financeiro registrado!');
      loadAllData();
    } catch (err) {
      notify('Erro no lançamento: ' + err.message);
    }
  }

  async function handleDeleteTransaction(id) {
    try {
      await apiRequest(`/api/admin/finance/transactions/${id}`, { method: 'DELETE' });
      notify('Lançamento removido.');
      loadAllData();
    } catch (err) {
      notify('Erro: ' + err.message);
    }
  }

  if (checking) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center text-[#5A5D64]">
        <div className="inline-flex h-8 w-8 animate-spin rounded-full border-2 border-[#6E4427] border-t-transparent" />
        <p className="mt-3 text-xs font-semibold">Verificando sessão administrativa...</p>
      </div>
    );
  }

  // TELA DE LOGIN (Aço Escovado & Madeira Nobre)
  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-14 text-[#26272B]">
        <div className="rounded-3xl border border-[#CFCAC0] bg-[#FAF8F5] p-8 shadow-2xl space-y-6">
          <div className="text-center space-y-2">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#5E3A22] to-[#3A2416] text-[#F5EDE2] font-black shadow-lg ring-2 ring-[#DFB98B]/40">
              <ChefHat className="h-7 w-7" />
            </div>
            <h1 className="font-display text-2xl font-bold text-[#2A2018]">
              Painel de Gestão Gastrô
            </h1>
            <p className="text-xs text-[#5A5D64]">
              Administração, KDS de Cozinha, Socialbot, Redes Sociais e Atendimento
            </p>
          </div>

          {loginError && (
            <div className="rounded-2xl border border-red-300 bg-red-50 p-3 text-xs text-red-800">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-[#5A5D64]">
                E-mail de Acesso
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-2xl border border-[#CBC5BA] bg-white px-4 py-2.5 text-xs text-[#26272B] placeholder:text-[#8E9096] focus:border-[#7A5130] focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-[#5A5D64]">
                Senha
              </label>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-2xl border border-[#CBC5BA] bg-white px-4 py-2.5 text-xs text-[#26272B] placeholder:text-[#8E9096] focus:border-[#7A5130] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-2xl bg-gradient-to-r from-[#5E3A22] to-[#3F2616] py-3.5 text-xs font-extrabold text-white shadow-xl hover:from-[#6F4529] hover:to-[#4B2E1B] transition cursor-pointer"
            >
              Entrar no Painel
            </button>
          </form>

          {/* Dica de Contas Demonstrativas para Testes da Hierarquia */}
          <div className="rounded-2xl border border-[#DDD7CC] bg-[#F2EFE9] p-3.5 text-[11px] text-[#555860] space-y-1">
            <div className="font-bold text-[#6E4427]">Contas de teste da hierarquia:</div>
            <div>• <strong>Admin Geral:</strong> Contateste@gmail.com / oquartodasideias</div>
            <div>• <strong>Gerente Cozinha / KDS:</strong> chefcarmelo@lojamodelo.com.br / Cozinha@2026!</div>
            <div>• <strong>Funcionário Cozinha:</strong> funcionario1@lojamodelo.com.br / Equipe@2026!</div>
          </div>
        </div>
      </div>
    );
  }

  const roleLabel = user.role_label || user.role;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 text-[#26272B] space-y-6">
      {/* Toast Feedback */}
      {feedbackMsg && (
        <div className="fixed top-20 right-6 z-50 rounded-2xl border border-[#DFB98B]/50 surface-wood-steel px-5 py-3 text-xs font-bold text-[#FAF6F0] shadow-2xl">
          {feedbackMsg}
        </div>
      )}

      {/* Header do Painel */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-[#CFCAC0] pb-5">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[#C6C0B5] bg-[#FAF8F5] text-[#3C3E44] hover:border-[#7A5130] cursor-pointer shadow-xs"
            title="Voltar à Loja"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl font-bold text-[#2A2018]">
                Painel Gastronômico
              </h1>
              <span className="rounded-full border border-[#D5BCA0] bg-[#EFE7DC] px-2.5 py-0.5 text-[11px] font-extrabold text-[#6E4427]">
                {roleLabel}
              </span>
            </div>
            <p className="text-xs text-[#5A5D64] mt-0.5">
              Conectado como <strong className="text-[#2A2018]">{user.name}</strong> ({user.email})
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="rounded-full border border-[#C6C0B5] bg-[#FAF8F5] px-4 py-2 text-xs font-bold text-[#3C3E44] hover:border-[#7A5130] transition cursor-pointer"
          >
            Ver Cardápio Público
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-full border border-red-300 bg-red-50 px-4 py-2 text-xs font-bold text-red-800 hover:bg-red-100 transition cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sair
          </button>
        </div>
      </div>

      {/* Navegação por Abas */}
      <div className="flex flex-wrap gap-2 border-b border-[#CFCAC0] pb-3">
        {[
          { id: 'overview', label: '📊 Visão Geral & Turnos', icon: TrendingUp },
          { id: 'kds', label: '🍳 KDS Cozinha (Ao Vivo)', icon: ChefHat },
          { id: 'orders', label: '📦 Todos os Pedidos', icon: ShoppingBag },
          { id: 'products', label: '🍽️ Cardápio & Turnos', icon: Utensils },
          { id: 'coupons', label: '🏷️ Cupons & Estoque', icon: Tag },
          { id: 'banners', label: '🖼️ Banners & Vídeos', icon: ImageIcon },
          { id: 'socialbot', label: '🤖 Comandos Socialbot', icon: Bot },
          { id: 'social', label: '📱 Redes Sociais (Meta)', icon: Instagram },
          { id: 'chat', label: '💬 Atendimento Unificado', icon: MessageCircle },
          { id: 'users', label: '👥 Hierarquia & Equipe', icon: Users },
          { id: 'finance', label: '💰 Finanças & DRE', icon: DollarSign },
          { id: 'settings', label: '⚙️ Configurações & Horários', icon: Settings }
        ].map((item) => {
          const IconComp = item.icon;
          const isActive = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition cursor-pointer ${
                isActive
                  ? 'bg-gradient-to-r from-[#5E3A22] to-[#3F2616] text-[#FAF6F0] shadow-md'
                  : 'border border-[#CFCAC0] bg-[#FAF8F5] text-[#45484F] hover:border-[#8B5A2B] hover:text-[#2A2018]'
              }`}
            >
              <IconComp className="h-3.5 w-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* ========================================================
          ABA: COMANDOS DO SOCIALBOT (AUTOMAÇÃO DE POSTS/STORIES/REELS)
          ======================================================== */}
      {tab === 'socialbot' && (
        <SocialbotPanel
          categories={overview?.categories || []}
          onNotify={notify}
        />
      )}

      {tab !== 'socialbot' && (
        <div className="rounded-3xl border border-[#C6BBAE] bg-gradient-to-br from-[#303237] via-[#372C24] to-[#422E21] p-5 sm:p-7 text-zinc-100 shadow-xl space-y-6">
      {/* ========================================================
          ABA 0: VISÃO GERAL & CONTROLE DE ROUPAGENS (ALMOÇO / JANTAR)
          ======================================================== */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-extrabold text-white">
                Painel Executivo & Controle de Roupagens (Almoço vs Jantar)
              </h2>
              <p className="text-xs text-zinc-300 mt-0.5">
                Monitore vendas, pratos por turno e visualize como o cliente enxerga o site de dia e de noite.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href="/?turno=almoco"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#F5E9DA] px-4 py-2 text-xs font-extrabold text-[#5E3B1E] hover:bg-white transition shadow"
              >
                ☀️ Visualizar Almoço
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <a
                href="/?turno=jantar"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#DFB98B] px-4 py-2 text-xs font-extrabold text-[#26170D] hover:bg-[#ECCBA2] transition shadow"
              >
                🌙 Visualizar Jantar
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-white/15 bg-zinc-900/70 p-4">
              <div className="text-[11px] uppercase text-zinc-400 font-bold">Total de Pedidos</div>
              <div className="mt-1 font-mono text-2xl font-extrabold text-white">{overview?.metrics?.totalOrders || 0}</div>
            </div>
            <div className="rounded-2xl border border-white/15 bg-zinc-900/70 p-4">
              <div className="text-[11px] uppercase text-zinc-400 font-bold">Receita Registrada</div>
              <div className="mt-1 font-mono text-2xl font-extrabold text-emerald-400">{formatCurrency(overview?.metrics?.simulatedRevenueCents || 0)}</div>
            </div>
            <div className="rounded-2xl border border-white/15 bg-zinc-900/70 p-4">
              <div className="text-[11px] uppercase text-zinc-400 font-bold">Pratos (Almoço / Jantar / Ambos)</div>
              <div className="mt-1 font-mono text-lg font-extrabold text-amber-300">
                ☀️ {(overview?.products || []).filter((p) => p.meal_period === 'almoco').length} · 🌙 {(overview?.products || []).filter((p) => p.meal_period === 'jantar').length} · 🔄 {(overview?.products || []).filter((p) => !p.meal_period || p.meal_period === 'ambos').length}
              </div>
            </div>
            <div className="rounded-2xl border border-white/15 bg-zinc-900/70 p-4">
              <div className="text-[11px] uppercase text-zinc-400 font-bold">Contatos no Chat Unificado</div>
              <div className="mt-1 font-mono text-2xl font-extrabold text-white">{overview?.metrics?.totalContacts || 0}</div>
            </div>
          </div>

          {/* Controle Rápido do Modo de Exibição (Almoço / Jantar / Automático) */}
          <div className="rounded-3xl border border-white/15 bg-zinc-900/80 p-6 space-y-4">
            <div>
              <h3 className="font-display text-base font-bold text-white">
                Controle da Roupagem Ativa na Loja
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                No modo <strong>Automático</strong>, o site muda de cores e pratos automaticamente conforme o horário configurado ({settingsForm.lunch_start_hour} às {settingsForm.lunch_end_hour} = Almoço; {settingsForm.dinner_start_hour} às {settingsForm.dinner_end_hour} = Jantar).
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {[
                { id: 'auto', label: '⏱️ Automático pelo Horário' },
                { id: 'almoco', label: '☀️ Forçar Roupagem Almoço' },
                { id: 'jantar', label: '🌙 Forçar Roupagem Jantar' }
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleSaveSettings(null, { active_mode_override: m.id })}
                  className={`rounded-full px-4 py-2 text-xs font-extrabold transition cursor-pointer ${
                    settingsForm.active_mode_override === m.id
                      ? 'bg-[#DFB98B] text-[#26170D] shadow-md'
                      : 'border border-white/20 bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          ABA: CUPONS & ESTOQUE
          ======================================================== */}
      {tab === 'coupons' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-3xl border border-white/15 bg-zinc-900/80 p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-white">🏷️ Cupons de Desconto</h3>
            <form onSubmit={handleSaveCoupon} className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                placeholder="Código (ex: ALMOCO15)"
                value={couponForm.code}
                onChange={(e) => setCouponForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                className="rounded-xl border border-white/15 bg-zinc-800 px-3 py-2 text-xs text-white font-mono uppercase"
              />
              <select
                value={couponForm.discount_type}
                onChange={(e) => setCouponForm((f) => ({ ...f, discount_type: e.target.value }))}
                className="rounded-xl border border-white/15 bg-zinc-800 px-3 py-2 text-xs text-white"
              >
                <option value="percent">Percentual (%)</option>
                <option value="fixed">Valor Fixo (centavos)</option>
              </select>
              <input
                type="number"
                required
                placeholder="Valor do desconto"
                value={couponForm.discount_value}
                onChange={(e) => setCouponForm((f) => ({ ...f, discount_value: e.target.value }))}
                className="rounded-xl border border-white/15 bg-zinc-800 px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                placeholder="Pedido mínimo (R$)"
                value={couponForm.min_order}
                onChange={(e) => setCouponForm((f) => ({ ...f, min_order: e.target.value }))}
                className="rounded-xl border border-white/15 bg-zinc-800 px-3 py-2 text-xs text-white"
              />
              <button type="submit" className="sm:col-span-2 rounded-xl bg-amber-400 py-2.5 text-xs font-black text-zinc-950 hover:bg-amber-300 cursor-pointer">
                Criar / Atualizar Cupom
              </button>
            </form>

            <div className="space-y-2 pt-2 border-t border-white/10">
              {(overview?.coupons || []).map((c) => (
                <div key={c.id} className="flex items-center justify-between rounded-xl bg-zinc-800/70 px-3.5 py-2.5 text-xs">
                  <div>
                    <span className="font-mono font-extrabold text-amber-300">{c.code}</span>
                    <span className="ml-2 text-zinc-300">
                      {c.discount_type === 'percent' ? `${c.discount_value}% OFF` : formatCurrency(c.discount_value)}
                    </span>
                    <span className="ml-2 text-[10px] text-zinc-400">
                      (mín. {formatCurrency(c.min_order_cents)})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteCoupon(c.id)}
                    className="rounded-lg bg-red-950/50 p-1.5 text-red-300 hover:bg-red-900/60"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-white/15 bg-zinc-900/80 p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-white">📦 Movimentação Rápida de Estoque</h3>
            <form onSubmit={handleInventoryMove} className="space-y-3">
              <select
                value={invForm.productId}
                onChange={(e) => setInvForm((f) => ({ ...f, productId: e.target.value }))}
                className="w-full rounded-xl border border-white/15 bg-zinc-800 px-3 py-2 text-xs text-white"
              >
                {(overview?.products || []).map((p) => (
                  <option key={p.id} value={p.id}>{p.name} (Atual: {p.stock} un.)</option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={invForm.type}
                  onChange={(e) => setInvForm((f) => ({ ...f, type: e.target.value }))}
                  className="rounded-xl border border-white/15 bg-zinc-800 px-3 py-2 text-xs text-white"
                >
                  <option value="entrada">Entrada (+)</option>
                  <option value="saida">Saída (-)</option>
                  <option value="ajuste">Ajuste Exato (=)</option>
                </select>
                <input
                  type="number"
                  min="1"
                  required
                  value={invForm.quantity}
                  onChange={(e) => setInvForm((f) => ({ ...f, quantity: e.target.value }))}
                  className="rounded-xl border border-white/15 bg-zinc-800 px-3 py-2 text-xs text-white"
                />
              </div>
              <input
                type="text"
                placeholder="Motivo (ex: Produção do dia)"
                value={invForm.reason}
                onChange={(e) => setInvForm((f) => ({ ...f, reason: e.target.value }))}
                className="w-full rounded-xl border border-white/15 bg-zinc-800 px-3 py-2 text-xs text-white"
              />
              <button type="submit" className="w-full rounded-xl bg-amber-400 py-2.5 text-xs font-black text-zinc-950 hover:bg-amber-300 cursor-pointer">
                Registrar Movimentação
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          ABA 1: KDS (KITCHEN DISPLAY SYSTEM / TELA DE PRODUÇÃO)
          ======================================================== */}
      {tab === 'kds' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-extrabold text-white flex items-center gap-2">
                <ChefHat className="h-6 w-6 text-amber-400" />
                KDS — Gestão de Pedidos na Cozinha
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Acompanhe o tempo de produção e avance as etapas com 1 clique. O cliente vê ao vivo!
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-zinc-300">
              <span className="flex h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
              <span>{kdsOrders.length} pedido(s) em produção</span>
            </div>
          </div>

          {kdsOrders.length === 0 ? (
            <div className="rounded-3xl border border-white/10 bg-zinc-900/60 p-16 text-center text-zinc-400 space-y-3">
              <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400" />
              <h3 className="text-base font-bold text-white">Cozinha em dia!</h3>
              <p className="text-xs">Nenhum pedido pendente de preparo ou entrega no momento.</p>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {kdsOrders.map((o) => {
                const stageMap = {
                  recebido: { label: 'Recebido', next: 'Confirmar Pedido', color: 'bg-zinc-800 text-zinc-200 border-zinc-700' },
                  confirmado: { label: 'Confirmado', next: 'Iniciar Preparo (No Fogo)', color: 'bg-amber-500/20 text-amber-300 border-amber-500/30' },
                  em_preparo: { label: 'No Fogo / Preparando', next: 'Marcar como Pronto', color: 'bg-orange-500/20 text-orange-300 border-orange-500/30' },
                  pronto: { label: 'Pronto na Bancada', next: 'Despachar Entrega', color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' },
                  saiu_entrega: { label: 'Saiu para Entrega', next: 'Marcar como Entregue', color: 'bg-blue-500/20 text-blue-300 border-blue-500/30' }
                };

                const currentInfo = stageMap[o.order_status] || { label: o.order_status, next: 'Avançar Etapa' };

                return (
                  <div
                    key={o.id}
                    className="flex flex-col justify-between overflow-hidden rounded-3xl border border-white/15 bg-zinc-900/90 p-5 shadow-2xl backdrop-blur-md space-y-4"
                  >
                    <div>
                      {/* Topo do Card KDS */}
                      <div className="flex items-center justify-between border-b border-white/10 pb-3">
                        <div>
                          <span className="font-mono text-sm font-extrabold text-amber-400">
                            #{o.order_code}
                          </span>
                          <span className="ml-2 rounded-full bg-zinc-800 px-2 py-0.5 text-[10px] font-bold text-zinc-300">
                            {o.delivery_type === 'retirada' ? 'Balcão' : 'Delivery'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-amber-300 font-mono">
                          <Clock className="h-3.5 w-3.5" />
                          <span>{o.elapsedMinutes || 0} min atrás</span>
                        </div>
                      </div>

                      {/* Status Atual */}
                      <div className="mt-3">
                        <span className={`inline-block rounded-xl border px-3 py-1 text-xs font-bold ${currentInfo.color}`}>
                          Etapa: {currentInfo.label}
                        </span>
                      </div>

                      {/* Itens do Pedido */}
                      <div className="mt-4 space-y-2">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                          Pratos ({o.total_items} itens):
                        </div>
                        <div className="space-y-1.5">
                          {o.items?.map((it) => (
                            <div key={it.id} className="rounded-xl bg-zinc-800/60 p-2 text-xs">
                              <div className="flex justify-between font-bold text-white">
                                <span>{it.quantity}x {it.name}</span>
                              </div>
                              {it.selected_options && (
                                <div className="text-[10px] text-amber-300/80 mt-0.5">
                                  {it.selected_options}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Observação do Cliente */}
                      {o.notes && (
                        <div className="mt-3 rounded-xl border border-amber-500/20 bg-amber-950/20 p-2.5 text-xs text-amber-200">
                          <strong>Obs: </strong>{o.notes}
                        </div>
                      )}
                    </div>

                    {/* Botão de Avanço com 1 Clique */}
                    <div className="pt-2 border-t border-white/10">
                      <button
                        type="button"
                        onClick={() => handleAdvanceStage(o.id, o.order_status)}
                        className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-amber-400 py-3 text-xs font-black text-zinc-950 hover:bg-amber-300 transition shadow-lg cursor-pointer"
                      >
                        <Flame className="h-4 w-4" />
                        <span>{currentInfo.next}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================
          ABA 2: TODOS OS PEDIDOS (HISTÓRICO COMPLETO)
          ======================================================== */}
      {tab === 'orders' && (
        <div className="space-y-6">
          <h2 className="font-display text-xl font-extrabold text-white">
            Histórico Completo de Pedidos
          </h2>

          <div className="overflow-x-auto rounded-3xl border border-white/10 bg-zinc-900/80 shadow-2xl">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 bg-zinc-950/60 text-zinc-400 uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="p-4">Código</th>
                  <th className="p-4">Cliente</th>
                  <th className="p-4">Tipo</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Valor Total</th>
                  <th className="p-4">Horário</th>
                  <th className="p-4">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-zinc-300">
                {overview?.orders?.map((ord) => (
                  <tr key={ord.id} className="hover:bg-white/5 transition">
                    <td className="p-4 font-mono font-bold text-amber-400">
                      #{ord.order_code}
                    </td>
                    <td className="p-4">
                      <div className="font-bold text-white">{ord.customer_name}</div>
                      <div className="text-[10px] text-zinc-400">{ord.customer_phone || ord.customer_email}</div>
                    </td>
                    <td className="p-4">
                      <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-[10px] uppercase font-bold">
                        {ord.delivery_type === 'retirada' ? 'Retirada' : 'Delivery'}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className="rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-300 uppercase">
                        {ord.order_status}
                      </span>
                    </td>
                    <td className="p-4 font-mono font-bold text-white">
                      {formatCurrency(ord.total_cents)}
                    </td>
                    <td className="p-4 text-zinc-400">
                      {new Date(ord.created_at).toLocaleString('pt-BR')}
                    </td>
                    <td className="p-4">
                      <button
                        type="button"
                        onClick={() => onNavigate(`/rastreio/${ord.order_code}`)}
                        className="rounded-full border border-white/20 bg-zinc-800 px-3 py-1 text-[11px] font-bold text-zinc-200 hover:bg-zinc-700 transition"
                      >
                        Ver Rastreio
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================
          ABA 3: CARDÁPIO & PRATOS (CADASTRO COM DETALHES DO NICHO)
          ======================================================== */}
      {tab === 'products' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-xl font-extrabold text-white">
                Gestão do Cardápio & Pratos
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Cadastre informações específicas para comida: tempo de preparo, rendimento, ingredientes e tags dietéticas.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingProdId(null);
                setProdForm({
                  name: '',
                  sku: `SKU-${Date.now().toString().slice(-4)}`,
                  brand: 'Cozinha Artesanal',
                  category_slug: 'burgers',
                  price: '',
                  original_price: '',
                  cost: '',
                  stock: '30',
                  prep_time_minutes: '20',
                  portion_size: 'Individual (aprox. 400g)',
                  ingredients: '',
                  dietary_tags: 'Artesanal, Favorito do Chef',
                  image_url: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80',
                  video_url: '',
                  meal_period: 'ambos',
                  short_description: '',
                  featured: true
                });
                setShowProdForm(true);
              }}
              className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-5 py-2.5 text-xs font-black text-zinc-950 hover:bg-amber-300 transition shadow-lg cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Cadastrar Prato
            </button>
          </div>

          {/* Filtro por Turno (Almoço / Jantar / Ambos) + Nova Categoria */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border border-white/10 bg-zinc-900/60 p-3.5">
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
                  className={`rounded-full px-3 py-1 text-xs font-bold cursor-pointer transition ${
                    mealFilter === f.id ? 'bg-amber-400 text-zinc-950' : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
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
                className="rounded-full border border-white/15 bg-zinc-800 px-3 py-1 text-xs text-white focus:outline-none"
              />
              <button type="submit" className="rounded-full bg-zinc-700 px-3 py-1 text-xs font-bold text-white hover:bg-zinc-600 cursor-pointer">
                + Categoria
              </button>
            </form>
          </div>

          {/* Grid de Pratos Cadastrados */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {(overview?.products || [])
              .filter((p) => mealFilter === 'todos' || (p.meal_period || 'ambos') === mealFilter)
              .map((p) => (
              <div
                key={p.id}
                className="flex flex-col justify-between rounded-3xl border border-white/10 bg-zinc-900/80 p-5 shadow-xl backdrop-blur-md space-y-3"
              >
                <div className="space-y-3">
                  <div className="aspect-16/9 overflow-hidden rounded-2xl bg-zinc-950">
                    <img
                      src={p.image_url || 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=600&q=80'}
                      alt={p.name}
                      className="h-full w-full object-cover"
                    />
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-bold text-amber-300 uppercase">
                        {p.category_slug}
                      </span>
                      <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-zinc-200">
                        {p.meal_period === 'almoco' ? '☀️ Almoço' : p.meal_period === 'jantar' ? '🌙 Jantar' : '☀️🌙 Ambos'}
                      </span>
                      <span className="text-xs text-zinc-400">⏱️ {p.prep_time_minutes || 20} min</span>
                      {p.video_url && (
                        <span className="rounded-full bg-pink-500/20 border border-pink-500/30 px-2 py-0.5 text-[10px] font-bold text-pink-300">
                          🎬 Reels
                        </span>
                      )}
                    </div>
                    <h3 className="font-bold text-base text-white mt-1 line-clamp-1">{p.name}</h3>
                    <p className="text-xs text-zinc-400 line-clamp-2 mt-0.5">{p.short_description}</p>
                  </div>

                  <div className="flex items-baseline justify-between pt-2 border-t border-white/10">
                    <span className="font-mono text-base font-extrabold text-amber-400">
                      {formatCurrency(p.price_cents)}
                    </span>
                    <span className="text-xs text-zinc-400">{p.portion_size}</span>
                  </div>
                </div>

                <div className="flex gap-2 pt-2 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProdId(p.id);
                      setProdForm({
                        name: p.name,
                        sku: p.sku,
                        brand: p.brand || 'Cozinha Artesanal',
                        category_slug: p.category_slug,
                        price: reaisFromCents(p.price_cents),
                        original_price: reaisFromCents(p.original_price_cents),
                        cost: reaisFromCents(p.cost_cents),
                        stock: String(p.stock),
                        prep_time_minutes: String(p.prep_time_minutes || 20),
                        portion_size: p.portion_size || 'Individual',
                        ingredients: p.ingredients || '',
                        dietary_tags: Array.isArray(p.dietary_tags) ? p.dietary_tags.join(', ') : (p.dietary_tags || ''),
                        image_url: p.image_url || '',
                        video_url: p.video_url || '',
                        meal_period: p.meal_period || 'ambos',
                        short_description: p.short_description || '',
                        featured: Boolean(p.featured)
                      });
                      setShowProdForm(true);
                    }}
                    className="flex-1 rounded-full border border-white/20 bg-zinc-800 py-2 text-center text-xs font-semibold text-zinc-200 hover:bg-zinc-700 transition"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteProduct(p.id)}
                    className="rounded-full border border-red-500/30 bg-red-950/40 px-3 py-2 text-red-300 hover:bg-red-900/50 transition"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================
          ABA 4: BANNERS & VÍDEOS (SLOTS PRÉ-DETERMINADOS)
          ======================================================== */}
      {tab === 'banners' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-extrabold text-white">
                Espaços Pré-determinados de Banners e Vídeos
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Configure os 4 espaços fixos no site para exibir promoções, vídeos da cozinha ou chamadas VIP sem quebrar a harmonia do layout.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingBannerId(null);
                setBannerForm({
                  slot: 'hero_top',
                  title: '',
                  subtitle: '',
                  media_type: 'image',
                  media_url: '',
                  link_url: '#cardapio',
                  button_text: 'Ver Cardápio',
                  badge_text: 'Destaque',
                  active: true,
                  sort_order: '1'
                });
                setShowBannerForm(true);
              }}
              className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-5 py-2.5 text-xs font-black text-zinc-950 hover:bg-amber-300 transition shadow-lg cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Adicionar Banner / Vídeo
            </button>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {BANNER_SLOT_OPTIONS.map((slot) => {
              const currentBanners = overview?.banners?.filter((b) => b.slot === slot.value) || [];

              return (
                <div
                  key={slot.value}
                  className="rounded-3xl border border-white/15 bg-zinc-900/80 p-6 shadow-xl backdrop-blur-md space-y-4"
                >
                  <div className="border-b border-white/10 pb-3">
                    <span className="font-bold text-sm text-amber-400">{slot.label}</span>
                    <p className="text-[11px] text-zinc-400 mt-0.5">{slot.desc}</p>
                  </div>

                  {currentBanners.length === 0 ? (
                    <div className="py-6 text-center text-xs text-zinc-500 italic">
                      Nenhum banner ativo configurado para este slot.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {currentBanners.map((b) => (
                        <div
                          key={b.id}
                          className="flex items-center gap-3 rounded-2xl border border-white/10 bg-zinc-800/60 p-3"
                        >
                          {b.media_type === 'video' ? (
                            <div className="flex h-14 w-20 shrink-0 items-center justify-center rounded-xl bg-zinc-950 text-amber-400">
                              <Video className="h-6 w-6" />
                            </div>
                          ) : (
                            <img
                              src={b.media_url}
                              alt={b.title}
                              className="h-14 w-20 shrink-0 rounded-xl object-cover"
                            />
                          )}

                          <div className="flex-1 min-w-0">
                            <h4 className="font-bold text-xs text-white truncate">{b.title}</h4>
                            <p className="text-[10px] text-zinc-400 truncate mt-0.5">{b.subtitle || 'Sem subtítulo'}</p>
                            <span className="mt-1 inline-block rounded bg-amber-400/20 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">
                              {b.media_type === 'video' ? 'Vídeo' : 'Imagem'}
                            </span>
                          </div>

                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingBannerId(b.id);
                                setBannerForm({
                                  slot: b.slot,
                                  title: b.title,
                                  subtitle: b.subtitle || '',
                                  media_type: b.media_type,
                                  media_url: b.media_url,
                                  link_url: b.link_url || '',
                                  button_text: b.button_text || '',
                                  badge_text: b.badge_text || '',
                                  active: Boolean(b.active),
                                  sort_order: String(b.sort_order || 1)
                                });
                                setShowBannerForm(true);
                              }}
                              className="rounded-lg border border-white/10 bg-zinc-700 p-2 text-zinc-200 hover:bg-zinc-600"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteBanner(b.id)}
                              className="rounded-lg border border-red-500/20 bg-red-950/40 p-2 text-red-300 hover:bg-red-900/50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ========================================================
          ABA 5: REDES SOCIAIS (META / INSTAGRAM & FACEBOOK)
          ======================================================== */}
      {tab === 'social' && (
        <div className="space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-white/10 pb-5">
            <div>
              <h2 className="font-display text-xl font-extrabold text-white flex items-center gap-2">
                <Instagram className="h-6 w-6 text-pink-400" />
                Central de Redes Sociais (Instagram & Facebook)
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Conecte a conta do Instagram e Facebook para que seu cliente possa publicar pratos diretamente por dentro do próprio site.
              </p>
            </div>
          </div>

          <div className="grid gap-8 lg:grid-cols-12">
            {/* Compositor de Postagens */}
            <div className="space-y-4 lg:col-span-7">
              <div className="rounded-3xl border border-white/15 bg-zinc-900/80 p-6 shadow-2xl backdrop-blur-md space-y-4">
                <h3 className="font-display text-base font-extrabold text-white flex items-center gap-2">
                  <Share2 className="h-4 w-4 text-amber-400" />
                  Criar Nova Publicação para as Redes
                </h3>

                <form onSubmit={handlePublishSocial} className="space-y-4">
                  {/* Seleção de Plataformas */}
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                      Onde publicar?
                    </label>
                    <div className="mt-2 flex gap-4">
                      <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={socialPostForm.platforms.includes('instagram')}
                          onChange={(e) => {
                            const next = e.target.checked
                              ? [...socialPostForm.platforms, 'instagram']
                              : socialPostForm.platforms.filter((p) => p !== 'instagram');
                            setSocialPostForm((prev) => ({ ...prev, platforms: next }));
                          }}
                          className="rounded text-pink-500 focus:ring-0"
                        />
                        <span className="flex items-center gap-1 text-pink-300">
                          <Instagram className="h-4 w-4" /> Instagram Feed
                        </span>
                      </label>

                      <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={socialPostForm.platforms.includes('facebook')}
                          onChange={(e) => {
                            const next = e.target.checked
                              ? [...socialPostForm.platforms, 'facebook']
                              : socialPostForm.platforms.filter((p) => p !== 'facebook');
                            setSocialPostForm((prev) => ({ ...prev, platforms: next }));
                          }}
                          className="rounded text-blue-500 focus:ring-0"
                        />
                        <span className="flex items-center gap-1 text-blue-300">
                          <Globe className="h-4 w-4" /> Facebook Page
                        </span>
                      </label>
                    </div>
                  </div>

                  {/* Imagem do Prato */}
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                      URL da Imagem do Prato / Foto
                    </label>
                    <input
                      type="url"
                      required
                      value={socialPostForm.media_url}
                      onChange={(e) => setSocialPostForm((prev) => ({ ...prev, media_url: e.target.value }))}
                      className="mt-1 w-full rounded-2xl border border-white/15 bg-zinc-800 px-4 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                    />
                  </div>

                  {/* Legenda com Contador */}
                  <div>
                    <div className="flex justify-between text-xs font-bold uppercase tracking-wider text-zinc-400">
                      <span>Legenda do Post</span>
                      <span className="font-mono text-zinc-500">{socialPostForm.caption.length}/2200</span>
                    </div>
                    <textarea
                      rows={5}
                      required
                      value={socialPostForm.caption}
                      onChange={(e) => setSocialPostForm((prev) => ({ ...prev, caption: e.target.value }))}
                      className="mt-1 w-full rounded-2xl border border-white/15 bg-zinc-800 p-3 text-xs text-white placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
                    />
                  </div>

                  {/* Sugestões de Hashtags Gastronômicas */}
                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    <span className="text-zinc-500">Adicionar hashtags:</span>
                    {['#gastronomia', '#burgerartesanal', '#pizzalover', '#delivery', '#feitoemcasa'].map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setSocialPostForm((prev) => ({ ...prev, caption: `${prev.caption} ${tag}` }))}
                        className="rounded-full bg-zinc-800 px-2 py-0.5 text-amber-300 hover:bg-zinc-700"
                      >
                        {tag}
                      </button>
                    ))}
                  </div>

                  <button
                    type="submit"
                    disabled={publishingSocial}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-pink-600 to-purple-600 py-3.5 text-xs font-black text-white hover:opacity-90 transition shadow-xl cursor-pointer disabled:opacity-50"
                  >
                    <Send className="h-4 w-4" />
                    <span>{publishingSocial ? 'Publicando...' : 'Publicar Agora no Instagram & Facebook'}</span>
                  </button>
                </form>
              </div>

              {/* Histórico de Posts Publicados */}
              <div className="rounded-3xl border border-white/15 bg-zinc-900/60 p-6 space-y-3">
                <h4 className="font-bold text-xs uppercase tracking-wider text-zinc-400">
                  Histórico de Postagens
                </h4>
                {socialPosts.length === 0 ? (
                  <p className="text-xs text-zinc-500 italic">Nenhuma publicação registrada ainda.</p>
                ) : (
                  <div className="space-y-2">
                    {socialPosts.slice(0, 5).map((sp) => (
                      <div key={sp.id} className="flex items-center gap-3 rounded-2xl bg-zinc-800/40 p-3 text-xs">
                        <img src={sp.media_url} alt="" className="h-10 w-10 rounded-xl object-cover" />
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-white truncate">{sp.caption}</p>
                          <span className="text-[10px] text-zinc-400">
                            Status: <strong className="text-amber-400">{sp.status}</strong> • {new Date(sp.created_at).toLocaleDateString('pt-BR')}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Configuração da Conexão Meta & Preview Mockup */}
            <div className="space-y-6 lg:col-span-5">
              {/* Preview no Estilo Mockup Instagram */}
              <div className="rounded-3xl border border-white/20 bg-zinc-950 p-4 shadow-2xl">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-white">
                    <div className="h-7 w-7 rounded-full bg-gradient-to-tr from-yellow-400 via-pink-500 to-purple-600 p-0.5">
                      <div className="h-full w-full rounded-full bg-zinc-950 flex items-center justify-center text-[10px]">
                        🍕
                      </div>
                    </div>
                    <span>labellatavolamodelo</span>
                  </div>
                  <span className="text-[10px] text-zinc-500">Preview Feed</span>
                </div>

                <div className="mt-3 aspect-square overflow-hidden rounded-2xl bg-zinc-900">
                  <img
                    src={socialPostForm.media_url}
                    alt="Preview"
                    className="h-full w-full object-cover"
                  />
                </div>

                <div className="mt-3 space-y-1.5 text-xs">
                  <div className="font-bold text-white">Curtido por labellatavolamodelo e outras pessoas</div>
                  <p className="text-zinc-300 text-[11px] line-clamp-3">
                    <strong>labellatavolamodelo</strong> {socialPostForm.caption}
                  </p>
                </div>
              </div>

              {/* Formulário de Configuração das Credenciais Meta */}
              <div className="rounded-3xl border border-white/15 bg-zinc-900/90 p-6 space-y-4">
                <h3 className="font-display text-sm font-extrabold text-white flex items-center gap-2">
                  <Settings className="h-4 w-4 text-amber-400" />
                  Conexão Meta Graph API (Instagram & Facebook)
                </h3>
                <p className="text-[11px] text-zinc-400 leading-relaxed">
                  Insira as credenciais do seu aplicativo Meta for Developers para publicar de forma 100% nativa. Se preferir, pode manter sem chaves para operar em modo demonstração.
                </p>

                <form onSubmit={handleSaveSocialConfig} className="space-y-3">
                  <div>
                    <label className="text-[10px] font-bold uppercase text-zinc-400">Meta App ID</label>
                    <input
                      type="text"
                      placeholder="Ex: 123456789012345"
                      value={socialConfig.meta_app_id}
                      onChange={(e) => setSocialConfig((prev) => ({ ...prev, meta_app_id: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-white/15 bg-zinc-800 px-3 py-1.5 text-xs text-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold uppercase text-zinc-400">Instagram Business Account ID</label>
                    <input
                      type="text"
                      placeholder="Ex: 17841400000000000"
                      value={socialConfig.meta_ig_account_id}
                      onChange={(e) => setSocialConfig((prev) => ({ ...prev, meta_ig_account_id: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-white/15 bg-zinc-800 px-3 py-1.5 text-xs text-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold uppercase text-zinc-400">Facebook Page ID</label>
                    <input
                      type="text"
                      placeholder="Ex: 100234567890123"
                      value={socialConfig.meta_fb_page_id}
                      onChange={(e) => setSocialConfig((prev) => ({ ...prev, meta_fb_page_id: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-white/15 bg-zinc-800 px-3 py-1.5 text-xs text-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold uppercase text-zinc-400">Page Access Token (Long-lived)</label>
                    <input
                      type="password"
                      placeholder="Cole o token EAABw..."
                      value={socialConfig.meta_access_token}
                      onChange={(e) => setSocialConfig((prev) => ({ ...prev, meta_access_token: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-white/15 bg-zinc-800 px-3 py-1.5 text-xs text-white focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full rounded-xl bg-amber-400 py-2.5 text-xs font-bold text-zinc-950 hover:bg-amber-300 transition"
                  >
                    Salvar Credenciais Meta
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          ABA 6: ATENDIMENTO UNIFICADO COM BOTÃO "ASSUMIR ATENDIMENTO"
          ======================================================== */}
      {tab === 'chat' && (
        <div className="space-y-6">
          <div>
            <h2 className="font-display text-xl font-extrabold text-white flex items-center gap-2">
              <MessageCircle className="h-6 w-6 text-amber-400" />
              Central de Atendimento Unificado (Site, Instagram & Facebook)
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Concentre todas as conversas em um único lugar. Use o botão "Assumir Atendimento" para pausar o bot e atender o cliente pessoalmente.
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-12 h-[600px] rounded-3xl border border-white/15 bg-zinc-900/80 overflow-hidden shadow-2xl">
            {/* Lista de Contatos / Conversas */}
            <div className="border-r border-white/10 lg:col-span-4 flex flex-col bg-zinc-950/60">
              <div className="p-4 border-b border-white/10 font-bold text-xs uppercase tracking-wider text-zinc-400">
                Conversas Ativas ({contacts.length})
              </div>
              <div className="flex-1 overflow-y-auto divide-y divide-white/5">
                {contacts.map((c) => {
                  const isSelected = selectedContact?.id === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={async () => {
                        setSelectedContact(c);
                        const msgs = await apiRequest(`/api/admin/conversations/${c.id}`);
                        setConvMessages(msgs.messages || []);
                      }}
                      className={`w-full p-4 text-left transition flex flex-col gap-1 ${
                        isSelected ? 'bg-amber-400/15 border-l-4 border-amber-400' : 'hover:bg-white/5'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs text-white truncate">{c.display_name}</span>
                        <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[9px] uppercase font-bold text-zinc-300">
                          {c.last_channel}
                        </span>
                      </div>
                      <div className="text-[11px] text-zinc-400 truncate">
                        {c.last_message || 'Iniciou conversa'}
                      </div>
                      <div className="flex items-center justify-between text-[10px] mt-1">
                        <span className="font-mono text-amber-400 font-bold">{c.contact_code}</span>
                        {c.bot_paused ? (
                          <span className="text-amber-300 font-bold">● Atendimento Humano</span>
                        ) : (
                          <span className="text-emerald-400">● IA Ativa</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Janela de Mensagens */}
            <div className="lg:col-span-8 flex flex-col justify-between bg-zinc-900/50">
              {selectedContact ? (
                <>
                  {/* Topo do Chat */}
                  <div className="p-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 bg-zinc-950/40">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-sm text-white">{selectedContact.display_name}</h3>
                        <span className="font-mono text-xs font-bold text-amber-400">
                          ({selectedContact.contact_code})
                        </span>
                      </div>
                      <div className="text-[11px] text-zinc-400 mt-0.5">
                        Canal: <strong>{selectedContact.last_channel}</strong>
                        {selectedContact.assigned_human && (
                          <span className="text-amber-300 ml-2">
                            • Assumido por: <strong>{selectedContact.assigned_human}</strong>
                          </span>
                        )}
                      </div>
                    </div>

                    {/* BOTÕES: ASSUMIR ATENDIMENTO OU DEVOLVER PARA A IA */}
                    <div>
                      {!selectedContact.bot_paused ? (
                        <button
                          type="button"
                          onClick={() => handleTakeover(selectedContact.id)}
                          className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-5 py-2 text-xs font-black text-zinc-950 hover:bg-amber-300 transition shadow-lg cursor-pointer"
                        >
                          <UserCheck className="h-4 w-4" />
                          <span>Assumir Atendimento</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleResumeBot(selectedContact.id)}
                          className="inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-500/20 px-4 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/30 transition cursor-pointer"
                        >
                          <Sparkles className="h-4 w-4" />
                          <span>Devolver para a IA</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Mensagens */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-3">
                    {convMessages.map((m) => {
                      const isUser = m.direction === 'in';
                      return (
                        <div key={m.id} className={`flex flex-col ${isUser ? 'items-start' : 'items-end'}`}>
                          <div className="mb-0.5 flex items-center gap-1 text-[10px] text-zinc-400">
                            <span>{m.sender_name || (isUser ? 'Cliente' : 'Atendente')}</span>
                            <span className="text-[9px] uppercase">({m.channel})</span>
                          </div>
                          <div
                            className={`max-w-[80%] whitespace-pre-line rounded-2xl p-3 text-xs leading-relaxed ${
                              isUser
                                ? 'bg-zinc-800 text-zinc-100 rounded-bl-xs border border-white/10'
                                : 'bg-amber-400 text-zinc-950 font-medium rounded-br-xs shadow'
                            }`}
                          >
                            {m.body}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Resposta Manual */}
                  <form onSubmit={handleSendReply} className="p-3 border-t border-white/10 bg-zinc-950/80 flex gap-2">
                    <input
                      type="text"
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder={selectedContact.bot_paused ? 'Digite sua resposta como atendente humano...' : 'Clique em "Assumir Atendimento" ou envie para responder manualmente...'}
                      className="flex-1 rounded-2xl border border-white/15 bg-zinc-900 px-4 py-2.5 text-xs text-white placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="rounded-2xl bg-amber-400 px-5 text-xs font-bold text-zinc-950 hover:bg-amber-300 transition cursor-pointer"
                    >
                      Enviar
                    </button>
                  </form>
                </>
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-zinc-500">
                  Selecione uma conversa ao lado para visualizar e interagir.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          ABA 7: HIERARQUIA & GESTÃO DE EQUIPE (ADMIN > GERÊNCIAS 1-4 > FUNCIONÁRIO > CLIENTE)
          ======================================================== */}
      {tab === 'users' && (
        <div className="space-y-8">
          <div>
            <h2 className="font-display text-xl font-extrabold text-white flex items-center gap-2">
              <Users className="h-6 w-6 text-amber-400" />
              Hierarquia de Contas & Equipe
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Estrutura rigorosa: <strong>Administrador Geral &gt; Gerência (1 até 4) &gt; Funcionário &gt; Cliente</strong>
            </p>
          </div>

          <div className="grid gap-8 lg:grid-cols-12">
            {/* Tabela de Contas Cadastradas */}
            <div className="space-y-4 lg:col-span-8">
              <div className="overflow-x-auto rounded-3xl border border-white/10 bg-zinc-900/80 shadow-2xl">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/10 bg-zinc-950/60 text-zinc-400 uppercase text-[10px] tracking-wider">
                    <tr>
                      <th className="p-4">Colaborador</th>
                      <th className="p-4">Nível de Hierarquia</th>
                      <th className="p-4">Status</th>
                      <th className="p-4">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-zinc-300">
                    {overview?.users?.map((u) => (
                      <tr key={u.id} className="hover:bg-white/5 transition">
                        <td className="p-4">
                          <div className="font-bold text-white">{u.name}</div>
                          <div className="text-[10px] text-zinc-400">{u.email}</div>
                        </td>
                        <td className="p-4">
                          <select
                            value={u.role}
                            disabled={user.role !== 'admin' || u.id === user.id}
                            onChange={(e) => handleChangeUserRole(u.id, e.target.value)}
                            className="rounded-xl border border-white/15 bg-zinc-800 px-3 py-1 text-xs text-white focus:border-amber-400 focus:outline-none"
                          >
                            {HIERARCHY_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="p-4">
                          <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            u.active ? 'bg-emerald-500/20 text-emerald-300' : 'bg-red-500/20 text-red-300'
                          }`}>
                            {u.active ? 'Ativo' : 'Inativo'}
                          </span>
                        </td>
                        <td className="p-4">
                          {u.id !== user.id && user.role === 'admin' && (
                            <button
                              type="button"
                              onClick={() => handleToggleUserActive(u.id)}
                              className="rounded-full border border-white/20 bg-zinc-800 px-3 py-1 text-[11px] font-semibold text-zinc-300 hover:bg-zinc-700"
                            >
                              {u.active ? 'Desativar' : 'Ativar'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Cadastrar Novo Colaborador */}
            <div className="lg:col-span-4">
              <div className="rounded-3xl border border-white/15 bg-zinc-900/90 p-6 shadow-2xl backdrop-blur-md space-y-4">
                <h3 className="font-display text-base font-extrabold text-white flex items-center gap-2">
                  <UserPlus className="h-4 w-4 text-amber-400" />
                  Cadastrar Novo Usuário
                </h3>

                {userFormError && (
                  <div className="rounded-2xl border border-red-500/30 bg-red-950/40 p-3 text-xs text-red-300">
                    {userFormError}
                  </div>
                )}

                <form onSubmit={handleCreateUser} className="space-y-3">
                  <div>
                    <label className="text-[10px] font-bold uppercase text-zinc-400">Nome Completo</label>
                    <input
                      type="text"
                      required
                      value={userForm.name}
                      onChange={(e) => setUserForm((prev) => ({ ...prev, name: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-white/15 bg-zinc-800 px-3 py-2 text-xs text-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold uppercase text-zinc-400">E-mail</label>
                    <input
                      type="email"
                      required
                      value={userForm.email}
                      onChange={(e) => setUserForm((prev) => ({ ...prev, email: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-white/15 bg-zinc-800 px-3 py-2 text-xs text-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold uppercase text-zinc-400">Nível na Hierarquia</label>
                    <select
                      value={userForm.role}
                      onChange={(e) => setUserForm((prev) => ({ ...prev, role: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-white/15 bg-zinc-800 px-3 py-2 text-xs text-white focus:outline-none"
                    >
                      {HIERARCHY_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold uppercase text-zinc-400">Senha Segura</label>
                    <input
                      type="password"
                      required
                      placeholder="Mínimo 8 caracteres (Maiúsc., número, especial)"
                      value={userForm.password}
                      onChange={(e) => setUserForm((prev) => ({ ...prev, password: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-white/15 bg-zinc-800 px-3 py-2 text-xs text-white focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full rounded-xl bg-amber-400 py-3 text-xs font-black text-zinc-950 hover:bg-amber-300 transition shadow cursor-pointer"
                  >
                    Criar Usuário na Hierarquia
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          ABA 8: FINANCEIRO & DRE
          ======================================================== */}
      {tab === 'finance' && finance && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-extrabold text-white">
              Painel Financeiro & DRE Gastronômico
            </h2>
            <a
              href="/api/admin/finance/export.csv"
              download
              className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-zinc-800 px-4 py-2 text-xs font-bold text-white hover:bg-zinc-700"
            >
              <Download className="h-4 w-4" />
              Exportar CSV
            </a>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-3xl border border-white/15 bg-zinc-900/80 p-5 shadow-xl">
              <span className="text-xs text-zinc-400 font-semibold">Faturamento Bruto (Pedidos)</span>
              <div className="font-mono text-2xl font-extrabold text-white mt-1">
                {formatCurrency(finance.dre?.grossRevenueCents || 0)}
              </div>
            </div>

            <div className="rounded-3xl border border-white/15 bg-zinc-900/80 p-5 shadow-xl">
              <span className="text-xs text-zinc-400 font-semibold">CMV dos Pratos (Custo Ingredientes)</span>
              <div className="font-mono text-2xl font-extrabold text-rose-400 mt-1">
                {formatCurrency(finance.dre?.cmvCents || 0)}
              </div>
            </div>

            <div className="rounded-3xl border border-white/15 bg-zinc-900/80 p-5 shadow-xl">
              <span className="text-xs text-zinc-400 font-semibold">Lucro Bruto</span>
              <div className="font-mono text-2xl font-extrabold text-emerald-400 mt-1">
                {formatCurrency(finance.dre?.grossProfitCents || 0)}
              </div>
            </div>

            <div className="rounded-3xl border border-white/15 bg-zinc-900/80 p-5 shadow-xl">
              <span className="text-xs text-zinc-400 font-semibold">Lucro Líquido Operacional</span>
              <div className="font-mono text-2xl font-extrabold text-amber-400 mt-1">
                {formatCurrency(finance.dre?.netProfitCents || 0)}
              </div>
            </div>
          </div>

          {/* Lançamento de Receitas e Despesas */}
          <div className="grid gap-6 lg:grid-cols-12">
            <form onSubmit={handleAddTransaction} className="lg:col-span-5 rounded-3xl border border-white/15 bg-zinc-900/80 p-5 space-y-3">
              <h3 className="font-display text-sm font-bold text-white">Novo Lançamento Financeiro</h3>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={txForm.type}
                  onChange={(e) => setTxForm((f) => ({ ...f, type: e.target.value }))}
                  className="rounded-xl border border-white/15 bg-zinc-800 px-3 py-2 text-xs text-white"
                >
                  <option value="despesa">Despesa (-)</option>
                  <option value="receita">Receita (+)</option>
                </select>
                <input
                  type="text"
                  required
                  placeholder="Valor (R$)"
                  value={txForm.amount}
                  onChange={(e) => setTxForm((f) => ({ ...f, amount: e.target.value }))}
                  className="rounded-xl border border-white/15 bg-zinc-800 px-3 py-2 text-xs text-white"
                />
              </div>
              <input
                type="text"
                placeholder="Categoria (ex: Insumos, Embalagens)"
                value={txForm.category}
                onChange={(e) => setTxForm((f) => ({ ...f, category: e.target.value }))}
                className="w-full rounded-xl border border-white/15 bg-zinc-800 px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                required
                placeholder="Descrição do lançamento"
                value={txForm.description}
                onChange={(e) => setTxForm((f) => ({ ...f, description: e.target.value }))}
                className="w-full rounded-xl border border-white/15 bg-zinc-800 px-3 py-2 text-xs text-white"
              />
              <button type="submit" className="w-full rounded-xl bg-amber-400 py-2.5 text-xs font-black text-zinc-950 hover:bg-amber-300 cursor-pointer">
                Lançar no Caixa
              </button>
            </form>

            <div className="lg:col-span-7 rounded-3xl border border-white/15 bg-zinc-900/80 p-5 space-y-3">
              <h3 className="font-display text-sm font-bold text-white">Últimos Lançamentos</h3>
              {(finance.transactions || []).length === 0 ? (
                <p className="text-xs text-zinc-400">Nenhum lançamento manual cadastrado.</p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {(finance.transactions || []).map((tx) => (
                    <div key={tx.id} className="flex items-center justify-between rounded-xl bg-zinc-800/70 px-3 py-2 text-xs">
                      <div>
                        <span className={`font-bold ${tx.type === 'receita' ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {tx.type === 'receita' ? '+' : '-'}{formatCurrency(tx.amount_cents)}
                        </span>
                        <span className="ml-2 text-white font-semibold">{tx.description}</span>
                        <span className="ml-2 text-[10px] text-zinc-400">({tx.category})</span>
                      </div>
                      <button type="button" onClick={() => handleDeleteTransaction(tx.id)} className="text-red-300 hover:text-red-200">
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

      {/* ========================================================
          ABA 9: CONFIGURAÇÕES GERAIS DA LOJA GASTRONÔMICA
          ======================================================== */}
      {tab === 'settings' && (
        <div className="space-y-6">
          <h2 className="font-display text-xl font-extrabold text-white">
            Configurações Gerais da Loja (Configurável pelo Administrador)
          </h2>

          <div className="rounded-3xl border border-white/15 bg-zinc-900/90 p-8 shadow-2xl backdrop-blur-md max-w-3xl">
            <form onSubmit={handleSaveSettings} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                    Nome da Loja / Restaurante
                  </label>
                  <input
                    type="text"
                    required
                    value={settingsForm.store_name}
                    onChange={(e) => setSettingsForm((prev) => ({ ...prev, store_name: e.target.value }))}
                    className="mt-1 w-full rounded-2xl border border-white/15 bg-zinc-800 px-4 py-2.5 text-xs text-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                    Slogan / Subtítulo
                  </label>
                  <input
                    type="text"
                    value={settingsForm.store_tagline}
                    onChange={(e) => setSettingsForm((prev) => ({ ...prev, store_tagline: e.target.value }))}
                    className="mt-1 w-full rounded-2xl border border-white/15 bg-zinc-800 px-4 py-2.5 text-xs text-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                    Tempo Médio de Preparo
                  </label>
                  <input
                    type="text"
                    value={settingsForm.prep_time_avg}
                    onChange={(e) => setSettingsForm((prev) => ({ ...prev, prep_time_avg: e.target.value }))}
                    className="mt-1 w-full rounded-2xl border border-white/15 bg-zinc-800 px-4 py-2.5 text-xs text-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                    Taxa de Entrega (R$)
                  </label>
                  <input
                    type="text"
                    value={settingsForm.delivery_fee}
                    onChange={(e) => setSettingsForm((prev) => ({ ...prev, delivery_fee: e.target.value }))}
                    className="mt-1 w-full rounded-2xl border border-white/15 bg-zinc-800 px-4 py-2.5 text-xs text-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                    Frete Grátis a partir de (R$)
                  </label>
                  <input
                    type="text"
                    value={settingsForm.free_shipping_min}
                    onChange={(e) => setSettingsForm((prev) => ({ ...prev, free_shipping_min: e.target.value }))}
                    className="mt-1 w-full rounded-2xl border border-white/15 bg-zinc-800 px-4 py-2.5 text-xs text-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                    Horário de Funcionamento
                  </label>
                  <input
                    type="text"
                    value={settingsForm.opening_hours}
                    onChange={(e) => setSettingsForm((prev) => ({ ...prev, opening_hours: e.target.value }))}
                    className="mt-1 w-full rounded-2xl border border-white/15 bg-zinc-800 px-4 py-2.5 text-xs text-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                    Endereço Físico
                  </label>
                  <input
                    type="text"
                    value={settingsForm.store_address}
                    onChange={(e) => setSettingsForm((prev) => ({ ...prev, store_address: e.target.value }))}
                    className="mt-1 w-full rounded-2xl border border-white/15 bg-zinc-800 px-4 py-2.5 text-xs text-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                    WhatsApp para Pedidos
                  </label>
                  <input
                    type="text"
                    value={settingsForm.whatsapp_number}
                    onChange={(e) => setSettingsForm((prev) => ({ ...prev, whatsapp_number: e.target.value }))}
                    className="mt-1 w-full rounded-2xl border border-white/15 bg-zinc-800 px-4 py-2.5 text-xs text-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                    Usuário do Instagram (@)
                  </label>
                  <input
                    type="text"
                    value={settingsForm.instagram_handle}
                    onChange={(e) => setSettingsForm((prev) => ({ ...prev, instagram_handle: e.target.value }))}
                    className="mt-1 w-full rounded-2xl border border-white/15 bg-zinc-800 px-4 py-2.5 text-xs text-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Horários das Roupagens Almoço & Jantar */}
              <div className="rounded-2xl border border-amber-400/25 bg-zinc-800/60 p-4 space-y-3">
                <div className="text-xs font-extrabold text-amber-300 uppercase tracking-wider">
                  ☀️🌙 Regras de Troca Automática: Almoço vs Jantar
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="text-[10px] font-bold uppercase text-zinc-400">Início Almoço</label>
                    <input
                      type="time"
                      value={settingsForm.lunch_start_hour}
                      onChange={(e) => setSettingsForm((prev) => ({ ...prev, lunch_start_hour: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-white/15 bg-zinc-900 px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase text-zinc-400">Fim Almoço</label>
                    <input
                      type="time"
                      value={settingsForm.lunch_end_hour}
                      onChange={(e) => setSettingsForm((prev) => ({ ...prev, lunch_end_hour: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-white/15 bg-zinc-900 px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase text-zinc-400">Modo de Exibição</label>
                    <select
                      value={settingsForm.active_mode_override}
                      onChange={(e) => setSettingsForm((prev) => ({ ...prev, active_mode_override: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-white/15 bg-zinc-900 px-3 py-2 text-xs text-white"
                    >
                      <option value="auto">Automático pelo Horário</option>
                      <option value="almoco">Forçar Almoço</option>
                      <option value="jantar">Forçar Jantar</option>
                    </select>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="rounded-2xl bg-amber-400 px-8 py-3.5 text-xs font-black text-zinc-950 hover:bg-amber-300 transition shadow cursor-pointer"
              >
                Salvar Configurações
              </button>
            </form>
          </div>
        </div>
      )}
        </div>
      )}

      {/* ========================================================
          MODAL: CADASTRAR / EDITAR PRATO GASTRONÔMICO
          ======================================================== */}
      {showProdForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm overflow-y-auto">
          <div className="w-full max-w-2xl rounded-3xl border border-white/20 bg-zinc-900 p-6 sm:p-8 shadow-2xl text-zinc-100 my-8 space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="font-display text-lg font-bold text-white">
                {editingProdId ? 'Editar Prato' : 'Cadastrar Novo Prato no Cardápio'}
              </h3>
              <button
                type="button"
                onClick={() => setShowProdForm(false)}
                className="rounded-full p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-[11px] font-bold uppercase text-zinc-400">Nome do Prato</label>
                  <input
                    type="text"
                    required
                    value={prodForm.name}
                    onChange={(e) => setProdForm((prev) => ({ ...prev, name: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-zinc-800 px-3 py-2 text-xs text-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold uppercase text-zinc-400">Categoria</label>
                  <select
                    value={prodForm.category_slug}
                    onChange={(e) => setProdForm((prev) => ({ ...prev, category_slug: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-zinc-800 px-3 py-2 text-xs text-white focus:outline-none"
                  >
                    {overview?.categories?.map((c) => (
                      <option key={c.slug} value={c.slug}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Classificação de Turno: Almoço / Jantar / Ambos */}
              <div>
                <label className="text-[11px] font-bold uppercase text-amber-300">
                  ☀️🌙 Disponibilidade no Cardápio (Almoço vs Jantar)
                </label>
                <select
                  value={prodForm.meal_period || 'ambos'}
                  onChange={(e) => setProdForm((prev) => ({ ...prev, meal_period: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-amber-400/30 bg-zinc-800 px-3 py-2 text-xs text-white focus:outline-none"
                >
                  <option value="ambos">☀️🌙 Almoço e Jantar (Disponível o dia todo)</option>
                  <option value="almoco">☀️ Somente Almoço (Cardápio Diurno)</option>
                  <option value="jantar">🌙 Somente Jantar (Cardápio Noturno)</option>
                </select>
              </div>

              {/* Tempo de Produção & Porção (NICHO COMIDA) */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-[11px] font-bold uppercase text-amber-400">
                    ⏱️ Tempo de Preparo / Produção (minutos)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="180"
                    required
                    value={prodForm.prep_time_minutes}
                    onChange={(e) => setProdForm((prev) => ({ ...prev, prep_time_minutes: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-zinc-800 px-3 py-2 text-xs text-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold uppercase text-amber-400">
                    👥 Rendimento / Serve quantas pessoas
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Individual (400g) ou Serve 2 pessoas"
                    value={prodForm.portion_size}
                    onChange={(e) => setProdForm((prev) => ({ ...prev, portion_size: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-zinc-800 px-3 py-2 text-xs text-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Ingredientes & Composição */}
              <div>
                <label className="text-[11px] font-bold uppercase text-zinc-400">
                  Ingredientes & Composição Detalhada
                </label>
                <textarea
                  rows={2}
                  placeholder="Ex: Blend Angus 180g, queijo gouda, cebola caramelizada, aioli trufado e pão brioche."
                  value={prodForm.ingredients}
                  onChange={(e) => setProdForm((prev) => ({ ...prev, ingredients: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-zinc-800 p-2.5 text-xs text-white focus:outline-none"
                />
              </div>

              {/* Preço e Custo */}
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="text-[11px] font-bold uppercase text-zinc-400">Preço de Venda (R$)</label>
                  <input
                    type="text"
                    required
                    value={prodForm.price}
                    onChange={(e) => setProdForm((prev) => ({ ...prev, price: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-zinc-800 px-3 py-2 text-xs text-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold uppercase text-zinc-400">Preço Original / De (R$)</label>
                  <input
                    type="text"
                    value={prodForm.original_price}
                    onChange={(e) => setProdForm((prev) => ({ ...prev, original_price: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-zinc-800 px-3 py-2 text-xs text-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold uppercase text-zinc-400">Custo Estimado (CMV R$)</label>
                  <input
                    type="text"
                    value={prodForm.cost}
                    onChange={(e) => setProdForm((prev) => ({ ...prev, cost: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-zinc-800 px-3 py-2 text-xs text-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Tags Dietéticas e URL da Foto */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-[11px] font-bold uppercase text-zinc-400">Tags Dietéticas (separadas por vírgula)</label>
                  <input
                    type="text"
                    placeholder="Artesanal, Vegano, Sem Glúten..."
                    value={prodForm.dietary_tags}
                    onChange={(e) => setProdForm((prev) => ({ ...prev, dietary_tags: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-zinc-800 px-3 py-2 text-xs text-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold uppercase text-zinc-400">URL da Foto do Prato</label>
                  <input
                    type="url"
                    required
                    value={prodForm.image_url}
                    onChange={(e) => setProdForm((prev) => ({ ...prev, image_url: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-zinc-800 px-3 py-2 text-xs text-white focus:outline-none"
                  />
                </div>
              </div>

              {/* URL do Vídeo do Prato (para Reels no Socialbot) */}
              <div>
                <label className="text-[11px] font-bold uppercase text-pink-300">
                  🎬 URL do Vídeo do Prato (opcional — ativa Reels automático no Socialbot)
                </label>
                <input
                  type="url"
                  placeholder="https://.../video-preparo.mp4"
                  value={prodForm.video_url || ''}
                  onChange={(e) => setProdForm((prev) => ({ ...prev, video_url: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-pink-500/30 bg-zinc-800 px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-pink-400 focus:outline-none"
                />
              </div>

              {/* Descrição Curta */}
              <div>
                <label className="text-[11px] font-bold uppercase text-zinc-400">Descrição Rápida (para o cardápio)</label>
                <textarea
                  rows={2}
                  value={prodForm.short_description}
                  onChange={(e) => setProdForm((prev) => ({ ...prev, short_description: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-zinc-800 p-2.5 text-xs text-white focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setShowProdForm(false)}
                  className="rounded-xl border border-white/20 px-5 py-2.5 text-xs font-semibold text-zinc-300 hover:bg-zinc-800"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-amber-400 px-6 py-2.5 text-xs font-black text-zinc-950 hover:bg-amber-300 transition"
                >
                  Salvar Prato
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL: CADASTRAR / EDITAR BANNER (SLOTS FIXOS)
          ======================================================== */}
      {showBannerForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm overflow-y-auto">
          <div className="w-full max-w-xl rounded-3xl border border-white/20 bg-zinc-900 p-6 sm:p-8 shadow-2xl text-zinc-100 space-y-4 my-8">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="font-display text-lg font-bold text-white">
                {editingBannerId ? 'Editar Banner / Vídeo' : 'Inserir Banner no Espaço Pré-determinado'}
              </h3>
              <button
                type="button"
                onClick={() => setShowBannerForm(false)}
                className="rounded-full p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBanner} className="space-y-4">
              <div>
                <label className="text-[11px] font-bold uppercase text-amber-400">
                  Espaço Pré-determinado (Slot)
                </label>
                <select
                  value={bannerForm.slot}
                  onChange={(e) => setBannerForm((prev) => ({ ...prev, slot: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-zinc-800 px-3 py-2 text-xs text-white focus:outline-none"
                >
                  {BANNER_SLOT_OPTIONS.map((slot) => (
                    <option key={slot.value} value={slot.value}>{slot.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase text-zinc-400">Título Principal</label>
                <input
                  type="text"
                  required
                  value={bannerForm.title}
                  onChange={(e) => setBannerForm((prev) => ({ ...prev, title: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-zinc-800 px-3 py-2 text-xs text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase text-zinc-400">Subtítulo / Texto Explicativo</label>
                <input
                  type="text"
                  value={bannerForm.subtitle}
                  onChange={(e) => setBannerForm((prev) => ({ ...prev, subtitle: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-zinc-800 px-3 py-2 text-xs text-white focus:outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-[11px] font-bold uppercase text-zinc-400">Tipo de Mídia</label>
                  <select
                    value={bannerForm.media_type}
                    onChange={(e) => setBannerForm((prev) => ({ ...prev, media_type: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-zinc-800 px-3 py-2 text-xs text-white focus:outline-none"
                  >
                    <option value="image">Imagem (Foto do Prato / Banner)</option>
                    <option value="video">Vídeo (YouTube Embed, Vimeo ou MP4)</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold uppercase text-zinc-400">Texto do Badge (opcional)</label>
                  <input
                    type="text"
                    placeholder="Ex: Oferta Especial"
                    value={bannerForm.badge_text}
                    onChange={(e) => setBannerForm((prev) => ({ ...prev, badge_text: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-zinc-800 px-3 py-2 text-xs text-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase text-zinc-400">URL da Mídia (Imagem ou Vídeo)</label>
                <input
                  type="url"
                  required
                  placeholder="https://..."
                  value={bannerForm.media_url}
                  onChange={(e) => setBannerForm((prev) => ({ ...prev, media_url: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-zinc-800 px-3 py-2 text-xs text-white focus:outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-[11px] font-bold uppercase text-zinc-400">Texto do Botão de Ação</label>
                  <input
                    type="text"
                    value={bannerForm.button_text}
                    onChange={(e) => setBannerForm((prev) => ({ ...prev, button_text: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-zinc-800 px-3 py-2 text-xs text-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold uppercase text-zinc-400">Link de Destino</label>
                  <input
                    type="text"
                    placeholder="Ex: #cardapio ou /categoria/burgers"
                    value={bannerForm.link_url}
                    onChange={(e) => setBannerForm((prev) => ({ ...prev, link_url: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-zinc-800 px-3 py-2 text-xs text-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setShowBannerForm(false)}
                  className="rounded-xl border border-white/20 px-5 py-2.5 text-xs font-semibold text-zinc-300 hover:bg-zinc-800"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-amber-400 px-6 py-2.5 text-xs font-black text-zinc-950 hover:bg-amber-300 transition"
                >
                  Salvar Banner
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
