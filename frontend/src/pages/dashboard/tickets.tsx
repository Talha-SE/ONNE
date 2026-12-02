import { useEffect, useState, useCallback } from 'react';
import Head from 'next/head';
import DashboardLayout from '@/components/DashboardLayout';
import LoadingScreen from '@/components/LoadingScreen';
import FeatureGateOverlay from '@/components/FeatureGateOverlay';
import { 
  Ticket, 
  Plus, 
  Trash2, 
  Settings, 
  Hash, 
  Users, 
  X,
  Layout,
  MousePointer,
  Clock,
  MessageCircle,
  AlertCircle,
  BookOpen,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { fetchTicketPanels, createTicketPanel, deleteTicketPanel, fetchGuildChannels, fetchGuildRoles, fetchActiveTickets, closeTicket } from '@/utils/api';
import { useFeatureGate } from '@/hooks/useFeatureGate';
import { toast } from 'react-hot-toast';

export default function Tickets() {
  const [selectedGuildId, setSelectedGuildId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'panels' | 'tickets'>('panels');
  const [panels, setPanels] = useState<any[]>([]);
  const [activeTickets, setActiveTickets] = useState<any[]>([]);
  const [textChannels, setTextChannels] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [tutorialEnabled, setTutorialEnabled] = useState(false);
  const [tutorialExpanded, setTutorialExpanded] = useState(true);
  const [trialLoading, setTrialLoading] = useState(false);
  const { loading: gateLoading, access, startTrial, refresh: refreshGate } = useFeatureGate('tickets', selectedGuildId);
  const isLocked = !!access && !access.allowed;
  
  const [newPanel, setNewPanel] = useState({
    name: '',
    channelId: '',
    embedTitle: 'Open a Ticket',
    embedDescription: 'Click the button below to open a support ticket.',
    embedColor: '#5865F2',
    buttonText: 'Open Ticket',
    buttonEmoji: '🎫',
    buttonStyle: 'Primary',
    supportRoleId: '',
    ticketCategory: '',
    namingScheme: 'ticket-{username}',
    welcomeMessage: 'Hello {user}, a staff member will be with you shortly.'
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const syncSelectedGuild = () => {
      setSelectedGuildId(localStorage.getItem('saya_selected_guild'));
    };

    const syncTutorial = () => {
      setTutorialEnabled(localStorage.getItem('saya_tutorial_enabled') === 'true');
    };
    syncSelectedGuild();
    syncTutorial();
    window.addEventListener('guildChanged', syncSelectedGuild);
    window.addEventListener('tutorialModeChanged', syncTutorial);
    return () => {
      window.removeEventListener('guildChanged', syncSelectedGuild);
      window.removeEventListener('tutorialModeChanged', syncTutorial);
    };
  }, []);

  const loadData = useCallback(async () => {
    if (!selectedGuildId) return;
    if (access && !access.allowed) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      const [panelsData, channelsData, rolesData, ticketsData] = await Promise.all([
        fetchTicketPanels(selectedGuildId),
        fetchGuildChannels(selectedGuildId),
        fetchGuildRoles(selectedGuildId),
        fetchActiveTickets(selectedGuildId)
      ]);
      setPanels(panelsData);
      setActiveTickets(ticketsData);
      setTextChannels(channelsData.filter((c: any) => c.type === 0 || c.type === 5)); // Text + announcement channels
      setCategories(channelsData.filter((c: any) => c.type === 4)); // Categories
      setRoles(rolesData);
    } catch (error: any) {
      if (error?.response?.data?.code !== 'FEATURE_LOCKED') {
        console.error('Error loading data:', error);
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

  const handleCreate = async () => {
    const savedGuildId = localStorage.getItem('saya_selected_guild');
    if (!savedGuildId) return;

    if (!newPanel.name.trim() || !newPanel.channelId) {
      toast.error('Please enter a panel name and select a channel.');
      return;
    }

    try {
      setSubmitting(true);
      await createTicketPanel(savedGuildId, newPanel);
      toast.success('Ticket panel created and posted to Discord!');
      setShowModal(false);
      setNewPanel({
        name: '',
        channelId: '',
        embedTitle: 'Open a Ticket',
        embedDescription: 'Click the button below to open a support ticket.',
        embedColor: '#5865F2',
        buttonText: 'Open Ticket',
        buttonEmoji: '🎫',
        buttonStyle: 'Primary',
        supportRoleId: '',
        ticketCategory: '',
        namingScheme: 'ticket-{username}',
        welcomeMessage: 'Hello {user}, a staff member will be with you shortly.'
      });
      await loadData();
    } catch (error: any) {
      console.error('Error creating panel:', error);
      toast.error(error?.response?.data?.error || 'Failed to create ticket panel');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (panelId: string) => {
    const savedGuildId = localStorage.getItem('saya_selected_guild');
    if (!savedGuildId) return;

    if (!confirm('Are you sure you want to delete this ticket panel? This will also remove the panel message in Discord.')) return;

    try {
      setSubmitting(true);
      await deleteTicketPanel(savedGuildId, panelId);
      toast.success('Ticket panel deleted');
      await loadData();
    } catch (error: any) {
      console.error('Error deleting panel:', error);
      toast.error(error?.response?.data?.error || 'Failed to delete ticket panel');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseTicket = async (ticketId: string) => {
    const savedGuildId = localStorage.getItem('saya_selected_guild');
    if (!savedGuildId) return;
    if (!confirm('Force close this ticket? This will delete the private ticket channel in Discord.')) return;

    try {
      setSubmitting(true);
      await closeTicket(savedGuildId, ticketId);
      toast.success('Ticket closed');
      await loadData();
    } catch (error: any) {
      console.error('Error closing ticket:', error);
      toast.error(error?.response?.data?.error || 'Failed to close ticket');
    } finally {
      setSubmitting(false);
    }
  };

  if ((loading && !showModal) || gateLoading) {
    return (
      <DashboardLayout>
        <LoadingScreen />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <Head>
        <title>Tickets | Saya Dashboard</title>
      </Head>

      <div className="relative max-w-7xl mx-auto">
      <div className={`p-6 space-y-8 ${isLocked ? 'pointer-events-none select-none opacity-90' : ''}`}>
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black text-gray-900 dark:text-white flex items-center gap-3">
              <Ticket className="w-8 h-8 text-blue-500" />
              Ticket System
            </h1>
            <p className="text-gray-500 dark:text-gray-400 mt-1">
              Create panels and manage active support tickets.
            </p>
          </div>
          {activeTab === 'panels' && (
            <button
              onClick={() => setShowModal(true)}
              className="flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20"
            >
              <Plus className="w-5 h-5" />
              New Ticket Panel
            </button>
          )}
        </div>

        {/* Tutorial Banner */}
        {(tutorialEnabled || panels.length === 0) && (
          <div className="bg-blue-500/10 border border-blue-500/20 rounded-2xl p-4">
            <button
              type="button"
              onClick={() => setTutorialExpanded(v => !v)}
              className="w-full flex items-center justify-between text-left"
            >
              <div className="flex items-center gap-2.5">
                <BookOpen className="w-4 h-4 text-blue-500 shrink-0" />
                <span className="text-sm font-bold text-gray-900 dark:text-white">
                  Quick Guide — How Ticket Panels Work
                </span>
              </div>
              {tutorialExpanded ? (
                <ChevronUp className="w-4 h-4 text-gray-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-gray-400" />
              )}
            </button>
            {tutorialExpanded && (
              <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-gray-600 dark:text-gray-300">
                <div className="bg-white/60 dark:bg-gray-900/40 rounded-xl p-3 border border-gray-200/60 dark:border-gray-700/60">
                  <span className="font-bold text-blue-600 dark:text-blue-400 block mb-1">1. Create &amp; Post Panel</span>
                  Pick a channel, customize the embed &amp; button, and click <strong>Create Panel</strong>. Saya posts it directly in Discord.
                </div>
                <div className="bg-white/60 dark:bg-gray-900/40 rounded-xl p-3 border border-gray-200/60 dark:border-gray-700/60">
                  <span className="font-bold text-blue-600 dark:text-blue-400 block mb-1">2. Private Support Rooms</span>
                  Clicking the button creates a private channel visible only to the member and your Support Role.
                </div>
                <div className="bg-white/60 dark:bg-gray-900/40 rounded-xl p-3 border border-gray-200/60 dark:border-gray-700/60">
                  <span className="font-bold text-blue-600 dark:text-blue-400 block mb-1">3. Persistent &amp; Lightweight</span>
                  Panels and Close buttons keep working after bot restarts. Only ticket metadata is stored—never chat messages.
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-2 border-b border-gray-200 dark:border-gray-700">
          <button
            onClick={() => setActiveTab('panels')}
            className={`px-6 py-3 font-medium text-sm rounded-t-xl transition-colors relative ${
              activeTab === 'panels' 
                ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/10' 
                : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
            }`}
          >
            Ticket Panels
            {activeTab === 'panels' && (
              <motion.div layoutId="activeTab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600" />
            )}
          </button>
          <button
            onClick={() => setActiveTab('tickets')}
            className={`px-6 py-3 font-medium text-sm rounded-t-xl transition-colors relative ${
              activeTab === 'tickets' 
                ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/10' 
                : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
            }`}
          >
            Active Tickets
            <span className="ml-2 px-2 py-0.5 text-xs bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-full">
              {activeTickets.length}
            </span>
            {activeTab === 'tickets' && (
              <motion.div layoutId="activeTab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600" />
            )}
          </button>
        </div>

        {activeTab === 'panels' ? (
          /* Panels Grid */
          panels.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 bg-white dark:bg-gray-800/50 rounded-3xl border border-dashed border-gray-300 dark:border-gray-700">
              <div className="w-20 h-20 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mb-6">
                <Ticket className="w-10 h-10 text-blue-500" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">No Ticket Panels</h3>
              <p className="text-gray-500 dark:text-gray-400 text-center max-w-md mb-8">
                Create your first ticket panel to allow members to open support tickets directly from a channel.
              </p>
              <button
                onClick={() => setShowModal(true)}
                className="px-6 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl font-semibold hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                Create Panel
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {panels.map((panel) => (
                <motion.div
                  key={panel._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-100 dark:border-gray-700 shadow-sm hover:shadow-md transition-all group"
                >
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-lg font-bold text-gray-900 dark:text-white">{panel.name}</h3>
                      <div className="flex items-center gap-2 text-xs text-gray-500 mt-1">
                        <Hash className="w-3 h-3" />
                        {textChannels.find(c => c.id === panel.channelId)?.name || panel.channelId}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleDelete(panel._id)}
                        className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Preview Mini */}
                  <div className="bg-[#36393f] p-4 rounded-lg mb-4 text-sm font-sans">
                    <div className="flex gap-3">
                      <img src="/Sayalogo.png" alt="Saya" className="w-10 h-10 rounded-full object-cover shrink-0" />
                      <div className="flex-1">
                        <div className="flex items-baseline gap-2">
                           <span className="font-semibold text-white">Saya</span>
                           <span className="px-1.5 py-0.5 text-[10px] font-bold bg-[#5865f2] text-white rounded">APP</span>
                        </div>
                        <div className="mt-1 bg-[#2f3136] rounded border-l-4 p-3" style={{ borderLeftColor: panel.embedColor }}>
                          <div className="font-bold text-white mb-1">{panel.embedTitle}</div>
                          <div className="text-gray-300 text-xs whitespace-pre-wrap">{panel.embedDescription}</div>
                        </div>
                        <div className="mt-2">
                           <button className={`px-3 py-1.5 rounded text-white text-xs font-medium flex items-center gap-1.5 transition-opacity hover:opacity-80
                             ${panel.buttonStyle === 'Secondary' ? 'bg-[#4f545c]' : 
                               panel.buttonStyle === 'Success' ? 'bg-[#3ba55c]' : 
                               panel.buttonStyle === 'Danger' ? 'bg-[#ed4245]' : 
                               'bg-[#5865f2]'}`}
                           >
                              <span>{panel.buttonEmoji}</span>
                              {panel.buttonText}
                           </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-xs text-gray-500 border-t border-gray-100 dark:border-gray-700 pt-4">
                    <div className="flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5" />
                      {panel.supportRoleId ? (
                        roles.find(r => r.id === panel.supportRoleId)?.name || 'Role ID: ' + panel.supportRoleId
                      ) : (
                        'No Support Role'
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )
        ) : (
          /* Active Tickets List */
          activeTickets.length === 0 ? (
             <div className="flex flex-col items-center justify-center py-20 bg-white dark:bg-gray-800/50 rounded-3xl border border-dashed border-gray-300 dark:border-gray-700">
               <div className="w-20 h-20 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mb-6">
                 <MessageCircle className="w-10 h-10 text-green-500" />
               </div>
               <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">No Active Tickets</h3>
               <p className="text-gray-500 dark:text-gray-400 text-center max-w-md">
                 There are currently no open tickets in your server.
               </p>
             </div>
          ) : (
            <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 dark:bg-gray-900/50 border-b border-gray-200 dark:border-gray-700">
                    <tr>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Opened By</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Channel</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Created At</th>
                      <th className="px-6 py-4 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                    {activeTickets.map((ticket) => (
                      <tr key={ticket._id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap">
                           <div className="flex items-center gap-3">
                             <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center text-blue-600 dark:text-blue-400 font-bold text-xs">
                               <Users className="w-4 h-4" />
                             </div>
                             <div className="text-sm font-medium text-gray-900 dark:text-white">
                               <span className="font-mono text-xs text-gray-500">{ticket.openerId}</span>
                             </div>
                           </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                           <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                             <Hash className="w-4 h-4 text-gray-400" />
                             <span>{ticket.channelName || ticket.channelId}</span>
                           </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                           <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                             <Clock className="w-4 h-4" />
                             {new Date(ticket.createdAt).toLocaleString()}
                           </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right">
                           <button 
                             onClick={() => handleCloseTicket(ticket._id)}
                             disabled={submitting}
                             className="inline-flex items-center gap-1.5 text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 font-medium text-sm disabled:opacity-50"
                           >
                             <AlertCircle className="w-4 h-4" />
                             Close Ticket
                           </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )
        )}

        {/* Create Modal */}
        <AnimatePresence>
          {showModal && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-4xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col md:flex-row"
              >
                {/* Form Side */}
                <div className="flex-1 flex flex-col max-h-[90vh] overflow-hidden">
                  <div className="p-6 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center bg-gray-50 dark:bg-gray-900/50">
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                      <Settings className="w-5 h-5 text-blue-500" />
                      Configure Panel
                    </h3>
                    <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600">
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                  
                  <div className="p-6 space-y-6 overflow-y-auto custom-scrollbar">
                    {/* Basic Info */}
                    <div className="space-y-4">
                      <h4 className="text-xs font-bold uppercase text-gray-500 tracking-wider">General</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium mb-1 dark:text-gray-300">Panel Name</label>
                          <input
                            type="text"
                            value={newPanel.name}
                            onChange={e => setNewPanel({...newPanel, name: e.target.value})}
                            className="w-full px-3 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
                            placeholder="e.g. Support Tickets"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-1 dark:text-gray-300">Channel</label>
                          <select
                            value={newPanel.channelId}
                            onChange={e => setNewPanel({...newPanel, channelId: e.target.value})}
                            className="w-full px-3 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
                          >
                            <option value="">Select Channel...</option>
                            {textChannels.map(c => (
                              <option key={c.id} value={c.id}>#{c.name}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* Embed Settings */}
                    <div className="space-y-4">
                      <h4 className="text-xs font-bold uppercase text-gray-500 tracking-wider flex items-center gap-2">
                        <Layout className="w-3 h-3" /> Embed Appearance
                      </h4>
                      <div>
                        <label className="block text-sm font-medium mb-1 dark:text-gray-300">Title</label>
                        <input
                          type="text"
                          value={newPanel.embedTitle}
                          onChange={e => setNewPanel({...newPanel, embedTitle: e.target.value})}
                          className="w-full px-3 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1 dark:text-gray-300">Description</label>
                        <textarea
                          value={newPanel.embedDescription}
                          onChange={e => setNewPanel({...newPanel, embedDescription: e.target.value})}
                          className="w-full px-3 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 dark:text-white min-h-[80px]"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1 dark:text-gray-300">Color</label>
                        <div className="flex gap-2">
                          <input
                            type="color"
                            value={newPanel.embedColor}
                            onChange={e => setNewPanel({...newPanel, embedColor: e.target.value})}
                            className="h-10 w-20 rounded cursor-pointer"
                          />
                          <input
                            type="text"
                            value={newPanel.embedColor}
                            onChange={e => setNewPanel({...newPanel, embedColor: e.target.value})}
                            className="flex-1 px-3 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl outline-none dark:text-white font-mono uppercase"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Button Settings */}
                    <div className="space-y-4">
                      <h4 className="text-xs font-bold uppercase text-gray-500 tracking-wider flex items-center gap-2">
                        <MousePointer className="w-3 h-3" /> Button Style
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium mb-1 dark:text-gray-300">Button Text</label>
                          <input
                            type="text"
                            value={newPanel.buttonText}
                            onChange={e => setNewPanel({...newPanel, buttonText: e.target.value})}
                            className="w-full px-3 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-1 dark:text-gray-300">Emoji</label>
                          <input
                            type="text"
                            value={newPanel.buttonEmoji}
                            onChange={e => setNewPanel({...newPanel, buttonEmoji: e.target.value})}
                            className="w-full px-3 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 dark:text-white text-center"
                          />
                        </div>
                        <div className="col-span-2">
                          <label className="block text-sm font-medium mb-1 dark:text-gray-300">Style</label>
                          <div className="flex gap-2">
                            {['Primary', 'Secondary', 'Success', 'Danger'].map(style => (
                              <button
                                key={style}
                                onClick={() => setNewPanel({...newPanel, buttonStyle: style})}
                                className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
                                  newPanel.buttonStyle === style 
                                    ? 'ring-2 ring-offset-2 ring-blue-500 dark:ring-offset-gray-800' 
                                    : 'opacity-50 hover:opacity-100'
                                } ${
                                  style === 'Primary' ? 'bg-[#5865f2] text-white' :
                                  style === 'Secondary' ? 'bg-[#4f545c] text-white' :
                                  style === 'Success' ? 'bg-[#3ba55c] text-white' :
                                  'bg-[#ed4245] text-white'
                                }`}
                              >
                                {style}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Logic Settings */}
                    <div className="space-y-4">
                      <h4 className="text-xs font-bold uppercase text-gray-500 tracking-wider flex items-center gap-2">
                        <Settings className="w-3 h-3" /> Ticket Logic
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium mb-1 dark:text-gray-300">Ticket Category</label>
                          <select
                            value={newPanel.ticketCategory}
                            onChange={e => setNewPanel({...newPanel, ticketCategory: e.target.value})}
                            className="w-full px-3 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
                          >
                            <option value="">None (Top Level)</option>
                            {categories.map(c => (
                              <option key={c.id} value={c.id}>{c.name}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-1 dark:text-gray-300">Naming Scheme</label>
                          <input
                            type="text"
                            value={newPanel.namingScheme}
                            onChange={e => setNewPanel({...newPanel, namingScheme: e.target.value})}
                            className="w-full px-3 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
                            placeholder="ticket-{username}"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1 dark:text-gray-300">Support Role (Staff)</label>
                        <select
                          value={newPanel.supportRoleId}
                          onChange={e => setNewPanel({...newPanel, supportRoleId: e.target.value})}
                          className="w-full px-3 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
                        >
                          <option value="">Select Role...</option>
                          {roles.map(r => (
                            <option key={r.id} value={r.id}>{r.name}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1 dark:text-gray-300">Welcome Message</label>
                        <textarea
                          value={newPanel.welcomeMessage}
                          onChange={e => setNewPanel({...newPanel, welcomeMessage: e.target.value})}
                          className="w-full px-3 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 dark:text-white min-h-[80px]"
                          placeholder="Message sent inside the ticket..."
                        />
                        <p className="text-xs text-gray-500 mt-1">Variables: {'{user}'}</p>
                      </div>
                    </div>
                  </div>

                  <div className="p-6 border-t border-gray-100 dark:border-gray-700 flex gap-3">
                    <button
                      onClick={() => setShowModal(false)}
                      className="flex-1 px-4 py-3 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 font-semibold rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleCreate}
                      disabled={submitting || !newPanel.name.trim() || !newPanel.channelId}
                      className="flex-1 px-4 py-3 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-600/20 transition-all"
                    >
                      {submitting ? 'Creating...' : 'Create Panel'}
                    </button>
                  </div>
                </div>

                {/* Preview Side */}
                <div className="w-full md:w-80 bg-[#36393f] p-6 flex flex-col items-center justify-center border-l border-gray-800">
                  <h4 className="text-white/50 text-xs font-bold uppercase tracking-widest mb-6">Preview</h4>
                  <div className="w-full max-w-sm">
                    <div className="flex gap-3">
                      <img src="/Sayalogo.png" alt="Saya" className="w-10 h-10 rounded-full object-cover shrink-0" />
                      <div className="flex-1">
                        <div className="flex items-baseline gap-2">
                           <span className="font-semibold text-white">Saya</span>
                           <span className="px-1.5 py-0.5 text-[10px] font-bold bg-[#5865f2] text-white rounded">APP</span>
                           <span className="text-xs text-gray-400">Today at 12:00 PM</span>
                        </div>
                        <div className="mt-1 bg-[#2f3136] rounded border-l-4 p-3 shadow-sm" style={{ borderLeftColor: newPanel.embedColor }}>
                          <div className="font-bold text-white mb-1">{newPanel.embedTitle || 'Embed Title'}</div>
                          <div className="text-gray-300 text-sm whitespace-pre-wrap">{newPanel.embedDescription || 'Embed Description'}</div>
                        </div>
                        <div className="mt-2">
                           <button className={`w-full py-2 rounded text-white text-sm font-medium flex items-center justify-center gap-2 transition-opacity hover:opacity-90
                             ${newPanel.buttonStyle === 'Secondary' ? 'bg-[#4f545c]' : 
                               newPanel.buttonStyle === 'Success' ? 'bg-[#3ba55c]' : 
                               newPanel.buttonStyle === 'Danger' ? 'bg-[#ed4245]' : 
                               'bg-[#5865f2]'}`}
                           >
                              <span>{newPanel.buttonEmoji}</span>
                              {newPanel.buttonText || 'Button Text'}
                           </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
      <FeatureGateOverlay
        open={!!selectedGuildId && !!isLocked}
        featureTitle="Tickets"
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
