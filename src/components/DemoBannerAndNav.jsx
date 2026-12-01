import React, { useRef, useState } from 'react';
import {
  Bell,
  Bike,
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
  UtensilsCrossed,
  X
} from 'lucide-react';
import { apiRequest, formatCurrency, whatsappDemoUrl } from '../lib/api.js';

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

  // Estado do login dentro do modal de conta
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const mobileSearchRef = useRef(null);
  const desktopSearchRef = useRef(null);

  const isDinner = mealPeriod === 'jantar';
  const isAdminRoute = route === '/admin';
  const isStaff = Boolean(authUser && authUser.role !== 'cliente');

  if (isAdminRoute) return null;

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
    setLoginError('');
    setLoggingIn(true);
    try {
      const res = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: loginEmail.trim(), password: loginPassword })
      });
      onAuthChange?.(res.user);
      setLoginPassword('');
      setShowAccountModal(false);
      // Se for conta de administrador, gerência (1-4) ou funcionário, abre a Área Administrativa completa!
      if (res.user && res.user.role !== 'cliente') {
        onNavigate('/admin');
      }
    } catch (err) {
      setLoginError(err.message || 'E-mail ou senha inválidos.');
    } finally {
      setLoggingIn(false);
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
        {/* Logo & Turno Atual */}
        <div className="p-5 border-b" style={{ borderColor: 'var(--sidebar-border)' }}>
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="flex items-center gap-3 text-left group cursor-pointer w-full"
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
                className="text-[10px] font-mono uppercase tracking-[0.16em] mt-0.5"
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
            <span className="inline-flex items-center gap-1.5">
              {isDinner ? (
                <Moon className="h-3.5 w-3.5 text-[#DFB98B]" />
              ) : (
                <Sun className="h-3.5 w-3.5 text-[#B87C3E]" />
              )}
              <span>{isDinner ? 'Cardápio Noturno' : 'Cardápio Diurno'}</span>
            </span>
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" title="Aberto" />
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

        {/* Links Principais da Sidebar */}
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
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Categorias do Turno Atual */}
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
                  className="flex w-full items-center justify-between rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer"
                  style={
                    active
                      ? { backgroundColor: 'var(--sidebar-active-bg)', color: 'var(--sidebar-active-ink)' }
                      : { color: 'var(--sidebar-muted)' }
                  }
                >
                  <span className="truncate">{cat.name}</span>
                  <span className="font-mono text-[10px] opacity-75">{cat.product_count}</span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Rodapé da Sidebar: Sacola, Conta/Login e Suporte */}
        <div className="p-4 border-t space-y-2" style={{ borderColor: 'var(--sidebar-border)' }}>
          <button
            type="button"
            onClick={onOpenCart}
            className="flex w-full items-center justify-between rounded-2xl px-4 py-3 text-xs font-extrabold shadow-md transition cursor-pointer"
            style={{
              backgroundColor: isDinner ? '#DFB98B' : '#5E3B1E',
              color: isDinner ? '#26170D' : '#FAF6F0'
            }}
          >
            <span className="inline-flex items-center gap-2">
              <ShoppingBag className="h-4 w-4" />
              <span>Sacola ({cartCount})</span>
            </span>
            <span className="font-mono">{formatCurrency(cartTotalCents)}</span>
          </button>

          {/* Atalho Administrativo só aparece quando logado como Staff/Gerente/Admin */}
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
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Área Administrativa</span>
            </button>
          )}

          {/* Botão Clean de Conta / Login (para Cliente ou Equipe entrar) */}
          <button
            type="button"
            onClick={() => setShowAccountModal(true)}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold transition cursor-pointer"
            style={{
              borderColor: 'var(--sidebar-border)',
              color: 'var(--sidebar-ink)'
            }}
          >
            {authUser ? <User className="h-3.5 w-3.5" /> : <LogIn className="h-3.5 w-3.5" />}
            <span className="truncate max-w-[170px]">
              {authUser ? authUser.name.split(' ')[0] : 'Entrar / Minha Conta'}
            </span>
          </button>

          <a
            href={whatsappDemoUrl()}
            target="_blank"
            rel="noreferrer"
            className="flex w-full items-center justify-center gap-1.5 rounded-xl py-1.5 text-[11px] font-semibold transition opacity-80 hover:opacity-100"
            style={{ color: 'var(--sidebar-muted)' }}
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span>Ajuda no WhatsApp</span>
          </a>
        </div>
      </aside>

      {/* ========================================================
          MOBILE TOP BAR — FIEL AO DESENHO: [LOGO] [PESQUISA] [SINO]
          ======================================================== */}
      <header
        className="sticky top-0 z-40 lg:hidden border-b backdrop-blur-xl transition-colors duration-300"
        style={{
          backgroundColor: isDinner ? 'rgba(227, 223, 215, 0.94)' : 'rgba(250, 248, 244, 0.94)',
          borderColor: 'var(--border-metal)'
        }}
      >
        <div className="flex items-center gap-2.5 px-3.5 py-2.5">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="flex items-center gap-1.5 rounded-2xl border px-2.5 py-1.5 shadow-xs shrink-0 cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-metal)'
            }}
            aria-label="Início"
          >
            <span
              className="flex h-6 w-6 items-center justify-center rounded-lg text-white text-xs"
              style={{ backgroundColor: 'var(--wood-deep)' }}
            >
              <UtensilsCrossed className="h-3.5 w-3.5 text-[#DFB98B]" />
            </span>
            <span className="font-display text-xs font-bold tracking-tight" style={{ color: 'var(--ink-primary)' }}>
              La Bella
            </span>
          </button>

          <div className="relative flex-1 min-w-0">
            <input
              ref={mobileSearchRef}
              type="search"
              value={searchQuery}
              onChange={(e) => {
                onSearchChange?.(e.target.value);
                if (window.location.pathname !== '/' && !window.location.pathname.startsWith('/categoria/')) {
                  onNavigate('/');
                }
              }}
              placeholder="Pesquisar..."
              className="w-full rounded-full border py-1.5 pl-3.5 pr-8 text-xs focus:outline-none shadow-inner"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-metal)',
                color: 'var(--ink-primary)'
              }}
            />
            <Search
              className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2"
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
            className="mx-3.5 mb-3 rounded-2xl border p-3.5 text-xs shadow-xl space-y-2"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-metal)',
              color: 'var(--ink-primary)'
            }}
          >
            <div className="flex items-center justify-between font-bold">
              <span className="inline-flex items-center gap-1.5">
                {isDinner ? <Moon className="h-3.5 w-3.5 text-[#6E4427]" /> : <Sun className="h-3.5 w-3.5 text-[#9E6B3B]" />}
                {isDinner ? 'Cardápio de Jantar Ativo' : 'Cardápio de Almoço Ativo'}
              </span>
              <button type="button" onClick={() => setShowBellPopover(false)} className="text-[11px] opacity-60">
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
      <div className="fixed bottom-3.5 left-4 right-4 z-40 lg:hidden pointer-events-none">
        <nav
          className="pointer-events-auto mx-auto flex max-w-sm items-center justify-around rounded-full border px-3 py-2 shadow-2xl backdrop-blur-xl transition-colors duration-300"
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
            className="flex flex-col items-center gap-0.5 px-3 py-1 transition cursor-pointer"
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
            className="flex flex-col items-center gap-0.5 px-3 py-1 transition cursor-pointer"
            style={{ color: searchQuery ? 'var(--dock-active)' : 'var(--dock-ink)' }}
          >
            <Search className="h-5 w-5" />
            <span className="text-[10px] font-bold">Busca</span>
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            className="relative flex flex-col items-center gap-0.5 px-3 py-1 transition cursor-pointer"
            style={{ color: cartCount > 0 ? 'var(--dock-active)' : 'var(--dock-ink)' }}
          >
            <ShoppingBag className="h-5 w-5" />
            {cartCount > 0 && (
              <span className="absolute -top-0.5 right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#8B5A2B] px-1 text-[9px] font-black text-white">
                {cartCount}
              </span>
            )}
            <span className="text-[10px] font-bold">Sacola</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAccountModal(true)}
            className="relative flex flex-col items-center gap-0.5 px-3 py-1 transition cursor-pointer"
            style={{ color: authUser || route.startsWith('/rastreio/') ? 'var(--dock-active)' : 'var(--dock-ink)' }}
          >
            <User className="h-5 w-5" />
            {isStaff && (
              <span className="absolute top-0.5 right-2 h-2 w-2 rounded-full bg-emerald-500" />
            )}
            <span className="text-[10px] font-bold">{authUser ? 'Conta' : 'Entrar'}</span>
          </button>
        </nav>
      </div>

      {/* Modal Acompanhar Pedido Rápido */}
      {showTrackModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1B18]/65 p-4 backdrop-blur-sm">
          <div
            className="w-full max-w-md rounded-3xl border p-6 shadow-2xl space-y-4"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-metal)',
              color: 'var(--ink-primary)'
            }}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold flex items-center gap-2">
                <Bike className="h-5 w-5" style={{ color: 'var(--wood-primary)' }} />
                Acompanhar Pedido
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

      {/* Modal Conta & Login Unificado (Funciona igual no Mobile e no PC) */}
      {showAccountModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1B18]/65 p-4 backdrop-blur-sm overflow-y-auto">
          <div
            className="w-full max-w-md rounded-3xl border p-6 shadow-2xl space-y-5 my-6"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-metal)',
              color: 'var(--ink-primary)'
            }}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold flex items-center gap-2">
                <User className="h-5 w-5" style={{ color: 'var(--wood-primary)' }} />
                {authUser ? 'Minha Conta' : 'Entrar na Conta'}
              </h3>
              <button
                type="button"
                onClick={() => setShowAccountModal(false)}
                className="rounded-full p-1 opacity-70 hover:opacity-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {authUser ? (
              <div className="space-y-4">
                <div
                  className="rounded-2xl border p-4 space-y-1"
                  style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-metal)' }}
                >
                  <div className="font-bold text-sm">{authUser.name}</div>
                  <div className="text-xs opacity-75">{authUser.email}</div>
                  <span
                    className="mt-1 inline-block rounded-full px-2.5 py-0.5 text-[10px] font-extrabold"
                    style={{ backgroundColor: 'var(--accent-pill)', color: 'var(--accent-text)' }}
                  >
                    {authUser.role_label || authUser.role}
                  </span>
                </div>

                {/* Área Administrativa só fica visível quando logado como Admin/Gerência/Funcionário */}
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
              <form onSubmit={handleAccountLogin} className="space-y-3">
                {loginError && (
                  <div className="rounded-xl border border-red-300 bg-red-50 p-2.5 text-xs text-red-800">
                    {loginError}
                  </div>
                )}
                <div>
                  <label className="text-[11px] font-bold uppercase" style={{ color: 'var(--ink-muted)' }}>
                    E-mail
                  </label>
                  <input
                    type="email"
                    required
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
                    placeholder="••••••••"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="mt-1 w-full rounded-2xl border bg-white px-4 py-2.5 text-xs text-[#26272B] focus:outline-none"
                    style={{ borderColor: 'var(--border-metal)' }}
                  />
                </div>
                <button
                  type="submit"
                  disabled={loggingIn}
                  className="w-full rounded-2xl py-3 text-xs font-extrabold text-white shadow-md cursor-pointer disabled:opacity-50"
                  style={{ backgroundColor: 'var(--wood-deep)' }}
                >
                  {loggingIn ? 'Entrando...' : 'Entrar'}
                </button>
              </form>
            )}

            {/* Rastreio Rápido de Pedido */}
            <div className="border-t pt-4 space-y-2.5" style={{ borderColor: 'var(--border-metal)' }}>
              <div className="text-xs font-bold flex items-center gap-1.5">
                <Bike className="h-4 w-4" style={{ color: 'var(--wood-primary)' }} />
                Acompanhar um Pedido
              </div>
              <form onSubmit={handleTrackSubmit} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Código (ex: LMG-123456)"
                  value={trackInput}
                  onChange={(e) => setTrackInput(e.target.value)}
                  className="flex-1 rounded-xl border bg-white px-3 py-2 font-mono text-xs uppercase text-[#26272B] focus:outline-none"
                  style={{ borderColor: 'var(--border-metal)' }}
                />
                <button
                  type="submit"
                  className="rounded-xl px-4 py-2 text-xs font-bold text-white cursor-pointer"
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
