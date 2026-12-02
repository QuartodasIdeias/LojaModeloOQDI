import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  Heart,
  Minus,
  Moon,
  Plus,
  ShoppingBag,
  Sparkles,
  Star,
  Sun,
  Users,
  Utensils,
  X
} from 'lucide-react';
import { apiRequest, formatCurrency } from '../lib/api.js';
import {
  VideoShowcaseBanner,
  FooterCalloutBanner
} from './PredefinedBanners.jsx';

// Hook reutilizável para arrastar com o mouse no PC (no Android/iOS o toque horizontal já é nativo)
function useMouseDragScroll() {
  const ref = useRef(null);
  const stateRef = useRef({ down: false, startX: 0, startScrollLeft: 0, moved: false });
  const [dragging, setDragging] = useState(false);

  const handlers = {
    onMouseDown: (e) => {
      if (e.button !== 0 || !ref.current) return;
      stateRef.current = {
        down: true,
        startX: e.pageX - ref.current.offsetLeft,
        startScrollLeft: ref.current.scrollLeft,
        moved: false
      };
      setDragging(true);
    },
    onMouseMove: (e) => {
      const st = stateRef.current;
      if (!st.down || !ref.current) return;
      const x = e.pageX - ref.current.offsetLeft;
      const delta = x - st.startX;
      if (Math.abs(delta) > 6) st.moved = true;
      if (st.moved) {
        e.preventDefault();
        ref.current.scrollLeft = st.startScrollLeft - delta * 1.15;
      }
    },
    onMouseUp: () => {
      stateRef.current.down = false;
      setDragging(false);
    },
    onMouseLeave: () => {
      stateRef.current.down = false;
      setDragging(false);
    },
    onClickCapture: (e) => {
      if (stateRef.current.moved) {
        e.preventDefault();
        e.stopPropagation();
        stateRef.current.moved = false;
      }
    }
  };

  return { ref, dragging, handlers };
}

