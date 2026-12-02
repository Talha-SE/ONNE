import { useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { createPortal } from 'react-dom';
import Head from 'next/head';
import DashboardLayout from '@/components/DashboardLayout';
import StatsCard from '@/components/StatsCard';
import LoadingScreen from '@/components/LoadingScreen';
import { fetchModerationStats, fetchAppeals, reviewAppeal, fetchGuildSettings, updateGuildSettings, fetchGuildChannels } from '@/utils/api';
import { 
  Shield, 
  CheckCircle, 
  XCircle,
  Clock,
  AlertTriangle,
  Activity,
  AlertOctagon,
  Ban,
  ChevronDown,
  Search,
  Check,
  Settings as SettingsIcon,
  MessageSquare,
  Lock,
  Eye,
  Bell,
  Info,
  X
} from 'lucide-react';

const InfoPopover = ({ title, description }: { title: string; description: string }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const modalContent = (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
           <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/40 dark:bg-black/80 backdrop-blur-md"
              onClick={(e) => {
                  e.stopPropagation();
                  setIsOpen(false);
              }}
           />
           <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-sm bg-card dark:bg-gray-900 border border-border/50 dark:border-white/10 rounded-2xl p-6 shadow-[0_0_50px_-12px_rgba(0,0,0,0.5)] dark:shadow-[0_0_50px_-12px_rgba(0,0,0,0.8)]"
              onClick={(e) => e.stopPropagation()}
           >
              <div className="flex items-start gap-4">
                 <div className="p-3 bg-primary/10 rounded-xl text-primary shrink-0">
                    <Info className="w-6 h-6" />
                 </div>
                 <div className="space-y-2 pr-6">
                    <h3 className="text-lg font-bold text-foreground dark:text-white leading-tight">
                       {title}
                    </h3>
                    <p className="text-sm text-muted-foreground dark:text-gray-400 leading-relaxed">
                       {description}
                    </p>
                 </div>
                 <button 
                    onClick={() => setIsOpen(false)}
                    className="absolute top-4 right-4 text-muted-foreground/50 hover:text-foreground transition-colors p-1"
                 >
                    <X className="w-5 h-5" />
                 </button>
              </div>
           </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setIsOpen(true);
        }}
        className="ml-2 p-1.5 text-muted-foreground/40 hover:text-primary transition-colors rounded-full hover:bg-primary/10 focus:outline-none"
        aria-label="More information"
      >
        <Info className="w-4 h-4" />
      </button>

      {mounted && createPortal(modalContent, document.body)}
    </>
  );
};

const TOXICITY_THRESHOLD_MIN = 0.1;
const TOXICITY_THRESHOLD_MAX = 1.0;

const thresholdToAggressiveness = (threshold: number) => {
  const clampedThreshold = Math.min(Math.max(threshold, TOXICITY_THRESHOLD_MIN), TOXICITY_THRESHOLD_MAX);
  return ((TOXICITY_THRESHOLD_MAX - clampedThreshold) / (TOXICITY_THRESHOLD_MAX - TOXICITY_THRESHOLD_MIN)) * 100;
};

const aggressivenessToThreshold = (aggressiveness: number) => {
  const clampedAggressiveness = Math.min(Math.max(aggressiveness, 0), 100);
  return TOXICITY_THRESHOLD_MAX - (clampedAggressiveness / 100) * (TOXICITY_THRESHOLD_MAX - TOXICITY_THRESHOLD_MIN);
};

type SensitivityMode = 'toxicity' | 'image';

const getSensitivityMeta = (mode: SensitivityMode, value: number) => {
  const clamped = Math.min(Math.max(value, 0), 100);

  if (clamped < 20) {
    return {
      label: 'Relaxed',
      toneClass: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 border-emerald-500/20',
      description: mode === 'toxicity'
        ? 'Flags only clear abuse. Casual chat is mostly allowed.'
        : 'Flags only clearly unsafe images. Fewer false positives.',
    };
  }
  if (clamped < 40) {
    return {
      label: 'Balanced',
      toneClass: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-300 border-cyan-500/20',
      description: mode === 'toxicity'
        ? 'Good baseline for most servers.'
        : 'Good default for mixed community media.',
    };
  }
  if (clamped < 60) {
    return {
      label: 'Guarded',
      toneClass: 'bg-blue-500/10 text-blue-600 dark:text-blue-300 border-blue-500/20',
      description: mode === 'toxicity'
        ? 'Catches more borderline insults and harassment.'
        : 'Catches more questionable image content.',
    };
  }
  if (clamped < 80) {
    return {
      label: 'Strict',
      toneClass: 'bg-amber-500/10 text-amber-600 dark:text-amber-300 border-amber-500/20',
      description: mode === 'toxicity'
        ? 'Strong protection. More sensitive to risky language.'
        : 'Strong protection. More sensitive to visual risk.',
    };
  }
  return {
    label: 'Ultra Strict',
    toneClass: 'bg-rose-500/10 text-rose-600 dark:text-rose-300 border-rose-500/20',
    description: mode === 'toxicity'
      ? 'Maximum strictness. Best for high-risk servers.'
      : 'Maximum strictness. Best for strict content control.',
  };
};

interface SensitivityControlProps {
  mode: SensitivityMode;
  value: number;
  onChange: (value: number) => void;
}

const SensitivityControl = ({ mode, value, onChange }: SensitivityControlProps) => {
  const clamped = Math.min(Math.max(value, 0), 100);
  const meta = getSensitivityMeta(mode, clamped);
  const triggerThreshold = aggressivenessToThreshold(clamped);
  const presets = [20, 40, 65, 90];

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-end gap-3">
        <label className="text-sm font-bold text-foreground/80 dark:text-gray-300">Sensitivity Threshold</label>
        <div className="flex items-center gap-2">
          <span className="px-2 py-0.5 bg-primary/10 dark:bg-primary/20 text-primary dark:text-primary text-xs font-bold rounded-lg border border-primary/10 dark:border-primary/20">
            {Math.round(clamped)}%
          </span>
          <span className={`px-2 py-0.5 text-[11px] font-bold rounded-lg border ${meta.toneClass}`}>
            {meta.label}
          </span>
        </div>
      </div>

      <div className="p-3 rounded-xl border border-border/50 dark:border-white/10 bg-muted/30 dark:bg-white/[0.03]">
        <p className="text-xs font-semibold text-foreground dark:text-white">
          {meta.description}
        </p>
        <p className="text-[11px] mt-1 text-muted-foreground dark:text-gray-400">
          Trigger score: <span className="font-bold text-foreground dark:text-white">{triggerThreshold.toFixed(2)}</span> or higher
        </p>
      </div>

      <input
        type="range"
        min="0"
        max="100"
        step="1"
        value={Math.round(clamped)}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full h-2 bg-muted dark:bg-black/40 rounded-lg appearance-none cursor-pointer accent-primary"
      />

      <div className="flex justify-between text-[10px] font-bold text-muted-foreground/60 uppercase tracking-widest">
        <span>Relaxed</span>
        <span>Balanced</span>
        <span>Strict</span>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {presets.map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => onChange(preset)}
            className={`px-2 py-1.5 rounded-lg border text-xs font-bold transition-colors ${
              Math.round(clamped) === preset
                ? 'border-primary/50 bg-primary/10 text-primary'
                : 'border-border/50 dark:border-white/10 text-muted-foreground hover:text-foreground hover:bg-muted/50 dark:hover:bg-white/5'
            }`}
          >
            {preset}%
          </button>
        ))}
      </div>
    </div>
  );
};

