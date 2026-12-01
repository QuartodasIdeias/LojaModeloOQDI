import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Bike,
  CheckCircle2,
  Clock,
  Flame,
  Heart,
  Home,
  LogIn,
  LogOut,
  MessageCircle,
  Moon,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sun,
  User,
  UserPlus,
  UtensilsCrossed,
  X
} from 'lucide-react';
import { apiRequest, formatCurrency, whatsappDemoUrl } from '../lib/api.js';
import { FIELD_LIMITS } from '../lib/limits.js';

function GoogleLogoSvg({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64Z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.09A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.28 14.29A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.29V6.62H1.28a12 12 0 0 0 0 10.76l4-3.09Z" />
      <path fill="#EA4335" d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.43-3.43C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.62l4 3.09C6.23 6.87 8.88 4.76 12 4.76Z" />
    </svg>
  );
}

export function DemoBannerAndNav({
  categories = [],
  cartCount = 0,
  cartTotalCents = 0,
  searchQuery = '',
  onSearchChange,
  onNavigate,
  onOpenCart,
  activeCategory = 'todos',
  mealPeriod = 'almoco',
  route = '/',
  settings = {},
  authUser = null,
  onAuthChange
}) {
  const [showTrackModal, setShowTrackModal] = useState(false);
  const [showBellPopover, setShowBellPopover] = useState(false);
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [trackInput, setTrackInput] = useState('');

  // Abas do modal: 'login' | 'register' | 'google_picker'
  const [authTab, setAuthTab] = useState('login');
  const [authConfig, setAuthConfig] = useState({ googleEnabled: true, googleClientId: '', googleMode: 'demo_instant' });

  // Login tradicional
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Cadastro tradicional
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');

  // Fluxo Google (quando em modo demonstração sem Client ID configurado)
  const [googleName, setGoogleName] = useState('');
  const [googleEmail, setGoogleEmail] = useState('');

  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const mobileSearchRef = useRef(null);
  const desktopSearchRef = useRef(null);
  const googleBtnRef = useRef(null);

  const isDinner = mealPeriod === 'jantar';
  const isAdminRoute = route === '/admin';
  const isStaff = Boolean(authUser && authUser.role !== 'cliente');

  useEffect(() => {
    apiRequest('/api/auth/config')
      .then((res) => setAuthConfig(res))
      .catch(() => {});
  }, []);

  // Se houver GOOGLE_CLIENT_ID real configurado no painel/env, inicializa Google Identity Services (GIS)
  useEffect(() => {
    if (!showAccountModal || authUser || !authConfig.googleClientId) return;

    function initGsi() {
      if (!window.google?.accounts?.id || !googleBtnRef.current) return;
      window.google.accounts.id.initialize({
        client_id: authConfig.googleClientId,
        callback: async (response) => {
          if (!response?.credential) return;
          setAuthError('');
          setAuthLoading(true);
          try {
            const res = await apiRequest('/api/auth/google', {
              method: 'POST',
              body: JSON.stringify({ credential: response.credential })
            });
            finishAuth(res.user, res.created ? 'Conta criada e conectada com Google!' : 'Login com Google realizado!');
          } catch (err) {
            setAuthError(err.message || 'Falha ao validar conta Google.');
          } finally {
            setAuthLoading(false);
          }
        }
      });
      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'outline',
        size: 'large',
        width: 320,
        text: 'continue_with',
        locale: 'pt-BR'
      });
    }

    if (window.google?.accounts?.id) {
      initGsi();
      return;
    }
    const existing = document.getElementById('google-gsi-script');
    if (!existing) {
      const script = document.createElement('script');
      script.id = 'google-gsi-script';
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = initGsi;
      document.head.appendChild(script);
    } else {
      existing.addEventListener('load', initGsi, { once: true });
    }
  }, [showAccountModal, authUser, authConfig.googleClientId]);

  if (isAdminRoute) return null;

  function finishAuth(user, successText = '') {
    onAuthChange?.(user);
    setLoginPassword('');
    setRegPassword('');
    setAuthError('');
    setAuthSuccess(successText);
    setShowAccountModal(false);
    setAuthTab('login');
    if (user && user.role !== 'cliente') {
      onNavigate('/admin');
    }
  }

  function handleTrackSubmit(e) {
    e.preventDefault();
    if (trackInput.trim()) {
      setShowTrackModal(false);
      setShowAccountModal(false);
      onNavigate(`/rastreio/${encodeURIComponent(trackInput.trim().toUpperCase())}`);
    }
  }

  async function handleAccountLogin(e) {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');
    setAuthLoading(true);
    try {
      const res = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: loginEmail.trim(), password: loginPassword })
      });
      finishAuth(res.user);
    } catch (err) {
      setAuthError(err.message || 'E-mail ou senha inválidos.');
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleAccountRegister(e) {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');
    setAuthLoading(true);
    try {
      const res = await apiRequest('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: regName.trim(),
          email: regEmail.trim(),
          phone: regPhone.trim(),
          password: regPassword
        })
      });
      finishAuth(res.user, 'Conta criada com sucesso!');
    } catch (err) {
      setAuthError(err.message || 'Não foi possível criar sua conta.');
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleDemoGoogleSubmit(e, preset = null) {
    if (e) e.preventDefault();
    setAuthError('');
    setAuthSuccess('');
    setAuthLoading(true);
    try {
      const name = preset ? preset.name : googleName.trim();
      const email = preset ? preset.email : googleEmail.trim();
      const res = await apiRequest('/api/auth/google', {
        method: 'POST',
        body: JSON.stringify({ demoGoogle: true, name, email })
      });
      finishAuth(res.user, res.created ? 'Conta Google criada com sucesso!' : 'Conectado com Google!');
    } catch (err) {
      setAuthError(err.message || 'Não foi possível conectar com o Google.');
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleAccountLogout() {
    await apiRequest('/api/auth/logout', { method: 'POST' }).catch(() => {});
    onAuthChange?.(null);
    setShowAccountModal(false);
  }

  function jumpToSection(sectionId) {
    if (route !== '/') {
      onNavigate('/');
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
    } else {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    }
  }

  return (
    <>
      {/* ========================================================
          DESKTOP LEFT SIDEBAR (PC — VISUAL CLEAN E ENXUTO)
          ======================================================== */}
      <aside
        className="hidden lg:flex lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:w-64 lg:flex-col border-r transition-colors duration-300"
        style={{
          backgroundColor: 'var(--sidebar-bg)',
          borderColor: 'var(--sidebar-border)',
          color: 'var(--sidebar-ink)'
        }}
      >
        <div className="p-5 border-b" style={{ borderColor: 'var(--sidebar-border)' }}>
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="flex items-center gap-3 text-left group cursor-pointer w-full min-w-0"
          >
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-md transition group-hover:scale-105"
              style={{
                backgroundColor: isDinner ? '#DFB98B' : '#5E3B1E',
                color: isDinner ? '#26170D' : '#FAF6F0'
              }}
            >
              <UtensilsCrossed className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="font-display text-base font-bold leading-tight truncate">
                La Bella Tavola
              </div>
              <div
                className="text-[10px] font-mono uppercase tracking-[0.16em] mt-0.5 truncate"
                style={{ color: isDinner ? '#DFB98B' : '#8B5A2B' }}
              >
                {isDinner ? '🌙 Menu Jantar' : '☀️ Menu Almoço'}
              </div>
            </div>
          </button>

          <div
            className="mt-3.5 flex items-center justify-between rounded-xl px-3 py-2 text-[11px] font-semibold border"
            style={{
              backgroundColor: isDinner ? 'rgba(255,255,255,0.06)' : 'var(--bg-subtle)',
              borderColor: 'var(--sidebar-border)',
              color: 'var(--sidebar-muted)'
            }}
          >
            <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
              {isDinner ? (
                <Moon className="h-3.5 w-3.5 shrink-0 text-[#DFB98B]" />
              ) : (
                <Sun className="h-3.5 w-3.5 shrink-0 text-[#B87C3E]" />
              )}
              <span className="truncate">{isDinner ? 'Cardápio Noturno' : 'Cardápio Diurno'}</span>
            </span>
            <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500 animate-pulse" title="Aberto" />
          </div>
        </div>

        {/* Busca Desktop */}
        <div className="px-4 pt-4 pb-2">
          <div className="relative">
            <Search
              className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2"
              style={{ color: 'var(--sidebar-muted)' }}
            />
            <input
              ref={desktopSearchRef}
              type="search"
              maxLength={FIELD_LIMITS.SEARCH}
              value={searchQuery}
              onChange={(e) => {
                onSearchChange?.(e.target.value);
                if (window.location.pathname !== '/' && !window.location.pathname.startsWith('/categoria/')) {
                  onNavigate('/');
                }
              }}
              placeholder="Pesquisar pratos..."
              className="w-full rounded-full border py-2 pl-9 pr-3 text-xs focus:outline-none transition"
              style={{
                backgroundColor: isDinner ? 'rgba(255,255,255,0.08)' : '#FFFFFF',
                borderColor: 'var(--sidebar-border)',
                color: 'var(--sidebar-ink)'
              }}
            />
          </div>
        </div>

        {/* Links Principais */}
        <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-5">
          <div className="space-y-1">
            {[
              { id: 'home', label: 'Início', icon: Home, active: route === '/' && activeCategory === 'todos', onClick: () => onNavigate('/') },
              { id: 'promos', label: 'Promoções', icon: Flame, active: false, onClick: () => jumpToSection('sec-promocoes') },
              { id: 'favs', label: 'Favoritos', icon: Heart, active: false, onClick: () => jumpToSection('sec-favoritos') },
              { id: 'track', label: 'Acompanhar Pedido', icon: Bike, active: route.startsWith('/rastreio/'), onClick: () => setShowTrackModal(true) }
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onClick}
                  className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-bold transition cursor-pointer"
                  style={
                    item.active
                      ? { backgroundColor: 'var(--sidebar-active-bg)', color: 'var(--sidebar-active-ink)' }
                      : { color: 'var(--sidebar-ink)' }
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="space-y-1.5">
            <div
              className="px-3 text-[10px] font-bold uppercase tracking-widest"
              style={{ color: 'var(--sidebar-muted)' }}
            >
              Categorias ({isDinner ? 'Jantar' : 'Almoço'})
            </div>
            {categories.map((cat) => {
              const active = activeCategory === cat.slug;
              return (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => onNavigate(`/categoria/${cat.slug}`)}
                  className="flex w-full items-center justify-between gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer"
                  style={
                    active
                      ? { backgroundColor: 'var(--sidebar-active-bg)', color: 'var(--sidebar-active-ink)' }
                      : { color: 'var(--sidebar-muted)' }
                  }
                >
                  <span className="truncate">{cat.name}</span>
                  <span className="font-mono text-[10px] opacity-75 shrink-0">{cat.product_count}</span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Rodapé Sidebar */}
        <div className="p-4 border-t space-y-2" style={{ borderColor: 'var(--sidebar-border)' }}>
          <button
            type="button"
            onClick={onOpenCart}
            className="flex w-full items-center justify-between gap-2 rounded-2xl px-4 py-3 text-xs font-extrabold shadow-md transition cursor-pointer"
            style={{
              backgroundColor: isDinner ? '#DFB98B' : '#5E3B1E',
              color: isDinner ? '#26170D' : '#FAF6F0'
            }}
          >
            <span className="inline-flex items-center gap-2 min-w-0 truncate">
              <ShoppingBag className="h-4 w-4 shrink-0" />
              <span className="truncate">Sacola ({cartCount})</span>
            </span>
            <span className="font-mono shrink-0">{formatCurrency(cartTotalCents)}</span>
          </button>

          {isStaff && (
            <button
              type="button"
              onClick={() => onNavigate('/admin')}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-extrabold transition cursor-pointer"
              style={{
                backgroundColor: isDinner ? 'rgba(223,185,139,0.16)' : '#EFE7DC',
                borderColor: isDinner ? '#DFB98B' : '#8B5A2B',
                color: isDinner ? '#F3DEC2' : '#5E3B1E'
              }}
            >
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Área Administrativa</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setAuthError('');
              setAuthSuccess('');
              setShowAccountModal(true);
            }}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border py-2 px-3 text-xs font-bold transition cursor-pointer"
            style={{
              borderColor: 'var(--sidebar-border)',
              color: 'var(--sidebar-ink)'
            }}
          >
            {authUser ? <User className="h-3.5 w-3.5 shrink-0" /> : <LogIn className="h-3.5 w-3.5 shrink-0" />}
            <span className="truncate">
              {authUser ? authUser.name.split(' ')[0] : 'Entrar / Criar Conta'}
            </span>
          </button>

          <a
            href={whatsappDemoUrl()}
            target="_blank"
            rel="noreferrer"
            className="flex w-full items-center justify-center gap-1.5 rounded-xl py-1.5 text-[11px] font-semibold transition opacity-80 hover:opacity-100"
            style={{ color: 'var(--sidebar-muted)' }}
          >
            <MessageCircle className="h-3.5 w-3.5 shrink-0" />
            <span>Ajuda no WhatsApp</span>
          </a>
        </div>
      </aside>

      {/* ========================================================
          MOBILE TOP BAR — [LOGO] [PESQUISA] [SINO]
          ======================================================== */}
      <header
        className="sticky top-0 z-30 lg:hidden border-b backdrop-blur-xl transition-colors duration-300"
        style={{
          backgroundColor: isDinner ? 'rgba(227, 223, 215, 0.94)' : 'rgba(250, 248, 244, 0.94)',
          borderColor: 'var(--border-metal)'
        }}
      >
        <div className="flex items-center gap-2 px-3 py-2.5">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="flex items-center gap-1.5 rounded-2xl border px-2 py-1.5 shadow-xs shrink-0 cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-metal)'
            }}
            aria-label="Início"
          >
            <span
              className="flex h-6 w-6 items-center justify-center rounded-lg text-white text-xs shrink-0"
              style={{ backgroundColor: 'var(--wood-deep)' }}
            >
              <UtensilsCrossed className="h-3.5 w-3.5 text-[#DFB98B]" />
            </span>
            <span className="font-display text-[11px] sm:text-xs font-bold tracking-tight" style={{ color: 'var(--ink-primary)' }}>
              La Bella
            </span>
          </button>

          <div className="relative flex-1 min-w-0">
            <input
              ref={mobileSearchRef}
              type="search"
              maxLength={FIELD_LIMITS.SEARCH}
              value={searchQuery}
              onChange={(e) => {
                onSearchChange?.(e.target.value);
                if (window.location.pathname !== '/' && !window.location.pathname.startsWith('/categoria/')) {
                  onNavigate('/');
                }
              }}
              placeholder="Pesquisar..."
              className="w-full rounded-full border py-1.5 pl-3 pr-8 text-xs focus:outline-none shadow-inner min-w-0"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-metal)',
                color: 'var(--ink-primary)'
              }}
            />
            <Search
              className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2"
              style={{ color: 'var(--ink-muted)' }}
            />
          </div>

          <button
            type="button"
            onClick={() => setShowBellPopover((v) => !v)}
            className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border shadow-xs cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-metal)',
              color: 'var(--wood-deep)'
            }}
            aria-label="Avisos e Horário"
          >
            <Bell className="h-4 w-4" />
            <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-emerald-500" />
          </button>
        </div>

        {showBellPopover && (
          <div
            className="mx-3 mb-3 rounded-2xl border p-3.5 text-xs shadow-xl space-y-2"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-metal)',
              color: 'var(--ink-primary)'
            }}
          >
            <div className="flex items-center justify-between font-bold gap-2">
              <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                {isDinner ? <Moon className="h-3.5 w-3.5 shrink-0 text-[#6E4427]" /> : <Sun className="h-3.5 w-3.5 shrink-0 text-[#9E6B3B]" />}
                <span className="truncate">{isDinner ? 'Cardápio de Jantar Ativo' : 'Cardápio de Almoço Ativo'}</span>
              </span>
              <button type="button" onClick={() => setShowBellPopover(false)} className="text-[11px] opacity-60 shrink-0">
                Fechar
              </button>
            </div>
            <p className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>
              <Clock className="inline h-3 w-3 mr-1" />
              {settings.opening_hours || 'Aberto todos os dias · Preparo 20-30 min'}
            </p>
            <div
              className="rounded-xl px-3 py-2 text-[11px] font-semibold"
              style={{ backgroundColor: 'var(--accent-pill)', color: 'var(--accent-text)' }}
            >
              🏷️ Cupom <strong>MODELO10</strong> dá 10% OFF + Entrega Grátis acima de R$ 80!
            </div>
          </div>
        )}
      </header>

      {/* ========================================================
          MOBILE BOTTOM FLOATING PILL DOCK — [🏠] [🔍] [🛍️] [👤]
          ======================================================== */}
      <div className="fixed bottom-3 left-3 right-3 z-40 lg:hidden pointer-events-none">
        <nav
          className="pointer-events-auto mx-auto flex max-w-sm items-center justify-around rounded-full border px-2 py-2 shadow-2xl backdrop-blur-xl transition-colors duration-300"
          style={{
            backgroundColor: 'var(--dock-bg)',
            borderColor: 'var(--dock-border)'
          }}
        >
          <button
            type="button"
            onClick={() => {
              onNavigate('/');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex flex-col items-center gap-0.5 px-2.5 py-1 transition cursor-pointer"
            style={{ color: route === '/' ? 'var(--dock-active)' : 'var(--dock-ink)' }}
          >
            <Home className="h-5 w-5" />
            <span className="text-[10px] font-bold">Início</span>
          </button>

          <button
            type="button"
            onClick={() => {
              window.scrollTo({ top: 0, behavior: 'smooth' });
              setTimeout(() => mobileSearchRef.current?.focus(), 200);
            }}
            className="flex flex-col items-center gap-0.5 px-2.5 py-1 transition cursor-pointer"
            style={{ color: searchQuery ? 'var(--dock-active)' : 'var(--dock-ink)' }}
          >
            <Search className="h-5 w-5" />
            <span className="text-[10px] font-bold">Busca</span>
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            className="relative flex flex-col items-center gap-0.5 px-2.5 py-1 transition cursor-pointer"
            style={{ color: cartCount > 0 ? 'var(--dock-active)' : 'var(--dock-ink)' }}
          >
            <ShoppingBag className="h-5 w-5" />
            {cartCount > 0 && (
              <span className="absolute -top-0.5 right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#8B5A2B] px-1 text-[9px] font-black text-white">
                {cartCount}
              </span>
            )}
            <span className="text-[10px] font-bold">Sacola</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setAuthError('');
              setAuthSuccess('');
              setShowAccountModal(true);
            }}
            className="relative flex flex-col items-center gap-0.5 px-2.5 py-1 transition cursor-pointer"
            style={{ color: authUser || route.startsWith('/rastreio/') ? 'var(--dock-active)' : 'var(--dock-ink)' }}
          >
            <User className="h-5 w-5" />
            {authUser && (
              <span className="absolute top-0.5 right-1.5 h-2 w-2 rounded-full bg-emerald-500" />
            )}
            <span className="text-[10px] font-bold">{authUser ? 'Conta' : 'Entrar'}</span>
          </button>
        </nav>
      </div>

      {/* Modal Acompanhar Pedido Rápido */}
      {showTrackModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#1F1B18]/65 p-4 backdrop-blur-sm">
          <div
            className="w-full max-w-md rounded-3xl border p-5 sm:p-6 shadow-2xl space-y-4"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-metal)',
              color: 'var(--ink-primary)'
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-lg font-bold flex items-center gap-2">
                <Bike className="h-5 w-5 shrink-0" style={{ color: 'var(--wood-primary)' }} />
                <span>Acompanhar Pedido</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowTrackModal(false)}
                className="rounded-full p-1 opacity-70 hover:opacity-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleTrackSubmit} className="space-y-3">
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.TRACK_CODE}
                placeholder="Digite o código (ex: LMG-123456)"
                value={trackInput}
                onChange={(e) => setTrackInput(e.target.value)}
                className="w-full rounded-2xl border bg-white px-4 py-2.5 font-mono text-sm uppercase text-[#26272B] focus:outline-none"
                style={{ borderColor: 'var(--border-metal)' }}
              />
              <button
                type="submit"
                className="w-full rounded-2xl py-3 text-sm font-bold text-white shadow-md cursor-pointer"
                style={{ backgroundColor: 'var(--wood-deep)' }}
              >
                Ver Status ao Vivo
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal Conta, Cadastro & Login com Google (Mobile e PC) */}
      {showAccountModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#1F1B18]/70 p-3 sm:p-4 backdrop-blur-sm overflow-y-auto">
          <div
            className="w-full max-w-md max-h-[calc(100dvh-24px)] overflow-y-auto rounded-3xl border p-5 sm:p-6 shadow-2xl space-y-4 my-auto"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-metal)',
              color: 'var(--ink-primary)'
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-lg font-bold flex items-center gap-2 min-w-0">
                <User className="h-5 w-5 shrink-0" style={{ color: 'var(--wood-primary)' }} />
                <span className="truncate">
                  {authUser
                    ? 'Minha Conta'
                    : authTab === 'register'
                      ? 'Criar Conta'
                      : authTab === 'google_picker'
                        ? 'Entrar com Google'
                        : 'Entrar na Conta'}
                </span>
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowAccountModal(false);
                  setAuthTab('login');
                }}
                className="rounded-full p-1 opacity-70 hover:opacity-100 cursor-pointer shrink-0"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {authUser ? (
              <div className="space-y-4">
                <div
                  className="rounded-2xl border p-4 space-y-1.5"
                  style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-metal)' }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-bold text-sm truncate">{authUser.name}</div>
                    {authUser.auth_provider === 'google' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-white border border-[#D5CFC4] px-2 py-0.5 text-[10px] font-bold text-[#3C3E44] shrink-0">
                        <GoogleLogoSvg className="h-3 w-3" />
                        Google
                      </span>
                    )}
                  </div>
                  <div className="text-xs opacity-75 break-all">{authUser.email}</div>
                  <span
                    className="mt-1 inline-block rounded-full px-2.5 py-0.5 text-[10px] font-extrabold"
                    style={{ backgroundColor: 'var(--accent-pill)', color: 'var(--accent-text)' }}
                  >
                    {authUser.role_label || authUser.role}
                  </span>
                </div>

                {isStaff && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowAccountModal(false);
                      onNavigate('/admin');
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-2xl py-3 text-xs font-extrabold text-white shadow-lg cursor-pointer"
                    style={{ backgroundColor: 'var(--wood-deep)' }}
                  >
                    <ShieldCheck className="h-4 w-4 text-[#DFB98B]" />
                    Abrir Área Administrativa Completa
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleAccountLogout}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-2xl border border-red-300 bg-red-50 py-2.5 text-xs font-bold text-red-800 hover:bg-red-100 transition cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sair da Conta
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Abas Entrar / Criar Conta */}
                {authTab !== 'google_picker' && (
                  <div className="grid grid-cols-2 gap-1.5 rounded-2xl p-1 border" style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-metal)' }}>
                    <button
                      type="button"
                      onClick={() => { setAuthTab('login'); setAuthError(''); }}
                      className={`rounded-xl py-2 text-xs font-extrabold transition cursor-pointer ${
                        authTab === 'login' ? 'bg-white shadow-xs text-[#26272B]' : 'opacity-70'
                      }`}
                    >
                      Entrar
                    </button>
                    <button
                      type="button"
                      onClick={() => { setAuthTab('register'); setAuthError(''); }}
                      className={`rounded-xl py-2 text-xs font-extrabold transition cursor-pointer ${
                        authTab === 'register' ? 'bg-white shadow-xs text-[#26272B]' : 'opacity-70'
                      }`}
                    >
                      Criar Conta
                    </button>
                  </div>
                )}

                {authError && (
                  <div className="rounded-xl border border-red-300 bg-red-50 p-2.5 text-xs text-red-800 break-words">
                    {authError}
                  </div>
                )}

                {authSuccess && (
                  <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-2.5 text-xs text-emerald-800 flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>{authSuccess}</span>
                  </div>
                )}

                {/* Botão Google (OAuth Oficial se configurado, ou Seletor Rápido Google no ambiente demonstração) */}
                {authTab !== 'google_picker' && authConfig.googleEnabled && (
                  <div className="space-y-2.5">
                    {authConfig.googleClientId ? (
                      <div ref={googleBtnRef} className="flex justify-center min-h-[42px]" />
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setAuthError('');
                          setAuthTab('google_picker');
                        }}
                        className="w-full flex items-center justify-center gap-2.5 rounded-2xl border border-[#CBC5BA] bg-white py-2.5 px-4 text-xs font-bold text-[#26272B] shadow-xs hover:bg-[#F5F2EC] transition cursor-pointer"
                      >
                        <GoogleLogoSvg className="h-4 w-4 shrink-0" />
                        <span>Continuar com Google</span>
                      </button>
                    )}

                    <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider opacity-60">
                      <span className="flex-1 h-px bg-[#CBC5BA]" />
                      <span>ou use seu e-mail</span>
                      <span className="flex-1 h-px bg-[#CBC5BA]" />
                    </div>
                  </div>
                )}

                {/* Formulário Login */}
                {authTab === 'login' && (
                  <form onSubmit={handleAccountLogin} className="space-y-3">
                    <div>
                      <label className="text-[11px] font-bold uppercase" style={{ color: 'var(--ink-muted)' }}>
                        E-mail
                      </label>
                      <input
                        type="email"
                        required
                        maxLength={FIELD_LIMITS.EMAIL}
                        placeholder="seu@email.com"
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        className="mt-1 w-full rounded-2xl border bg-white px-4 py-2.5 text-xs text-[#26272B] focus:outline-none"
                        style={{ borderColor: 'var(--border-metal)' }}
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold uppercase" style={{ color: 'var(--ink-muted)' }}>
                        Senha
                      </label>
                      <input
                        type="password"
                        required
                        maxLength={FIELD_LIMITS.PASSWORD_MAX}
                        placeholder="••••••••"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        className="mt-1 w-full rounded-2xl border bg-white px-4 py-2.5 text-xs text-[#26272B] focus:outline-none"
                        style={{ borderColor: 'var(--border-metal)' }}
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={authLoading}
                      className="w-full rounded-2xl py-3 text-xs font-extrabold text-white shadow-md cursor-pointer disabled:opacity-50"
                      style={{ backgroundColor: 'var(--wood-deep)' }}
                    >
                      {authLoading ? 'Entrando...' : 'Entrar'}
                    </button>
                  </form>
                )}

                {/* Formulário Criar Conta */}
                {authTab === 'register' && (
                  <form onSubmit={handleAccountRegister} className="space-y-2.5">
                    <div>
                      <label className="text-[11px] font-bold uppercase" style={{ color: 'var(--ink-muted)' }}>
                        Nome Completo
                      </label>
                      <input
                        type="text"
                        required
                        minLength={2}
                        maxLength={FIELD_LIMITS.NAME}
                        placeholder="Como podemos te chamar?"
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        className="mt-1 w-full rounded-2xl border bg-white px-4 py-2 text-xs text-[#26272B] focus:outline-none"
                        style={{ borderColor: 'var(--border-metal)' }}
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold uppercase" style={{ color: 'var(--ink-muted)' }}>
                        E-mail
                      </label>
                      <input
                        type="email"
                        required
                        maxLength={FIELD_LIMITS.EMAIL}
                        placeholder="voce@gmail.com"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        className="mt-1 w-full rounded-2xl border bg-white px-4 py-2 text-xs text-[#26272B] focus:outline-none"
                        style={{ borderColor: 'var(--border-metal)' }}
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold uppercase" style={{ color: 'var(--ink-muted)' }}>
                        WhatsApp (opcional)
                      </label>
                      <input
                        type="tel"
                        maxLength={FIELD_LIMITS.PHONE}
                        placeholder="(81) 99999-0000"
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        className="mt-1 w-full rounded-2xl border bg-white px-4 py-2 text-xs text-[#26272B] focus:outline-none"
                        style={{ borderColor: 'var(--border-metal)' }}
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold uppercase" style={{ color: 'var(--ink-muted)' }}>
                        Senha (mín. 6 caracteres)
                      </label>
                      <input
                        type="password"
                        required
                        minLength={FIELD_LIMITS.PASSWORD_MIN}
                        maxLength={FIELD_LIMITS.PASSWORD_MAX}
                        placeholder="Crie uma senha segura"
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        className="mt-1 w-full rounded-2xl border bg-white px-4 py-2 text-xs text-[#26272B] focus:outline-none"
                        style={{ borderColor: 'var(--border-metal)' }}
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={authLoading}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-2xl py-3 text-xs font-extrabold text-white shadow-md cursor-pointer disabled:opacity-50"
                      style={{ backgroundColor: 'var(--wood-deep)' }}
                    >
                      <UserPlus className="h-4 w-4" />
                      {authLoading ? 'Criando conta...' : 'Criar Minha Conta'}
                    </button>
                  </form>
                )}

                {/* Seletor Rápido Google (Modo Demonstração / Antes de inserir Google Client ID) */}
                {authTab === 'google_picker' && (
                  <div className="space-y-3">
                    <div className="rounded-2xl border border-[#D5CFC4] bg-white p-3.5 space-y-2.5">
                      <div className="flex items-center gap-2 text-xs font-bold text-[#26272B]">
                        <GoogleLogoSvg className="h-4 w-4 shrink-0" />
                        <span>Escolha ou informe sua conta Google</span>
                      </div>
                      <button
                        type="button"
                        disabled={authLoading}
                        onClick={() => handleDemoGoogleSubmit(null, { name: 'Mariana Oliveira', email: 'mariana.gastro@gmail.com' })}
                        className="w-full flex items-center gap-3 rounded-xl border border-[#E4DFD6] p-2.5 text-left hover:bg-[#F5F2EC] transition cursor-pointer"
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1E4FBF] text-xs font-bold text-white">
                          MO
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#26272B] truncate">Mariana Oliveira</div>
                          <div className="text-[11px] text-[#666970] truncate">mariana.gastro@gmail.com</div>
                        </div>
                      </button>

                      <form onSubmit={handleDemoGoogleSubmit} className="space-y-2 pt-2 border-t border-[#ECE7DF]">
                        <div className="text-[10px] font-bold uppercase text-[#666970]">Ou use outro e-mail Google:</div>
                        <input
                          type="text"
                          required
                          minLength={2}
                          maxLength={FIELD_LIMITS.NAME}
                          placeholder="Seu nome completo"
                          value={googleName}
                          onChange={(e) => setGoogleName(e.target.value)}
                          className="w-full rounded-xl border border-[#CBC5BA] bg-[#FAF8F5] px-3 py-2 text-xs text-[#26272B] focus:outline-none"
                        />
                        <input
                          type="email"
                          required
                          maxLength={FIELD_LIMITS.EMAIL}
                          placeholder="seunome@gmail.com"
                          value={googleEmail}
                          onChange={(e) => setGoogleEmail(e.target.value)}
                          className="w-full rounded-xl border border-[#CBC5BA] bg-[#FAF8F5] px-3 py-2 text-xs text-[#26272B] focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={authLoading}
                          className="w-full rounded-xl py-2.5 text-xs font-extrabold text-white shadow-sm cursor-pointer disabled:opacity-50"
                          style={{ backgroundColor: '#1E4FBF' }}
                        >
                          {authLoading ? 'Conectando...' : 'Criar / Entrar com esta conta Google'}
                        </button>
                      </form>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAuthTab('login')}
                      className="w-full text-center text-[11px] font-bold opacity-70 hover:opacity-100 cursor-pointer"
                    >
                      ← Voltar para e-mail e senha
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Rastreio Rápido de Pedido */}
            <div className="border-t pt-4 space-y-2.5" style={{ borderColor: 'var(--border-metal)' }}>
              <div className="text-xs font-bold flex items-center gap-1.5">
                <Bike className="h-4 w-4 shrink-0" style={{ color: 'var(--wood-primary)' }} />
                <span>Acompanhar um Pedido</span>
              </div>
              <form onSubmit={handleTrackSubmit} className="flex gap-2">
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.TRACK_CODE}
                  placeholder="Código (ex: LMG-123456)"
                  value={trackInput}
                  onChange={(e) => setTrackInput(e.target.value)}
                  className="flex-1 min-w-0 rounded-xl border bg-white px-3 py-2 font-mono text-xs uppercase text-[#26272B] focus:outline-none"
                  style={{ borderColor: 'var(--border-metal)' }}
                />
                <button
                  type="submit"
                  className="shrink-0 rounded-xl px-4 py-2 text-xs font-bold text-white cursor-pointer"
                  style={{ backgroundColor: 'var(--wood-primary)' }}
                >
                  Rastrear
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
