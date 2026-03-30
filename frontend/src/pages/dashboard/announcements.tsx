import { useEffect, useState, useCallback } from 'react';
import Head from 'next/head';
import DashboardLayout from '@/components/DashboardLayout';
import LoadingScreen from '@/components/LoadingScreen';
import FeatureGateOverlay from '@/components/FeatureGateOverlay';
import { 
  Megaphone, 
  Calendar, 
  Repeat, 
  Send,
  RefreshCw,
  Trash2,
  Clock,
  Eye,
  Sparkles,
  ChevronDown,
  Check,
  X,
  Hash,
  Globe
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { fetchAnnouncements, createAnnouncement, deleteAnnouncement, fetchGuildChannels, fetchGuildRoles } from '@/utils/api';
import { useFeatureGate } from '@/hooks/useFeatureGate';
import { toast } from 'react-hot-toast';

interface AnnouncementState {
  content: string;
  channelIds: string[];
  scheduledFor: string;
  repeatInterval: string;
  timezone: string;
  crossPost: boolean;
  type: 'announcement' | 'reminder';
  mentions: string[];
  embed: {
    title: string;
    color: string;
    image: string;
    footer: string;
  };
}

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
          isOpen ? 'ring-2 ring-pink-500/20 border-pink-500/50' : ''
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
              className="custom-select-dropdown absolute z-50 w-full mt-2 p-1.5 bg-card border border-border/50 dark:border-white/10 rounded-xl shadow-2xl shadow-black/50 overflow-hidden"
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
                        ? 'bg-pink-50 dark:bg-pink-500/10 text-pink-600 dark:text-pink-400 font-bold' 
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

export default function Announcements() {
  const [selectedGuildId, setSelectedGuildId] = useState<string | null>(null);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [channels, setChannels] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<Date | null>(null);
  const [trialLoading, setTrialLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('content');
  const { loading: gateLoading, access, startTrial, refresh: refreshGate } = useFeatureGate('announcements', selectedGuildId);
  const isLocked = !!access && !access.allowed;

  const [newAnnouncement, setNewAnnouncement] = useState<AnnouncementState>({
    content: '',
    channelIds: [] as string[],
    scheduledFor: '',
    repeatInterval: 'none',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    crossPost: false,
    type: 'announcement',
    mentions: [],
    embed: {
      title: '',
      color: '#ec4899', // Default pink
      image: '',
      footer: ''
    }
  });

  const timezones = [
    { label: "UTC (Coordinated Universal Time)", value: "UTC" },
    { label: "EST (Eastern Standard Time)", value: "America/New_York" },
    { label: "PST (Pacific Standard Time)", value: "America/Los_Angeles" },
    { label: "GMT (Greenwich Mean Time)", value: "Europe/London" },
    { label: "CET (Central European Time)", value: "Europe/Paris" },
    { label: "IST (India Standard Time)", value: "Asia/Kolkata" },
    { label: "JST (Japan Standard Time)", value: "Asia/Tokyo" },
    { label: "AEST (Australian Eastern Standard Time)", value: "Australia/Sydney" },
    { label: "Local Time", value: Intl.DateTimeFormat().resolvedOptions().timeZone }
  ];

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

  const loadData = useCallback(async (silent = false) => {
    if (!selectedGuildId) return;
    if (access && !access.allowed) {
      setLoading(false);
      return;
    }

    if (silent) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    try {
      const [announcementsData, channelsData, rolesData] = await Promise.all([
        fetchAnnouncements(selectedGuildId),
        fetchGuildChannels(selectedGuildId),
        fetchGuildRoles(selectedGuildId)
      ]);
      setAnnouncements(announcementsData);
      setChannels(channelsData);
      setRoles(rolesData);
      setLastRefreshedAt(new Date());
    } catch (error: any) {
      if (error?.response?.data?.code !== 'FEATURE_LOCKED') {
        console.error('Error loading announcements data:', error);
      }
    } finally {
      if (silent) {
        setRefreshing(false);
      } else {
        setLoading(false);
      }
    }
  }, [selectedGuildId, access?.allowed]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncSelectedGuild = () => {
      setSelectedGuildId(localStorage.getItem('onne_selected_guild'));
    };
    syncSelectedGuild();
    window.addEventListener('guildChanged', syncSelectedGuild);
    return () => window.removeEventListener('guildChanged', syncSelectedGuild);
  }, [loadData]);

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

  const handleCreate = async () => {
    if (!selectedGuildId) return;

    // Validation
    if (newAnnouncement.channelIds.length === 0) {
      alert('Please select at least one channel to send the announcement to.');
      setActiveTab('targeting');
      return;
    }

    if (!newAnnouncement.content && !newAnnouncement.embed.title && !newAnnouncement.embed.image) {
      alert('Please provide some content or an embed title/image.');
      setActiveTab('content');
      return;
    }

    if (newAnnouncement.type === 'reminder' && !newAnnouncement.scheduledFor) {
      alert('Reminders must be scheduled. Please pick a time.');
      setActiveTab('schedule');
      return;
    }

    try {
      await createAnnouncement(selectedGuildId, newAnnouncement);
      setShowModal(false);
      loadData();
      // Reset form
      setNewAnnouncement({
        content: '',
        channelIds: [],
        scheduledFor: '',
        repeatInterval: 'none',
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        crossPost: false,
        type: 'announcement',
        mentions: [],
        embed: { title: '', color: '#ec4899', image: '', footer: '' }
      });
    } catch (error: any) {
      if (error?.response?.data?.code !== 'FEATURE_LOCKED') {
        console.error('Error creating announcement:', error);
      }
      alert(error?.response?.data?.error || 'Failed to create announcement. Please try again.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!selectedGuildId) return;
    if (!confirm('Are you sure you want to delete this announcement?')) return;

    try {
      await deleteAnnouncement(selectedGuildId, id);
      loadData();
    } catch (error: any) {
      if (error?.response?.data?.code !== 'FEATURE_LOCKED') {
        console.error('Error deleting announcement:', error);
      }
    }
  };

  const handleRefreshStats = async () => {
    await loadData(true);
  };

  if (loading || gateLoading) {
    return (
      <DashboardLayout>
        <LoadingScreen message="Loading announcements..." />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <Head>
        <title>Announcements - ONNE</title>
      </Head>

      <div className="relative">
      <div className={`${isLocked ? 'pointer-events-none select-none opacity-90' : ''}`}>
      <div className="mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Megaphone className="w-8 h-8 text-pink-500" />
            Announcements & Scheduling
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Schedule messages, set up recurring announcements, and manage cross-posting.
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Reactions are live. Discord does not provide direct view counts for normal bot posts, so views may stay 0 unless custom tracking is added.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleRefreshStats}
            disabled={refreshing || loading}
            className="px-4 py-2 bg-white/70 dark:bg-white/10 text-gray-700 dark:text-gray-200 rounded-lg hover:bg-white dark:hover:bg-white/20 border border-gray-200 dark:border-white/10 flex items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
            title={lastRefreshedAt ? `Last refreshed: ${lastRefreshedAt.toLocaleTimeString()}` : 'Refresh stats'}
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Refreshing...' : 'Refresh Stats'}
          </button>
          <button
            onClick={() => setShowModal(true)}
            className="px-4 py-2 bg-pink-600 text-white rounded-lg hover:bg-pink-700 flex items-center gap-2"
          >
            <Calendar className="w-4 h-4" />
            Schedule New
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:gap-6">
        {announcements.map((announcement, index) => (
          <motion.div
            key={announcement._id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="glass dark:bg-white/5 p-4 sm:p-6 rounded-2xl border border-gray-200 dark:border-white/10 shadow-sm hover:shadow-md transition-all duration-300 group"
          >
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-3 mb-4">
                  <span className={`px-3 py-1 text-[10px] font-bold tracking-wider uppercase rounded-full border ${
                    announcement.status === 'sent' 
                      ? 'bg-green-500/10 text-green-600 border-green-500/20' 
                      : announcement.status === 'pending' 
                        ? 'bg-blue-500/10 text-blue-600 border-blue-500/20' 
                        : 'bg-red-500/10 text-red-600 border-red-500/20'
                  }`}>
                    {announcement.status}
                  </span>
                  
                  <div className="flex items-center gap-1.5 text-xs font-medium text-pink-600 dark:text-pink-400 bg-pink-500/10 px-2.5 py-1 rounded-full">
                    <Clock className="w-3.5 h-3.5" />
                    {new Date(announcement.scheduledFor).toLocaleString(undefined, {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                      timeZoneName: 'short'
                    })}
                  </div>

                  {announcement.repeatInterval !== 'none' && (
                    <div className="flex items-center gap-1.5 text-xs font-medium text-pink-600 dark:text-pink-400 bg-pink-500/10 px-2.5 py-1 rounded-full">
                      <Repeat className="w-3.5 h-3.5" />
                      Repeats {announcement.repeatInterval}
                    </div>
                  )}

                  {announcement.crossPost && (
                    <div className="flex items-center gap-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 px-2.5 py-1 rounded-full">
                      <Send className="w-3.5 h-3.5" />
                      Auto-Publish
                    </div>
                  )}
                </div>

                <div className="relative mb-4">
                  <p className="text-gray-900 dark:text-white/90 whitespace-pre-wrap leading-relaxed text-sm font-medium">
                    {announcement.content}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 mb-6">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mr-1">Channels</span>
                  {announcement.channelIds.map((id: string) => {
                    const channel = channels.find(c => c.id === id);
                    return (
                      <span key={id} className="flex items-center gap-1 text-xs font-bold text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-white/10 px-2.5 py-1 rounded-lg border border-gray-200 dark:border-white/5">
                        <Hash className="w-3 h-3 text-gray-400" />
                        {channel?.name || id}
                      </span>
                    );
                  })}
                </div>
                
                {/* Engagement Stats */}
                <div className="flex items-center gap-6 text-sm border-t border-gray-100 dark:border-white/5 pt-4 mt-2">
                  <div className="flex items-center gap-2 group/stat cursor-help" title="Views (0 when not tracked)">
                    <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-500 group-hover/stat:scale-110 transition-transform">
                      <Eye className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs text-gray-500 font-medium">Views</div>
                      <div className="text-sm font-bold dark:text-white">{announcement.engagementStats?.views ?? 0}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 group/stat cursor-help" title="Reactions">
                    <div className="w-8 h-8 rounded-lg bg-yellow-500/10 flex items-center justify-center text-yellow-500 group-hover/stat:scale-110 transition-transform">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs text-gray-500 font-medium">Reactions</div>
                      <div className="text-sm font-bold dark:text-white">{announcement.engagementStats?.reactions ?? 0}</div>
                    </div>
                  </div>
                </div>
              </div>
              
              <button
                onClick={() => handleDelete(announcement._id)}
                className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-500/10 rounded-xl transition-all duration-200 opacity-0 group-hover:opacity-100"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            </div>
          </motion.div>
        ))}

        {announcements.length === 0 && !loading && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-20 glass rounded-3xl border border-dashed border-gray-300 dark:border-white/10"
          >
            <div className="w-16 h-16 bg-pink-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <Megaphone className="w-8 h-8 text-pink-500" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">No announcements found</h3>
            <p className="text-gray-500 dark:text-gray-400 mt-1">Time to make some noise and reach your community!</p>
            <button
              onClick={() => setShowModal(true)}
              className="mt-6 px-6 py-2.5 bg-pink-600 text-white rounded-xl hover:bg-pink-700 font-bold transition-all shadow-lg shadow-pink-500/20 active:scale-95"
            >
              Schedule First Announcement
            </button>
          </motion.div>
        )}
      </div>

      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 flex items-center justify-center z-[100] px-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowModal(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-4xl bg-white dark:bg-[#0f172a] rounded-[2rem] shadow-2xl border border-gray-200 dark:border-white/10 flex flex-col max-h-[90vh] overflow-hidden"
            >
              {/* Header */}
              <div className="p-6 border-b border-gray-100 dark:border-white/5 flex justify-between items-center bg-white/50 dark:bg-black/20 backdrop-blur-sm">
                <div className="flex items-center gap-4">
                   <div className="p-3 rounded-2xl bg-gradient-to-br from-pink-500/20 to-rose-500/20 text-pink-500">
                     <Calendar className="w-6 h-6" />
                   </div>
                   <div>
                     <h2 className="text-xl font-black text-gray-900 dark:text-white tracking-tight">Create {newAnnouncement.type === 'reminder' ? 'Reminder' : 'Announcement'}</h2>
                     <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">Design and schedule your message</p>
                   </div>
                </div>
                
                <div className="flex items-center gap-3">
                   <div className="flex bg-gray-100 dark:bg-white/5 p-1 rounded-xl">
                      <button
                         onClick={() => setNewAnnouncement({...newAnnouncement, type: 'announcement'})}
                         className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${newAnnouncement.type === 'announcement' ? 'bg-white dark:bg-white/10 shadow text-pink-600 dark:text-pink-400' : 'text-gray-500 dark:text-gray-400'}`}
                      >
                        Announcement
                      </button>
                      <button
                         onClick={() => setNewAnnouncement({...newAnnouncement, type: 'reminder'})}
                         className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${newAnnouncement.type === 'reminder' ? 'bg-white dark:bg-white/10 shadow text-indigo-600 dark:text-indigo-400' : 'text-gray-500 dark:text-gray-400'}`}
                      >
                        Reminder
                      </button>
                   </div>
                   <button
                     onClick={() => setShowModal(false)}
                     className="p-2 hover:bg-gray-100 dark:hover:bg-white/5 rounded-full transition-colors"
                   >
                     <X className="w-6 h-6 text-gray-400" />
                   </button>
                </div>
              </div>

              <div className="flex flex-1 overflow-hidden">
                 {/* Sidebar / Tabs */}
                 <div className="w-64 bg-gray-50 dark:bg-black/20 border-r border-gray-100 dark:border-white/5 p-4 space-y-2">
                    {[
                       { id: 'content', label: 'Content', icon: Megaphone },
                       { id: 'styling', label: 'Styling & Embed', icon: Sparkles },
                       { id: 'targeting', label: 'Channels & Mentions', icon: Hash },
                       { id: 'schedule', label: 'Schedule & Repeat', icon: Clock }
                    ].map(tab => (
                       <button
                          key={tab.id}
                          onClick={() => setActiveTab(tab.id)}
                          className={`w-full flex items-center gap-3 p-3 rounded-xl text-sm font-bold transition-all ${
                             activeTab === tab.id 
                             ? 'bg-pink-500 text-white shadow-lg shadow-pink-500/20' 
                             : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-white/5'
                          }`}
                       >
                          <tab.icon className="w-4 h-4" />
                          {tab.label}
                       </button>
                    ))}
                 </div>

                 {/* Content Area */}
                 <div className="flex-1 p-6 overflow-y-auto custom-scrollbar bg-white/50 dark:bg-transparent">
                    {activeTab === 'content' && (
                       <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
                          <label className="block text-sm font-bold text-gray-700 dark:text-gray-300">Message Content</label>
                          <div className="relative group">
                             <textarea
                               className="w-full p-4 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl h-64 focus:ring-4 focus:ring-pink-500/10 focus:border-pink-500/50 outline-none transition-all dark:text-white resize-none font-medium placeholder:text-gray-400 leading-relaxed"
                               value={newAnnouncement.content}
                               onChange={e => setNewAnnouncement({...newAnnouncement, content: e.target.value})}
                               placeholder={`Write your ${newAnnouncement.type}... Supports Markdown and Emoji.`}
                             />
                             <div className="absolute bottom-4 right-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest bg-white dark:bg-[#1e293b] px-2 py-1 rounded-md border border-gray-100 dark:border-white/10">
                               {newAnnouncement.content.length} chars
                             </div>
                          </div>
                       </div>
                    )}

                    {activeTab === 'styling' && (
                       <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
                          <div>
                             <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Embed Title</label>
                             <input 
                                type="text"
                                value={newAnnouncement.embed.title}
                                onChange={e => setNewAnnouncement({...newAnnouncement, embed: {...newAnnouncement.embed, title: e.target.value}})}
                                className="w-full p-3 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl focus:ring-4 focus:ring-pink-500/10 outline-none transition-all dark:text-white font-medium"
                                placeholder="Big Bold Title"
                             />
                          </div>
                          <div>
                             <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Embed Color</label>
                             <div className="flex gap-2">
                                <input 
                                   type="color"
                                   value={newAnnouncement.embed.color}
                                   onChange={e => setNewAnnouncement({...newAnnouncement, embed: {...newAnnouncement.embed, color: e.target.value}})}
                                   className="w-12 h-12 rounded-xl cursor-pointer border-0 bg-transparent p-0"
                                />
                                <input 
                                   type="text"
                                   value={newAnnouncement.embed.color}
                                   onChange={e => setNewAnnouncement({...newAnnouncement, embed: {...newAnnouncement.embed, color: e.target.value}})}
                                   className="flex-1 p-3 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl focus:ring-4 focus:ring-pink-500/10 outline-none transition-all dark:text-white font-mono uppercase"
                                />
                             </div>
                          </div>
                          <div>
                             <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Image URL</label>
                             <input 
                                type="url"
                                value={newAnnouncement.embed.image}
                                onChange={e => setNewAnnouncement({...newAnnouncement, embed: {...newAnnouncement.embed, image: e.target.value}})}
                                className="w-full p-3 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl focus:ring-4 focus:ring-pink-500/10 outline-none transition-all dark:text-white font-medium"
                                placeholder="https://..."
                             />
                          </div>
                          <div>
                             <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Footer Text</label>
                             <input 
                                type="text"
                                value={newAnnouncement.embed.footer}
                                onChange={e => setNewAnnouncement({...newAnnouncement, embed: {...newAnnouncement.embed, footer: e.target.value}})}
                                className="w-full p-3 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl focus:ring-4 focus:ring-pink-500/10 outline-none transition-all dark:text-white font-medium"
                                placeholder="Small text at the bottom"
                             />
                          </div>
                       </div>
                    )}

                    {activeTab === 'targeting' && (
                       <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
                          <div>
                             <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Target Channels</label>
                             <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto custom-scrollbar p-1">
                                {channels.map(channel => (
                                   <button
                                     key={channel.id}
                                     onClick={() => {
                                       const exists = newAnnouncement.channelIds.includes(channel.id);
                                       setNewAnnouncement({
                                         ...newAnnouncement,
                                         channelIds: exists 
                                           ? newAnnouncement.channelIds.filter(id => id !== channel.id)
                                           : [...newAnnouncement.channelIds, channel.id]
                                       });
                                     }}
                                     className={`flex items-center gap-2 p-3 rounded-xl text-left transition-all ${
                                       newAnnouncement.channelIds.includes(channel.id)
                                         ? 'bg-pink-500/10 border border-pink-500/30 text-pink-600 dark:text-pink-400' 
                                         : 'hover:bg-gray-100 dark:hover:bg-white/10 border border-transparent text-gray-600 dark:text-gray-400'
                                     }`}
                                   >
                                     <div className={`w-4 h-4 rounded flex items-center justify-center border transition-colors ${
                                       newAnnouncement.channelIds.includes(channel.id) ? 'bg-pink-500 border-pink-500 text-white' : 'border-gray-300 dark:border-white/20'
                                     }`}>
                                       {newAnnouncement.channelIds.includes(channel.id) && <Check className="w-3 h-3" />}
                                     </div>
                                     <span className="text-xs font-bold truncate">#{channel.name}</span>
                                   </button>
                                ))}
                             </div>
                          </div>

                          <div>
                             <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Mentions (Roles)</label>
                             <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto custom-scrollbar p-1">
                                {roles.map(role => (
                                   <button
                                     key={role.id}
                                     onClick={() => {
                                       const exists = newAnnouncement.mentions.includes(role.id);
                                       setNewAnnouncement({
                                         ...newAnnouncement,
                                         mentions: exists 
                                           ? newAnnouncement.mentions.filter(id => id !== role.id)
                                           : [...newAnnouncement.mentions, role.id]
                                       });
                                     }}
                                     className={`flex items-center gap-2 p-3 rounded-xl text-left transition-all ${
                                       newAnnouncement.mentions.includes(role.id)
                                         ? 'bg-indigo-500/10 border border-indigo-500/30 text-indigo-600 dark:text-indigo-400' 
                                         : 'hover:bg-gray-100 dark:hover:bg-white/10 border border-transparent text-gray-600 dark:text-gray-400'
                                     }`}
                                   >
                                     <div className={`w-4 h-4 rounded flex items-center justify-center border transition-colors ${
                                       newAnnouncement.mentions.includes(role.id) ? 'bg-indigo-500 border-indigo-500 text-white' : 'border-gray-300 dark:border-white/20'
                                     }`}>
                                       {newAnnouncement.mentions.includes(role.id) && <Check className="w-3 h-3" />}
                                     </div>
                                     <div className="w-2 h-2 rounded-full" style={{ backgroundColor: role.color ? `#${role.color.toString(16)}` : '#99aab5' }} />
                                     <span className="text-xs font-bold truncate" style={{ color: role.color ? `#${role.color.toString(16)}` : undefined }}>{role.name}</span>
                                   </button>
                                ))}
                             </div>
                          </div>
                       </div>
                    )}

                    {activeTab === 'schedule' && (
                       <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
                          <div>
                              <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Schedule Time</label>
                              <input
                                type="datetime-local"
                                className="w-full p-3 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl focus:ring-4 focus:ring-pink-500/10 outline-none transition-all dark:text-white text-sm font-medium"
                                value={newAnnouncement.scheduledFor}
                                onChange={e => setNewAnnouncement({...newAnnouncement, scheduledFor: e.target.value})}
                              />
                              <button
                                onClick={() => {
                                  const bestTime = new Date();
                                  bestTime.setDate(bestTime.getDate() + 1);
                                  bestTime.setHours(14, 0, 0, 0);
                                  const formatted = bestTime.toISOString().slice(0, 16);
                                  setNewAnnouncement({...newAnnouncement, scheduledFor: formatted});
                                }}
                                className="mt-2 text-xs font-bold text-indigo-500 hover:underline flex items-center gap-1"
                              >
                                 <Sparkles className="w-3 h-3" />
                                 Pick best time automatically
                              </button>
                          </div>

                          <CustomSelect
                            label="Timezone"
                            value={newAnnouncement.timezone}
                            options={timezones}
                            onChange={(val) => setNewAnnouncement({...newAnnouncement, timezone: val})}
                            isOpen={activeDropdown === 'timezone'}
                            onToggle={() => setActiveDropdown(activeDropdown === 'timezone' ? null : 'timezone')}
                            icon={Globe}
                          />

                          <CustomSelect
                            label="Repeat"
                            value={newAnnouncement.repeatInterval}
                            options={[
                              { label: "One-time", value: "none" },
                              { label: "Daily", value: "daily" },
                              { label: "Weekly", value: "weekly" },
                              { label: "Monthly", value: "monthly" }
                            ]}
                            onChange={(val) => setNewAnnouncement({...newAnnouncement, repeatInterval: val})}
                            isOpen={activeDropdown === 'repeat'}
                            onToggle={() => setActiveDropdown(activeDropdown === 'repeat' ? null : 'repeat')}
                            icon={Repeat}
                          />

                          <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl">
                             <div className="flex items-center gap-3">
                                <div className={`p-2 rounded-lg ${newAnnouncement.crossPost ? 'bg-indigo-500/10 text-indigo-500' : 'bg-gray-200 dark:bg-white/10 text-gray-500'}`}>
                                   <Send className="w-4 h-4" />
                                </div>
                                <div>
                                   <div className="text-sm font-bold text-gray-900 dark:text-white">Auto-Publish</div>
                                   <div className="text-xs text-gray-500">Automatically publish to follower servers</div>
                                </div>
                             </div>
                             <button
                               onClick={() => setNewAnnouncement({...newAnnouncement, crossPost: !newAnnouncement.crossPost})}
                               className={`relative w-11 h-6 rounded-full transition-colors ${
                                 newAnnouncement.crossPost ? 'bg-indigo-500' : 'bg-gray-300 dark:bg-white/20'
                               }`}
                             >
                               <div className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                                 newAnnouncement.crossPost ? 'translate-x-5' : 'translate-x-0'
                               }`} />
                             </button>
                          </div>
                       </div>
                    )}
                 </div>
              </div>

              {/* Footer */}
              <div className="p-6 bg-gray-50 dark:bg-black/20 border-t border-gray-100 dark:border-white/5 flex gap-4">
                 <button
                   onClick={() => setShowModal(false)}
                   className="px-6 py-3 rounded-xl font-bold text-gray-500 hover:bg-gray-200 dark:hover:bg-white/10 transition-all"
                 >
                   Cancel
                 </button>
                 <button
                   onClick={handleCreate}
                   disabled={loading || (!newAnnouncement.content && !newAnnouncement.embed.title)}
                   className="flex-1 px-6 py-3 bg-gradient-to-r from-pink-600 to-rose-600 text-white rounded-xl hover:from-pink-700 hover:to-rose-700 font-bold transition-all shadow-lg shadow-pink-500/20 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                 >
                   {newAnnouncement.scheduledFor ? 'Schedule' : 'Send Now'}
                 </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>
      </div>
      <FeatureGateOverlay
        open={!!selectedGuildId && !!isLocked}
        featureTitle="Announcements"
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
