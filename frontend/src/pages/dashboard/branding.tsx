import { useCallback, useEffect, useMemo, useState } from 'react';
import Head from 'next/head';
import { motion } from 'framer-motion';
import { Crown, GraduationCap, Link2, Save, Sparkles, Wand2, X } from 'lucide-react';
import { toast } from 'react-hot-toast';
import DashboardLayout from '@/components/DashboardLayout';
import LoadingScreen from '@/components/LoadingScreen';
import FeatureGateOverlay from '@/components/FeatureGateOverlay';
import { useFeatureGate } from '@/hooks/useFeatureGate';
import { fetchBrandingSettings, updateBrandingSettings } from '@/utils/api';

type BrandingSettings = {
  enabled: boolean;
  botDisplayName: string;
  botAvatarUrl: string;
  accentColor: string;
  headerTagline: string;
  footerText: string;
  buttonStyle: 'glass' | 'solid' | 'neon';
  panelStyle: 'aurora' | 'midnight' | 'minimal';
};

const defaults: BrandingSettings = {
  enabled: false,
  botDisplayName: '',
  botAvatarUrl: '',
  accentColor: '#5865F2',
  headerTagline: '',
  footerText: '',
  buttonStyle: 'glass',
  panelStyle: 'aurora',
};

const MAX_WEBHOOK_AVATAR_URL_CHARS = 2048;
const HTTP_IMAGE_URL_PATTERN = /^https?:\/\/\S+$/i;

type AvatarStatus = {
  tone: 'neutral' | 'success' | 'danger';
  title: string;
  detail: string;
};

function getAvatarStatus(value: string): AvatarStatus {
  const input = String(value || '').trim();
  if (!input) {
    return {
      tone: 'neutral',
      title: 'Using default Saya logo',
      detail: 'Paste a public https:// image link to overlay your own brand logo.',
    };
  }

  if (HTTP_IMAGE_URL_PATTERN.test(input)) {
    if (input.length > MAX_WEBHOOK_AVATAR_URL_CHARS) {
      return {
        tone: 'danger',
        title: 'URL too long',
        detail: 'Avatar URL must be 2048 characters or less for Discord webhooks.',
      };
    }

    return {
      tone: 'success',
      title: 'Ready for Discord branding',
      detail: 'Messages sent by Saya in this server will display this avatar URL.',
    };
  }

  return {
    tone: 'danger',
    title: 'Invalid image URL',
    detail: 'Please paste a valid public https:// or http:// image link.',
  };
}

