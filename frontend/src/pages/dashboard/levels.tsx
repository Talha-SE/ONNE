import { useEffect, useState } from 'react';
import Head from 'next/head';
import DashboardLayout from '@/components/DashboardLayout';
import LoadingScreen from '@/components/LoadingScreen';
import FeatureGateOverlay from '@/components/FeatureGateOverlay';
import { 
  Trophy, 
  Settings, 
  Palette, 
  LayoutList, 
  Save, 
  RefreshCw,
  Hash,
  Users,
  Check,
  GraduationCap
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  fetchLevelSettings, 
  updateLevelSettings, 
  fetchLeaderboard, 
  fetchGuildChannels, 
  fetchGuildRoles 
} from '@/utils/api';
import toast from 'react-hot-toast';
import { useFeatureGate } from '@/hooks/useFeatureGate';

const LevelsTutorialBanner = () => {
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    setEnabled(localStorage.getItem('saya_tutorial_enabled') !== 'false');
    const handleSync = (e: Event) => {
      const custom = e as CustomEvent<boolean>;
      if (typeof custom.detail === 'boolean') setEnabled(custom.detail);
      else setEnabled(localStorage.getItem('saya_tutorial_enabled') !== 'false');
    };
    window.addEventListener('tutorialModeChanged', handleSync);
    return () => window.removeEventListener('tutorialModeChanged', handleSync);
  }, []);

  if (!enabled) return null;

  return (
    <div className="p-4 rounded-2xl bg-emerald-500/[0.07] border border-emerald-500/20 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
      <div className="flex items-start gap-3">
        <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-500 shrink-0 mt-0.5">
          <GraduationCap className="w-5 h-5" />
        </div>
        <div className="text-xs text-gray-600 dark:text-gray-400 space-y-1">
          <div className="font-bold text-sm text-emerald-600 dark:text-emerald-400">Quick Guide — XP &amp; Leveling</div>
          <div className="grid sm:grid-cols-3 gap-2">
            <div><strong className="text-gray-800 dark:text-gray-200">1. Leaderboard:</strong> View top active members by XP.</div>
            <div><strong className="text-gray-800 dark:text-gray-200">2. Settings:</strong> Set XP rate, cooldown, and level-up channel.</div>
            <div><strong className="text-gray-800 dark:text-gray-200">3. Rank Card:</strong> Customize the <code className="px-1 rounded bg-black/10 dark:bg-white/10">/rank</code> card style.</div>
          </div>
        </div>
      </div>
      <button
        type="button"
        onClick={() => {
          setEnabled(false);
          localStorage.setItem('saya_tutorial_enabled', 'false');
          window.dispatchEvent(new CustomEvent('tutorialModeChanged', { detail: false }));
        }}
        className="self-start lg:self-center shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 transition-colors"
      >
        Hide Guide
      </button>
    </div>
  );
};

const TabButton = ({ id, label, icon: Icon, activeTab, setActiveTab }: any) => (
  <button
    onClick={() => setActiveTab(id)}
    className={`relative flex items-center gap-2 px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 whitespace-nowrap z-10 active:scale-95 ${
      activeTab === id 
        ? 'text-white shadow-md shadow-blue-500/20' 
        : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700/50'
    }`}
  >
    {activeTab === id && (
      <motion.div
        layoutId="activeTab"
        className="absolute inset-0 bg-blue-600 rounded-xl -z-10"
        initial={false}
        transition={{ type: "spring", stiffness: 500, damping: 30 }}
      />
    )}
    <Icon className={`w-4 h-4 ${activeTab === id ? 'text-white' : 'text-gray-500 dark:text-gray-400'}`} />
    {label}
  </button>
);

const ColorPicker = ({ label, value, onChange }: any) => (
  <div className="group">
    <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2">
      {label}
    </label>
    <div className="flex items-center gap-3 p-1.5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus-within:ring-2 focus-within:ring-blue-500/20 transition-all">
      <div className="relative w-10 h-10 rounded-lg overflow-hidden flex-shrink-0 ring-1 ring-black/5 dark:ring-white/10">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="absolute inset-0 w-[150%] h-[150%] -top-1/4 -left-1/4 p-0 border-0 cursor-pointer"
        />
      </div>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="flex-1 bg-transparent border-none outline-none text-base sm:text-sm font-mono text-gray-900 dark:text-white uppercase placeholder-gray-400"
        placeholder="#000000"
      />
    </div>
  </div>
);

const TEMPLATES = [
  { id: 'classic', name: 'Classic', description: 'Simple & Clean' },
  { id: 'wide', name: 'Wide Banner', description: 'Modern & Spacious' },
  { id: 'neon', name: 'Neon Cyber', description: 'Glow & Sharp' },
  { id: 'glass', name: 'Glassmorphism', description: 'Minimal & Blur' }
];

