import { useEffect, useState } from 'react';
import Head from 'next/head';
import DashboardLayout from '@/components/DashboardLayout';
import LoadingScreen from '@/components/LoadingScreen';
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
  ChevronRight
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

export default function Levels() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'leaderboard' | 'settings' | 'rankcard'>('rankcard');
  
  // Data States
  const [settings, setSettings] = useState<any>(null);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [channels, setChannels] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });

  const loadData = async () => {
    const savedGuildId = localStorage.getItem('onne_selected_guild');
    if (!savedGuildId) return;

    try {
      setLoading(true);
      const [settingsData, leaderboardData, channelsData, rolesData] = await Promise.all([
        fetchLevelSettings(savedGuildId),
        fetchLeaderboard(savedGuildId),
        fetchGuildChannels(savedGuildId),
        fetchGuildRoles(savedGuildId)
      ]);
      
      setSettings(settingsData);
      setLeaderboard(leaderboardData.data || []);
      setPagination(leaderboardData.pagination || { page: 1, pages: 1, total: 0 });
      setChannels(channelsData);
      setRoles(rolesData);
    } catch (error) {
      console.error('Error loading level data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSaveSettings = async () => {
    const savedGuildId = localStorage.getItem('onne_selected_guild');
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

  if (loading && !settings) return <LoadingScreen />;

  return (
    <DashboardLayout>
      <Head>
        <title>Leveling | ONNE Dashboard</title>
      </Head>

      <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white flex items-center gap-3">
              <div className="p-2 bg-yellow-500/10 rounded-xl">
                <Trophy className="w-6 h-6 sm:w-8 sm:h-8 text-yellow-500" />
              </div>
              Leveling System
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
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
                {/* Controls */}
                <div className="xl:col-span-4 space-y-6 order-2 xl:order-1">
                  <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
                      <Palette className="w-5 h-5 text-gray-400" />
                      Card Style
                    </h3>

                    <div className="space-y-6">
                      <ColorPicker 
                        label="Background Color" 
                        value={settings.rankCard.background} 
                        onChange={(val: string) => setSettings({ ...settings, rankCard: { ...settings.rankCard, background: val } })} 
                      />
                      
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
                <div className="xl:col-span-8 order-1 xl:order-2">
                  <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm sticky top-6">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-6">
                      Live Preview
                    </h3>
                    
                    <div className="relative w-full aspect-[930/280] rounded-2xl overflow-hidden shadow-2xl ring-1 ring-black/5 dark:ring-white/5 group">
                      {/* Background */}
                      <div 
                        className="absolute inset-0 w-full h-full transition-colors duration-200"
                        style={{ backgroundColor: settings.rankCard.background }}
                      />
                      
                      {/* Overlay */}
                      <div 
                        className="absolute inset-[10px] sm:inset-[20px] rounded-xl transition-colors duration-200"
                        style={{ backgroundColor: `rgba(0, 0, 0, ${settings.rankCard.overlayOpacity})` }}
                      />

                      {/* Content Mockup */}
                      <div className="absolute inset-0 p-4 sm:p-8 flex items-center">
                        {/* Avatar Circle */}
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
                          
                          {/* Progress Bar Background */}
                          <div className="w-full h-5 sm:h-8 bg-black/30 rounded-full overflow-hidden backdrop-blur-sm">
                            {/* Progress Bar Fill */}
                            <div 
                              className="h-full rounded-full transition-all duration-500 ease-out shadow-[0_0_15px_rgba(0,0,0,0.3)]"
                              style={{ 
                                width: '70%', 
                                backgroundColor: settings.rankCard.progressBarColor 
                              }}
                            />
                          </div>
                          
                          <div className="text-right text-[10px] sm:text-xs font-mono opacity-80" style={{ color: settings.rankCard.textColor }}>
                            700 / 1000 XP
                          </div>
                        </div>
                      </div>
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
    </DashboardLayout>
  );
}