export default function BrandingPage() {
  const [selectedGuildId, setSelectedGuildId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [avatarLoadError, setAvatarLoadError] = useState(false);
  const [trialLoading, setTrialLoading] = useState(false);
  const [tutorialEnabled, setTutorialEnabled] = useState(true);
  const [branding, setBranding] = useState<BrandingSettings>(defaults);

  useEffect(() => {
    setTutorialEnabled(localStorage.getItem('saya_tutorial_enabled') !== 'false');
    const handleSync = (e: Event) => {
      const custom = e as CustomEvent<boolean>;
      if (typeof custom.detail === 'boolean') setTutorialEnabled(custom.detail);
      else setTutorialEnabled(localStorage.getItem('saya_tutorial_enabled') !== 'false');
    };
    window.addEventListener('tutorialModeChanged', handleSync);
    return () => window.removeEventListener('tutorialModeChanged', handleSync);
  }, []);

  const disableTutorial = () => {
    setTutorialEnabled(false);
    localStorage.setItem('saya_tutorial_enabled', 'false');
    window.dispatchEvent(new CustomEvent('tutorialModeChanged', { detail: false }));
  };

  const { loading: gateLoading, access, startTrial, refresh: refreshGate } = useFeatureGate('branding', selectedGuildId);
  const isLocked = !!access && !access.allowed;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncSelectedGuild = () => setSelectedGuildId(localStorage.getItem('saya_selected_guild'));
    syncSelectedGuild();
    window.addEventListener('guildChanged', syncSelectedGuild);
    return () => window.removeEventListener('guildChanged', syncSelectedGuild);
  }, []);

  const loadData = useCallback(async () => {
    if (!selectedGuildId) return;
    if (access && !access.allowed) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const result = await fetchBrandingSettings(selectedGuildId);
      setBranding({ ...defaults, ...(result?.branding || {}) });
    } catch (error: any) {
      if (error?.response?.data?.code !== 'FEATURE_LOCKED') {
        console.error('Error loading branding settings:', error);
      }
    } finally {
      setLoading(false);
    }
  }, [selectedGuildId, access?.allowed]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleStartTrial = async () => {
    if (!selectedGuildId) return;
    setTrialLoading(true);
    try {
      await startTrial();
      await refreshGate();
      await loadData();
      toast.success('1-day trial started');
    } catch (error: any) {
      toast.error(error?.response?.data?.error || 'Could not start trial');
    } finally {
      setTrialLoading(false);
    }
  };

  const handleSave = async () => {
    if (!selectedGuildId) return;
    if (branding.botAvatarUrl && !HTTP_IMAGE_URL_PATTERN.test(branding.botAvatarUrl.trim())) {
      toast.error('Please enter a valid https:// image URL for the Brand Logo.');
      return;
    }
    setSaving(true);
    try {
      await updateBrandingSettings(selectedGuildId, branding);
      toast.success('Brand profile saved');
    } catch (error: any) {
      toast.error(error?.response?.data?.error || 'Failed to save branding');
    } finally {
      setSaving(false);
    }
  };

  const previewName = useMemo(
    () => (branding.enabled && branding.botDisplayName ? branding.botDisplayName : 'Saya'),
    [branding.enabled, branding.botDisplayName]
  );
  const previewAvatar = useMemo(
    () => (branding.enabled && branding.botAvatarUrl && !avatarLoadError ? branding.botAvatarUrl : '/Sayalogo.png'),
    [branding.enabled, branding.botAvatarUrl, avatarLoadError]
  );
  const previewTag = useMemo(() => branding.headerTagline || 'Modern automation, fully branded.', [branding.headerTagline]);
  const previewFooter = useMemo(() => branding.footerText || 'Powered by Saya Brand Studio', [branding.footerText]);
  const avatarStatus = useMemo(() => getAvatarStatus(branding.botAvatarUrl), [branding.botAvatarUrl]);

  if (loading || gateLoading) {
    return (
      <DashboardLayout>
        <LoadingScreen message="Loading branding studio..." />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <Head>
        <title>Branding Studio - Saya</title>
      </Head>

      <div className="relative">
        <div className={`${isLocked ? 'pointer-events-none select-none opacity-90' : ''}`}>
          <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-black text-gray-900 dark:text-white flex items-center gap-2">
                <Wand2 className="w-7 h-7 text-amber-400" />
                Branding Studio
              </h1>
              <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 mt-1">
                Overlay your server&apos;s custom bot name, logo URL, colors, and footer on Saya messages without changing your global bot.
              </p>
            </div>
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-pink-500 text-white font-bold flex items-center justify-center gap-2 shadow-lg shadow-pink-500/20 disabled:opacity-60 disabled:cursor-not-allowed w-full sm:w-auto shrink-0"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Branding'}
            </button>
          </div>

          {tutorialEnabled && (
            <div className="mb-6 p-4 rounded-2xl bg-emerald-500/[0.07] border border-emerald-500/20 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-500 shrink-0 mt-0.5">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <div className="text-xs text-gray-600 dark:text-gray-400 space-y-1">
                  <div className="font-bold text-sm text-emerald-600 dark:text-emerald-400">Quick Guide — How Server Branding Works</div>
                  <div className="grid sm:grid-cols-3 gap-2">
                    <div><strong className="text-gray-800 dark:text-gray-200">1. Overlay Only:</strong> Your custom name &amp; logo appear via webhooks in this server only.</div>
                    <div><strong className="text-gray-800 dark:text-gray-200">2. Image Link:</strong> Paste any public <code className="px-1 rounded bg-black/10 dark:bg-white/10">https://</code> logo URL (zero server RAM/storage used).</div>
                    <div><strong className="text-gray-800 dark:text-gray-200">3. Toggle Anytime:</strong> Turn off Custom Branding to revert to default Saya immediately.</div>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={disableTutorial}
                className="self-start lg:self-center shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 transition-colors"
              >
                Hide Guide
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 xl:grid-cols-[1.1fr_0.9fr] gap-6">
            <div className="rounded-3xl border border-gray-200 dark:border-white/10 bg-white/60 dark:bg-[#0b1225]/70 backdrop-blur-xl p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="md:col-span-2 flex items-center justify-between p-4 rounded-2xl border border-gray-200 dark:border-white/10 bg-gray-50/80 dark:bg-white/[0.03]">
                  <div>
                    <div className="font-bold text-gray-900 dark:text-white">Enable Custom Branding</div>
                    <div className="text-xs text-gray-500 mt-1">Applies this brand profile to premium-ready Saya experiences.</div>
                  </div>
                  <button
                    onClick={() => setBranding((s) => ({ ...s, enabled: !s.enabled }))}
                    className={`relative w-12 h-7 rounded-full transition-colors ${branding.enabled ? 'bg-pink-500' : 'bg-gray-300 dark:bg-white/20'}`}
                  >
                    <span className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white transition-transform ${branding.enabled ? 'translate-x-5' : ''}`} />
                  </button>
                </div>

                <div>
                  <label className="block text-sm font-bold mb-2 text-gray-700 dark:text-gray-300">Bot Display Name</label>
                  <input
                    value={branding.botDisplayName}
                    onChange={(e) => setBranding((s) => ({ ...s, botDisplayName: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 outline-none focus:ring-4 focus:ring-pink-500/10 dark:text-white"
                    placeholder="Nebula Assistant"
                    maxLength={64}
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold mb-2 text-gray-700 dark:text-gray-300">Accent Color</label>
                  <div className="flex gap-2">
                    <input
                      type="color"
                      value={branding.accentColor}
                      onChange={(e) => setBranding((s) => ({ ...s, accentColor: e.target.value }))}
                      className="w-12 h-11 rounded-xl bg-transparent p-0 border-0 cursor-pointer"
                    />
                    <input
                      value={branding.accentColor}
                      onChange={(e) => setBranding((s) => ({ ...s, accentColor: e.target.value }))}
                      className="flex-1 px-3 py-2.5 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 outline-none focus:ring-4 focus:ring-pink-500/10 dark:text-white font-mono uppercase"
                    />
                  </div>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-bold mb-2 text-gray-700 dark:text-gray-300">Avatar / Brand Logo URL</label>
                  <div className="relative flex items-center">
                    <Link2 className="w-4 h-4 text-gray-400 absolute left-3.5 pointer-events-none" />
                    <input
                      type="url"
                      value={branding.botAvatarUrl}
                      onChange={(e) => {
                        setAvatarLoadError(false);
                        setBranding((s) => ({ ...s, botAvatarUrl: e.target.value }));
                      }}
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 outline-none focus:ring-4 focus:ring-pink-500/10 dark:text-white text-sm"
                      placeholder="https://example.com/your-logo.png"
                    />
                    {branding.botAvatarUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setAvatarLoadError(false);
                          setBranding((s) => ({ ...s, botAvatarUrl: '' }));
                        }}
                        className="absolute right-3 p-1 text-gray-400 hover:text-gray-600 dark:hover:text-white"
                        title="Clear URL"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <div
                    className={`mt-2 rounded-lg border px-3 py-2 text-[11px] ${
                      avatarStatus.tone === 'success'
                        ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300'
                        : avatarStatus.tone === 'danger'
                          ? 'border-rose-400/40 bg-rose-500/10 text-rose-600 dark:text-rose-300'
                          : 'border-gray-300 dark:border-white/10 bg-gray-50 dark:bg-white/[0.03] text-gray-600 dark:text-gray-300'
                    }`}
                  >
                    <div className="font-bold">{avatarStatus.title}</div>
                    <div className="mt-0.5">{avatarStatus.detail}</div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold mb-2 text-gray-700 dark:text-gray-300">Header Tagline</label>
                  <input
                    value={branding.headerTagline}
                    onChange={(e) => setBranding((s) => ({ ...s, headerTagline: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 outline-none focus:ring-4 focus:ring-pink-500/10 dark:text-white"
                    placeholder="Your server. Your identity."
                    maxLength={100}
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold mb-2 text-gray-700 dark:text-gray-300">Footer Line</label>
                  <input
                    value={branding.footerText}
                    onChange={(e) => setBranding((s) => ({ ...s, footerText: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 outline-none focus:ring-4 focus:ring-pink-500/10 dark:text-white"
                    placeholder="Built for your community"
                    maxLength={120}
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold mb-2 text-gray-700 dark:text-gray-300">Button Style</label>
                  <select
                    value={branding.buttonStyle}
                    onChange={(e) => setBranding((s) => ({ ...s, buttonStyle: e.target.value as BrandingSettings['buttonStyle'] }))}
                    className="w-full px-3 py-2.5 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 outline-none dark:text-white"
                  >
                    <option value="glass">Glass</option>
                    <option value="solid">Solid</option>
                    <option value="neon">Neon</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-bold mb-2 text-gray-700 dark:text-gray-300">Panel Style</label>
                  <select
                    value={branding.panelStyle}
                    onChange={(e) => setBranding((s) => ({ ...s, panelStyle: e.target.value as BrandingSettings['panelStyle'] }))}
                    className="w-full px-3 py-2.5 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 outline-none dark:text-white"
                  >
                    <option value="aurora">Aurora</option>
                    <option value="midnight">Midnight</option>
                    <option value="minimal">Minimal</option>
                  </select>
                </div>
              </div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-3xl border border-white/10 overflow-hidden relative"
            >
              <div
                className={`absolute inset-0 ${
                  branding.panelStyle === 'aurora'
                    ? 'bg-[radial-gradient(circle_at_20%_10%,rgba(255,118,183,.25),transparent_40%),radial-gradient(circle_at_80%_0%,rgba(124,92,255,.25),transparent_45%),linear-gradient(180deg,#0f1123,#080b17)]'
                    : branding.panelStyle === 'midnight'
                      ? 'bg-[linear-gradient(145deg,#090c15,#101827,#090c15)]'
                      : 'bg-[linear-gradient(145deg,#f8fafc,#eef2ff,#fdf4ff)] dark:bg-[linear-gradient(145deg,#0f172a,#111827,#172554)]'
                }`}
              />
              <div className="relative p-6">
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/10 border border-white/20 text-[10px] uppercase tracking-widest text-white/90 font-bold">
                  <Crown className="w-3 h-3" />
                  Pro Brand Preview
                </div>

                <div
                  className="mt-4 rounded-2xl border border-white/15 border-l-4 bg-black/25 backdrop-blur-md p-4"
                  style={{ borderLeftColor: branding.accentColor }}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-11 h-11 rounded-full overflow-hidden border shrink-0 bg-slate-800"
                      style={{ borderColor: branding.accentColor }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={previewAvatar}
                        alt="brand avatar"
                        onError={() => setAvatarLoadError(true)}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-black text-white truncate">{previewName}</span>
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-indigo-500 text-white shrink-0">APP</span>
                      </div>
                      <div className="text-xs text-white/70 truncate">{previewTag}</div>
                    </div>
                  </div>

                  <div className="mt-4 p-3 rounded-xl bg-white/5 border border-white/10 text-white/90 text-sm leading-relaxed">
                    Branded response card preview. Accent, avatar, and identity settings will render in compatible Saya modules.
                  </div>

                  <div className="mt-4 flex items-center justify-between">
                    <div className="text-[11px] text-white/65">{previewFooter}</div>
                    <button
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                        branding.buttonStyle === 'neon'
                          ? 'bg-black text-cyan-300 border border-cyan-400 shadow-[0_0_14px_rgba(34,211,238,.4)]'
                          : branding.buttonStyle === 'solid'
                            ? 'text-white'
                            : 'bg-white/10 text-white border border-white/20'
                      }`}
                      style={branding.buttonStyle === 'solid' ? { backgroundColor: branding.accentColor } : undefined}
                    >
                      <Sparkles className="w-3 h-3 inline mr-1" />
                      Branded Action
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>

        <FeatureGateOverlay
          open={!!selectedGuildId && !!isLocked}
          featureTitle="Branding Studio"
          requiredPlan={access?.requiredPlan}
          allowedPlans={access?.allowedPlans}
          trialStatus={access?.trialStatus}
          trialExpiresAt={access?.trialExpiresAt}
          pricingPath={access?.pricingPath || '/pricing'}
          onStartTrial={handleStartTrial}
          trialLoading={trialLoading}
        />
      </div>
    </DashboardLayout>
  );
}