const TEXTURES = [
  { id: null, name: 'None', preview: 'none' },
  { 
    id: 'hearts', 
    name: 'Love Hearts', 
    preview: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Crect width='60' height='60' fill='%23ff4d4d'/%3E%3Cpath d='M30 45 C30 45 50 35 50 20 C50 10 40 5 30 15 C20 5 10 10 10 20 C10 35 30 45 30 45 Z' fill='%23ff9999' opacity='0.5'/%3E%3C/svg%3E")` 
  },
  { 
    id: 'cheese', 
    name: 'Swiss Cheese', 
    preview: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Crect width='60' height='60' fill='%23ffcc00'/%3E%3Cpath d='M30 15 L45 45 L15 45 Z' fill='%23e6a800'/%3E%3Ccircle cx='30' cy='30' r='3' fill='%23ffcc00'/%3E%3Ccircle cx='25' cy='40' r='2' fill='%23ffcc00'/%3E%3Ccircle cx='38' cy='38' r='2' fill='%23ffcc00'/%3E%3C/svg%3E")` 
  },
  { 
    id: 'sun', 
    name: 'Sun Burst', 
    preview: `repeating-conic-gradient(from 0deg, #ff8c00 0deg 10deg, #ffa500 10deg 20deg)` 
  },
  { 
    id: 'circuit', 
    name: 'Tech Circuit', 
    preview: `url("data:image/svg+xml,%3Csvg width='100' height='100' viewBox='0 0 100 100' xmlns='http://www.w3.org/2000/svg'%3E%3Crect width='100' height='100' fill='%230f172a'/%3E%3Cpath d='M20 20 L40 20 L40 40 M80 20 L60 20 L60 40 M20 80 L40 80 L40 60 M80 80 L60 80 L60 60' stroke='%230ea5e9' stroke-width='2' fill='none'/%3E%3Ccircle cx='40' cy='40' r='3' fill='%230ea5e9'/%3E%3Ccircle cx='60' cy='60' r='3' fill='%230ea5e9'/%3E%3C/svg%3E")` 
  },
  { 
    id: 'hex', 
    name: 'Hexagon Grid', 
    preview: `url("data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Crect width='40' height='40' fill='%23111827'/%3E%3Cpath d='M20 0 L40 10 L40 30 L20 40 L0 30 L0 10 Z' fill='none' stroke='%23374151' stroke-width='1'/%3E%3C/svg%3E")` 
  },
  {
    id: 'waves',
    name: 'Ocean Waves',
    preview: `url("data:image/svg+xml,%3Csvg width='40' height='20' viewBox='0 0 40 20' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M0 10 Q10 0 20 10 T40 10' stroke='%2300b4d8' stroke-width='2' fill='none' opacity='0.3'/%3E%3C/svg%3E")`
  },
  {
    id: 'cubes',
    name: '3D Cubes',
    preview: `url("data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M20 0 L40 10 L40 30 L20 40 L0 30 L0 10 Z' fill='none' stroke='%236366f1' stroke-width='1'/%3E%3Cpath d='M20 20 L40 10 M20 20 L0 10 M20 20 L20 40' stroke='%236366f1' stroke-width='1'/%3E%3C/svg%3E")`
  },
  {
    id: 'dots',
    name: 'Modern Dots',
    preview: `url("data:image/svg+xml,%3Csvg width='20' height='20' viewBox='0 0 20 20' xmlns='http://www.w3.org/2000/svg'%3E%3Ccircle cx='2' cy='2' r='2' fill='%23ec4899' opacity='0.4'/%3E%3C/svg%3E")`
  },
  {
    id: 'random',
    name: 'Random',
    preview: `linear-gradient(135deg, #6366f1 0%, #a855f7 50%, #ec4899 100%)`
  }
];

const DEFAULT_LEVEL_SETTINGS = {
  enabled: true,
  xpRate: 1.0,
  cooldown: 60,
  levelUpChannelId: null,
  levelUpMessage: '🎉 {user}, you just advanced to Level {level}!',
  noXpChannels: [],
  noXpRoles: [],
  rankCard: {
    background: '#23272a',
    overlayOpacity: 0.7,
    textColor: '#ffffff',
    progressBarColor: '#5865F2',
    template: 'classic',
    backgroundTexture: null,
    randomTexturePool: []
  }
};

const normalizeLevelSettings = (data: any) => ({
  ...DEFAULT_LEVEL_SETTINGS,
  ...(data || {}),
  noXpChannels: Array.isArray(data?.noXpChannels) ? data.noXpChannels : [],
  noXpRoles: Array.isArray(data?.noXpRoles) ? data.noXpRoles : [],
  rankCard: {
    ...DEFAULT_LEVEL_SETTINGS.rankCard,
    ...(data?.rankCard || {}),
    randomTexturePool: Array.isArray(data?.rankCard?.randomTexturePool)
      ? data.rankCard.randomTexturePool
      : []
  }
});

