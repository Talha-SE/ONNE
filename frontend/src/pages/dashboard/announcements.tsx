import { useEffect, useState, useCallback, useMemo } from 'react';
import Head from 'next/head';
import DashboardLayout from '@/components/DashboardLayout';
import LoadingScreen from '@/components/LoadingScreen';
import FeatureGateOverlay from '@/components/FeatureGateOverlay';
import {
  Megaphone, Calendar, Repeat, Send, RefreshCw, Trash2, Clock, Eye,
  Sparkles, Check, X, Hash, Pause, Play,
  SkipForward, BarChart3, CalendarDays, List, Wand2,
  Type, Bell,
  AlertCircle, CheckCircle2, XCircle, Clock3, Bot, FileText,
  Plus, Filter,
  Zap, Activity, ThumbsUp, MessageCircle,
  GraduationCap, ChevronLeft, ChevronRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  fetchAnnouncements, createAnnouncement, deleteAnnouncement,
  updateAnnouncement, togglePauseAnnouncement, skipNextOccurrence,
  fetchAnnouncementStats, fetchAnnouncementCalendar,
  generateAIContent, fetchGuildChannels,
  fetchGuildRoles, fetchAnnouncementAudit
} from '@/utils/api';
import { useFeatureGate } from '@/hooks/useFeatureGate';
import { format } from 'date-fns';
import { toast } from 'react-hot-toast';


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

const repeatOptions = [
  { label: "One-time", value: "none", icon: Bell },
  { label: "Daily", value: "daily", icon: Clock },
  { label: "Weekly", value: "weekly", icon: Calendar },
  { label: "Monthly", value: "monthly", icon: CalendarDays },
  { label: "Custom (Cron)", value: "custom", icon: Zap },
];

const statusColors: Record<string, string> = {
  pending: 'bg-blue-500/10 text-blue-600 border-blue-500/20',
  sent: 'bg-green-500/10 text-green-600 border-green-500/20',
  failed: 'bg-red-500/10 text-red-600 border-red-500/20',
  paused: 'bg-yellow-500/10 text-yellow-600 border-yellow-500/20',
  cancelled: 'bg-gray-500/10 text-gray-600 border-gray-500/20',
};

interface AnnouncementForm {
  content: string;
  channelIds: string[];
  scheduledFor: string;
  repeatInterval: string;
  cronExpression: string;
  timezone: string;
  crossPost: boolean;
  type: 'announcement' | 'reminder';
  mentions: string[];
  embed: {
    title: string;
    description: string;
    color: string;
    image: string;
    thumbnail: string;
    footer: string;
    author: { name: string; iconURL: string; url: string };
    fields: { name: string; value: string; inline: boolean }[];
  };
  variables: Record<string, string>;
  recurrence: { endAfter: string; endBy: string; };
}

const emptyForm: AnnouncementForm = {
  content: '',
  channelIds: [],
  scheduledFor: '',
  repeatInterval: 'none',
  cronExpression: '',
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  crossPost: false,
  type: 'announcement',
  mentions: [],
  embed: { title: '', description: '', color: '#ec4899', image: '', thumbnail: '', footer: '', author: { name: '', iconURL: '', url: '' }, fields: [] },
  variables: {},
  recurrence: { endAfter: '', endBy: '' },
};

