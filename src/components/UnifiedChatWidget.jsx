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

  // Polling suave quando o chat está aberto para receber respostas humanas imediatas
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
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 rounded-full bg-amber-400 px-5 py-3.5 text-sm font-black text-zinc-950 shadow-2xl hover:bg-amber-300 hover:scale-105 active:scale-95 transition cursor-pointer"
        >
          <Utensils className="h-4 w-4" />
          <span>Falar com Atendimento</span>
        </button>
      )}

      {open && (
        <div className="fixed bottom-4 right-4 z-50 flex h-[560px] max-h-[85vh] w-[370px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-3xl border border-white/20 bg-zinc-950 text-zinc-100 shadow-2xl">
          {/* Header */}
          <div className="bg-zinc-900 border-b border-white/10 px-4 py-3.5 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 text-sm font-extrabold text-white">
                <Utensils className="h-4 w-4 text-amber-400" />
                Atendimento Gastronômico
              </div>
              <div className="text-[11px] text-zinc-400 mt-0.5">
                Código: <span className="font-mono font-bold text-amber-400">{contact?.contact_code || '...'}</span>
                {contact?.ig_username ? ` · IG @${contact.ig_username}` : ''}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-full p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Banner de Atendimento Humano ou Bot */}
          {contact?.bot_paused ? (
            <div className="bg-amber-500/15 border-b border-amber-500/30 px-3.5 py-2 text-[11px] font-bold text-amber-300 flex items-center gap-2">
              <UserCheck className="h-4 w-4 shrink-0 text-amber-400 animate-pulse" />
              <span>Colaborador atendendo você ({contact.assigned_human || 'Equipe La Bella Tavola'})</span>
            </div>
          ) : (
            <div className="bg-zinc-900/60 border-b border-white/5 px-3.5 py-1.5 text-[10px] text-zinc-400 flex items-center gap-1.5">
              <Sparkles className="h-3 w-3 text-amber-400" />
              <span>Atendente Virtual Maria ativa • Você pode pedir para falar com um humano a qualquer momento.</span>
            </div>
          )}

          {/* Banner vínculo Instagram */}
          {linkedFromSocial && (
            <div className="bg-pink-950/40 border-b border-pink-500/30 px-3.5 py-2 text-[11px] font-semibold text-pink-300 flex items-center gap-1.5">
              <Instagram className="h-3.5 w-3.5 shrink-0" />
              Conversa vinculada automaticamente ao seu Instagram!
            </div>
          )}

          {/* Mensagens */}
          <div className="flex-1 overflow-y-auto bg-zinc-900/40 p-4 space-y-3">
            {messages.map((m) => {
              const isUser = m.direction === 'in';
              const isSystem = m.direction === 'system';
              if (isSystem) {
                return (
                  <div key={m.id} className="text-center text-[11px] text-zinc-400 bg-zinc-800/40 rounded-xl px-3 py-1.5 border border-white/5">
                    {m.body}
                  </div>
                );
              }
              return (
                <div key={m.id} className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
                  <div className="mb-0.5 flex items-center gap-1 text-[10px] font-bold text-zinc-400">
                    <span>{m.sender_name || (isUser ? 'Você' : 'Maria')}</span>
                    <span className="rounded bg-zinc-800 px-1 py-0.2 text-[9px] uppercase text-zinc-300">
                      {m.channel}
                    </span>
                  </div>
                  <div
                    className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      isUser
                        ? 'bg-amber-400 text-zinc-950 font-medium rounded-br-xs'
                        : 'bg-zinc-800 border border-white/10 text-zinc-100 rounded-bl-xs'
                    }`}
                  >
                    {m.body}
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>

          {/* Link para o Instagram */}
          {igRefLink && (
            <div className="border-t border-white/10 bg-zinc-900 px-3.5 py-2 flex items-center justify-between gap-2">
              <span className="text-[11px] text-zinc-400">Prefere falar pelo Direct?</span>
              <a
                href={igRefLink}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-pink-600 to-purple-600 px-3 py-1 text-[11px] font-bold text-white hover:opacity-90"
              >
                <Instagram className="h-3 w-3" />
                Continuar no Instagram
                <ExternalLink className="h-2.5 w-2.5" />
              </a>
            </div>
          )}

          {/* Input de Mensagem */}
          <form onSubmit={handleSend} className="border-t border-white/10 bg-zinc-950 p-3 flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Digite sua dúvida ou mensagem..."
              className="flex-1 rounded-full border border-white/15 bg-zinc-900 px-4 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-amber-400 focus:bg-zinc-800 focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-amber-400 text-zinc-950 hover:bg-amber-300 disabled:opacity-50 cursor-pointer shadow"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
