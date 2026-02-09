import { useEffect, useState, useCallback } from 'react';
import Head from 'next/head';
import DashboardLayout from '@/components/DashboardLayout';
import LoadingScreen from '@/components/LoadingScreen';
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
  RefreshCw
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { fetchGuildChannels, fetchPolls, createPoll, deletePoll } from '@/utils/api';
import { toast } from 'react-hot-toast';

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
  const [polls, setPolls] = useState<any[]>([]);
  const [channels, setChannels] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  
  const [newPoll, setNewPoll] = useState({
    question: '',
    options: ['', ''],
    channelId: '',
    allowMultiple: false,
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

  const loadData = useCallback(async (isBackground = false) => {
    const savedGuildId = localStorage.getItem('onne_selected_guild');
    if (!savedGuildId) return;

    if (!isBackground) setLoading(true);
    try {
      const [pollsData, channelsData] = await Promise.all([
        fetchPolls(savedGuildId),
        fetchGuildChannels(savedGuildId)
      ]);
      
      setPolls(pollsData);
      setChannels(channelsData);
    } catch (error) {
      console.error('Error loading polls data:', error);
      if (!isBackground) toast.error('Failed to load polls');
    } finally {
      if (!isBackground) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    const handleGuildChange = () => loadData();
    window.addEventListener('guildChanged', handleGuildChange);
    
    // Live updates: Poll every 10 seconds
    const interval = setInterval(() => {
      if (!showModal) {
        loadData(true);
      }
    }, 10000);

    return () => {
      window.removeEventListener('guildChanged', handleGuildChange);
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
    const savedGuildId = localStorage.getItem('onne_selected_guild');
    if (!savedGuildId) return;

    try {
      await createPoll(savedGuildId, newPoll);
      toast.success('Poll created successfully!');
      setShowModal(false);
      setNewPoll({
        question: '',
        options: ['', ''],
        channelId: '',
        allowMultiple: false,
        duration: '24h'
      });
      loadData();
    } catch (error) {
      console.error('Error creating poll:', error);
      toast.error('Failed to create poll');
    }
  };

  const handleDelete = async (id: string) => {
    const savedGuildId = localStorage.getItem('onne_selected_guild');
    if (!savedGuildId) return;
    if (!window.confirm('Are you sure you want to delete this poll?')) return;
    
    try {
      await deletePoll(savedGuildId, id);
      toast.success('Poll deleted');
      loadData();
    } catch (error) {
      console.error('Error deleting poll:', error);
      toast.error('Failed to delete poll');
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <LoadingScreen message="Loading polls..." />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <Head>
        <title>Polls | ONNE Dashboard</title>
      </Head>

      <div className="max-w-7xl mx-auto space-y-8">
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
              Engage your community with interactive real-time polls
            </p>
          </motion.div>

          <div className="flex items-center gap-3">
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
              onClick={() => setShowModal(true)}
              className="flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-bold shadow-lg shadow-blue-500/25 transition-all"
            >
              <Plus className="w-5 h-5" />
              Create New Poll
            </motion.button>
          </div>
        </div>

        {/* Polls Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          {polls.map((poll, index) => {
            const isEnded = new Date(poll.endsAt) < new Date() || poll.status === 'ended';
            const isActive = !isEnded;
            const highestVotes = Math.max(...poll.options.map((o: any) => o.votes));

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
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${isActive ? 'bg-blue-500/10 text-blue-500' : 'bg-gray-200 dark:bg-white/10 text-gray-400'}`}>
                      <PieChart className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full border ${isActive ? 'bg-green-500/10 text-green-500 border-green-500/20' : 'bg-gray-200 dark:bg-white/10 text-gray-500 border-transparent'}`}>
                          {isActive ? 'Active' : 'Ended'}
                        </span>
                        {poll.allowMultiple && (
                          <span className="text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full border border-blue-200 dark:border-blue-900/30 text-blue-500 bg-blue-50 dark:bg-blue-500/10">
                            Multi-Vote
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

                <h3 className="text-2xl font-black text-gray-900 dark:text-white mb-8 leading-tight">
                  {poll.question}
                </h3>

                <div className="space-y-5">
                  {poll.options.map((option: any, i: number) => {
                    const percentage = poll.totalVotes > 0 ? (option.votes / poll.totalVotes) * 100 : 0;
                    const isWinner = option.votes === highestVotes && poll.totalVotes > 0;
                    
                    return (
                      <div key={i} className="relative group/option">
                        <div className="flex justify-between text-sm font-bold mb-2.5">
                          <span className={`flex items-center gap-2 ${isWinner ? 'text-blue-600 dark:text-blue-400' : 'text-gray-700 dark:text-gray-300'}`}>
                            {option.text}
                            {isWinner && <Check className="w-4 h-4" />}
                          </span>
                          <span className={isWinner ? 'text-blue-600 dark:text-blue-400' : 'text-gray-500'}>
                            {Math.round(percentage)}%
                          </span>
                        </div>
                        <div className="h-4 w-full bg-gray-100 dark:bg-black/20 rounded-full overflow-hidden p-1">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${percentage}%` }}
                            transition={{ duration: 1, ease: "easeOut" }}
                            className={`h-full rounded-full shadow-lg ${isWinner ? 'bg-gradient-to-r from-blue-500 to-indigo-600 shadow-blue-500/30' : 'bg-gray-300 dark:bg-gray-600'}`}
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

          {polls.length === 0 && !loading && (
            <div className="col-span-full py-20 text-center glass rounded-[3rem] border-2 border-dashed border-gray-200 dark:border-white/10">
              <div className="w-20 h-20 bg-blue-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
                <BarChart2 className="w-10 h-10 text-blue-500" />
              </div>
              <h3 className="text-2xl font-black text-gray-900 dark:text-white mb-2">No Polls Active</h3>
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
              className="relative w-full max-w-2xl bg-white dark:bg-[#0f172a] rounded-[2.5rem] shadow-2xl border border-gray-200 dark:border-white/10 overflow-hidden"
            >
              <div className="p-5 sm:p-8 border-b border-gray-100 dark:border-white/5 flex justify-between items-center">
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

              <div className="p-5 sm:p-8 max-h-[70vh] overflow-y-auto custom-scrollbar space-y-8">
                {/* Question */}
                <div>
                  <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-3 uppercase tracking-wider">
                    Poll Question
                  </label>
                  <input
                    type="text"
                    value={newPoll.question}
                    onChange={e => setNewPoll({...newPoll, question: e.target.value})}
                    placeholder="What do you want to ask?"
                    className="w-full p-4 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500/50 transition-all font-bold text-lg dark:text-white"
                  />
                </div>

                {/* Options */}
                <div>
                  <div className="flex justify-between items-center mb-4">
                    <label className="text-sm font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                      Poll Options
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
                            className="w-full p-4 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500/50 transition-all font-medium dark:text-white"
                          />
                        </div>
                        {newPoll.options.length > 2 && (
                          <button
                            onClick={() => handleRemoveOption(index)}
                            className="p-4 text-gray-400 hover:text-red-500 hover:bg-red-500/10 rounded-2xl transition-all"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        )}
                      </div>
                    ))}
                    {newPoll.options.length < 10 && (
                      <button
                        onClick={handleAddOption}
                        className="w-full p-4 border-2 border-dashed border-gray-200 dark:border-white/10 rounded-2xl text-gray-500 font-bold hover:border-blue-500/50 hover:text-blue-500 transition-all flex items-center justify-center gap-2"
                      >
                        <Plus className="w-5 h-5" />
                        Add Another Option
                      </button>
                    )}
                  </div>
                </div>

                {/* Settings Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="md:col-span-2 bg-gray-50 dark:bg-white/5 p-4 rounded-2xl flex items-center justify-between border border-gray-200 dark:border-white/10">
                    <div className="flex items-center gap-3">
                       <div className={`p-2 rounded-xl ${newPoll.allowMultiple ? 'bg-blue-500/20 text-blue-500' : 'bg-gray-200 dark:bg-white/10 text-gray-400'}`}>
                         <Check className="w-5 h-5" />
                       </div>
                       <div>
                         <h4 className="font-bold text-gray-900 dark:text-white">Allow Multiple Votes</h4>
                         <p className="text-xs text-gray-500">Users can select more than one option</p>
                       </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input 
                        type="checkbox" 
                        className="sr-only peer"
                        checked={newPoll.allowMultiple}
                        onChange={e => setNewPoll({...newPoll, allowMultiple: e.target.checked})}
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                    </label>
                  </div>

                  {/* Channel Selection */}
                  <CustomSelect
                    label="Post to Channel"
                    value={newPoll.channelId}
                    options={channels.map(c => ({ label: `# ${c.name}`, value: c.id }))}
                    onChange={val => setNewPoll({...newPoll, channelId: val})}
                    isOpen={activeDropdown === 'channel'}
                    onToggle={() => setActiveDropdown(activeDropdown === 'channel' ? null : 'channel')}
                    placeholder="Select a channel"
                    icon={Hash}
                  />

                  {/* Duration Selection */}
                  <CustomSelect
                    label="Poll Duration"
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

              <div className="p-8 border-t border-gray-100 dark:border-white/5 flex gap-4 bg-gray-50/50 dark:bg-white/5">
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
                  Launch Poll
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </DashboardLayout>
  );
}