import React, { useEffect, useState } from 'react';
import { ChevronRight, ShoppingBag } from 'lucide-react';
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

export function App() {
  const [route, setRoute] = useState(window.location.pathname || '/');
  const [crossToken] = useState(() => new URLSearchParams(window.location.search).get('c') || '');
  const [categories, setCategories] = useState([]);
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [banners, setBanners] = useState([]);
  const [settings, setSettings] = useState({});
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sort, setSort] = useState('featured');
  const [cartOpen, setCartOpen] = useState(false);

  const [cart, setCart] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('lojamodelo_cart') || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem('lojamodelo_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    const onPop = () => setRoute(window.location.pathname || '/');
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    apiRequest('/api/public/bootstrap')
      .then((res) => {
        setCategories(res.categories || []);
        setFeaturedProducts(res.featured || []);
        setBanners(res.banners || []);
        setSettings(res.settings || {});
      })
      .catch(() => {});
  }, []);

  const activeCategory = route.startsWith('/categoria/')
    ? decodeURIComponent(route.replace('/categoria/', '').split('/')[0])
    : 'todos';

  useEffect(() => {
    if (route === '/' || route.startsWith('/categoria/')) {
      setLoadingProducts(true);
      const params = new URLSearchParams();
      if (activeCategory !== 'todos') params.set('category', activeCategory);
      if (searchQuery.trim()) params.set('q', searchQuery.trim());
      params.set('sort', sort);
      apiRequest(`/api/products?${params.toString()}`)
        .then((res) => setProducts(res.products || []))
        .finally(() => setLoadingProducts(false));
    }
  }, [route, activeCategory, searchQuery, sort]);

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

  let content = null;
  if (route === '/admin') {
    content = <AdminDashboard onNavigate={navigate} />;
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
        products={products}
        banners={banners}
        loading={loadingProducts}
        activeCategory={activeCategory}
        sort={sort}
        onSortChange={setSort}
        onNavigate={navigate}
        onAddToCart={handleAddToCart}
        searchQuery={searchQuery}
        cartCount={cartCount}
        cartTotalCents={cartTotalCents}
        onOpenCart={() => setCartOpen(true)}
      />
    );
  }

  return (
    <div className="relative min-h-screen flex flex-col bg-zinc-950 text-zinc-100 selection:bg-amber-400 selection:text-zinc-950">
      <InteractiveMotionBackground />

      <DemoBannerAndNav
        categories={categories}
        cartCount={cartCount}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onNavigate={navigate}
        onOpenCart={() => setCartOpen(true)}
        activeCategory={activeCategory}
      />

      <main className="flex-1">{content}</main>

      {/* ========================================================
          BARRA FLUTUANTE DE SACOLA ESTILO IFOOD (MOBILE & DESKTOP)
          ======================================================== */}
      {cartCount > 0 && !cartOpen && route !== '/admin' && (
        <div className="fixed bottom-4 left-4 right-4 z-40 sm:left-auto sm:right-6 sm:bottom-6 max-w-md ml-auto">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="flex items-center justify-between gap-4 w-full rounded-2xl bg-gradient-to-r from-red-600 to-amber-500 hover:from-red-500 hover:to-amber-400 text-zinc-950 font-black px-5 py-3.5 shadow-2xl transition hover:scale-105 active:scale-95 cursor-pointer ring-4 ring-amber-400/30"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-zinc-950 text-white font-mono text-xs">
                {cartCount}
              </div>
              <span className="text-sm font-extrabold text-white">Ver Sacola</span>
            </div>

            <div className="flex items-center gap-2 text-white font-mono text-sm font-extrabold">
              <span>{formatCurrency(cartTotalCents)}</span>
              <ChevronRight className="h-4 w-4" />
            </div>
          </button>
        </div>
      )}

      <footer className="mt-16 border-t border-white/10 bg-zinc-950/95 backdrop-blur-md text-zinc-400 py-10 px-4">
        <div className="mx-auto max-w-7xl space-y-6">
          <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-4 text-xs text-zinc-200 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <span className="font-mono font-bold text-amber-400 uppercase tracking-wider">Aviso de Cardápio Modelo: </span>
              Este ambiente é um modelo gastronômico inspirado na usabilidade do iFood, desenvolvido por <strong>O Quarto das Ideias</strong>. Nenhuma cobrança real é realizada.
            </div>
            <a
              href={whatsappDemoUrl()}
              target="_blank"
              rel="noreferrer"
              className="shrink-0 rounded-full bg-amber-400 px-4 py-1.5 text-center font-bold text-zinc-950 hover:bg-amber-300 transition"
            >
              Quero um site gastronômico assim
            </a>
          </div>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between text-xs text-zinc-400">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400 text-zinc-950 font-black">
                🍽️
              </div>
              <div>
                <div className="font-display font-extrabold text-zinc-100 text-sm">
                  {settings.store_name || 'LA BELLA TAVOLA · Gastronomia & Delivery'}
                </div>
                <div>{settings.store_tagline || 'Cardápio digital integrado ao Instagram, Facebook e Chatbot Maria'}</div>
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <a
                href={whatsappDemoUrl()}
                target="_blank"
                rel="noreferrer"
                className="rounded-full bg-zinc-100 px-4 py-2 font-bold text-zinc-950 hover:bg-white transition"
              >
                WhatsApp Oficial
              </a>
              <a
                href={`https://instagram.com/${settings.instagram_handle || 'labellatavolamodelo'}`}
                target="_blank"
                rel="noreferrer"
                className="rounded-full border border-white/20 px-4 py-2 font-semibold text-zinc-100 hover:bg-white/10 transition"
              >
                @{settings.instagram_handle || 'labellatavolamodelo'}
              </a>
            </div>
          </div>
        </div>
      </footer>

      <CartAndCheckoutDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={(id) => setCart((prev) => prev.filter((i) => i.id !== id))}
        onClearCart={() => setCart([])}
        onNavigate={navigate}
      />

      <UnifiedChatWidget crossToken={crossToken} />
    </div>
  );
}
export default App;
