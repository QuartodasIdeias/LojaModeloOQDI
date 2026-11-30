import React from 'react';
import { ArrowRight, Flame, Play, Sparkles, UtensilsCrossed } from 'lucide-react';

export function HeroTopBanner({ banner, onNavigate }) {
  if (!banner) return null;
  const isVideo = banner.media_type === 'video';

  return (
    <section className="relative overflow-hidden rounded-3xl border border-white/20 bg-zinc-900/80 backdrop-blur-md text-zinc-100 shadow-2xl">
      <div className="absolute inset-0 z-0 opacity-40">
        {!isVideo ? (
          <img
            src={banner.media_url}
            alt={banner.title}
            className="h-full w-full object-cover object-center filter brightness-90"
          />
        ) : (
          <div className="h-full w-full bg-zinc-950" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-zinc-950 via-zinc-950/80 to-transparent" />
      </div>

      <div className="relative z-10 grid items-center gap-8 p-6 sm:p-10 lg:grid-cols-12 lg:p-14">
        <div className="space-y-5 lg:col-span-7">
          {banner.badge_text && (
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-500/15 px-3.5 py-1 text-xs font-bold text-amber-300">
              <Flame className="h-3.5 w-3.5 text-amber-400" />
              <span>{banner.badge_text}</span>
            </div>
          )}

          <h1 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-[3.2rem] lg:leading-[1.1]">
            {banner.title}
          </h1>

          {banner.subtitle && (
            <p className="max-w-xl text-sm leading-relaxed text-zinc-300 sm:text-base">
              {banner.subtitle}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-3">
            {banner.button_text && (
              <button
                type="button"
                onClick={() => {
                  if (banner.link_url?.startsWith('#')) {
                    const el = document.querySelector(banner.link_url);
                    el?.scrollIntoView({ behavior: 'smooth' });
                  } else if (banner.link_url) {
                    onNavigate(banner.link_url);
                  }
                }}
                className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-6 py-3.5 text-sm font-extrabold text-zinc-950 shadow-lg hover:bg-amber-300 hover:scale-[1.03] active:scale-[0.98] transition cursor-pointer"
              >
                <UtensilsCrossed className="h-4 w-4" />
                {banner.button_text}
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                const el = document.getElementById('cardapio-itens');
                el?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-zinc-900/60 px-6 py-3.5 text-sm font-bold text-zinc-100 hover:bg-zinc-900/90 transition cursor-pointer"
            >
              Ver Todos os Pratos
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="hidden lg:col-span-5 lg:flex lg:justify-end">
          <div className="relative w-full max-w-sm overflow-hidden rounded-2xl border border-white/20 shadow-2xl">
            <img
              src={banner.media_url}
              alt={banner.title}
              className="aspect-4/3 w-full object-cover shadow-2xl transition duration-500 hover:scale-105"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

export function PromoStripBanner({ banner }) {
  if (!banner) return null;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-950/60 via-zinc-900/90 to-amber-950/40 p-4 sm:p-5 backdrop-blur-md shadow-xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-400 text-zinc-950 shadow-md">
            <Flame className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm sm:text-base text-white">{banner.title}</span>
              {banner.badge_text && (
                <span className="rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                  {banner.badge_text}
                </span>
              )}
            </div>
            {banner.subtitle && (
              <p className="text-xs text-zinc-300 mt-0.5">{banner.subtitle}</p>
            )}
          </div>
        </div>

        {banner.button_text && (
          <button
            type="button"
            onClick={() => {
              if (banner.link_url?.startsWith('#')) {
                const el = document.querySelector(banner.link_url);
                el?.scrollIntoView({ behavior: 'smooth' });
              }
            }}
            className="shrink-0 rounded-full bg-amber-400 px-5 py-2 text-xs font-black text-zinc-950 hover:bg-amber-300 transition shadow cursor-pointer"
          >
            {banner.button_text}
          </button>
        )}
      </div>
    </div>
  );
}

export function VideoShowcaseBanner({ banner }) {
  if (!banner) return null;
  const isEmbed = banner.media_url.includes('youtube.com') || banner.media_url.includes('youtu.be') || banner.media_url.includes('vimeo.com');

  return (
    <section className="relative overflow-hidden rounded-3xl border border-white/15 bg-zinc-900/70 p-6 sm:p-8 lg:p-10 backdrop-blur-md shadow-2xl">
      <div className="mx-auto max-w-4xl text-center space-y-3 mb-6">
        {banner.badge_text && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-300">
            <Play className="h-3 w-3" />
            {banner.badge_text}
          </span>
        )}
        <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
          {banner.title}
        </h2>
        {banner.subtitle && (
          <p className="text-sm text-zinc-300 max-w-2xl mx-auto leading-relaxed">
            {banner.subtitle}
          </p>
        )}
      </div>

      <div className="relative mx-auto aspect-16/9 w-full max-w-4xl overflow-hidden rounded-2xl border border-white/20 bg-zinc-950 shadow-2xl">
        {isEmbed ? (
          <iframe
            src={banner.media_url}
            title={banner.title}
            className="h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <video
            src={banner.media_url}
            controls
            poster="https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1200&q=80"
            className="h-full w-full object-cover"
          >
            Seu navegador não suporta a tag de vídeo.
          </video>
        )}
      </div>
    </section>
  );
}

export function FooterCalloutBanner({ banner, onNavigate }) {
  if (!banner) return null;

  return (
    <section className="relative overflow-hidden rounded-3xl border border-amber-500/30 bg-gradient-to-r from-zinc-900 via-zinc-900/95 to-amber-950/40 p-6 sm:p-10 backdrop-blur-md shadow-2xl text-zinc-100">
      <div className="grid items-center gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-8">
          {banner.badge_text && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-3 py-0.5 text-xs font-bold text-amber-300">
              <Sparkles className="h-3 w-3" />
              {banner.badge_text}
            </span>
          )}
          <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
            {banner.title}
          </h3>
          {banner.subtitle && (
            <p className="text-sm text-zinc-300 leading-relaxed max-w-2xl">
              {banner.subtitle}
            </p>
          )}
        </div>
        <div className="flex lg:col-span-4 lg:justify-end">
          {banner.button_text && (
            <a
              href={banner.link_url || '#'}
              target={banner.link_url?.startsWith('http') ? '_blank' : '_self'}
              rel="noreferrer"
              onClick={(e) => {
                if (!banner.link_url?.startsWith('http')) {
                  e.preventDefault();
                  onNavigate?.(banner.link_url || '/');
                }
              }}
              className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-6 py-3.5 text-sm font-extrabold text-zinc-950 shadow-lg hover:bg-amber-300 transition cursor-pointer"
            >
              {banner.button_text}
              <ArrowRight className="h-4 w-4" />
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
