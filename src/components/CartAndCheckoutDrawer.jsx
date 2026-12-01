import React, { useEffect, useState } from 'react';
import {
  Bike,
  CheckCircle2,
  Store,
  Trash2,
  Utensils,
  X
} from 'lucide-react';
import { apiRequest, formatCurrency } from '../lib/api.js';
import { FIELD_LIMITS } from '../lib/limits.js';

export function CartAndCheckoutDrawer({
  open,
  onClose,
  items,
  authUser = null,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onNavigate
}) {
  const [step, setStep] = useState('cart');
  const [cep] = useState('53401-000');
  const [shippingMethod, setShippingMethod] = useState('delivery_express');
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

  useEffect(() => {
    if (authUser?.name) setCustomerName(authUser.name);
    if (authUser?.email) setCustomerEmail(authUser.email);
    if (authUser?.phone) setCustomerPhone(authUser.phone);
  }, [authUser]);

  if (!open) return null;

  const subtotalCents = items.reduce((acc, it) => acc + it.price_cents * it.quantity, 0);
  const discountCents = appliedCoupon?.valid ? Math.round(subtotalCents * 0.1) : 0;
  const isFreeDelivery = subtotalCents >= 8000;
  const shippingCents = shippingMethod === 'retirada_balcao' ? 0 : (isFreeDelivery ? 0 : 790);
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
    <div className="fixed inset-0 z-[55] flex justify-end bg-[#1F1B18]/60 backdrop-blur-xs text-[#26272B]">
      <div className="flex h-full w-full max-w-lg flex-col bg-[#FAF8F5] shadow-2xl border-l border-[#CFCAC0]">
        <div className="surface-wood-steel brushed-sheen flex items-center justify-between px-6 py-4 text-[#FAF6F0]">
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              {step === 'cart' && 'Sua Sacola de Pratos'}
              {step === 'checkout' && 'Finalizar Pedido'}
              {step === 'result' && 'Pedido Registrado!'}
            </h2>
            <p className="text-[11px] text-[#E5C69D] font-semibold">
              Ambiente demonstrativo • Teste o rastreamento em tempo real
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setStep('cart');
              onClose();
            }}
            className="rounded-full p-1.5 text-[#E5DCD0] hover:bg-white/15 hover:text-white transition cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {errorMsg && (
            <div className="rounded-2xl border border-red-300 bg-red-50 p-3 text-xs text-red-800">
              {errorMsg}
            </div>
          )}

          {step === 'cart' && (
            <>
              {items.length === 0 ? (
                <div className="py-16 text-center text-[#6B6E75] space-y-3">
                  <Utensils className="mx-auto h-12 w-12 text-[#A8A39A]" />
                  <p className="text-sm font-semibold text-[#3C3E44]">Sua sacola está vazia.</p>
                  <p className="text-xs">Escolha pratos artesanais deliciosos no nosso cardápio!</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {items.map((it) => (
                    <div
                      key={`${it.id}-${it.selectedOptions || ''}`}
                      className="flex items-center gap-3 rounded-2xl border border-[#D7D2C8] bg-white p-3.5 shadow-xs"
                    >
                      <img
                        src={it.image_url || 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=300&q=80'}
                        alt={it.name}
                        className="h-14 w-14 rounded-xl object-cover border border-[#E5E0D7]"
                      />
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-sm text-[#2A2018] truncate">{it.name}</h4>
                        <div className="text-xs text-[#2B593F] font-mono font-bold mt-0.5">
                          {formatCurrency(it.price_cents * it.quantity)}
                        </div>
                        {it.selectedOptions && (
                          <div className="text-[10px] text-[#6B6E75] truncate mt-0.5">
                            {it.selectedOptions}
                          </div>
                        )}
                        <div className="mt-2 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(it.id, it.quantity - 1)}
                            className="flex h-6 w-6 items-center justify-center rounded-full bg-[#ECE8E0] text-xs font-bold text-[#2A2018] hover:bg-[#DFDAD0]"
                          >
                            -
                          </button>
                          <span className="font-mono text-xs font-bold w-4 text-center">{it.quantity}</span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(it.id, it.quantity + 1)}
                            className="flex h-6 w-6 items-center justify-center rounded-full bg-[#ECE8E0] text-xs font-bold text-[#2A2018] hover:bg-[#DFDAD0]"
                          >
                            +
                          </button>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(it.id)}
                        className="p-2 text-[#8D9096] hover:text-rose-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}

                  <div className="pt-2">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        maxLength={FIELD_LIMITS.COUPON_CODE}
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                        placeholder="Cupom (ex: MODELO10)"
                        className="flex-1 min-w-0 rounded-2xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs font-mono uppercase text-[#26272B] focus:border-[#7A5130] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleApplyCoupon}
                        className="rounded-2xl border border-[#B5895A]/50 bg-[#EFE7DC] px-4 text-xs font-bold text-[#6E4427] hover:bg-[#6E4427] hover:text-white transition"
                      >
                        Aplicar
                      </button>
                    </div>
                    {couponMsg && (
                      <p className="mt-1 text-[11px] text-emerald-700 font-semibold">{couponMsg}</p>
                    )}
                  </div>
                </div>
              )}
            </>
          )}

          {step === 'checkout' && (
            <form onSubmit={handleSubmitOrder} id="checkout-form" className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-[#6E4427]">
                  Como deseja receber?
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setShippingMethod('delivery_express')}
                    className={`flex flex-col items-center gap-1 rounded-2xl border p-3 text-xs font-bold transition cursor-pointer ${
                      shippingMethod === 'delivery_express'
                        ? 'border-[#6E4427] bg-[#EFE7DC] text-[#2A2018]'
                        : 'border-[#D5CFC4] bg-white text-[#666970]'
                    }`}
                  >
                    <Bike className="h-5 w-5 text-[#6E4427]" />
                    <span>Delivery Rápido</span>
                    <span className="text-[10px] font-normal text-[#666970]">
                      {isFreeDelivery ? 'Grátis' : 'R$ 7,90'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShippingMethod('retirada_balcao')}
                    className={`flex flex-col items-center gap-1 rounded-2xl border p-3 text-xs font-bold transition cursor-pointer ${
                      shippingMethod === 'retirada_balcao'
                        ? 'border-[#6E4427] bg-[#EFE7DC] text-[#2A2018]'
                        : 'border-[#D5CFC4] bg-white text-[#666970]'
                    }`}
                  >
                    <Store className="h-5 w-5 text-[#6E4427]" />
                    <span>Retirada no Balcão</span>
                    <span className="text-[10px] font-normal text-emerald-700">Grátis (20 min)</span>
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="text-[11px] font-bold text-[#5A5D64]">Seu Nome</label>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.NAME}
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="mt-1 w-full rounded-2xl border border-[#CBC5BA] bg-white px-3.5 py-2 text-xs text-[#26272B] focus:border-[#7A5130] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-[#5A5D64]">WhatsApp / Telefone</label>
                  <input
                    type="tel"
                    required
                    maxLength={FIELD_LIMITS.PHONE}
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="mt-1 w-full rounded-2xl border border-[#CBC5BA] bg-white px-3.5 py-2 text-xs text-[#26272B] focus:border-[#7A5130] focus:outline-none"
                  />
                </div>

                {shippingMethod === 'delivery_express' && (
                  <div>
                    <label className="text-[11px] font-bold text-[#5A5D64]">Endereço de Entrega Completo</label>
                    <input
                      type="text"
                      required
                      maxLength={FIELD_LIMITS.ADDRESS}
                      placeholder="Rua, número, complemento, bairro"
                      value={shippingAddress}
                      onChange={(e) => setShippingAddress(e.target.value)}
                      className="mt-1 w-full rounded-2xl border border-[#CBC5BA] bg-white px-3.5 py-2 text-xs text-[#26272B] focus:border-[#7A5130] focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-[#5A5D64]">Observações para a Cozinha / Entrega</label>
                    <span className="text-[10px] font-mono text-[#7E8087]">{notes.length}/{FIELD_LIMITS.NOTES}</span>
                  </div>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.NOTES}
                    placeholder="Ex: Sem cebola, campainha quebrada..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="mt-1 w-full rounded-2xl border border-[#CBC5BA] bg-white px-3.5 py-2 text-xs text-[#26272B] focus:border-[#7A5130] focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-[#DCD6CB]">
                <label className="text-xs font-bold uppercase tracking-wider text-[#6E4427]">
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
                          ? 'border-[#6E4427] bg-[#EFE7DC] text-[#2A2018]'
                          : 'border-[#D5CFC4] bg-white text-[#666970]'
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

          {step === 'result' && orderResult && (
            <div className="text-center space-y-5 py-4">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 ring-8 ring-emerald-50">
                <CheckCircle2 className="h-8 w-8" />
              </div>

              <div>
                <h3 className="font-display text-2xl font-bold text-[#2A2018]">
                  Pedido Enviado para a Cozinha!
                </h3>
                <p className="mt-1 text-xs text-[#555860]">
                  Nosso chef já foi notificado e o preparo iniciará em instantes.
                </p>
                <div className="mt-3 inline-block rounded-full bg-[#EFE7DC] border border-[#D7C3AA] px-4 py-1 text-xs font-mono font-bold text-[#6E4427]">
                  #{orderResult.order_code}
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigate(`/rastreio/${orderResult.order_code}`);
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#5E3A22] to-[#3F2616] py-4 text-sm font-extrabold text-white shadow-xl hover:from-[#6F4529] hover:to-[#4B2E1B] transition cursor-pointer"
                >
                  <Bike className="h-5 w-5 text-[#DFB98B]" />
                  Acompanhar Preparo ao Vivo
                </button>
              </div>

              {orderResult.qr_data_url && (
                <div className="rounded-2xl border border-[#D7D2C8] bg-white p-4 space-y-2">
                  <p className="text-[11px] font-bold text-[#5A5D64]">
                    Aponte a câmera do celular para acompanhar no seu aparelho:
                  </p>
                  <img
                    src={orderResult.qr_data_url}
                    alt="QR Code do Pedido"
                    className="mx-auto h-40 w-40 rounded-xl border border-[#E5E0D7] bg-white p-2"
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {step !== 'result' && items.length > 0 && (
          <div className="border-t border-[#D7D2C8] bg-[#F2EFE9] p-6 space-y-4">
            <div className="space-y-1.5 text-xs text-[#5A5D64]">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span className="font-mono text-[#26272B]">{formatCurrency(subtotalCents)}</span>
              </div>
              {discountCents > 0 && (
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>Desconto (10%):</span>
                  <span className="font-mono">-{formatCurrency(discountCents)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Entrega:</span>
                <span className="font-mono text-[#26272B]">
                  {shippingCents === 0 ? 'Grátis' : formatCurrency(shippingCents)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#D7D2C8] pt-2 text-base font-extrabold text-[#2A2018]">
                <span>Total:</span>
                <span className="font-mono text-[#2B593F]">{formatCurrency(totalCents)}</span>
              </div>
            </div>

            {step === 'cart' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full rounded-2xl bg-gradient-to-r from-[#5E3A22] to-[#3F2616] py-3.5 text-xs font-extrabold text-white shadow-lg hover:from-[#6F4529] hover:to-[#4B2E1B] transition cursor-pointer"
              >
                Avançar para o Pagamento
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setStep('cart')}
                  className="rounded-2xl border border-[#C6C0B5] bg-white py-3 text-xs font-bold text-[#3C3E44] hover:bg-[#EAE7E0] transition cursor-pointer"
                >
                  Voltar
                </button>
                <button
                  type="submit"
                  form="checkout-form"
                  disabled={submitting}
                  className="rounded-2xl bg-gradient-to-r from-[#5E3A22] to-[#3F2616] py-3 text-xs font-extrabold text-white hover:from-[#6F4529] hover:to-[#4B2E1B] transition shadow cursor-pointer disabled:opacity-50"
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
