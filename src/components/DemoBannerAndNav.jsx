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
        className={`sticky top-0 z-40 transition-all duration-300 ${
          scrolled
            ? 'border-b border-[#C6C0B5] bg-[#F5F3EE]/95 backdrop-blur-xl shadow-md'
            : 'border-b border-[#D2CCC1] bg-[#F6F4EF]/90 backdrop-blur-md'
        }`}
      >
        {/* Faixa superior em madeira nobre e aço escovado */}
        <div className="surface-wood-steel brushed-sheen px-4 py-1.5 text-center text-[11px] font-semibold text-[#EADCC9] tracking-wide">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3 w-3 text-[#D5AF82]" />
            Cozinha aberta • Preparo artesanal na hora (20-30 min) • Entrega rápida ou retirada no balcão
          </span>
        </div>

        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
          {/* Logo e Nome Gastronômico */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenu(!mobileMenu)}
              className="rounded-xl p-2 text-[#3A2416] hover:bg-[#E4E0D8] lg:hidden cursor-pointer"
              aria-label="Abrir menu"
            >
              {mobileMenu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="flex items-center gap-3 text-left group cursor-pointer"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#5C3A21] to-[#3A2416] text-[#F5EDE2] shadow-md ring-1 ring-[#C69C6D]/40 transition duration-300 group-hover:scale-105">
                <UtensilsCrossed className="h-5 w-5" />
              </div>
              <div>
                <div className="font-display text-lg font-bold tracking-wide text-[#2A2623] leading-none">
                  LA BELLA TAVOLA
                </div>
                <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7A5130] mt-1">
                  Gastronomia & Delivery
                </div>
              </div>
            </button>
          </div>

          {/* Busca desktop em estilo aço escovado */}
          <div className="hidden flex-1 max-w-md lg:block">
            <div className="relative group">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6E75] transition group-focus-within:text-[#5C3A21]" />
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
                className="w-full rounded-full border border-[#C8C3B8] bg-[#FAF8F5] py-2 pl-10 pr-4 text-xs text-[#26272B] placeholder:text-[#787A82] shadow-inner transition focus:border-[#7A5130] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* Ações / Rastreio & Sacola */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={() => setShowTrackModal(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#B9B3A8] bg-gradient-to-b from-[#FAF8F5] to-[#EAE6DF] px-3.5 py-1.5 text-xs font-bold text-[#3D2718] hover:border-[#7A5130] hover:bg-[#EFEBE4] transition shadow-xs cursor-pointer"
            >
              <Bike className="h-3.5 w-3.5 text-[#7A5130]" />
              <span className="hidden sm:inline">Acompanhar Pedido</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/admin')}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#BDB8AE] bg-[#EAE7E0] px-3.5 py-1.5 text-xs font-semibold text-[#3C3E44] hover:border-[#6B6E75] hover:bg-[#DFDBD2] transition cursor-pointer"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#6E4427]" />
              <span>Painel</span>
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              className="relative flex items-center gap-2 rounded-full bg-gradient-to-r from-[#5E3A22] to-[#3F2616] px-4 py-2 text-xs font-bold text-[#FAF6F0] shadow-md hover:from-[#6F4529] hover:to-[#4B2E1B] transition cursor-pointer"
            >
              <ShoppingBag className="h-4 w-4 text-[#DFB98B]" />
              <span className="hidden sm:inline">Sacola</span>
              {cartCount > 0 && (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#DFB98B] text-[10px] font-black text-[#2A1A10]">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Menu Mobile */}
        {mobileMenu && (
          <div className="border-t border-[#D2CCC1] bg-[#F5F3EE] p-4 lg:hidden space-y-4">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6E75]" />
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
                className="w-full rounded-full border border-[#C8C3B8] bg-white py-2 pl-10 pr-4 text-xs text-[#26272B] placeholder:text-[#787A82]"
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
                  activeCategory === 'todos' ? 'bg-[#5E3A22] text-white' : 'bg-[#E5E1D8] text-[#3C3E44]'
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
                    activeCategory === c.slug ? 'bg-[#5E3A22] text-white' : 'bg-[#E5E1D8] text-[#3C3E44]'
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>

            <div className="flex justify-between border-t border-[#D2CCC1] pt-3 text-xs">
              <button
                type="button"
                onClick={() => {
                  setShowTrackModal(true);
                  setMobileMenu(false);
                }}
                className="font-bold text-[#6E4427]"
              >
                🚴 Acompanhar Pedido
              </button>
              <button
                type="button"
                onClick={() => {
                  onNavigate('/admin');
                  setMobileMenu(false);
                }}
                className="font-bold text-[#46494F]"
              >
                🔐 Painel de Gestão
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Modal Rastrear Pedido */}
      {showTrackModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1B18]/65 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-[#CFCAC0] bg-[#FAF8F5] p-6 shadow-2xl text-[#26272B] space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#2D2118] flex items-center gap-2">
                <Bike className="h-5 w-5 text-[#7A5130]" />
                Acompanhar seu Pedido
              </h3>
              <button
                type="button"
                onClick={() => setShowTrackModal(false)}
                className="rounded-full p-1 text-[#6B6E75] hover:bg-[#E7E3DB]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-xs text-[#555860] leading-relaxed">
              Digite o código do seu pedido (enviado na finalização ou no chat) para acompanhar as etapas de preparo na cozinha em tempo real.
            </p>

            <form onSubmit={handleTrackSubmit} className="space-y-3">
              <div>
                <label className="text-[11px] font-bold uppercase text-[#6B6E75]">
                  Código do Pedido
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: LMG-123456"
                  value={trackInput}
                  onChange={(e) => setTrackInput(e.target.value)}
                  className="mt-1 w-full rounded-2xl border border-[#C8C3B8] bg-white px-4 py-2.5 font-mono text-sm uppercase text-[#26272B] placeholder:text-[#96989F] focus:border-[#7A5130] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full rounded-2xl bg-gradient-to-r from-[#5E3A22] to-[#3F2616] py-3 text-sm font-bold text-white hover:from-[#6F4529] hover:to-[#4B2E1B] transition shadow-lg cursor-pointer"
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