export default function Levels() {
  const selectedGuildId = typeof window !== 'undefined' ? localStorage.getItem('saya_selected_guild') : null;
  const [loading, setLoading] = useState(true);
  const [dataReady, setDataReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [trialLoading, setTrialLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'leaderboard' | 'settings' | 'rankcard'>('rankcard');
  
  // Data States
  const [settings, setSettings] = useState<any>(DEFAULT_LEVEL_SETTINGS);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [channels, setChannels] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  
  // Use roles to prevent unused variable error
  useEffect(() => {
    if (roles.length > 0) {
      console.log('Roles loaded:', roles.length);
    }
  }, [roles]);

  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const { loading: gateLoading, access, startTrial, refresh: refreshGate } = useFeatureGate('levels', selectedGuildId);
  const isLocked = !!access && !access.allowed;

  const loadData = async () => {
    const savedGuildId = localStorage.getItem('saya_selected_guild');
    if (!savedGuildId) return;
    if (access && !access.allowed) {
      setLoading(false);
      setDataReady(true);
      return;
    }

    try {
      setLoading(true);
      const [settingsData, leaderboardData, channelsData, rolesData] = await Promise.allSettled([
        fetchLevelSettings(savedGuildId),
        fetchLeaderboard(savedGuildId),
        fetchGuildChannels(savedGuildId),
        fetchGuildRoles(savedGuildId)
      ]);
      
      if (settingsData.status === 'fulfilled') {
        const nextSettings = normalizeLevelSettings(settingsData.value);
        if (!nextSettings.rankCard.randomTexturePool.length) {
          nextSettings.rankCard.randomTexturePool = TEXTURES
            .filter(t => t.id && t.id !== 'random')
            .map(t => t.id);
        }
        setSettings(nextSettings);
      } else {
        console.error('Error loading level settings:', settingsData.reason);
      }

      if (leaderboardData.status === 'fulfilled') {
        setLeaderboard(leaderboardData.value.data || []);
        setPagination(leaderboardData.value.pagination || { page: 1, pages: 1, total: 0 });
      } else {
        console.error('Error loading leaderboard:', leaderboardData.reason);
      }

      if (channelsData.status === 'fulfilled') {
        setChannels(channelsData.value || []);
      } else {
        console.error('Error loading guild channels:', channelsData.reason);
        setChannels([]);
      }

      if (rolesData.status === 'fulfilled') {
        setRoles(rolesData.value || []);
      } else {
        console.error('Error loading guild roles:', rolesData.reason);
        setRoles([]);
      }
    } catch (error: any) {
      if (error?.response?.data?.code !== 'FEATURE_LOCKED') {
        console.error('Error loading level data:', error);
      }
    } finally {
      setLoading(false);
      setDataReady(true);
    }
  };

  useEffect(() => {
    loadData();
  }, [access?.allowed]);

  const handleStartTrial = async () => {
    const guildId = localStorage.getItem('saya_selected_guild');
    if (!guildId) return;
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

  const handleSaveSettings = async () => {
    const savedGuildId = localStorage.getItem('saya_selected_guild');
    if (!savedGuildId || !settings) return;

    try {
      setSaving(true);
      await updateLevelSettings(savedGuildId, settings);
      toast.success('Settings saved successfully!');
    } catch (error) {
      console.error('Error saving settings:', error);
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  if ((loading && !dataReady) || gateLoading) return <LoadingScreen />;

  return (
    <DashboardLayout>
      <Head>
        <title>Leveling | Saya Dashboard</title>
      </Head>

      <div className="relative max-w-7xl mx-auto">
      <div className={`p-4 sm:p-6 lg:p-8 space-y-8 relative ${isLocked ? 'pointer-events-none select-none opacity-90' : ''}`}>
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white flex items-center gap-3">
              <div className="p-2 bg-yellow-500/10 rounded-xl">
                <Trophy className="w-6 h-6 sm:w-8 sm:h-8 text-yellow-500" />
              </div>
              XP &amp; Leveling
            </h1>
            <p className="text-sm sm:text-base text-gray-500 dark:text-gray-400 mt-2 max-w-2xl">
              Engage your community with XP, levels, and custom rank cards.
            </p>
          </div>
          
          <button
            onClick={handleSaveSettings}
            disabled={saving}
            className="flex items-center justify-center gap-2 px-6 py-3 bg-gray-900 dark:bg-white text-white dark:text-black font-bold rounded-xl hover:opacity-90 transition-all shadow-lg shadow-black/20 disabled:opacity-50 disabled:cursor-not-allowed w-full sm:w-auto"
          >
            {saving ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
            Save Changes
          </button>
        </div>

        {/* Simple Tutorial Banner (synced with header Tutorial toggle) */}
        <LevelsTutorialBanner />

        {/* Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide -mx-4 px-4 sm:mx-0 sm:px-0">
          <TabButton id="leaderboard" label="Leaderboard" icon={LayoutList} activeTab={activeTab} setActiveTab={setActiveTab} />
          <TabButton id="settings" label="Settings" icon={Settings} activeTab={activeTab} setActiveTab={setActiveTab} />
          <TabButton id="rankcard" label="Rank Card" icon={Palette} activeTab={activeTab} setActiveTab={setActiveTab} />
        </div>

        {/* Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {/* LEADERBOARD TAB */}
            {activeTab === 'leaderboard' && (
              <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden shadow-sm">
                
                {/* Desktop Table View */}
                <div className="hidden sm:block overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-gray-50/50 dark:bg-gray-900/50 border-b border-gray-200 dark:border-gray-700 text-xs uppercase tracking-wider text-gray-500 font-bold">
                        <th className="p-4 sm:p-6 w-24">Rank</th>
                        <th className="p-4 sm:p-6">User</th>
                        <th className="p-4 sm:p-6 w-32">Level</th>
                        <th className="p-4 sm:p-6 text-right w-48">Experience</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-700/50">
                      {leaderboard.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="p-12 text-center">
                            <div className="flex flex-col items-center justify-center text-gray-400">
                              <Users className="w-12 h-12 mb-4 opacity-50" />
                              <p className="font-medium">No ranked users yet</p>
                              <p className="text-sm opacity-70 mt-1">Start chatting to gain XP!</p>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        leaderboard.map((user, index) => {
                          const rank = ((pagination.page - 1) * 100) + index + 1;
                          
                          return (
                            <tr key={user.userId} className="group hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                              <td className="p-4 sm:p-6">
                                <span className={`inline-flex items-center justify-center w-8 h-8 rounded-lg font-bold text-sm ${
                                  rank === 1 ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' :
                                  rank === 2 ? 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300' :
                                  rank === 3 ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400' :
                                  'text-gray-500 font-mono'
                                }`}>
                                  {rank}
                                </span>
                              </td>
                              <td className="p-4 sm:p-6">
                                <div className="flex items-center gap-3">
                                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-xs font-bold">
                                    {user.username?.[0] || 'U'}
                                  </div>
                                  <span className="font-bold text-gray-900 dark:text-white group-hover:text-blue-600 transition-colors">
                                    {user.username || user.userId}
                                  </span>
                                </div>
                              </td>
                              <td className="p-4 sm:p-6">
                                <div className="inline-flex items-center px-2.5 py-1 rounded-md bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 text-xs font-bold border border-blue-100 dark:border-blue-800">
                                  Lvl {user.level}
                                </div>
                              </td>
                              <td className="p-4 sm:p-6 text-right font-mono text-sm text-gray-500 dark:text-gray-400">
                                {user.xp.toLocaleString()} XP
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Card View */}
                <div className="sm:hidden divide-y divide-gray-100 dark:divide-gray-700/50">
                  {leaderboard.length === 0 ? (
                    <div className="p-8 text-center">
                      <div className="flex flex-col items-center justify-center text-gray-400">
                        <Users className="w-10 h-10 mb-3 opacity-50" />
                        <p className="font-medium text-sm">No ranked users yet</p>
                      </div>
                    </div>
                  ) : (
                    leaderboard.map((user, index) => {
                      const rank = ((pagination.page - 1) * 100) + index + 1;
                      
                      return (
                        <div key={user.userId} className="p-4 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                          <div className="flex items-center gap-3">
                            <span className={`inline-flex items-center justify-center w-8 h-8 rounded-lg font-bold text-xs ${
                              rank === 1 ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' :
                              rank === 2 ? 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300' :
                              rank === 3 ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400' :
                              'text-gray-500 font-mono bg-gray-50 dark:bg-gray-800'
                            }`}>
                              {rank}
                            </span>
                            <div>
                              <div className="font-bold text-sm text-gray-900 dark:text-white mb-0.5">
                                {user.username || user.userId}
                              </div>
                              <div className="inline-flex items-center px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 text-[10px] font-bold">
                                Lvl {user.level}
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-mono text-xs text-gray-500 dark:text-gray-400">
                              {user.xp.toLocaleString()} XP
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

              </div>
            )}

            {/* SETTINGS TAB */}
            {activeTab === 'settings' && settings && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
                {/* General Config */}
                <div className="space-y-6">
                  <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
                      <Settings className="w-5 h-5 text-gray-400" />
                      Core Settings
                    </h3>
                    
                    <div className="space-y-6">
                      <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-900/50 rounded-xl border border-gray-100 dark:border-gray-700">
                        <div>
                          <label className="font-bold text-gray-900 dark:text-white block">Enable Leveling</label>
                          <p className="text-xs text-gray-500 mt-1">Allow users to gain XP and level up</p>
                        </div>
                        <button
                          onClick={() => setSettings({ ...settings, enabled: !settings.enabled })}
                          className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                            settings.enabled ? 'bg-blue-600' : 'bg-gray-200 dark:bg-gray-700'
                          }`}
                        >
                          <span
                            className={`${
                              settings.enabled ? 'translate-x-6' : 'translate-x-1'
                            } inline-block h-5 w-5 transform rounded-full bg-white transition-transform shadow-sm`}
                          />
                        </button>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <label className="text-sm font-bold text-gray-700 dark:text-gray-300">
                            XP Multiplier
                          </label>
                          <span className="px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded text-xs font-bold font-mono">
                            {settings.xpRate}x
                          </span>
                        </div>
                        <input
                          type="range"
                          min="0.5"
                          max="5"
                          step="0.1"
                          value={settings.xpRate}
                          onChange={(e) => setSettings({ ...settings, xpRate: parseFloat(e.target.value) })}
                          className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700 accent-blue-600"
                        />
                        <p className="text-xs text-gray-500 mt-2">
                          Controls how fast users level up. Base rate is ~20 XP/msg.
                        </p>
                      </div>

                      <div>
                        <label className="block text-sm font-bold mb-2 text-gray-700 dark:text-gray-300">
                          Cooldown Timer
                        </label>
                        <div className="relative">
                          <input
                            type="number"
                            value={settings.cooldown}
                            onChange={(e) => setSettings({ ...settings, cooldown: parseInt(e.target.value) })}
                            className="w-full pl-4 pr-12 py-3 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all text-base sm:text-sm"
                          />
                          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-gray-500 font-medium">
                            sec
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Notifications & Restrictions */}
                <div className="space-y-6">
                  <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
                      <Hash className="w-5 h-5 text-gray-400" />
                      Notifications
                    </h3>

                    <div className="space-y-6">
                      <div>
                        <label className="block text-sm font-bold mb-2 text-gray-700 dark:text-gray-300">
                          Announcement Channel
                        </label>
                        <select
                          value={settings.levelUpChannelId || ''}
                          onChange={(e) => setSettings({ ...settings, levelUpChannelId: e.target.value || null })}
                          className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                        >
                          <option value="">Current Channel (Default)</option>
                          <option value="dm">Direct Message (DM)</option>
                          <optgroup label="Text Channels">
                            {channels.filter(c => c.type === 0).map(channel => (
                              <option key={channel.id} value={channel.id}>#{channel.name}</option>
                            ))}
                          </optgroup>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-bold mb-2 text-gray-700 dark:text-gray-300">
                          Level Up Message
                        </label>
                        <div className="relative">
                          <textarea
                            value={settings.levelUpMessage}
                            onChange={(e) => setSettings({ ...settings, levelUpMessage: e.target.value })}
                            className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none min-h-[120px] resize-none text-base sm:text-sm"
                            placeholder="🎉 {user}, you just advanced to Level {level}!"
                          />
                          <div className="absolute bottom-3 right-3 flex gap-2">
                            {['{user}', '{level}'].map(tag => (
                              <button
                                key={tag}
                                onClick={() => setSettings({ ...settings, levelUpMessage: settings.levelUpMessage + ' ' + tag })}
                                className="px-2 py-1 text-xs bg-gray-200 dark:bg-gray-800 rounded-md hover:bg-gray-300 dark:hover:bg-gray-700 transition-colors"
                              >
                                {tag}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* RANK CARD TAB */}
            {activeTab === 'rankcard' && settings && (
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 lg:gap-8 items-start">
                {/* Controls */}
                <div className="xl:col-span-5 space-y-6 order-2 xl:order-1 min-w-0">
                  <div className="bg-white dark:bg-gray-800 p-5 sm:p-6 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-5 flex items-center gap-2">
                      <Palette className="w-5 h-5 text-gray-400" />
                      Card Style
                    </h3>

                    <div className="space-y-6">
                      {/* Template Selector */}
                      <div>
                        <label className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-3 block">
                          Select Template
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {TEMPLATES.map(t => (
                            <button
                              key={t.id}
                              onClick={() => setSettings({ ...settings, rankCard: { ...settings.rankCard, template: t.id } })}
                              className={`p-3.5 rounded-xl border-2 text-left transition-all relative overflow-hidden group min-w-0 flex flex-col justify-between ${
                                (settings.rankCard.template || 'classic') === t.id
                                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 ring-1 ring-blue-500'
                                  : 'border-transparent bg-gray-50 dark:bg-gray-700/50 hover:bg-gray-100 dark:hover:bg-gray-700'
                              }`}
                            >
                              <div className="font-bold text-[13px] text-gray-900 dark:text-white relative z-10 break-words leading-snug">{t.name}</div>
                              <div className="text-[11px] text-gray-500 dark:text-gray-400 relative z-10 mt-1 leading-snug">{t.description}</div>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="h-px bg-gray-200 dark:bg-gray-700" />

                      {/* Texture Selector */}
                      <div>
                        <label className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-3 block">
                          Background Texture
                        </label>
                        <div className="grid grid-cols-3 gap-2.5">
                          {TEXTURES.map(tx => (
                            <button
                              key={tx.id || 'none'}
                              onClick={() => setSettings({ ...settings, rankCard: { ...settings.rankCard, backgroundTexture: tx.id } })}
                              className={`aspect-square rounded-xl border-2 transition-all relative overflow-hidden group flex flex-col items-center justify-center p-2 ${
                                settings.rankCard.backgroundTexture === tx.id
                                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 ring-1 ring-blue-500'
                                  : 'border-transparent bg-gray-50 dark:bg-gray-700/50 hover:bg-gray-100 dark:hover:bg-gray-700'
                              }`}
                            >
                              {tx.id ? (
                                <div 
                                  className="w-full h-full absolute inset-0 opacity-30" 
                                  style={{ background: tx.preview, backgroundColor: settings.rankCard.background }} 
                                />
                              ) : (
                                <div className="w-full h-full absolute inset-0 bg-gradient-to-br from-gray-200/30 to-transparent dark:from-white/[0.03]" />
                              )}
                              <span className="relative z-10 text-[11px] font-bold bg-white/85 dark:bg-black/75 px-2 py-0.5 rounded-md backdrop-blur-sm text-center leading-tight">
                                {tx.name}
                              </span>
                            </button>
                          ))}
                        </div>

                        {/* Random Pool Selector */}
                        {settings.rankCard.backgroundTexture === 'random' && (
                          <div className="mt-4 p-4 bg-gray-50 dark:bg-gray-700/30 rounded-xl border border-dashed border-gray-300 dark:border-gray-600">
                            <label className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-3 block">
                              Random Textures Pool
                            </label>
                            <div className="grid grid-cols-2 gap-2">
                              {TEXTURES.filter(t => t.id && t.id !== 'random').map(tx => (
                                <button
                                  key={tx.id}
                                  onClick={() => {
                                    const currentPool = settings.rankCard.randomTexturePool || [];
                                    const newPool = currentPool.includes(tx.id)
                                      ? currentPool.filter((id: any) => id !== tx.id)
                                      : [...currentPool, tx.id];
                                    setSettings({ ...settings, rankCard: { ...settings.rankCard, randomTexturePool: newPool } });
                                  }}
                                  className={`px-3 py-2 rounded-lg border text-xs font-medium transition-all flex items-center gap-2 ${
                                    (settings.rankCard.randomTexturePool || []).includes(tx.id)
                                      ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800'
                                      : 'bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 border-gray-200 dark:border-gray-700 opacity-50'
                                  }`}
                                >
                                  <div className={`w-3 h-3 rounded-full border border-black/10 dark:border-white/10 ${
                                    (settings.rankCard.randomTexturePool || []).includes(tx.id) ? 'bg-blue-500' : 'bg-transparent'
                                  }`} />
                                  {tx.name}
                                </button>
                              ))}
                            </div>
                            <div className="mt-3 flex justify-end gap-2">
                              <button
                                onClick={() => setSettings({ 
                                  ...settings, 
                                  rankCard: { 
                                    ...settings.rankCard, 
                                    randomTexturePool: TEXTURES.filter(t => t.id && t.id !== 'random').map(t => t.id) 
                                  } 
                                })}
                                className="text-[10px] font-bold text-blue-600 dark:text-blue-400 hover:underline"
                              >
                                Select All
                              </button>
                              <button
                                onClick={() => setSettings({ 
                                  ...settings, 
                                  rankCard: { 
                                    ...settings.rankCard, 
                                    randomTexturePool: [] 
                                  } 
                                })}
                                className="text-[10px] font-bold text-gray-500 dark:text-gray-400 hover:underline"
                              >
                                Deselect All
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="h-px bg-gray-200 dark:bg-gray-700" />

                      {/* Hide ColorPicker if texture is selected */}
                      {!settings.rankCard.backgroundTexture && (
                        <ColorPicker 
                          label="Background Color" 
                          value={settings.rankCard.background} 
                          onChange={(val: string) => setSettings({ ...settings, rankCard: { ...settings.rankCard, background: val } })} 
                        />
                      )}
                      
                      <ColorPicker 
                        label="Progress Bar Color" 
                        value={settings.rankCard.progressBarColor} 
                        onChange={(val: string) => setSettings({ ...settings, rankCard: { ...settings.rankCard, progressBarColor: val } })} 
                      />
                      
                      <ColorPicker 
                        label="Text Color" 
                        value={settings.rankCard.textColor} 
                        onChange={(val: string) => setSettings({ ...settings, rankCard: { ...settings.rankCard, textColor: val } })} 
                      />

                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <label className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                            Overlay Opacity
                          </label>
                          <span className="text-xs font-mono font-bold text-gray-900 dark:text-white">
                            {Math.round(settings.rankCard.overlayOpacity * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.05"
                          value={settings.rankCard.overlayOpacity}
                          onChange={(e) => setSettings({ 
                            ...settings, 
                            rankCard: { ...settings.rankCard, overlayOpacity: parseFloat(e.target.value) } 
                          })}
                          className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700 accent-blue-600"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Preview */}
                <div className="xl:col-span-7 order-1 xl:order-2 min-w-0">
                  <div className="bg-white dark:bg-gray-800 p-5 sm:p-6 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm xl:sticky xl:top-24">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-6">
                      Live Preview
                    </h3>
                    
                    <div className="relative w-full aspect-[930/280] rounded-2xl overflow-hidden shadow-2xl ring-1 ring-black/5 dark:ring-white/5 group">
                      {/* Background */}
                      <div 
                        className="absolute inset-0 w-full h-full transition-colors duration-200"
                        style={{ 
                          backgroundColor: settings.rankCard.background,
                          background: settings.rankCard.backgroundTexture === 'random'
                            ? TEXTURES.find(t => t.id === (settings.rankCard.randomTexturePool?.[0] || 'hearts'))?.preview
                            : settings.rankCard.backgroundTexture 
                              ? TEXTURES.find(t => t.id === settings.rankCard.backgroundTexture)?.preview 
                              : settings.rankCard.background
                        }}
                      />
                      {/* Texture Overlay (Removed) */}

                      {/* Content Render Logic based on Template */}
                      {(() => {
                        const t = settings.rankCard.template || 'classic';
                        
                        // CLASSIC
                        if (t === 'classic') {
                          return (
                            <>
                              <div 
                                className="absolute inset-[10px] sm:inset-[20px] rounded-xl transition-colors duration-200"
                                style={{ backgroundColor: `rgba(0, 0, 0, ${settings.rankCard.overlayOpacity})` }}
                              />
                              <div className="absolute inset-0 p-4 sm:p-8 flex items-center">
                                <div 
                                  className="w-14 h-14 sm:w-24 sm:h-24 rounded-full border-4 z-10 bg-gray-300 shadow-lg flex-shrink-0"
                                  style={{ borderColor: settings.rankCard.progressBarColor }}
                                />
                                <div className="ml-4 sm:ml-8 flex-1 z-10 flex flex-col justify-center space-y-1.5 sm:space-y-2">
                                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-0.5 sm:gap-0" style={{ color: settings.rankCard.textColor }}>
                                    <span className="text-base sm:text-2xl font-bold truncate">Username</span>
                                    <div className="font-mono text-xs sm:text-xl opacity-90">
                                      <span className="text-[10px] sm:text-sm opacity-70">RANK</span> #1
                                      <span className="text-[10px] sm:text-sm opacity-70 ml-3 sm:ml-4">LEVEL</span> 5
                                    </div>
                                  </div>
                                  <div className="w-full h-5 sm:h-8 bg-black/30 rounded-full overflow-hidden backdrop-blur-sm">
                                    <div 
                                      className="h-full rounded-full transition-all duration-500 ease-out shadow-[0_0_15px_rgba(0,0,0,0.3)]"
                                      style={{ width: '70%', backgroundColor: settings.rankCard.progressBarColor }}
                                    />
                                  </div>
                                  <div className="text-right text-[10px] sm:text-xs font-mono opacity-80" style={{ color: settings.rankCard.textColor }}>
                                    700 / 1000 XP
                                  </div>
                                </div>
                              </div>
                            </>
                          );
                        }

                        // WIDE BANNER
                        if (t === 'wide') {
                          return (
                            <>
                              <div 
                                className="absolute inset-0 transition-colors duration-200"
                                style={{ backgroundColor: `rgba(0, 0, 0, ${settings.rankCard.overlayOpacity})` }}
                              />
                              <div className="absolute inset-0 flex items-center justify-between px-8 sm:px-12">
                                <div className="flex flex-col justify-center space-y-2 z-10 flex-1 mr-8">
                                  <div style={{ color: settings.rankCard.textColor }}>
                                    <span className="text-xl sm:text-3xl font-black tracking-tight">Username</span>
                                    <div className="font-mono text-sm sm:text-base opacity-80 mt-1">
                                      #1 RANK • LEVEL 5
                                    </div>
                                  </div>
                                  <div className="w-full h-3 sm:h-4 bg-white/10 rounded-full overflow-hidden mt-4">
                                    <div 
                                      className="h-full rounded-full transition-all duration-500 ease-out"
                                      style={{ width: '70%', backgroundColor: settings.rankCard.progressBarColor }}
                                    />
                                  </div>
                                  <div className="text-xs font-mono opacity-60" style={{ color: settings.rankCard.textColor }}>
                                    700 / 1000 XP
                                  </div>
                                </div>
                                <div 
                                  className="w-20 h-20 sm:w-32 sm:h-32 rounded-2xl shadow-2xl z-10 bg-gray-300 flex-shrink-0 rotate-3 border-4 border-white/10"
                                  style={{ borderColor: settings.rankCard.progressBarColor }}
                                />
                              </div>
                            </>
                          );
                        }

                        // NEON CYBER
                        if (t === 'neon') {
                          return (
                            <>
                              <div 
                                className="absolute inset-[15px] border-2 transition-colors duration-200"
                                style={{ 
                                  borderColor: settings.rankCard.progressBarColor,
                                  boxShadow: `0 0 20px ${settings.rankCard.progressBarColor}40, inset 0 0 20px ${settings.rankCard.progressBarColor}40`,
                                  backgroundColor: `rgba(0, 0, 0, ${Math.max(0.8, settings.rankCard.overlayOpacity)})`
                                }}
                              />
                              <div className="absolute inset-0 p-8 flex items-center gap-6">
                                <div 
                                  className="w-24 h-24 sm:w-28 sm:h-28 flex-shrink-0 z-10 bg-gray-300"
                                  style={{ 
                                    clipPath: 'polygon(20% 0%, 100% 0%, 100% 80%, 80% 100%, 0% 100%, 0% 20%)',
                                    border: `2px solid ${settings.rankCard.progressBarColor}` // clip-path hides border, simulated via box-shadow or wrapper if needed
                                  }}
                                >
                                  <div className="absolute inset-0 border-2 opacity-50" style={{ borderColor: settings.rankCard.progressBarColor }} />
                                </div>
                                
                                <div className="flex-1 z-10 space-y-4">
                                  <div className="flex justify-between items-end border-b pb-2" style={{ borderColor: `${settings.rankCard.progressBarColor}60` }}>
                                    <span className="text-2xl sm:text-3xl font-bold tracking-widest uppercase" style={{ color: settings.rankCard.textColor, textShadow: `0 0 10px ${settings.rankCard.progressBarColor}` }}>
                                      Username
                                    </span>
                                    <span className="font-mono text-xl" style={{ color: settings.rankCard.progressBarColor }}>
                                      LVL.05
                                    </span>
                                  </div>
                                  
                                  <div className="relative h-6 bg-black/50 border border-white/20 skew-x-[-15deg]">
                                    <div 
                                      className="h-full transition-all duration-500"
                                      style={{ 
                                        width: '70%', 
                                        backgroundColor: settings.rankCard.progressBarColor,
                                        boxShadow: `0 0 15px ${settings.rankCard.progressBarColor}`
                                      }}
                                    />
                                    <div className="absolute inset-0 flex items-center justify-center text-[10px] font-bold tracking-widest skew-x-[15deg] text-white mix-blend-difference">
                                      700 / 1000 XP
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </>
                          );
                        }

                        // GLASSMORPHISM
                        if (t === 'glass') {
                          return (
                            <>
                              <div 
                                className="absolute inset-[20px] rounded-3xl backdrop-blur-md border border-white/20 shadow-xl transition-colors duration-200"
                                style={{ backgroundColor: `rgba(255, 255, 255, ${settings.rankCard.overlayOpacity * 0.15})` }}
                              />
                              <div className="absolute inset-0 p-8 flex flex-col justify-center items-center z-10 text-center">
                                <div 
                                  className="w-20 h-20 sm:w-24 sm:h-24 rounded-[2rem] bg-gray-300 shadow-2xl mb-4"
                                  style={{ border: '1px solid rgba(255,255,255,0.2)' }}
                                />
                                <h3 className="text-2xl sm:text-3xl font-light mb-1" style={{ color: settings.rankCard.textColor }}>Username</h3>
                                <div className="flex gap-4 text-sm font-medium opacity-80 mb-6" style={{ color: settings.rankCard.textColor }}>
                                  <span>RANK #1</span>
                                  <span>•</span>
                                  <span>LEVEL 5</span>
                                </div>
                                <div className="w-full max-w-md h-1.5 bg-black/10 rounded-full overflow-hidden">
                                  <div 
                                    className="h-full rounded-full transition-all duration-500"
                                    style={{ width: '70%', backgroundColor: settings.rankCard.progressBarColor }}
                                  />
                                </div>
                              </div>
                            </>
                          );
                        }
                        
                        return null;
                      })()}
                    </div>
                    
                    <p className="text-xs text-center text-gray-500 dark:text-gray-400 mt-6 flex items-center justify-center gap-2">
                      <Check className="w-3 h-3 text-green-500" />
                      Preview matches the generated image
                    </p>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
      <FeatureGateOverlay
        open={!!selectedGuildId && !!isLocked}
        featureTitle="XP Levels"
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
