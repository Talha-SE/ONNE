import { useEffect, useState, useCallback, useRef } from 'react';
import Head from 'next/head';
import DashboardLayout from '@/components/DashboardLayout';
import LoadingScreen from '@/components/LoadingScreen';
import FeatureGateOverlay from '@/components/FeatureGateOverlay';
import {
  Bot, Plus, Trash2, Play, Pause, Send, RefreshCw,
  Hash, Clock, CheckCircle2, XCircle, AlertCircle,
  X, ChevronDown, Zap, Activity,
  Timer, ArrowRight, Settings2, CalendarDays, Globe
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  fetchAutoTasks, createAutoTask, updateAutoTask,
  deleteAutoTask, toggleAutoTask, testAutoTask,
  fetchGuildChannels
} from '@/utils/api';
import { useFeatureGate } from '@/hooks/useFeatureGate';
import { toast } from 'react-hot-toast';

const CRON_PRESETS = [
  { label: 'Every hour', value: '0 * * * *' },
  { label: 'Every 6 hours', value: '0 */6 * * *' },
  { label: 'Daily 9 AM', value: '0 9 * * *' },
  { label: 'Daily 9 PM', value: '0 21 * * *' },
  { label: 'Weekdays 9 AM', value: '0 9 * * 1-5' },
  { label: 'Every Monday', value: '0 9 * * 1' },
  { label: 'Custom', value: 'custom' },
];

const TIMEZONES = [
  { label: 'UTC (Coordinated Universal Time)', value: 'UTC' },
  { label: 'EST (Eastern Standard Time)', value: 'America/New_York' },
  { label: 'CST (Central Standard Time)', value: 'America/Chicago' },
  { label: 'MST (Mountain Standard Time)', value: 'America/Denver' },
  { label: 'PST (Pacific Standard Time)', value: 'America/Los_Angeles' },
  { label: 'AKST (Alaska)', value: 'America/Anchorage' },
  { label: 'HST (Hawaii)', value: 'Pacific/Honolulu' },
  { label: 'GMT (London)', value: 'Europe/London' },
  { label: 'CET (Paris/Berlin)', value: 'Europe/Paris' },
  { label: 'EET (Helsinki)', value: 'Europe/Helsinki' },
  { label: 'IST (India)', value: 'Asia/Kolkata' },
  { label: 'CST (China)', value: 'Asia/Shanghai' },
  { label: 'JST (Tokyo)', value: 'Asia/Tokyo' },
  { label: 'AEST (Sydney)', value: 'Australia/Sydney' },
  { label: 'Local time', value: Intl.DateTimeFormat().resolvedOptions().timeZone },
];

function buildDateCron(date: string, time: string): string {
  if (!date || !time) return '0 * * * *';
  const d = new Date(`${date}T${time}:00`);
  if (isNaN(d.getTime())) return '0 * * * *';
  const min = d.getMinutes();
  const hr = d.getHours();
  const day = d.getDate();
  const mon = d.getMonth() + 1;
  return `${min} ${hr} ${day} ${mon} *`;
}