export default function Announcements() {
  const [selectedGuildId, setSelectedGuildId] = useState<string | null>(null);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [channels, setChannels] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [_lastRefreshedAt, setLastRefreshedAt] = useState<Date | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('content');
  const [viewMode, setViewMode] = useState<'list' | 'calendar' | 'stats'>('list');
  const [filterStatus, setFilterStatus] = useState('all');
  const [stats, setStats] = useState<any>(null);
  const [calendarEvents, setCalendarEvents] = useState<any[]>([]);
  const [showPreview, setShowPreview] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [generating, setGenerating] = useState(false);
  const [auditLog, setAuditLog] = useState<any[]>([]);
  const [showAudit, setShowAudit] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);
  const [targetingLoadError, setTargetingLoadError] = useState<string | null>(null);
  const [tutorialEnabled, setTutorialEnabled] = useState(true);
  const [annGuideStep, setAnnGuideStep] = useState(0);

  const [form, setForm] = useState<AnnouncementForm>(emptyForm);

  useEffect(() => {
    setTutorialEnabled(localStorage.getItem('saya_tutorial_enabled') !== 'false');
    const handleTutorialSync = (e: Event) => {
      const custom = e as CustomEvent<boolean>;
      if (typeof custom.detail === 'boolean') {
        setTutorialEnabled(custom.detail);
      } else {
        setTutorialEnabled(localStorage.getItem('saya_tutorial_enabled') !== 'false');
      }
    };
    window.addEventListener('tutorialModeChanged', handleTutorialSync);
    return () => window.removeEventListener('tutorialModeChanged', handleTutorialSync);
  }, []);

  const disableTutorialFromPage = () => {
    setTutorialEnabled(false);
    localStorage.setItem('saya_tutorial_enabled', 'false');
    window.dispatchEvent(new CustomEvent('tutorialModeChanged', { detail: false }));
  };

  const { loading: gateLoading, access, startTrial, refresh: refreshGate } = useFeatureGate('announcements', selectedGuildId);
  const isLocked = !!access && !access.allowed;

  const loadData = useCallback(async (silent = false) => {
    if (!selectedGuildId) return;
    if (access && !access.allowed) { setLoading(false); return; }
    silent ? setRefreshing(true) : setLoading(true);
    setTargetingLoadError(null);
    try {
      const [annResult, chResult, roleResult] = await Promise.allSettled([
        fetchAnnouncements(selectedGuildId, { limit: 100 }),
        fetchGuildChannels(selectedGuildId),
        fetchGuildRoles(selectedGuildId),
      ]);

      // Announcements are critical — if this fails, show error
      if (annResult.status === 'fulfilled') {
        setAnnouncements(annResult.value?.announcements || annResult.value || []);
      } else {
        throw annResult.reason;
      }

      // Channels and roles are non-critical — load what we can, show error for failures
      const targetingErrors: string[] = [];
      if (chResult.status === 'fulfilled') {
        setChannels(chResult.value || []);
      } else {
        console.error('Failed to load channels:', chResult.reason);
        targetingErrors.push(chResult.reason?.response?.data?.error || chResult.reason?.message || 'Failed to load channels');
      }
      if (roleResult.status === 'fulfilled') {
        setRoles(roleResult.value || []);
      } else {
        console.error('Failed to load roles:', roleResult.reason);
        targetingErrors.push(roleResult.reason?.response?.data?.error || roleResult.reason?.message || 'Failed to load roles');
      }
      setTargetingLoadError(targetingErrors.length > 0 ? targetingErrors.join('; ') : null);

      setLastRefreshedAt(new Date());
    } catch (error: any) {
      if (error?.response?.data?.code !== 'FEATURE_LOCKED') {
        console.error(error);
        setTargetingLoadError(error?.response?.data?.error || error?.message || 'Failed to load announcements');
      }
    } finally {
      silent ? setRefreshing(false) : setLoading(false);
    }
  }, [selectedGuildId, access?.allowed]);

  const retryTargeting = useCallback(async () => {
    if (!selectedGuildId) return;
    setTargetingLoadError(null);
    try {
      const [chResult, roleResult] = await Promise.allSettled([
        fetchGuildChannels(selectedGuildId),
        fetchGuildRoles(selectedGuildId),
      ]);
      const errors: string[] = [];
      if (chResult.status === 'fulfilled') {
        setChannels(chResult.value || []);
      } else {
        errors.push(chResult.reason?.response?.data?.error || chResult.reason?.message || 'Failed to load channels');
      }
      if (roleResult.status === 'fulfilled') {
        setRoles(roleResult.value || []);
      } else {
        errors.push(roleResult.reason?.response?.data?.error || roleResult.reason?.message || 'Failed to load roles');
      }
      setTargetingLoadError(errors.length > 0 ? errors.join('; ') : null);
    } catch (error: any) {
      setTargetingLoadError(error?.response?.data?.error || error?.message || 'Failed to load channels and roles');
    }
  }, [selectedGuildId]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sync = () => setSelectedGuildId(localStorage.getItem('saya_selected_guild'));
    sync();
    window.addEventListener('guildChanged', sync);
    return () => window.removeEventListener('guildChanged', sync);
  }, [loadData]);

  useEffect(() => { loadData(); }, [loadData]);

  useEffect(() => {
    if (viewMode === 'stats' && selectedGuildId && !stats) {
      fetchAnnouncementStats(selectedGuildId).then(setStats).catch(console.error);
    }
  }, [viewMode, selectedGuildId]);

  useEffect(() => {
    if (viewMode === 'calendar' && selectedGuildId && !showCalendar) {
      setShowCalendar(true);
      const start = new Date();
      start.setMonth(start.getMonth() - 1);
      const end = new Date();
      end.setMonth(end.getMonth() + 2);
      fetchAnnouncementCalendar(selectedGuildId, start.toISOString(), end.toISOString())
        .then(events => setCalendarEvents(events.map((e: any) => ({
          ...e,
          start: new Date(e.start),
          end: new Date(e.end),
        }))))
        .catch(console.error);
    }
  }, [viewMode, selectedGuildId, showCalendar]);

  const filteredAnnouncements = useMemo(() => {
    if (filterStatus === 'all') return announcements;
    return announcements.filter((a: any) => a.status === filterStatus);
  }, [announcements, filterStatus]);

  const handleCreateOrUpdate = async () => {
    if (form.channelIds.length === 0) { toast.error('Select at least one channel'); setActiveTab('targeting'); return; }
    if (!form.content && !form.embed.title && !form.embed.image) { toast.error('Add content or embed details'); setActiveTab('content'); return; }
    if (form.type === 'reminder' && !form.scheduledFor) { toast.error('Reminders must be scheduled'); setActiveTab('schedule'); return; }
    if (form.repeatInterval === 'custom' && !form.cronExpression) { toast.error('Enter cron expression for custom repeat'); setActiveTab('schedule'); return; }

    try {
      const payload = {
        ...form,
        scheduledFor: form.scheduledFor ? new Date(form.scheduledFor).toISOString() : null,
        recurrence: {
          endAfter: form.recurrence.endAfter ? Number(form.recurrence.endAfter) : null,
          endBy: form.recurrence.endBy ? new Date(form.recurrence.endBy).toISOString() : null,
        },
      };
      if (editingId) {
        await updateAnnouncement(selectedGuildId!, editingId, payload);
        toast.success('Announcement updated');
      } else {
        await createAnnouncement(selectedGuildId!, payload);
        toast.success('Announcement created');
      }
      setShowModal(false);
      setEditingId(null);
      setForm(emptyForm);
      loadData();
    } catch (error: any) {
      toast.error(error?.response?.data?.error || 'Failed to save');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this announcement?')) return;
    try {
      await deleteAnnouncement(selectedGuildId!, id);
      toast.success('Deleted');
      loadData();
    } catch (error: any) { toast.error('Delete failed'); }
  };

  const handleTogglePause = async (id: string) => {
    try {
      await togglePauseAnnouncement(selectedGuildId!, id);
      toast.success('Status updated');
      loadData();
    } catch (error) { toast.error('Update failed'); }
  };

  const handleSkipNext = async (id: string) => {
    try {
      await skipNextOccurrence(selectedGuildId!, id);
      toast.success('Next occurrence skipped');
      loadData();
    } catch (error) { toast.error('Action failed'); }
  };

  const handleAIGenerate = async () => {
    if (!aiPrompt) return;
    setGenerating(true);
    try {
      const result = await generateAIContent(selectedGuildId!, aiPrompt);
      setForm(f => ({ ...f, content: result.content }));
      toast.success('AI content generated');
    } catch (error) { toast.error('AI generation failed'); }
    finally { setGenerating(false); }
  };

  const openEdit = (ann: any) => {
    setForm({
      content: ann.content || '',
      channelIds: ann.channelIds || [],
      scheduledFor: ann.scheduledFor ? ann.scheduledFor.slice(0, 16) : '',
      repeatInterval: ann.repeatInterval || 'none',
      cronExpression: ann.cronExpression || '',
      timezone: ann.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
      crossPost: ann.crossPost || false,
      type: ann.type || 'announcement',
      mentions: ann.mentions || [],
      embed: {
        title: ann.embed?.title || '',
        description: ann.embed?.description || '',
        color: ann.embed?.color || '#ec4899',
        image: ann.embed?.image || '',
        thumbnail: ann.embed?.thumbnail || '',
        footer: ann.embed?.footer || '',
        author: ann.embed?.author || { name: '', iconURL: '', url: '' },
        fields: ann.embed?.fields || [],
      },
      variables: ann.variables || {},
      recurrence: {
        endAfter: ann.recurrence?.endAfter?.toString() || '',
        endBy: ann.recurrence?.endBy ? ann.recurrence.endBy.slice(0, 10) : '',
      },
    });
    setEditingId(ann._id);
    setShowModal(true);
    setActiveTab('content');
    setAnnGuideStep(0);
  };

  const loadAudit = async (id: string) => {
    try {
      const log = await fetchAnnouncementAudit(selectedGuildId!, id);
      setAuditLog(log);
      setShowAudit(true);
    } catch (error) { toast.error('Failed to load audit log'); }
  };

  if (loading || gateLoading) return <DashboardLayout><LoadingScreen message="Loading announcements..." /></DashboardLayout>;

  return (
    <DashboardLayout>
      <Head><title>Announcements - Saya</title></Head>
      <div className={`${isLocked ? 'pointer-events-none select-none opacity-90' : ''}`}>

        {/* Header */}
        <div className="mb-6 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-2.5">
              <Megaphone className="w-7 h-7 sm:w-8 sm:h-8 text-pink-500 shrink-0" />
              Announcements
            </h1>
            <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 mt-1">Schedule messages and recurring announcements with timezone-aware timing</p>
          </div>
          <div className="flex items-center gap-2.5 flex-wrap w-full lg:w-auto">
            <div className="flex bg-gray-100 dark:bg-white/5 p-1 rounded-xl overflow-x-auto">
              {(['list', 'calendar', 'stats'] as const).map(v => (
                <button key={v} onClick={() => { setViewMode(v); if (v !== 'calendar') setShowCalendar(false); }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap
                    ${viewMode === v ? 'bg-white dark:bg-white/10 shadow text-pink-600 dark:text-pink-400' : 'text-gray-500'}`}>
                  {v === 'list' && <List className="w-3.5 h-3.5" />}
                  {v === 'calendar' && <CalendarDays className="w-3.5 h-3.5" />}
                  {v === 'stats' && <BarChart3 className="w-3.5 h-3.5" />}
                  {v.charAt(0).toUpperCase() + v.slice(1)}
                </button>
              ))}
            </div>
            <button onClick={() => { setForm(emptyForm); setEditingId(null); setShowModal(true); setActiveTab('content'); setAnnGuideStep(0); }}
              className="px-4 py-2 bg-pink-600 text-white rounded-xl hover:bg-pink-700 flex items-center gap-2 font-bold shadow-lg shadow-pink-500/20 text-sm whitespace-nowrap ml-auto sm:ml-0">
              <Plus className="w-4 h-4" /> New Announcement
            </button>
          </div>
        </div>

        {/* Tutorial Mode Guide Banner */}
        {tutorialEnabled && (
          <div className="mb-6 p-4 rounded-2xl bg-emerald-500/[0.07] border border-emerald-500/20 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-500 shrink-0 mt-0.5">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div className="space-y-1 text-xs sm:text-sm text-gray-700 dark:text-gray-300">
                <div className="font-bold text-emerald-600 dark:text-emerald-400">
                  Tutorial Mode Active — How Announcements Work
                </div>
                <div className="grid sm:grid-cols-3 gap-2 pt-1 text-xs text-gray-600 dark:text-gray-400">
                  <div><strong className="text-gray-800 dark:text-gray-200">1. Create:</strong> Click <em>New Announcement</em> to write a message or rich embed.</div>
                  <div><strong className="text-gray-800 dark:text-gray-200">2. Target &amp; Time:</strong> Pick channels, mentions, and send now or schedule/repeat.</div>
                  <div><strong className="text-gray-800 dark:text-gray-200">3. Track:</strong> Switch between <em>List</em>, <em>Calendar</em>, and <em>Stats</em> anytime.</div>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={disableTutorialFromPage}
              className="self-start lg:self-center shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 transition-colors"
            >
              Hide Guide
            </button>
          </div>
        )}

        {/* List View */}
        {viewMode === 'list' && (
          <div className="space-y-4">
            {/* Filters */}
            <div className="flex items-center gap-2 flex-wrap">
              <Filter className="w-4 h-4 text-gray-400" />
              {['all', 'pending', 'sent', 'paused', 'failed'].map(s => (
                <button key={s} onClick={() => setFilterStatus(s)}
                  className={`px-3 py-1 rounded-full text-xs font-bold transition-all capitalize
                    ${filterStatus === s ? 'bg-pink-500 text-white' : 'bg-gray-100 dark:bg-white/5 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-white/10'}`}>
                  {s}
                </button>
              ))}
              <button onClick={() => loadData(true)} disabled={refreshing}
                className="ml-auto px-3 py-1 bg-white/70 dark:bg-white/10 rounded-lg text-xs font-bold flex items-center gap-1">
                <RefreshCw className={`w-3 h-3 ${refreshing ? 'animate-spin' : ''}`} /> Refresh
              </button>
            </div>

            {/* Announcement Cards */}
            <AnimatePresence>
              {filteredAnnouncements.map((ann: any, _i) => (
                <motion.div key={ann._id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
                  className="glass dark:bg-white/5 p-5 rounded-2xl border border-gray-200 dark:border-white/10 hover:shadow-md transition-all group">
                  <div className="flex justify-between items-start gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-3">
                        <span className={`px-2.5 py-0.5 text-[10px] font-bold uppercase rounded-full border ${statusColors[ann.status] || statusColors.pending}`}>
                          {ann.status}
                        </span>
                        {ann.repeatInterval !== 'none' && (
                          <span className="px-2.5 py-0.5 text-[10px] font-bold uppercase rounded-full bg-purple-500/10 text-purple-600 border border-purple-500/20 flex items-center gap-1">
                            <Repeat className="w-3 h-3" /> {ann.repeatInterval}
                          </span>
                        )}
                        {ann.crossPost && (
                          <span className="px-2.5 py-0.5 text-[10px] font-bold uppercase rounded-full bg-indigo-500/10 text-indigo-600 border border-indigo-500/20 flex items-center gap-1">
                            <Send className="w-3 h-3" /> Auto-Publish
                          </span>
                        )}
                        <span className="px-2.5 py-0.5 text-[10px] font-bold rounded-full bg-gray-500/10 text-gray-600 border border-gray-500/20 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {format(new Date(ann.scheduledFor), 'MMM d, h:mm a')} ({ann.timezone || 'UTC'})
                        </span>
                      </div>
                      <p className="text-gray-900 dark:text-white whitespace-pre-wrap text-sm font-medium mb-3 line-clamp-3">
                        {ann.content || ann.embed?.title || '(No content)'}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 mb-3">
                        <Hash className="w-3.5 h-3.5 text-gray-400" />
                        {ann.channelIds?.slice(0, 5).map((id: string) => {
                          const ch = channels.find(c => c.id === id);
                          return <span key={id} className="text-[11px] px-2 py-0.5 bg-gray-100 dark:bg-white/10 rounded-md text-gray-600 dark:text-gray-300">{ch?.name || id}</span>;
                        })}
                        {(ann.channelIds?.length || 0) > 5 && <span className="text-[11px] text-gray-400">+{(ann.channelIds?.length || 0) - 5} more</span>}
                      </div>
                      <div className="flex items-center gap-4 text-xs text-gray-500">
                        <span className="flex items-center gap-1"><Eye className="w-3.5 h-3.5" /> {ann.engagementStats?.views || 0}</span>
                        <span className="flex items-center gap-1"><ThumbsUp className="w-3.5 h-3.5" /> {ann.engagementStats?.reactions || 0}</span>
                        <span className="flex items-center gap-1"><MessageCircle className="w-3.5 h-3.5" /> {ann.engagementStats?.replies || 0}</span>
                        {ann.recurrence?.occurrences > 0 && (
                          <span className="flex items-center gap-1"><Repeat className="w-3.5 h-3.5" /> {ann.recurrence.occurrences} runs</span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => openEdit(ann)} className="p-2 hover:bg-blue-500/10 rounded-lg text-blue-500" title="Edit"><FileText className="w-4 h-4" /></button>
                      {ann.status !== 'cancelled' && (
                        <button onClick={() => handleTogglePause(ann._id)} className="p-2 hover:bg-yellow-500/10 rounded-lg text-yellow-500" title={ann.status === 'paused' ? 'Resume' : 'Pause'}>
                          {ann.status === 'paused' ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                        </button>
                      )}
                      {ann.repeatInterval !== 'none' && ann.status === 'pending' && (
                        <button onClick={() => handleSkipNext(ann._id)} className="p-2 hover:bg-orange-500/10 rounded-lg text-orange-500" title="Skip next"><SkipForward className="w-4 h-4" /></button>
                      )}
                      <button onClick={() => loadAudit(ann._id)} className="p-2 hover:bg-gray-500/10 rounded-lg text-gray-500" title="Audit Log"><Activity className="w-4 h-4" /></button>
                      <button onClick={() => handleDelete(ann._id)} className="p-2 hover:bg-red-500/10 rounded-lg text-red-500" title="Delete"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            {filteredAnnouncements.length === 0 && (
              <div className="text-center py-20 glass rounded-3xl border border-dashed border-gray-300 dark:border-white/10">
                <Megaphone className="w-12 h-12 text-pink-500 mx-auto mb-4" />
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">No announcements found</h3>
                <p className="text-gray-500 dark:text-gray-400 mt-1">Create your first announcement to reach your community</p>
              </div>
            )}
          </div>
        )}

        {/* Calendar View */}
        {viewMode === 'calendar' && (
          <div className="glass dark:bg-white/5 rounded-2xl border border-gray-200 dark:border-white/10 p-4">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">Announcement Calendar</h3>
              <div className="flex gap-2 text-xs">
                {[
                  { label: 'Pending', color: '#3b82f6' },
                  { label: 'Sent', color: '#22c55e' },
                  { label: 'Paused', color: '#eab308' },
                  { label: 'Failed', color: '#ef4444' },
                ].map(item => (
                  <div key={item.label} className="flex items-center gap-1">
                    <div className="w-3 h-3 rounded" style={{ backgroundColor: item.color }} />
                    <span className="text-gray-500">{item.label}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-7 gap-2">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
                <div key={d} className="text-center text-xs font-bold text-gray-500 py-2">{d}</div>
              ))}
              {Array.from({ length: 35 }, (_, i) => {
                const date = new Date();
                date.setDate(date.getDate() - date.getDay() + i);
                const dayEvents = calendarEvents.filter(e => {
                  const eventDate = new Date(e.start);
                  return eventDate.toDateString() === date.toDateString();
                });
                return (
                  <div key={i} className={`min-h-20 p-1 border border-gray-100 dark:border-white/5 rounded-lg ${date.toDateString() === new Date().toDateString() ? 'bg-pink-500/5 border-pink-500/20' : ''}`}>
                    <div className="text-xs text-gray-400 font-bold mb-1">{date.getDate()}</div>
                    {dayEvents.map((ev: any, j: number) => (
                      <div key={j} className={`text-[10px] p-0.5 rounded mb-0.5 truncate ${
                        ev.status === 'sent' ? 'bg-green-500/20 text-green-700' :
                        ev.status === 'paused' ? 'bg-yellow-500/20 text-yellow-700' :
                        ev.status === 'failed' ? 'bg-red-500/20 text-red-700' :
                        'bg-blue-500/20 text-blue-700'
                      }`}>
                        {ev.title}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Stats View */}
        {viewMode === 'stats' && stats && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Total Sent', value: stats.count || 0, icon: Send, color: 'blue' },
                { label: 'Total Views', value: (stats.totalViews || 0).toLocaleString(), icon: Eye, color: 'green' },
                { label: 'Reactions', value: (stats.totalReactions || 0).toLocaleString(), icon: ThumbsUp, color: 'yellow' },
                { label: 'Replies', value: (stats.totalReplies || 0).toLocaleString(), icon: MessageCircle, color: 'purple' },
              ].map((s, i) => (
                <div key={i} className="glass dark:bg-white/5 p-4 rounded-2xl border border-gray-200 dark:border-white/10">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-xl bg-${s.color}-500/10`}><s.icon className={`w-5 h-5 text-${s.color}-500`} /></div>
                    <div>
                      <div className="text-xl font-bold text-gray-900 dark:text-white">{s.value}</div>
                      <div className="text-xs text-gray-500 font-medium">{s.label}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {stats.typeBreakdown && (
              <div className="glass dark:bg-white/5 p-6 rounded-2xl border border-gray-200 dark:border-white/10">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Announcement Types</h3>
                <div className="flex gap-4">
                  {Object.entries(stats.typeBreakdown).map(([type, count]: [string, any]) => (
                    <div key={type} className="flex-1 text-center p-4 bg-gray-50 dark:bg-white/5 rounded-xl">
                      <div className="text-2xl font-bold text-pink-500">{count}</div>
                      <div className="text-xs text-gray-500 capitalize">{type}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 flex items-center justify-center z-[100] px-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => { setShowModal(false); setEditingId(null); }} className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-5xl bg-white dark:bg-[#0f172a] rounded-[2rem] shadow-2xl border border-gray-200 dark:border-white/10 flex flex-col max-h-[90vh] overflow-hidden">
              <div className="p-6 border-b border-gray-100 dark:border-white/5 flex justify-between items-center bg-white/50 dark:bg-black/20">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-2xl bg-gradient-to-br from-pink-500/20 to-rose-500/20 text-pink-500">
                    {editingId ? <FileText className="w-6 h-6" /> : <Plus className="w-6 h-6" />}
                  </div>
                  <div>
                    <h2 className="text-xl font-black text-gray-900 dark:text-white">
                      {editingId ? 'Edit Announcement' : 'New Announcement'}
                    </h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Design and schedule your message</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex bg-gray-100 dark:bg-white/5 p-1 rounded-xl">
                    {['announcement', 'reminder'].map(t => (
                      <button key={t} onClick={() => setForm(f => ({ ...f, type: t as any }))}
                        className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all capitalize
                          ${form.type === t ? 'bg-white dark:bg-white/10 shadow text-pink-600 dark:text-pink-400' : 'text-gray-500'}`}>
                        {t}
                      </button>
                    ))}
                  </div>
                  <button onClick={() => { setShowModal(false); setEditingId(null); }} className="p-2 hover:bg-gray-100 dark:hover:bg-white/5 rounded-full">
                    <X className="w-5 h-5 text-gray-400" />
                  </button>
                </div>
              </div>
              <div className="flex flex-col md:flex-row flex-1 overflow-hidden">
                <div className="md:w-56 bg-gray-50 dark:bg-black/20 border-b md:border-b-0 md:border-r border-gray-100 dark:border-white/5 p-2.5 sm:p-3 flex md:flex-col gap-1 overflow-x-auto shrink-0">
                  {[
                    { id: 'content', label: 'Content', icon: Type },
                    { id: 'embed', label: 'Embed Builder', icon: Sparkles },
                    { id: 'targeting', label: 'Channels & Mentions', icon: Hash },
                    { id: 'schedule', label: 'Schedule & Repeat', icon: Clock },
                    { id: 'advanced', label: 'Advanced', icon: Zap },
                  ].map((tab, idx) => (
                    <button key={tab.id} onClick={() => { setActiveTab(tab.id); setAnnGuideStep(idx); }}
                      className={`md:w-full flex items-center gap-2.5 px-3 py-2 sm:p-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap shrink-0
                        ${activeTab === tab.id ? 'bg-pink-500 text-white shadow shadow-pink-500/20' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-white/5'}`}>
                      <tab.icon className="w-4 h-4 shrink-0" /> {tab.label}
                    </button>
                  ))}
                </div>
                <div className="flex-1 p-4 sm:p-6 overflow-y-auto custom-scrollbar">
                  {tutorialEnabled && (
                    <div className="mb-4 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <GraduationCap className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                            Step {annGuideStep + 1} of 5 • Announcement Guide
                          </div>
                          <p className="text-xs text-gray-700 dark:text-gray-200 mt-0.5">
                            {[
                              'Write your announcement message (or use the AI generator) and check the live preview.',
                              'Optional: Add a styled Discord Embed card with a title, description, color, or image.',
                              'Select one or more target #channels and any roles/everyone you want to mention.',
                              'Leave the date empty to send immediately, or pick a date, timezone, and repeat interval.',
                              'Optionally enable Auto-Crosspost for Discord Announcement channels, then click Save & Launch!',
                            ][annGuideStep]}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                        {annGuideStep > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              const prev = Math.max(0, annGuideStep - 1);
                              const tabs = ['content', 'embed', 'targeting', 'schedule', 'advanced'];
                              setAnnGuideStep(prev);
                              setActiveTab(tabs[prev]);
                            }}
                            className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-white/80 dark:bg-gray-800 text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-700 flex items-center gap-1"
                          >
                            <ChevronLeft className="w-3.5 h-3.5" /> Back
                          </button>
                        )}
                        {annGuideStep < 4 ? (
                          <button
                            type="button"
                            onClick={() => {
                              const next = Math.min(4, annGuideStep + 1);
                              const tabs = ['content', 'embed', 'targeting', 'schedule', 'advanced'];
                              setAnnGuideStep(next);
                              setActiveTab(tabs[next]);
                            }}
                            className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 flex items-center gap-1"
                          >
                            Next <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={disableTutorialFromPage}
                            className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                          >
                            Finish Guide
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {activeTab === 'content' && (
                    <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
                      <div className="p-4 bg-gradient-to-r from-purple-500/10 to-pink-500/10 rounded-xl border border-purple-500/20">
                        <div className="flex items-center gap-2 mb-2">
                          <Bot className="w-4 h-4 text-purple-500" />
                          <span className="text-sm font-bold text-gray-700 dark:text-gray-300">AI Content Generator</span>
                        </div>
                        <div className="flex gap-2">
                          <input value={aiPrompt} onChange={e => setAiPrompt(e.target.value)} placeholder="e.g., Create a welcome message for new members"
                            className="flex-1 p-2 bg-white/50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg text-sm" />
                          <button onClick={handleAIGenerate} disabled={generating}
                            className="px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-bold disabled:opacity-50">
                            {generating ? 'Generating...' : <><Wand2 className="w-4 h-4 inline mr-1" /> Generate</>}
                          </button>
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Message Content</label>
                        <textarea value={form.content} onChange={e => setForm(f => ({ ...f, content: e.target.value }))}
                          placeholder={`Write your ${form.type}... Supports Markdown, {{guild.name}}, {{current_date}} variables.`}
                          className="w-full p-4 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl h-40 focus:ring-4 focus:ring-pink-500/10 outline-none resize-none font-medium text-sm" />
                        <div className="text-right text-xs text-gray-400 mt-1">{form.content.length} chars</div>
                      </div>
                      <button onClick={() => setShowPreview(!showPreview)} className="text-xs font-bold text-pink-500 hover:underline flex items-center gap-1">
                        <Eye className="w-3 h-3" /> {showPreview ? 'Hide' : 'Show'} Preview
                      </button>
                      {showPreview && (
                        <div className="p-4 bg-gray-50 dark:bg-white/5 rounded-xl border border-gray-200 dark:border-white/10">
                          <div className="text-xs text-gray-400 mb-2">PREVIEW</div>
                          <div className="text-sm text-gray-900 dark:text-white whitespace-pre-wrap">{form.content || '(No content)'}</div>
                        </div>
                      )}
                    </div>
                  )}
                  {activeTab === 'embed' && (
                    <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
                      <div>
                        <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Embed Title</label>
                        <input value={form.embed.title} onChange={e => setForm(f => ({ ...f, embed: { ...f.embed, title: e.target.value } }))}
                          placeholder="Big Bold Title" className="w-full p-3 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl text-sm" />
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Embed Description</label>
                        <textarea value={form.embed.description} onChange={e => setForm(f => ({ ...f, embed: { ...f.embed, description: e.target.value } }))}
                          placeholder="Detailed description with **markdown** support" rows={3}
                          className="w-full p-3 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl text-sm resize-none" />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Color</label>
                          <div className="flex gap-2">
                            <input type="color" value={form.embed.color}
                              onChange={e => setForm(f => ({ ...f, embed: { ...f.embed, color: e.target.value } }))}
                              className="w-12 h-10 rounded-lg cursor-pointer border-0 p-0" />
                            <input value={form.embed.color} onChange={e => setForm(f => ({ ...f, embed: { ...f.embed, color: e.target.value } }))}
                              className="flex-1 p-3 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl text-sm font-mono uppercase" />
                          </div>
                        </div>
                        <div>
                          <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Image URL</label>
                          <input value={form.embed.image} onChange={e => setForm(f => ({ ...f, embed: { ...f.embed, image: e.target.value } }))}
                            placeholder="https://..." className="w-full p-3 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl text-sm" />
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Thumbnail URL</label>
                        <input value={form.embed.thumbnail} onChange={e => setForm(f => ({ ...f, embed: { ...f.embed, thumbnail: e.target.value } }))}
                          placeholder="https://..." className="w-full p-3 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl text-sm" />
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Footer Text</label>
                        <input value={form.embed.footer} onChange={e => setForm(f => ({ ...f, embed: { ...f.embed, footer: e.target.value } }))}
                          placeholder="Small text at the bottom" className="w-full p-3 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl text-sm" />
                      </div>
                    </div>
                  )}
                  {activeTab === 'targeting' && (
                    <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
                      {targetingLoadError && (
                        <div className="flex items-center justify-between gap-3 p-3 rounded-xl border border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-300 text-sm">
                          <span>{targetingLoadError}</span>
                          <button onClick={() => retryTargeting()} className="shrink-0 px-3 py-1.5 rounded-lg bg-amber-500 text-white font-bold text-xs hover:bg-amber-600 transition-colors">
                            Retry
                          </button>
                        </div>
                      )}
                      <div>
                        <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-3">Target Channels</label>
                        {channels.length > 0 ? (
                          <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto p-1">
                            {channels.map((ch: any) => (
                              <button key={ch.id} onClick={() => {
                                const exists = form.channelIds.includes(ch.id);
                                setForm(f => ({ ...f, channelIds: exists ? f.channelIds.filter(id => id !== ch.id) : [...f.channelIds, ch.id] }));
                              }} className={`flex items-center gap-2 p-2.5 rounded-xl text-left transition-all text-sm
                                ${form.channelIds.includes(ch.id) ? 'bg-pink-500/10 border border-pink-500/30 text-pink-600' : 'hover:bg-gray-100 dark:hover:bg-white/5 border border-transparent'}`}>
                                <div className={`w-4 h-4 rounded border flex items-center justify-center ${form.channelIds.includes(ch.id) ? 'bg-pink-500 border-pink-500 text-white' : 'border-gray-300'}`}>
                                  {form.channelIds.includes(ch.id) && <Check className="w-3 h-3" />}
                                </div>
                                <Hash className="w-3.5 h-3.5 text-gray-400" />
                                <span className="font-bold truncate">{ch.name}</span>
                              </button>
                            ))}
                          </div>
                        ) : (
                          <div className="p-4 rounded-xl border border-dashed border-gray-200 dark:border-white/10 text-sm text-gray-500 dark:text-gray-400 bg-gray-50/70 dark:bg-white/5">
                            No text channels were returned for this server. If you expect channels here, refresh the dashboard or check the bot's guild access.
                          </div>
                        )}
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-3">Role Mentions</label>
                        {roles.length > 0 ? (
                          <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto p-1">
                            {roles.map((role: any) => (
                              <button key={role.id} onClick={() => {
                                const exists = form.mentions.includes(role.id);
                                setForm(f => ({ ...f, mentions: exists ? f.mentions.filter(id => id !== role.id) : [...f.mentions, role.id] }));
                              }} className={`flex items-center gap-2 p-2.5 rounded-xl text-left transition-all text-sm
                                ${form.mentions.includes(role.id) ? 'bg-indigo-500/10 border border-indigo-500/30 text-indigo-600' : 'hover:bg-gray-100 dark:hover:bg-white/5 border border-transparent'}`}>
                                <div className={`w-4 h-4 rounded border flex items-center justify-center ${form.mentions.includes(role.id) ? 'bg-indigo-500 border-indigo-500 text-white' : 'border-gray-300'}`}>
                                  {form.mentions.includes(role.id) && <Check className="w-3 h-3" />}
                                </div>
                                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: role.color || '#99aab5' }} />
                                <span className="font-bold truncate">{role.name}</span>
                              </button>
                            ))}
                          </div>
                        ) : (
                          <div className="p-4 rounded-xl border border-dashed border-gray-200 dark:border-white/10 text-sm text-gray-500 dark:text-gray-400 bg-gray-50/70 dark:bg-white/5">
                            No mentionable roles were returned for this server. Managed roles and @everyone are hidden.
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                  {activeTab === 'schedule' && (
                    <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
                      <div>
                        <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Schedule Time</label>
                        <input type="datetime-local" value={form.scheduledFor}
                          onChange={e => setForm(f => ({ ...f, scheduledFor: e.target.value }))}
                          className="w-full p-3 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl text-sm" />
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-3">Repeat</label>
                        <div className="grid grid-cols-5 gap-2">
                          {repeatOptions.map(opt => (
                            <button key={opt.value} onClick={() => setForm(f => ({ ...f, repeatInterval: opt.value }))}
                              className={`flex flex-col items-center gap-2 p-3 rounded-xl text-sm font-bold transition-all border-2
                                ${form.repeatInterval === opt.value ? 'border-pink-500 bg-pink-500/10 text-pink-500' : 'border-gray-200 dark:border-white/10 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-white/5'}`}>
                              <opt.icon className="w-5 h-5" />
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                      {form.repeatInterval === 'custom' && (
                        <div>
                          <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Cron Expression</label>
                          <input value={form.cronExpression} onChange={e => setForm(f => ({ ...f, cronExpression: e.target.value }))}
                            placeholder="0 9 * * 1 (Every Monday at 9 AM)" className="w-full p-3 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl text-sm font-mono" />
                          <p className="text-xs text-gray-400 mt-1">Supports standard cron format. See crontab.guru for help.</p>
                        </div>
                      )}
                      {form.repeatInterval !== 'none' && (
                        <div className="p-4 bg-gray-50 dark:bg-white/5 rounded-xl space-y-3">
                          <h4 className="text-sm font-bold text-gray-700 dark:text-gray-300">Recurrence End</h4>
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="text-xs text-gray-500">End after X occurrences</label>
                              <input type="number" value={form.recurrence.endAfter} onChange={e => setForm(f => ({ ...f, recurrence: { ...f.recurrence, endAfter: e.target.value } }))}
                                placeholder="Never" className="w-full p-2 bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg text-sm" />
                            </div>
                            <div>
                              <label className="text-xs text-gray-500">End by date</label>
                              <input type="date" value={form.recurrence.endBy} onChange={e => setForm(f => ({ ...f, recurrence: { ...f.recurrence, endBy: e.target.value } }))}
                                className="w-full p-2 bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg text-sm" />
                            </div>
                          </div>
                        </div>
                      )}
                      <div>
                        <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Timezone</label>
                        <select value={form.timezone} onChange={e => setForm(f => ({ ...f, timezone: e.target.value }))}
                          className="w-full p-3 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl text-sm">
                          {timezones.map(tz => <option key={tz.value} value={tz.value}>{tz.label}</option>)}
                        </select>
                      </div>
                      <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-white/5 rounded-xl">
                        <div className="flex items-center gap-3">
                          <Send className={`w-5 h-5 ${form.crossPost ? 'text-indigo-500' : 'text-gray-400'}`} />
                          <div>
                            <div className="text-sm font-bold text-gray-900 dark:text-white">Auto-Publish</div>
                            <div className="text-xs text-gray-500">Publish to follower servers</div>
                          </div>
                        </div>
                        <button onClick={() => setForm(f => ({ ...f, crossPost: !f.crossPost }))}
                          className={`relative w-11 h-6 rounded-full transition-colors ${form.crossPost ? 'bg-indigo-500' : 'bg-gray-300 dark:bg-white/20'}`}>
                          <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${form.crossPost ? 'left-6' : 'left-1'}`} />
                        </button>
                      </div>
                    </div>
                  )}
                  {activeTab === 'advanced' && (
                    <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
                      <div>
                        <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Variables (for templates)</label>
                        <div className="space-y-2">
                          {Object.entries(form.variables).map(([key, val]) => (
                            <div key={key} className="flex gap-2 items-center">
                              <span className="text-xs font-mono bg-gray-100 dark:bg-white/10 px-2 py-1 rounded">{key}</span>
                              <input value={val} onChange={e => setForm(f => ({ ...f, variables: { ...f.variables, [key]: e.target.value } }))}
                                className="flex-1 p-2 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg text-sm" />
                            </div>
                          ))}
                          <button onClick={() => {
                            const key = prompt('Variable name (e.g., server_name):');
                            if (key) setForm(f => ({ ...f, variables: { ...f.variables, [key]: '' } }));
                          }} className="text-xs text-pink-500 font-bold hover:underline">+ Add Variable</button>
                        </div>
                      </div>
                      <div className="p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-xl">
                        <div className="flex items-center gap-2 mb-2">
                          <AlertCircle className="w-4 h-4 text-yellow-500" />
                          <span className="text-sm font-bold text-yellow-700 dark:text-yellow-400">Retry Configuration</span>
                        </div>
                        <p className="text-xs text-yellow-600 dark:text-yellow-400">
                          Failed announcements will be retried up to 3 times with exponential backoff (1min, 5min, 15min delays).
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
              <div className="p-6 bg-gray-50 dark:bg-black/20 border-t border-gray-100 dark:border-white/5 flex gap-4">
                <button onClick={() => { setShowModal(false); setEditingId(null); }}
                  className="px-6 py-3 rounded-xl font-bold text-gray-500 hover:bg-gray-200 dark:hover:bg-white/10 transition-all">
                  Cancel
                </button>
                <button onClick={handleCreateOrUpdate}
                  className="flex-1 px-6 py-3 bg-gradient-to-r from-pink-600 to-rose-600 text-white rounded-xl hover:from-pink-700 hover:to-rose-700 font-bold shadow-lg shadow-pink-500/20 active:scale-95 transition-all">
                  {editingId ? 'Update' : form.scheduledFor ? 'Schedule' : 'Send Now'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Audit Log Modal */}
      <AnimatePresence>
        {showAudit && (
          <div className="fixed inset-0 flex items-center justify-center z-[110] px-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setShowAudit(false)} className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-lg bg-white dark:bg-[#0f172a] rounded-2xl shadow-2xl border border-gray-200 dark:border-white/10 max-h-[80vh] overflow-hidden">
              <div className="p-6 border-b border-gray-100 dark:border-white/5 flex justify-between items-center">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                  <Activity className="w-5 h-5 text-pink-500" /> Audit Log
                </h3>
                <button onClick={() => setShowAudit(false)}><X className="w-5 h-5 text-gray-400" /></button>
              </div>
              <div className="p-6 overflow-y-auto custom-scrollbar max-h-[60vh] space-y-3">
                {auditLog.length === 0 && <p className="text-sm text-gray-500 text-center py-8">No audit entries yet</p>}
                {auditLog.map((entry: any, i) => (
                  <div key={i} className="flex gap-3 p-3 bg-gray-50 dark:bg-white/5 rounded-xl">
                    <div className={`p-1.5 rounded-lg h-fit ${entry.status === 'sent' ? 'bg-green-500/10 text-green-500' : entry.status === 'failed' ? 'bg-red-500/10 text-red-500' : 'bg-blue-500/10 text-blue-500'}`}>
                      {entry.status === 'sent' ? <CheckCircle2 className="w-4 h-4" /> : entry.status === 'failed' ? <XCircle className="w-4 h-4" /> : <Clock3 className="w-4 h-4" />}
                    </div>
                    <div className="flex-1">
                      <div className="text-sm font-bold text-gray-900 dark:text-white capitalize">{entry.action}</div>
                      <div className="text-xs text-gray-500">{entry.details ? JSON.stringify(entry.details) : ''}</div>
                      <div className="text-xs text-gray-400 mt-0.5">{format(new Date(entry.timestamp), 'MMM d, h:mm a')}</div>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <FeatureGateOverlay open={!!selectedGuildId && !!isLocked} featureTitle="Announcements"
        requiredPlan={access?.requiredPlan} allowedPlans={access?.allowedPlans}
        trialStatus={access?.trialStatus} trialExpiresAt={access?.trialExpiresAt}
        pricingPath={access?.pricingPath || '/pricing'} onStartTrial={async () => {
          if (!selectedGuildId) return; setLoading(true);
          try { await startTrial(); await refreshGate(); await loadData(); toast.success('1-day trial started'); }
          catch (e: any) { toast.error(e?.response?.data?.error || 'Could not start trial'); }
          finally { setLoading(false); }
        }} trialLoading={false} />
    </DashboardLayout>
  );
}
