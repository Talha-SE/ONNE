import { useEffect, useState, useCallback } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import DashboardLayout from '@/components/DashboardLayout';
import StatsCard from '@/components/StatsCard';
import LoadingScreen from '@/components/LoadingScreen';
import FeatureGateOverlay from '@/components/FeatureGateOverlay';
import { 
  Cake, 
  PartyPopper,
  Calendar,
  Settings as SettingsIcon,
  Bell,
  MessageSquare,
  UserPlus,
  ChevronDown,
  Check,
  Crown,
  Sparkles,
  Info,
  Clock,
  Search,
  Users,
  Trash2,
  X,
  Send,
  GraduationCap,
  Globe
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  fetchGuildChannels, 
  fetchGuildSettings, 
  updateGuildSettings, 
  fetchGuildRoles,
  fetchBirthdays,
  fetchUpcomingBirthdays,
  saveBirthday,
  deleteBirthday,
  sendBirthdayCollection
} from '@/utils/api';
import { toast } from 'react-hot-toast';
import { useFeatureGate } from '@/hooks/useFeatureGate';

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
    <div className="relative">
      {label && <label className="block text-sm font-medium mb-2 dark:text-gray-300">{label}</label>}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggle();
        }}
        className={`custom-select-trigger w-full flex items-center justify-between px-4 py-2.5 bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl transition-all duration-200 hover:bg-gray-50 dark:hover:bg-white/10 ${
          isOpen ? 'ring-2 ring-blue-500/20 border-blue-500/50' : ''
        }`}
      >
        <div className="flex items-center gap-3 truncate">
          {Icon && <Icon className="w-4 h-4 text-gray-400" />}
          <span className={`text-sm truncate ${selectedOption ? 'text-gray-900 dark:text-white font-medium' : 'text-gray-500'}`}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </div>
        <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="custom-select-dropdown absolute z-50 w-full mt-2 p-1.5 bg-white dark:bg-[#1e293b] border border-gray-200 dark:border-white/10 rounded-xl shadow-2xl shadow-black/50 overflow-hidden"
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
                        ? 'bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 font-bold' 
                        : 'hover:bg-gray-50 dark:hover:bg-white/5 text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    <span className="text-sm">{opt.label}</span>
                    {value === opt.value && <Check className="w-4 h-4" />}
                  </button>
                ))
              ) : (
                <div className="py-4 text-center text-xs text-gray-500">No options available</div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default function Birthdays() {
  const router = useRouter();
  const [selectedGuildId, setSelectedGuildId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'settings' | 'list' | 'upcoming' | 'collection'>('settings');
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<any>(null);
  const [channels, setChannels] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newBday, setNewBday] = useState({ userId: '', date: '' });
  const [guildMembers, setGuildMembers] = useState<any[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [sendingCollection, setSendingCollection] = useState(false);
  const [collectionMsg, setCollectionMsg] = useState({
    channelId: '',
    embedTitle: '🎉 Share Your Birthday!',
    embedDescription: 'Click the button below to set your birthday so we can celebrate with you!',
    buttonText: 'Set Birthday 🎂'
  });

  const [birthdays, setBirthdays] = useState<any[]>([]);
  const [upcomingBirthdays, setUpcomingBirthdays] = useState<any[]>([]);
  const [trialLoading, setTrialLoading] = useState(false);
  const [tutorialEnabled, setTutorialEnabled] = useState(true);
  const { loading: gateLoading, access, startTrial, refresh: refreshGate } = useFeatureGate('birthdays', selectedGuildId);
  const isLocked = !!access && !access.allowed;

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
      const [settingsData, channelsData, rolesData, birthdaysData, upcomingData] = await Promise.all([
        fetchGuildSettings(guildId),
        fetchGuildChannels(guildId),
        fetchGuildRoles(guildId),
        fetchBirthdays(guildId),
        fetchUpcomingBirthdays(guildId)
      ]);
      
      // Initialize birthday settings if they don't exist
      const bdaySettings = settingsData.moderation?.birthdays || {
        enabled: false,
        channelId: '',
        roleId: '',
        message: 'Happy Birthday {user}! Ã°Å¸Å½â€š Hope you have an amazing day!',
        time: '09:00',
        mentionRole: false
      };

      setSettings({ ...settingsData, moderation: { ...settingsData.moderation, birthdays: bdaySettings } });
      setChannels(channelsData || []);
      setRoles(rolesData || []);
      setBirthdays(birthdaysData || []);
      setUpcomingBirthdays(upcomingData || []);
    } catch (error: any) {
      if (error?.response?.data?.code === 'FEATURE_LOCKED') {
        return;
      }
      console.error('Failed to load birthday data:', error);
      toast.error('Failed to load birthday data');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleStartTrial = async () => {
    if (!selectedGuildId) return;
    setTrialLoading(true);
    try {
      await startTrial();
      await refreshGate();
      await loadData(selectedGuildId);
      toast.success('1-day trial started');
    } catch (error: any) {
      toast.error(error?.response?.data?.error || 'Could not start trial');
    } finally {
      setTrialLoading(false);
    }
  };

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

  const handleSaveSettings = async () => {
    if (!selectedGuildId || !settings) return;
    setSaving(true);
    try {
      await updateGuildSettings(selectedGuildId, { 
        moderation: settings.moderation
      });
      toast.success('Settings saved successfully!');
      const updated = await fetchGuildSettings(selectedGuildId);
      setSettings(updated);
    } catch (error) {
      console.error('Failed to save settings:', error);
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const updateBdaySetting = (field: string, value: any) => {
    setSettings({
      ...settings,
      moderation: {
        ...settings.moderation,
        birthdays: {
          ...settings.moderation.birthdays,
          [field]: value
        }
      }
    });
  };

  const handleSaveBirthday = async () => {
    if (!selectedGuildId || !newBday.userId || !newBday.date) return;
    
    try {
      await saveBirthday(selectedGuildId, newBday);
      toast.success('Birthday saved!');
      setShowAddModal(false);
      setNewBday({ userId: '', date: '' });
      loadData(selectedGuildId);
    } catch (error) {
      console.error('Failed to save birthday:', error);
      toast.error('Failed to save birthday');
    }
  };

  const handleSendCollection = async () => {
    if (!selectedGuildId || !collectionMsg.channelId) {
      toast.error('Please select a channel');
      return;
    }
    
    setSendingCollection(true);
    try {
      await sendBirthdayCollection(selectedGuildId, collectionMsg);
      toast.success('Collection message sent!');
    } catch (error) {
      console.error('Failed to send collection message:', error);
      toast.error('Failed to send collection message');
    } finally {
      setSendingCollection(false);
    }
  };

  const fetchMembers = async () => {
    if (!selectedGuildId) return;
    setLoadingMembers(true);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;
      const response = await fetch(`${apiUrl}/api/guilds/${selectedGuildId}/members`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('saya_token')}` }
      });
      if (response.ok) {
        const data = await response.json();
        setGuildMembers(data || []);
      }
    } catch (error) {
      console.error('Failed to fetch members:', error);
    } finally {
      setLoadingMembers(false);
    }
  };

  useEffect(() => {
    if (showAddModal) {
      fetchMembers();
    }
  }, [showAddModal]);

  const handleDeleteBirthday = async (userId: string) => {
    if (!selectedGuildId || !window.confirm('Are you sure you want to remove this birthday?')) return;
    
    try {
      await deleteBirthday(selectedGuildId, userId);
      toast.success('Birthday removed');
      loadData(selectedGuildId);
    } catch (error) {
      console.error('Failed to delete birthday:', error);
      toast.error('Failed to delete birthday');
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <LoadingScreen message="Preparing the party..." />
      </DashboardLayout>
    );
  }

  if (!selectedGuildId) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center h-[60vh] text-center max-w-md mx-auto">
          <div className="w-24 h-24 bg-pink-50 dark:bg-pink-500/10 rounded-3xl flex items-center justify-center mb-6 border border-pink-100 dark:border-pink-500/20">
            <Cake className="w-12 h-12 text-pink-600 dark:text-pink-400" />
          </div>
          <h2 className="text-2xl font-bold dark:text-white mb-2">Select a Server</h2>
          <p className="text-gray-600 dark:text-gray-400 mb-8">
            Please select a server to manage its birthday celebrations.
          </p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <Head>
        <title>Birthdays - Saya</title>
      </Head>

      <div className="relative">
      {gateLoading ? (
        <LoadingScreen message="Checking feature access..." />
      ) : (
      <div className={`space-y-6 relative ${isLocked ? 'pointer-events-none select-none opacity-90' : ''}`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold mb-2 dark:text-white flex items-center gap-3">
              Birthdays
              <Sparkles className="w-6 h-6 text-yellow-500 animate-pulse" />
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Celebrate your community's special days automatically
            </p>
          </div>
          
          <div className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-yellow-500/10 to-amber-500/10 border border-yellow-500/20 rounded-2xl">
            <Crown className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
            <span className="text-sm font-bold text-yellow-700 dark:text-yellow-400">Premium Feature</span>
          </div>
        </div>

        {/* Stats Cards (Live Data Only) */}
        {(() => {
          const now = new Date();
          const currentMonth = now.getUTCMonth();
          const thisMonthCount = birthdays.filter((b) => {
            const d = new Date(b.date);
            return !Number.isNaN(d.getTime()) && d.getUTCMonth() === currentMonth;
          }).length;

          const nextBday = upcomingBirthdays[0];
          const nextTrend = nextBday
            ? `Next: ${nextBday.username || 'Member'} (${new Date(nextBday.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })})`
            : 'No upcoming in 30d';

          const celebratedThisYear = birthdays
            .filter((b) => b.lastCelebratedYear === now.getUTCFullYear())
            .sort((a, b) => new Date(b.updatedAt || b.date).getTime() - new Date(a.updatedAt || a.date).getTime());
          const lastCelebrated = celebratedThisYear[0];
          const lastValue = lastCelebrated
            ? new Date(lastCelebrated.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
            : 'None yet';
          const lastTrend = lastCelebrated
            ? `${lastCelebrated.username || 'Member'}${lastCelebrated.age ? ` (${lastCelebrated.age})` : ''}`
            : 'Ready to celebrate';

          return (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
              <StatsCard
                title="Total Tracked"
                value={birthdays.length.toString()}
                icon={Users}
                color="blue"
              />
              <StatsCard
                title="This Month"
                value={thisMonthCount.toString()}
                icon={Calendar}
                color="purple"
                trend={nextTrend}
                trendUp={!!nextBday}
              />
              <StatsCard
                title="Last Celebrated"
                value={lastValue}
                icon={PartyPopper}
                color="orange"
                trend={lastTrend}
                trendUp={!!lastCelebrated}
              />
            </div>
          );
        })()}

        {/* Simple Tutorial Banner */}
        {tutorialEnabled && (
          <div className="p-4 rounded-2xl bg-emerald-500/[0.07] border border-emerald-500/20 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-500 shrink-0 mt-0.5">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div className="text-xs text-gray-600 dark:text-gray-400 space-y-1">
                <div className="font-bold text-sm text-emerald-600 dark:text-emerald-400">Quick Guide — Birthdays</div>
                <div className="grid sm:grid-cols-3 gap-2">
                  <div><strong className="text-gray-800 dark:text-gray-200">1. Settings:</strong> Enable birthdays, pick channel, time, timezone &amp; GIF.</div>
                  <div><strong className="text-gray-800 dark:text-gray-200">2. Collection Setup:</strong> Post a button message so members submit their birthday.</div>
                  <div><strong className="text-gray-800 dark:text-gray-200">3. Auto-Celebrate:</strong> Saya checks every 15 mins and celebrates once per year.</div>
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

        {/* Tabs */}
        <div className="relative border-b border-gray-200 dark:border-white/5 overflow-x-auto no-scrollbar">
          <nav className="-mb-px flex space-x-8 min-w-max px-1">
            {[
              { id: 'settings', label: 'Settings', icon: SettingsIcon },
              { id: 'collection', label: 'Collection Setup', icon: Send },
              { id: 'list', label: 'Birthday List', icon: Users },
              { id: 'upcoming', label: 'Upcoming', icon: Calendar },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`group relative py-4 px-1 flex items-center gap-2 border-b-2 font-bold text-sm transition-all duration-200 ${
                  activeTab === tab.id
                    ? 'border-pink-500 text-pink-600 dark:text-pink-400'
                    : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 hover:border-gray-300'
                }`}
              >
                <tab.icon className={`w-4 h-4 ${activeTab === tab.id ? 'text-pink-500' : 'text-gray-400 group-hover:text-gray-500'}`} />
                {tab.label}
                {activeTab === tab.id && (
                  <motion.div
                    layoutId="activeTabBday"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-pink-500"
                  />
                )}
              </button>
            ))}
          </nav>
        </div>

        {/* Content */}
        <AnimatePresence mode="wait">
          {activeTab === 'settings' && (
            <motion.div
              key="settings"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-8"
            >
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h2 className="text-2xl font-bold dark:text-white flex items-center gap-2">
                    <SettingsIcon className="w-6 h-6 text-pink-500" />
                    Celebration Settings
                  </h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Configure how birthdays are announced</p>
                </div>
                <button
                  onClick={handleSaveSettings}
                  disabled={saving}
                  className="w-full sm:w-auto px-6 py-2.5 bg-pink-600 hover:bg-pink-700 text-white font-bold rounded-xl transition-all shadow-lg shadow-pink-500/25 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {saving ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <Check className="w-5 h-5" />
                  )}
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                {/* Configuration */}
                <div className="glass p-4 sm:p-6 rounded-2xl border border-gray-200 dark:border-white/5 space-y-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 bg-pink-100 dark:bg-pink-500/10 rounded-xl text-pink-600 dark:text-pink-400">
                        <Cake className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-bold text-gray-900 dark:text-white">Enable Birthdays</h3>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Turn on automatic birthday celebrations</p>
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        className="sr-only peer"
                        checked={settings?.moderation?.birthdays?.enabled}
                        onChange={(e) => updateBdaySetting('enabled', e.target.checked)}
                      />
                      <div className="w-12 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer dark:bg-white/5 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-pink-600 shadow-inner"></div>
                    </label>
                  </div>

                  <div className="space-y-4 pt-4 border-t border-gray-100 dark:border-white/5">
                    <CustomSelect
                      label="Announcement Channel"
                      value={settings?.moderation?.birthdays?.channelId || ''}
                      options={channels.map(ch => ({ label: `#${ch.name}`, value: ch.id }))}
                      onChange={(val) => updateBdaySetting('channelId', val)}
                      isOpen={activeDropdown === 'channel'}
                      onToggle={() => setActiveDropdown(activeDropdown === 'channel' ? null : 'channel')}
                      placeholder="Select a channel"
                      icon={Bell}
                    />

                    <CustomSelect
                      label="Birthday Role"
                      value={settings?.moderation?.birthdays?.roleId || ''}
                      options={[
                        ...roles.map(r => ({ label: r.name, value: r.id })),
                        { label: '+ Create New Role', value: 'create_new_role' }
                      ]}
                      onChange={(val) => {
                        if (val === 'create_new_role') {
                          router.push('/dashboard/roles?action=create');
                        } else {
                          updateBdaySetting('roleId', val);
                        }
                      }}
                      isOpen={activeDropdown === 'role'}
                      onToggle={() => setActiveDropdown(activeDropdown === 'role' ? null : 'role')}
                      placeholder="Select a role to assign"
                      icon={Crown}
                    />

                    <div className="space-y-2">
                      <label className="block text-sm font-medium dark:text-gray-300 flex items-center gap-2">
                        <Clock className="w-4 h-4 text-gray-400" />
                        Announcement Time
                      </label>
                      <input
                        type="time"
                        value={settings?.moderation?.birthdays?.time || '09:00'}
                        onChange={(e) => updateBdaySetting('time', e.target.value)}
                        className="w-full px-4 py-2.5 bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl text-sm outline-none focus:ring-2 focus:ring-pink-500/20 dark:text-white"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
                        <Globe className="w-3.5 h-3.5 text-pink-500" /> Server Timezone
                      </label>
                      <select
                        value={settings?.moderation?.birthdays?.timezone || 'UTC'}
                        onChange={(e) => updateBdaySetting('timezone', e.target.value)}
                        className="w-full px-4 py-2.5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-white/10 rounded-xl text-sm outline-none focus:ring-2 focus:ring-pink-500/20 dark:text-white"
                      >
                        {[
                          { label: 'UTC (Coordinated Universal Time)', value: 'UTC' },
                          { label: 'US Eastern (America/New_York)', value: 'America/New_York' },
                          { label: 'US Pacific (America/Los_Angeles)', value: 'America/Los_Angeles' },
                          { label: 'UK / London (Europe/London)', value: 'Europe/London' },
                          { label: 'Central Europe (Europe/Paris)', value: 'Europe/Paris' },
                          { label: 'Pakistan (Asia/Karachi)', value: 'Asia/Karachi' },
                          { label: 'Dubai / UAE (Asia/Dubai)', value: 'Asia/Dubai' },
                          { label: 'India (Asia/Kolkata)', value: 'Asia/Kolkata' },
                          { label: 'Japan (Asia/Tokyo)', value: 'Asia/Tokyo' },
                          { label: 'Korea (Asia/Seoul)', value: 'Asia/Seoul' },
                          { label: 'Australia (Australia/Sydney)', value: 'Australia/Sydney' },
                        ].map((tz) => (
                          <option key={tz.value} value={tz.value}>{tz.label}</option>
                        ))}
                      </select>
                      <p className="text-[11px] text-gray-500 dark:text-gray-400">
                        Birthday messages trigger at your chosen time in this timezone.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Message Customization */}
                <div className="glass p-4 sm:p-6 rounded-2xl border border-gray-200 dark:border-white/5 space-y-6">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-indigo-100 dark:bg-indigo-500/10 rounded-xl text-indigo-600 dark:text-indigo-400">
                      <MessageSquare className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900 dark:text-white">Announcement Message</h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400">Customize the birthday shoutout</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="relative">
                      <textarea
                        value={settings?.moderation?.birthdays?.message || ''}
                        onChange={(e) => updateBdaySetting('message', e.target.value)}
                        rows={4}
                        placeholder="Type your message here..."
                        className="w-full px-4 py-3 bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-pink-500/20 dark:text-white resize-none"
                      />
                      <div className="absolute bottom-3 right-3 flex gap-1.5">
                        {['{user}', '{age}'].map(tag => (
                          <button
                            key={tag}
                            onClick={() => updateBdaySetting('message', (settings?.moderation?.birthdays?.message || '') + ' ' + tag)}
                            className="px-2 py-1 bg-gray-100 dark:bg-white/10 hover:bg-gray-200 dark:hover:bg-white/20 rounded-lg text-[10px] font-bold text-gray-500 dark:text-gray-400 transition-colors"
                          >
                            {tag}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="p-4 bg-pink-50 dark:bg-pink-500/5 rounded-2xl border border-pink-100 dark:border-pink-500/10">
                      <div className="flex items-center gap-2 mb-2">
                        <Info className="w-4 h-4 text-pink-500" />
                        <span className="text-xs font-bold text-pink-700 dark:text-pink-400 uppercase tracking-wider">Preview</span>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-300 italic">
                        {(settings?.moderation?.birthdays?.message || '')
                          .replace('{user}', '@Member')
                          .replace('{age}', '21') || 'No message set...'}
                      </p>
                      {settings?.moderation?.birthdays?.includeGif !== false && (
                        <div className="mt-2 text-[11px] text-pink-600 dark:text-pink-400 font-medium">
                          + Built-in celebratory birthday GIF attached automatically
                        </div>
                      )}
                    </div>

                    <label className="flex items-center gap-3 cursor-pointer group">
                      <div className="relative flex items-center">
                        <input
                        type="checkbox"
                        checked={settings?.moderation?.birthdays?.includeGif !== false}
                        onChange={(e) => updateBdaySetting('includeGif', e.target.checked)}
                        className="w-5 h-5 rounded-lg border-gray-300 dark:border-white/10 text-pink-600 focus:ring-pink-500/20 bg-transparent transition-all"
                      />
                      </div>
                      <span className="text-sm font-medium text-gray-600 dark:text-gray-400 group-hover:text-gray-900 dark:group-hover:text-gray-200 transition-colors">
                        Include built-in birthday celebration GIF in announcement
                      </span>
                    </label>

                    <label className="flex items-center gap-3 cursor-pointer group">
                      <div className="relative flex items-center">
                        <input
                        type="checkbox"
                        checked={settings?.moderation?.birthdays?.mentionRole}
                        onChange={(e) => updateBdaySetting('mentionRole', e.target.checked)}
                        className="w-5 h-5 rounded-lg border-gray-300 dark:border-white/10 text-pink-600 focus:ring-pink-500/20 bg-transparent transition-all"
                      />
                      </div>
                      <span className="text-sm font-medium text-gray-600 dark:text-gray-400 group-hover:text-gray-900 dark:group-hover:text-gray-200 transition-colors">
                        Mention the birthday role in the announcement
                      </span>
                    </label>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'collection' && (
            <motion.div
              key="collection"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              <div className="flex justify-end">
                <button
                  onClick={handleSendCollection}
                  disabled={sendingCollection}
                  className="px-6 py-2.5 bg-gradient-to-r from-pink-600 to-rose-600 text-white font-bold rounded-xl transition-all shadow-lg shadow-pink-500/25 flex items-center gap-2 disabled:opacity-50"
                >
                  {sendingCollection ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <Send className="w-5 h-5" />
                  )}
                  {sendingCollection ? 'Sending...' : 'Send Collection Message'}
                </button>
              </div>

              <div className="glass p-6 rounded-2xl border border-gray-200 dark:border-white/5 space-y-8">
                <div className="max-w-3xl mx-auto space-y-6">
                  
                  {/* Channel Selection */}
                  <CustomSelect
                    label="Select Channel"
                    value={collectionMsg.channelId}
                    options={channels.map(c => ({ label: `# ${c.name}`, value: c.id }))}
                    onChange={(val) => setCollectionMsg({ ...collectionMsg, channelId: val })}
                    isOpen={activeDropdown === 'collection-channel'}
                    onToggle={() => setActiveDropdown(activeDropdown === 'collection-channel' ? null : 'collection-channel')}
                    placeholder="Select a channel"
                    icon={MessageSquare}
                  />

                  {/* Embed Configuration */}
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <label className="block text-sm font-bold text-gray-700 dark:text-gray-300">
                        Embed Title
                      </label>
                      <input
                        type="text"
                        value={collectionMsg.embedTitle}
                        onChange={(e) => setCollectionMsg({ ...collectionMsg, embedTitle: e.target.value })}
                        className="w-full px-4 py-3 bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl text-sm outline-none focus:ring-2 focus:ring-pink-500/20 dark:text-white"
                        placeholder="e.g. 🎉 Share Your Birthday!"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="block text-sm font-bold text-gray-700 dark:text-gray-300">
                        Embed Description
                      </label>
                      <textarea
                        value={collectionMsg.embedDescription}
                        onChange={(e) => setCollectionMsg({ ...collectionMsg, embedDescription: e.target.value })}
                        rows={3}
                        className="w-full px-4 py-3 bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl text-sm outline-none focus:ring-2 focus:ring-pink-500/20 dark:text-white resize-none"
                        placeholder="e.g. Click the button below..."
                      />
                    </div>
                  </div>

                  {/* Button Configuration */}
                  <div className="space-y-2">
                    <label className="block text-sm font-bold text-gray-700 dark:text-gray-300">
                      Button Text
                    </label>
                    <input
                      type="text"
                      value={collectionMsg.buttonText}
                      onChange={(e) => setCollectionMsg({ ...collectionMsg, buttonText: e.target.value })}
                      className="w-full px-4 py-3 bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl text-sm outline-none focus:ring-2 focus:ring-pink-500/20 dark:text-white"
                      placeholder="e.g. Set Birthday 🎂"
                    />
                  </div>

                  {/* Preview */}
                  <div className="mt-8 p-6 bg-[#36393f] rounded-lg border border-gray-700">
                    <div className="flex gap-4">
                      <div className="w-10 h-10 rounded-full bg-pink-500 flex-shrink-0" />
                      <div className="flex-1 space-y-2">
                        <div className="flex items-baseline gap-2">
                          <span className="font-bold text-white">Saya</span>
                          <span className="bg-indigo-500 text-[10px] text-white px-1 rounded uppercase font-bold">BOT</span>
                          <span className="text-xs text-gray-400">Today at 12:00 PM</span>
                        </div>
                        
                        <div className="border-l-4 border-pink-500 bg-[#2f3136] rounded p-4 max-w-lg">
                          <h4 className="font-bold text-white mb-2">{collectionMsg.embedTitle || 'Title'}</h4>
                          <p className="text-sm text-gray-300">{collectionMsg.embedDescription || 'Description'}</p>
                        </div>

                        <div className="flex gap-2">
                          <button className="px-4 py-2 bg-[#5865F2] text-white rounded font-medium text-sm hover:bg-[#4752C4] transition-colors">
                            {collectionMsg.buttonText || 'Button'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'list' && (
            <motion.div
              key="list"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              <div className="flex flex-col sm:flex-row justify-between gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search by username..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-12 pr-4 py-3 bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-pink-500/20 dark:text-white"
                  />
                </div>
                <button 
                  onClick={() => setShowAddModal(true)}
                  className="px-6 py-3 bg-pink-600 hover:bg-pink-700 text-white font-bold rounded-2xl transition-all shadow-lg shadow-pink-500/25 flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <UserPlus className="w-5 h-5" />
                  Add Birthday
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {birthdays
                  .filter(b => (b.username || 'Unknown').toLowerCase().includes(searchQuery.toLowerCase()))
                  .map((bday) => (
                  <motion.div
                    key={bday._id || bday.userId}
                    layout
                    className="glass p-5 rounded-2xl border border-gray-200 dark:border-white/5 hover:border-pink-500/30 transition-all group relative"
                  >
                    <button
                      onClick={() => handleDeleteBirthday(bday.userId)}
                      className="absolute top-4 right-4 p-2 text-gray-400 hover:text-red-500 hover:bg-red-500/10 rounded-xl transition-all opacity-0 group-hover:opacity-100"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <div className="flex items-center gap-4">
                      {bday.avatar ? (
                        <img src={bday.avatar} alt={bday.username} className="w-12 h-12 rounded-xl object-cover shadow-lg" />
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-pink-500 to-rose-600 flex items-center justify-center text-white font-bold text-lg shadow-lg shadow-pink-500/20 group-hover:scale-110 transition-transform">
                          {(bday.username || 'U').charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-gray-900 dark:text-white truncate">{bday.username || 'Unknown User'}</h4>
                        <p className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {new Date(bday.date).toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="text-lg font-black text-pink-600 dark:text-pink-400">
                          {bday.age}
                        </span>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter">Years</p>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {activeTab === 'upcoming' && (
            <motion.div
              key="upcoming"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              {upcomingBirthdays.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {upcomingBirthdays.map((bday) => (
                    <div key={bday._id} className="glass p-5 rounded-2xl border border-pink-500/20 bg-pink-500/5 flex items-center gap-4">
                       <div className="w-12 h-12 rounded-xl bg-pink-500 flex items-center justify-center text-white">
                         <PartyPopper className="w-6 h-6" />
                       </div>
                       <div>
                         <h4 className="font-bold dark:text-white">{bday.username}</h4>
                         <p className="text-sm text-pink-600 dark:text-pink-400 font-bold">
                           {new Date(bday.date).toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}
                         </p>
                       </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-20 bg-white/50 dark:bg-white/5 rounded-3xl border border-dashed border-gray-300 dark:border-white/10">
                  <div className="w-20 h-20 bg-pink-50 dark:bg-pink-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
                    <Calendar className="w-10 h-10 text-pink-600 dark:text-pink-400" />
                  </div>
                  <h3 className="text-xl font-bold dark:text-white mb-2">Upcoming Celebrations</h3>
                  <p className="text-gray-500 dark:text-gray-400 max-w-sm mx-auto">
                    No birthdays scheduled for the next 30 days. Time to invite more friends to the server!
                  </p>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      )}

      <FeatureGateOverlay
        open={!!selectedGuildId && !!isLocked}
        featureTitle="Birthdays"
        requiredPlan={access?.requiredPlan}
        allowedPlans={access?.allowedPlans}
        trialStatus={access?.trialStatus}
        trialExpiresAt={access?.trialExpiresAt}
        pricingPath={access?.pricingPath || '/pricing'}
        onStartTrial={handleStartTrial}
        trialLoading={trialLoading}
      />
      </div>

      {/* Add Birthday Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddModal(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-lg bg-white dark:bg-[#0f172a] rounded-[2.5rem] shadow-2xl border border-gray-200 dark:border-white/10 overflow-hidden"
            >
              <div className="p-5 sm:p-8 border-b border-gray-100 dark:border-white/5 flex justify-between items-center">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-pink-500/10 flex items-center justify-center text-pink-500 flex-shrink-0">
                    <UserPlus className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white tracking-tight">Add Birthday</h2>
                    <p className="text-sm text-gray-500 font-medium">Register a user's special day</p>
                  </div>
                </div>
                <button onClick={() => setShowAddModal(false)} className="p-2 hover:bg-gray-100 dark:hover:bg-white/5 rounded-full">
                  <X className="w-6 h-6 text-gray-400" />
                </button>
              </div>

              <div className="p-5 sm:p-8 space-y-6">
                <CustomSelect
                  label="Select User"
                  value={newBday.userId}
                  options={guildMembers.map(m => ({ label: m.username, value: m.id }))}
                  onChange={(val) => setNewBday({ ...newBday, userId: val })}
                  isOpen={activeDropdown === 'user-select'}
                  onToggle={() => setActiveDropdown(activeDropdown === 'user-select' ? null : 'user-select')}
                  placeholder={loadingMembers ? "Loading members..." : "Choose a member"}
                  icon={Users}
                />

                <div className="space-y-2">
                  <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                    Birthday Date
                  </label>
                  <input
                    type="date"
                    value={newBday.date}
                    onChange={(e) => setNewBday({ ...newBday, date: e.target.value })}
                    className="w-full p-4 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl outline-none focus:ring-4 focus:ring-pink-500/10 focus:border-pink-500/50 transition-all font-bold dark:text-white"
                  />
                </div>
              </div>

              <div className="p-5 sm:p-8 border-t border-gray-100 dark:border-white/5 flex gap-4 bg-gray-50/50 dark:bg-white/5">
                <button
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 px-6 py-4 rounded-2xl font-bold text-gray-500 hover:bg-gray-100 dark:hover:bg-white/5 transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveBirthday}
                  disabled={!newBday.userId || !newBday.date}
                  className="flex-1 px-6 py-4 bg-pink-600 hover:bg-pink-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-2xl font-bold shadow-lg shadow-pink-500/25 transition-all flex items-center justify-center gap-2"
                >
                  Save Birthday
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </DashboardLayout>
  );
}