// Carrossel Horizontal Reutilizável (Arraste com toque no Android/iOS e com mouse no PC)
function HorizontalProductShelf({ id, title, subtitle, badge, items = [], onSelectProduct, onViewAll }) {
  const { ref: scrollRef, dragging, handlers } = useMouseDragScroll();

  if (!items || items.length === 0) return null;

  function scrollByDir(dir) {
    if (!scrollRef.current) return;
    scrollRef.current.scrollBy({ left: dir * 320, behavior: 'smooth' });
  }

  return (
    <section id={id} className="space-y-3">
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight truncate" style={{ color: 'var(--ink-primary)' }}>
              {title}
            </h2>
            {badge && (
              <span
                className="rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider shrink-0"
                style={{ backgroundColor: 'var(--accent-pill)', color: 'var(--accent-text)' }}
              >
                {badge}
              </span>
            )}
          </div>
          {subtitle && (
            <p className="text-[11px] sm:text-xs mt-0.5 truncate" style={{ color: 'var(--ink-muted)' }}>
              {subtitle}
            </p>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {onViewAll && (
            <button
              type="button"
              onClick={onViewAll}
              className="text-xs font-semibold hover:underline cursor-pointer mr-1"
              style={{ color: 'var(--wood-primary)' }}
            >
              Ver mais
            </button>
          )}
          <button
            type="button"
            onClick={() => scrollByDir(-1)}
            className="hidden sm:flex h-7 w-7 items-center justify-center rounded-full border transition opacity-75 hover:opacity-100 cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-metal)',
              color: 'var(--ink-primary)'
            }}
            aria-label="Rolar para esquerda"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => scrollByDir(1)}
            className="hidden sm:flex h-7 w-7 items-center justify-center rounded-full border transition opacity-75 hover:opacity-100 cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-metal)',
              color: 'var(--ink-primary)'
            }}
            aria-label="Rolar para direita"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Trilho Horizontal Minimalista: toque nativo no Android/iOS + arraste com mouse no PC */}
      <div
        ref={scrollRef}
        {...handlers}
        className={`flex gap-3.5 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 no-scrollbar select-none ${
          dragging ? 'cursor-grabbing' : 'cursor-grab snap-x snap-mandatory'
        }`}
      >
        {items.map((p) => {
          const hasDiscount = p.original_price_cents > p.price_cents;
          const discountPct = hasDiscount
            ? Math.round(((p.original_price_cents - p.price_cents) / p.original_price_cents) * 100)
            : 0;

          return (
            <article
              key={p.id}
              onClick={() => onSelectProduct(p)}
              className="group snap-start shrink-0 w-[206px] sm:w-[234px] flex flex-col justify-between overflow-hidden rounded-2xl border transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-metal)'
              }}
            >
              <div>
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#E9E6DF]">
                  <img
                    src={p.image_url || 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=600&q=80'}
                    alt={p.name}
                    loading="lazy"
                    draggable={false}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105 pointer-events-none"
                  />

                  {hasDiscount && (
                    <span className="absolute top-2.5 left-2.5 rounded-full bg-emerald-700/95 px-2 py-0.5 text-[10px] font-bold text-white">
                      -{discountPct}%
                    </span>
                  )}

                  <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-[#3D2718] backdrop-blur-xs">
                    <Clock className="h-2.5 w-2.5" />
                    {p.prep_time_minutes || 20} min
                  </span>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectProduct(p);
                    }}
                    className="absolute bottom-2 right-2 flex h-7 w-7 items-center justify-center rounded-full text-white shadow-sm transition group-hover:scale-105"
                    style={{ backgroundColor: 'var(--wood-deep)' }}
                    aria-label={`Pedir ${p.name}`}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="p-3 space-y-1">
                  <h3
                    className="font-display text-sm font-bold leading-snug line-clamp-1"
                    style={{ color: 'var(--ink-primary)' }}
                  >
                    {p.name}
                  </h3>
                  <p className="text-[11px] line-clamp-2 leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
                    {p.short_description}
                  </p>
                </div>
              </div>

              <div className="px-3 pb-3 pt-1 flex items-baseline justify-between gap-1">
                <div className="flex items-baseline gap-1.5">
                  <span className="font-mono text-sm font-extrabold text-[#2B593F]">
                    {formatCurrency(p.price_cents)}
                  </span>
                  {hasDiscount && (
                    <span className="text-[10px] line-through opacity-50">
                      {formatCurrency(p.original_price_cents)}
                    </span>
                  )}
                </div>
                <span className="text-[10px] truncate max-w-[78px]" style={{ color: 'var(--ink-muted)' }}>
                  {p.portion_size}
                </span>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

// Carrossel "Coisas do Mês / Importante" com arraste suave (Toque no Android/iOS + Mouse no PC + Setas + Bolinhas)
function MonthlyHighlightsCarousel({ slides = [], mealPeriod = 'almoco', onNavigate }) {
  const [index, setIndex] = useState(0);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [paused, setPaused] = useState(false);

  const dragRef = useRef({ active: false, startX: 0, startY: 0, deltaX: 0, lockedHorizontal: false, moved: false });
  const count = slides.length;
  const activeIdx = count > 0 ? ((index % count) + count) % count : 0;

  useEffect(() => {
    if (count <= 1 || isDragging || paused) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % count);
    }, 6000);
    return () => clearInterval(timer);
  }, [count, isDragging, paused]);

  if (!count) return null;

  function goTo(next) {
    setIndex(((next % count) + count) % count);
  }

  function startDrag(clientX, clientY) {
    if (count <= 1) return;
    dragRef.current = {
      active: true,
      startX: clientX,
      startY: clientY,
      deltaX: 0,
      lockedHorizontal: false,
      moved: false
    };
    setIsDragging(true);
    setDragOffset(0);
  }

  function moveDrag(clientX, clientY, isTouch = false) {
    const st = dragRef.current;
    if (!st.active) return;
    const dx = clientX - st.startX;
    const dy = clientY - st.startY;

    if (isTouch && !st.lockedHorizontal) {
      if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 8) {
        // Usuário está rolando a página verticalmente: libera o gesto
        st.active = false;
        setIsDragging(false);
        setDragOffset(0);
        return;
      }
      if (Math.abs(dx) > 8) {
        st.lockedHorizontal = true;
      }
    }

    if (Math.abs(dx) > 8) st.moved = true;
    st.deltaX = dx;
    setDragOffset(dx);
  }

  function endDrag() {
    const st = dragRef.current;
    if (!st.active) return;
    st.active = false;
    const dx = st.deltaX;
    setIsDragging(false);
    setDragOffset(0);

    if (Math.abs(dx) >= 42) {
      if (dx < 0) goTo(activeIdx + 1);
      else goTo(activeIdx - 1);
    }
  }

  return (
    <section
      className="space-y-2.5"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => {
        setPaused(false);
        if (dragRef.current.active) endDrag();
      }}
    >
      <div
        data-hero-carousel="true"
        onMouseDown={(e) => {
          if (e.button !== 0) return;
          startDrag(e.clientX, e.clientY);
        }}
        onMouseMove={(e) => moveDrag(e.clientX, e.clientY, false)}
        onMouseUp={endDrag}
        onTouchStart={(e) => {
          const t = e.touches?.[0];
          if (t) startDrag(t.clientX, t.clientY);
        }}
        onTouchMove={(e) => {
          const t = e.touches?.[0];
          if (t) moveDrag(t.clientX, t.clientY, true);
        }}
        onTouchEnd={endDrag}
        onTouchCancel={endDrag}
        onClickCapture={(e) => {
          if (dragRef.current.moved) {
            e.preventDefault();
            e.stopPropagation();
            dragRef.current.moved = false;
          }
        }}
        className={`group relative overflow-hidden rounded-3xl border shadow-sm surface-wood-steel text-[#FAF6F0] select-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        style={{
          borderColor: 'var(--border-metal)',
          touchAction: 'pan-y'
        }}
      >
        {/* Trilho deslizante real — acompanha o dedo no Android e o mouse no PC */}
        <div
          className="flex w-full"
          style={{
            transform: `translate3d(calc(${-activeIdx * 100}% + ${dragOffset}px), 0, 0)`,
            transition: isDragging ? 'none' : 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)'
          }}
        >
          {slides.map((slide, idx) => (
            <div
              key={slide.id || idx}
              data-hero-slide={idx}
              className="relative min-w-full shrink-0 overflow-hidden"
            >
              <div className="absolute inset-0 opacity-30 pointer-events-none">
                <img
                  src={slide.media_url}
                  alt={slide.title}
                  draggable={false}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#231C17]/92 via-[#332419]/78 to-[#231C17]/25" />
              </div>

              <div className="relative z-10 flex flex-col justify-between p-5 sm:p-7 min-h-[156px] sm:min-h-[188px]">
                <div className="max-w-xl space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#E6C79F]">
                    {mealPeriod === 'jantar' ? <Moon className="h-3 w-3" /> : <Sun className="h-3 w-3" />}
                    <span>{slide.badge_text || (mealPeriod === 'jantar' ? 'Destaques do Jantar' : 'Destaques do Almoço')}</span>
                  </div>

                  <h2 className="font-display text-xl sm:text-2xl font-bold text-white leading-tight">
                    {slide.title}
                  </h2>

                  {slide.subtitle && (
                    <p className="text-xs sm:text-sm text-[#E5DDD3]/90 line-clamp-2 leading-relaxed">
                      {slide.subtitle}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between gap-3">
                  {slide.button_text && (
                    <button
                      type="button"
                      onClick={() => {
                        if (slide.link_url?.startsWith('#')) {
                          const targetId = slide.link_url.replace('#', '');
                          const el = document.getElementById(`sec-${targetId}`) || document.getElementById(targetId);
                          el?.scrollIntoView({ behavior: 'smooth' });
                        } else if (slide.link_url) {
                          onNavigate(slide.link_url);
                        }
                      }}
                      className="rounded-full bg-[#DFB98B] px-4 py-2 text-xs font-extrabold text-[#26170D] hover:bg-[#ECCBA2] transition cursor-pointer"
                    >
                      {slide.button_text}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Setas discretas no PC (complementam o arraste com mouse e o swipe no celular) */}
        {count > 1 && (
          <div className="hidden sm:flex items-center gap-1.5 absolute bottom-5 right-6 z-20 opacity-75 group-hover:opacity-100 transition">
            <button
              type="button"
              onMouseDown={(e) => e.stopPropagation()}
              onClick={() => goTo(activeIdx - 1)}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/12 text-white backdrop-blur-xs hover:bg-white/25 cursor-pointer"
              aria-label="Slide anterior"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.stopPropagation()}
              onClick={() => goTo(activeIdx + 1)}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/12 text-white backdrop-blur-xs hover:bg-white/25 cursor-pointer"
              aria-label="Próximo slide"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* Bolinhas minimalistas indicadoras (• • •) */}
      {count > 1 && (
        <div className="flex items-center justify-center gap-1.5 pt-0.5">
          {slides.map((s, idx) => (
            <button
              key={s.id || idx}
              type="button"
              onClick={() => goTo(idx)}
              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                idx === activeIdx ? 'w-6 opacity-100' : 'w-1.5 opacity-35 hover:opacity-70'
              }`}
              style={{ backgroundColor: 'var(--wood-primary)' }}
              aria-label={`Ir para destaque ${idx + 1}`}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export function HomeAndCatalogPage({
  categories = [],
  featuredProducts = [],
  promotions = [],
  products = [],
  banners = [],
  loading = false,
  activeCategory = 'todos',
  mealPeriod = 'almoco',
  onNavigate,
  onAddToCart,
  searchQuery = ''
}) {
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [modalOptions, setModalOptions] = useState({});
  const [modalNotes, setModalNotes] = useState('');
  const [modalQty, setModalQty] = useState(1);
  const { ref: catStripRef, dragging: draggingCats, handlers: catDragHandlers } = useMouseDragScroll();

  const heroSlides = banners.filter((b) => b.slot === 'hero_top');
  const videoBanner = banners.find((b) => b.slot === 'video_showcase');
  const footerBanner = banners.find((b) => b.slot === 'footer_callout');

  const isDinner = mealPeriod === 'jantar';

  function handleOpenItemModal(p) {
    setSelectedProduct(p);
    setModalQty(1);
    setModalNotes('');
    const init = {};
    if (p.customization_options) {
      try {
        const opts = typeof p.customization_options === 'string'
          ? JSON.parse(p.customization_options)
          : p.customization_options;
        opts.forEach((o) => {
          if (o.options?.[0]) init[o.title] = o.options[0];
        });
      } catch {}
    }
    setModalOptions(init);
  }

  function handleConfirmAddFromModal() {
    if (!selectedProduct) return;
    const formattedOpts = Object.entries(modalOptions)
      .map(([k, v]) => `${k}: ${v}`)
      .join(' | ') + (modalNotes ? ` (Obs: ${modalNotes})` : '');

    onAddToCart(
      {
        ...selectedProduct,
        selectedOptions: formattedOpts
      },
      modalQty,
      false
    );
    setSelectedProduct(null);
  }

  // Agrupamento dos pratos por categoria (já filtrados pelo turno Almoço/Jantar)
  const groupedProducts = categories
    .map((cat) => ({
      ...cat,
      items: products.filter((p) => p.category_slug === cat.slug)
    }))
    .filter((cat) => cat.items.length > 0);

  const isFilteredView = Boolean(searchQuery.trim()) || activeCategory !== 'todos';

  return (
    <div className="mx-auto max-w-6xl px-4 py-4 sm:py-6 space-y-6 pb-24 lg:pb-10">
      {/* ========================================================
          1. FILEIRA DE CATEGORIAS EM QUADRADOS ARREDONDADOS (IGUAL DESENHO + IFOOD)
          ======================================================== */}
      <section aria-label="Categorias do Cardápio">
        <div className="flex items-center justify-between mb-2.5">
          <div className="flex items-center gap-2 text-xs font-bold" style={{ color: 'var(--ink-muted)' }}>
            {isDinner ? (
              <Moon className="h-3.5 w-3.5" style={{ color: 'var(--wood-primary)' }} />
            ) : (
              <Sun className="h-3.5 w-3.5" style={{ color: 'var(--wood-primary)' }} />
            )}
            <span>
              {isDinner ? 'Cardápio Jantar · 17h às 05h' : 'Cardápio Almoço · 06h às 17h'}
            </span>
          </div>
          <div className="flex items-center gap-1 text-xs font-bold" style={{ color: 'var(--wood-primary)' }}>
            <Star className="h-3.5 w-3.5 fill-current" />
            <span>4.9</span>
            <span className="font-normal opacity-70 hidden sm:inline">• 20-30 min</span>
          </div>
        </div>

        <div
          ref={catStripRef}
          {...catDragHandlers}
          className={`flex gap-3 overflow-x-auto pb-1.5 -mx-4 px-4 sm:mx-0 sm:px-0 no-scrollbar select-none ${
            draggingCats ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          {/* Tile "Todos" */}
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="flex flex-col items-center gap-1.5 shrink-0 w-[72px] sm:w-[88px] group cursor-pointer"
          >
            <div
              className="flex h-[66px] w-[66px] sm:h-[80px] sm:w-[80px] items-center justify-center rounded-2xl border transition group-hover:-translate-y-0.5"
              style={
                activeCategory === 'todos'
                  ? { backgroundColor: 'var(--wood-deep)', borderColor: 'var(--wood-deep)', color: '#FAF6F0' }
                  : { backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-metal)', color: 'var(--wood-primary)' }
              }
            >
              <Utensils className="h-5 w-5" />
            </div>
            <span
              className="text-[11px] font-semibold text-center leading-tight line-clamp-1"
              style={{ color: activeCategory === 'todos' ? 'var(--wood-deep)' : 'var(--ink-primary)' }}
            >
              Todos
            </span>
          </button>

          {/* Tiles de Categorias com Foto do Prato (Estilo Minimalista) */}
          {categories.map((cat) => {
            const isActive = activeCategory === cat.slug;
            return (
              <button
                key={cat.slug}
                type="button"
                onClick={() => onNavigate(isActive ? '/' : `/categoria/${cat.slug}`)}
                className="flex flex-col items-center gap-1.5 shrink-0 w-[72px] sm:w-[88px] group cursor-pointer"
              >
                <div
                  className={`h-[66px] w-[66px] sm:h-[80px] sm:w-[80px] overflow-hidden rounded-2xl border p-1 transition group-hover:-translate-y-0.5 ${
                    isActive ? 'ring-1 ring-[#5E3B1E]' : ''
                  }`}
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: isActive ? 'var(--wood-deep)' : 'var(--border-metal)'
                  }}
                >
                  <img
                    src={cat.image_url || 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=300&q=80'}
                    alt={cat.name}
                    draggable={false}
                    className="h-full w-full rounded-xl object-cover pointer-events-none"
                  />
                </div>
                <span
                  className="text-[11px] font-semibold text-center leading-tight line-clamp-1"
                  style={{ color: isActive ? 'var(--wood-deep)' : 'var(--ink-primary)' }}
                >
                  {cat.name}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* ========================================================
          2. COISAS DO MÊS / IMPORTANTE (CARROSSEL COM BOLINHAS)
          ======================================================== */}
      {!isFilteredView && (
        <MonthlyHighlightsCarousel
          slides={heroSlides}
          mealPeriod={mealPeriod}
          onNavigate={onNavigate}
        />
      )}

      {/* ========================================================
          3. CARROSSEL "PROMOÇÕES" & CARROSSEL "FAVORITOS" (IGUAL DESENHO)
          ======================================================== */}
      {!isFilteredView && !loading && (
        <>
          <HorizontalProductShelf
            id="sec-promocoes"
            title="Promoções"
            subtitle="Pratos e combos selecionados com desconto direto"
            badge="Oferta"
            items={promotions}
            onSelectProduct={handleOpenItemModal}
          />

          <HorizontalProductShelf
            id="sec-favoritos"
            title="Favoritos"
            subtitle={isDinner ? 'Os mais pedidos da nossa cozinha noturna' : 'Os mais pedidos do nosso almoço artesanal'}
            badge={isDinner ? 'Noite' : 'Almoço'}
            items={featuredProducts}
            onSelectProduct={handleOpenItemModal}
          />
        </>
      )}

      {/* ========================================================
          4. CARROSSÉIS HORIZONTAIS POR CATEGORIA (ROLAGEM LATERAL SUAVE)
          ======================================================== */}
      {loading ? (
        <div className="py-16 text-center" style={{ color: 'var(--ink-muted)' }}>
          <div
            className="inline-flex h-8 w-8 animate-spin rounded-full border-2 border-t-transparent"
            style={{ borderColor: 'var(--wood-primary)', borderTopColor: 'transparent' }}
          />
          <p className="mt-3 text-xs font-semibold">Preparando cardápio...</p>
        </div>
      ) : products.length === 0 ? (
        <div
          className="rounded-3xl border p-10 text-center space-y-2"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-metal)' }}
        >
          <p className="text-sm font-bold" style={{ color: 'var(--ink-primary)' }}>
            Nenhum prato encontrado neste filtro.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="rounded-full px-4 py-1.5 text-xs font-bold text-white cursor-pointer"
            style={{ backgroundColor: 'var(--wood-deep)' }}
          >
            Ver todo o cardápio do turno
          </button>
        </div>
      ) : (
        <div className="space-y-7">
          {groupedProducts.map((catGroup) => (
            <HorizontalProductShelf
              key={catGroup.slug}
              id={`cat-${catGroup.slug}`}
              title={catGroup.name}
              subtitle={catGroup.description}
              items={catGroup.items}
              onSelectProduct={handleOpenItemModal}
              onViewAll={activeCategory === 'todos' ? () => onNavigate(`/categoria/${catGroup.slug}`) : null}
            />
          ))}
        </div>
      )}

      {/* ========================================================
          5. VÍDEO DA COZINHA & CHAMADA VIP NO FINAL DA PÁGINA
          ======================================================== */}
      {!isFilteredView && (
        <div className="space-y-6 pt-4 border-t" style={{ borderColor: 'var(--border-metal)' }}>
          {videoBanner && <VideoShowcaseBanner banner={videoBanner} />}
          {footerBanner && <FooterCalloutBanner banner={footerBanner} onNavigate={onNavigate} />}
        </div>
      )}

      {/* ========================================================
          6. MODAL DE CUSTOMIZAÇÃO DO PRATO (ESTILO IFOOD)
          ======================================================== */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1B18]/70 p-4 backdrop-blur-sm overflow-y-auto">
          <div
            className="relative w-full max-w-xl rounded-3xl border shadow-2xl overflow-hidden my-6"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-metal)',
              color: 'var(--ink-primary)'
            }}
          >
            <button
              type="button"
              onClick={() => setSelectedProduct(null)}
              className="absolute top-4 right-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#2D221A] hover:bg-white shadow-md transition cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="aspect-16/9 w-full overflow-hidden bg-[#E5E1D8]">
              <img
                src={selectedProduct.image_url || 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80'}
                alt={selectedProduct.name}
                className="h-full w-full object-cover"
              />
            </div>

            <div className="p-6 space-y-5 max-h-[58vh] overflow-y-auto">
              <div>
                <h3 className="font-display text-2xl font-bold">{selectedProduct.name}</h3>
                <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
                  {selectedProduct.short_description}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-3 py-1 font-bold"
                    style={{ backgroundColor: 'var(--accent-pill)', color: 'var(--accent-text)' }}
                  >
                    <Clock className="h-3.5 w-3.5" />
                    Preparo: {selectedProduct.prep_time_minutes || 20} min
                  </span>
                  <span
                    className="inline-flex items-center gap-1 rounded-full border px-3 py-1 font-semibold"
                    style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-metal)' }}
                  >
                    <Users className="h-3.5 w-3.5" />
                    {selectedProduct.portion_size || 'Individual'}
                  </span>
                </div>

                {selectedProduct.ingredients && (
                  <div
                    className="mt-3 rounded-2xl border p-3 text-xs"
                    style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-metal)', color: 'var(--ink-muted)' }}
                  >
                    <strong style={{ color: 'var(--ink-primary)' }}>Ingredientes: </strong>
                    {selectedProduct.ingredients}
                  </div>
                )}
              </div>

              {(() => {
                let opts = [];
                try {
                  opts = typeof selectedProduct.customization_options === 'string'
                    ? JSON.parse(selectedProduct.customization_options)
                    : (selectedProduct.customization_options || []);
                } catch {}
                if (!opts.length) return null;

                return (
                  <div className="space-y-4">
                    {opts.map((grp, gIdx) => (
                      <div
                        key={gIdx}
                        className="rounded-2xl border p-4 space-y-2"
                        style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-metal)' }}
                      >
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span>{grp.title}</span>
                          {grp.required && (
                            <span
                              className="rounded px-2 py-0.5 text-[9px] font-black uppercase"
                              style={{ backgroundColor: 'var(--accent-pill)', color: 'var(--accent-text)' }}
                            >
                              Obrigatório
                            </span>
                          )}
                        </div>

                        <div className="grid gap-2">
                          {grp.options?.map((op, oIdx) => (
                            <label
                              key={oIdx}
                              className="flex items-center justify-between rounded-xl border p-2.5 text-xs font-semibold cursor-pointer transition bg-white"
                              style={{
                                borderColor: modalOptions[grp.title] === op ? 'var(--wood-primary)' : 'var(--border-metal)'
                              }}
                            >
                              <div className="flex items-center gap-2">
                                <input
                                  type="radio"
                                  name={`modal_opt_${gIdx}`}
                                  checked={modalOptions[grp.title] === op}
                                  onChange={() => setModalOptions((prev) => ({ ...prev, [grp.title]: op }))}
                                  className="accent-[#6E4427]"
                                />
                                <span>{op}</span>
                              </div>
                            </label>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}

              <div>
                <label className="text-xs font-bold uppercase" style={{ color: 'var(--ink-muted)' }}>
                  Alguma observação para a cozinha?
                </label>
                <textarea
                  rows={2}
                  value={modalNotes}
                  onChange={(e) => setModalNotes(e.target.value)}
                  placeholder="Ex: sem cebola, ponto menos, talheres descartáveis..."
                  className="mt-1 w-full rounded-2xl border bg-white p-3 text-xs text-[#26272B] placeholder:text-[#8E9096] focus:outline-none"
                  style={{ borderColor: 'var(--border-metal)' }}
                />
              </div>
            </div>

            <div
              className="border-t p-4 flex items-center gap-4"
              style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-metal)' }}
            >
              <div className="flex items-center rounded-full border bg-white px-3 py-2" style={{ borderColor: 'var(--border-metal)' }}>
                <button
                  type="button"
                  onClick={() => setModalQty((q) => Math.max(1, q - 1))}
                  className="p-1 opacity-75 hover:opacity-100 cursor-pointer"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-8 text-center font-mono font-bold text-sm">{modalQty}</span>
                <button
                  type="button"
                  onClick={() => setModalQty((q) => q + 1)}
                  className="p-1 opacity-75 hover:opacity-100 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleConfirmAddFromModal}
                className="flex-1 inline-flex items-center justify-between rounded-full px-6 py-3.5 text-xs sm:text-sm font-extrabold text-white transition shadow-lg cursor-pointer"
                style={{ backgroundColor: 'var(--wood-deep)' }}
              >
                <span>Adicionar</span>
                <span className="font-mono text-[#EBD2B0]">
                  {formatCurrency(selectedProduct.price_cents * modalQty)}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function ProductDetailPage({ slug, onNavigate, onAddToCart }) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [selectedImg, setSelectedImg] = useState(0);
  const [selectedOptions, setSelectedOptions] = useState({});
  const [notes, setNotes] = useState('');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    setLoading(true);
    apiRequest(`/api/products/${encodeURIComponent(slug)}`)
      .then((res) => {
        setData(res);
        if (res.product?.customization_options) {
          try {
            const opts = typeof res.product.customization_options === 'string'
              ? JSON.parse(res.product.customization_options)
              : res.product.customization_options;
            const init = {};
            opts.forEach((o) => {
              if (o.options?.[0]) init[o.title] = o.options[0];
            });
            setSelectedOptions(init);
          } catch {}
        }
      })
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center" style={{ color: 'var(--ink-muted)' }}>
        <div className="inline-flex h-8 w-8 animate-spin rounded-full border-2 border-[#6E4427] border-t-transparent" />
        <p className="mt-3 text-xs font-semibold">Carregando detalhes do prato...</p>
      </div>
    );
  }

  if (!data?.product) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <h2 className="text-lg font-bold">Prato não encontrado</h2>
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="mt-4 rounded-full bg-[#5E3A22] px-5 py-2 text-xs font-bold text-white"
        >
          Voltar ao Cardápio
        </button>
      </div>
    );
  }

  const { product, images } = data;
  const currentImages = images?.length > 0 ? images : [{ url: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80' }];

  let parsedOptions = [];
  try {
    parsedOptions = typeof product.customization_options === 'string'
      ? JSON.parse(product.customization_options)
      : (product.customization_options || []);
  } catch {}

  function handleAdd() {
    const formattedOpts = Object.entries(selectedOptions)
      .map(([k, v]) => `${k}: ${v}`)
      .join(' | ') + (notes ? ` (Obs: ${notes})` : '');

    onAddToCart(
      {
        ...product,
        image_url: currentImages[0]?.url,
        selectedOptions: formattedOpts
      },
      quantity
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 pb-24 lg:pb-10 space-y-6">
      <button
        type="button"
        onClick={() => onNavigate('/')}
        className="inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-semibold transition cursor-pointer"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-metal)' }}
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Voltar ao Cardápio
      </button>

      <div
        className="grid gap-8 lg:grid-cols-12 rounded-3xl border p-6 sm:p-8 shadow-md"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-metal)' }}
      >
        <div className="space-y-4 lg:col-span-6">
          <div className="aspect-4/3 overflow-hidden rounded-3xl border bg-[#EFECE6]" style={{ borderColor: 'var(--border-metal)' }}>
            <img src={currentImages[selectedImg]?.url} alt={product.name} className="h-full w-full object-cover" />
          </div>
          {currentImages.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-2">
              {currentImages.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImg(idx)}
                  className={`h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-2 transition ${
                    selectedImg === idx ? 'border-[#6E4427] scale-105' : 'border-[#D5CFC4] opacity-75'
                  }`}
                >
                  <img src={img.url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-5 lg:col-span-6">
          <div>
            <h1 className="font-display text-3xl font-bold">{product.name}</h1>
            <div className="flex flex-wrap items-center gap-2.5 mt-3">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold"
                style={{ backgroundColor: 'var(--accent-pill)', color: 'var(--accent-text)' }}
              >
                <Clock className="h-3.5 w-3.5" />
                Preparo: {product.prep_time_minutes || 20} min
              </span>
              <span
                className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold"
                style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-metal)' }}
              >
                <Users className="h-3.5 w-3.5" />
                {product.portion_size || 'Individual'}
              </span>
            </div>

            <div className="mt-4 flex items-baseline gap-3">
              <span className="font-mono text-3xl font-extrabold text-[#2B593F]">
                {formatCurrency(product.price_cents)}
              </span>
              {product.original_price_cents > product.price_cents && (
                <span className="text-sm line-through opacity-55">
                  {formatCurrency(product.original_price_cents)}
                </span>
              )}
            </div>
          </div>

          <p className="text-sm leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
            {product.short_description}
          </p>

          {product.ingredients && (
            <div className="rounded-2xl border p-4 text-xs" style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-metal)' }}>
              <strong>Ingredientes: </strong>
              {product.ingredients}
            </div>
          )}

          {parsedOptions.length > 0 && (
            <div className="space-y-3">
              {parsedOptions.map((optGroup, idx) => (
                <div key={idx} className="rounded-2xl border p-4 space-y-2" style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-metal)' }}>
                  <div className="text-xs font-bold">{optGroup.title}</div>
                  <div className="grid gap-2">
                    {optGroup.options?.map((opt, oIdx) => (
                      <label key={oIdx} className="flex items-center gap-2 rounded-xl border bg-white p-2.5 text-xs font-semibold cursor-pointer" style={{ borderColor: selectedOptions[optGroup.title] === opt ? 'var(--wood-primary)' : 'var(--border-metal)' }}>
                        <input
                          type="radio"
                          name={`opt_${idx}`}
                          checked={selectedOptions[optGroup.title] === opt}
                          onChange={() => setSelectedOptions((prev) => ({ ...prev, [optGroup.title]: opt }))}
                          className="accent-[#6E4427]"
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Observação para a cozinha..."
            className="w-full rounded-2xl border bg-white p-3 text-xs text-[#26272B]"
            style={{ borderColor: 'var(--border-metal)' }}
          />

          <div className="flex items-center gap-3">
            <div className="flex items-center rounded-full border bg-white px-3 py-2" style={{ borderColor: 'var(--border-metal)' }}>
              <button type="button" onClick={() => setQuantity((q) => Math.max(1, q - 1))} className="px-2 font-bold cursor-pointer">-</button>
              <span className="w-8 text-center font-mono font-bold">{quantity}</span>
              <button type="button" onClick={() => setQuantity((q) => q + 1)} className="px-2 font-bold cursor-pointer">+</button>
            </div>
            <button
              type="button"
              onClick={handleAdd}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-full py-3.5 text-sm font-extrabold text-white shadow-lg cursor-pointer"
              style={{ backgroundColor: 'var(--wood-deep)' }}
            >
              <ShoppingBag className="h-4 w-4 text-[#DFB98B]" />
              Pedir • {formatCurrency(product.price_cents * quantity)}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function DemoPaymentNoticePage({ orderCode, onNavigate }) {
  return (
    <div className="mx-auto max-w-lg px-4 py-16 text-center">
      <div
        className="rounded-3xl border p-8 shadow-xl space-y-5"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-metal)' }}
      >
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full" style={{ backgroundColor: 'var(--accent-pill)', color: 'var(--accent-text)' }}>
          <Utensils className="h-7 w-7" />
        </div>
        <h2 className="font-display text-2xl font-bold">Aviso de Loja Modelo</h2>
        <p className="text-xs leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
          Este é um ambiente demonstrativo desenvolvido por <strong>O Quarto das Ideias</strong>. Nenhuma transação financeira real foi efetuada.
        </p>
        {orderCode && (
          <div className="rounded-2xl border p-4" style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-metal)' }}>
            <div className="text-[11px] font-bold opacity-70">Código do Pedido</div>
            <div className="font-mono text-lg font-extrabold" style={{ color: 'var(--wood-primary)' }}>{orderCode}</div>
          </div>
        )}
        <div className="pt-2 flex flex-col gap-2">
          {orderCode && (
            <button
              type="button"
              onClick={() => onNavigate(`/rastreio/${orderCode}`)}
              className="w-full rounded-full py-3 text-xs font-extrabold text-white shadow cursor-pointer"
              style={{ backgroundColor: 'var(--wood-deep)' }}
            >
              Acompanhar Preparo ao Vivo
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="w-full rounded-full border bg-white py-3 text-xs font-bold cursor-pointer"
            style={{ borderColor: 'var(--border-metal)' }}
          >
            Voltar ao Cardápio
          </button>
        </div>
      </div>
    </div>
  );
}
