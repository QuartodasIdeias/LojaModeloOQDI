import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bike,
  Clock,
  Minus,
  Percent,
  Plus,
  ShoppingBag,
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
  products = [],
  banners = [],
  loading = false,
  activeCategory = 'todos',
  sort = 'featured',
  onSortChange,
  onNavigate,
  onAddToCart
}) {
  // Modal de customização de prato (estilo iFood)
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [modalOptions, setModalOptions] = useState({});
  const [modalNotes, setModalNotes] = useState('');
  const [modalQty, setModalQty] = useState(1);

  // Banners dos 4 slots pré-determinados
  const heroBanner = banners.find((b) => b.slot === 'hero_top') || {
    title: 'Gastronomia Artesanal & Sabor Incomparável',
    subtitle: 'Burgers na brasa, massas frescas e pizzas no forno a lenha feitas na hora com ingredientes selecionados.',
    media_type: 'image',
    media_url: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1600&q=85',
    button_text: 'Voltar ao Cardápio',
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

  // Agrupamento dos pratos por categoria para exibição imediata
  const groupedProducts = categories.map((cat) => {
    const itemsInCat = products.filter((p) => p.category_slug === cat.slug);
    return {
      ...cat,
      items: itemsInCat
    };
  }).filter((cat) => cat.items.length > 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-5 space-y-6">
      {/* ========================================================
          1. CABEÇALHO COMPACTO DO RESTAURANTE (AÇO ESCOVADO & MADEIRA)
          ======================================================== */}
      <section className="relative overflow-hidden rounded-3xl border border-[#CBC5BA] bg-[#FAF8F5] shadow-md">
        <div className="relative h-28 sm:h-36 w-full overflow-hidden">
          <img
            src="https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1600&q=80"
            alt="La Bella Tavola Gastronomia"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#362417]/80 via-[#2D2E32]/25 to-transparent" />
        </div>

        <div className="relative px-5 pb-5 pt-0 -mt-10 sm:-mt-12">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div className="flex items-end gap-4">
              <div className="relative flex h-18 w-18 sm:h-20 sm:w-20 shrink-0 items-center justify-center rounded-2xl border-4 border-[#FAF8F5] bg-gradient-to-br from-[#5E3A22] to-[#3A2416] text-[#F5EDE2] font-black shadow-lg text-2xl">
                🍽️
                <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-white font-black text-[10px] ring-2 ring-[#FAF8F5]" title="Verificado">
                  ✓
                </span>
              </div>

              <div className="pt-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#2A221B]">
                    La Bella Tavola
                  </h1>
                  <span className="rounded-full border border-[#B5895A]/45 bg-[#7A5130]/12 px-2.5 py-0.5 text-[10px] font-extrabold text-[#6E4427] uppercase tracking-wider">
                    Super Restaurante
                  </span>
                </div>
                <p className="text-xs text-[#5B5E65] mt-0.5">
                  Gastronomia Artesanal • Burgers • Pizzas Forno a Lenha • Massas Frescas
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1 rounded-full border border-[#D4CEC3] bg-[#F1EEE8] px-3 py-1 text-xs font-bold text-[#6E4427]">
                <Star className="h-3.5 w-3.5 fill-[#9E6B3B] text-[#9E6B3B]" />
                <span>4.9</span>
                <span className="text-[#6B6E75] font-normal">(500+ avaliações)</span>
              </div>
              <div className="flex items-center gap-1.5 rounded-full border border-emerald-700/25 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
                <span className="h-2 w-2 rounded-full bg-emerald-600 animate-pulse" />
                <span>Aberto agora até 23:30</span>
              </div>
            </div>
          </div>

          {/* Métricas de entrega em estilo metálico sutil */}
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 border-t border-[#E2DDD4] pt-3.5 text-xs">
            <div className="flex items-center gap-2 text-[#4B4E54]">
              <Bike className="h-4 w-4 text-[#7A5130] shrink-0" />
              <div>
                <span className="text-[10px] uppercase text-[#767880] block">Tempo de Entrega</span>
                <strong className="text-[#26272B]">25 - 35 min</strong>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[#4B4E54]">
              <Percent className="h-4 w-4 text-emerald-700 shrink-0" />
              <div>
                <span className="text-[10px] uppercase text-[#767880] block">Taxa de Entrega</span>
                <strong className="text-emerald-800">R$ 7,90 (Grátis &gt; R$ 80)</strong>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[#4B4E54]">
              <Clock className="h-4 w-4 text-[#7A5130] shrink-0" />
              <div>
                <span className="text-[10px] uppercase text-[#767880] block">Preparo Médio</span>
                <strong className="text-[#26272B]">20 - 30 min</strong>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[#4B4E54]">
              <Utensils className="h-4 w-4 text-[#7A5130] shrink-0" />
              <div>
                <span className="text-[10px] uppercase text-[#767880] block">Pedido Mínimo</span>
                <strong className="text-[#26272B]">R$ 20,00</strong>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          2. FAIXA PROMOCIONAL COMPACTA (SLOT 2)
          ======================================================== */}
      <PromoStripBanner banner={promoBanner} />

      {/* ========================================================
          3. BARRA FIXA DE CATEGORIAS ESTILO IFOOD (STICKY NAV)
          ======================================================== */}
      <nav
        id="cardapio-itens"
        className="sticky top-[88px] z-30 -mx-4 px-4 py-3 bg-[#EFECE6]/95 backdrop-blur-xl border-y border-[#CFCAC0] shadow-xs"
      >
        <div className="mx-auto max-w-7xl flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className={`rounded-full px-4 py-2 text-xs font-bold shrink-0 transition cursor-pointer ${
                activeCategory === 'todos'
                  ? 'bg-gradient-to-r from-[#5E3A22] to-[#3F2616] text-[#FAF6F0] shadow-sm'
                  : 'bg-[#FAF8F5] border border-[#CCC6BC] text-[#45484F] hover:border-[#8C6239] hover:text-[#2D2118]'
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
                    ? 'bg-gradient-to-r from-[#5E3A22] to-[#3F2616] text-[#FAF6F0] shadow-sm'
                    : 'bg-[#FAF8F5] border border-[#CCC6BC] text-[#45484F] hover:border-[#8C6239] hover:text-[#2D2118]'
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>

          <select
            value={sort}
            onChange={(e) => onSortChange(e.target.value)}
            className="hidden sm:block rounded-full border border-[#C6C0B5] bg-[#FAF8F5] px-3.5 py-1.5 text-xs font-semibold text-[#3C3E44] focus:border-[#7A5130] focus:outline-none"
          >
            <option value="featured">Destaques</option>
            <option value="price_asc">Menor Preço</option>
            <option value="price_desc">Maior Preço</option>
            <option value="prep_asc">Preparo Mais Rápido</option>
          </select>
        </div>
      </nav>

      {/* ========================================================
          4. CARDÁPIO SEPARADO POR CATEGORIAS LOGO DE FRENTE!
          ======================================================== */}
      {loading ? (
        <div className="py-16 text-center text-[#5A5D64]">
          <div className="inline-flex h-8 w-8 animate-spin rounded-full border-2 border-[#6E4427] border-t-transparent" />
          <p className="mt-3 text-xs font-semibold">Carregando cardápio artesanal...</p>
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-3xl border border-[#CFCAC0] bg-[#FAF8F5] p-12 text-center text-[#5A5D64]">
          <p className="text-sm font-semibold">Nenhum prato encontrado para os filtros aplicados.</p>
        </div>
      ) : (
        <div className="space-y-9">
          {groupedProducts.map((catGroup) => (
            <section key={catGroup.slug} id={`cat-${catGroup.slug}`} className="space-y-4">
              <div className="border-b border-[#CFCAC0] pb-2.5 flex items-baseline justify-between">
                <div>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-[#2C2017]">
                    {catGroup.name}
                  </h2>
                  {catGroup.description && (
                    <p className="text-xs text-[#5E6168] mt-0.5">{catGroup.description}</p>
                  )}
                </div>
                <span className="rounded-full bg-[#E3DFD7] border border-[#CDC7BC] px-2.5 py-0.5 text-[11px] text-[#4E5158] font-mono font-semibold">
                  {catGroup.items.length} {catGroup.items.length === 1 ? 'item' : 'itens'}
                </span>
              </div>

              {/* Cards Horizontais estilo iFood em porcelana quente + aço + madeira */}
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
                      className="group relative flex items-center justify-between gap-4 rounded-2xl sm:rounded-3xl border border-[#D2CCC1] bg-[#FAF8F5] p-4 shadow-[0_6px_20px_-10px_rgba(48,33,21,0.12)] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#8B5A2B] hover:bg-white hover:shadow-[0_14px_30px_-12px_rgba(58,36,22,0.18)] cursor-pointer"
                    >
                      <div className="flex-1 min-w-0 space-y-2">
                        {tags.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {tags.slice(0, 2).map((tag, idx) => (
                              <span
                                key={idx}
                                className="rounded-full bg-[#EFE7DC] border border-[#D7C3AA] px-2 py-0.5 text-[9px] font-extrabold text-[#6E4427] uppercase tracking-wide"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}

                        <h3 className="font-display text-base sm:text-[17px] font-bold text-[#251E19] group-hover:text-[#6E4427] transition truncate">
                          {p.name}
                        </h3>

                        {p.short_description && (
                          <p className="text-xs text-[#595C63] line-clamp-2 leading-relaxed">
                            {p.short_description}
                          </p>
                        )}

                        <div className="flex items-center gap-2 text-[11px] text-[#666970] font-medium">
                          <span className="inline-flex items-center gap-1 text-[#7A5130] font-semibold">
                            <Clock className="h-3 w-3" />
                            {p.prep_time_minutes || 20} min
                          </span>
                          <span>•</span>
                          <span>{p.portion_size || 'Individual'}</span>
                        </div>

                        <div className="flex items-baseline gap-2 pt-1">
                          <span className="font-mono text-base font-extrabold text-[#2B593F]">
                            {formatCurrency(p.price_cents)}
                          </span>
                          {hasDiscount && (
                            <>
                              <span className="text-xs text-[#8D9096] line-through">
                                {formatCurrency(p.original_price_cents)}
                              </span>
                              <span className="rounded bg-emerald-100 border border-emerald-700/20 px-1.5 py-0.2 text-[10px] font-bold text-emerald-800">
                                -{discountPct}%
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Foto com alto destaque em moldura clara */}
                      <div className="relative h-28 w-28 sm:h-32 sm:w-32 shrink-0 overflow-hidden rounded-2xl border border-[#DFD9CE] bg-[#EFECE6] shadow-sm">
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
                          className="absolute bottom-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#6E4427] to-[#442917] text-[#FAF6F0] font-black shadow-lg hover:scale-110 transition ring-2 ring-white/80"
                          title="Adicionar à Sacola"
                        >
                          <Plus className="h-4 w-4" />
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

      {/* ========================================================
          5. BLOCO INSTITUCIONAL / VER CARDÁPIO, VÍDEO & CHAMADA NO FINAL DA PÁGINA
          ======================================================== */}
      <div className="space-y-8 pt-6 border-t border-[#CFCAC0]">
        <HeroTopBanner banner={heroBanner} onNavigate={onNavigate} />
        {videoBanner && <VideoShowcaseBanner banner={videoBanner} />}
        {footerBanner && <FooterCalloutBanner banner={footerBanner} onNavigate={onNavigate} />}
      </div>

      {/* ========================================================
          6. MODAL DE CUSTOMIZAÇÃO DO PRATO (ESTILO IFOOD)
          ======================================================== */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1B18]/70 p-4 backdrop-blur-sm overflow-y-auto">
          <div className="relative w-full max-w-xl rounded-3xl border border-[#CFCAC0] bg-[#FAF8F5] text-[#26272B] shadow-2xl overflow-hidden my-6">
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
                <h3 className="font-display text-2xl font-bold text-[#2A2018]">
                  {selectedProduct.name}
                </h3>
                <p className="mt-1 text-xs text-[#555860] leading-relaxed">
                  {selectedProduct.short_description}
                </p>

                <div className="mt-3 flex items-center gap-2.5 text-xs">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#EFE7DC] border border-[#D7C3AA] px-3 py-1 font-bold text-[#6E4427]">
                    <Clock className="h-3.5 w-3.5" />
                    Preparo: {selectedProduct.prep_time_minutes || 20} min
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#EAE7E0] border border-[#CFCAC0] px-3 py-1 font-semibold text-[#474A51]">
                    <Users className="h-3.5 w-3.5" />
                    {selectedProduct.portion_size || 'Individual'}
                  </span>
                </div>

                {selectedProduct.ingredients && (
                  <div className="mt-3 rounded-2xl bg-[#F2EFE9] p-3 text-xs text-[#4D5057] border border-[#DCD7CD]">
                    <strong className="text-[#2D221A]">Ingredientes: </strong>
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
                      <div key={gIdx} className="rounded-2xl border border-[#D5CFC4] bg-[#F3F0EA] p-4 space-y-2">
                        <div className="flex items-center justify-between text-xs font-bold text-[#2D221A]">
                          <span>{grp.title}</span>
                          {grp.required && (
                            <span className="rounded bg-[#6E4427]/15 px-2 py-0.5 text-[9px] font-black uppercase text-[#6E4427]">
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
                                  ? 'border-[#6E4427] bg-white text-[#2A2018] shadow-xs'
                                  : 'border-[#D8D3C9] bg-[#FAF8F5] text-[#52555C] hover:bg-white'
                              }`}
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
                <label className="text-xs font-bold uppercase text-[#5E6168]">
                  Alguma observação para a cozinha?
                </label>
                <textarea
                  rows={2}
                  value={modalNotes}
                  onChange={(e) => setModalNotes(e.target.value)}
                  placeholder="Ex: sem cebola, ponto menos, talheres descartáveis..."
                  className="mt-1 w-full rounded-2xl border border-[#CBC5BA] bg-white p-3 text-xs text-[#26272B] placeholder:text-[#8E9096] focus:border-[#7A5130] focus:outline-none"
                />
              </div>
            </div>

            <div className="border-t border-[#DCD7CD] bg-[#F3F0EA] p-4 flex items-center gap-4">
              <div className="flex items-center rounded-full border border-[#C6C0B5] bg-white px-3 py-2">
                <button
                  type="button"
                  onClick={() => setModalQty((q) => Math.max(1, q - 1))}
                  className="p-1 text-[#5A5D64] hover:text-[#2A2018]"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-8 text-center font-mono font-bold text-[#26272B] text-sm">
                  {modalQty}
                </span>
                <button
                  type="button"
                  onClick={() => setModalQty((q) => q + 1)}
                  className="p-1 text-[#5A5D64] hover:text-[#2A2018]"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleConfirmAddFromModal}
                className="flex-1 inline-flex items-center justify-between rounded-full bg-gradient-to-r from-[#5E3A22] to-[#3F2616] px-6 py-3.5 text-xs sm:text-sm font-extrabold text-[#FAF6F0] hover:from-[#6F4529] hover:to-[#4B2E1B] transition shadow-lg cursor-pointer"
              >
                <span>Adicionar à Sacola</span>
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
      <div className="mx-auto max-w-4xl px-4 py-20 text-center text-[#5A5D64]">
        <div className="inline-flex h-8 w-8 animate-spin rounded-full border-2 border-[#6E4427] border-t-transparent" />
        <p className="mt-3 text-xs font-semibold">Carregando detalhes do prato...</p>
      </div>
    );
  }

  if (!data?.product) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center text-[#26272B]">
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
    <div className="mx-auto max-w-6xl px-4 py-8 text-[#26272B] space-y-8">
      <button
        type="button"
        onClick={() => onNavigate('/')}
        className="inline-flex items-center gap-2 rounded-full border border-[#C6C0B5] bg-[#FAF8F5] px-4 py-1.5 text-xs font-semibold text-[#3C3E44] hover:border-[#7A5130] transition cursor-pointer"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Voltar ao Cardápio
      </button>

      <div className="grid gap-10 lg:grid-cols-12 rounded-3xl border border-[#CFCAC0] bg-[#FAF8F5] p-6 sm:p-8 shadow-lg">
        <div className="space-y-4 lg:col-span-6">
          <div className="aspect-4/3 overflow-hidden rounded-3xl border border-[#DDD7CC] bg-[#EFECE6] shadow-md">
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
                    selectedImg === idx ? 'border-[#6E4427] scale-105' : 'border-[#D5CFC4] opacity-75'
                  }`}
                >
                  <img src={img.url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-6 lg:col-span-6">
          <div>
            {dietaryTags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-2">
                {dietaryTags.map((tag, idx) => (
                  <span
                    key={idx}
                    className="rounded-full bg-[#EFE7DC] border border-[#D7C3AA] px-2.5 py-0.5 text-xs font-bold text-[#6E4427]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#2A2018]">
              {product.name}
            </h1>

            <div className="flex flex-wrap items-center gap-3 mt-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFE7DC] px-3 py-1 text-xs font-bold text-[#6E4427] border border-[#D7C3AA]">
                <Clock className="h-3.5 w-3.5" />
                Preparo: {product.prep_time_minutes || 20} minutos
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAE7E0] px-3 py-1 text-xs font-semibold text-[#474A51] border border-[#CFCAC0]">
                <Users className="h-3.5 w-3.5" />
                {product.portion_size || 'Individual'}
              </span>
            </div>

            <div className="mt-4 flex items-baseline gap-3">
              <span className="font-mono text-3xl font-extrabold text-[#2B593F]">
                {formatCurrency(product.price_cents)}
              </span>
              {product.original_price_cents > product.price_cents && (
                <span className="text-sm text-[#8B8E95] line-through">
                  {formatCurrency(product.original_price_cents)}
                </span>
              )}
            </div>
          </div>

          <div className="space-y-3 rounded-2xl border border-[#DDD7CC] bg-[#F3F0EA] p-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#6E4427]">
              Descrição do Chef
            </h3>
            <p className="text-sm text-[#43464D] leading-relaxed">
              {product.short_description}
            </p>

            {product.ingredients && (
              <div className="pt-2 border-t border-[#DCD6CB] text-xs text-[#4D5057]">
                <span className="font-bold text-[#2A2018]">Ingredientes & Composição: </span>
                {product.ingredients}
              </div>
            )}
          </div>

          {parsedOptions.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#6E4427]">
                Personalize seu Pedido
              </h3>
              {parsedOptions.map((optGroup, idx) => (
                <div key={idx} className="rounded-2xl border border-[#DDD7CC] bg-[#F3F0EA] p-4 space-y-2">
                  <div className="text-xs font-bold text-[#2A2018] flex items-center justify-between">
                    <span>{optGroup.title}</span>
                    {optGroup.required && (
                      <span className="text-[10px] text-[#7A5130] font-semibold">Obrigatório</span>
                    )}
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {optGroup.options?.map((opt, oIdx) => (
                      <label
                        key={oIdx}
                        className={`flex items-center gap-2 rounded-xl border p-2.5 text-xs font-semibold cursor-pointer transition ${
                          selectedOptions[optGroup.title] === opt
                            ? 'border-[#6E4427] bg-white text-[#2A2018]'
                            : 'border-[#D8D3C9] bg-[#FAF8F5] text-[#52555C] hover:bg-white'
                        }`}
                      >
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

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-[#5A5D64]">
              Alguma observação para a cozinha?
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex: Ponto menos, sem cebola, talheres descartáveis, etc."
              className="mt-1 w-full rounded-2xl border border-[#CBC5BA] bg-white p-3 text-xs text-[#26272B] placeholder:text-[#8E9096] focus:border-[#7A5130] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-4 pt-2">
            <div className="flex items-center rounded-full border border-[#C6C0B5] bg-white px-3 py-2">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="px-2 text-sm font-bold text-[#4D5057] hover:text-[#2A2018] cursor-pointer"
              >
                -
              </button>
              <span className="w-8 text-center font-mono font-bold text-[#26272B]">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                className="px-2 text-sm font-bold text-[#4D5057] hover:text-[#2A2018] cursor-pointer"
              >
                +
              </button>
            </div>

            <button
              type="button"
              onClick={handleAdd}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#5E3A22] to-[#3F2616] py-3.5 text-sm font-extrabold text-[#FAF6F0] shadow-xl hover:from-[#6F4529] hover:to-[#4B2E1B] transition cursor-pointer"
            >
              <ShoppingBag className="h-4 w-4 text-[#DFB98B]" />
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
    <div className="mx-auto max-w-lg px-4 py-16 text-center text-[#26272B]">
      <div className="rounded-3xl border border-[#CFCAC0] bg-[#FAF8F5] p-8 shadow-xl space-y-5">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#EFE7DC] text-[#6E4427]">
          <Utensils className="h-7 w-7" />
        </div>
        <h2 className="font-display text-2xl font-bold text-[#2A2018]">
          Aviso de Loja Modelo
        </h2>
        <p className="text-xs text-[#555860] leading-relaxed">
          Este é um ambiente demonstrativo da <strong>La Bella Tavola</strong>, desenvolvido por <strong>O Quarto das Ideias</strong>. Nenhuma transação financeira real foi efetuada e nenhum valor será cobrado.
        </p>

        {orderCode && (
          <div className="rounded-2xl border border-[#D8D2C7] bg-[#F2EFE9] p-4">
            <div className="text-[11px] font-bold text-[#6B6E75]">Código do Pedido</div>
            <div className="font-mono text-lg font-extrabold text-[#6E4427]">{orderCode}</div>
          </div>
        )}

        <div className="pt-2 flex flex-col gap-2">
          {orderCode && (
            <button
              type="button"
              onClick={() => onNavigate(`/rastreio/${orderCode}`)}
              className="w-full rounded-full bg-[#5E3A22] py-3 text-xs font-extrabold text-white hover:bg-[#6F4529] transition shadow cursor-pointer"
            >
              Acompanhar Preparo ao Vivo
            </button>
          )}

          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="w-full rounded-full border border-[#C6C0B5] bg-white py-3 text-xs font-bold text-[#3C3E44] hover:bg-[#EFECE6] transition cursor-pointer"
          >
            Voltar ao Cardápio
          </button>
        </div>
      </div>
    </div>
  );
}
