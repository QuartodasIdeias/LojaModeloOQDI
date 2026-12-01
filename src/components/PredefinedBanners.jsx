import React from 'react';
import { ArrowRight, Flame, Play, Sparkles, UtensilsCrossed } from 'lucide-react';

export function HeroTopBanner({ banner, onNavigate }) {
  if (!banner) return null;
  const isVideo = banner.media_type === 'video';

  return (
    <section className="relative overflow-hidden rounded-3xl border border-[#C7C1B6] bg-gradient-to-br from-[#34363B] via-[#3F2E22] to-[#563822] text-[#F7F4EE] shadow-xl">
      <div className="absolute inset-0 z-0 opacity-28">
        {!isVideo ? (
          <img
            src={banner.media_url}
            alt={banner.title}
            className="h-full w-full object-cover object-center"
          />
        ) : (
          <div className="h-full w-full bg-[#34363B]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-[#2D2A27]/95 via-[#3B2A1E]/85 to-[#2D2A27]/40" />
      </div>

      <div className="relative z-10 grid items-center gap-8 p-6 sm:p-10 lg:grid-cols-12 lg:p-12">
        <div className="space-y-4 lg:col-span-7">
          {banner.badge_text && (
            <div className="inline-flex items-center gap-2 rounded-full border border-[#D5AF82]/40 bg-[#D5AF82]/15 px-3.5 py-1 text-xs font-bold text-[#EAD2B2]">
              <Flame className="h-3.5 w-3.5 text-[#DFB98B]" />
              <span>{banner.badge_text}</span>
            </div>
          )}

          <h2 className="font-display text-2xl font-bold tracking-tight text-white sm:text-4xl lg:leading-[1.12]">
            {banner.title}
          </h2>

          {banner.subtitle && (
            <p className="max-w-xl text-sm leading-relaxed text-[#E3DBD0] sm:text-base">
              {banner.subtitle}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            {banner.button_text && (
              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById('cardapio-itens');
                  if (el) {
                    el.scrollIntoView({ behavior: 'smooth' });
                  } else if (banner.link_url && !banner.link_url.startsWith('#')) {
                    onNavigate(banner.link_url);
                  }
                }}
                className="inline-flex items-center gap-2 rounded-full bg-[#DFB98B] px-6 py-3 text-sm font-extrabold text-[#2A1A10] shadow-lg hover:bg-[#E9C9A1] transition cursor-pointer"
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
              className="inline-flex items-center gap-2 rounded-full border border-[#D5AF82]/40 bg-white/10 px-6 py-3 text-sm font-semibold text-[#F7F4EE] hover:bg-white/20 transition cursor-pointer"
            >
              Ver Todos os Pratos
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="hidden lg:col-span-5 lg:flex lg:justify-end">
          <div className="relative w-full max-w-sm overflow-hidden rounded-2xl border-2 border-[#D5AF82]/40 bg-[#FAF8F5] p-1.5 shadow-2xl">
            <img
              src={banner.media_url}
              alt={banner.title}
              className="aspect-4/3 w-full rounded-xl object-cover transition duration-500 hover:scale-105"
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
    <div className="relative overflow-hidden rounded-2xl border border-[#C9B9A6] bg-gradient-to-r from-[#F6F1EA] via-[#EFE9DF] to-[#E6DFD3] p-4 sm:p-5 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#6E4427] to-[#442917] text-[#F5EDE2] shadow-md">
            <Flame className="h-5 w-5 text-[#E5C194]" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-sm sm:text-base text-[#2D221A]">{banner.title}</span>
              {banner.badge_text && (
                <span className="rounded-full border border-[#B5895A]/40 bg-[#7A5130]/10 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#6B4223]">
                  {banner.badge_text}
                </span>
              )}
            </div>
            {banner.subtitle && (
              <p className="text-xs text-[#5A534B] mt-0.5">{banner.subtitle}</p>
            )}
          </div>
        </div>

        {banner.button_text && (
          <button
            type="button"
            onClick={() => {
              const el = document.getElementById('cardapio-itens');
              el?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="shrink-0 rounded-full bg-[#5E3A22] px-5 py-2 text-xs font-bold text-[#FAF6F0] hover:bg-[#70462A] transition shadow-xs cursor-pointer"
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
    <section className="relative overflow-hidden rounded-3xl border border-[#CBC5BA] bg-[#FAF8F5] p-6 sm:p-8 lg:p-10 shadow-lg">
      <div className="mx-auto max-w-4xl text-center space-y-2.5 mb-6">
        {banner.badge_text && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B5895A]/35 bg-[#7A5130]/10 px-3 py-1 text-xs font-bold text-[#6E4427]">
            <Play className="h-3 w-3" />
            {banner.badge_text}
          </span>
        )}
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#2B221B]">
          {banner.title}
        </h2>
        {banner.subtitle && (
          <p className="text-sm text-[#575A61] max-w-2xl mx-auto leading-relaxed">
            {banner.subtitle}
          </p>
        )}
      </div>

      <div className="relative mx-auto aspect-16/9 w-full max-w-4xl overflow-hidden rounded-2xl border-4 border-[#DDD7CC] bg-[#2D2E32] shadow-xl">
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
    <section className="relative overflow-hidden rounded-3xl border border-[#C6BBAE] surface-wood-steel brushed-sheen p-6 sm:p-9 shadow-xl text-[#F7F4EE]">
      <div className="grid items-center gap-6 lg:grid-cols-12">
        <div className="space-y-2.5 lg:col-span-8">
          {banner.badge_text && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DFB98B]/20 border border-[#DFB98B]/35 px-3 py-0.5 text-xs font-bold text-[#EBD2B0]">
              <Sparkles className="h-3 w-3" />
              {banner.badge_text}
            </span>
          )}
          <h3 className="font-display text-2xl sm:text-3xl font-bold text-white">
            {banner.title}
          </h3>
          {banner.subtitle && (
            <p className="text-sm text-[#E0D8CE] leading-relaxed max-w-2xl">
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
              className="inline-flex items-center gap-2 rounded-full bg-[#DFB98B] px-6 py-3.5 text-sm font-extrabold text-[#2A1A10] shadow-lg hover:bg-[#E9C9A1] transition cursor-pointer"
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
