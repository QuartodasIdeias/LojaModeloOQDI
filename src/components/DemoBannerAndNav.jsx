import React, { useEffect, useState } from 'react';
import { Search, ShoppingBag, UtensilsCrossed, Menu, X, Clock, Bike, ShieldCheck } from 'lucide-react';

export function DemoBannerAndNav({
  categories = [],
  cartCount = 0,
  searchQuery = '',
  onSearchChange,
  onNavigate,
  onOpenCart,
  activeCategory = 'todos'
}) {
  const [mobileMenu, setMobileMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [trackInput, setTrackInput] = useState('');
  const [showTrackModal, setShowTrackModal] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  function handleTrackSubmit(e) {
    e.preventDefault();
    if (trackInput.trim()) {
      setShowTrackModal(false);
      onNavigate(`/rastreio/${encodeURIComponent(trackInput.trim().toUpperCase())}`);
    }
  }

  return (
    <>
      <header
        className={`sticky top-0 z-40 transition-all duration-500 ${
          scrolled
            ? 'border-b border-white/15 bg-zinc-950/90 backdrop-blur-xl shadow-2xl'
            : 'border-b border-white/10 bg-zinc-950/50 backdrop-blur-md'
        }`}
      >
        {/* Faixa de Informação Rápida */}
        <div className="border-b border-white/10 bg-amber-500/10 px-4 py-1.5 text-center text-[11px] font-bold text-amber-300">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3 w-3 text-amber-400" />
            Cozinha aberta • Preparo na hora (20-30 min) • Entrega rápida ou retirada no balcão
          </span>
        </div>

        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
          {/* Logo e Nome Gastronômico */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenu(!mobileMenu)}
              className="rounded-xl p-2 text-zinc-100 hover:bg-white/10 lg:hidden cursor-pointer"
              aria-label="Abrir menu"
            >
              {mobileMenu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="flex items-center gap-3 text-left group cursor-pointer"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400 text-zinc-950 font-black shadow-md transition duration-300 group-hover:scale-105">
                <UtensilsCrossed className="h-5 w-5" />
              </div>
              <div>
                <div className="font-display text-lg font-extrabold tracking-wide text-white leading-none">
                  LA BELLA TAVOLA
                </div>
                <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-amber-400 mt-1">
                  Gastronomia & Delivery
                </div>
              </div>
            </button>
          </div>

          {/* Busca desktop */}
          <div className="hidden flex-1 max-w-md lg:block">
            <div className="relative group">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400 transition group-focus-within:text-amber-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  onSearchChange?.(e.target.value);
                  if (window.location.pathname !== '/' && !window.location.pathname.startsWith('/categoria/')) {
                    onNavigate('/');
                  }
                }}
                placeholder="Buscar burgers, pizzas, massas, sobremesas..."
                className="w-full rounded-full border border-white/15 bg-zinc-900/80 py-2 pl-10 pr-4 text-xs text-zinc-100 placeholder:text-zinc-400 transition focus:border-amber-400 focus:bg-zinc-900 focus:outline-none"
              />
            </div>
          </div>

          {/* Ações / Rastreio & Sacola */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Botão Acompanhar Pedido */}
            <button
              type="button"
              onClick={() => setShowTrackModal(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-300 hover:bg-amber-400 hover:text-zinc-950 transition cursor-pointer"
            >
              <Bike className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Rastrear Pedido</span>
            </button>

            {/* Acesso Administrativo */}
            <button
              type="button"
              onClick={() => onNavigate('/admin')}
              className="hidden sm:inline-flex items-center gap-1 rounded-full border border-white/20 bg-zinc-900/60 px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:bg-zinc-800 transition cursor-pointer"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-amber-400" />
              <span>Painel</span>
            </button>

            {/* Sacola / Carrinho */}
            <button
              type="button"
              onClick={onOpenCart}
              className="relative flex items-center gap-2 rounded-full bg-amber-400 px-4 py-2 text-xs font-extrabold text-zinc-950 shadow-lg hover:bg-amber-300 transition cursor-pointer"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Sacola</span>
              {cartCount > 0 && (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-zinc-950 text-[10px] font-black text-white">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Menu Mobile */}
        {mobileMenu && (
          <div className="border-t border-white/10 bg-zinc-950 p-4 lg:hidden space-y-4">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  onSearchChange?.(e.target.value);
                  if (window.location.pathname !== '/' && !window.location.pathname.startsWith('/categoria/')) {
                    onNavigate('/');
                  }
                }}
                placeholder="Buscar no cardápio..."
                className="w-full rounded-full border border-white/15 bg-zinc-900 py-2 pl-10 pr-4 text-xs text-zinc-100 placeholder:text-zinc-400"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  onNavigate('/');
                  setMobileMenu(false);
                }}
                className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                  activeCategory === 'todos' ? 'bg-amber-400 text-zinc-950' : 'bg-zinc-900 text-zinc-300'
                }`}
              >
                Todos
              </button>
              {categories.map((c) => (
                <button
                  key={c.slug}
                  type="button"
                  onClick={() => {
                    onNavigate(`/categoria/${c.slug}`);
                    setMobileMenu(false);
                  }}
                  className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                    activeCategory === c.slug ? 'bg-amber-400 text-zinc-950' : 'bg-zinc-900 text-zinc-300'
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>

            <div className="flex justify-between border-t border-white/10 pt-3 text-xs">
              <button
                type="button"
                onClick={() => {
                  setShowTrackModal(true);
                  setMobileMenu(false);
                }}
                className="font-bold text-amber-400"
              >
                🚴 Acompanhar Pedido
              </button>
              <button
                type="button"
                onClick={() => {
                  onNavigate('/admin');
                  setMobileMenu(false);
                }}
                className="font-bold text-zinc-300"
              >
                🔐 Painel de Gestão
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Modal Rastrear Pedido */}
      {showTrackModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-white/20 bg-zinc-900 p-6 shadow-2xl text-zinc-100 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-white flex items-center gap-2">
                <Bike className="h-5 w-5 text-amber-400" />
                Acompanhar seu Pedido
              </h3>
              <button
                type="button"
                onClick={() => setShowTrackModal(false)}
                className="rounded-full p-1 text-zinc-400 hover:bg-zinc-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-xs text-zinc-300 leading-relaxed">
              Digite o código do seu pedido (enviado na finalização ou no chat) para acompanhar as etapas de preparo na cozinha em tempo real.
            </p>

            <form onSubmit={handleTrackSubmit} className="space-y-3">
              <div>
                <label className="text-[11px] font-bold uppercase text-zinc-400">
                  Código do Pedido
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: LMG-123456"
                  value={trackInput}
                  onChange={(e) => setTrackInput(e.target.value)}
                  className="mt-1 w-full rounded-2xl border border-white/15 bg-zinc-800 px-4 py-2.5 font-mono text-sm uppercase text-white placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full rounded-2xl bg-amber-400 py-3 text-sm font-extrabold text-zinc-950 hover:bg-amber-300 transition shadow-lg cursor-pointer"
              >
                Ver Status ao Vivo
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
