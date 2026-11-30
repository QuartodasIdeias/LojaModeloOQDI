import React, { useState } from 'react';
import {
  Bike,
  CheckCircle2,
  Clock,
  CreditCard,
  QrCode,
  Store,
  Trash2,
  Utensils,
  X
} from 'lucide-react';
import { apiRequest, formatCurrency } from '../lib/api.js';

export function CartAndCheckoutDrawer({
  open,
  onClose,
  items,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onNavigate
}) {
  const [step, setStep] = useState('cart'); // 'cart' | 'checkout' | 'result'
  const [cep, setCep] = useState('53401-000');
  const [shippingMethod, setShippingMethod] = useState('delivery_express'); // 'delivery_express' | 'retirada_balcao'
  const [couponInput, setCouponInput] = useState('MODELO10');
  const [appliedCoupon, setAppliedCoupon] = useState({ code: 'MODELO10', discountCents: 0, valid: true });
  const [couponMsg, setCouponMsg] = useState('Cupom de boas-vindas MODELO10 pronto para usar!');

  const [customerName, setCustomerName] = useState('Cliente Demonstração');
  const [customerEmail, setCustomerEmail] = useState('cliente@lojamodelo.com.br');
  const [customerPhone, setCustomerPhone] = useState('(81) 99999-0000');
  const [shippingAddress, setShippingAddress] = useState('Av. Gastronômica, 100 - Apto 302');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('pix_demo');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [orderResult, setOrderResult] = useState(null);

  if (!open) return null;

  const subtotalCents = items.reduce((acc, it) => acc + it.price_cents * it.quantity, 0);

  // Calcula desconto
  const discountCents = appliedCoupon?.valid
    ? Math.round(subtotalCents * 0.1) // 10% do MODELO10
    : 0;

  // Frete delivery ou retirada
  const isFreeDelivery = subtotalCents >= 8000;
  const shippingCents = shippingMethod === 'retirada_balcao'
    ? 0
    : (isFreeDelivery ? 0 : 790);

  const totalCents = Math.max(0, subtotalCents - discountCents + shippingCents);

  async function handleApplyCoupon() {
    setCouponMsg('');
    try {
      const res = await apiRequest('/api/coupons/validate', {
        method: 'POST',
        body: JSON.stringify({ code: couponInput, subtotalCents })
      });
      setAppliedCoupon(res);
      setCouponMsg(`Cupom ${res.code} aplicado com sucesso!`);
    } catch (err) {
      setAppliedCoupon(null);
      setCouponMsg(err.message);
    }
  }

  async function handleSubmitOrder(e) {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');
    try {
      const res = await apiRequest('/api/orders/demo', {
        method: 'POST',
        body: JSON.stringify({
          items: items.map((i) => ({
            productId: i.id,
            quantity: i.quantity,
            selectedOptions: i.selectedOptions || ''
          })),
          couponCode: appliedCoupon?.code || '',
          shippingCep: cep,
          shippingMethodId: shippingMethod,
          shippingAddress: shippingMethod === 'retirada_balcao' ? 'Retirada no balcão' : shippingAddress,
          customerName: customerName || 'Visitante Gastrô',
          customerEmail: customerEmail || 'cliente@lojamodelo.com.br',
          customerPhone,
          notes,
          paymentMethod
        })
      });
      setOrderResult(res.order);
      setStep('result');
      onClearCart();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs text-zinc-900">
      <div className="flex h-full w-full max-w-lg flex-col bg-zinc-950 text-zinc-100 shadow-2xl border-l border-white/10">
        {/* Topo do Drawer */}
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div>
            <h2 className="font-display text-lg font-extrabold text-white">
              {step === 'cart' && 'Sua Sacola de Pratos'}
              {step === 'checkout' && 'Finalizar Pedido'}
              {step === 'result' && 'Pedido Registrado!'}
            </h2>
            <p className="text-[11px] text-amber-400 font-bold">
              Ambiente demonstrativo • Teste o rastreamento em tempo real
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setStep('cart');
              onClose();
            }}
            className="rounded-full p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white transition cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Conteúdo Dinâmico */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {errorMsg && (
            <div className="rounded-2xl border border-red-500/30 bg-red-950/40 p-3 text-xs text-red-300">
              {errorMsg}
            </div>
          )}

          {/* ETAPA 1: SACOLA / CARRINHO */}
          {step === 'cart' && (
            <>
              {items.length === 0 ? (
                <div className="py-16 text-center text-zinc-400 space-y-3">
                  <Utensils className="mx-auto h-12 w-12 text-zinc-600" />
                  <p className="text-sm font-semibold">Sua sacola está vazia.</p>
                  <p className="text-xs">Escolha pratos artesanais deliciosos no nosso cardápio!</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {items.map((it) => (
                    <div
                      key={it.id}
                      className="flex items-center gap-3 rounded-2xl border border-white/10 bg-zinc-900/60 p-3.5 backdrop-blur-md"
                    >
                      <img
                        src={it.image_url || 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=300&q=80'}
                        alt={it.name}
                        className="h-14 w-14 rounded-xl object-cover"
                      />
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-sm text-white truncate">{it.name}</h4>
                        <div className="text-xs text-amber-400 font-mono font-bold mt-0.5">
                          {formatCurrency(it.price_cents * it.quantity)}
                        </div>
                        {it.selectedOptions && (
                          <div className="text-[10px] text-zinc-400 truncate mt-0.5">
                            {it.selectedOptions}
                          </div>
                        )}
                        <div className="mt-2 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(it.id, it.quantity - 1)}
                            className="flex h-6 w-6 items-center justify-center rounded-full bg-zinc-800 text-xs font-bold text-white hover:bg-zinc-700"
                          >
                            -
                          </button>
                          <span className="font-mono text-xs font-bold w-4 text-center">{it.quantity}</span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(it.id, it.quantity + 1)}
                            className="flex h-6 w-6 items-center justify-center rounded-full bg-zinc-800 text-xs font-bold text-white hover:bg-zinc-700"
                          >
                            +
                          </button>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(it.id)}
                        className="p-2 text-zinc-500 hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}

                  {/* Cupom */}
                  <div className="pt-2">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                        placeholder="Cupom (ex: MODELO10)"
                        className="flex-1 rounded-2xl border border-white/15 bg-zinc-900 px-3 py-2 text-xs font-mono uppercase text-white focus:border-amber-400 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleApplyCoupon}
                        className="rounded-2xl border border-amber-400/30 bg-amber-500/15 px-4 text-xs font-bold text-amber-300 hover:bg-amber-400 hover:text-zinc-950 transition"
                      >
                        Aplicar
                      </button>
                    </div>
                    {couponMsg && (
                      <p className="mt-1 text-[11px] text-emerald-400 font-semibold">{couponMsg}</p>
                    )}
                  </div>
                </div>
              )}
            </>
          )}

          {/* ETAPA 2: CHECKOUT */}
          {step === 'checkout' && (
            <form onSubmit={handleSubmitOrder} id="checkout-form" className="space-y-4">
              {/* Opção Entrega ou Retirada */}
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-amber-400">
                  Como deseja receber?
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setShippingMethod('delivery_express')}
                    className={`flex flex-col items-center gap-1 rounded-2xl border p-3 text-xs font-bold transition cursor-pointer ${
                      shippingMethod === 'delivery_express'
                        ? 'border-amber-400 bg-amber-400/15 text-white'
                        : 'border-white/10 bg-zinc-900 text-zinc-400'
                    }`}
                  >
                    <Bike className="h-5 w-5 text-amber-400" />
                    <span>Delivery Rápido</span>
                    <span className="text-[10px] font-normal text-zinc-400">
                      {isFreeDelivery ? 'Grátis' : 'R$ 7,90'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShippingMethod('retirada_balcao')}
                    className={`flex flex-col items-center gap-1 rounded-2xl border p-3 text-xs font-bold transition cursor-pointer ${
                      shippingMethod === 'retirada_balcao'
                        ? 'border-amber-400 bg-amber-400/15 text-white'
                        : 'border-white/10 bg-zinc-900 text-zinc-400'
                    }`}
                  >
                    <Store className="h-5 w-5 text-amber-400" />
                    <span>Retirada no Balcão</span>
                    <span className="text-[10px] font-normal text-emerald-400">Grátis (20 min)</span>
                  </button>
                </div>
              </div>

              {/* Dados do Cliente */}
              <div className="space-y-3">
                <div>
                  <label className="text-[11px] font-bold text-zinc-400">Seu Nome</label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="mt-1 w-full rounded-2xl border border-white/15 bg-zinc-900 px-3.5 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-zinc-400">WhatsApp / Telefone</label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="mt-1 w-full rounded-2xl border border-white/15 bg-zinc-900 px-3.5 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>

                {shippingMethod === 'delivery_express' && (
                  <div>
                    <label className="text-[11px] font-bold text-zinc-400">Endereço de Entrega Completo</label>
                    <input
                      type="text"
                      required
                      placeholder="Rua, número, complemento, bairro"
                      value={shippingAddress}
                      onChange={(e) => setShippingAddress(e.target.value)}
                      className="mt-1 w-full rounded-2xl border border-white/15 bg-zinc-900 px-3.5 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label className="text-[11px] font-bold text-zinc-400">Observações para a Cozinha / Entrega</label>
                  <input
                    type="text"
                    placeholder="Ex: Sem cebola, campainha quebrada..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="mt-1 w-full rounded-2xl border border-white/15 bg-zinc-900 px-3.5 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>

              {/* Forma de Pagamento */}
              <div className="space-y-2 pt-2 border-t border-white/10">
                <label className="text-xs font-bold uppercase tracking-wider text-amber-400">
                  Forma de Pagamento (Simulação)
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {['pix_demo', 'cartao_demo', 'dinheiro_demo'].map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={`rounded-xl border py-2 text-center text-xs font-bold transition cursor-pointer ${
                        paymentMethod === method
                          ? 'border-amber-400 bg-amber-400/20 text-white'
                          : 'border-white/10 bg-zinc-900 text-zinc-400'
                      }`}
                    >
                      {method === 'pix_demo' && 'Pix'}
                      {method === 'cartao_demo' && 'Cartão'}
                      {method === 'dinheiro_demo' && 'Dinheiro'}
                    </button>
                  ))}
                </div>
              </div>
            </form>
          )}

          {/* ETAPA 3: RESULTADO DO PEDIDO */}
          {step === 'result' && orderResult && (
            <div className="text-center space-y-5 py-4">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400 ring-8 ring-emerald-500/10">
                <CheckCircle2 className="h-8 w-8" />
              </div>

              <div>
                <h3 className="font-display text-2xl font-extrabold text-white">
                  Pedido Enviado para a Cozinha!
                </h3>
                <p className="mt-1 text-xs text-zinc-300">
                  Nosso chef já foi notificado e o preparo iniciará em instantes.
                </p>
                <div className="mt-3 inline-block rounded-full bg-amber-400/15 border border-amber-400/30 px-4 py-1 text-xs font-mono font-bold text-amber-300">
                  #{orderResult.order_code}
                </div>
              </div>

              {/* BOTÃO PRINCIPAL DE RASTREAMENTO AO VIVO */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigate(`/rastreio/${orderResult.order_code}`);
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-amber-400 py-4 text-sm font-black text-zinc-950 shadow-2xl hover:bg-amber-300 transition cursor-pointer animate-pulse"
                >
                  <Bike className="h-5 w-5" />
                  Acompanhar Preparo ao Vivo
                </button>
              </div>

              {/* QR Code Demonstrativo */}
              {orderResult.qr_data_url && (
                <div className="rounded-2xl border border-white/10 bg-zinc-900 p-4 space-y-2">
                  <p className="text-[11px] font-bold text-zinc-400">
                    Aponte a câmera do celular para acompanhar no seu aparelho:
                  </p>
                  <img
                    src={orderResult.qr_data_url}
                    alt="QR Code do Pedido"
                    className="mx-auto h-40 w-40 rounded-xl bg-white p-2"
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Rodapé do Drawer com Totais e Botões */}
        {step !== 'result' && items.length > 0 && (
          <div className="border-t border-white/10 bg-zinc-950 p-6 space-y-4">
            <div className="space-y-1.5 text-xs text-zinc-400">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span className="font-mono text-zinc-200">{formatCurrency(subtotalCents)}</span>
              </div>
              {discountCents > 0 && (
                <div className="flex justify-between text-emerald-400">
                  <span>Desconto (10%):</span>
                  <span className="font-mono">-{formatCurrency(discountCents)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Entrega:</span>
                <span className="font-mono text-zinc-200">
                  {shippingCents === 0 ? 'Grátis' : formatCurrency(shippingCents)}
                </span>
              </div>
              <div className="flex justify-between border-t border-white/10 pt-2 text-base font-extrabold text-white">
                <span>Total:</span>
                <span className="font-mono text-amber-400">{formatCurrency(totalCents)}</span>
              </div>
            </div>

            {step === 'cart' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full rounded-2xl bg-amber-400 py-3.5 text-xs font-black text-zinc-950 shadow-xl hover:bg-amber-300 transition cursor-pointer"
              >
                Avançar para o Pagamento
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setStep('cart')}
                  className="rounded-2xl border border-white/20 bg-zinc-900 py-3 text-xs font-bold text-zinc-300 hover:bg-zinc-800 transition cursor-pointer"
                >
                  Voltar
                </button>
                <button
                  type="submit"
                  form="checkout-form"
                  disabled={submitting}
                  className="rounded-2xl bg-amber-400 py-3 text-xs font-black text-zinc-950 hover:bg-amber-300 transition shadow cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Confirmando...' : 'Confirmar Pedido'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
