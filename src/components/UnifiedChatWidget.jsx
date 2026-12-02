import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronRight,
  ExternalLink,
  Instagram,
  Loader2,
  MessageCircle,
  Send,
  ShoppingBag,
  Sparkles,
  UserCheck,
  Utensils,
  X
} from 'lucide-react';
import { apiRequest, formatCurrency } from '../lib/api.js';
import { FIELD_LIMITS } from '../lib/limits.js';

export function UnifiedChatWidget({
  crossToken,
  hidden = false,
  cartCount = 0,
  cartTotalCents = 0,
  onOpenCart
}) {
  const [open, setOpen] = useState(false);
  const [contact, setContact] = useState(null);
  const [messages, setMessages] = useState([]);
  const [igRefLink, setIgRefLink] = useState('');
  const [linkedFromSocial, setLinkedFromSocial] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [lastAiWorker, setLastAiWorker] = useState('');
  const bottomRef = useRef(null);

  function loadSession(silent = false) {
    const query = crossToken ? `?c=${encodeURIComponent(crossToken)}` : '';
    apiRequest(`/api/chat/session${query}`)
      .then((res) => {
        setContact(res.contact);
        setMessages(res.messages || []);
        setIgRefLink(res.igRefLink || '');
        setLinkedFromSocial(Boolean(res.linkedFromSocial));
        if (res.linkedFromSocial && !silent) {
          setOpen(true);
        }
      })
      .catch(() => {});
  }

  useEffect(() => {
    loadSession();
  }, [crossToken]);

  useEffect(() => {
    if (!open) return;
    const interval = setInterval(() => {
      loadSession(true);
    }, 4500);
    return () => clearInterval(interval);
  }, [open, crossToken]);

  useEffect(() => {
    if (open) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [open, messages, sending]);

  async function handleSend(e) {
    e.preventDefault();
    const text = input.trim();
    if (!text || sending) return;
    if (text.length > FIELD_LIMITS.CHAT_MSG) {
      setErrorMsg(`Limite de ${FIELD_LIMITS.CHAT_MSG} caracteres por mensagem.`);
      return;
    }
    setErrorMsg('');
    setInput('');
    setSending(true);
    try {
      const res = await apiRequest('/api/chat/send', {
        method: 'POST',
        body: JSON.stringify({ message: text })
      });
      setMessages((prev) => [
        ...prev,
        ...(res.userMsg ? [res.userMsg] : []),
        ...(res.botMsg ? [res.botMsg] : [])
      ]);
      if (res.contact) setContact(res.contact);
      if (res.aiWorker) setLastAiWorker(res.aiWorker);
    } catch (err) {
      setErrorMsg(err.message || 'Não foi possível enviar sua mensagem. Tente novamente.');
      setInput(text);
    } finally {
      setSending(false);
    }
  }

  if (hidden && !open) return null;

  return (
    <>
      {/* Container ÚNICO Flexbox: garante matematicamente 0 sobreposição entre Sacola e Atendimento em qualquer tela ou zoom */}
      {!open && (
        <div
          className="fixed bottom-[82px] left-3 right-3 lg:bottom-5 lg:left-auto lg:right-5 z-35 pointer-events-none flex items-center justify-end gap-2.5"
          data-floating-dock="unified"
        >
          {cartCount > 0 && onOpenCart && (
            <button
              type="button"
              onClick={onOpenCart}
              className="pointer-events-auto inline-flex h-11 max-w-[calc(100%-56px)] sm:max-w-[260px] items-center justify-between gap-2.5 rounded-full surface-wood-steel px-3.5 text-xs font-bold text-[#FAF6F0] shadow-lg border border-white/15 hover:opacity-95 active:scale-[0.98] transition cursor-pointer"
              aria-label="Ver Sacola"
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <span className="flex h-6 min-w-[24px] shrink-0 items-center justify-center rounded-full bg-[#DFB98B] px-1.5 font-mono text-[11px] font-black text-[#26170D]">
                  {cartCount}
                </span>
                <span className="truncate">Sacola</span>
              </span>
              <span className="inline-flex items-center gap-0.5 shrink-0 font-mono text-[11px] font-extrabold text-[#F0D5B2]">
                <span>{formatCurrency(cartTotalCents)}</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setOpen(true)}
            className="pointer-events-auto inline-flex h-11 w-11 sm:w-auto sm:px-4 shrink-0 items-center justify-center gap-2 rounded-full border border-[#CFC8BC] bg-[#FAF8F5]/95 text-xs font-bold text-[#2A2018] shadow-lg backdrop-blur-md hover:bg-white active:scale-[0.98] transition cursor-pointer"
            aria-label="Abrir Atendimento"
          >
            <MessageCircle className="h-4 w-4 shrink-0 text-[#6E4427]" />
            <span className="hidden sm:inline">Atendimento</span>
          </button>
        </div>
      )}

      {open && (
        <div className="fixed inset-x-3 bottom-3 sm:inset-x-auto sm:bottom-5 sm:right-5 z-[58] flex h-[min(560px,calc(100dvh-24px))] sm:w-[385px] flex-col overflow-hidden rounded-3xl border border-[#C6C0B5] bg-[#FAF8F5] text-[#26272B] shadow-2xl">
          <div className="surface-wood-steel px-4 py-3.5 flex items-center justify-between gap-2 text-white shrink-0">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-sm font-bold text-white truncate">
                <Utensils className="h-4 w-4 shrink-0 text-[#DFB98B]" />
                <span className="truncate">Atendimento Gastronômico</span>
              </div>
              <div className="text-[11px] text-[#DED6CC] mt-0.5 truncate">
                Código: <span className="font-mono font-bold text-[#EBD2B0]">{contact?.contact_code || '...'}</span>
                {contact?.ig_username ? ` · IG @${contact.ig_username}` : ''}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-full p-1.5 text-[#DED6CC] hover:bg-white/15 hover:text-white shrink-0 cursor-pointer"
              aria-label="Fechar chat"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {contact?.bot_paused ? (
            <div className="bg-[#EFE7DC] border-b border-[#D7C3AA] px-3.5 py-2 text-[11px] font-bold text-[#6E4427] flex items-center gap-2 shrink-0">
              <UserCheck className="h-4 w-4 shrink-0 text-[#6E4427] animate-pulse" />
              <span className="truncate">Colaborador atendendo ({contact.assigned_human || 'Equipe La Bella Tavola'})</span>
            </div>
          ) : (
            <div className="bg-[#F2EFE9] border-b border-[#DDD7CC] px-3.5 py-1.5 text-[10px] text-[#5A5D64] flex items-center justify-between gap-2 shrink-0">
              <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                <Sparkles className="h-3 w-3 shrink-0 text-[#7A5130]" />
                <span className="truncate">Maria (IA Operária) ativa • Atendimento humano disponível</span>
              </span>
              {lastAiWorker && (
                <span className="shrink-0 rounded-full bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[9px] font-bold">
                  Online
                </span>
              )}
            </div>
          )}

          {linkedFromSocial && (
            <div className="bg-pink-50 border-b border-pink-200 px-3.5 py-2 text-[11px] font-semibold text-pink-900 flex items-center gap-1.5 shrink-0">
              <Instagram className="h-3.5 w-3.5 shrink-0" />
              Conversa vinculada automaticamente ao seu Instagram!
            </div>
          )}

          <div className="flex-1 overflow-y-auto bg-[#F4F1EB] p-3.5 space-y-3">
            {messages.map((m) => {
              const isUser = m.direction === 'in';
              const isSystem = m.direction === 'system';
              if (isSystem) {
                return (
                  <div key={m.id} className="text-center text-[11px] text-[#5A5D64] bg-[#EAE6DE] rounded-xl px-3 py-1.5 border border-[#D7D2C8] break-words">
                    {m.body}
                  </div>
                );
              }
              return (
                <div key={m.id} className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
                  <div className="mb-0.5 flex items-center gap-1 text-[10px] font-bold text-[#757880] max-w-full">
                    <span className="truncate">{m.sender_name || (isUser ? 'Você' : 'Maria')}</span>
                    <span className="rounded bg-[#E3DFD7] px-1 py-0.2 text-[9px] uppercase text-[#4E5158] shrink-0">
                      {m.channel}
                    </span>
                  </div>
                  <div
                    className={`max-w-[85%] whitespace-pre-line break-words rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      isUser
                        ? 'bg-[#5E3A22] text-[#FAF6F0] font-medium rounded-br-xs shadow-xs'
                        : 'bg-white border border-[#D7D2C8] text-[#26272B] rounded-bl-xs shadow-xs'
                    }`}
                  >
                    {m.body}
                  </div>
                </div>
              );
            })}

            {sending && (
              <div className="flex items-start">
                <div className="inline-flex items-center gap-2 rounded-2xl bg-white border border-[#D7D2C8] px-3.5 py-2 text-xs text-[#6B6E75]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#6E4427]" />
                  <span>Maria está respondendo...</span>
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {errorMsg && (
            <div className="border-t border-red-200 bg-red-50 px-3.5 py-1.5 text-[11px] font-semibold text-red-800">
              {errorMsg}
            </div>
          )}

          {igRefLink && (
            <div className="border-t border-[#DDD7CC] bg-[#F2EFE9] px-3.5 py-2 flex items-center justify-between gap-2 shrink-0">
              <span className="text-[11px] text-[#5A5D64] truncate">Prefere o Direct?</span>
              <a
                href={igRefLink}
                target="_blank"
                rel="noreferrer"
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-gradient-to-r from-[#5E3A22] to-[#7A4929] px-3 py-1 text-[11px] font-bold text-white hover:opacity-90"
              >
                <Instagram className="h-3 w-3" />
                <span>Instagram</span>
                <ExternalLink className="h-2.5 w-2.5" />
              </a>
            </div>
          )}

          <form onSubmit={handleSend} className="border-t border-[#DDD7CC] bg-[#FAF8F5] p-3 shrink-0 space-y-1">
            <div className="flex gap-2 items-center">
              <input
                type="text"
                maxLength={FIELD_LIMITS.CHAT_MSG}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder="Digite sua dúvida ou mensagem..."
                className="flex-1 min-w-0 rounded-full border border-[#C8C3B8] bg-white px-4 py-2 text-xs text-[#26272B] placeholder:text-[#8E9096] focus:border-[#7A5130] focus:outline-none"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#5E3A22] text-white hover:bg-[#6F4529] disabled:opacity-50 cursor-pointer shadow"
                aria-label="Enviar mensagem"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
            {input.length > FIELD_LIMITS.CHAT_MSG - 120 && (
              <div className="text-right text-[10px] font-mono text-[#7A5130] pr-2">
                {input.length}/{FIELD_LIMITS.CHAT_MSG}
              </div>
            )}
          </form>
        </div>
      )}
    </>
  );
}
