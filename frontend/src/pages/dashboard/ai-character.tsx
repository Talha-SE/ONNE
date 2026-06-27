import { useCallback, useEffect, useState } from 'react';
import Head from 'next/head';
import DashboardLayout from '@/components/DashboardLayout';
import LoadingScreen from '@/components/LoadingScreen';
import { fetchAICharacterSettings, updateAICharacterSettings, fetchGuildChannels } from '@/utils/api';
import { Bot, Brain, Hash, Info, MessageCircle, Save, ShieldCheck, Sparkles, Wand2, BarChart3, AlertTriangle, ExternalLink } from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'react-hot-toast';

type CharacterSettings = {
  enabled: boolean;
  characterName: string;
  personality: string;
  tone: 'friendly' | 'professional' | 'energetic' | 'calm' | 'witty' | 'empathetic' | 'assertive' | 'minimal';
  useCase: 'community' | 'support' | 'hybrid' | 'onboarding' | 'moderation_assistant' | 'sales' | 'study_coach';
  interactionMode: 'all' | 'mention_or_reply' | 'mention_only' | 'reply_only' | 'prefix';
  prefix: string;
  channelScope: 'all' | 'selected';
  channels: string[];
  allowInThreads: boolean;
  maxResponseLength: number;
  memoryEnabled: boolean;
  memoryScope: 'channel' | 'thread';
  memoryRetentionHours: number;
  memoryMaxMessages: number;
  webSearchEnabled: boolean;
  webSearchContext: string;
  planMeta?: any;
  quota?: any;
};

const defaults: CharacterSettings = {
  enabled: false,
  characterName: 'Saya Assistant',
  personality: 'Helpful, concise, friendly, and practical. Prioritize clear guidance and actionable steps.',
  tone: 'friendly',
  useCase: 'hybrid',
  interactionMode: 'all',
  prefix: '!ai',
  channelScope: 'all',
  channels: [],
  allowInThreads: true,
  maxResponseLength: 700,
  memoryEnabled: false,
  memoryScope: 'channel',
  memoryRetentionHours: 24,
  memoryMaxMessages: 16,
  webSearchEnabled: false,
  webSearchContext: '',
};

