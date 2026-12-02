import { useEffect, useState, useCallback } from 'react';
import Head from 'next/head';
import DashboardLayout from '@/components/DashboardLayout';
import LoadingScreen from '@/components/LoadingScreen';
import FeatureGateOverlay from '@/components/FeatureGateOverlay';
import { 
  BarChart2, 
  Plus, 
  Trash2, 
  Clock, 
  Hash, 
  X, 
  Check, 
  ChevronDown,
  Send,
  PieChart,
  RefreshCw,
  Zap,
  Users,
  BrainCircuit,
  GraduationCap,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { fetchGuildChannels, fetchPolls, fetchPollLimits, createPoll, deletePoll } from '@/utils/api';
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
    <div className={`relative ${isOpen ? 'z-[1001]' : 'z-0'}`}>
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

export default function Polls() {
  const [selectedGuildId, setSelectedGuildId] = useState<string | null>(null);
  const [polls, setPolls] = useState<any[]>([]);
  const [channels, setChannels] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('overview'); // overview, decisions, recurring, analytics
  const [trialLoading, setTrialLoading] = useState(false);
  const [pollLimits, setPollLimits] = useState<{ activeCount: number; maxActive: number; plan: string } | null>(null);
  const [tutorialEnabled, setTutorialEnabled] = useState(true);
  const [pollGuideStep, setPollGuideStep] = useState(0);
  const { loading: gateLoading, access, startTrial, refresh: refreshGate } = useFeatureGate('polls', selectedGuildId);
  const isLocked = !!access && !access.allowed;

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
  
  const [newPoll, setNewPoll] = useState({
    question: '',
    description: '',
    options: ['', ''],
    channelId: '',
    type: 'poll', // poll, decision
    settings: {
        allowMultiple: false,
        anonymous: false,
        weighted: false,
        verifiedOnly: false,
        recurrence: {
            enabled: false,
            frequency: 'daily'
        },
        automation: {
            enabled: false,
            action: 'none'
        }
    },
    duration: '24h'
  });

  const durationOptions = [
    { label: '1 Hour', value: '1h' },
    { label: '6 Hours', value: '6h' },
    { label: '12 Hours', value: '12h' },
    { label: '24 Hours', value: '24h' },
    { label: '3 Days', value: '3d' },
    { label: '7 Days', value: '7d' }
  ];

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncSelectedGuild = () => {
      setSelectedGuildId(localStorage.getItem('saya_selected_guild'));
    };
    syncSelectedGuild();
    window.addEventListener('guildChanged', syncSelectedGuild);
    return () => window.removeEventListener('guildChanged', syncSelectedGuild);
  }, []);

  const loadData = useCallback(async (isBackground = false) => {
    if (!selectedGuildId) return;
    if (access && !access.allowed) {
      if (!isBackground) setLoading(false);
      return;
    }

    if (!isBackground) setLoading(true);
    try {
      const [pollsData, channelsData, limitsData] = await Promise.all([
        fetchPolls(selectedGuildId),
        fetchGuildChannels(selectedGuildId),
        fetchPollLimits(selectedGuildId).catch(() => null),
      ]);
      
      setPolls(pollsData);
      setChannels(channelsData);
      if (limitsData) setPollLimits(limitsData);
    } catch (error: any) {
      if (error?.response?.data?.code !== 'FEATURE_LOCKED') {
        console.error('Error loading polls data:', error);
        if (!isBackground) toast.error(error?.response?.data?.error || 'Failed to load polls');
      }
    } finally {
      if (!isBackground) setLoading(false);
    }
  }, [selectedGuildId, access?.allowed]);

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

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    // Live updates: Poll every 10 seconds
    const interval = setInterval(() => {
      if (!showModal) {
        loadData(true);
      }
    }, 10000);

    return () => {
      clearInterval(interval);
    };
  }, [loadData, showModal]);

  const handleAddOption = () => {
    if (newPoll.options.length < 10) {
      setNewPoll({ ...newPoll, options: [...newPoll.options, ''] });
    }
  };

  const handleRemoveOption = (index: number) => {
    if (newPoll.options.length > 2) {
      const updatedOptions = [...newPoll.options];
      updatedOptions.splice(index, 1);
      setNewPoll({ ...newPoll, options: updatedOptions });
    }
  };

  const handleOptionChange = (index: number, value: string) => {
    const updatedOptions = [...newPoll.options];
    updatedOptions[index] = value;
    setNewPoll({ ...newPoll, options: updatedOptions });
  };

  const handleCreate = async () => {
    if (!selectedGuildId) return;

    try {
      await createPoll(selectedGuildId, newPoll);
      toast.success('Poll created successfully!');
      setShowModal(false);
      setNewPoll({
        question: '',
        description: '',
        options: ['', ''],
        channelId: '',
        type: 'poll',
        settings: {
            allowMultiple: false,
            anonymous: false,
            weighted: false,
            verifiedOnly: false,
            recurrence: {
                enabled: false,
                frequency: 'daily'
            },
            automation: {
                enabled: false,
                action: 'none'
            }
        },
        duration: '24h'
      });
      loadData();
    } catch (error: any) {
      if (error?.response?.data?.code !== 'FEATURE_LOCKED') {
        console.error('Error creating poll:', error);
      }
      toast.error(error?.response?.data?.error || 'Failed to create poll');
    }
  };

  const handleDelete = async (id: string) => {
    if (!selectedGuildId) return;
    if (!window.confirm('Are you sure you want to delete this poll?')) return;
    
    try {
      await deletePoll(selectedGuildId, id);
      toast.success('Poll deleted');
      loadData();
    } catch (error: any) {
      if (error?.response?.data?.code !== 'FEATURE_LOCKED') {
        console.error('Error deleting poll:', error);
      }
      toast.error(error?.response?.data?.error || 'Failed to delete poll');
    }
  };

  const filteredPolls = polls.filter(p => {
    if (activeTab === 'decisions') return p.type === 'decision';
    if (activeTab === 'recurring') return p.settings?.recurrence?.enabled;
    return activeTab === 'overview' ? true : false;
  });

  if (loading || gateLoading) {
    return (
      <DashboardLayout>
        <LoadingScreen message="Loading polls..." />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <Head>
        <title>Polls | Saya Dashboard</title>
      </Head>

      <div className="relative max-w-7xl mx-auto">
      <div className={`space-y-8 ${isLocked ? 'pointer-events-none select-none opacity-90' : ''}`}>
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <div className="flex items-center gap-4 mb-2">
              <h1 className="text-4xl font-black text-gray-900 dark:text-white tracking-tight flex items-center gap-3">
                <BarChart2 className="w-10 h-10 text-blue-500" />
                Community Polls
              </h1>
              <span className="flex items-center gap-1.5 px-3 py-1 bg-green-500/10 text-green-500 text-xs font-bold rounded-full border border-green-500/20 uppercase tracking-wider animate-pulse">
                <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
                Live
              </span>
            </div>
            <p className="text-gray-500 dark:text-gray-400 font-medium text-lg">
              Engage your community with interactive real-time polls & decisions
            </p>
          </motion.div>

          <div className="flex items-center gap-3 flex-wrap">
            {pollLimits && (
              <div
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border ${
                  pollLimits.activeCount >= pollLimits.maxActive
                    ? 'bg-amber-500/10 text-amber-500 border-amber-500/30'
                    : 'bg-white/60 dark:bg-white/5 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-white/10'
                }`}
                title="Active polls running right now"
              >
                Active: {pollLimits.activeCount} / {pollLimits.maxActive} ({pollLimits.plan === 'free' ? 'Free' : 'Paid'})
              </div>
            )}
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => loadData(false)}
              className="p-3 bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl text-gray-500 hover:text-blue-500 hover:border-blue-500/30 transition-all shadow-lg shadow-gray-200/50 dark:shadow-none"
              title="Refresh Polls"
            >
              <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                if (pollLimits && pollLimits.activeCount >= pollLimits.maxActive) {
                  toast.error(
                    pollLimits.plan === 'free'
                      ? 'Free servers can run 1 active poll at a time. Wait for it to expire or delete it first.'
                      : `Maximum of ${pollLimits.maxActive} active polls reached.`
                  );
                  return;
                }
                setPollGuideStep(0);
                setShowModal(true);
              }}
              className="flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-bold shadow-lg shadow-blue-500/25 transition-all"
            >
              <Plus className="w-5 h-5" />
              Create New Poll
            </motion.button>
          </div>
        </div>

        {/* Tutorial Mode Guide Banner */}
        {tutorialEnabled && (
          <div className="p-4 rounded-2xl bg-emerald-500/[0.07] border border-emerald-500/20 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-500 shrink-0 mt-0.5">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div className="space-y-1 text-xs sm:text-sm text-gray-700 dark:text-gray-300">
                <div className="font-bold text-emerald-600 dark:text-emerald-400">
                  Tutorial Mode Active — How Community Polls Work
                </div>
                <div className="grid sm:grid-cols-3 gap-2 pt-1 text-xs text-gray-600 dark:text-gray-400">
                  <div><strong className="text-gray-800 dark:text-gray-200">1. Interactive Buttons:</strong> Polls post with live progress bars &amp; Discord vote buttons.</div>
                  <div><strong className="text-gray-800 dark:text-gray-200">2. Server Limits:</strong> Free servers run <strong>1</strong> active poll; Paid servers run up to <strong>5</strong>.</div>
                  <div><strong className="text-gray-800 dark:text-gray-200">3. Auto-Close:</strong> Expired polls close automatically and stop using resources.</div>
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

        {/* Navigation Tabs */}
        <div className="flex gap-4 overflow-x-auto pb-2">
            {[
                { id: 'overview', label: 'All Polls', icon: BarChart2 },
                { id: 'decisions', label: 'Decisions', icon: BrainCircuit },
                { id: 'recurring', label: 'Recurring', icon: RefreshCw },
                { id: 'analytics', label: 'Analytics', icon: PieChart },
            ].map(tab => (
                <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold transition-all whitespace-nowrap ${
                        activeTab === tab.id
                        ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20'
                        : 'bg-white dark:bg-white/5 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-white/10'
                    }`}
                >
                    <tab.icon className="w-4 h-4" />
                    {tab.label}
                </button>
            ))}
        </div>

        {activeTab === 'analytics' ? (
            <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
            >
                <div className="bg-white dark:bg-white/5 p-6 rounded-3xl border border-gray-100 dark:border-white/5">
                    <div className="flex items-center gap-4 mb-4">
                        <div className="p-3 bg-blue-100 dark:bg-blue-500/20 text-blue-600 rounded-xl">
                            <BarChart2 className="w-6 h-6" />
                        </div>
                        <div>
                            <p className="text-sm text-gray-500">Total Polls</p>
                            <h3 className="text-2xl font-black dark:text-white">{polls.length}</h3>
                        </div>
                    </div>
                </div>
                 <div className="bg-white dark:bg-white/5 p-6 rounded-3xl border border-gray-100 dark:border-white/5">
                    <div className="flex items-center gap-4 mb-4">
                        <div className="p-3 bg-green-100 dark:bg-green-500/20 text-green-600 rounded-xl">
                            <Users className="w-6 h-6" />
                        </div>
                        <div>
                            <p className="text-sm text-gray-500">Total Votes</p>
                            <h3 className="text-2xl font-black dark:text-white">
                                {polls.reduce((acc, curr) => acc + (curr.totalVotes || 0), 0)}
                            </h3>
                        </div>
                    </div>
                </div>
                 <div className="bg-white dark:bg-white/5 p-6 rounded-3xl border border-gray-100 dark:border-white/5">
                    <div className="flex items-center gap-4 mb-4">
                        <div className="p-3 bg-orange-100 dark:bg-orange-500/20 text-orange-600 rounded-xl">
                            <BrainCircuit className="w-6 h-6" />
                        </div>
                        <div>
                            <p className="text-sm text-gray-500">Decisions Made</p>
                            <h3 className="text-2xl font-black dark:text-white">
                                {polls.filter(p => p.type === 'decision' && p.status === 'closed').length}
                            </h3>
                        </div>
                    </div>
                </div>
            </motion.div>
        ) : (
        /* Polls Grid */
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          {filteredPolls.map((poll, index) => {
            const isEnded = new Date(poll.endsAt) < new Date() || poll.status === 'ended';
            const isActive = !isEnded;
            const highestVotes = Math.max(...poll.options.map((o: any) => o.votes));
            const isDecision = poll.type === 'decision';

            return (
            <motion.div
              key={poll._id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className={`group rounded-[2.5rem] p-4 sm:p-8 border transition-all relative overflow-hidden ${isActive ? 'bg-white dark:bg-[#1e293b] border-gray-200 dark:border-white/5 hover:border-blue-500/30 hover:shadow-2xl hover:shadow-blue-500/10' : 'bg-gray-50 dark:bg-white/5 border-transparent opacity-75 grayscale-[0.5] hover:opacity-100 hover:grayscale-0'}`}
            >
              <div className="relative z-10">
                <div className="flex justify-between items-start mb-8">
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${isActive ? (isDecision ? 'bg-orange-500/10 text-orange-500' : 'bg-blue-500/10 text-blue-500') : 'bg-gray-200 dark:bg-white/10 text-gray-400'}`}>
                      {isDecision ? <BrainCircuit className="w-6 h-6" /> : <PieChart className="w-6 h-6" />}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full border ${isActive ? 'bg-green-500/10 text-green-500 border-green-500/20' : 'bg-gray-200 dark:bg-white/10 text-gray-500 border-transparent'}`}>
                          {isActive ? 'Active' : 'Ended'}
                        </span>
                        {isDecision && (
                            <span className="text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full border border-orange-200 dark:border-orange-900/30 text-orange-500 bg-orange-50 dark:bg-orange-500/10">
                            Decision
                            </span>
                        )}
                        {poll.settings?.weighted && (
                             <span className="text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full border border-purple-200 dark:border-purple-900/30 text-purple-500 bg-purple-50 dark:bg-purple-500/10">
                             Weighted
                             </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-2 text-xs text-gray-500 font-bold">
                        <Clock className="w-3.5 h-3.5" />
                        {isActive ? 'Ends' : 'Ended'} {new Date(poll.endsAt).toLocaleDateString()} at {new Date(poll.endsAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  </div>
                  <button 
                    onClick={() => handleDelete(poll._id)}
                    className="p-3 text-gray-400 hover:text-red-500 hover:bg-red-500/10 rounded-2xl transition-all opacity-0 group-hover:opacity-100"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>

                <h3 className="text-2xl font-black text-gray-900 dark:text-white mb-2 leading-tight">
                  {poll.question}
                </h3>
                {poll.description && (
                    <p className="text-gray-500 text-sm mb-6">{poll.description}</p>
                )}

                <div className="space-y-5">
                  {poll.options.map((option: any, i: number) => {
                    const percentage = poll.totalVotes > 0 ? (option.votes / poll.totalVotes) * 100 : 0;
                    const isWinner = option.votes === highestVotes && poll.totalVotes > 0;
                    
                    return (
                      <div key={i} className="relative group/option">
                        <div className="flex justify-between text-sm font-bold mb-2.5">
                          <span className={`flex items-center gap-2 ${isWinner ? (isDecision ? 'text-orange-600 dark:text-orange-400' : 'text-blue-600 dark:text-blue-400') : 'text-gray-700 dark:text-gray-300'}`}>
                            {option.text}
                            {isWinner && <Check className="w-4 h-4" />}
                          </span>
                          <span className={isWinner ? (isDecision ? 'text-orange-600 dark:text-orange-400' : 'text-blue-600 dark:text-blue-400') : 'text-gray-500'}>
                            {Math.round(percentage)}%
                          </span>
                        </div>
                        <div className="h-4 w-full bg-gray-100 dark:bg-black/20 rounded-full overflow-hidden p-1">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${percentage}%` }}
                            transition={{ duration: 1, ease: "easeOut" }}
                            className={`h-full rounded-full shadow-lg ${isWinner ? (isDecision ? 'bg-gradient-to-r from-orange-500 to-amber-600 shadow-orange-500/30' : 'bg-gradient-to-r from-blue-500 to-indigo-600 shadow-blue-500/30') : 'bg-gray-300 dark:bg-gray-600'}`}
                          />
                        </div>
                        <div className="mt-1.5 text-[10px] font-bold text-gray-400 uppercase tracking-widest flex justify-end">
                          {option.votes} votes
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-8 flex items-center justify-between pt-6 border-t border-gray-100 dark:border-white/5">
                  <div className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-widest bg-gray-100 dark:bg-white/5 px-3 py-1.5 rounded-lg">
                    <Hash className="w-3.5 h-3.5" />
                    {channels.find(c => c.id === poll.channelId)?.name || 'general'}
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex -space-x-2">
                      {[...Array(Math.min(3, poll.totalVotes || 0))].map((_, i) => (
                        <div key={i} className="w-6 h-6 rounded-full bg-gray-200 dark:bg-gray-700 border-2 border-white dark:border-[#1e293b]" />
                      ))}
                    </div>
                    <div className="text-sm font-black text-gray-900 dark:text-white pl-1">
                      {poll.totalVotes} Votes
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )})}

          {filteredPolls.length === 0 && !loading && (
            <div className="col-span-full py-20 text-center glass rounded-[3rem] border-2 border-dashed border-gray-200 dark:border-white/10">
              <div className="w-20 h-20 bg-blue-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
                <BarChart2 className="w-10 h-10 text-blue-500" />
              </div>
              <h3 className="text-2xl font-black text-gray-900 dark:text-white mb-2">No Polls Found</h3>
              <p className="text-gray-500 dark:text-gray-400 max-w-md mx-auto font-medium">
                Get the conversation started! Create your first poll and see what your community thinks.
              </p>
              <button
                onClick={() => setShowModal(true)}
                className="mt-8 px-8 py-3 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-xl shadow-blue-500/20"
              >
                Launch First Poll
              </button>
            </div>
          )}
        </div>
        )}
      </div>
      <FeatureGateOverlay
        open={isLocked}
        featureTitle="Community Polls"
        requiredPlan={access?.requiredPlan}
        allowedPlans={access?.allowedPlans}
        trialStatus={access?.trialStatus}
        trialExpiresAt={access?.trialExpiresAt}
        pricingPath={access?.pricingPath || '/pricing'}
        onStartTrial={handleStartTrial}
        trialLoading={trialLoading}
      />
      </div>

      {/* Create Poll Modal */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowModal(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-2xl bg-white dark:bg-[#0f172a] rounded-[2.5rem] shadow-2xl border border-gray-200 dark:border-white/10 overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="p-5 sm:p-8 border-b border-gray-100 dark:border-white/5 flex justify-between items-center shrink-0">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-blue-500/10 flex items-center justify-center text-blue-500">
                    <Plus className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-black text-gray-900 dark:text-white tracking-tight">Create Poll</h2>
                    <p className="text-sm text-gray-500 font-medium">Design your interactive poll</p>
                  </div>
                </div>
                <button onClick={() => setShowModal(false)} className="p-2 hover:bg-gray-100 dark:hover:bg-white/5 rounded-full">
                  <X className="w-6 h-6 text-gray-400" />
                </button>
              </div>

              <div className="p-5 sm:p-8 overflow-y-auto custom-scrollbar space-y-8 grow">
                {tutorialEnabled && (
                  <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <GraduationCap className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                          Step {pollGuideStep + 1} of 4 • Poll Setup Guide
                        </div>
                        <p className="text-xs text-gray-700 dark:text-gray-200 mt-0.5">
                          {[
                            'Choose Standard Poll (quick vote) or Decision (with context), then enter your question.',
                            'Add 2 to 10 voting options—each option becomes a clickable Discord button.',
                            'Configure Multi-select, Anonymous, or Recurring options if needed.',
                            'Pick the target #channel and Duration, then click "Create Poll" to post it live!',
                          ][pollGuideStep]}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                      {pollGuideStep > 0 && (
                        <button
                          type="button"
                          onClick={() => setPollGuideStep((s) => Math.max(0, s - 1))}
                          className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-white/80 dark:bg-gray-800 text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-700 flex items-center gap-1"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" /> Back
                        </button>
                      )}
                      {pollGuideStep < 3 ? (
                        <button
                          type="button"
                          onClick={() => setPollGuideStep((s) => Math.min(3, s + 1))}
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

                {/* Poll Type Selector */}
                <div className="grid grid-cols-2 gap-4">
                    <button
                        onClick={() => setNewPoll({...newPoll, type: 'poll'})}
                        className={`p-4 rounded-2xl border text-left transition-all ${newPoll.type === 'poll' ? 'bg-blue-50 border-blue-200 dark:bg-blue-500/10 dark:border-blue-500/30' : 'bg-gray-50 border-gray-200 dark:bg-white/5 dark:border-white/10'}`}
                    >
                        <BarChart2 className={`w-6 h-6 mb-2 ${newPoll.type === 'poll' ? 'text-blue-500' : 'text-gray-400'}`} />
                        <h3 className={`font-bold ${newPoll.type === 'poll' ? 'text-blue-700 dark:text-blue-400' : 'text-gray-600 dark:text-gray-400'}`}>Standard Poll</h3>
                        <p className="text-xs text-gray-500 mt-1">Simple question & options</p>
                    </button>
                     <button
                        onClick={() => setNewPoll({...newPoll, type: 'decision'})}
                        className={`p-4 rounded-2xl border text-left transition-all ${newPoll.type === 'decision' ? 'bg-orange-50 border-orange-200 dark:bg-orange-500/10 dark:border-orange-500/30' : 'bg-gray-50 border-gray-200 dark:bg-white/5 dark:border-white/10'}`}
                    >
                        <BrainCircuit className={`w-6 h-6 mb-2 ${newPoll.type === 'decision' ? 'text-orange-500' : 'text-gray-400'}`} />
                        <h3 className={`font-bold ${newPoll.type === 'decision' ? 'text-orange-700 dark:text-orange-400' : 'text-gray-600 dark:text-gray-400'}`}>Decision</h3>
                        <p className="text-xs text-gray-500 mt-1">Strategic choice with context</p>
                    </button>
                </div>

                {/* Question */}
                <div>
                  <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-3 uppercase tracking-wider">
                    {newPoll.type === 'decision' ? 'Decision Title' : 'Poll Question'}
                  </label>
                  <input
                    type="text"
                    value={newPoll.question}
                    onChange={e => setNewPoll({...newPoll, question: e.target.value})}
                    placeholder={newPoll.type === 'decision' ? "What decision needs to be made?" : "What do you want to ask?"}
                    className="w-full p-4 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500/50 transition-all font-bold text-lg dark:text-white"
                  />
                </div>

                {/* Description for Decisions */}
                {newPoll.type === 'decision' && (
                    <div>
                    <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-3 uppercase tracking-wider">
                        Context / Description
                    </label>
                    <textarea
                        value={newPoll.description}
                        onChange={e => setNewPoll({...newPoll, description: e.target.value})}
                        placeholder="Why is this decision being made? Add context..."
                        className="w-full p-4 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500/50 transition-all text-sm dark:text-white min-h-[100px]"
                    />
                    </div>
                )}

                {/* Options */}
                <div>
                  <div className="flex justify-between items-center mb-4">
                    <label className="text-sm font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                      Options
                    </label>
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest bg-gray-100 dark:bg-white/5 px-2 py-1 rounded">
                      {newPoll.options.length} / 10
                    </span>
                  </div>
                  <div className="space-y-3">
                    {newPoll.options.map((option, index) => (
                      <div key={index} className="flex gap-3">
                        <div className="flex-1 relative">
                          <input
                            type="text"
                            value={option}
                            onChange={e => handleOptionChange(index, e.target.value)}
                            placeholder={`Option ${index + 1}`}
                            className="w-full p-3 pl-10 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl outline-none focus:border-blue-500 transition-all text-sm dark:text-white"
                          />
                          <div className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 bg-gray-200 dark:bg-white/10 rounded-full flex items-center justify-center text-[10px] font-bold text-gray-500">
                            {index + 1}
                          </div>
                        </div>
                        {newPoll.options.length > 2 && (
                          <button
                            onClick={() => handleRemoveOption(index)}
                            className="p-3 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-xl transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ))}
                    {newPoll.options.length < 10 && (
                      <button
                        onClick={handleAddOption}
                        className="w-full py-3 border-2 border-dashed border-gray-200 dark:border-white/10 rounded-xl text-gray-400 font-bold text-sm hover:border-blue-500/30 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-500/5 transition-all flex items-center justify-center gap-2"
                      >
                        <Plus className="w-4 h-4" />
                        Add Option
                      </button>
                    )}
                  </div>
                </div>

                {/* Advanced Settings */}
                <div className="space-y-4">
                    <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                      Settings
                    </label>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                         {/* Multi Vote */}
                        <label className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${newPoll.settings.allowMultiple ? 'bg-blue-50 border-blue-200 dark:bg-blue-500/10 dark:border-blue-500/30' : 'bg-gray-50 border-gray-200 dark:bg-white/5 dark:border-white/10'}`}>
                            <input 
                                type="checkbox" 
                                className="hidden"
                                checked={newPoll.settings.allowMultiple}
                                onChange={e => setNewPoll({...newPoll, settings: {...newPoll.settings, allowMultiple: e.target.checked}})}
                            />
                            <div className={`w-5 h-5 rounded-md flex items-center justify-center border ${newPoll.settings.allowMultiple ? 'bg-blue-500 border-blue-500 text-white' : 'border-gray-300 dark:border-white/20'}`}>
                                {newPoll.settings.allowMultiple && <Check className="w-3 h-3" />}
                            </div>
                            <div>
                                <span className="block text-sm font-bold text-gray-900 dark:text-white">Allow Multiple</span>
                            </div>
                        </label>

                        {/* Weighted Vote */}
                        <label className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${newPoll.settings.weighted ? 'bg-purple-50 border-purple-200 dark:bg-purple-500/10 dark:border-purple-500/30' : 'bg-gray-50 border-gray-200 dark:bg-white/5 dark:border-white/10'}`}>
                            <input 
                                type="checkbox" 
                                className="hidden"
                                checked={newPoll.settings.weighted}
                                onChange={e => setNewPoll({...newPoll, settings: {...newPoll.settings, weighted: e.target.checked}})}
                            />
                            <div className={`w-5 h-5 rounded-md flex items-center justify-center border ${newPoll.settings.weighted ? 'bg-purple-500 border-purple-500 text-white' : 'border-gray-300 dark:border-white/20'}`}>
                                {newPoll.settings.weighted && <Check className="w-3 h-3" />}
                            </div>
                            <div>
                                <span className="block text-sm font-bold text-gray-900 dark:text-white">Weighted Voting</span>
                            </div>
                        </label>

                         {/* Anonymous Vote */}
                        <label className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${newPoll.settings.anonymous ? 'bg-gray-200 border-gray-300 dark:bg-gray-700 dark:border-gray-600' : 'bg-gray-50 border-gray-200 dark:bg-white/5 dark:border-white/10'}`}>
                            <input 
                                type="checkbox" 
                                className="hidden"
                                checked={newPoll.settings.anonymous}
                                onChange={e => setNewPoll({...newPoll, settings: {...newPoll.settings, anonymous: e.target.checked}})}
                            />
                            <div className={`w-5 h-5 rounded-md flex items-center justify-center border ${newPoll.settings.anonymous ? 'bg-gray-800 border-gray-800 text-white' : 'border-gray-300 dark:border-white/20'}`}>
                                {newPoll.settings.anonymous && <Check className="w-3 h-3" />}
                            </div>
                            <div>
                                <span className="block text-sm font-bold text-gray-900 dark:text-white">Anonymous</span>
                            </div>
                        </label>

                         {/* Verified Only */}
                         <label className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${newPoll.settings.verifiedOnly ? 'bg-green-50 border-green-200 dark:bg-green-500/10 dark:border-green-500/30' : 'bg-gray-50 border-gray-200 dark:bg-white/5 dark:border-white/10'}`}>
                            <input 
                                type="checkbox" 
                                className="hidden"
                                checked={newPoll.settings.verifiedOnly}
                                onChange={e => setNewPoll({...newPoll, settings: {...newPoll.settings, verifiedOnly: e.target.checked}})}
                            />
                            <div className={`w-5 h-5 rounded-md flex items-center justify-center border ${newPoll.settings.verifiedOnly ? 'bg-green-500 border-green-500 text-white' : 'border-gray-300 dark:border-white/20'}`}>
                                {newPoll.settings.verifiedOnly && <Check className="w-3 h-3" />}
                            </div>
                            <div>
                                <span className="block text-sm font-bold text-gray-900 dark:text-white">Verified Only</span>
                            </div>
                        </label>
                    </div>
                </div>

                {/* Automation (Teaser) */}
                 <div>
                  <div className="flex justify-between items-center mb-4">
                    <label className="text-sm font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider flex items-center gap-2">
                      <Zap className="w-4 h-4 text-yellow-500" />
                      Automation
                    </label>
                  </div>
                  <div className="bg-gray-50 dark:bg-white/5 p-4 rounded-2xl border border-gray-200 dark:border-white/10">
                      <label className="flex items-center gap-3 cursor-pointer">
                          <input 
                                type="checkbox"
                                checked={newPoll.settings.automation.enabled}
                                onChange={e => setNewPoll({
                                    ...newPoll, 
                                    settings: {
                                        ...newPoll.settings, 
                                        automation: {
                                            ...newPoll.settings.automation, 
                                            enabled: e.target.checked,
                                            action: e.target.checked ? 'announcement' : 'none'
                                        }
                                    }
                                })}
                                className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                          />
                          <span className="text-sm font-medium text-gray-900 dark:text-white">Announce winner automatically</span>
                      </label>
                      {newPoll.settings.automation.enabled && (
                          <div className="mt-3 text-xs text-gray-500 pl-7">
                              When the poll ends, the winning option will be announced in the same channel.
                          </div>
                      )}
                  </div>
                </div>

                {/* Recurrence */}
                <div>
                  <div className="flex justify-between items-center mb-4">
                    <label className="text-sm font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider flex items-center gap-2">
                      <RefreshCw className="w-4 h-4 text-blue-500" />
                      Recurrence
                    </label>
                  </div>
                  <div className="bg-gray-50 dark:bg-white/5 p-4 rounded-2xl border border-gray-200 dark:border-white/10 space-y-4">
                      <label className="flex items-center gap-3 cursor-pointer">
                          <input 
                                type="checkbox"
                                checked={newPoll.settings.recurrence.enabled}
                                onChange={e => setNewPoll({
                                    ...newPoll, 
                                    settings: {
                                        ...newPoll.settings, 
                                        recurrence: {
                                            ...newPoll.settings.recurrence, 
                                            enabled: e.target.checked
                                        }
                                    }
                                })}
                                className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                          />
                          <span className="text-sm font-medium text-gray-900 dark:text-white">Repeat this poll</span>
                      </label>
                      
                      {newPoll.settings.recurrence.enabled && (
                        <div className="grid grid-cols-3 gap-2 pl-7">
                            {['daily', 'weekly', 'monthly'].map((freq) => (
                                <button
                                    key={freq}
                                    onClick={() => setNewPoll({
                                        ...newPoll,
                                        settings: {
                                            ...newPoll.settings,
                                            recurrence: {
                                                ...newPoll.settings.recurrence,
                                                frequency: freq
                                            }
                                        }
                                    })}
                                    className={`px-3 py-2 rounded-lg text-xs font-bold capitalize transition-all ${
                                        newPoll.settings.recurrence.frequency === freq
                                        ? 'bg-blue-600 text-white'
                                        : 'bg-white dark:bg-white/10 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-white/20'
                                    }`}
                                >
                                    {freq}
                                </button>
                            ))}
                        </div>
                      )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Channel Selection */}
                  <div>
                    <CustomSelect
                      label="Post in Channel"
                      value={newPoll.channelId}
                      options={channels.map(c => ({ label: `# ${c.name}`, value: c.id }))}
                      onChange={val => setNewPoll({...newPoll, channelId: val})}
                      isOpen={activeDropdown === 'channel'}
                      onToggle={() => setActiveDropdown(activeDropdown === 'channel' ? null : 'channel')}
                      placeholder="Select channel"
                      icon={Hash}
                    />
                  </div>

                  {/* Duration Selection */}
                  <div>
                    <CustomSelect
                      label="Duration"
                      value={newPoll.duration}
                      options={durationOptions}
                      onChange={val => setNewPoll({...newPoll, duration: val})}
                      isOpen={activeDropdown === 'duration'}
                      onToggle={() => setActiveDropdown(activeDropdown === 'duration' ? null : 'duration')}
                      placeholder="Select duration"
                      icon={Clock}
                    />
                  </div>
                </div>
              </div>

              <div className="p-8 border-t border-gray-100 dark:border-white/5 flex gap-4 bg-gray-50/50 dark:bg-white/5 shrink-0">
                <button
                  onClick={() => setShowModal(false)}
                  className="flex-1 px-6 py-4 rounded-2xl font-bold text-gray-500 hover:bg-gray-100 dark:hover:bg-white/5 transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreate}
                  disabled={!newPoll.question || newPoll.options.some(o => !o) || !newPoll.channelId}
                  className="flex-1 px-6 py-4 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-2xl font-bold shadow-lg shadow-blue-500/25 transition-all flex items-center justify-center gap-2"
                >
                  <Send className="w-5 h-5" />
                  Launch {newPoll.type === 'decision' ? 'Decision' : 'Poll'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </DashboardLayout>
  );
}
