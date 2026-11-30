import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bike,
  CheckCircle2,
  ChevronRight,
  Clock,
  Flame,
  Heart,
  Info,
  Minus,
  Percent,
  Plus,
  Search,
  Share2,
  ShoppingBag,
  Sparkles,
  Star,
  Users,
  Utensils,
  X
} from 'lucide-react';
import { apiRequest, formatCurrency } from '../lib/api.js';
import {
  HeroTopBanner,
  PromoStripBanner,
  VideoShowcaseBanner,
  FooterCalloutBanner
} from './PredefinedBanners.jsx';

export function HomeAndCatalogPage({
  categories = [],
  featuredProducts = [],
  products = [],
  banners = [],
  loading = false,
  activeCategory = 'todos',
  sort = 'featured',
  onSortChange,
  onNavigate,
  onAddToCart,
  searchQuery = '',
  cartCount = 0,
  cartTotalCents = 0,
  onOpenCart
}) {
  // Modal de item estilo iFood
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [modalOptions, setModalOptions] = useState({});
  const [modalNotes, setModalNotes] = useState('');
  const [modalQty, setModalQty] = useState(1);

  // Banners dos 4 slots pré-determinados
  const heroBanner = banners.find((b) => b.slot === 'hero_top') || {
    title: 'Gastronomia Artesanal & Sabor Incomparável',
    subtitle: 'Burgers na brasa, massas frescas e pizzas no forno a lenha feitas na hora.',
    media_type: 'image',
    media_url: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1600&q=85',
    button_text: 'Ver Cardápio Completo',
    badge_text: 'Cozinha Aberta · Ingredientes Frescos'
  };

  const promoBanner = banners.find((b) => b.slot === 'promo_strip') || {
    title: 'Festival da Noite: 10% OFF no seu Pedido!',
    subtitle: 'Use o cupom MODELO10 acima de R$ 40 e receba quentinho em casa.',
    button_text: 'Aproveitar Cupom MODELO10',
    badge_text: 'Cupom Especial'
  };

  const videoBanner = banners.find((b) => b.slot === 'video_showcase');
  const footerBanner = banners.find((b) => b.slot === 'footer_callout');

  // Abre o modal de customização do prato (estilo iFood)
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
      false // Não abre o drawer lateral imediatamente, mantendo a fluidez do iFood
    );
    setSelectedProduct(null);
  }

  // Agrupamento dos pratos por categoria para layout estruturado estilo iFood
  const groupedProducts = categories.map((cat) => {
    const itemsInCat = products.filter((p) => p.category_slug === cat.slug);
    return {
      ...cat,
      items: itemsInCat
    };
  }).filter((cat) => cat.items.length > 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-4 space-y-6">
      {/* ========================================================
          1. HEADER DO RESTAURANTE ESTILO IFOOD
          ======================================================== */}
      <section className="relative overflow-hidden rounded-3xl border border-white/15 bg-zinc-900/80 shadow-2xl backdrop-blur-md">
        {/* Banner de Fundo do Restaurante */}
        <div className="relative h-44 sm:h-56 w-full overflow-hidden">
          <img
            src="https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1600&q=80"
            alt="La Bella Tavola Gastronomia"
            className="h-full w-full object-cover filter brightness-[0.7]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/40 to-transparent" />
        </div>

        {/* Informações de Perfil do Restaurante */}
        <div className="relative px-6 pb-6 pt-0 -mt-14 sm:-mt-16">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div className="flex items-end gap-4">
              {/* Logo Redondo com Borda */}
              <div className="relative flex h-20 w-20 sm:h-24 sm:w-24 shrink-0 items-center justify-center rounded-2xl sm:rounded-3xl border-4 border-zinc-950 bg-amber-400 text-zinc-950 font-black shadow-2xl text-2xl">
                🍽️
                <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-zinc-950 font-black text-xs ring-2 ring-zinc-950" title="Verificado">
                  ✓
                </span>
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
                    La Bella Tavola
                  </h1>
                  <span className="rounded-full bg-red-600/20 border border-red-500/40 px-2.5 py-0.5 text-[10px] font-black text-red-400 uppercase tracking-wider">
                    Super Restaurante
                  </span>
                </div>
                <p className="text-xs text-zinc-300 mt-0.5">
                  Gastronomia Artesanal • Burgers • Pizzas Forno a Lenha • Massas Frescas
                </p>
              </div>
            </div>

            {/* Status e Avaliação */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1 rounded-full bg-zinc-800/90 border border-white/10 px-3 py-1 text-xs font-bold text-amber-400">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                <span>4.9</span>
                <span className="text-zinc-400 font-normal">(500+ avaliações)</span>
              </div>
              <div className="flex items-center gap-1.5 rounded-full bg-emerald-950/60 border border-emerald-500/30 px-3 py-1 text-xs font-bold text-emerald-300">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Aberto agora até 23:30</span>
              </div>
            </div>
          </div>

          {/* Barra de Métricas de Entrega (Igual iFood) */}
          <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3 border-t border-white/10 pt-4 text-xs">
            <div className="flex items-center gap-2 text-zinc-300">
              <Bike className="h-4 w-4 text-amber-400 shrink-0" />
              <div>
                <span className="text-[10px] uppercase text-zinc-500 block">Tempo de Entrega</span>
                <strong className="text-white">25 - 35 min</strong>
              </div>
            </div>

            <div className="flex items-center gap-2 text-zinc-300">
              <Percent className="h-4 w-4 text-emerald-400 shrink-0" />
              <div>
                <span className="text-[10px] uppercase text-zinc-500 block">Taxa de Entrega</span>
                <strong className="text-emerald-400">R$ 7,90 (Grátis &gt; R$ 80)</strong>
              </div>
            </div>

            <div className="flex items-center gap-2 text-zinc-300">
              <Clock className="h-4 w-4 text-amber-400 shrink-0" />
              <div>
                <span className="text-[10px] uppercase text-zinc-500 block">Preparo Médio</span>
                <strong className="text-white">20 - 30 min</strong>
              </div>
            </div>

            <div className="flex items-center gap-2 text-zinc-300">
              <Utensils className="h-4 w-4 text-amber-400 shrink-0" />
              <div>
                <span className="text-[10px] uppercase text-zinc-500 block">Pedido Mínimo</span>
                <strong className="text-white">R$ 20,00</strong>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          2. BANNERS PRÉ-DETERMINADOS (SLOT 1 E SLOT 2)
          ======================================================== */}
      <HeroTopBanner banner={heroBanner} onNavigate={onNavigate} />
      <PromoStripBanner banner={promoBanner} />

      {/* ========================================================
          3. BARRA FIXA DE CATEGORIAS ESTILO IFOOD (STICKY NAV)
          ======================================================== */}
      <nav className="sticky top-16 z-30 -mx-4 px-4 py-3 bg-zinc-950/90 backdrop-blur-xl border-y border-white/10">
        <div className="mx-auto max-w-7xl flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className={`rounded-full px-4 py-2 text-xs font-bold shrink-0 transition cursor-pointer ${
                activeCategory === 'todos'
                  ? 'bg-amber-400 text-zinc-950 shadow-md font-extrabold'
                  : 'bg-zinc-900 border border-white/10 text-zinc-300 hover:bg-zinc-800'
              }`}
            >
              Todos os Pratos
            </button>
            {categories.map((c) => (
              <button
                key={c.slug}
                type="button"
                onClick={() => {
                  if (activeCategory === c.slug) {
                    const el = document.getElementById(`cat-${c.slug}`);
                    el?.scrollIntoView({ behavior: 'smooth' });
                  } else {
                    onNavigate(`/categoria/${c.slug}`);
                  }
                }}
                className={`rounded-full px-4 py-2 text-xs font-bold shrink-0 transition cursor-pointer ${
                  activeCategory === c.slug
                    ? 'bg-amber-400 text-zinc-950 shadow-md font-extrabold'
                    : 'bg-zinc-900 border border-white/10 text-zinc-300 hover:bg-zinc-800'
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>

          {/* Ordenação compacta */}
          <select
            value={sort}
            onChange={(e) => onSortChange(e.target.value)}
            className="hidden sm:block rounded-full border border-white/20 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-300 focus:outline-none"
          >
            <option value="featured">Destaques</option>
            <option value="price_asc">Menor Preço</option>
            <option value="price_desc">Maior Preço</option>
            <option value="prep_asc">Preparo Mais Rápido</option>
          </select>
        </div>
      </nav>

      {/* ========================================================
          4. SEÇÕES DO CARDÁPIO ESTILO IFOOD (CARDS HORIZONTAIS)
          ======================================================== */}
      {loading ? (
        <div className="py-20 text-center text-zinc-400">
          <div className="inline-flex h-8 w-8 animate-spin rounded-full border-2 border-amber-400 border-t-transparent" />
          <p className="mt-3 text-xs font-semibold">Carregando cardápio do restaurante...</p>
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-3xl border border-white/10 bg-zinc-900/50 p-12 text-center text-zinc-400">
          <p className="text-sm font-semibold">Nenhum prato encontrado para os termos da busca.</p>
        </div>
      ) : (
        <div className="space-y-10">
          {groupedProducts.map((catGroup) => (
            <section key={catGroup.slug} id={`cat-${catGroup.slug}`} className="space-y-4">
              <div className="border-b border-white/10 pb-2 flex items-baseline justify-between">
                <div>
                  <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white">
                    {catGroup.name}
                  </h2>
                  {catGroup.description && (
                    <p className="text-xs text-zinc-400 mt-0.5">{catGroup.description}</p>
                  )}
                </div>
                <span className="text-xs text-zinc-500 font-mono font-semibold">
                  {catGroup.items.length} {catGroup.items.length === 1 ? 'item' : 'itens'}
                </span>
              </div>

              {/* Grid 2 colunas estilo iFood */}
              <div className="grid gap-4 md:grid-cols-2">
                {catGroup.items.map((p) => {
                  const hasDiscount = p.original_price_cents > p.price_cents;
                  const discountPct = hasDiscount
                    ? Math.round(((p.original_price_cents - p.price_cents) / p.original_price_cents) * 100)
                    : 0;

                  let tags = [];
                  try {
                    tags = Array.isArray(p.dietary_tags)
                      ? p.dietary_tags
                      : (p.dietary_tags ? JSON.parse(p.dietary_tags) : []);
                  } catch {}

                  return (
                    <div
                      key={p.id}
                      onClick={() => handleOpenItemModal(p)}
                      className="group relative flex items-center justify-between gap-4 rounded-2xl sm:rounded-3xl border border-white/10 bg-zinc-900/80 p-4 transition-all duration-300 hover:border-amber-400/40 hover:bg-zinc-900 hover:shadow-xl cursor-pointer"
                    >
                      {/* Lado Esquerdo: Textos, Badges e Preço */}
                      <div className="flex-1 min-w-0 space-y-2">
                        {/* Tags Dietéticas */}
                        {tags.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {tags.slice(0, 2).map((tag, idx) => (
                              <span
                                key={idx}
                                className="rounded-full bg-amber-400/15 px-2 py-0.5 text-[9px] font-black text-amber-300 uppercase"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}

                        <h3 className="font-display text-base font-bold text-white group-hover:text-amber-400 transition truncate">
                          {p.name}
                        </h3>

                        {p.short_description && (
                          <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">
                            {p.short_description}
                          </p>
                        )}

                        {/* Metadados Gastronômicos (Tempo & Rendimento) */}
                        <div className="flex items-center gap-2 text-[11px] text-zinc-400 font-medium">
                          <span className="inline-flex items-center gap-1 text-amber-300">
                            <Clock className="h-3 w-3" />
                            {p.prep_time_minutes || 20} min
                          </span>
                          <span>•</span>
                          <span>{p.portion_size || 'Individual'}</span>
                        </div>

                        {/* Preço e Promoção */}
                        <div className="flex items-baseline gap-2 pt-1">
                          <span className="font-mono text-base font-extrabold text-emerald-400">
                            {formatCurrency(p.price_cents)}
                          </span>
                          {hasDiscount && (
                            <>
                              <span className="text-xs text-zinc-500 line-through">
                                {formatCurrency(p.original_price_cents)}
                              </span>
                              <span className="rounded bg-emerald-500/20 px-1.5 py-0.2 text-[10px] font-bold text-emerald-300">
                                -{discountPct}%
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Lado Direito: Imagem Quadrada com Botão '+' estilo iFood */}
                      <div className="relative h-28 w-28 sm:h-32 sm:w-32 shrink-0 overflow-hidden rounded-2xl bg-zinc-950">
                        <img
                          src={p.image_url || 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=400&q=80'}
                          alt={p.name}
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-108"
                        />
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenItemModal(p);
                          }}
                          className="absolute bottom-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-amber-400 text-zinc-950 font-black shadow-lg hover:bg-amber-300 transition"
                          title="Adicionar à Sacola"
                        >
                          <Plus className="h-5 w-5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* SLOT 3: VIDEO SHOWCASE BANNER */}
      {videoBanner && <VideoShowcaseBanner banner={videoBanner} />}

      {/* SLOT 4: FOOTER CALLOUT BANNER */}
      {footerBanner && <FooterCalloutBanner banner={footerBanner} onNavigate={onNavigate} />}

      {/* ========================================================
          5. MODAL DE CUSTOMIZAÇÃO DO PRATO (ESTILO IFOOD)
          ======================================================== */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm overflow-y-auto">
          <div className="relative w-full max-w-xl rounded-3xl border border-white/20 bg-zinc-950 text-zinc-100 shadow-2xl overflow-hidden my-6">
            {/* Botão Fechar */}
            <button
              type="button"
              onClick={() => setSelectedProduct(null)}
              className="absolute top-4 right-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80 backdrop-blur transition cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Imagem de Capa */}
            <div className="aspect-16/9 w-full overflow-hidden bg-zinc-900">
              <img
                src={selectedProduct.image_url || 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80'}
                alt={selectedProduct.name}
                className="h-full w-full object-cover"
              />
            </div>

            {/* Detalhes do Prato */}
            <div className="p-6 space-y-5 max-h-[60vh] overflow-y-auto">
              <div>
                <h3 className="font-display text-2xl font-extrabold text-white">
                  {selectedProduct.name}
                </h3>
                <p className="mt-1 text-xs text-zinc-300 leading-relaxed">
                  {selectedProduct.short_description}
                </p>

                <div className="mt-3 flex items-center gap-3 text-xs">
                  <span className="inline-flex items-center gap-1 rounded-full bg-zinc-800 px-3 py-1 font-bold text-amber-300 border border-white/10">
                    <Clock className="h-3.5 w-3.5" />
                    Preparo: {selectedProduct.prep_time_minutes || 20} min
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-zinc-800 px-3 py-1 font-semibold text-zinc-300 border border-white/10">
                    <Users className="h-3.5 w-3.5" />
                    {selectedProduct.portion_size || 'Individual'}
                  </span>
                </div>

                {selectedProduct.ingredients && (
                  <div className="mt-3 rounded-2xl bg-zinc-900 p-3 text-xs text-zinc-400 border border-white/5">
                    <strong className="text-zinc-200">Ingredientes: </strong>
                    {selectedProduct.ingredients}
                  </div>
                )}
              </div>

              {/* Opções de Customização (iFood groups) */}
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
                      <div key={gIdx} className="rounded-2xl border border-white/10 bg-zinc-900/60 p-4 space-y-2">
                        <div className="flex items-center justify-between text-xs font-bold text-white">
                          <span>{grp.title}</span>
                          {grp.required && (
                            <span className="rounded bg-amber-400/20 px-2 py-0.5 text-[9px] font-black uppercase text-amber-300">
                              Obrigatório
                            </span>
                          )}
                        </div>

                        <div className="grid gap-2">
                          {grp.options?.map((op, oIdx) => (
                            <label
                              key={oIdx}
                              className={`flex items-center justify-between rounded-xl border p-2.5 text-xs font-semibold cursor-pointer transition ${
                                modalOptions[grp.title] === op
                                  ? 'border-amber-400 bg-amber-400/15 text-white'
                                  : 'border-white/10 bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <input
                                  type="radio"
                                  name={`modal_opt_${gIdx}`}
                                  checked={modalOptions[grp.title] === op}
                                  onChange={() => setModalOptions((prev) => ({ ...prev, [grp.title]: op }))}
                                  className="text-amber-400 focus:ring-0"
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

              {/* Observação para a Cozinha */}
              <div>
                <label className="text-xs font-bold uppercase text-zinc-400">
                  Alguma observação para o restaurante?
                </label>
                <textarea
                  rows={2}
                  value={modalNotes}
                  onChange={(e) => setModalNotes(e.target.value)}
                  placeholder="Ex: sem cebola, ponto menos, talheres descartáveis..."
                  className="mt-1 w-full rounded-2xl border border-white/15 bg-zinc-900 p-3 text-xs text-white placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>

            {/* Barra Inferior Fixa de Ação (Adicionar • R$) */}
            <div className="border-t border-white/10 bg-zinc-950 p-4 flex items-center gap-4">
              {/* Contador de Quantidade */}
              <div className="flex items-center rounded-full border border-white/20 bg-zinc-900 px-3 py-2">
                <button
                  type="button"
                  onClick={() => setModalQty((q) => Math.max(1, q - 1))}
                  className="p-1 text-zinc-400 hover:text-white"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-8 text-center font-mono font-bold text-white text-sm">
                  {modalQty}
                </span>
                <button
                  type="button"
                  onClick={() => setModalQty((q) => q + 1)}
                  className="p-1 text-zinc-400 hover:text-white"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              {/* Botão Adicionar */}
              <button
                type="button"
                onClick={handleConfirmAddFromModal}
                className="flex-1 inline-flex items-center justify-between rounded-full bg-amber-400 px-6 py-3.5 text-xs sm:text-sm font-black text-zinc-950 hover:bg-amber-300 transition shadow-xl cursor-pointer"
              >
                <span>Adicionar à Sacola</span>
                <span className="font-mono">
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
      <div className="mx-auto max-w-4xl px-4 py-20 text-center text-zinc-300">
        <div className="inline-flex h-8 w-8 animate-spin rounded-full border-2 border-amber-400 border-t-transparent" />
        <p className="mt-3 text-xs font-semibold">Carregando detalhes do prato...</p>
      </div>
    );
  }

  if (!data?.product) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center text-zinc-100">
        <h2 className="text-lg font-bold">Prato não encontrado</h2>
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="mt-4 rounded-full bg-amber-400 px-5 py-2 text-xs font-bold text-zinc-950"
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

  let dietaryTags = [];
  try {
    dietaryTags = typeof product.dietary_tags === 'string'
      ? JSON.parse(product.dietary_tags)
      : (product.dietary_tags || []);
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
    <div className="mx-auto max-w-6xl px-4 py-8 text-zinc-100 space-y-10">
      <button
        type="button"
        onClick={() => onNavigate('/')}
        className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-zinc-900/60 px-4 py-1.5 text-xs font-semibold text-zinc-200 hover:bg-zinc-800 transition backdrop-blur-md cursor-pointer"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Voltar ao Cardápio
      </button>

      <div className="grid gap-10 lg:grid-cols-12">
        {/* Galeria de Fotos */}
        <div className="space-y-4 lg:col-span-6">
          <div className="aspect-4/3 overflow-hidden rounded-3xl border border-white/20 bg-zinc-950 shadow-2xl">
            <img
              src={currentImages[selectedImg]?.url}
              alt={product.name}
              className="h-full w-full object-cover"
            />
          </div>

          {currentImages.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-2">
              {currentImages.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImg(idx)}
                  className={`h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-2 transition ${
                    selectedImg === idx ? 'border-amber-400 scale-105' : 'border-white/10 opacity-70'
                  }`}
                >
                  <img src={img.url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Detalhes e Personalização do Prato */}
        <div className="space-y-6 lg:col-span-6">
          <div>
            {dietaryTags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-2">
                {dietaryTags.map((tag, idx) => (
                  <span
                    key={idx}
                    className="rounded-full bg-amber-400/15 border border-amber-400/30 px-2.5 py-0.5 text-xs font-bold text-amber-300"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white">
              {product.name}
            </h1>

            <div className="flex flex-wrap items-center gap-3 mt-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-800 px-3 py-1 text-xs font-bold text-amber-300 border border-white/10">
                <Clock className="h-3.5 w-3.5 text-amber-400" />
                Preparo: {product.prep_time_minutes || 20} minutos
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-800 px-3 py-1 text-xs font-semibold text-zinc-300 border border-white/10">
                <Users className="h-3.5 w-3.5 text-zinc-400" />
                {product.portion_size || 'Individual'}
              </span>
            </div>

            <div className="mt-4 flex items-baseline gap-3">
              <span className="font-mono text-3xl font-extrabold text-emerald-400">
                {formatCurrency(product.price_cents)}
              </span>
              {product.original_price_cents > product.price_cents && (
                <span className="text-sm text-zinc-500 line-through">
                  {formatCurrency(product.original_price_cents)}
                </span>
              )}
            </div>
          </div>

          <div className="space-y-3 rounded-2xl border border-white/10 bg-zinc-900/60 p-5 backdrop-blur-md">
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400">
              Descrição do Chef
            </h3>
            <p className="text-sm text-zinc-300 leading-relaxed">
              {product.short_description}
            </p>

            {product.ingredients && (
              <div className="pt-2 border-t border-white/10 text-xs text-zinc-300">
                <span className="font-bold text-white">Ingredientes & Composição: </span>
                {product.ingredients}
              </div>
            )}
          </div>

          {parsedOptions.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400">
                Personalize seu Pedido
              </h3>
              {parsedOptions.map((optGroup, idx) => (
                <div key={idx} className="rounded-2xl border border-white/10 bg-zinc-900/40 p-4 space-y-2">
                  <div className="text-xs font-bold text-white flex items-center justify-between">
                    <span>{optGroup.title}</span>
                    {optGroup.required && (
                      <span className="text-[10px] text-amber-400 font-normal">Obrigatório</span>
                    )}
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {optGroup.options?.map((opt, oIdx) => (
                      <label
                        key={oIdx}
                        className={`flex items-center gap-2 rounded-xl border p-2.5 text-xs font-semibold cursor-pointer transition ${
                          selectedOptions[optGroup.title] === opt
                            ? 'border-amber-400 bg-amber-400/15 text-white'
                            : 'border-white/10 bg-zinc-800/40 text-zinc-300 hover:bg-zinc-800'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`opt_${idx}`}
                          checked={selectedOptions[optGroup.title] === opt}
                          onChange={() => setSelectedOptions((prev) => ({ ...prev, [optGroup.title]: opt }))}
                          className="text-amber-400 focus:ring-0"
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              Alguma observação para a cozinha?
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex: Ponto menos, sem cebola, talheres descartáveis, etc."
              className="mt-1 w-full rounded-2xl border border-white/15 bg-zinc-900/80 p-3 text-xs text-white placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-4 pt-2">
            <div className="flex items-center rounded-full border border-white/20 bg-zinc-900 px-3 py-2">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="px-2 text-sm font-bold text-zinc-300 hover:text-white cursor-pointer"
              >
                -
              </button>
              <span className="w-8 text-center font-mono font-bold text-white">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                className="px-2 text-sm font-bold text-zinc-300 hover:text-white cursor-pointer"
              >
                +
              </button>
            </div>

            <button
              type="button"
              onClick={handleAdd}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-amber-400 py-3.5 text-sm font-black text-zinc-950 shadow-xl hover:bg-amber-300 transition cursor-pointer"
            >
              <ShoppingBag className="h-4 w-4" />
              Adicionar à Sacola • {formatCurrency(product.price_cents * quantity)}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function DemoPaymentNoticePage({ orderCode, onNavigate }) {
  return (
    <div className="mx-auto max-w-lg px-4 py-16 text-center text-zinc-100">
      <div className="rounded-3xl border border-amber-500/30 bg-zinc-900/90 p-8 shadow-2xl backdrop-blur-xl space-y-5">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-400/20 text-amber-400">
          <Utensils className="h-7 w-7" />
        </div>
        <h2 className="font-display text-2xl font-extrabold text-white">
          Aviso de Loja Modelo
        </h2>
        <p className="text-xs text-zinc-300 leading-relaxed">
          Este é um ambiente demonstrativo da <strong>La Bella Tavola</strong>, desenvolvido por <strong>O Quarto das Ideias</strong>. Nenhuma transação financeira real foi efetuada e nenhum valor será cobrado.
        </p>

        {orderCode && (
          <div className="rounded-2xl border border-white/10 bg-zinc-800/50 p-4">
            <div className="text-[11px] font-bold text-zinc-400">Código do Pedido</div>
            <div className="font-mono text-lg font-extrabold text-amber-400">{orderCode}</div>
          </div>
        )}

        <div className="pt-2 flex flex-col gap-2">
          {orderCode && (
            <button
              type="button"
              onClick={() => onNavigate(`/rastreio/${orderCode}`)}
              className="w-full rounded-full bg-amber-400 py-3 text-xs font-black text-zinc-950 hover:bg-amber-300 transition shadow cursor-pointer"
            >
              Acompanhar Preparo ao Vivo
            </button>
          )}

          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="w-full rounded-full border border-white/20 bg-zinc-800 py-3 text-xs font-bold text-zinc-200 hover:bg-zinc-700 transition cursor-pointer"
          >
            Voltar ao Cardápio
          </button>
        </div>
      </div>
    </div>
  );
}
