import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Head from 'next/head';
import { motion } from 'framer-motion';
import { Crown, Gem, ImagePlus, Save, Sparkles, Wand2 } from 'lucide-react';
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

const MAX_UPLOAD_FILE_BYTES = 5 * 1024 * 1024;
const MAX_DIMENSION = 768;
const TARGET_DATA_URL_CHARS = 550000;
const MIN_QUALITY = 0.5;
const MAX_WEBHOOK_AVATAR_URL_CHARS = 2048;
const DATA_IMAGE_URL_PATTERN = /^data:image\/(png|jpe?g|webp|gif|svg\+xml);base64,[a-z0-9+/=]+$/i;
const HTTP_IMAGE_URL_PATTERN = /^https?:\/\/\S+$/i;
const ALLOWED_UPLOAD_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif']);

type AvatarStatus = {
  tone: 'neutral' | 'success' | 'warn' | 'danger';
  title: string;
  detail: string;
};

const readFileAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read image file'));
    reader.readAsDataURL(file);
  });

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load image'));
    img.src = src;
  });

async function compressBrandImage(file: File): Promise<{ dataUrl: string; beforeKb: number; afterKb: number }> {
  const inputDataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(inputDataUrl);

  const longestSide = Math.max(img.width, img.height);
  const scale = longestSide > MAX_DIMENSION ? MAX_DIMENSION / longestSide : 1;
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas not available');
  ctx.drawImage(img, 0, 0, width, height);

  let quality = 0.86;
  let output = canvas.toDataURL('image/webp', quality);
  while (output.length > TARGET_DATA_URL_CHARS && quality > MIN_QUALITY) {
    quality -= 0.08;
    output = canvas.toDataURL('image/webp', quality);
  }

  if (output.length > TARGET_DATA_URL_CHARS) {
    quality = 0.82;
    output = canvas.toDataURL('image/jpeg', quality);
    while (output.length > TARGET_DATA_URL_CHARS && quality > MIN_QUALITY) {
      quality -= 0.08;
      output = canvas.toDataURL('image/jpeg', quality);
    }
  }

  return {
    dataUrl: output,
    beforeKb: Math.round(file.size / 1024),
    afterKb: Math.round((output.length * 0.75) / 1024),
  };
}

function getAvatarStatus(value: string): AvatarStatus {
  const input = String(value || '').trim();
  if (!input) {
    return {
      tone: 'neutral',
      title: 'No avatar selected',
      detail: 'Upload an image or paste a public https URL.',
    };
  }

  if (DATA_IMAGE_URL_PATTERN.test(input)) {
    return {
      tone: 'warn',
      title: 'Embedded image uploaded',
      detail: 'Saved for preview and embed branding. For webhook profile avatar in Discord, use a public https image URL.',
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
      title: 'Webhook-ready avatar URL',
      detail: 'This can be used as the bot profile avatar in branded webhook messages.',
    };
  }

  return {
    tone: 'danger',
    title: 'Invalid avatar format',
    detail: 'Use a public https image URL or upload a PNG/JPG/WEBP/GIF image.',
  };
}

export default function BrandingPage() {
  const [selectedGuildId, setSelectedGuildId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [trialLoading, setTrialLoading] = useState(false);
  const [branding, setBranding] = useState<BrandingSettings>(defaults);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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
    setSaving(true);
    try {
      const result = await updateBrandingSettings(selectedGuildId, branding);
      toast.success('Brand profile saved');
      if (Array.isArray(result?.warnings)) {
        result.warnings.forEach((message: string) => {
          if (message) toast(message);
        });
      }
    } catch (error: any) {
      toast.error(error?.response?.data?.error || 'Failed to save branding');
    } finally {
      setSaving(false);
    }
  };

  const onFilePicked = async (file?: File | null) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }
    if (!ALLOWED_UPLOAD_MIME_TYPES.has(file.type.toLowerCase())) {
      toast.error('Supported formats: PNG, JPG, WEBP, GIF');
      return;
    }
    if (file.size > MAX_UPLOAD_FILE_BYTES) {
      toast.error('Image too large. Max 5MB before compression.');
      return;
    }

    try {
      setUploadingImage(true);
      const compressed = await compressBrandImage(file);
      if (!compressed.dataUrl.startsWith('data:image/')) {
        throw new Error('Invalid compressed image');
      }

      setBranding((prev) => ({ ...prev, botAvatarUrl: compressed.dataUrl }));
      toast.success(`Image optimized: ${compressed.beforeKb}KB -> ${compressed.afterKb}KB. Save to apply.`);
    } catch (error: any) {
      console.error('Image upload/compression failed:', error);
      toast.error(error?.message || 'Failed to process image');
    } finally {
      setUploadingImage(false);
    }
  };

  const previewName = useMemo(() => branding.botDisplayName || 'Saya Premium', [branding.botDisplayName]);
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
          <div className="mb-8 flex items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-black text-gray-900 dark:text-white flex items-center gap-2">
                <Wand2 className="w-7 h-7 text-amber-400" />
                Branding Studio
              </h1>
              <p className="text-gray-600 dark:text-gray-400 mt-1">
                Build a premium identity for your bot profile with custom avatar, naming, colors, and visual style.
              </p>
            </div>
            <button
              onClick={handleSave}
              disabled={saving || uploadingImage}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-pink-500 text-white font-bold flex items-center gap-2 shadow-lg shadow-pink-500/20 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Branding'}
            </button>
          </div>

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
                  <label className="block text-sm font-bold mb-2 text-gray-700 dark:text-gray-300">Avatar / Brand Logo</label>
                  <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-2">
                    <input
                      value={branding.botAvatarUrl}
                      onChange={(e) => setBranding((s) => ({ ...s, botAvatarUrl: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 outline-none focus:ring-4 focus:ring-pink-500/10 dark:text-white"
                      placeholder="https://... or upload below"
                    />
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploadingImage}
                      className="px-4 py-2.5 rounded-xl bg-gray-900 text-white dark:bg-white dark:text-black font-bold flex items-center justify-center gap-2"
                    >
                      <ImagePlus className="w-4 h-4" />
                      {uploadingImage ? 'Optimizing...' : 'Upload'}
                    </button>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => onFilePicked(e.target.files?.[0] || null)}
                  />
                  <p className="mt-2 text-[11px] text-gray-500 dark:text-gray-400">
                    Images are auto-compressed before save for faster loading and reliable database storage.
                  </p>
                  <div
                    className={`mt-2 rounded-lg border px-3 py-2 text-[11px] ${
                      avatarStatus.tone === 'success'
                        ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-300'
                        : avatarStatus.tone === 'warn'
                          ? 'border-amber-400/40 bg-amber-500/10 text-amber-300'
                          : avatarStatus.tone === 'danger'
                            ? 'border-rose-400/40 bg-rose-500/10 text-rose-300'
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

                <div className="mt-4 rounded-2xl border border-white/15 bg-black/25 backdrop-blur-md p-4">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-11 h-11 rounded-xl overflow-hidden border"
                      style={{ borderColor: branding.accentColor }}
                    >
                      {branding.botAvatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={branding.botAvatarUrl} alt="brand avatar" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-slate-700 to-slate-900 flex items-center justify-center text-white">
                          <Gem className="w-5 h-5" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="font-black text-white truncate">{previewName}</div>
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