function InfoHint({
  id,
  text,
  openInfo,
  setOpenInfo,
}: {
  id: string;
  text: string;
  openInfo: string | null;
  setOpenInfo: (value: string | null | ((prev: string | null) => string | null)) => void;
}) {
  const isOpen = openInfo === id;

  return (
    <div
      className="relative info-hint-wrap"
      onMouseEnter={() => setOpenInfo(id)}
      onMouseLeave={() => setOpenInfo((prev) => (prev === id ? null : prev))}
    >
      <button
        type="button"
        className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors ${
          isOpen
            ? 'border-cyan-400/60 text-cyan-300 bg-cyan-500/15'
            : 'border-gray-300 dark:border-white/20 text-gray-500 dark:text-gray-400 hover:text-cyan-300 hover:border-cyan-400/50'
        }`}
        onClick={() => setOpenInfo((prev) => (prev === id ? null : id))}
        aria-label="More info"
      >
        <Info className="w-3.5 h-3.5" />
      </button>
      {isOpen && (
        <div className="absolute z-[1200] top-7 left-0 w-72 p-3 rounded-xl border border-cyan-400/30 bg-slate-950/95 text-xs text-cyan-100 shadow-2xl shadow-cyan-900/30 backdrop-blur">
          {text}
        </div>
      )}
    </div>
  );
}

export default function AICharacterPage() {
  const [selectedGuildId, setSelectedGuildId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [openInfo, setOpenInfo] = useState<string | null>(null);
  const [settings, setSettings] = useState<CharacterSettings>(defaults);
  const [channels, setChannels] = useState<any[]>([]);

  const infoText: Record<string, string> = {
    characterName: 'The public name users will see for this assistant in responses and guides.',
    tone: 'Controls writing style. Example: Professional is formal, Witty is playful, Minimal is short and direct.',
    roleFocus: 'Defines how the AI prioritizes behavior. Use Support for helpdesk-style replies, Hybrid for both chat + support.',
    interactionMethod: 'How users trigger the AI: mention, reply, prefix, or all three together.',
    prefix: 'Command starter used only when Prefix mode (or All mode) is active. Example: !ai',
    personality: 'Core behavior instructions. Be specific about voice, boundaries, and preferred response style.',
    channelScope: 'Choose whether AI can respond in every text channel or only selected channels.',
    maxResponse: 'Upper cap for each AI reply. Discord supports 2000 chars, so 1900 is the recommended safe max.',
    memoryEnabled: 'Stores short-term conversation memory in your database so replies stay context-aware within channel or thread scope.',
    memoryScope: 'Channel keeps one shared memory per channel. Thread keeps isolated memory per thread conversation.',
    memoryRetention: 'Automatic cleanup window. Memory older than this time is deleted.',
    memoryLimit: 'Maximum recent memory messages kept per scope to control token usage and speed.',
    webSearchEnabled: 'When enabled, the AI can fetch relevant live web results from Google Search to answer questions about current events, documentation, or external resources.',
    webSearchContext: 'Optional instructions that refine what the AI searches for. Example: "Focus on Python 3.12 docs" or "Search for the latest Discord API changes."',
  };

  useEffect(() => {
    const closeOnOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest('.info-hint-wrap')) setOpenInfo(null);
    };
    document.addEventListener('mousedown', closeOnOutside);
    return () => document.removeEventListener('mousedown', closeOnOutside);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncGuild = () => setSelectedGuildId(localStorage.getItem('saya_selected_guild'));
    syncGuild();
    window.addEventListener('guildChanged', syncGuild);
    return () => window.removeEventListener('guildChanged', syncGuild);
  }, []);

  const loadData = useCallback(async () => {
    if (!selectedGuildId) return;
    setLoading(true);
    try {
      const [character, guildChannels] = await Promise.all([
        fetchAICharacterSettings(selectedGuildId),
        fetchGuildChannels(selectedGuildId),
      ]);

      setSettings({
        ...defaults,
        ...(character || {}),
      });
      setChannels((guildChannels || []).filter((c: any) => c.type === 0 || c.type === 5));
    } catch (error) {
      console.error('Failed to load AI character settings:', error);
      toast.error('Failed to load AI character settings');
    } finally {
      setLoading(false);
    }
  }, [selectedGuildId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSave = async () => {
    if (!selectedGuildId) return;
    setSaving(true);
    try {
      await updateAICharacterSettings(selectedGuildId, settings);
      toast.success('AI Character saved');
    } catch (error) {
      console.error('Failed to save AI character settings:', error);
      toast.error('Failed to save AI character settings');
    } finally {
      setSaving(false);
    }
  };

  const toggleChannel = (id: string) => {
    setSettings((prev) => ({
      ...prev,
      channels: prev.channels.includes(id) ? prev.channels.filter((c) => c !== id) : [...prev.channels, id],
    }));
  };

  if (loading) {
    return (
      <DashboardLayout>
        <LoadingScreen message="Loading AI Character..." />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <Head>
        <title>AI Character - Saya</title>
      </Head>

      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-gray-900 dark:text-white flex items-center gap-2">
              <Bot className="w-7 h-7 text-cyan-400" />
              AI Character
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              Create a custom AI persona for your server with tone, behavior, and support-ready workflows.
            </p>
          </div>
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 text-white font-bold flex items-center gap-2 shadow-lg shadow-cyan-500/20 disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Character'}
          </button>
        </div>

        {/* AI Message Quota Bar */}
        {settings.planMeta && (
          <div className="rounded-3xl border border-gray-200 dark:border-white/10 bg-white/70 dark:bg-[#0b1225]/60 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-cyan-400" />
                <span className="font-bold text-gray-900 dark:text-white text-sm">AI Chat Quota</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 font-bold uppercase tracking-wider">
                  {settings.planMeta.plan}
                </span>
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-300">
                {settings.quota?.limit == null ? (
                  <span className="text-emerald-400 font-bold">Unlimited</span>
                ) : (
                  <span>
                    <span className="font-bold text-gray-900 dark:text-white">{settings.quota.used}</span>
                    {' / '}
                    <span className="font-bold text-gray-900 dark:text-white">{settings.quota.limit}</span>
                    {' '}messages this month
                  </span>
                )}
              </div>
            </div>
            {settings.quota?.limit != null && (
              <div className="mt-3">
                <div className="w-full h-2.5 rounded-full bg-gray-200 dark:bg-white/10 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      settings.quota.remaining / settings.quota.limit <= 0.1
                        ? 'bg-red-500'
                        : settings.quota.remaining / settings.quota.limit <= 0.25
                          ? 'bg-amber-500'
                          : 'bg-cyan-500'
                    }`}
                    style={{ width: `${Math.min((settings.quota.used / settings.quota.limit) * 100, 100)}%` }}
                  />
                </div>
                <div className="flex justify-between mt-1.5 text-[11px] text-gray-500">
                  <span>{settings.quota.remaining} remaining</span>
                  {settings.quota.remaining <= 5 && settings.quota.limit != null && (
                    <a href="/pricing" className="text-cyan-400 hover:text-cyan-300 font-bold flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" />
                      Upgrade
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-[1.1fr_0.9fr] gap-6">
          <div className="rounded-3xl border border-gray-200 dark:border-white/10 bg-white/70 dark:bg-[#0b1225]/60 p-6 space-y-6">
            <div className="rounded-2xl border border-gray-200 dark:border-white/10 p-4 bg-gray-50/70 dark:bg-white/[0.03] flex items-center justify-between">
              <div>
                <div className="font-bold text-gray-900 dark:text-white">Enable AI Character</div>
                <div className="text-xs text-gray-500 mt-1">When enabled, users can interact with your custom assistant in selected channels.</div>
              </div>
              <button
                onClick={() => setSettings((s) => ({ ...s, enabled: !s.enabled }))}
                className={`relative w-12 h-7 rounded-full transition-colors ${settings.enabled ? 'bg-cyan-500' : 'bg-gray-300 dark:bg-white/20'}`}
              >
                <span className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white transition-transform ${settings.enabled ? 'translate-x-5' : ''}`} />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <label className="block text-sm font-bold text-gray-700 dark:text-gray-300">Character Name</label>
                  <InfoHint id="characterName" text={infoText.characterName} openInfo={openInfo} setOpenInfo={setOpenInfo} />
                </div>
                <input
                  value={settings.characterName}
                  onChange={(e) => setSettings((s) => ({ ...s, characterName: e.target.value }))}
                  maxLength={80}
                  className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 outline-none focus:ring-4 focus:ring-cyan-500/10 text-gray-900 dark:text-white placeholder:text-gray-400"
                  placeholder="Nova Support"
                />
              </div>

              <div>
                <div className="flex items-center gap-2 mb-2">
                  <label className="block text-sm font-bold text-gray-700 dark:text-gray-300">Tone</label>
                  <InfoHint id="tone" text={infoText.tone} openInfo={openInfo} setOpenInfo={setOpenInfo} />
                </div>
                <select
                  value={settings.tone}
                  onChange={(e) => setSettings((s) => ({ ...s, tone: e.target.value as CharacterSettings['tone'] }))}
                  className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 outline-none text-gray-900 dark:text-white"
                  style={{ colorScheme: 'dark' }}
                >
                  <option className="text-gray-900 bg-white dark:text-white dark:bg-slate-900" value="friendly">Friendly</option>
                  <option className="text-gray-900 bg-white dark:text-white dark:bg-slate-900" value="professional">Professional</option>
                  <option className="text-gray-900 bg-white dark:text-white dark:bg-slate-900" value="energetic">Energetic</option>
                  <option className="text-gray-900 bg-white dark:text-white dark:bg-slate-900" value="calm">Calm</option>
                  <option className="text-gray-900 bg-white dark:text-white dark:bg-slate-900" value="witty">Witty</option>
                  <option className="text-gray-900 bg-white dark:text-white dark:bg-slate-900" value="empathetic">Empathetic</option>
                  <option className="text-gray-900 bg-white dark:text-white dark:bg-slate-900" value="assertive">Assertive</option>
                  <option className="text-gray-900 bg-white dark:text-white dark:bg-slate-900" value="minimal">Minimal</option>
                </select>
              </div>

              <div>
                <div className="flex items-center gap-2 mb-2">
                  <label className="block text-sm font-bold text-gray-700 dark:text-gray-300">Role Focus</label>
                  <InfoHint id="roleFocus" text={infoText.roleFocus} openInfo={openInfo} setOpenInfo={setOpenInfo} />
                </div>
                <select
                  value={settings.useCase}
                  onChange={(e) => setSettings((s) => ({ ...s, useCase: e.target.value as CharacterSettings['useCase'] }))}
                  className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 outline-none text-gray-900 dark:text-white"
                  style={{ colorScheme: 'dark' }}
                >
                  <option className="text-gray-900 bg-white dark:text-white dark:bg-slate-900" value="community">Community Chat</option>
                  <option className="text-gray-900 bg-white dark:text-white dark:bg-slate-900" value="support">Customer Support</option>
                  <option className="text-gray-900 bg-white dark:text-white dark:bg-slate-900" value="hybrid">Hybrid</option>
                  <option className="text-gray-900 bg-white dark:text-white dark:bg-slate-900" value="onboarding">Onboarding Guide</option>
                  <option className="text-gray-900 bg-white dark:text-white dark:bg-slate-900" value="moderation_assistant">Moderation Assistant</option>
                  <option className="text-gray-900 bg-white dark:text-white dark:bg-slate-900" value="sales">Sales & Upsell</option>
                  <option className="text-gray-900 bg-white dark:text-white dark:bg-slate-900" value="study_coach">Study Coach</option>
                </select>
              </div>

              <div>
                <div className="flex items-center gap-2 mb-2">
                  <label className="block text-sm font-bold text-gray-700 dark:text-gray-300">Interaction Method</label>
                  <InfoHint id="interactionMethod" text={infoText.interactionMethod} openInfo={openInfo} setOpenInfo={setOpenInfo} />
                </div>
                <select
                  value={settings.interactionMode}
                  onChange={(e) => setSettings((s) => ({ ...s, interactionMode: e.target.value as CharacterSettings['interactionMode'] }))}
                  className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 outline-none text-gray-900 dark:text-white"
                  style={{ colorScheme: 'dark' }}
                >
                  <option className="text-gray-900 bg-white dark:text-white dark:bg-slate-900" value="all">All (Mention + Reply + Prefix)</option>
                  <option className="text-gray-900 bg-white dark:text-white dark:bg-slate-900" value="mention_or_reply">Mention or Reply</option>
                  <option className="text-gray-900 bg-white dark:text-white dark:bg-slate-900" value="mention_only">Mention Only</option>
                  <option className="text-gray-900 bg-white dark:text-white dark:bg-slate-900" value="reply_only">Reply to Bot Only</option>
                  <option className="text-gray-900 bg-white dark:text-white dark:bg-slate-900" value="prefix">Prefix Command</option>
                </select>
              </div>
            </div>

            {(settings.interactionMode === 'prefix' || settings.interactionMode === 'all') && (
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <label className="block text-sm font-bold text-gray-700 dark:text-gray-300">Prefix</label>
                  <InfoHint id="prefix" text={infoText.prefix} openInfo={openInfo} setOpenInfo={setOpenInfo} />
                </div>
                <input
                  value={settings.prefix}
                  onChange={(e) => setSettings((s) => ({ ...s, prefix: e.target.value.slice(0, 30) }))}
                  className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 outline-none focus:ring-4 focus:ring-cyan-500/10 text-gray-900 dark:text-white placeholder:text-gray-400"
                  placeholder="!ai"
                />
              </div>
            )}

            <div>
              <div className="flex items-center gap-2 mb-2">
                <label className="block text-sm font-bold text-gray-700 dark:text-gray-300">Personality Prompt</label>
                <InfoHint id="personality" text={infoText.personality} openInfo={openInfo} setOpenInfo={setOpenInfo} />
              </div>
              <textarea
                value={settings.personality}
                onChange={(e) => setSettings((s) => ({ ...s, personality: e.target.value }))}
                rows={6}
                maxLength={3000}
                className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 outline-none focus:ring-4 focus:ring-cyan-500/10 text-gray-900 dark:text-white placeholder:text-gray-400 resize-none"
                placeholder="Describe exactly how your character should speak, help, and behave..."
              />
              <div className="text-[11px] text-gray-500 mt-1">{settings.personality.length}/3000</div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <label className="block text-sm font-bold text-gray-700 dark:text-gray-300">Channel Scope</label>
                  <InfoHint id="channelScope" text={infoText.channelScope} openInfo={openInfo} setOpenInfo={setOpenInfo} />
                </div>
                <select
                  value={settings.channelScope}
                  onChange={(e) => setSettings((s) => ({ ...s, channelScope: e.target.value as CharacterSettings['channelScope'] }))}
                  className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 outline-none text-gray-900 dark:text-white"
                  style={{ colorScheme: 'dark' }}
                >
                  <option className="text-gray-900 bg-white dark:text-white dark:bg-slate-900" value="all">All text channels</option>
                  <option className="text-gray-900 bg-white dark:text-white dark:bg-slate-900" value="selected">Selected channels only</option>
                </select>
              </div>

              <div>
                <div className="flex items-center gap-2 mb-2">
                  <label className="block text-sm font-bold text-gray-700 dark:text-gray-300">Max Response Length</label>
                  <InfoHint id="maxResponse" text={infoText.maxResponse} openInfo={openInfo} setOpenInfo={setOpenInfo} />
                </div>
                <input
                  type="number"
                  min={180}
                  max={1900}
                  value={settings.maxResponseLength}
                  onChange={(e) => setSettings((s) => ({ ...s, maxResponseLength: Number(e.target.value || 700) }))}
                  className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 outline-none text-gray-900 dark:text-white"
                />
                <div className="text-[11px] text-gray-500 mt-1">Discord limit is 2000 chars. Recommended max: 1900.</div>
              </div>
            </div>

            <div className="rounded-2xl border border-gray-200 dark:border-white/10 p-4">
              <div className="font-bold text-gray-900 dark:text-white flex items-center gap-2 mb-3">
                <Hash className="w-4 h-4 text-cyan-400" />
                Channel Selection
              </div>
              {settings.channelScope === 'selected' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto custom-scrollbar">
                  {channels.map((channel) => (
                    <button
                      key={channel.id}
                      onClick={() => toggleChannel(channel.id)}
                      className={`text-left px-3 py-2 rounded-lg border transition-colors ${
                        settings.channels.includes(channel.id)
                          ? 'border-cyan-400/60 bg-cyan-500/10 text-cyan-600 dark:text-cyan-300'
                          : 'border-gray-200 dark:border-white/10 hover:bg-gray-50 dark:hover:bg-white/5 text-gray-700 dark:text-gray-300'
                      }`}
                    >
                      #{channel.name}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="text-sm text-gray-500">Character can respond in all accessible text channels.</div>
              )}
            </div>

            <div className="rounded-2xl border border-gray-200 dark:border-white/10 p-4 flex items-center justify-between">
              <div>
                <div className="font-bold text-gray-900 dark:text-white">Allow in threads</div>
                <div className="text-xs text-gray-500 mt-1">When on, the character can continue support/chat inside thread discussions.</div>
              </div>
              <button
                onClick={() => setSettings((s) => ({ ...s, allowInThreads: !s.allowInThreads }))}
                className={`relative w-12 h-7 rounded-full transition-colors ${settings.allowInThreads ? 'bg-cyan-500' : 'bg-gray-300 dark:bg-white/20'}`}
              >
                <span className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white transition-transform ${settings.allowInThreads ? 'translate-x-5' : ''}`} />
              </button>
            </div>

            <div className="rounded-2xl border border-gray-200 dark:border-white/10 p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
                    Conversation Memory
                    <InfoHint id="memoryEnabled" text={infoText.memoryEnabled} openInfo={openInfo} setOpenInfo={setOpenInfo} />
                  </div>
                  <div className="text-xs text-gray-500 mt-1">Optional short-term memory with automatic cleanup policy.</div>
                </div>
                <button
                  onClick={() => setSettings((s) => ({ ...s, memoryEnabled: !s.memoryEnabled }))}
                  className={`relative w-12 h-7 rounded-full transition-colors ${settings.memoryEnabled ? 'bg-cyan-500' : 'bg-gray-300 dark:bg-white/20'}`}
                >
                  <span className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white transition-transform ${settings.memoryEnabled ? 'translate-x-5' : ''}`} />
                </button>
              </div>

              {settings.memoryEnabled && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <label className="block text-sm font-bold text-gray-700 dark:text-gray-300">Memory Scope</label>
                      <InfoHint id="memoryScope" text={infoText.memoryScope} openInfo={openInfo} setOpenInfo={setOpenInfo} />
                    </div>
                    <select
                      value={settings.memoryScope}
                      onChange={(e) => setSettings((s) => ({ ...s, memoryScope: e.target.value as CharacterSettings['memoryScope'] }))}
                      className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 outline-none text-gray-900 dark:text-white"
                      style={{ colorScheme: 'dark' }}
                    >
                      <option className="text-gray-900 bg-white dark:text-white dark:bg-slate-900" value="channel">Channel</option>
                      <option className="text-gray-900 bg-white dark:text-white dark:bg-slate-900" value="thread">Thread</option>
                    </select>
                  </div>

                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <label className="block text-sm font-bold text-gray-700 dark:text-gray-300">Retention (Hours)</label>
                      <InfoHint id="memoryRetention" text={infoText.memoryRetention} openInfo={openInfo} setOpenInfo={setOpenInfo} />
                    </div>
                    <input
                      type="number"
                      min={1}
                      max={168}
                      value={settings.memoryRetentionHours}
                      onChange={(e) => setSettings((s) => ({ ...s, memoryRetentionHours: Number(e.target.value || 24) }))}
                      className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 outline-none text-gray-900 dark:text-white"
                    />
                  </div>

                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <label className="block text-sm font-bold text-gray-700 dark:text-gray-300">Memory Size</label>
                      <InfoHint id="memoryLimit" text={infoText.memoryLimit} openInfo={openInfo} setOpenInfo={setOpenInfo} />
                    </div>
                    <input
                      type="number"
                      min={4}
                      max={50}
                      value={settings.memoryMaxMessages}
                      onChange={(e) => setSettings((s) => ({ ...s, memoryMaxMessages: Number(e.target.value || 16) }))}
                      className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 outline-none text-gray-900 dark:text-white"
                    />
                    <div className="text-[11px] text-gray-500 mt-1">Range: 4 to 50 messages saved.</div>
                  </div>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-gray-200 dark:border-white/10 p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
                    Web Search
                    <InfoHint id="webSearchEnabled" text={infoText.webSearchEnabled} openInfo={openInfo} setOpenInfo={setOpenInfo} />
                  </div>
                  <div className="text-xs text-gray-500 mt-1">Let the AI fetch live web results to answer questions about current events and external resources.</div>
                </div>
                <button
                  onClick={() => setSettings((s) => ({ ...s, webSearchEnabled: !s.webSearchEnabled }))}
                  className={`relative w-12 h-7 rounded-full transition-colors ${settings.webSearchEnabled ? 'bg-cyan-500' : 'bg-gray-300 dark:bg-white/20'}`}
                >
                  <span className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white transition-transform ${settings.webSearchEnabled ? 'translate-x-5' : ''}`} />
                </button>
              </div>

              {settings.webSearchEnabled && (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <label className="block text-sm font-bold text-gray-700 dark:text-gray-300">Search Context (optional)</label>
                    <InfoHint id="webSearchContext" text={infoText.webSearchContext} openInfo={openInfo} setOpenInfo={setOpenInfo} />
                  </div>
                  <input
                    value={settings.webSearchContext}
                    onChange={(e) => setSettings((s) => ({ ...s, webSearchContext: e.target.value }))}
                    maxLength={500}
                    className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 outline-none focus:ring-4 focus:ring-cyan-500/10 text-gray-900 dark:text-white placeholder:text-gray-400"
                    placeholder='e.g. "Focus on Discord.js v14 docs"'
                  />
                  <div className="text-[11px] text-gray-500 mt-1">Hint: refine what the AI searches for. Max 500 characters.</div>
                </div>
              )}
            </div>
          </div>

          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            <div className="rounded-3xl border border-white/10 bg-[radial-gradient(circle_at_20%_20%,rgba(56,189,248,.25),transparent_40%),radial-gradient(circle_at_80%_10%,rgba(59,130,246,.25),transparent_40%),linear-gradient(145deg,#0b1120,#0f172a)] p-5">
              <div className="inline-flex items-center gap-2 text-[11px] uppercase tracking-widest font-black px-2.5 py-1 rounded-full bg-white/10 border border-white/20 text-white/90">
                <Sparkles className="w-3 h-3" />
                Live Preview
              </div>
              <div className="mt-4 rounded-2xl border border-white/15 bg-black/25 p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-cyan-500/30 border border-cyan-300/40 flex items-center justify-center text-white">
                    <Wand2 className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-black text-white">{settings.characterName || 'Saya Assistant'}</div>
                    <div className="text-xs text-white/70 capitalize">{settings.tone} Ã¢â‚¬Â¢ {settings.useCase}</div>
                  </div>
                </div>
                <div className="mt-3 text-sm text-white/90 leading-relaxed">
                  Ã¢â‚¬Å“I can help with {settings.useCase === 'support'
                    ? 'support requests and issue resolution'
                    : settings.useCase === 'community'
                      ? 'community chat and Q&A'
                      : settings.useCase === 'onboarding'
                        ? 'new member onboarding and setup guidance'
                        : settings.useCase === 'moderation_assistant'
                          ? 'safe communication guidance and rule-aware messaging'
                          : settings.useCase === 'sales'
                            ? 'conversions, value framing, and offer explanations'
                            : settings.useCase === 'study_coach'
                              ? 'learning plans, study routines, and concept clarity'
                              : 'both support and community chat'}.
                  {settings.interactionMode === 'prefix'
                    ? ` Use ${settings.prefix || '!ai'} to talk to me.`
                    : settings.interactionMode === 'all'
                      ? ` Mention me, reply to me, or use ${settings.prefix || '!ai'}.`
                      : ' Mention me or reply to my message to continue.'}Ã¢â‚¬Â
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-gray-200 dark:border-white/10 bg-white/70 dark:bg-white/[0.03] p-4 space-y-3">
              <div className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-cyan-400" />
                How members interact
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-300">
                1. Enable AI Character and save settings.
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-300">
                2. Choose interaction mode: mention, reply, or prefix.
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-300">
                3. Set channels for support-only behavior or full community chat.
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-300">
                4. Tune personality + tone for your brand voice.
              </div>
            </div>

            <div className="rounded-2xl border border-emerald-300/30 bg-emerald-500/10 p-4">
              <div className="font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4" />
                Better support behavior
              </div>
              <div className="text-sm text-emerald-700/90 dark:text-emerald-200 mt-1">
                Designed for hybrid support + chat with tone control, channel scoping, interaction guards, and concise response limits.
              </div>
              <div className="text-[11px] text-emerald-700/80 dark:text-emerald-200 mt-2 flex items-center gap-1">
                <Brain className="w-3.5 h-3.5" />
                Runs on SayaÃ¢â‚¬â„¢s AI stack automatically.
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </DashboardLayout>
  );
}
