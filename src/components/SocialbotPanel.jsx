import React, { useEffect, useState } from 'react';
import {
  Bot,
  Calendar,
  CheckCircle2,
  Clock,
  Film,
  Flame,
  Image as ImageIcon,
  Layers,
  Play,
  Plus,
  RefreshCw,
  Save,
  Send,
  Sliders,
  Smartphone,
  Sparkles,
  Trash2,
  Zap
} from 'lucide-react';
import { apiRequest } from '../lib/api.js';

const FORMAT_BADGES = {
  reels: { label: '🎬 REELS (VÍDEO)', classes: 'bg-pink-500/20 border-pink-500/40 text-pink-300' },
  story: { label: '📲 STORY (9:16)', classes: 'bg-purple-500/20 border-purple-500/40 text-purple-300' },
  carousel: { label: '📚 CARROSSEL', classes: 'bg-blue-500/20 border-blue-500/40 text-blue-300' },
  feed_post: { label: '🖼️ POST FEED', classes: 'bg-amber-400/20 border-amber-400/40 text-amber-300' }
};

export function SocialbotPanel({ categories = [], onNotify }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [dispatchingId, setDispatchingId] = useState(null);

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

  async function loadSocialbot() {
    try {
      const res = await apiRequest('/api/admin/socialbot/config');
      setConfig(res.config);
      setOptions(res.options || {});
      setQueue(res.queue || []);
      setRecentPosts(res.recentPosts || []);
      setStats(res.stats || {});
    } catch (err) {
      onNotify?.('Erro ao carregar Socialbot: ' + err.message);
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
    try {
      const res = await apiRequest('/api/admin/socialbot/config', {
        method: 'PUT',
        body: JSON.stringify(config)
      });
      setConfig(res.config);
      onNotify?.(res.message || 'Configurações do Socialbot salvas!');
    } catch (err) {
      onNotify?.('Erro ao salvar Socialbot: ' + err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleGenerateQueue() {
    setGenerating(true);
    try {
      // Salva primeiro as regras atuais para garantir que a fila use o que está na tela
      await apiRequest('/api/admin/socialbot/config', {
        method: 'PUT',
        body: JSON.stringify(config)
      });
      const res = await apiRequest('/api/admin/socialbot/generate-queue', {
        method: 'POST',
        body: JSON.stringify({ count: Number(queueCountInput) || 4 })
      });
      onNotify?.(res.message);
      await loadSocialbot();
    } catch (err) {
      onNotify?.('Erro ao gerar fila: ' + err.message);
    } finally {
      setGenerating(false);
    }
  }

  async function handleDispatch(postId) {
    setDispatchingId(postId);
    try {
      const res = await apiRequest(`/api/admin/socialbot/dispatch/${postId}`, {
        method: 'POST'
      });
      onNotify?.(res.message);
      await loadSocialbot();
    } catch (err) {
      onNotify?.('Erro ao disparar post: ' + err.message);
    } finally {
      setDispatchingId(null);
    }
  }

  async function handleDeletePost(postId) {
    try {
      await apiRequest(`/api/admin/socialbot/posts/${postId}`, { method: 'DELETE' });
      onNotify?.('Post removido da fila do Socialbot.');
      await loadSocialbot();
    } catch (err) {
      onNotify?.('Erro ao remover: ' + err.message);
    }
  }

  if (loading || !config) {
    return (
      <div className="py-12 text-center text-xs text-zinc-400">
        Carregando Central de Comandos do Socialbot...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header do Socialbot com Interruptor Geral */}
      <div className="flex flex-col gap-4 rounded-3xl border border-amber-400/30 bg-gradient-to-r from-zinc-900 via-zinc-900 to-amber-950/30 p-6 shadow-2xl sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-400 text-zinc-950 shadow-lg">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-extrabold text-white flex items-center gap-2">
                Central de Comandos do Socialbot
                <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase ${
                  config.enabled ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-zinc-800 text-zinc-400 border border-white/10'
                }`}>
                  {config.enabled ? 'Ativo' : 'Pausado'}
                </span>
              </h2>
              <p className="text-xs text-zinc-400">
                Automatize postagens no Instagram e Facebook definindo quantidade, critérios de seleção de pratos, horários, tipos de post e formatos (Feed, Stories e Reels).
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setConfig((prev) => ({ ...prev, enabled: !prev.enabled }))}
            className={`rounded-full px-4 py-2 text-xs font-extrabold transition cursor-pointer ${
              config.enabled
                ? 'border border-amber-400/40 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
                : 'bg-emerald-500 text-zinc-950 hover:bg-emerald-400'
            }`}
          >
            {config.enabled ? '⏸️ Pausar Socialbot' : '▶️ Ativar Socialbot'}
          </button>

          <button
            type="button"
            onClick={handleSaveConfig}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-5 py-2 text-xs font-black text-zinc-950 hover:bg-amber-300 transition shadow-lg cursor-pointer disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? 'Salvando...' : 'Salvar Regras'}
          </button>
        </div>
      </div>

      {/* Resumo de Métricas do Socialbot */}
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-white/10 bg-zinc-900/70 p-4">
          <div className="text-[10px] font-bold uppercase text-zinc-400">Ritmo Configurado</div>
          <div className="mt-1 font-mono text-lg font-extrabold text-amber-400">
            {config.posts_per_day}/dia · {config.posts_per_week}/sem
          </div>
        </div>
        <div className="rounded-2xl border border-white/10 bg-zinc-900/70 p-4">
          <div className="text-[10px] font-bold uppercase text-zinc-400">Pratos com Vídeo (Reels)</div>
          <div className="mt-1 font-mono text-lg font-extrabold text-pink-400">
            {stats.productsWithVideo} <span className="text-xs font-normal text-zinc-500">de {stats.totalActiveProducts}</span>
          </div>
        </div>
        <div className="rounded-2xl border border-white/10 bg-zinc-900/70 p-4">
          <div className="text-[10px] font-bold uppercase text-zinc-400">Na Fila Programada</div>
          <div className="mt-1 font-mono text-lg font-extrabold text-white">
            {stats.queuedCount} posts
          </div>
        </div>
        <div className="rounded-2xl border border-white/10 bg-zinc-900/70 p-4">
          <div className="text-[10px] font-bold uppercase text-zinc-400">Já Executados</div>
          <div className="mt-1 font-mono text-lg font-extrabold text-emerald-400">
            {stats.publishedCount} posts
          </div>
        </div>
      </div>

      {/* Grade de Configurações (4 Blocos) */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* BLOCO 1: QUANTIDADE DE POSTS & HORÁRIOS */}
        <div className="rounded-3xl border border-white/15 bg-zinc-900/80 p-6 space-y-5 shadow-xl">
          <h3 className="font-display text-base font-extrabold text-white flex items-center gap-2">
            <Clock className="h-4 w-4 text-amber-400" />
            1. Quantidade de Posts & Horários
          </h3>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-[11px] font-bold uppercase text-zinc-400">
                Posts por Dia
              </label>
              <input
                type="number"
                min="1"
                max="10"
                value={config.posts_per_day}
                onChange={(e) => setConfig((prev) => ({ ...prev, posts_per_day: Number(e.target.value) || 1 }))}
                className="mt-1 w-full rounded-xl border border-white/15 bg-zinc-800 px-3.5 py-2 text-sm font-mono font-bold text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase text-zinc-400">
                Limite Semanal de Posts
              </label>
              <input
                type="number"
                min="1"
                max="70"
                value={config.posts_per_week}
                onChange={(e) => setConfig((prev) => ({ ...prev, posts_per_week: Number(e.target.value) || 7 }))}
                className="mt-1 w-full rounded-xl border border-white/15 bg-zinc-800 px-3.5 py-2 text-sm font-mono font-bold text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>

          {/* Dias da Semana */}
          <div>
            <label className="text-[11px] font-bold uppercase text-zinc-400">
              Dias Ativos para Publicação
            </label>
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
                        ? 'bg-amber-400 text-zinc-950 shadow'
                        : 'border border-white/10 bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
                    }`}
                  >
                    {day.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Horários Programados */}
          <div>
            <label className="text-[11px] font-bold uppercase text-zinc-400">
              Horários Programados (Picos de Fome / Engajamento)
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {(config.post_schedules || []).map((hhmm) => (
                <span
                  key={hhmm}
                  className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/15 px-3 py-1 font-mono text-xs font-bold text-amber-300"
                >
                  <Clock className="h-3 w-3" />
                  {hhmm}
                  <button
                    type="button"
                    onClick={() => handleRemoveSchedule(hhmm)}
                    className="ml-0.5 text-amber-200 hover:text-white cursor-pointer"
                    title="Remover horário"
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
                className="rounded-xl border border-white/15 bg-zinc-800 px-3 py-1.5 font-mono text-xs text-white focus:border-amber-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddSchedule}
                className="inline-flex items-center gap-1 rounded-xl border border-white/20 bg-zinc-800 px-3.5 py-1.5 text-xs font-bold text-zinc-200 hover:bg-zinc-700 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Adicionar Horário
              </button>
            </div>
          </div>
        </div>

        {/* BLOCO 2: CRITÉRIOS DE SELEÇÃO DE PRODUTOS */}
        <div className="rounded-3xl border border-white/15 bg-zinc-900/80 p-6 space-y-5 shadow-xl">
          <h3 className="font-display text-base font-extrabold text-white flex items-center gap-2">
            <Sliders className="h-4 w-4 text-amber-400" />
            2. Critérios de Seleção de Produtos
          </h3>

          <div>
            <label className="text-[11px] font-bold uppercase text-zinc-400">
              Regra Principal de Escolha do Prato
            </label>
            <select
              value={config.selection_criteria}
              onChange={(e) => setConfig((prev) => ({ ...prev, selection_criteria: e.target.value }))}
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-zinc-800 px-3.5 py-2.5 text-xs font-bold text-white focus:border-amber-400 focus:outline-none"
            >
              {(options.criteria || []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label} — {c.description}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[11px] font-bold uppercase text-zinc-400">
              Evitar repetir o mesmo prato por (dias)
            </label>
            <input
              type="number"
              min="0"
              max="60"
              value={config.min_days_between_repeat}
              onChange={(e) => setConfig((prev) => ({ ...prev, min_days_between_repeat: Number(e.target.value) || 0 }))}
              className="mt-1 w-full rounded-xl border border-white/15 bg-zinc-800 px-3.5 py-2 text-xs font-mono font-bold text-white focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="text-[11px] font-bold uppercase text-zinc-400">
              Categorias Permitidas <span className="font-normal text-zinc-500">(nenhuma marcada = todo o cardápio)</span>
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
                        ? 'bg-amber-400 text-zinc-950'
                        : 'border border-white/15 bg-zinc-800/80 text-zinc-300 hover:bg-zinc-700'
                    }`}
                  >
                    {cat.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* BLOCO 3: MODELOS DE POSTAGENS PREFERIDOS (FEED, STORIES, REELS) */}
        <div className="rounded-3xl border border-white/15 bg-zinc-900/80 p-6 space-y-5 shadow-xl">
          <h3 className="font-display text-base font-extrabold text-white flex items-center gap-2">
            <Film className="h-4 w-4 text-pink-400" />
            3. Modelos de Postagens Preferidos (Posts, Stories & Reels)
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
                      ? 'border-amber-400 bg-amber-400/15 text-white'
                      : 'border-white/10 bg-zinc-800/50 text-zinc-400 hover:bg-zinc-800'
                  }`}
                >
                  <div className="text-xs font-extrabold flex items-center justify-between">
                    <span>{fmt.label}</span>
                    {active && <CheckCircle2 className="h-4 w-4 text-amber-400" />}
                  </div>
                  <p className="mt-1 text-[10px] text-zinc-400 leading-snug">{fmt.description}</p>
                </button>
              );
            })}
          </div>

          {/* Toggle Regra Especial de Vídeo -> Reels */}
          <label className="flex items-start gap-3 rounded-2xl border border-pink-500/30 bg-pink-500/10 p-3.5 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(config.auto_reels_when_video)}
              onChange={(e) => setConfig((prev) => ({ ...prev, auto_reels_when_video: e.target.checked }))}
              className="mt-0.5 rounded text-pink-500 focus:ring-0"
            />
            <div className="text-xs">
              <div className="font-extrabold text-pink-200">
                🎬 Priorizar REELS automaticamente quando o produto tiver vídeo
              </div>
              <p className="text-[11px] text-pink-200/80 mt-0.5">
                Sempre que o prato selecionado possuir URL de vídeo cadastrada no cardápio, o Socialbot gera um Reels em vídeo automaticamente; caso só tenha fotos, usa Feed ou Stories.
              </p>
            </div>
          </label>

          {/* Plataformas */}
          <div>
            <label className="text-[11px] font-bold uppercase text-zinc-400">Redes de Destino</label>
            <div className="mt-2 flex gap-3">
              {['instagram', 'facebook'].map((plat) => {
                const active = (config.platforms || []).includes(plat);
                return (
                  <button
                    key={plat}
                    type="button"
                    onClick={() => toggleArrayField('platforms', plat)}
                    className={`rounded-full px-4 py-1.5 text-xs font-bold capitalize transition cursor-pointer ${
                      active ? 'bg-gradient-to-r from-pink-600 to-purple-600 text-white' : 'border border-white/15 bg-zinc-800 text-zinc-400'
                    }`}
                  >
                    {plat}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* BLOCO 4: TIPOS DE POST & TOM DE VOZ */}
        <div className="rounded-3xl border border-white/15 bg-zinc-900/80 p-6 space-y-5 shadow-xl">
          <h3 className="font-display text-base font-extrabold text-white flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-amber-400" />
            4. Tipos de Post, Copy & Chamada para Ação
          </h3>

          <div>
            <label className="text-[11px] font-bold uppercase text-zinc-400">
              Tipos de Conteúdo no Rodízio
            </label>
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
                        ? 'border-amber-400 bg-amber-400/15 text-white'
                        : 'border-white/10 bg-zinc-800/50 text-zinc-400 hover:bg-zinc-800'
                    }`}
                  >
                    <div className="text-xs font-bold">{pt.label}</div>
                    <div className="text-[10px] text-zinc-400 mt-0.5 line-clamp-1">{pt.description}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-[11px] font-bold uppercase text-zinc-400">Tom de Voz</label>
              <select
                value={config.tone_of_voice}
                onChange={(e) => setConfig((prev) => ({ ...prev, tone_of_voice: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-white/15 bg-zinc-800 px-3 py-2 text-xs text-white focus:outline-none"
              >
                {(options.tones || []).map((t) => (
                  <option key={t.id} value={t.id}>{t.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase text-zinc-400">Hashtags Padrão</label>
              <input
                type="text"
                value={config.default_hashtags}
                onChange={(e) => setConfig((prev) => ({ ...prev, default_hashtags: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-white/15 bg-zinc-800 px-3 py-2 text-xs text-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-bold uppercase text-zinc-400">Chamada para Ação (CTA)</label>
            <input
              type="text"
              value={config.cta_text}
              onChange={(e) => setConfig((prev) => ({ ...prev, cta_text: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-white/15 bg-zinc-800 px-3 py-2 text-xs text-white focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* BARRA DE COMANDOS INSTANTÂNEOS + FILA PROGRAMADA */}
      <div className="rounded-3xl border border-white/15 bg-zinc-900/90 p-6 space-y-5 shadow-2xl">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-white/10 pb-4">
          <div>
            <h3 className="font-display text-lg font-extrabold text-white flex items-center gap-2">
              <Zap className="h-5 w-5 text-amber-400" />
              Fila Inteligente & Comandos de Execução do Socialbot
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Gere a programação de posts usando suas regras acima e dispare qualquer publicação com 1 clique.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-full border border-white/15 bg-zinc-800 px-3 py-1.5 text-xs">
              <span className="text-zinc-400">Gerar</span>
              <input
                type="number"
                min="1"
                max="14"
                value={queueCountInput}
                onChange={(e) => setQueueCountInput(e.target.value)}
                className="w-10 bg-transparent text-center font-mono font-bold text-white focus:outline-none"
              />
              <span className="text-zinc-400">posts</span>
            </div>

            <button
              type="button"
              onClick={handleGenerateQueue}
              disabled={generating}
              className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-5 py-2 text-xs font-black text-zinc-950 hover:bg-amber-300 transition shadow-lg cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${generating ? 'animate-spin' : ''}`} />
              {generating ? 'Gerando Fila...' : 'Gerar Fila Automática'}
            </button>

            <button
              type="button"
              onClick={() => handleDispatch('next')}
              disabled={dispatchingId === 'next'}
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-pink-600 to-purple-600 px-5 py-2 text-xs font-black text-white hover:opacity-90 transition shadow-lg cursor-pointer disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              {dispatchingId === 'next' ? 'Disparando...' : 'Disparar Próximo Agora'}
            </button>
          </div>
        </div>

        {/* Lista da Fila Programada */}
        {queue.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/15 bg-zinc-950/50 p-10 text-center space-y-2">
            <Bot className="mx-auto h-10 w-10 text-zinc-600" />
            <p className="text-sm font-bold text-zinc-300">Fila do Socialbot vazia</p>
            <p className="text-xs text-zinc-500">
              Clique em <strong>"Gerar Fila Automática"</strong> acima para o Socialbot selecionar os pratos do cardápio conforme seus critérios, horários e detectar vídeos para Reels!
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {queue.map((item) => {
              const badge = FORMAT_BADGES[item.format] || FORMAT_BADGES.feed_post;
              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between rounded-2xl border border-white/15 bg-zinc-950/80 p-4 space-y-3"
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-black ${badge.classes}`}>
                        {badge.label}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-amber-300">
                        <Calendar className="h-3 w-3" />
                        {item.scheduled_for || 'Agendado'}
                      </span>
                    </div>

                    <div className="flex gap-3">
                      {item.media_type === 'video' ? (
                        <div className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-xl border border-pink-500/30 bg-pink-950/30 text-pink-300">
                          <Film className="h-6 w-6" />
                          <span className="mt-1 text-[9px] font-black uppercase">VÍDEO MP4</span>
                        </div>
                      ) : (
                        <img
                          src={item.media_url}
                          alt={item.product_name || 'Post'}
                          className="h-20 w-20 shrink-0 rounded-xl object-cover border border-white/10"
                        />
                      )}

                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-extrabold text-white truncate">
                          {item.product_name || `Post #${item.id}`}
                        </div>
                        <div className="text-[10px] text-zinc-400 mt-0.5">
                          Tipo: <strong className="text-zinc-200">{item.post_type}</strong>
                        </div>
                        <p className="mt-1.5 text-[11px] text-zinc-300 line-clamp-3 whitespace-pre-line">
                          {item.caption}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-3">
                    <button
                      type="button"
                      onClick={() => handleDispatch(item.id)}
                      disabled={dispatchingId === item.id}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-400 py-2 text-xs font-black text-zinc-950 hover:bg-amber-300 transition cursor-pointer disabled:opacity-50"
                    >
                      <Play className="h-3.5 w-3.5" />
                      {dispatchingId === item.id ? 'Publicando...' : 'Publicar Agora'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePost(item.id)}
                      className="rounded-xl border border-red-500/30 bg-red-950/30 px-3 py-2 text-red-300 hover:bg-red-900/50 transition cursor-pointer"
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

        {/* Referência de Integração Direta n8n */}
        <div className="rounded-2xl border border-white/10 bg-zinc-950/60 p-4 text-[11px] text-zinc-400 space-y-1">
          <div className="font-bold text-amber-400">🔌 Integração Automática com Workflow Socialbot (n8n):</div>
          <div>• Ler regras configuradas pelo cliente: <code className="text-zinc-200">GET /api/integrations/n8n/socialbot-config</code></div>
          <div>• Obter próximo post/story/reels pronto para publicar: <code className="text-zinc-200">POST /api/integrations/n8n/socialbot-next-post</code></div>
          <div className="text-[10px] text-zinc-500">Header obrigatório: <code>x-n8n-secret</code></div>
        </div>
      </div>
    </div>
  );
}