const getAntiSpamProfile = (maxMentions: number, maxLinks: number) => {
  const safeMentions = Number.isFinite(maxMentions) ? Math.max(1, Math.min(20, maxMentions)) : 5;
  const safeLinks = Number.isFinite(maxLinks) ? Math.max(0, Math.min(10, maxLinks)) : 3;

  const mentionStrictness = (20 - safeMentions) / 19;
  const linkStrictness = (10 - safeLinks) / 10;
  const score = (mentionStrictness * 0.6) + (linkStrictness * 0.4);

  if (score >= 0.75) {
    return {
      label: 'Strict Guard',
      style: 'bg-rose-500/10 text-rose-600 dark:text-rose-300 border-rose-500/20',
      description: 'Aggressively blocks mention/link bursts. Best for raid-prone servers.',
    };
  }
  if (score >= 0.45) {
    return {
      label: 'Balanced Guard',
      style: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-300 border-cyan-500/20',
      description: 'Balanced protection for active communities.',
    };
  }
  return {
    label: 'Relaxed Guard',
    style: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 border-emerald-500/20',
    description: 'Allows more chat freedom, blocks obvious spam.',
  };
};

const getAntiRaidRiskMeta = (riskThreshold: number) => {
  const score = Number.isFinite(riskThreshold) ? Math.max(35, Math.min(95, riskThreshold)) : 60;

  if (score <= 45) {
    return {
      label: 'Easy Trigger',
      style: 'bg-rose-500/10 text-rose-600 dark:text-rose-300 border-rose-500/20',
      description: 'Lower minimum risk required. Triggers faster.',
    };
  }
  if (score <= 60) {
    return {
      label: 'Balanced Trigger',
      style: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-300 border-cyan-500/20',
      description: 'Moderate minimum risk required.',
    };
  }
  if (score <= 75) {
    return {
      label: 'Cautious Trigger',
      style: 'bg-blue-500/10 text-blue-600 dark:text-blue-300 border-blue-500/20',
      description: 'Higher minimum risk required.',
    };
  }
  return {
    label: 'Hard Trigger',
    style: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 border-emerald-500/20',
    description: 'Very high minimum risk required. Triggers least often.',
  };
};

const getAntiRaidActionMeta = (action: string, durationMinutes: number) => {
  const safeDuration = Math.max(5, Math.min(120, Number(durationMinutes) || 30));
  if (action === 'kick') {
    return {
      label: 'Kick Mode',
      description: `When triggered, suspicious new joins are kicked for up to ${safeDuration} minutes while defense stays active.`,
    };
  }
  if (action === 'ban') {
    return {
      label: 'Ban Mode',
      description: `When triggered, suspicious new joins are banned for up to ${safeDuration} minutes while defense stays active.`,
    };
  }
  if (action === 'verify') {
    return {
      label: 'Verify Mode',
      description: `When triggered, suspicious joins are temporarily muted and must pass verification within the ${safeDuration} minute defense window.`,
    };
  }
  return {
    label: 'Isolation Mode',
    description: `When triggered, suspicious joins are timed out during the ${safeDuration} minute defense window.`,
  };
};

const getJoinVelocityMeta = (joinThreshold: number) => {
  const safe = Math.max(5, Math.min(100, Number(joinThreshold) || 10));
  if (safe <= 15) {
    return 'Risk rises quickly from join spikes.';
  }
  if (safe <= 40) {
    return 'Balanced baseline for medium to active servers.';
  }
  return 'Risk rises slower from join spikes. Better for very large servers.';
};

const getAccountAgeMeta = (accountAgeDays: number) => {
  const safe = Math.max(0, Math.min(30, Number(accountAgeDays) || 0));
  if (safe === 0) return 'Account age is not used in risk scoring.';
  if (safe <= 3) return 'Only very new accounts add extra risk.';
  if (safe <= 10) return 'Newer accounts add moderate risk weight.';
  return 'Even fairly new accounts contribute to risk score.';
};

interface CustomSelectProps {
  label?: string;
  value: string;
  options: { label: string; value: string }[];
  onChange: (value: string) => void;
  isOpen: boolean;
  onToggle: () => void;
  placeholder?: string;
  icon?: any;
}

