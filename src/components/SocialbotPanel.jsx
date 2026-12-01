import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Calendar,
  CheckCircle2,
  Clock,
  Film,
  Play,
  Plus,
  RefreshCw,
  Save,
  Send,
  Sliders,
  Sparkles,
  Trash2,
  Zap
} from 'lucide-react';
import { apiRequest } from '../lib/api.js';

const FORMAT_BADGES = {
  reels: { label: '🎬 REELS (VÍDEO)', classes: 'bg-[#F7E7EB] border-[#D9A7B3] text-[#8B2942]' },
  story: { label: '📲 STORY (9:16)', classes: 'bg-[#EFE8F6] border-[#C7B3DE] text-[#5B3587]' },
  carousel: { label: '📚 CARROSSEL', classes: 'bg-[#E6EEF8] border-[#AFC5E2] text-[#28538A]' },
  feed_post: { label: '🖼️ POST FEED', classes: 'bg-[#EFE7DC] border-[#D5BCA0] text-[#6E4427]' }
};

export function SocialbotPanel({ categories = [], onNotify }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [dispatchingId, setDispatchingId] = useState(null);
  const [inlineError, setInlineError] = useState('');
  const [inlineSuccess, setInlineSuccess] = useState('');

  const [config, setConfig] = useState(null);
  const [options, setOptions] = useState({
    criteria: [],
    postTypes: [],
    formats: [],
    tones: [],
    weekdays: []
  });
  const [queue, setQueue] = useState([]);
  const [recentPosts, setRecentPosts] = useState([]);
  const [stats, setStats] = useState({
    queuedCount: 0,
    publishedCount: 0,
    productsWithVideo: 0,
    totalActiveProducts: 0
  });
  const [newTime, setNewTime] = useState('20:00');
  const [queueCountInput, setQueueCountInput] = useState('4');
  const queueSectionRef = useRef(null);

  async function loadSocialbot() {
    setInlineError('');
    try {
      const res = await apiRequest('/api/admin/socialbot/config');
      setConfig(res.config);
      setOptions(res.options || {});
      setQueue(res.queue || []);
      setRecentPosts(res.recentPosts || []);
      setStats(res.stats || {});
    } catch (err) {
      const msg = err.status === 401 || err.status === 403
        ? 'Sua sessão expirou ou seu perfil não tem permissão para o Socialbot. Faça login novamente com a conta Administrador (Contateste@gmail.com).'
        : `Erro ao carregar Socialbot: ${err.message}`;
      setInlineError(msg);
      onNotify?.(msg);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSocialbot();
  }, []);

  function toggleArrayField(field, value) {
    setConfig((prev) => {
      const curr = Array.isArray(prev[field]) ? prev[field] : [];
      const exists = curr.includes(value);
      const next = exists ? curr.filter((x) => x !== value) : [...curr, value];
      return { ...prev, [field]: next };
    });
  }

  function handleAddSchedule() {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(newTime)) return;
    setConfig((prev) => {
      const curr = Array.isArray(prev.post_schedules) ? prev.post_schedules : [];
      if (curr.includes(newTime)) return prev;
      return { ...prev, post_schedules: [...curr, newTime].sort() };
    });
  }

  function handleRemoveSchedule(timeStr) {
    setConfig((prev) => ({
      ...prev,
      post_schedules: (prev.post_schedules || []).filter((t) => t !== timeStr)
    }));
  }

  async function handleSaveConfig(e) {
    e?.preventDefault();
    setSaving(true);
    setInlineError('');
    setInlineSuccess('');
    try {
      const res = await apiRequest('/api/admin/socialbot/config', {
        method: 'PUT',
        body: JSON.stringify(config)
      });
      setConfig(res.config);
      setInlineSuccess(res.message || 'Configurações do Socialbot salvas com sucesso!');
      onNotify?.(res.message || 'Configurações do Socialbot salvas!');
    } catch (err) {
      const msg = err.status === 401 || err.status === 403
        ? 'Sessão expirada ou sem permissão. Saia e entre novamente com Contateste@gmail.com.'
        : `Erro ao salvar Socialbot: ${err.message}`;
      setInlineError(msg);
      onNotify?.(msg);
    } finally {
      setSaving(false);
    }
  }

  async function handleGenerateQueue() {
    setGenerating(true);
    setInlineError('');
    setInlineSuccess('');
    try {
      // Envia config + count em uma única requisição atômica para nunca falhar por corrida/cache
      const res = await apiRequest('/api/admin/socialbot/generate-queue', {
        method: 'POST',
        body: JSON.stringify({
          count: Math.max(1, Number(queueCountInput) || 4),
          config
        })
      });

      const generatedList = Array.isArray(res.queue)
        ? res.queue
        : (Array.isArray(res.generated) ? res.generated : []);

      setQueue(generatedList);
      if (res.config) setConfig(res.config);
      if (res.stats) setStats(res.stats);

      const msg = res.message || `${generatedList.length} postagem(ns) geradas na fila do Socialbot!`;
      setInlineSuccess(msg);
      onNotify?.(msg);

      setTimeout(() => {
        queueSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 120);
    } catch (err) {
      const msg = err.status === 401 || err.status === 403
        ? 'Sua sessão expirou (ou houve reinício do servidor gratuito). Clique em Sair e entre novamente com Contateste@gmail.com / oquartodasideias.'
        : `Erro ao gerar fila: ${err.message}`;
      setInlineError(msg);
      onNotify?.(msg);
    } finally {
      setGenerating(false);
    }
  }

  async function handleDispatch(postId) {
    setDispatchingId(postId);
    setInlineError('');
    setInlineSuccess('');
    try {
      const res = await apiRequest(`/api/admin/socialbot/dispatch/${postId}`, {
        method: 'POST'
      });
      setInlineSuccess(res.message);
      onNotify?.(res.message);
      await loadSocialbot();
    } catch (err) {
      const msg = `Erro ao disparar post: ${err.message}`;
      setInlineError(msg);
      onNotify?.(msg);
    } finally {
      setDispatchingId(null);
    }
  }

  async function handleDeletePost(postId) {
    try {
      await apiRequest(`/api/admin/socialbot/posts/${postId}`, { method: 'DELETE' });
      setQueue((prev) => prev.filter((item) => item.id !== postId));
      setStats((prev) => ({ ...prev, queuedCount: Math.max(0, (prev.queuedCount || 1) - 1) }));
      onNotify?.('Post removido da fila do Socialbot.');
    } catch (err) {
      setInlineError(`Erro ao remover: ${err.message}`);
    }
  }

  if (loading) {
    return (
      <div className="py-12 text-center text-xs text-[#5A5D64]">
        Carregando Central de Comandos do Socialbot...
      </div>
    );
  }

  if (!config) {
    return (
      <div className="rounded-3xl border border-red-300 bg-red-50 p-6 text-center space-y-3">
        <AlertTriangle className="mx-auto h-8 w-8 text-red-700" />
        <p className="text-sm font-bold text-red-900">{inlineError || 'Não foi possível carregar o Socialbot.'}</p>
        <button
          type="button"
          onClick={loadSocialbot}
          className="rounded-full bg-[#5E3A22] px-5 py-2 text-xs font-bold text-white cursor-pointer"
        >
          Tentar novamente
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header do Socialbot em Aço Escovado & Madeira */}
      <div className="flex flex-col gap-4 rounded-3xl border border-[#C6BBAE] surface-wood-steel brushed-sheen p-6 shadow-xl text-[#FAF6F0] sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#DFB98B] text-[#2A1A10] shadow-lg">
            <Bot className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-white flex flex-wrap items-center gap-2">
              Central de Comandos do Socialbot
              <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase ${
                config.enabled
                  ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40'
                  : 'bg-white/10 text-[#D8D1C7] border border-white/20'
              }`}>
                {config.enabled ? 'Ativo' : 'Pausado'}
              </span>
            </h2>
            <p className="text-xs text-[#DED6CC]">
              Configure quantidade de posts, critérios de escolha dos pratos, horários, tipos e modelos (Feed, Stories e Reels).
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setConfig((prev) => ({ ...prev, enabled: !prev.enabled }))}
            className="rounded-full border border-[#DFB98B]/45 bg-white/10 px-4 py-2 text-xs font-bold text-[#FAF6F0] hover:bg-white/20 transition cursor-pointer"
          >
            {config.enabled ? '⏸️ Pausar Socialbot' : '▶️ Ativar Socialbot'}
          </button>

          <button
            type="button"
            onClick={handleSaveConfig}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#DFB98B] px-5 py-2 text-xs font-extrabold text-[#2A1A10] hover:bg-[#ECCBA2] transition shadow cursor-pointer disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? 'Salvando...' : 'Salvar Regras'}
          </button>
        </div>
      </div>

      {/* Alertas inline bem visíveis */}
      {inlineError && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-red-300 bg-red-50 p-4 text-xs font-semibold text-red-900">
          <AlertTriangle className="h-4 w-4 shrink-0 text-red-700 mt-0.5" />
          <span>{inlineError}</span>
        </div>
      )}
      {inlineSuccess && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-xs font-semibold text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700 mt-0.5" />
          <span>{inlineSuccess}</span>
        </div>
      )}

      {/* KPIs */}
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#CFCAC0] bg-[#FAF8F5] p-4 shadow-xs">
          <div className="text-[10px] font-bold uppercase text-[#6B6E75]">Ritmo Configurado</div>
          <div className="mt-1 font-mono text-lg font-extrabold text-[#6E4427]">
            {config.posts_per_day}/dia · {config.posts_per_week}/sem
          </div>
        </div>
        <div className="rounded-2xl border border-[#CFCAC0] bg-[#FAF8F5] p-4 shadow-xs">
          <div className="text-[10px] font-bold uppercase text-[#6B6E75]">Pratos com Vídeo (Reels)</div>
          <div className="mt-1 font-mono text-lg font-extrabold text-[#8B2942]">
            {stats.productsWithVideo} <span className="text-xs font-normal text-[#7A7D84]">de {stats.totalActiveProducts}</span>
          </div>
        </div>
        <div className="rounded-2xl border border-[#CFCAC0] bg-[#FAF8F5] p-4 shadow-xs">
          <div className="text-[10px] font-bold uppercase text-[#6B6E75]">Na Fila Programada</div>
          <div className="mt-1 font-mono text-lg font-extrabold text-[#2A2018]">
            {queue.length} posts
          </div>
        </div>
        <div className="rounded-2xl border border-[#CFCAC0] bg-[#FAF8F5] p-4 shadow-xs">
          <div className="text-[10px] font-bold uppercase text-[#6B6E75]">Já Executados</div>
          <div className="mt-1 font-mono text-lg font-extrabold text-[#2B593F]">
            {recentPosts.length} posts
          </div>
        </div>
      </div>

      {/* BARRA DE COMANDOS INSTANTÂNEOS + FILA PROGRAMADA (LOGO NO TOPO PARA FEEDBACK IMEDIATO!) */}
      <div
        ref={queueSectionRef}
        className="rounded-3xl border border-[#C6BBAE] bg-[#FAF8F5] p-6 space-y-5 shadow-md"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#E0DBD1] pb-4">
          <div>
            <h3 className="font-display text-lg font-bold text-[#2A2018] flex items-center gap-2">
              <Zap className="h-5 w-5 text-[#7A5130]" />
              Fila Inteligente & Execução do Socialbot
            </h3>
            <p className="text-xs text-[#5A5D64] mt-0.5">
              Clique em <strong>"Gerar Fila Automática"</strong> para planejar os posts segundo as regras abaixo e publique com 1 clique.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-full border border-[#CBC5BA] bg-[#F2EFE9] px-3 py-1.5 text-xs">
              <span className="text-[#5A5D64]">Gerar</span>
              <input
                type="number"
                min="1"
                max="14"
                value={queueCountInput}
                onChange={(e) => setQueueCountInput(e.target.value)}
                className="w-10 bg-transparent text-center font-mono font-bold text-[#2A2018] focus:outline-none"
              />
              <span className="text-[#5A5D64]">posts</span>
            </div>

            <button
              type="button"
              onClick={handleGenerateQueue}
              disabled={generating}
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#5E3A22] to-[#3F2616] px-5 py-2 text-xs font-extrabold text-white hover:from-[#6F4529] hover:to-[#4B2E1B] transition shadow cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${generating ? 'animate-spin' : ''}`} />
              {generating ? 'Gerando Fila...' : 'Gerar Fila Automática'}
            </button>

            <button
              type="button"
              onClick={() => handleDispatch('next')}
              disabled={dispatchingId === 'next'}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#8B5A2B] bg-[#EFE7DC] px-5 py-2 text-xs font-extrabold text-[#5E3A22] hover:bg-[#5E3A22] hover:text-white transition shadow-xs cursor-pointer disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              {dispatchingId === 'next' ? 'Disparando...' : 'Disparar Próximo Agora'}
            </button>
          </div>
        </div>

        {queue.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#C8C3B8] bg-[#F4F1EB] p-8 text-center space-y-2">
            <Bot className="mx-auto h-9 w-9 text-[#8C6239]" />
            <p className="text-sm font-bold text-[#2A2018]">Fila do Socialbot pronta para gerar</p>
            <p className="text-xs text-[#5E6168]">
              Ajuste seus critérios abaixo (ou use os padrões) e clique em <strong>"Gerar Fila Automática"</strong>.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {queue.map((item) => {
              const badge = FORMAT_BADGES[item.format] || FORMAT_BADGES.feed_post;
              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#D4CEC3] bg-white p-4 shadow-xs space-y-3"
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-black ${badge.classes}`}>
                        {badge.label}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-[#6E4427]">
                        <Calendar className="h-3 w-3" />
                        {item.scheduled_for || 'Agendado'}
                      </span>
                    </div>

                    <div className="flex gap-3">
                      {item.media_type === 'video' ? (
                        <div className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-xl border border-[#D9A7B3] bg-[#F7E7EB] text-[#8B2942]">
                          <Film className="h-6 w-6" />
                          <span className="mt-1 text-[9px] font-black uppercase">VÍDEO MP4</span>
                        </div>
                      ) : (
                        <img
                          src={item.media_url}
                          alt={item.product_name || 'Post'}
                          className="h-20 w-20 shrink-0 rounded-xl object-cover border border-[#E2DDD4]"
                        />
                      )}

                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-extrabold text-[#2A2018] truncate">
                          {item.product_name || `Post #${item.id}`}
                        </div>
                        <div className="text-[10px] text-[#6B6E75] mt-0.5">
                          Tipo: <strong className="text-[#45484F]">{item.post_type}</strong>
                        </div>
                        <p className="mt-1.5 text-[11px] text-[#4E5158] line-clamp-3 whitespace-pre-line">
                          {item.caption}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-[#E8E4DC] pt-3">
                    <button
                      type="button"
                      onClick={() => handleDispatch(item.id)}
                      disabled={dispatchingId === item.id}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#5E3A22] py-2 text-xs font-bold text-white hover:bg-[#6F4529] transition cursor-pointer disabled:opacity-50"
                    >
                      <Play className="h-3.5 w-3.5" />
                      {dispatchingId === item.id ? 'Publicando...' : 'Publicar Agora'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePost(item.id)}
                      className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-red-700 hover:bg-red-100 transition cursor-pointer"
                      title="Remover da fila"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 4 Blocos de Configuração do Socialbot */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* BLOCO 1 */}
        <div className="rounded-3xl border border-[#CFCAC0] bg-[#FAF8F5] p-6 space-y-5 shadow-sm">
          <h3 className="font-display text-base font-bold text-[#2A2018] flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#7A5130]" />
            1. Quantidade de Posts & Horários
          </h3>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-[11px] font-bold uppercase text-[#5A5D64]">Posts por Dia</label>
              <input
                type="number"
                min="1"
                max="10"
                value={config.posts_per_day}
                onChange={(e) => setConfig((prev) => ({ ...prev, posts_per_day: Number(e.target.value) || 1 }))}
                className="mt-1 w-full rounded-xl border border-[#CBC5BA] bg-white px-3.5 py-2 text-sm font-mono font-bold text-[#26272B] focus:border-[#7A5130] focus:outline-none"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase text-[#5A5D64]">Limite Semanal</label>
              <input
                type="number"
                min="1"
                max="70"
                value={config.posts_per_week}
                onChange={(e) => setConfig((prev) => ({ ...prev, posts_per_week: Number(e.target.value) || 7 }))}
                className="mt-1 w-full rounded-xl border border-[#CBC5BA] bg-white px-3.5 py-2 text-sm font-mono font-bold text-[#26272B] focus:border-[#7A5130] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-bold uppercase text-[#5A5D64]">Dias Ativos</label>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {(options.weekdays || []).map((day) => {
                const active = (config.active_days || []).includes(day.id);
                return (
                  <button
                    key={day.id}
                    type="button"
                    onClick={() => toggleArrayField('active_days', day.id)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                      active
                        ? 'bg-[#5E3A22] text-white shadow-xs'
                        : 'border border-[#CFCAC0] bg-white text-[#5A5D64] hover:bg-[#EFECE6]'
                    }`}
                  >
                    {day.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="text-[11px] font-bold uppercase text-[#5A5D64]">Horários Programados</label>
            <div className="mt-2 flex flex-wrap gap-2">
              {(config.post_schedules || []).map((hhmm) => (
                <span
                  key={hhmm}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#D5BCA0] bg-[#EFE7DC] px-3 py-1 font-mono text-xs font-bold text-[#6E4427]"
                >
                  <Clock className="h-3 w-3" />
                  {hhmm}
                  <button
                    type="button"
                    onClick={() => handleRemoveSchedule(hhmm)}
                    className="ml-0.5 text-[#8B5A2B] hover:text-[#2A1A10] cursor-pointer"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>

            <div className="mt-3 flex gap-2">
              <input
                type="time"
                value={newTime}
                onChange={(e) => setNewTime(e.target.value)}
                className="rounded-xl border border-[#CBC5BA] bg-white px-3 py-1.5 font-mono text-xs text-[#26272B] focus:border-[#7A5130] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddSchedule}
                className="inline-flex items-center gap-1 rounded-xl border border-[#C6C0B5] bg-[#EFECE6] px-3.5 py-1.5 text-xs font-bold text-[#3C3E44] hover:bg-[#E4E0D8] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Adicionar Horário
              </button>
            </div>
          </div>
        </div>

        {/* BLOCO 2 */}
        <div className="rounded-3xl border border-[#CFCAC0] bg-[#FAF8F5] p-6 space-y-5 shadow-sm">
          <h3 className="font-display text-base font-bold text-[#2A2018] flex items-center gap-2">
            <Sliders className="h-4 w-4 text-[#7A5130]" />
            2. Critérios de Seleção de Produtos
          </h3>

          <div>
            <label className="text-[11px] font-bold uppercase text-[#5A5D64]">Regra Principal de Escolha</label>
            <select
              value={config.selection_criteria}
              onChange={(e) => setConfig((prev) => ({ ...prev, selection_criteria: e.target.value }))}
              className="mt-1.5 w-full rounded-xl border border-[#CBC5BA] bg-white px-3.5 py-2.5 text-xs font-bold text-[#26272B] focus:border-[#7A5130] focus:outline-none"
            >
              {(options.criteria || []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label} — {c.description}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[11px] font-bold uppercase text-[#5A5D64]">
              Evitar repetir o mesmo prato por (dias)
            </label>
            <input
              type="number"
              min="0"
              max="60"
              value={config.min_days_between_repeat}
              onChange={(e) => setConfig((prev) => ({ ...prev, min_days_between_repeat: Number(e.target.value) || 0 }))}
              className="mt-1 w-full rounded-xl border border-[#CBC5BA] bg-white px-3.5 py-2 text-xs font-mono font-bold text-[#26272B] focus:border-[#7A5130] focus:outline-none"
            />
          </div>

          <div>
            <label className="text-[11px] font-bold uppercase text-[#5A5D64]">
              Categorias Permitidas <span className="font-normal text-[#7A7D84]">(nenhuma = todo o cardápio)</span>
            </label>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {categories.map((cat) => {
                const selected = (config.allowed_categories || []).includes(cat.slug);
                return (
                  <button
                    key={cat.slug}
                    type="button"
                    onClick={() => toggleArrayField('allowed_categories', cat.slug)}
                    className={`rounded-full px-3 py-1 text-[11px] font-bold transition cursor-pointer ${
                      selected
                        ? 'bg-[#5E3A22] text-white'
                        : 'border border-[#CFCAC0] bg-white text-[#4E5158] hover:bg-[#EFECE6]'
                    }`}
                  >
                    {cat.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* BLOCO 3 */}
        <div className="rounded-3xl border border-[#CFCAC0] bg-[#FAF8F5] p-6 space-y-5 shadow-sm">
          <h3 className="font-display text-base font-bold text-[#2A2018] flex items-center gap-2">
            <Film className="h-4 w-4 text-[#8B2942]" />
            3. Modelos Preferidos (Posts, Stories & Reels)
          </h3>

          <div className="grid gap-2.5 sm:grid-cols-2">
            {(options.formats || []).map((fmt) => {
              const active = (config.preferred_formats || []).includes(fmt.id);
              return (
                <button
                  key={fmt.id}
                  type="button"
                  onClick={() => toggleArrayField('preferred_formats', fmt.id)}
                  className={`rounded-2xl border p-3 text-left transition cursor-pointer ${
                    active
                      ? 'border-[#6E4427] bg-[#EFE7DC] text-[#2A2018]'
                      : 'border-[#D5CFC4] bg-white text-[#5A5D64] hover:bg-[#F4F1EB]'
                  }`}
                >
                  <div className="text-xs font-extrabold flex items-center justify-between">
                    <span>{fmt.label}</span>
                    {active && <CheckCircle2 className="h-4 w-4 text-[#6E4427]" />}
                  </div>
                  <p className="mt-1 text-[10px] text-[#666970] leading-snug">{fmt.description}</p>
                </button>
              );
            })}
          </div>

          <label className="flex items-start gap-3 rounded-2xl border border-[#D9A7B3] bg-[#F7E7EB]/65 p-3.5 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(config.auto_reels_when_video)}
              onChange={(e) => setConfig((prev) => ({ ...prev, auto_reels_when_video: e.target.checked }))}
              className="mt-0.5 accent-[#8B2942]"
            />
            <div className="text-xs">
              <div className="font-extrabold text-[#752037]">
                🎬 Priorizar REELS automaticamente quando o produto tiver vídeo
              </div>
              <p className="text-[11px] text-[#6B3A47] mt-0.5">
                Pratos com vídeo cadastrado viram Reels automaticamente; pratos só com foto seguem Feed ou Stories.
              </p>
            </div>
          </label>

          <div>
            <label className="text-[11px] font-bold uppercase text-[#5A5D64]">Redes de Destino</label>
            <div className="mt-2 flex gap-3">
              {['instagram', 'facebook'].map((plat) => {
                const active = (config.platforms || []).includes(plat);
                return (
                  <button
                    key={plat}
                    type="button"
                    onClick={() => toggleArrayField('platforms', plat)}
                    className={`rounded-full px-4 py-1.5 text-xs font-bold capitalize transition cursor-pointer ${
                      active ? 'bg-[#5E3A22] text-white' : 'border border-[#CFCAC0] bg-white text-[#5A5D64]'
                    }`}
                  >
                    {plat}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* BLOCO 4 */}
        <div className="rounded-3xl border border-[#CFCAC0] bg-[#FAF8F5] p-6 space-y-5 shadow-sm">
          <h3 className="font-display text-base font-bold text-[#2A2018] flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#7A5130]" />
            4. Tipos de Post, Tom de Voz & CTA
          </h3>

          <div>
            <label className="text-[11px] font-bold uppercase text-[#5A5D64]">Tipos de Conteúdo no Rodízio</label>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {(options.postTypes || []).map((pt) => {
                const active = (config.post_types || []).includes(pt.id);
                return (
                  <button
                    key={pt.id}
                    type="button"
                    onClick={() => toggleArrayField('post_types', pt.id)}
                    className={`rounded-xl border p-2.5 text-left transition cursor-pointer ${
                      active
                        ? 'border-[#6E4427] bg-[#EFE7DC] text-[#2A2018]'
                        : 'border-[#D5CFC4] bg-white text-[#5A5D64] hover:bg-[#F4F1EB]'
                    }`}
                  >
                    <div className="text-xs font-bold">{pt.label}</div>
                    <div className="text-[10px] text-[#666970] mt-0.5 line-clamp-1">{pt.description}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-[11px] font-bold uppercase text-[#5A5D64]">Tom de Voz</label>
              <select
                value={config.tone_of_voice}
                onChange={(e) => setConfig((prev) => ({ ...prev, tone_of_voice: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs text-[#26272B] focus:outline-none"
              >
                {(options.tones || []).map((t) => (
                  <option key={t.id} value={t.id}>{t.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase text-[#5A5D64]">Hashtags Padrão</label>
              <input
                type="text"
                value={config.default_hashtags}
                onChange={(e) => setConfig((prev) => ({ ...prev, default_hashtags: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs text-[#26272B] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-bold uppercase text-[#5A5D64]">Chamada para Ação (CTA)</label>
            <input
              type="text"
              value={config.cta_text}
              onChange={(e) => setConfig((prev) => ({ ...prev, cta_text: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-[#CBC5BA] bg-white px-3 py-2 text-xs text-[#26272B] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Histórico de Posts já Disparados pelo Socialbot */}
      {recentPosts.length > 0 && (
        <div className="rounded-3xl border border-[#CFCAC0] bg-[#FAF8F5] p-6 space-y-3 shadow-sm">
          <h4 className="font-display text-sm font-bold text-[#2A2018]">
            Histórico de Publicações Executadas ({recentPosts.length})
          </h4>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {recentPosts.slice(0, 6).map((rp) => {
              const badge = FORMAT_BADGES[rp.format] || FORMAT_BADGES.feed_post;
              return (
                <div key={rp.id} className="flex items-center gap-3 rounded-2xl border border-[#DFD9CE] bg-white p-3 text-xs">
                  <span className={`rounded-full border px-2 py-0.5 text-[9px] font-black shrink-0 ${badge.classes}`}>
                    {badge.label}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-[#2A2018] truncate">{rp.product_name || rp.caption}</div>
                    <div className="text-[10px] text-[#6B6E75]">
                      Status: <strong className="text-[#2B593F]">{rp.status}</strong> • {new Date(rp.created_at).toLocaleString('pt-BR')}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Referência n8n */}
      <div className="rounded-2xl border border-[#CFCAC0] bg-[#F2EFE9] p-4 text-[11px] text-[#555860] space-y-1">
        <div className="font-bold text-[#6E4427]">🔌 Integração Direta com Workflow Socialbot (n8n):</div>
        <div>• Ler regras configuradas no site: <code className="text-[#2A2018] font-semibold">GET /api/integrations/n8n/socialbot-config</code></div>
        <div>• Obter próximo post/story/reels pronto: <code className="text-[#2A2018] font-semibold">POST /api/integrations/n8n/socialbot-next-post</code></div>
        <div className="text-[10px] text-[#7A7D84]">Header obrigatório: <code>x-n8n-secret</code></div>
      </div>
    </div>
  );
}
