import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bike,
  CheckCircle2,
  Clock,
  Flame,
  Package,
  PartyPopper,
  Receipt,
  RefreshCw,
  Utensils
} from 'lucide-react';
import { apiRequest, formatCurrency } from '../lib/api.js';

const STAGE_ICONS = {
  recebido: Receipt,
  confirmado: CheckCircle2,
  em_preparo: Flame,
  pronto: Package,
  saiu_entrega: Bike,
  entregue: PartyPopper
};

export function LiveOrderTrackerPage({ orderCode, onNavigate }) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  async function fetchTracking(silent = false) {
    if (!silent) setIsRefreshing(true);
    try {
      const res = await apiRequest(`/api/orders/track/${encodeURIComponent(orderCode)}`);
      setData(res);
      setError('');
    } catch (err) {
      setError(err.message || 'Pedido não encontrado.');
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }

  useEffect(() => {
    fetchTracking();
    const interval = setInterval(() => {
      fetchTracking(true);
    }, 6000);
    return () => clearInterval(interval);
  }, [orderCode]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center text-[#5A5D64]">
        <div className="inline-flex h-12 w-12 animate-spin items-center justify-center rounded-full border-4 border-[#6E4427] border-t-transparent" />
        <p className="mt-4 text-sm font-semibold">Carregando status do seu pedido na cozinha...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center text-[#26272B]">
        <div className="rounded-3xl border border-[#CFCAC0] bg-[#FAF8F5] p-8 shadow-xl">
          <Receipt className="mx-auto h-12 w-12 text-[#8B5A2B]" />
          <h2 className="mt-4 text-xl font-bold text-[#2A2018]">Pedido não encontrado</h2>
          <p className="mt-2 text-xs text-[#555860]">{error || 'Verifique o código e tente novamente.'}</p>
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#5E3A22] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#6F4529] transition"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar ao Cardápio
          </button>
        </div>
      </div>
    );
  }

  const { order, items, history, stages, currentStageIndex, remainingMinutes } = data;
  const currentStage = stages[currentStageIndex] || stages[0];
  const progressPct = Math.round((currentStageIndex / (stages.length - 1)) * 100);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 text-[#26272B] space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="inline-flex items-center gap-2 rounded-full border border-[#C6C0B5] bg-[#FAF8F5] px-4 py-1.5 text-xs font-semibold text-[#3C3E44] hover:border-[#7A5130] transition cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar ao Cardápio
        </button>

        <div className="flex items-center gap-2 text-xs text-[#5A5D64]">
          <span className="flex h-2 w-2 rounded-full bg-emerald-600 animate-pulse" />
          <span>Atualização em tempo real</span>
          <button
            type="button"
            onClick={() => fetchTracking(false)}
            className="rounded-full p-1 hover:bg-[#E2DDD4] transition"
            title="Atualizar agora"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin text-[#6E4427]' : ''}`} />
          </button>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-3xl border border-[#CFCAC0] bg-[#FAF8F5] p-6 sm:p-8 shadow-xl space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#E0DBD1] pb-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm sm:text-base font-extrabold text-[#6E4427]">
                PEDIDO #{order.order_code}
              </span>
              <span className="rounded-full bg-[#EFE7DC] border border-[#D7C3AA] px-2.5 py-0.5 text-[10px] font-black uppercase text-[#6E4427]">
                {order.delivery_type === 'retirada' ? 'Retirada no Balcão' : 'Delivery'}
              </span>
            </div>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#2A2018]">
              {currentStage.label}
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-[#555860]">
              {currentStage.description}
            </p>
          </div>

          {order.order_status !== 'entregue' ? (
            <div className="flex items-center gap-3 rounded-2xl border border-[#D7C3AA] bg-[#EFE7DC] px-4 py-3 sm:px-5">
              <Clock className="h-6 w-6 text-[#6E4427] animate-pulse" />
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#7A5130]">
                  Tempo Estimado
                </div>
                <div className="font-mono text-lg sm:text-xl font-extrabold text-[#2A2018]">
                  ~{remainingMinutes} min
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3 rounded-2xl border border-emerald-700/25 bg-emerald-50 px-4 py-3 sm:px-5">
              <PartyPopper className="h-6 w-6 text-emerald-700" />
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                  Status Final
                </div>
                <div className="text-base font-extrabold text-emerald-950">
                  Entregue com Sucesso!
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs font-semibold text-[#555860]">
            <span>Progresso do Pedido</span>
            <span className="font-mono text-[#6E4427] font-bold">{progressPct}%</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E3DFD7]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#5E3A22] via-[#8B5A2B] to-emerald-600 transition-all duration-700"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {stages.map((stage, idx) => {
            const IconComponent = STAGE_ICONS[stage.key] || Utensils;
            const isCompleted = idx < currentStageIndex;
            const isCurrent = idx === currentStageIndex;

            return (
              <div
                key={stage.key}
                className={`relative flex flex-col items-center rounded-2xl border p-3.5 text-center transition-all ${
                  isCurrent
                    ? 'border-[#6E4427] bg-[#EFE7DC] shadow-md scale-[1.03]'
                    : isCompleted
                    ? 'border-emerald-700/25 bg-emerald-50/70 text-[#2A2018]'
                    : 'border-[#DDD7CC] bg-[#F3F0EA] text-[#8D9096] opacity-75'
                }`}
              >
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-full mb-2 ${
                    isCurrent
                      ? 'bg-[#5E3A22] text-[#FAF6F0] ring-4 ring-[#8B5A2B]/25'
                      : isCompleted
                      ? 'bg-emerald-600 text-white'
                      : 'bg-[#E3DFD7] text-[#7D8087]'
                  }`}
                >
                  <IconComponent className="h-5 w-5" />
                </div>
                <div className={`text-[11px] font-bold leading-tight ${isCurrent ? 'text-[#5E3A22]' : isCompleted ? 'text-[#2A2018]' : 'text-[#7A7D84]'}`}>
                  {stage.label}
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid gap-6 lg:grid-cols-12 pt-4 border-t border-[#E0DBD1]">
          <div className="space-y-4 lg:col-span-7">
            <h3 className="font-display text-lg font-bold text-[#2A2018] flex items-center gap-2">
              <Utensils className="h-4 w-4 text-[#6E4427]" />
              Itens da Sua Refeição
            </h3>

            <div className="space-y-2.5">
              {items.map((it) => (
                <div
                  key={it.id}
                  className="flex items-center gap-3 rounded-2xl border border-[#DDD7CC] bg-white p-3"
                >
                  {it.image_url ? (
                    <img
                      src={it.image_url}
                      alt={it.name}
                      className="h-14 w-14 rounded-xl object-cover"
                    />
                  ) : (
                    <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#EFECE6] text-[#7A7D84]">
                      <Utensils className="h-6 w-6" />
                    </div>
                  )}

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-sm text-[#2A2018] truncate">{it.name}</h4>
                      <span className="font-mono text-xs font-bold text-[#2B593F] shrink-0 ml-2">
                        {formatCurrency(it.unit_price_cents * it.quantity)}
                      </span>
                    </div>
                    <div className="text-xs text-[#666970] mt-0.5">
                      {it.quantity}x de {formatCurrency(it.unit_price_cents)}
                    </div>
                    {it.selected_options && (
                      <div className="mt-1 text-[11px] text-[#6E4427] bg-[#EFE7DC] rounded px-2 py-0.5 border border-[#D7C3AA]">
                        {it.selected_options}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {order.notes && (
              <div className="rounded-xl border border-[#DDD7CC] bg-[#F2EFE9] p-3 text-xs text-[#4D5057]">
                <span className="font-bold text-[#6E4427]">Observações: </span>
                {order.notes}
              </div>
            )}
          </div>

          <div className="space-y-5 lg:col-span-5">
            <div className="rounded-2xl border border-[#DDD7CC] bg-[#F3F0EA] p-4 space-y-2 text-xs">
              <h4 className="font-bold text-sm text-[#2A2018] mb-2">Resumo do Pedido</h4>
              <div className="flex justify-between text-[#555860]">
                <span>Subtotal:</span>
                <span className="font-mono">{formatCurrency(order.subtotal_cents)}</span>
              </div>
              {order.discount_cents > 0 && (
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>Desconto (Cupom {order.coupon_code}):</span>
                  <span className="font-mono">-{formatCurrency(order.discount_cents)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#555860]">
                <span>Taxa de Entrega:</span>
                <span className="font-mono">
                  {order.shipping_cents === 0 ? 'Grátis' : formatCurrency(order.shipping_cents)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#D7D2C8] pt-2 text-sm font-extrabold text-[#2A2018]">
                <span>Total:</span>
                <span className="font-mono text-[#2B593F]">{formatCurrency(order.total_cents)}</span>
              </div>
              <div className="pt-2 text-[11px] text-[#666970]">
                <span className="font-semibold text-[#2A2018]">Destino: </span>
                {order.shipping_address || 'Retirada no balcão da loja'}
              </div>
            </div>

            <div className="space-y-2.5">
              <h4 className="font-bold text-xs uppercase tracking-wider text-[#666970]">
                Histórico de Atualizações
              </h4>
              <div className="space-y-2">
                {history.map((h) => (
                  <div
                    key={h.id}
                    className="flex items-start gap-2.5 rounded-xl border border-[#DDD7CC] bg-white p-2.5 text-xs"
                  >
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold text-[#2A2018]">
                        {h.notes || h.status}
                      </div>
                      <div className="text-[10px] text-[#6B6E75] mt-0.5">
                        Por {h.updated_by} • {new Date(h.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
