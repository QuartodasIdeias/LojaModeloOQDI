import React, { useEffect, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { InteractiveMotionBackground } from './components/InteractiveMotionBackground.jsx';
import { DemoBannerAndNav } from './components/DemoBannerAndNav.jsx';
import {
  DemoPaymentNoticePage,
  HomeAndCatalogPage,
  ProductDetailPage
} from './components/StorefrontPages.jsx';
import { LiveOrderTrackerPage } from './components/LiveOrderTrackerPage.jsx';
import { CartAndCheckoutDrawer } from './components/CartAndCheckoutDrawer.jsx';
import { UnifiedChatWidget } from './components/UnifiedChatWidget.jsx';
import { AdminDashboard } from './components/AdminDashboard.jsx';
import { apiRequest, formatCurrency, whatsappDemoUrl } from './lib/api.js';

function getLocalHHMM() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

function getInitialMealPeriod() {
  const params = new URLSearchParams(window.location.search);
  const forced = (params.get('turno') || params.get('meal_period') || '').toLowerCase();
  if (forced === 'almoco' || forced === 'jantar') return forced;
  const h = new Date().getHours();
  return h >= 6 && h < 17 ? 'almoco' : 'jantar';
}

export function App() {
  const [route, setRoute] = useState(window.location.pathname || '/');
  const [crossToken] = useState(() => new URLSearchParams(window.location.search).get('c') || '');
  const [forcedTurno] = useState(() => {
    const p = new URLSearchParams(window.location.search);
    const t = (p.get('turno') || p.get('meal_period') || '').toLowerCase();
    return t === 'almoco' || t === 'jantar' ? t : '';
  });

  const [mealPeriod, setMealPeriod] = useState(getInitialMealPeriod);
  const [categories, setCategories] = useState([]);
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [promotions, setPromotions] = useState([]);
  const [banners, setBanners] = useState([]);
  const [settings, setSettings] = useState({});
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [cartOpen, setCartOpen] = useState(false);
  const [authUser, setAuthUser] = useState(null);

  useEffect(() => {
    apiRequest('/api/auth/me')
      .then((res) => setAuthUser(res.user || null))
      .catch(() => {});
  }, []);

  const [cart, setCart] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('lojamodelo_cart') || '[]');
    } catch {
      return [];
    }
  });

  // Aplica a roupagem (cores Almoço vs Jantar) no documento inteiro
  useEffect(() => {
    document.documentElement.setAttribute('data-meal-mode', mealPeriod);
  }, [mealPeriod]);

  useEffect(() => {
    localStorage.setItem('lojamodelo_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    const onPop = () => setRoute(window.location.pathname || '/');
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Bootstrap com horário local do cliente para o servidor devolver exatamente o turno correto (Almoço ou Jantar)
  useEffect(() => {
    const params = new URLSearchParams();
    params.set('local_hour', getLocalHHMM());
    if (forcedTurno) params.set('meal_period', forcedTurno);

    apiRequest(`/api/public/bootstrap?${params.toString()}`)
      .then((res) => {
        if (res.activeMealPeriod) setMealPeriod(res.activeMealPeriod);
        setCategories(res.categories || []);
        setFeaturedProducts(res.featured || []);
        setPromotions(res.promotions || []);
        setBanners(res.banners || []);
        setSettings(res.settings || {});
      })
      .catch(() => {});
  }, [forcedTurno]);

  const activeCategory = route.startsWith('/categoria/')
    ? decodeURIComponent(route.replace('/categoria/', '').split('/')[0])
    : 'todos';

  useEffect(() => {
    if (route === '/' || route.startsWith('/categoria/')) {
      setLoadingProducts(true);
      const params = new URLSearchParams();
      params.set('meal_period', mealPeriod);
      if (activeCategory !== 'todos') params.set('category', activeCategory);
      if (searchQuery.trim()) params.set('q', searchQuery.trim());
      apiRequest(`/api/products?${params.toString()}`)
        .then((res) => setProducts(res.products || []))
        .finally(() => setLoadingProducts(false));
    }
  }, [route, activeCategory, searchQuery, mealPeriod]);

  function navigate(nextPath) {
    if (nextPath !== route) {
      window.history.pushState({}, '', nextPath);
      setRoute(nextPath);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function handleAddToCart(product, quantity = 1, openDrawer = true) {
    setCart((prev) => {
      const existing = prev.find((i) => i.id === product.id && i.selectedOptions === product.selectedOptions);
      if (existing) {
        return prev.map((i) => (i.id === product.id && i.selectedOptions === product.selectedOptions ? { ...i, quantity: i.quantity + quantity } : i));
      }
      return [
        ...prev,
        {
          id: product.id,
          slug: product.slug,
          name: product.name,
          price_cents: product.price_cents,
          image_url: product.image_url,
          selectedOptions: product.selectedOptions || '',
          quantity
        }
      ];
    });
    if (openDrawer) setCartOpen(true);
  }

  function handleUpdateQty(id, qty) {
    if (qty <= 0) {
      setCart((prev) => prev.filter((i) => i.id !== id));
    } else {
      setCart((prev) => prev.map((i) => (i.id === id ? { ...i, quantity: qty } : i)));
    }
  }

  const cartCount = cart.reduce((acc, i) => acc + i.quantity, 0);
  const cartTotalCents = cart.reduce((acc, i) => acc + i.price_cents * i.quantity, 0);
  const isAdminRoute = route === '/admin';

  let content = null;
  if (isAdminRoute) {
    content = <AdminDashboard onNavigate={navigate} authUser={authUser} onAuthChange={setAuthUser} />;
  } else if (route.startsWith('/rastreio/') || route.startsWith('/pedido/')) {
    const code = decodeURIComponent(route.replace(/^\/(rastreio|pedido)\//, '').split('/')[0]);
    content = <LiveOrderTrackerPage orderCode={code} onNavigate={navigate} />;
  } else if (route.startsWith('/produto/')) {
    const slug = decodeURIComponent(route.replace('/produto/', '').split('/')[0]);
    content = <ProductDetailPage slug={slug} onNavigate={navigate} onAddToCart={handleAddToCart} />;
  } else if (route.startsWith('/demo/pagamento/')) {
    const orderCode = decodeURIComponent(route.replace('/demo/pagamento/', '').split('/')[0]);
    content = <DemoPaymentNoticePage orderCode={orderCode} onNavigate={navigate} />;
  } else {
    content = (
      <HomeAndCatalogPage
        categories={categories}
        featuredProducts={featuredProducts}
        promotions={promotions}
        products={products}
        banners={banners}
        loading={loadingProducts}
        activeCategory={activeCategory}
        mealPeriod={mealPeriod}
        onNavigate={navigate}
        onAddToCart={handleAddToCart}
        searchQuery={searchQuery}
      />
    );
  }

  return (
    <div
      data-meal-mode={mealPeriod}
      className="relative min-h-screen flex flex-col overflow-x-hidden"
      style={{ color: 'var(--ink-primary)' }}
    >
      <InteractiveMotionBackground mealPeriod={mealPeriod} />

      <DemoBannerAndNav
        categories={categories}
        cartCount={cartCount}
        cartTotalCents={cartTotalCents}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onNavigate={navigate}
        onOpenCart={() => setCartOpen(true)}
        activeCategory={activeCategory}
        mealPeriod={mealPeriod}
        route={route}
        settings={settings}
        authUser={authUser}
        onAuthChange={setAuthUser}
      />

      {/* Área principal deslocada pela sidebar fixa no PC (exceto em /admin) */}
      <div className={`flex-1 flex flex-col ${isAdminRoute ? '' : 'lg:pl-64'}`}>
        <main className="flex-1">{content}</main>

        {!isAdminRoute && (
          <footer className="mt-8 border-t surface-wood-steel brushed-sheen text-[#D8D1C7] py-8 px-5 pb-24 lg:pb-8" style={{ borderColor: 'var(--border-metal)' }}>
            <div className="mx-auto max-w-6xl space-y-5">
              <div className="rounded-2xl border border-[#DFB98B]/25 bg-white/8 p-4 text-xs text-[#EFE9E1] flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <span className="font-mono font-bold text-[#DFB98B] uppercase tracking-wider">Cardápio Modelo: </span>
                  Ambiente demonstrativo criado por <strong>O Quarto das Ideias</strong>. Nenhuma cobrança real é realizada.
                </div>
                <a
                  href={whatsappDemoUrl()}
                  target="_blank"
                  rel="noreferrer"
                  className="shrink-0 rounded-full bg-[#DFB98B] px-4 py-1.5 text-center font-extrabold text-[#26170D] hover:bg-[#ECCBA2] transition"
                >
                  Quero um site assim
                </a>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between text-xs text-[#CFC7BC]">
                <div>
                  <div className="font-display font-bold text-white text-sm">
                    {settings.store_name || 'La Bella Tavola · Gastronomia & Delivery'}
                  </div>
                  <div className="text-[11px] opacity-80">
                    {settings.opening_hours || 'Aberto todos os dias'} · {settings.store_address || 'Polo Gastronômico'}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <a
                    href={whatsappDemoUrl()}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-full bg-[#FAF8F5] px-4 py-1.5 font-bold text-[#2D221A] hover:bg-white transition"
                  >
                    WhatsApp
                  </a>
                  <a
                    href={`https://instagram.com/${settings.instagram_handle || 'labellatavolamodelo'}`}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-full border border-[#DFB98B]/40 px-4 py-1.5 font-semibold text-[#F5EDE2] hover:bg-white/10 transition"
                  >
                    @{settings.instagram_handle || 'labellatavolamodelo'}
                  </a>
                </div>
              </div>
            </div>
          </footer>
        )}
      </div>

      {/* Barra flutuante de sacola (posicionada sem sobrepor o botão de chat em nenhuma tela) */}
      {cartCount > 0 && !cartOpen && !isAdminRoute && (
        <div className="fixed bottom-[82px] left-3 right-[68px] sm:right-[162px] z-35 lg:bottom-5 lg:left-auto lg:right-48 lg:w-64">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="flex items-center justify-between gap-2 w-full h-12 rounded-2xl surface-wood-steel text-white font-bold px-3.5 shadow-2xl transition hover:scale-[1.02] cursor-pointer ring-2 ring-[#DFB98B]/50"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#DFB98B] text-[#26170D] font-mono text-xs font-black">
                {cartCount}
              </span>
              <span className="text-xs font-extrabold truncate">Ver Sacola</span>
            </div>
            <div className="flex items-center gap-1 shrink-0 text-[#F3DEC2] font-mono text-xs font-extrabold">
              <span>{formatCurrency(cartTotalCents)}</span>
              <ChevronRight className="h-4 w-4" />
            </div>
          </button>
        </div>
      )}

      <CartAndCheckoutDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        authUser={authUser}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={(id) => setCart((prev) => prev.filter((i) => i.id !== id))}
        onClearCart={() => setCart([])}
        onNavigate={navigate}
      />

      {!isAdminRoute && <UnifiedChatWidget crossToken={crossToken} hidden={cartOpen} />}
    </div>
  );
}
export default App;
