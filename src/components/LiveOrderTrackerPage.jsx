import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bike,
  CheckCircle2,
  Clock,
  Flame,
  MessageCircle,
  Package,
  PartyPopper,
  Receipt,
  RefreshCw,
  Sparkles,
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
    // Polling suave em tempo real a cada 6 segundos
    const interval = setInterval(() => {
      fetchTracking(true);
    }, 6000);
    return () => clearInterval(interval);
  }, [orderCode]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center text-zinc-100">
        <div className="inline-flex h-12 w-12 animate-spin items-center justify-center rounded-full border-4 border-amber-400 border-t-transparent" />
        <p className="mt-4 text-sm font-semibold text-zinc-300">Carregando status do seu pedido na cozinha...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center text-zinc-100">
        <div className="rounded-3xl border border-red-500/30 bg-zinc-900/90 p-8 shadow-2xl backdrop-blur-md">
          <Receipt className="mx-auto h-12 w-12 text-rose-400" />
          <h2 className="mt-4 text-xl font-bold text-white">Pedido não encontrado</h2>
          <p className="mt-2 text-xs text-zinc-300">{error || 'Verifique o código e tente novamente.'}</p>
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-zinc-100 px-6 py-2.5 text-xs font-bold text-zinc-950 hover:bg-white transition"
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
    <div className="mx-auto max-w-4xl px-4 py-8 text-zinc-100 space-y-6">
      {/* Topo / Voltar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-zinc-900/60 px-4 py-1.5 text-xs font-semibold text-zinc-200 hover:bg-zinc-800 transition backdrop-blur-md cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar ao Cardápio
        </button>

        <div className="flex items-center gap-2 text-xs text-zinc-400">
          <span className="flex h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>Atualização em tempo real</span>
          <button
            type="button"
            onClick={() => fetchTracking(false)}
            className="rounded-full p-1 hover:bg-white/10 transition"
            title="Atualizar agora"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin text-amber-400' : ''}`} />
          </button>
        </div>
      </div>

      {/* Card Principal de Rastreamento */}
      <div className="relative overflow-hidden rounded-3xl border border-white/20 bg-zinc-900/80 p-6 sm:p-8 backdrop-blur-xl shadow-2xl space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm sm:text-base font-extrabold text-amber-400">
                PEDIDO #{order.order_code}
              </span>
              <span className="rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[10px] font-black uppercase text-amber-300">
                {order.delivery_type === 'retirada' ? 'Retirada no Balcão' : 'Delivery'}
              </span>
            </div>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold text-white">
              {currentStage.label}
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-zinc-300">
              {currentStage.description}
            </p>
          </div>

          {/* Contador de Tempo Estimado */}
          {order.order_status !== 'entregue' ? (
            <div className="flex items-center gap-3 rounded-2xl border border-amber-500/30 bg-amber-950/40 px-4 py-3 sm:px-5">
              <Clock className="h-6 w-6 text-amber-400 animate-pulse" />
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  Tempo Estimado
                </div>
                <div className="font-mono text-lg sm:text-xl font-extrabold text-white">
                  ~{remainingMinutes} min
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-950/40 px-4 py-3 sm:px-5">
              <PartyPopper className="h-6 w-6 text-emerald-400" />
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                  Status Final
                </div>
                <div className="text-base font-extrabold text-white">
                  Entregue com Sucesso!
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Barra de Progresso Visual */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-300">
            <span>Progresso do Pedido</span>
            <span className="font-mono text-amber-400">{progressPct}%</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-zinc-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-500 via-amber-400 to-emerald-400 transition-all duration-700"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Stepper com os 6 Estágios */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {stages.map((stage, idx) => {
            const IconComponent = STAGE_ICONS[stage.key] || Utensils;
            const isCompleted = idx < currentStageIndex;
            const isCurrent = idx === currentStageIndex;
            const isPending = idx > currentStageIndex;

            return (
              <div
                key={stage.key}
                className={`relative flex flex-col items-center rounded-2xl border p-3.5 text-center transition-all ${
                  isCurrent
                    ? 'border-amber-400 bg-amber-400/15 shadow-lg shadow-amber-500/10 scale-[1.03]'
                    : isCompleted
                    ? 'border-emerald-500/30 bg-emerald-950/20 text-zinc-300'
                    : 'border-white/10 bg-zinc-900/40 text-zinc-500 opacity-60'
                }`}
              >
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-full mb-2 ${
                    isCurrent
                      ? 'bg-amber-400 text-zinc-950 ring-4 ring-amber-400/30'
                      : isCompleted
                      ? 'bg-emerald-500 text-zinc-950'
                      : 'bg-zinc-800 text-zinc-400'
                  }`}
                >
                  <IconComponent className="h-5 w-5" />
                </div>
                <div className={`text-[11px] font-bold leading-tight ${isCurrent ? 'text-amber-300' : isCompleted ? 'text-zinc-100' : 'text-zinc-400'}`}>
                  {stage.label}
                </div>
                {isCurrent && (
                  <span className="mt-1.5 flex h-1.5 w-1.5 rounded-full bg-amber-400 animate-ping" />
                )}
              </div>
            );
          })}
        </div>

        {/* Detalhes do Pedido & Histórico da Cozinha */}
        <div className="grid gap-6 lg:grid-cols-12 pt-4 border-t border-white/10">
          {/* Itens do Pedido */}
          <div className="space-y-4 lg:col-span-7">
            <h3 className="font-display text-lg font-bold text-white flex items-center gap-2">
              <Utensils className="h-4 w-4 text-amber-400" />
              Itens da Sua Refeição
            </h3>

            <div className="space-y-2.5">
              {items.map((it) => (
                <div
                  key={it.id}
                  className="flex items-center gap-3 rounded-2xl border border-white/10 bg-zinc-800/50 p-3"
                >
                  {it.image_url ? (
                    <img
                      src={it.image_url}
                      alt={it.name}
                      className="h-14 w-14 rounded-xl object-cover"
                    />
                  ) : (
                    <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-zinc-800 text-zinc-500">
                      <Utensils className="h-6 w-6" />
                    </div>
                  )}

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-sm text-white truncate">{it.name}</h4>
                      <span className="font-mono text-xs font-bold text-amber-400 shrink-0 ml-2">
                        {formatCurrency(it.unit_price_cents * it.quantity)}
                      </span>
                    </div>
                    <div className="text-xs text-zinc-400 mt-0.5">
                      {it.quantity}x de {formatCurrency(it.unit_price_cents)}
                    </div>
                    {it.selected_options && (
                      <div className="mt-1 text-[11px] text-amber-300/80 bg-amber-950/30 rounded px-2 py-0.5 border border-amber-500/20">
                        {it.selected_options}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Observações do Cliente */}
            {order.notes && (
              <div className="rounded-xl border border-white/10 bg-zinc-800/30 p-3 text-xs text-zinc-300">
                <span className="font-bold text-amber-400">Observações: </span>
                {order.notes}
              </div>
            )}
          </div>

          {/* Resumo Financeiro & Histórico */}
          <div className="space-y-5 lg:col-span-5">
            {/* Resumo de Valores */}
            <div className="rounded-2xl border border-white/10 bg-zinc-800/40 p-4 space-y-2 text-xs">
              <h4 className="font-bold text-sm text-white mb-2">Resumo do Pedido</h4>
              <div className="flex justify-between text-zinc-300">
                <span>Subtotal:</span>
                <span className="font-mono">{formatCurrency(order.subtotal_cents)}</span>
              </div>
              {order.discount_cents > 0 && (
                <div className="flex justify-between text-emerald-400 font-semibold">
                  <span>Desconto (Cupom {order.coupon_code}):</span>
                  <span className="font-mono">-{formatCurrency(order.discount_cents)}</span>
                </div>
              )}
              <div className="flex justify-between text-zinc-300">
                <span>Taxa de Entrega:</span>
                <span className="font-mono">
                  {order.shipping_cents === 0 ? 'Grátis' : formatCurrency(order.shipping_cents)}
                </span>
              </div>
              <div className="flex justify-between border-t border-white/10 pt-2 text-sm font-extrabold text-white">
                <span>Total:</span>
                <span className="font-mono text-amber-400">{formatCurrency(order.total_cents)}</span>
              </div>
              <div className="pt-2 text-[11px] text-zinc-400">
                <span className="font-semibold text-zinc-200">Destino: </span>
                {order.shipping_address || 'Retirada no balcão da loja'}
              </div>
            </div>

            {/* Linha do Tempo / Histórico da Cozinha */}
            <div className="space-y-2.5">
              <h4 className="font-bold text-xs uppercase tracking-wider text-zinc-400">
                Histórico de Atualizações
              </h4>
              <div className="space-y-2">
                {history.map((h) => (
                  <div
                    key={h.id}
                    className="flex items-start gap-2.5 rounded-xl border border-white/5 bg-zinc-800/20 p-2.5 text-xs"
                  >
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold text-zinc-200">
                        {h.notes || h.status}
                      </div>
                      <div className="text-[10px] text-zinc-400 mt-0.5">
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
