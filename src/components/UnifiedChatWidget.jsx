import React, { useEffect, useRef, useState } from 'react';
import { Instagram, Send, Sparkles, UserCheck, X, ExternalLink, Utensils } from 'lucide-react';
import { apiRequest } from '../lib/api.js';

export function UnifiedChatWidget({ crossToken }) {
  const [open, setOpen] = useState(false);
  const [contact, setContact] = useState(null);
  const [messages, setMessages] = useState([]);
  const [igRefLink, setIgRefLink] = useState('');
  const [linkedFromSocial, setLinkedFromSocial] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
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
  }, [open, messages]);

  async function handleSend(e) {
    e.preventDefault();
    const text = input.trim();
    if (!text || sending) return;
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
    } catch {
      // ignora erro transitório
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed bottom-20 right-4 lg:bottom-5 lg:right-5 z-40 inline-flex items-center gap-2 rounded-full surface-wood-steel px-4 py-3 text-xs sm:text-sm font-bold text-[#FAF6F0] shadow-2xl ring-2 ring-[#DFB98B]/50 hover:scale-105 active:scale-95 transition cursor-pointer"
          aria-label="Abrir Atendimento"
        >
          <Utensils className="h-4 w-4 text-[#DFB98B]" />
          <span className="hidden sm:inline">Atendimento</span>
        </button>
      )}

      {open && (
        <div className="fixed bottom-4 right-4 z-50 flex h-[560px] max-h-[85vh] w-[370px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-3xl border border-[#C6C0B5] bg-[#FAF8F5] text-[#26272B] shadow-2xl">
          <div className="surface-wood-steel brushed-sheen px-4 py-3.5 flex items-center justify-between text-white">
            <div>
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Utensils className="h-4 w-4 text-[#DFB98B]" />
                Atendimento Gastronômico
              </div>
              <div className="text-[11px] text-[#DED6CC] mt-0.5">
                Código: <span className="font-mono font-bold text-[#EBD2B0]">{contact?.contact_code || '...'}</span>
                {contact?.ig_username ? ` · IG @${contact.ig_username}` : ''}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-full p-1 text-[#DED6CC] hover:bg-white/15 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {contact?.bot_paused ? (
            <div className="bg-[#EFE7DC] border-b border-[#D7C3AA] px-3.5 py-2 text-[11px] font-bold text-[#6E4427] flex items-center gap-2">
              <UserCheck className="h-4 w-4 shrink-0 text-[#6E4427] animate-pulse" />
              <span>Colaborador atendendo você ({contact.assigned_human || 'Equipe La Bella Tavola'})</span>
            </div>
          ) : (
            <div className="bg-[#F2EFE9] border-b border-[#DDD7CC] px-3.5 py-1.5 text-[10px] text-[#5A5D64] flex items-center gap-1.5">
              <Sparkles className="h-3 w-3 text-[#7A5130]" />
              <span>Atendente Virtual Maria ativa • Atendimento humano disponível a qualquer momento.</span>
            </div>
          )}

          {linkedFromSocial && (
            <div className="bg-pink-50 border-b border-pink-200 px-3.5 py-2 text-[11px] font-semibold text-pink-900 flex items-center gap-1.5">
              <Instagram className="h-3.5 w-3.5 shrink-0" />
              Conversa vinculada automaticamente ao seu Instagram!
            </div>
          )}

          <div className="flex-1 overflow-y-auto bg-[#F4F1EB] p-4 space-y-3">
            {messages.map((m) => {
              const isUser = m.direction === 'in';
              const isSystem = m.direction === 'system';
              if (isSystem) {
                return (
                  <div key={m.id} className="text-center text-[11px] text-[#5A5D64] bg-[#EAE6DE] rounded-xl px-3 py-1.5 border border-[#D7D2C8]">
                    {m.body}
                  </div>
                );
              }
              return (
                <div key={m.id} className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
                  <div className="mb-0.5 flex items-center gap-1 text-[10px] font-bold text-[#757880]">
                    <span>{m.sender_name || (isUser ? 'Você' : 'Maria')}</span>
                    <span className="rounded bg-[#E3DFD7] px-1 py-0.2 text-[9px] uppercase text-[#4E5158]">
                      {m.channel}
                    </span>
                  </div>
                  <div
                    className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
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
            <div ref={bottomRef} />
          </div>

          {igRefLink && (
            <div className="border-t border-[#DDD7CC] bg-[#F2EFE9] px-3.5 py-2 flex items-center justify-between gap-2">
              <span className="text-[11px] text-[#5A5D64]">Prefere falar pelo Direct?</span>
              <a
                href={igRefLink}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#5E3A22] to-[#7A4929] px-3 py-1 text-[11px] font-bold text-white hover:opacity-90"
              >
                <Instagram className="h-3 w-3" />
                Continuar no Instagram
                <ExternalLink className="h-2.5 w-2.5" />
              </a>
            </div>
          )}

          <form onSubmit={handleSend} className="border-t border-[#DDD7CC] bg-[#FAF8F5] p-3 flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Digite sua dúvida ou mensagem..."
              className="flex-1 rounded-full border border-[#C8C3B8] bg-white px-4 py-2 text-xs text-[#26272B] placeholder:text-[#8E9096] focus:border-[#7A5130] focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#5E3A22] text-white hover:bg-[#6F4529] disabled:opacity-50 cursor-pointer shadow"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