function buildCustomCron(value: number, unit: string): string {
  const v = Math.max(1, Math.floor(value));
  switch (unit) {
    case 'minutes': return `*/${v} * * * *`;
    case 'hours': return `0 */${v} * * *`;
    case 'days': return `0 0 */${v} * *`;
    default: return `*/${v} * * * *`;
  }
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function describeCron(cronExp: string): string {
  const parts = cronExp.split(' ');
  if (parts.length !== 5) return cronExp;
  const [min, hr] = parts;

  if (min === '*' && hr === '*') return 'Every minute';
  if (min === '0' && hr === '*') return 'Every hour';
  if (min === '0' && hr === '*/6') return 'Every 6 hours';
  if (min === '0' && hr === '9') return 'Daily at 9 AM';
  if (min === '0' && hr === '21') return 'Daily at 9 PM';
  if (min === '0' && hr === '9' && parts[4] === '1-5') return 'Weekdays at 9 AM';
  if (min === '0' && hr === '9' && parts[4] === '1') return 'Every Monday at 9 AM';

  if (min?.startsWith('*/')) return `Every ${min.slice(2)} minutes`;
  if (hr?.startsWith('*/')) return `Every ${hr.slice(2)} hours`;
  if (parts[2]?.startsWith('*/')) return `Every ${parts[2].slice(2)} days`;

  const dom = parseInt(parts[2]);
  const mon = parseInt(parts[3]);
  if (!isNaN(dom) && !isNaN(mon) && parts[4] === '*') {
    const h = parseInt(hr);
    const m = parseInt(min);
    const ampm = h >= 12 ? 'PM' : 'AM';
    const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
    const daySuffix = dom === 1 ? 'st' : dom === 2 ? 'nd' : dom === 3 ? 'rd' : 'th';
    return `${MONTH_NAMES[mon - 1] || mon} ${dom}${daySuffix} at ${h12}:${String(m).padStart(2, '0')} ${ampm}`;
  }

  if (hr === '0' && min === '0') return 'Daily at midnight';
  return cronExp;
}

function cronToReadable(cronExp: string) {
  const preset = CRON_PRESETS.find(p => p.value === cronExp);
  if (preset && preset.label !== 'Custom') return preset.label;
  return describeCron(cronExp);
}

function formatLastRun(date: string | null) {
  if (!date) return 'Never';
  const d = new Date(date);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHrs = Math.floor(diffMin / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

interface AutoTaskForm {
  name: string;
  channelId: string;
  messageContent: string;
  cronExpression: string;
  timezone: string;
}

const emptyForm: AutoTaskForm = {
  name: '',
  channelId: '',
  messageContent: '',
  cronExpression: '0 * * * *',
  timezone: 'UTC',
};

export default function Automation() {
  const [selectedGuildId, setSelectedGuildId] = useState<string | null>(null);
  const [tasks, setTasks] = useState<any[]>([]);
  const [channels, setChannels] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<AutoTaskForm>(emptyForm);
  const [cronPreset, setCronPreset] = useState('0 * * * *');
  const [showCustomCron, setShowCustomCron] = useState(false);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [channelOpen, setChannelOpen] = useState(false);
  const channelRef = useRef<HTMLDivElement>(null);

  const [customIntervalValue, setCustomIntervalValue] = useState(5);
  const [customIntervalUnit, setCustomIntervalUnit] = useState<'minutes' | 'hours' | 'days'>('minutes');
  const [customMode, setCustomMode] = useState<'interval' | 'date'>('interval');
  const [customDate, setCustomDate] = useState('');
  const [customTime, setCustomTime] = useState('');

  const { loading: gateLoading, access, startTrial, refresh: refreshGate } = useFeatureGate('automation', selectedGuildId);
  const isLocked = !!access && !access.allowed;

  const loadData = useCallback(async (silent = false) => {
    if (!selectedGuildId) return;
    if (access && !access.allowed) { setLoading(false); return; }
    silent ? setRefreshing(true) : setLoading(true);
    try {
      const [taskData, chData] = await Promise.all([
        fetchAutoTasks(selectedGuildId),
        fetchGuildChannels(selectedGuildId),
      ]);
      setTasks(taskData.tasks || []);
      setChannels(chData);
    } catch (error: any) {
      if (error?.response?.data?.code !== 'FEATURE_LOCKED') console.error(error);
    } finally {
      silent ? setRefreshing(false) : setLoading(false);
    }
  }, [selectedGuildId, access?.allowed]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sync = () => setSelectedGuildId(localStorage.getItem('onne_selected_guild'));
    sync();
    window.addEventListener('guildChanged', sync);
    return () => window.removeEventListener('guildChanged', sync);
  }, [loadData]);

  useEffect(() => { loadData(); }, [loadData]);

  useEffect(() => {
    if (!channelOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (channelRef.current && !channelRef.current.contains(e.target as Node)) {
        setChannelOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [channelOpen]);

  const handleCreateOrUpdate = async () => {
    if (!form.name.trim()) { toast.error('Task name is required'); return; }
    if (!form.channelId) { toast.error('Select a channel'); return; }
    if (!form.messageContent.trim()) { toast.error('Message content is required'); return; }
    if (!form.cronExpression.trim()) { toast.error('Cron expression is required'); return; }

    try {
      const payload = {
        name: form.name.trim(),
        channelId: form.channelId,
        messageContent: form.messageContent.trim(),
        cronExpression: form.cronExpression.trim(),
        timezone: form.timezone || 'UTC',
      };
      if (editingId) {
        await updateAutoTask(selectedGuildId!, editingId, payload);
        toast.success('Task updated');
      } else {
        await createAutoTask(selectedGuildId!, payload);
        toast.success('Task created');
      }
      setShowModal(false);
      setEditingId(null);
      setChannelOpen(false);
      setForm(emptyForm);
      setCronPreset('0 * * * *');
      setShowCustomCron(false);
      loadData();
    } catch (error: any) {
      toast.error(error?.response?.data?.error || 'Failed to save task');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteAutoTask(selectedGuildId!, id);
      toast.success('Task deleted');
      setConfirmDelete(null);
      loadData();
    } catch { toast.error('Delete failed'); }
  };

  const handleToggle = async (id: string) => {
    try {
      await toggleAutoTask(selectedGuildId!, id);
      loadData();
    } catch { toast.error('Toggle failed'); }
  };

  const handleTest = async (id: string) => {
    setTestingId(id);
    try {
      await testAutoTask(selectedGuildId!, id);
      toast.success('Test message sent!');
    } catch (error: any) {
      toast.error(error?.response?.data?.error || 'Test failed');
    } finally {
      setTestingId(null);
    }
  };

  const openEdit = (task: any) => {
    const exp = task.cronExpression || '0 * * * *';
    setForm({
      name: task.name || '',
      channelId: task.channelId || '',
      messageContent: task.messageContent || '',
      cronExpression: exp,
      timezone: task.timezone || 'UTC',
    });
    setCronPreset(exp);
    const isCustom = !CRON_PRESETS.some(p => p.value === exp);
    setShowCustomCron(isCustom);
    if (isCustom) {
      const parts = exp.split(' ');
      const dom = parseInt(parts[2]);
      const mon = parseInt(parts[3]);
      const isDateBased = !isNaN(dom) && !isNaN(mon) && parts[4] === '*' && !parts[0]?.startsWith('*/') && !parts[1]?.startsWith('*/') && !parts[2]?.startsWith('*/');
      if (isDateBased) {
        setCustomMode('date');
        const now = new Date();
        const year = now.getFullYear();
        const month = String(mon).padStart(2, '0');
        const day = String(dom).padStart(2, '0');
        setCustomDate(`${year}-${month}-${day}`);
        setCustomTime(`${parts[1].padStart(2, '0')}:${parts[0].padStart(2, '0')}`);
      } else {
        setCustomMode('interval');
        setCustomDate('');
        setCustomTime('');
        if (parts[0]?.startsWith('*/')) {
          setCustomIntervalValue(parseInt(parts[0].slice(2)) || 5);
          setCustomIntervalUnit('minutes');
        } else if (parts[1]?.startsWith('*/')) {
          setCustomIntervalValue(parseInt(parts[1].slice(2)) || 2);
          setCustomIntervalUnit('hours');
        } else if (parts[2]?.startsWith('*/')) {
          setCustomIntervalValue(parseInt(parts[2].slice(2)) || 1);
          setCustomIntervalUnit('days');
        } else {
          setCustomIntervalValue(5);
          setCustomIntervalUnit('minutes');
        }
      }
    }
    setEditingId(task._id);
    setShowModal(true);
  };

  const openCreate = () => {
    setForm(emptyForm);
    setCronPreset('0 * * * *');
    setShowCustomCron(false);
    setCustomIntervalValue(5);
    setCustomIntervalUnit('minutes');
    setCustomMode('interval');
    setCustomDate('');
    setCustomTime('');
    setEditingId(null);
    setShowModal(true);
  };

  const handleCronPresetSelect = (value: string) => {
    if (value === 'custom') {
      setShowCustomCron(true);
      if (customMode === 'date') {
        const built = buildDateCron(customDate, customTime);
        setForm(f => ({ ...f, cronExpression: built }));
      } else {
        const built = buildCustomCron(customIntervalValue, customIntervalUnit);
        setForm(f => ({ ...f, cronExpression: built }));
      }
      return;
    }
    setCronPreset(value);
    setForm(f => ({ ...f, cronExpression: value }));
    setShowCustomCron(false);
  };

  function updateCustomCron(value: number, unit: 'minutes' | 'hours' | 'days') {
    setCustomIntervalValue(value);
    setCustomIntervalUnit(unit);
    const built = buildCustomCron(value, unit);
    setForm(f => ({ ...f, cronExpression: built }));
  }

  function updateDateCron(date: string, time: string) {
    setCustomDate(date);
    setCustomTime(time);
    const built = buildDateCron(date, time);
    setForm(f => ({ ...f, cronExpression: built }));
  }

  const enabledTasks = tasks.filter(t => t.enabled);
  const disabledTasks = tasks.filter(t => !t.enabled);

  if (loading || gateLoading) return <DashboardLayout><LoadingScreen message="Loading auto tasks..." /></DashboardLayout>;

  return (
    <DashboardLayout>
      <Head><title>Auto Tasks - ONNE</title></Head>
      <div className={`${isLocked ? 'pointer-events-none select-none opacity-90' : ''}`}>

        <div className="mb-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Bot className="w-8 h-8 text-cyan-500" />
              Auto Tasks
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">Schedule automated messages to run in any channel on repeat</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button onClick={() => loadData(true)} disabled={refreshing}
              className="px-3 py-2 bg-white/70 dark:bg-white/10 border border-gray-200 dark:border-white/10 rounded-xl text-xs font-bold flex items-center gap-1.5 hover:bg-gray-50 dark:hover:bg-white/20 transition-all">
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} /> Refresh
            </button>
            <button onClick={openCreate}
              className="px-4 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-xl hover:from-cyan-700 hover:to-blue-700 flex items-center gap-2 font-bold shadow-lg shadow-cyan-500/20 transition-all active:scale-95">
              <Plus className="w-4 h-4" /> New Task
            </button>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          {[
            { label: 'Total Tasks', value: tasks.length, icon: Bot, color: 'cyan' },
            { label: 'Active', value: enabledTasks.length, icon: Play, color: 'green' },
            { label: 'Paused', value: disabledTasks.length, icon: Pause, color: 'yellow' },
            { label: 'Total Runs', value: tasks.reduce((sum, t) => sum + (t.runCount || 0), 0), icon: Activity, color: 'blue' },
          ].map((s, i) => (
            <div key={i} className="bg-white dark:bg-white/5 p-4 rounded-2xl border border-gray-200 dark:border-white/10">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-xl bg-${s.color}-500/10`}>
                  <s.icon className={`w-5 h-5 text-${s.color}-500`} />
                </div>
                <div>
                  <div className="text-xl font-bold text-gray-900 dark:text-white">{s.value}</div>
                  <div className="text-xs text-gray-500 font-medium">{s.label}</div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Task List */}
        {tasks.length === 0 ? (
          <div className="text-center py-20 bg-white dark:bg-white/5 rounded-3xl border border-dashed border-gray-300 dark:border-white/10">
            <Bot className="w-16 h-16 text-cyan-400 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">No automation tasks yet</h3>
            <p className="text-gray-500 dark:text-gray-400 mt-2 max-w-md mx-auto">
              Create your first task to send automated messages on a schedule — perfect for daily reminders, hourly updates, and more.
            </p>
            <button onClick={openCreate}
              className="mt-6 px-6 py-3 bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-xl hover:from-cyan-700 hover:to-blue-700 font-bold inline-flex items-center gap-2 shadow-lg shadow-cyan-500/20 transition-all">
              <Plus className="w-5 h-5" /> Create Your First Task
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <AnimatePresence>
              {[...enabledTasks, ...disabledTasks].map((task) => {
                const channel = channels.find(c => c.id === task.channelId);
                return (
                  <motion.div
                    key={task._id}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    layout
                    className={`group bg-white dark:bg-white/5 rounded-2xl border transition-all duration-200 hover:shadow-md ${
                      task.enabled
                        ? 'border-gray-200 dark:border-white/10'
                        : 'border-gray-200/50 dark:border-white/5 opacity-70'
                    }`}
                  >
                    <div className="p-5">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-2">
                            <div className={`p-1.5 rounded-lg ${task.enabled ? 'bg-cyan-500/10 text-cyan-500' : 'bg-gray-500/10 text-gray-400'}`}>
                              <Bot className="w-4 h-4" />
                            </div>
                            <h3 className={`text-base font-bold truncate ${task.enabled ? 'text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400'}`}>
                              {task.name}
                            </h3>
                            <span className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-full border ${
                              task.enabled
                                ? 'bg-green-500/10 text-green-600 border-green-500/20'
                                : 'bg-yellow-500/10 text-yellow-600 border-yellow-500/20'
                            }`}>
                              {task.enabled ? 'Active' : 'Paused'}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 mb-2">
                            <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-lg font-medium">
                              <Hash className="w-3 h-3" />
                              {channel?.name || 'Unknown Channel'}
                            </span>
                            <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 bg-purple-500/10 text-purple-600 dark:text-purple-400 rounded-lg font-medium">
                              <Clock className="w-3 h-3" />
                              {cronToReadable(task.cronExpression)}
                            </span>
                            {task.runCount > 0 && (
                              <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 bg-gray-500/10 text-gray-600 dark:text-gray-400 rounded-lg font-medium">
                                <Activity className="w-3 h-3" />
                                {task.runCount} runs
                              </span>
                            )}
                          </div>

                          <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2 mb-2 font-medium">
                            {task.messageContent}
                          </p>

                          <div className="flex items-center gap-3 text-xs text-gray-500">
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              Last run: {formatLastRun(task.lastRunAt)}
                            </span>
                            {task.lastRunStatus === 'success' && (
                              <span className="flex items-center gap-1 text-green-600 dark:text-green-400 font-medium">
                                <CheckCircle2 className="w-3 h-3" /> Success
                              </span>
                            )}
                            {task.lastRunStatus === 'failed' && (
                              <span className="flex items-center gap-1 text-red-600 dark:text-red-400 font-medium" title={task.lastError || ''}>
                                <XCircle className="w-3 h-3" /> Failed
                              </span>
                            )}
                          </div>
                          {task.lastRunStatus === 'failed' && task.lastError && (
                            <p className="text-xs text-red-500 mt-1 truncate max-w-md">{task.lastError}</p>
                          )}
                        </div>

                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                          <button onClick={() => handleTest(task._id)} disabled={testingId === task._id}
                            className="p-2 hover:bg-cyan-500/10 rounded-lg text-cyan-500 transition-all" title="Test Run">
                            {testingId === task._id ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                          </button>
                          <button onClick={() => handleToggle(task._id)}
                            className={`p-2 rounded-lg transition-all ${task.enabled ? 'hover:bg-yellow-500/10 text-yellow-500' : 'hover:bg-green-500/10 text-green-500'}`}
                            title={task.enabled ? 'Pause' : 'Activate'}>
                            {task.enabled ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                          </button>
                          <button onClick={() => openEdit(task)}
                            className="p-2 hover:bg-blue-500/10 rounded-lg text-blue-500 transition-all" title="Edit">
                            <Settings2 className="w-4 h-4" />
                          </button>
                          <button onClick={() => setConfirmDelete(task._id)}
                            className="p-2 hover:bg-red-500/10 rounded-lg text-red-500 transition-all" title="Delete">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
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
              className="relative w-full max-w-2xl bg-white dark:bg-[#0f172a] rounded-[2rem] shadow-2xl border border-gray-200 dark:border-white/10 max-h-[90vh] flex flex-col overflow-hidden">
              <div className="flex-none p-6 border-b border-gray-100 dark:border-white/5 flex justify-between items-center bg-white/50 dark:bg-black/20">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-blue-500/20 text-cyan-500">
                    {editingId ? <Settings2 className="w-6 h-6" /> : <Plus className="w-6 h-6" />}
                  </div>
                  <div>
                    <h2 className="text-xl font-black text-gray-900 dark:text-white">
                      {editingId ? 'Edit Task' : 'New Automation Task'}
                    </h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Schedule a message to send automatically</p>
                  </div>
                </div>
                <button onClick={() => { setShowModal(false); setEditingId(null); }} className="p-2 hover:bg-gray-100 dark:hover:bg-white/5 rounded-full">
                  <X className="w-5 h-5 text-gray-400" />
                </button>
              </div>

              <div className="flex-1 p-6 overflow-y-auto custom-scrollbar space-y-6">
                {/* Task Name */}
                <div>
                  <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Task Name</label>
                  <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                    placeholder="e.g., Daily Greeting, Hourly Reminder"
                    className="w-full p-3 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl text-sm outline-none focus:ring-2 focus:ring-cyan-500/20 transition-all" />
                </div>

                {/* Channel */}
                <div ref={channelRef}>
                  <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Target Channel</label>
                  <div className="relative">
                    <Hash className="absolute left-3 top-3.5 w-4 h-4 text-gray-400 z-10" />
                    <button type="button" onClick={() => setChannelOpen(!channelOpen)}
                      className={`w-full flex items-center pl-10 pr-10 p-3 rounded-xl text-sm border transition-all text-left ${
                        channelOpen
                          ? 'ring-2 ring-cyan-500/20 border-cyan-500/30 bg-cyan-500/5'
                          : 'bg-gray-50 dark:bg-white/5 border-gray-200 dark:border-white/10 hover:bg-gray-100 dark:hover:bg-white/10'
                      } ${form.channelId ? 'text-gray-900 dark:text-white font-medium' : 'text-gray-400 dark:text-gray-500'}`}>
                      <span className="truncate flex-1">
                        {form.channelId
                          ? `# ${channels.find(c => c.id === form.channelId)?.name || 'Unknown'}`
                          : 'Select a channel...'}
                      </span>
                      <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform flex-shrink-0 ${channelOpen ? 'rotate-180' : ''}`} />
                    </button>
                    <AnimatePresence>
                      {channelOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: -4, scale: 0.97 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -4, scale: 0.97 }}
                          transition={{ duration: 0.15 }}
                          className="absolute z-20 left-0 right-0 mt-1 max-h-56 overflow-y-auto custom-scrollbar bg-white dark:bg-[#1e293b] border border-gray-200 dark:border-white/10 rounded-xl shadow-2xl shadow-black/20 p-1.5">
                          <button type="button" onClick={() => { setForm(f => ({ ...f, channelId: '' })); setChannelOpen(false); }}
                            className={`w-full flex items-center gap-2 p-2.5 rounded-lg text-sm text-left transition-all ${
                              !form.channelId
                                ? 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 font-bold'
                                : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-white/5'
                            }`}>
                            <Hash className="w-4 h-4" />
                            <span>Select a channel...</span>
                          </button>
                          <div className="h-px bg-gray-100 dark:bg-white/5 my-1 mx-2" />
                          {channels.map((ch: any) => (
                            <button key={ch.id} type="button" onClick={() => { setForm(f => ({ ...f, channelId: ch.id })); setChannelOpen(false); }}
                              className={`w-full flex items-center gap-2 p-2.5 rounded-lg text-sm text-left transition-all ${
                                form.channelId === ch.id
                                  ? 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 font-bold'
                                  : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/5'
                              }`}>
                              <Hash className="w-4 h-4 text-gray-400" />
                              <span className="truncate">{ch.name}</span>
                            </button>
                          ))}
                          {channels.length === 0 && (
                            <p className="p-3 text-xs text-gray-400 text-center">No channels available</p>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                {/* Message Content */}
                <div>
                  <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Message Content</label>
                  <textarea value={form.messageContent} onChange={e => setForm(f => ({ ...f, messageContent: e.target.value }))}
                    placeholder="What should the bot say? Supports Markdown formatting."
                    className="w-full p-4 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl h-32 outline-none focus:ring-2 focus:ring-cyan-500/20 transition-all resize-none text-sm font-medium" />
                  <div className="text-right text-xs text-gray-400 mt-1">{form.messageContent.length} / 2000</div>
                </div>

                {/* Schedule */}
                <div>
                  <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-3">Schedule</label>
                  <div className="grid grid-cols-4 gap-2 mb-3">
                    {CRON_PRESETS.map(p => (
                      <button key={p.value} onClick={() => handleCronPresetSelect(p.value)}
                        className={`px-3 py-2.5 rounded-xl text-xs font-bold transition-all border ${
                          (p.value === 'custom' ? showCustomCron : cronPreset === p.value)
                            ? 'border-cyan-500 bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 shadow-sm'
                            : 'border-gray-200 dark:border-white/10 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-white/10'
                        }`}>
                        {p.label}
                      </button>
                    ))}
                  </div>

                  {showCustomCron && (
                    <div>
                      <div className="bg-gray-50 dark:bg-white/5 rounded-xl border border-gray-200 dark:border-white/10 p-5">
                        {/* Tabs */}
                        <div className="flex gap-1 mb-5 p-1 bg-gray-100 dark:bg-white/5 rounded-lg">
                          <button onClick={() => { setCustomMode('interval'); setCustomDate(''); setCustomTime(''); handleCronPresetSelect('custom'); }}
                            className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-md text-xs font-bold transition-all ${
                              customMode === 'interval'
                                ? 'bg-white dark:bg-white/10 text-gray-800 dark:text-white shadow-sm'
                                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                            }`}>
                            <Timer className="w-3.5 h-3.5" />
                            Repeat
                          </button>
                          <button onClick={() => { setCustomMode('date'); handleCronPresetSelect('custom'); }}
                            className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-md text-xs font-bold transition-all ${
                              customMode === 'date'
                                ? 'bg-white dark:bg-white/10 text-gray-800 dark:text-white shadow-sm'
                                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                            }`}>
                            <CalendarDays className="w-3.5 h-3.5" />
                            On a date
                          </button>
                        </div>

                        {customMode === 'interval' && (
                          <div>
                            <div className="flex items-center gap-2 mb-3">
                              <Timer className="w-4 h-4 text-cyan-500" />
                              <span className="text-sm font-bold text-gray-700 dark:text-gray-300">Repeat every</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <input type="number" min={1} max={999} value={customIntervalValue}
                                onChange={e => updateCustomCron(Math.max(1, parseInt(e.target.value) || 1), customIntervalUnit)}
                                className="w-24 p-3 bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl text-sm font-bold text-center outline-none focus:ring-2 focus:ring-cyan-500/20 transition-all [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" />
                              <div className="relative">
                                <select value={customIntervalUnit}
                                  onChange={e => updateCustomCron(customIntervalValue, e.target.value as any)}
                                  className="w-32 p-3 bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-cyan-500/20 transition-all appearance-none cursor-pointer">
                                  <option value="minutes">minutes</option>
                                  <option value="hours">hours</option>
                                  <option value="days">days</option>
                                </select>
                                <ChevronDown className="absolute right-3 top-3.5 w-4 h-4 text-gray-400 pointer-events-none" />
                              </div>
                            </div>
                          </div>
                        )}

                        {customMode === 'date' && (
                          <div>
                            <div className="flex items-center gap-2 mb-3">
                              <CalendarDays className="w-4 h-4 text-cyan-500" />
                              <span className="text-sm font-bold text-gray-700 dark:text-gray-300">Run on a specific date</span>
                            </div>
                            <div className="flex items-center gap-3">
                              <input type="date" value={customDate}
                                onChange={e => updateDateCron(e.target.value, customTime)}
                                className="flex-1 p-3 bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-cyan-500/20 transition-all" />
                              <input type="time" value={customTime}
                                onChange={e => updateDateCron(customDate, e.target.value)}
                                className="w-40 p-3 bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-cyan-500/20 transition-all" />
                            </div>
                            <div className="mt-3 flex items-center gap-2">
                              <Globe className="w-4 h-4 text-cyan-500" />
                              <span className="text-xs font-bold text-gray-500 dark:text-gray-400">Timezone</span>
                            </div>
                            <select value={form.timezone}
                              onChange={e => setForm(f => ({ ...f, timezone: e.target.value }))}
                              className="w-full mt-1 p-3 bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-cyan-500/20 transition-all appearance-none cursor-pointer">
                              {TIMEZONES.map(tz => (
                                <option key={tz.value} value={tz.value}>{tz.label}</option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Preview */}
                <div className="p-4 bg-gradient-to-r from-cyan-500/5 to-blue-500/5 rounded-xl border border-cyan-500/10">
                  <div className="flex items-center gap-2 mb-2">
                    <Zap className="w-4 h-4 text-cyan-500" />
                    <span className="text-sm font-bold text-gray-700 dark:text-gray-300">Schedule Preview</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="px-2.5 py-1.5 bg-white dark:bg-white/10 rounded-lg font-medium flex items-center gap-1">
                      <Hash className="w-3 h-3" />
                      {channels.find(c => c.id === form.channelId)?.name || 'No channel'}
                    </span>
                    <ArrowRight className="w-3 h-3 text-gray-400" />
                    <span className="px-2.5 py-1.5 bg-white dark:bg-white/10 rounded-lg font-medium flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {describeCron(form.cronExpression)}
                    </span>
                  </div>
                  <div className="mt-2 text-xs text-gray-400 font-mono bg-white/50 dark:bg-black/20 px-3 py-1.5 rounded-lg inline-block">
                    {form.cronExpression}
                  </div>
                </div>
              </div>

              <div className="flex-none p-6 bg-gray-50 dark:bg-black/20 border-t border-gray-100 dark:border-white/5 flex gap-4">
                <button onClick={() => { setShowModal(false); setEditingId(null); }}
                  className="px-6 py-3 rounded-xl font-bold text-gray-500 hover:bg-gray-200 dark:hover:bg-white/10 transition-all">
                  Cancel
                </button>
                <button onClick={handleCreateOrUpdate}
                  className="flex-1 px-6 py-3 bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-xl hover:from-cyan-700 hover:to-blue-700 font-bold shadow-lg shadow-cyan-500/20 active:scale-95 transition-all">
                  {editingId ? 'Update Task' : 'Create Task'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation */}
      <AnimatePresence>
        {confirmDelete && (
          <div className="fixed inset-0 flex items-center justify-center z-[110] px-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setConfirmDelete(null)} className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-md bg-white dark:bg-[#0f172a] rounded-2xl shadow-2xl border border-gray-200 dark:border-white/10 p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 rounded-xl bg-red-500/10 text-red-500">
                  <AlertCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white">Delete Task</h3>
                  <p className="text-sm text-gray-500">This action cannot be undone.</p>
                </div>
              </div>
              <div className="flex gap-3">
                <button onClick={() => setConfirmDelete(null)}
                  className="flex-1 px-4 py-2.5 rounded-xl font-bold text-gray-500 hover:bg-gray-100 dark:hover:bg-white/10 transition-all">
                  Cancel
                </button>
                <button onClick={() => handleDelete(confirmDelete)}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-red-600 text-white font-bold hover:bg-red-700 transition-all">
                  Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <FeatureGateOverlay open={!!selectedGuildId && !!isLocked} featureTitle="Auto Tasks"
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