const CustomSelect = ({ label, value, options, onChange, isOpen, onToggle, placeholder = "Select an option", icon: Icon }: CustomSelectProps) => {
  const selectedOption = options.find(opt => opt.value === value);

  return (
    <div className={`relative ${isOpen ? 'z-[1001]' : 'z-0'}`}>
      {label && <label className="block text-sm font-medium mb-2 text-foreground dark:text-gray-300">{label}</label>}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggle();
        }}
        className={`custom-select-trigger w-full flex items-center justify-between px-4 py-2.5 bg-card dark:bg-white/5 border border-border/50 dark:border-white/10 rounded-xl transition-all duration-200 hover:bg-muted/50 dark:hover:bg-white/10 ${
          isOpen ? 'ring-2 ring-primary/20 border-primary/50' : ''
        }`}
      >
        <div className="flex items-center gap-3 truncate">
          {Icon && <Icon className="w-4 h-4 text-muted-foreground" />}
          <span className={`text-sm truncate ${selectedOption ? 'text-foreground dark:text-white font-medium' : 'text-muted-foreground'}`}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </div>
        <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="custom-select-dropdown absolute z-50 w-full mt-2 p-1.5 bg-card border border-border/50 dark:border-white/10 rounded-xl shadow-2xl shadow-black/5 dark:shadow-black/50 overflow-hidden"
            >
            <div className="max-h-60 overflow-y-auto custom-scrollbar space-y-0.5">
              {options.length > 0 ? (
                options.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onChange(opt.value);
                      onToggle();
                    }}
                    className={`w-full flex items-center justify-between p-2.5 rounded-lg transition-colors ${
                      value === opt.value 
                        ? 'bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary font-bold' 
                        : 'hover:bg-muted/50 dark:hover:bg-white/5 text-foreground dark:text-gray-300'
                    }`}
                  >
                    <span className="text-sm">{opt.label}</span>
                    {value === opt.value && <Check className="w-4 h-4" />}
                  </button>
                ))
              ) : (
                <div className="py-4 text-center text-xs text-muted-foreground">No options available</div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default function Moderation() {
  const [selectedGuildId, setSelectedGuildId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'logs' | 'appeals' | 'settings'>('settings');
  const [stats, setStats] = useState<any>(null);
  const [appeals, setAppeals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<any>(null);
  const [channels, setChannels] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest('.custom-select-dropdown') && !target.closest('.custom-select-trigger')) {
        setActiveDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const loadData = useCallback(async (guildId: string) => {
    setLoading(true);
    try {
      const [statsData, appealsData, settingsData, channelsData] = await Promise.all([
        fetchModerationStats(guildId),
        fetchAppeals(guildId),
        fetchGuildSettings(guildId),
        fetchGuildChannels(guildId)
      ]);
      setStats(statsData);
      setAppeals(appealsData.appeals || []);
      setSettings(settingsData);
      setChannels(channelsData || []);
    } catch (error) {
      console.error('Failed to load moderation data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const savedGuildId = localStorage.getItem('saya_selected_guild');
    if (savedGuildId) {
      setSelectedGuildId(savedGuildId);
      loadData(savedGuildId);
    } else {
      setLoading(false);
    }
    
    const handleGuildChange = (e: any) => {
      const guildId = e.detail?.guildId;
      if (guildId) {
        setSelectedGuildId(guildId);
        loadData(guildId);
      }
    };
    
    window.addEventListener('guildChanged', handleGuildChange);
    return () => window.removeEventListener('guildChanged', handleGuildChange);
  }, [loadData]);

  const handleReviewAppeal = async (appealId: string, status: 'approved' | 'rejected') => {
    if (!selectedGuildId) return;
    try {
      await reviewAppeal(selectedGuildId, appealId, { status });
      setAppeals(appeals.map(a => a._id === appealId ? { ...a, status } : a));
    } catch (error) {
      console.error('Failed to review appeal:', error);
    }
  };

  const handleSaveSettings = async () => {
    if (!selectedGuildId || !settings) return;
    setSaving(true);
    try {
      await updateGuildSettings(selectedGuildId, { 
        moderation: settings.moderation,
        modLogChannelId: settings.modLogChannelId
      });
      // Reload to ensure sync
      const updated = await fetchGuildSettings(selectedGuildId);
      setSettings(updated);
    } catch (error) {
      console.error('Failed to save settings:', error);
    } finally {
      setSaving(false);
    }
  };

  const updateModSetting = (category: string, field: string, value: any) => {
    setSettings({
      ...settings,
      moderation: {
        ...settings.moderation,
        [category]: {
          ...settings.moderation?.[category],
          [field]: value
        }
      }
    });
  };

  const updateModerationField = (field: string, value: any) => {
    setSettings({
      ...settings,
      moderation: {
        ...settings.moderation,
        [field]: value
      }
    });
  };

  const antiSpamProfile = getAntiSpamProfile(
    Number(settings?.moderation?.antiSpam?.maxMentions ?? 5),
    Number(settings?.moderation?.antiSpam?.maxLinks ?? 3)
  );
  const antiRaidRiskMeta = getAntiRaidRiskMeta(Number(settings?.moderation?.antiRaid?.riskThreshold ?? 60));
  const antiRaidDuration = Number(settings?.moderation?.antiRaid?.lockdownDuration ?? 30);
  const antiRaidAction = String(settings?.moderation?.antiRaid?.action || 'lockdown');
  const antiRaidActionMeta = getAntiRaidActionMeta(antiRaidAction, antiRaidDuration);
  const joinVelocityMeta = getJoinVelocityMeta(Number(settings?.moderation?.antiRaid?.joinThreshold ?? 10));
  const accountAgeMeta = getAccountAgeMeta(Number(settings?.moderation?.antiRaid?.accountAgeDays ?? 7));

  if (loading) {
    return (
      <DashboardLayout>
        <LoadingScreen message="Loading moderation panel..." />
      </DashboardLayout>
    );
  }

  if (!selectedGuildId) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center h-[60vh] text-center max-w-md mx-auto">
          <div className="w-24 h-24 bg-primary/10 dark:bg-primary/20 rounded-3xl flex items-center justify-center mb-6 border border-primary/20 dark:border-primary/20">
            <Shield className="w-12 h-12 text-primary dark:text-primary-foreground" />
          </div>
          <h2 className="text-2xl font-bold text-foreground dark:text-white mb-2">Select a Server</h2>
          <p className="text-muted-foreground dark:text-gray-400 mb-8">
            Please select a server from the sidebar to access its moderation tools and security settings.
          </p>
          <div className="flex gap-3">
            <div className="px-4 py-2 bg-muted dark:bg-white/5 rounded-xl text-sm font-bold text-muted-foreground">
              Dashboard
            </div>
            <div className="px-4 py-2 bg-primary text-primary-foreground rounded-xl text-sm font-bold shadow-lg shadow-primary/20">
              Moderation
            </div>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <Head>
        <title>Moderation - Saya</title>
      </Head>

      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold mb-2 text-foreground dark:text-white">Moderation Panel</h1>
          <p className="text-muted-foreground dark:text-gray-400">
            Monitor and manage server moderation with smart automated tools
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
          <StatsCard
            title="Total Actions"
            value={(stats?.totalActions || 0).toString()}
            icon={Shield}
            color="blue"
          />
          <StatsCard
            title="Pending Appeals"
            value={appeals.filter(a => a.status === 'pending').length.toString()}
            icon={Clock}
            color="orange"
            trend={appeals.filter(a => a.status === 'pending').length > 0 ? "Action Required" : "All Clear"}
            trendUp={appeals.filter(a => a.status === 'pending').length === 0}
          />
          <StatsCard
            title="Detection Accuracy"
            value={`${Math.round(stats?.aiAccuracy || 100)}%`}
            icon={CheckCircle}
            color="green"
            trend="High Performance"
            trendUp={true}
          />
        </div>

        {/* Tabs */}
        <div className="relative border-b border-border/50 dark:border-white/5 overflow-x-auto scrollbar-hide">
          <nav className="-mb-px flex space-x-8 min-w-max px-4 sm:px-0">
            {[
              { id: 'settings', label: 'Settings', icon: SettingsIcon },
              { id: 'logs', label: 'Moderation Logs', icon: Activity },
              { id: 'appeals', label: 'Appeals', icon: MessageSquare, badge: appeals.filter(a => a.status === 'pending').length },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`group relative py-4 px-1 flex items-center gap-2 border-b-2 font-bold text-sm transition-all duration-200 ${
                  activeTab === tab.id
                    ? 'border-primary text-primary dark:text-primary-foreground'
                    : 'border-transparent text-muted-foreground hover:text-foreground dark:text-gray-400 hover:border-border'
                }`}
              >
                <tab.icon className={`w-4 h-4 ${activeTab === tab.id ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground'}`} />
                {tab.label}
                {tab.badge ? (
                  <span className={`ml-2 px-2 py-0.5 text-[10px] font-bold rounded-full transition-colors ${
                    activeTab === tab.id 
                      ? 'bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary' 
                      : 'bg-muted text-muted-foreground dark:bg-white/5 dark:text-gray-400'
                  }`}>
                    {tab.badge}
                  </span>
                ) : null}
                {activeTab === tab.id && (
                  <motion.div
                    layoutId="activeTab"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary"
                  />
                )}
              </button>
            ))}
          </nav>
        </div>

        {/* Content */}
        <AnimatePresence mode="wait">
          {activeTab === 'appeals' && (
            <motion.div
              key="appeals"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              {appeals.length === 0 ? (
                <div className="text-center py-20 bg-card/50 dark:bg-white/5 rounded-2xl border border-dashed border-border dark:border-white/10">
                  <MessageSquare className="w-12 h-12 text-muted-foreground/30 dark:text-gray-600 mx-auto mb-4" />
                  <p className="text-muted-foreground dark:text-gray-400 font-medium">No appeals found.</p>
                </div>
              ) : (
                appeals.map((appeal) => (
                  <motion.div
                    key={appeal._id}
                    layout
                    className="bg-card p-6 rounded-2xl border border-border/50 dark:border-white/10 shadow-sm hover:shadow-md transition-shadow"
                  >
                    <div className="flex justify-between items-start">
                      <div className="space-y-3">
                        <div className="flex items-center gap-3">
                          <span className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-lg ${
                            appeal.status === 'approved' ? 'bg-green-100 text-green-700 dark:bg-green-500/10 dark:text-green-400' :
                            appeal.status === 'rejected' ? 'bg-red-100 text-red-700 dark:bg-red-500/10 dark:text-red-400' :
                            'bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400'
                          }`}>
                            {appeal.status}
                          </span>
                          <span className="text-xs text-muted-foreground font-medium flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {new Date(appeal.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <div>
                          <p className="text-xs font-bold text-muted-foreground/50 dark:text-gray-500 uppercase tracking-widest mb-1">Appeal Reason</p>
                          <p className="font-medium text-foreground dark:text-white text-lg">{appeal.appealReason}</p>
                        </div>
                        <div className="p-4 bg-muted/30 dark:bg-black/20 rounded-xl border border-border/50 dark:border-white/5">
                          <p className="text-[10px] font-bold text-muted-foreground/50 uppercase tracking-widest mb-2 flex items-center gap-2">
                            <AlertOctagon className="w-3 h-3" />
                            Original Flagged Content
                          </p>
                          <p className="text-sm text-foreground/80 dark:text-gray-300 italic">"{appeal.originalContent}"</p>
                        </div>
                      </div>
                      {appeal.status === 'pending' && (
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleReviewAppeal(appeal._id, 'approved')}
                            className="p-3 bg-green-50 dark:bg-green-500/10 text-green-600 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-500/20 rounded-xl transition-colors border border-green-200/50 dark:border-green-500/20"
                            title="Approve Appeal"
                          >
                            <CheckCircle className="w-6 h-6" />
                          </button>
                          <button
                            onClick={() => handleReviewAppeal(appeal._id, 'rejected')}
                            className="p-3 bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-500/20 rounded-xl transition-colors border border-red-200/50 dark:border-red-500/20"
                            title="Reject Appeal"
                          >
                            <XCircle className="w-6 h-6" />
                          </button>
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))
              )}
            </motion.div>
          )}

          {activeTab === 'logs' && (
            <motion.div
              key="logs"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="text-center py-20 bg-card/50 dark:bg-white/5 rounded-2xl border border-dashed border-border dark:border-white/10"
            >
              <Activity className="w-12 h-12 text-muted-foreground/30 dark:text-gray-600 mx-auto mb-4" />
              <p className="text-muted-foreground dark:text-gray-400 font-medium italic">Logs visualization coming soon.</p>
            </motion.div>
          )}

          {activeTab === 'settings' && settings?.moderation && (
            <motion.div
              key="settings"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-8"
            >
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-foreground dark:text-white flex items-center gap-2">
                    <SettingsIcon className="w-6 h-6 text-primary" />
                    Moderation Settings
                  </h2>
                  <p className="text-sm text-muted-foreground dark:text-gray-400">Configure how Saya handles server security</p>
                </div>
                <button
                  onClick={handleSaveSettings}
                  disabled={saving}
                  className="w-full sm:w-auto px-6 py-2.5 bg-primary hover:bg-primary/90 text-primary-foreground font-bold rounded-xl transition-all shadow-lg shadow-primary/25 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {saving ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <CheckCircle className="w-5 h-5" />
                  )}
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Moderation Scope */}
                <div className="bg-card p-6 rounded-2xl border border-border/50 dark:border-white/5 space-y-6">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-primary/10 dark:bg-primary/20 rounded-xl text-primary dark:text-primary">
                      <Eye className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center">
                        <h3 className="font-bold text-foreground dark:text-white">Moderation Scope</h3>
                        <InfoPopover title="Moderation Scope" description="Define where the bot should be active. 'All Channels' monitors everything, while 'Selected Only' lets you pick specific text channels to watch." />
                      </div>
                      <p className="text-xs text-muted-foreground dark:text-gray-400">Choose which channels the bot monitors</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 p-1 bg-muted/50 dark:bg-black/20 rounded-xl">
                    <button
                      onClick={() => updateModerationField('moderationScope', 'all')}
                      className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${
                        settings.moderation.moderationScope === 'all' || !settings.moderation.moderationScope
                          ? 'bg-card text-primary shadow-sm dark:bg-white/10 dark:text-white'
                          : 'text-muted-foreground hover:text-foreground dark:hover:text-gray-300'
                      }`}
                    >
                      All Channels
                    </button>
                    <button
                      onClick={() => updateModerationField('moderationScope', 'selected')}
                      className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${
                        settings.moderation.moderationScope === 'selected'
                          ? 'bg-card text-primary shadow-sm dark:bg-white/10 dark:text-white'
                          : 'text-muted-foreground hover:text-foreground dark:hover:text-gray-300'
                      }`}
                    >
                      Selected Only
                    </button>
                  </div>

                  <AnimatePresence>
                    {settings.moderation.moderationScope === 'selected' && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="space-y-3 overflow-hidden"
                      >
                        <div className="relative">
                          <Search className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
                          <input 
                            type="text" 
                            placeholder="Search channels..." 
                            className="w-full pl-9 pr-4 py-2 bg-muted/50 dark:bg-black/20 border border-border/50 dark:border-white/10 rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary/20 text-foreground"
                          />
                        </div>
                        <div className="grid grid-cols-1 gap-1 max-h-48 overflow-y-auto custom-scrollbar p-1">
                          {channels.map((channel) => (
                            <label key={channel.id} className="group flex items-center justify-between p-2.5 hover:bg-muted/50 dark:hover:bg-white/5 rounded-xl cursor-pointer transition-colors border border-transparent hover:border-border/50 dark:hover:border-white/10">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 flex items-center justify-center bg-muted dark:bg-white/5 rounded-lg text-muted-foreground group-hover:text-primary transition-colors">
                                  <span className="text-xs font-bold">#</span>
                                </div>
                                <span className="text-sm font-medium text-foreground dark:text-gray-300">
                                  {channel.name}
                                </span>
                              </div>
                              <input
                                type="checkbox"
                                checked={settings.moderation.monitoredChannels?.includes(channel.id) || false}
                                onChange={(e) => {
                                  const current = settings.moderation.monitoredChannels || [];
                                  const updated = e.target.checked
                                    ? [...current, channel.id]
                                    : current.filter((id: string) => id !== channel.id);
                                  updateModerationField('monitoredChannels', updated);
                                }}
                                className="w-5 h-5 rounded-lg border-border/50 dark:border-white/10 text-primary focus:ring-primary/20 bg-transparent"
                              />
                            </label>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Logging */}
                <div className="bg-card p-6 rounded-2xl border border-border/50 dark:border-white/5 space-y-6">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-amber-100 dark:bg-amber-500/10 rounded-xl text-amber-600 dark:text-amber-400">
                      <Bell className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center">
                        <h3 className="font-bold text-foreground dark:text-white">Moderation Logging</h3>
                        <InfoPopover title="Moderation Logging" description="Select a channel where the bot will post reports of all moderation actions (bans, kicks, warnings, auto-mod triggers). Ideally, this should be a private channel visible only to staff." />
                      </div>
                      <p className="text-xs text-muted-foreground dark:text-gray-400">Where moderation actions are recorded</p>
                    </div>
                  </div>

                  <CustomSelect
                    label="Mod Log Channel"
                    value={settings.modLogChannelId || ''}
                    options={channels.map(ch => ({ label: `#${ch.name}`, value: ch.id }))}
                    onChange={(val) => setSettings({ ...settings, modLogChannelId: val })}
                    isOpen={activeDropdown === 'modLog'}
                    onToggle={() => setActiveDropdown(activeDropdown === 'modLog' ? null : 'modLog')}
                    placeholder="Select a logging channel"
                  />
                  
                  <div className="flex items-start gap-3 p-4 bg-primary/5 dark:bg-primary/5 rounded-xl border border-primary/10 dark:border-primary/10">
                    <AlertTriangle className="w-5 h-5 text-primary mt-0.5" />
                    <p className="text-xs text-primary dark:text-primary leading-relaxed font-medium">
                      All automated and manual moderation actions will be detailed in this channel for your staff to review.
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-4">
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-2 bg-indigo-100 dark:bg-indigo-500/10 rounded-xl text-indigo-600 dark:text-indigo-400">
                    <Lock className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-foreground dark:text-white">Auto-Moderation Rules</h2>
                    <p className="text-sm text-muted-foreground dark:text-gray-400">Automated smart security enforcement</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative">
                  {/* Toxicity */}
                    <div className={`bg-card p-6 rounded-2xl border border-border/50 dark:border-white/5 hover:border-primary/30 transition-all group relative ${activeDropdown === 'toxicityAction' ? 'z-[1000]' : 'z-0'}`}>
                    <div className="flex items-start justify-between mb-6">
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-red-100 dark:bg-red-900/30 rounded-2xl group-hover:scale-110 transition-transform">
                          <AlertTriangle className="w-6 h-6 text-red-600 dark:text-red-400" />
                        </div>
                        <div>
                          <div className="flex items-center">
                            <h3 className="font-bold text-foreground dark:text-white text-lg">Toxicity Detection</h3>
                            <InfoPopover title="Toxicity Detection" description="Analyzes message sentiment, slang, obfuscated profanity, and harassment locally in real time without using AI tokens. Set the sensitivity threshold to determine how strict detection should be." />
                          </div>
                          <p className="text-xs text-muted-foreground dark:text-gray-400">Real-time smart toxicity &amp; slang analysis</p>
                        </div>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          className="sr-only peer"
                          checked={settings.moderation.toxicity?.enabled || false}
                          onChange={(e) => updateModSetting('toxicity', 'enabled', e.target.checked)}
                        />
                        <div className="w-12 h-6 bg-muted peer-focus:outline-none rounded-full peer dark:bg-white/5 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary shadow-inner"></div>
                      </label>
                    </div>

                    <AnimatePresence>
                      {settings.moderation.toxicity?.enabled && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="space-y-6 pt-2"
                        >
                          <CustomSelect
                            label="Action"
                            value={settings.moderation.toxicity?.action || 'delete'}
                            options={[
                              { label: 'Delete Message', value: 'delete' },
                              { label: 'Warn User', value: 'warn' },
                              { label: 'Timeout (1h)', value: 'timeout' },
                              { label: 'Ban User', value: 'ban' }
                            ]}
                            onChange={(val) => updateModSetting('toxicity', 'action', val)}
                            isOpen={activeDropdown === 'toxicityAction'}
                            onToggle={() => setActiveDropdown(activeDropdown === 'toxicityAction' ? null : 'toxicityAction')}
                          />
                          
                          <SensitivityControl
                            mode="toxicity"
                            value={Math.round(thresholdToAggressiveness(settings.moderation.toxicity?.threshold || 0.8))}
                            onChange={(val) => updateModSetting('toxicity', 'threshold', aggressivenessToThreshold(val))}
                          />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Image Analysis */}
                  <div className={`bg-card p-6 rounded-2xl border border-border/50 dark:border-white/5 hover:border-primary/30 transition-all group relative ${activeDropdown === 'imageAnalysisAction' ? 'z-[1000]' : 'z-0'}`}>
                    <div className="flex items-start justify-between mb-6">
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-purple-100 dark:bg-purple-900/30 rounded-2xl group-hover:scale-110 transition-transform">
                          <Eye className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                        </div>
                        <div>
                          <div className="flex items-center">
                            <h3 className="font-bold text-foreground dark:text-white text-lg">Image Analysis</h3>
                            <InfoPopover title="Image Analysis" description="Automatically scans uploaded images for Not Safe For Work (NSFW) content, gore, or other inappropriate visual material using computer vision." />
                          </div>
                          <p className="text-xs text-muted-foreground dark:text-gray-400">Scan images for toxicity & NSFW</p>
                        </div>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          className="sr-only peer"
                          checked={settings.moderation.imageAnalysis?.enabled || false}
                          onChange={(e) => updateModSetting('imageAnalysis', 'enabled', e.target.checked)}
                        />
                        <div className="w-12 h-6 bg-muted peer-focus:outline-none rounded-full peer dark:bg-white/5 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary shadow-inner"></div>
                      </label>
                    </div>

                    <AnimatePresence>
                      {settings.moderation.imageAnalysis?.enabled && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="space-y-6 pt-2"
                        >
                          <CustomSelect
                            label="Action"
                            value={settings.moderation.imageAnalysis?.action || 'delete'}
                            options={[
                              { label: 'Delete Message', value: 'delete' },
                              { label: 'Warn User', value: 'warn' },
                              { label: 'Timeout (1h)', value: 'timeout' },
                              { label: 'Ban User', value: 'ban' }
                            ]}
                            onChange={(val) => updateModSetting('imageAnalysis', 'action', val)}
                            isOpen={activeDropdown === 'imageAnalysisAction'}
                            onToggle={() => setActiveDropdown(activeDropdown === 'imageAnalysisAction' ? null : 'imageAnalysisAction')}
                          />
                          
                          <SensitivityControl
                            mode="image"
                            value={Math.round(thresholdToAggressiveness(settings.moderation.imageAnalysis?.threshold || 0.8))}
                            onChange={(val) => updateModSetting('imageAnalysis', 'threshold', aggressivenessToThreshold(val))}
                          />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Anti-Raid */}
                  <div className={`bg-card p-6 rounded-2xl border border-border/50 dark:border-white/5 hover:border-primary/30 transition-all group relative ${activeDropdown === 'antiRaidAction' ? 'z-[1000]' : 'z-0'}`}>
                    <div className="flex items-start justify-between mb-6">
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-red-100 dark:bg-red-900/30 rounded-2xl group-hover:scale-110 transition-transform">
                          <Shield className="w-6 h-6 text-red-600 dark:text-red-400" />
                        </div>
                        <div>
                          <div className="flex items-center">
                            <h3 className="font-bold text-foreground dark:text-white text-lg">Anti-Raid System</h3>
                            <InfoPopover title="Anti-Raid System" description="Uses a multi-signal risk score: join velocity, account age risk, burst pattern, and repeated name patterns. When the score crosses your trigger, the selected defense action fires." />
                          </div>
                          <p className="text-xs text-muted-foreground dark:text-gray-400">Isolate new raiders automatically</p>
                        </div>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          className="sr-only peer"
                          checked={settings.moderation.antiRaid?.enabled || false}
                          onChange={(e) => updateModSetting('antiRaid', 'enabled', e.target.checked)}
                        />
                        <div className="w-12 h-6 bg-muted peer-focus:outline-none rounded-full peer dark:bg-white/5 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary shadow-inner"></div>
                      </label>
                    </div>

                    <AnimatePresence>
                      {settings.moderation.antiRaid?.enabled && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="space-y-6 pt-2"
                        >
                          <CustomSelect
                            label="Defense Action"
                            value={settings.moderation.antiRaid?.action || 'lockdown'}
                            options={[
                              { label: 'Isolation Mode (Temporary Timeout)', value: 'lockdown' },
                              { label: 'Kick New Joins', value: 'kick' },
                              { label: 'Ban New Joins', value: 'ban' },
                              { label: 'Verify Challenge (DM + Unlock)', value: 'verify' }
                            ]}
                            onChange={(val) => updateModSetting('antiRaid', 'action', val)}
                            isOpen={activeDropdown === 'antiRaidAction'}
                            onToggle={() => setActiveDropdown(activeDropdown === 'antiRaidAction' ? null : 'antiRaidAction')}
                          />

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            <div className="p-3 rounded-xl border border-border/50 dark:border-white/10 bg-muted/30 dark:bg-white/[0.03]">
                              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground/70">Current Mode</p>
                              <p className="mt-1 text-sm font-bold text-foreground dark:text-white">{antiRaidActionMeta.label}</p>
                            </div>
                            <div className="p-3 rounded-xl border border-border/50 dark:border-white/10 bg-muted/30 dark:bg-white/[0.03]">
                              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground/70">Trigger Rule</p>
                              <p className="mt-1 text-sm font-bold text-foreground dark:text-white">
                                Risk at or above {settings.moderation.antiRaid?.riskThreshold || 60}/100
                              </p>
                            </div>
                            <div className="p-3 rounded-xl border border-border/50 dark:border-white/10 bg-muted/30 dark:bg-white/[0.03]">
                              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground/70">Defense Window</p>
                              <p className="mt-1 text-sm font-bold text-foreground dark:text-white">
                                {settings.moderation.antiRaid?.lockdownDuration || 30} minutes
                              </p>
                            </div>
                          </div>

                          <div className="p-4 rounded-xl border border-border/50 dark:border-white/10 bg-muted/30 dark:bg-white/[0.03] space-y-3">
                            <div className="flex items-center justify-between gap-3">
                              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground/70">Risk Engine</span>
                              <span className={`px-2 py-0.5 text-[11px] font-bold rounded-lg border ${antiRaidRiskMeta.style}`}>
                                {antiRaidRiskMeta.label}
                              </span>
                            </div>
                            <p className="text-xs text-foreground dark:text-gray-200 leading-relaxed">
                              {antiRaidRiskMeta.description}
                            </p>
                            <p className="text-[11px] text-muted-foreground dark:text-gray-400 leading-relaxed">
                              {antiRaidActionMeta.description}
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {[
                                'Join velocity',
                                'Burst pattern (10s)',
                                'Account age risk',
                                'Repeated name patterns',
                              ].map((item) => (
                                <span key={item} className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-primary/10 dark:bg-primary/15 text-primary border border-primary/15 dark:border-primary/20">
                                  {item}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="space-y-4">
                            <div className="flex justify-between items-end">
                              <label className="text-sm font-bold text-foreground/80 dark:text-gray-300">Minimum Risk Required</label>
                              <span className="px-2 py-0.5 bg-primary/10 dark:bg-primary/20 text-primary dark:text-primary text-xs font-bold rounded-lg border border-primary/10 dark:border-primary/20">
                                {settings.moderation.antiRaid?.riskThreshold || 60}/100
                              </span>
                            </div>
                            <input
                              type="range"
                              min="35"
                              max="95"
                              step="1"
                              value={settings.moderation.antiRaid?.riskThreshold || 60}
                              onChange={(e) => updateModSetting('antiRaid', 'riskThreshold', parseFloat(e.target.value))}
                              className="w-full h-2 bg-muted dark:bg-black/40 rounded-lg appearance-none cursor-pointer accent-primary"
                            />
                            <p className="text-[11px] text-muted-foreground dark:text-gray-400">
                              Lower value triggers earlier. Higher value waits for stronger raid signals.
                            </p>
                            <div className="flex justify-between text-[10px] font-bold text-muted-foreground/50 uppercase tracking-widest">
                              <span>Easy Trigger (35)</span>
                              <span>Hard Trigger (95)</span>
                            </div>
                          </div>

                          <div className="space-y-4">
                            <div className="flex justify-between items-end">
                              <label className="text-sm font-bold text-foreground/80 dark:text-gray-300">Isolation Duration (Minutes)</label>
                              <span className="px-2 py-0.5 bg-primary/10 dark:bg-primary/20 text-primary dark:text-primary text-xs font-bold rounded-lg border border-primary/10 dark:border-primary/20">
                                {settings.moderation.antiRaid?.lockdownDuration || 30}m
                              </span>
                            </div>
                            <input
                              type="range"
                              min="5"
                              max="120"
                              step="5"
                              value={settings.moderation.antiRaid?.lockdownDuration || 30}
                              onChange={(e) => updateModSetting('antiRaid', 'lockdownDuration', parseFloat(e.target.value))}
                              className="w-full h-2 bg-muted dark:bg-black/40 rounded-lg appearance-none cursor-pointer accent-primary"
                            />
                            <p className="text-[11px] text-muted-foreground dark:text-gray-400">
                              How long defense remains active after a trigger.
                            </p>
                            <div className="flex justify-between text-[10px] font-bold text-muted-foreground/50 uppercase tracking-widest">
                              <span>Short (5m)</span>
                              <span>Long (2h)</span>
                            </div>
                          </div>
                          
                          <div className="space-y-4">
                            <div className="flex justify-between items-end">
                              <label className="text-sm font-bold text-foreground/80 dark:text-gray-300">Join Velocity Baseline</label>
                              <span className="px-2 py-0.5 bg-primary/10 dark:bg-primary/20 text-primary dark:text-primary text-xs font-bold rounded-lg border border-primary/10 dark:border-primary/20">
                                {settings.moderation.antiRaid?.joinThreshold || 10} joins/min
                              </span>
                            </div>
                            <input
                              type="range"
                              min="5"
                              max="100"
                              step="5"
                              value={settings.moderation.antiRaid?.joinThreshold || 10}
                              onChange={(e) => updateModSetting('antiRaid', 'joinThreshold', parseFloat(e.target.value))}
                              className="w-full h-2 bg-muted dark:bg-black/40 rounded-lg appearance-none cursor-pointer accent-primary"
                            />
                            <p className="text-[11px] text-muted-foreground dark:text-gray-400">
                              {joinVelocityMeta}
                            </p>
                            <div className="flex justify-between text-[10px] font-bold text-muted-foreground/50 uppercase tracking-widest">
                              <span>Faster Risk Growth (5)</span>
                              <span>Slower Risk Growth (100)</span>
                            </div>
                          </div>

                          <div className="space-y-4">
                            <div className="flex justify-between items-end">
                              <label className="text-sm font-bold text-foreground/80 dark:text-gray-300">Min Account Age</label>
                              <span className="px-2 py-0.5 bg-primary/10 dark:bg-primary/20 text-primary dark:text-primary text-xs font-bold rounded-lg border border-primary/10 dark:border-primary/20">
                                {settings.moderation.antiRaid?.accountAgeDays || 7} days
                              </span>
                            </div>
                            <input
                              type="range"
                              min="0"
                              max="30"
                              step="1"
                              value={settings.moderation.antiRaid?.accountAgeDays || 7}
                              onChange={(e) => updateModSetting('antiRaid', 'accountAgeDays', parseFloat(e.target.value))}
                              className="w-full h-2 bg-muted dark:bg-black/40 rounded-lg appearance-none cursor-pointer accent-primary"
                            />
                            <p className="text-[11px] text-muted-foreground dark:text-gray-400">
                              {accountAgeMeta}
                            </p>
                            <div className="flex justify-between text-[10px] font-bold text-muted-foreground/50 uppercase tracking-widest">
                              <span>New Accounts</span>
                              <span>Old Accounts</span>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Max Mentions */}
                    <div className={`bg-card p-6 rounded-2xl border border-border/50 dark:border-white/5 hover:border-primary/30 transition-all group relative ${activeDropdown === 'antiSpamAction' ? 'z-[1000]' : 'z-0'}`}>
                    <div className="flex items-start justify-between mb-6">
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-amber-100 dark:bg-amber-900/30 rounded-2xl group-hover:scale-110 transition-transform">
                          <Activity className="w-6 h-6 text-amber-600 dark:text-amber-400" />
                        </div>
                        <div>
                          <div className="flex items-center">
                            <h3 className="font-bold text-foreground dark:text-white text-lg">Anti-Spam</h3>
                            <InfoPopover title="Anti-Spam" description="Detects mention/link bursts plus modern flood patterns like repeated phrases, repeated tokens, long low-diversity messages, and punctuation floods." />
                          </div>
                          <p className="text-xs text-muted-foreground dark:text-gray-400">Prevent mention spam, link spam, and text floods</p>
                        </div>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          className="sr-only peer"
                          checked={settings.moderation.antiSpam?.enabled || false}
                          onChange={(e) => updateModSetting('antiSpam', 'enabled', e.target.checked)}
                        />
                        <div className="w-12 h-6 bg-muted peer-focus:outline-none rounded-full peer dark:bg-white/5 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary shadow-inner"></div>
                      </label>
                    </div>

                    <AnimatePresence>
                      {settings.moderation.antiSpam?.enabled && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="space-y-6 pt-2"
                        >
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <label className="text-xs font-bold text-muted-foreground/50 uppercase tracking-wider">Max Mentions</label>
                              <input
                                type="number"
                                value={settings.moderation.antiSpam?.maxMentions || 5}
                                onChange={(e) => updateModSetting('antiSpam', 'maxMentions', Math.max(1, Math.min(20, Number(e.target.value || 5))))}
                                className="w-full px-4 py-2 bg-muted/50 dark:bg-black/20 border border-border/50 dark:border-white/10 rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary/20 text-foreground"
                              />
                            </div>
                            <div className="space-y-2">
                              <label className="text-xs font-bold text-muted-foreground/50 uppercase tracking-wider">Max Links</label>
                              <input
                                type="number"
                                value={settings.moderation.antiSpam?.maxLinks || 3}
                                onChange={(e) => updateModSetting('antiSpam', 'maxLinks', Math.max(0, Math.min(10, Number(e.target.value || 3))))}
                                className="w-full px-4 py-2 bg-muted/50 dark:bg-black/20 border border-border/50 dark:border-white/10 rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary/20 text-foreground"
                              />
                            </div>
                          </div>

                          <div className="p-4 rounded-xl border border-border/50 dark:border-white/10 bg-muted/30 dark:bg-white/[0.03] space-y-3">
                            <div className="flex items-center justify-between gap-3">
                              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground/70">Current Protection</span>
                              <span className={`px-2 py-0.5 text-[11px] font-bold rounded-lg border ${antiSpamProfile.style}`}>
                                {antiSpamProfile.label}
                              </span>
                            </div>
                            <p className="text-xs text-foreground dark:text-gray-200 leading-relaxed">
                              {antiSpamProfile.description}
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {[
                                'Mention bursts',
                                'Link bursts',
                                'Repeated phrase loops',
                                'Repeated token flood',
                                'Punctuation/character flood',
                                'Long low-diversity spam',
                              ].map((item) => (
                                <span key={item} className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-primary/10 dark:bg-primary/15 text-primary border border-primary/15 dark:border-primary/20">
                                  {item}
                                </span>
                              ))}
                            </div>
                          </div>

                          <CustomSelect
                            label="Action"
                            value={settings.moderation.antiSpam?.action || 'warn'}
                            options={[
                              { label: 'Delete Message', value: 'delete' },
                              { label: 'Warn User', value: 'warn' },
                              { label: 'Timeout (1h)', value: 'timeout' },
                              { label: 'Ban User', value: 'ban' }
                            ]}
                            onChange={(val) => updateModSetting('antiSpam', 'action', val)}
                            isOpen={activeDropdown === 'antiSpamAction'}
                            onToggle={() => setActiveDropdown(activeDropdown === 'antiSpamAction' ? null : 'antiSpamAction')}
                          />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Anti-Link */}
                    <div className={`bg-card p-6 rounded-2xl border border-border/50 dark:border-white/5 hover:border-primary/30 transition-all group relative ${activeDropdown === 'antiLinkAction' ? 'z-[1000]' : 'z-0'}`}>
                    <div className="flex items-start justify-between mb-6">
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-2xl group-hover:scale-110 transition-transform">
                          <Ban className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                        </div>
                        <div>
                          <div className="flex items-center">
                            <h3 className="font-bold text-foreground dark:text-white text-lg">Anti-Link</h3>
                            <InfoPopover title="Anti-Link" description="Blocks users from posting links to other websites. You can whitelist specific domains (like youtube.com) to allow them while blocking everything else." />
                          </div>
                          <p className="text-xs text-muted-foreground dark:text-gray-400">Block unauthorized links</p>
                        </div>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          className="sr-only peer"
                          checked={settings.moderation.antiLink?.enabled || false}
                          onChange={(e) => updateModSetting('antiLink', 'enabled', e.target.checked)}
                        />
                        <div className="w-12 h-6 bg-muted peer-focus:outline-none rounded-full peer dark:bg-white/5 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary shadow-inner"></div>
                      </label>
                    </div>

                    <AnimatePresence>
                      {settings.moderation.antiLink?.enabled && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="space-y-6 pt-2"
                        >
                          <div className="space-y-2">
                            <label className="text-xs font-bold text-muted-foreground/50 uppercase tracking-wider">Allowed Domains</label>
                            <input
                              type="text"
                              placeholder="youtube.com, google.com"
                              value={settings.moderation.antiLink?.allowedDomains?.join(', ') || ''}
                              onChange={(e) => updateModSetting('antiLink', 'allowedDomains', e.target.value.split(',').map(s => s.trim()))}
                              className="w-full px-4 py-2 bg-muted/50 dark:bg-black/20 border border-border/50 dark:border-white/10 rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary/20 text-foreground"
                            />
                            <p className="text-[10px] text-muted-foreground/50">Separate domains with commas</p>
                          </div>

                          <CustomSelect
                            label="Action"
                            value={settings.moderation.antiLink?.action || 'delete'}
                            options={[
                              { label: 'Delete Message', value: 'delete' },
                              { label: 'Warn User', value: 'warn' },
                              { label: 'Timeout (1h)', value: 'timeout' },
                              { label: 'Ban User', value: 'ban' }
                            ]}
                            onChange={(val) => updateModSetting('antiLink', 'action', val)}
                            isOpen={activeDropdown === 'antiLinkAction'}
                            onToggle={() => setActiveDropdown(activeDropdown === 'antiLinkAction' ? null : 'antiLinkAction')}
                          />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Prohibited Words */}
                    <div className={`bg-card p-6 rounded-2xl border border-border/50 dark:border-white/5 hover:border-primary/30 transition-all group relative ${activeDropdown === 'badWordsAction' ? 'z-[1000]' : 'z-0'}`}>
                    <div className="flex items-start justify-between mb-6">
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-orange-100 dark:bg-orange-900/30 rounded-2xl group-hover:scale-110 transition-transform">
                          <AlertOctagon className="w-6 h-6 text-orange-600 dark:text-orange-400" />
                        </div>
                        <div>
                          <div className="flex items-center">
                            <h3 className="font-bold text-foreground dark:text-white text-lg">Prohibited Words</h3>
                            <InfoPopover title="Prohibited Words" description="Automatically deletes messages containing words or phrases you specify. Good for filtering out slurs, specific insults, or unwanted topics." />
                          </div>
                          <p className="text-xs text-muted-foreground dark:text-gray-400">Block specific phrases</p>
                        </div>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          className="sr-only peer"
                          checked={settings.moderation.badWords?.enabled || false}
                          onChange={(e) => updateModSetting('badWords', 'enabled', e.target.checked)}
                        />
                        <div className="w-12 h-6 bg-muted peer-focus:outline-none rounded-full peer dark:bg-white/5 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary shadow-inner"></div>
                      </label>
                    </div>

                    <AnimatePresence>
                      {settings.moderation.badWords?.enabled && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="space-y-6 pt-2"
                        >
                          <div className="space-y-2">
                            <label className="text-xs font-bold text-muted-foreground/50 uppercase tracking-wider">Banned Words</label>
                            <textarea
                              rows={3}
                              placeholder="badword1, badword2"
                              value={settings.moderation.badWords?.words?.join(', ') || ''}
                              onChange={(e) => updateModSetting('badWords', 'words', e.target.value.split(',').map(s => s.trim()))}
                              className="w-full px-4 py-3 bg-muted/50 dark:bg-black/20 border border-border/50 dark:border-white/10 rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary/20 resize-none text-foreground"
                            />
                            <p className="text-[10px] text-muted-foreground/50">Separate words with commas</p>
                          </div>

                          <CustomSelect
                            label="Action"
                            value={settings.moderation.badWords?.action || 'delete'}
                            options={[
                              { label: 'Delete Message', value: 'delete' },
                              { label: 'Warn User', value: 'warn' },
                              { label: 'Timeout (1h)', value: 'timeout' },
                              { label: 'Ban User', value: 'ban' }
                            ]}
                            onChange={(val) => updateModSetting('badWords', 'action', val)}
                            isOpen={activeDropdown === 'badWordsAction'}
                            onToggle={() => setActiveDropdown(activeDropdown === 'badWordsAction' ? null : 'badWordsAction')}
                          />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </DashboardLayout>
  );
}
