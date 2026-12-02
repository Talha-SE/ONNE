import { useEffect, useState, useCallback } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import DashboardLayout from '@/components/DashboardLayout';
import LoadingScreen from '@/components/LoadingScreen';
import { 
  Shield, 
  Clock, 
  MessageSquare, 
  CheckCircle, 
  Plus,
  Trash2,
  Workflow,
  Users,
  Save,
  Loader2,
  Zap,
  X,
  Smile,
  GraduationCap,
  ChevronRight,
  ChevronLeft
} from 'lucide-react';
import { motion } from 'framer-motion';
import { fetchRoleRules, createRoleRule, createReactionPanel, deleteRoleRule, fetchGuildRoles, fetchGuildChannels, fetchGuildSettings, updateGuildSettings, createGuildRole, deleteGuildRole } from '@/utils/api';

const QUICK_REACTION_EMOJIS = [
  '🎮', '🎨', '🎵', '📢', '🔔', '🛡️', '⭐', '🔥', '💬', '💎',
  '🚀', '❤️', '💙', '💚', '💜', '✅', '🎭', '📚', '🏆', '⚡',
];

export default function Roles() {
  const router = useRouter();
  const [rules, setRules] = useState<any[]>([]);
  const [guildRoles, setGuildRoles] = useState<any[]>([]);
  const [guildChannels, setGuildChannels] = useState<any[]>([]);
  const [settings, setSettings] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [savingReaction, setSavingReaction] = useState(false);
  const [reactionError, setReactionError] = useState<string | null>(null);
  const [activeEmojiRow, setActiveEmojiRow] = useState<number | null>(null);
  const [tutorialEnabled, setTutorialEnabled] = useState(true);
  const [reactionGuideStep, setReactionGuideStep] = useState(0);
  const [ruleGuideStep, setRuleGuideStep] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [showReactionModal, setShowReactionModal] = useState(false);
  const [newReactionData, setNewReactionData] = useState({
    mode: 'post_new' as 'post_new' | 'existing_message',
    channelId: '',
    messageId: '',
    title: 'Choose Your Roles',
    description: 'React with an emoji below to assign or remove a role.',
    exclusive: false,
    pairs: [{ emoji: '🎮', roleId: '' }]
  });
  const [creatingRole, setCreatingRole] = useState(false);
  const [newRoleData, setNewRoleData] = useState({
    name: '',
    color: '#99aab5',
    permissions: '0',
  });
  const [newRule, setNewRule] = useState({
    name: '',
    roleId: '',
    type: 'time_in_server',
    requirements: {
      daysInServer: 7,
      messagesCount: 100,
      verificationLevel: 'high',
      minLevel: 5,
      // Workflow specific
      workflowType: 'reaction', // reaction, button
      channelId: '',
      messageId: '',
      emoji: '',
      buttonLabel: '',
      exclusive: false
    },
    temporary: false,
    durationDays: 0
  });

  const loadData = useCallback(async () => {
    const savedGuildId = localStorage.getItem('saya_selected_guild');
    if (!savedGuildId) return;

    setLoading(true);
    try {
      const [rulesData, rolesData, settingsData, channelsData] = await Promise.all([
        fetchRoleRules(savedGuildId),
        fetchGuildRoles(savedGuildId),
        fetchGuildSettings(savedGuildId),
        fetchGuildChannels(savedGuildId).catch(() => [])
      ]);
      setRules(rulesData);
      setGuildRoles(rolesData);
      setSettings(settingsData);
      setGuildChannels(Array.isArray(channelsData) ? channelsData.filter((c: any) => c.type === 0 || c.type === 'GUILD_TEXT' || c.type === 5) : []);
    } catch (error) {
      console.error('Error loading roles data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    const handleGuildChange = () => loadData();
    window.addEventListener('guildChanged', handleGuildChange);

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

    return () => {
      window.removeEventListener('guildChanged', handleGuildChange);
      window.removeEventListener('tutorialModeChanged', handleTutorialSync);
    };
  }, [loadData]);

  const disableTutorialFromPage = () => {
    setTutorialEnabled(false);
    localStorage.setItem('saya_tutorial_enabled', 'false');
    window.dispatchEvent(new CustomEvent('tutorialModeChanged', { detail: false }));
  };

  // Check for create action from other pages
  useEffect(() => {
    if (router.query.action === 'create') {
      setShowRoleModal(true);
      // Optional: Clear the query param so it doesn't reopen on refresh
      // router.replace('/dashboard/roles', undefined, { shallow: true });
    }
  }, [router.query]);

  const handleSaveSettings = async () => {
    const savedGuildId = localStorage.getItem('saya_selected_guild');
    if (!savedGuildId || !settings) return;

    setSavingSettings(true);
    try {
      await updateGuildSettings(savedGuildId, settings);
    } catch (error) {
      console.error('Error saving settings:', error);
    } finally {
      setSavingSettings(false);
    }
  };

  const handleCreateRule = async () => {
    const savedGuildId = localStorage.getItem('saya_selected_guild');
    if (!savedGuildId) return;

    try {
      await createRoleRule(savedGuildId, newRule);
      setShowModal(false);
      loadData();
    } catch (error) {
      console.error('Error creating rule:', error);
    }
  };

  const handleCreateReactionRole = async () => {
    const savedGuildId = localStorage.getItem('saya_selected_guild');
    if (!savedGuildId || !newReactionData.channelId) return;
    if (newReactionData.mode === 'existing_message' && !newReactionData.messageId) return;

    setSavingReaction(true);
    setReactionError(null);
    try {
      await createReactionPanel(savedGuildId, {
        mode: newReactionData.mode,
        channelId: newReactionData.channelId,
        messageId: newReactionData.messageId,
        title: newReactionData.title,
        description: newReactionData.description,
        exclusive: newReactionData.exclusive,
        pairs: newReactionData.pairs.filter((p) => p.emoji.trim() && p.roleId),
      });

      setShowReactionModal(false);
      setActiveEmojiRow(null);
      setNewReactionData({
        mode: 'post_new',
        channelId: '',
        messageId: '',
        title: 'Choose Your Roles',
        description: 'React with an emoji below to assign or remove a role.',
        exclusive: false,
        pairs: [{ emoji: '🎮', roleId: '' }]
      });
      loadData();
    } catch (error: any) {
      console.error('Error creating reaction roles:', error);
      setReactionError(error?.response?.data?.error || 'Failed to create reaction role panel.');
    } finally {
      setSavingReaction(false);
    }
  };

  const handleCreateRole = async () => {
    const savedGuildId = localStorage.getItem('saya_selected_guild');
    if (!savedGuildId || !newRoleData.name) return;

    setCreatingRole(true);
    try {
      await createGuildRole(savedGuildId, newRoleData);
      setShowRoleModal(false);
      setNewRoleData({ name: '', color: '#99aab5', permissions: '0' });
      loadData();
    } catch (error) {
      console.error('Error creating role:', error);
    } finally {
      setCreatingRole(false);
    }
  };

  const handleDeleteGuildRole = async (roleId: string) => {
    const savedGuildId = localStorage.getItem('saya_selected_guild');
    if (!savedGuildId) return;
    if (!confirm('Are you sure you want to delete this Discord role? This will remove it from all members. This action cannot be undone.')) return;

    try {
      await deleteGuildRole(savedGuildId, roleId);
      loadData();
    } catch (error: any) {
      console.error('Error deleting role:', error);
      alert(error.response?.data?.error || 'Failed to delete role');
    }
  };

  const handleDeleteRule = async (id: string) => {
    const savedGuildId = localStorage.getItem('saya_selected_guild');
    if (!savedGuildId) return;
    if (!confirm('Are you sure you want to delete this rule? This action cannot be undone.')) return;

    try {
      await deleteRoleRule(savedGuildId, id);
      loadData();
    } catch (error) {
      console.error('Error deleting rule:', error);
    }
  };

  const handleDeleteGroup = async (rulesToDelete: any[]) => {
    const savedGuildId = localStorage.getItem('saya_selected_guild');
    if (!savedGuildId) return;
    if (!confirm(`Delete ${rulesToDelete.length} reaction roles for this message?`)) return;

    setLoading(true);
    try {
      await Promise.all(rulesToDelete.map(r => deleteRoleRule(savedGuildId, r._id)));
      loadData();
    } catch (error) {
      console.error('Error deleting group:', error);
    } finally {
      setLoading(false);
    }
  };

  const reactionRoleModal = showReactionModal && (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <motion.div 
         initial={{ opacity: 0, scale: 0.95 }}
         animate={{ opacity: 1, scale: 1 }}
         className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col border border-gray-200 dark:border-gray-700"
      >
        <div className="p-5 sm:p-6 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center bg-pink-50/50 dark:bg-pink-900/10">
          <div>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Smile className="w-5 h-5 text-pink-500" />
              Create Reaction Role Panel
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              Members click an emoji reaction on a Discord message to toggle their role automatically.
            </p>
          </div>
          <button 
            onClick={() => { setShowReactionModal(false); setReactionError(null); setActiveEmojiRow(null); }}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="p-5 sm:p-6 space-y-5 overflow-y-auto custom-scrollbar">
          {tutorialEnabled && (
            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <GraduationCap className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                    Step {reactionGuideStep + 1} of 4 • Interactive Guide
                  </div>
                  <p className="text-xs text-gray-700 dark:text-gray-200 mt-0.5">
                    {[
                      'Choose "Send New Panel Message" (or attach to an existing message) and pick your target #channel.',
                      'Set a Panel Title & Description, and decide whether members can pick multiple roles or only one (Single-Choice).',
                      'Click the emoji button on each row to pick an emoji, then select the Discord role it should assign.',
                      'Check the live Discord preview below, then click "Post Panel & Activate" to publish it!',
                    ][reactionGuideStep]}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                {reactionGuideStep > 0 && (
                  <button
                    type="button"
                    onClick={() => setReactionGuideStep((s) => Math.max(0, s - 1))}
                    className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-white/80 dark:bg-gray-800 text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-700 flex items-center gap-1"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" /> Back
                  </button>
                )}
                {reactionGuideStep < 3 ? (
                  <button
                    type="button"
                    onClick={() => setReactionGuideStep((s) => Math.min(3, s + 1))}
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

          {/* Mode Switcher */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-gray-100 dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700">
            <button
              type="button"
              onClick={() => setNewReactionData({ ...newReactionData, mode: 'post_new' })}
              className={`py-2 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                newReactionData.mode === 'post_new'
                  ? 'bg-white dark:bg-gray-800 text-pink-600 dark:text-pink-400 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
            >
              Send New Panel Message
            </button>
            <button
              type="button"
              onClick={() => setNewReactionData({ ...newReactionData, mode: 'existing_message' })}
              className={`py-2 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                newReactionData.mode === 'existing_message'
                  ? 'bg-white dark:bg-gray-800 text-pink-600 dark:text-pink-400 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
            >
              Attach to Existing Message
            </button>
          </div>

          {/* Channel Selector + Optional Message ID */}
          <div className={`grid gap-4 ${newReactionData.mode === 'existing_message' ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
             <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Target Channel</label>
                <select
                  className="w-full px-4 py-2.5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-4 focus:ring-pink-500/10 focus:border-pink-500 outline-none transition-all dark:text-white text-sm"
                  value={newReactionData.channelId}
                  onChange={e => setNewReactionData({...newReactionData, channelId: e.target.value})}
                >
                  <option value="">Select a text channel...</option>
                  {guildChannels.map((ch: any) => (
                    <option key={ch.id} value={ch.id}># {ch.name}</option>
                  ))}
                </select>
             </div>

             {newReactionData.mode === 'existing_message' && (
               <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Message ID</label>
                  <input
                    type="text"
                    className="w-full px-4 py-2.5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-4 focus:ring-pink-500/10 focus:border-pink-500 outline-none transition-all dark:text-white font-mono text-sm"
                    placeholder="Right-click message → Copy ID"
                    value={newReactionData.messageId}
                    onChange={e => setNewReactionData({...newReactionData, messageId: e.target.value})}
                  />
               </div>
             )}
          </div>

          {/* Panel Title & Description (for Send New Panel mode) */}
          {newReactionData.mode === 'post_new' && (
            <div className="space-y-3 bg-gray-50/70 dark:bg-gray-900/40 p-4 rounded-xl border border-gray-200/70 dark:border-gray-700/70">
              <div>
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5 uppercase tracking-wider">Panel Title</label>
                <input
                  type="text"
                  className="w-full px-3.5 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:border-pink-500 dark:text-white text-sm font-medium"
                  placeholder="Choose Your Roles"
                  value={newReactionData.title}
                  onChange={e => setNewReactionData({...newReactionData, title: e.target.value})}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5 uppercase tracking-wider">Panel Description</label>
                <textarea
                  rows={2}
                  className="w-full px-3.5 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:border-pink-500 dark:text-white text-sm resize-none"
                  placeholder="React with an emoji below to assign or remove a role."
                  value={newReactionData.description}
                  onChange={e => setNewReactionData({...newReactionData, description: e.target.value})}
                />
              </div>
            </div>
          )}

          {/* Exclusive / Single-Choice Mode */}
          <div className="flex items-center space-x-3 p-3.5 bg-gray-50 dark:bg-gray-900/50 rounded-xl border border-gray-100 dark:border-gray-700">
            <input
              type="checkbox"
              id="exclusiveMode"
              checked={newReactionData.exclusive || false}
              onChange={e => setNewReactionData({...newReactionData, exclusive: e.target.checked})}
              className="w-5 h-5 rounded text-pink-600 focus:ring-pink-500 border-gray-300 dark:border-gray-600 dark:bg-gray-800 focus:ring-offset-0 cursor-pointer"
            />
            <label htmlFor="exclusiveMode" className="cursor-pointer">
              <span className="block text-sm font-medium dark:text-gray-200">Single-Choice (Exclusive) Mode</span>
              <span className="block text-xs text-gray-500">Members can only hold one role from this panel at a time</span>
            </label>
          </div>

          <div>
             <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">Emoji &amp; Role Pairs</label>
                <button 
                  type="button"
                  onClick={() => setNewReactionData({
                    ...newReactionData, 
                    pairs: [...newReactionData.pairs, { emoji: '⭐', roleId: '' }]
                  })}
                  className="text-xs font-semibold text-pink-600 hover:text-pink-700 dark:text-pink-400 flex items-center gap-1"
                >
                   <Plus className="w-3.5 h-3.5" /> Add Pair
                </button>
             </div>
             
             <div className="space-y-3">
                {newReactionData.pairs.map((pair, index) => (
                   <div key={index} className="space-y-2">
                     <div className="flex gap-2.5 items-center">
                        <button
                          type="button"
                          onClick={() => setActiveEmojiRow(activeEmojiRow === index ? null : index)}
                          className="w-12 h-10 flex items-center justify-center bg-gray-100 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-xl hover:border-pink-500 transition-colors shrink-0"
                          title="Pick an emoji"
                        >
                          {pair.emoji || '😀'}
                        </button>
                        <input
                          type="text"
                          className="w-24 px-2.5 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl outline-none dark:text-white text-center text-sm"
                           placeholder="Ã°Å¸â€Â¥"
                           value={pair.emoji}
                           onChange={e => {
                              const newPairs = [...newReactionData.pairs];
                              newPairs[index].emoji = e.target.value;
                              setNewReactionData({...newReactionData, pairs: newPairs});
                           }}
                         />
                        <div className="flex-1 min-w-0">
                           <select
                             className="w-full px-3 py-2.5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl outline-none dark:text-white text-sm"
                             value={pair.roleId}
                             onChange={e => {
                                const newPairs = [...newReactionData.pairs];
                                newPairs[index].roleId = e.target.value;
                                setNewReactionData({...newReactionData, pairs: newPairs});
                             }}
                           >
                             <option value="">Select Role...</option>
                             {guildRoles.filter(r => r.name !== '@everyone' && !r.managed).map(role => (
                               <option key={role.id} value={role.id}>{role.name}</option>
                             ))}
                           </select>
                        </div>
                        {newReactionData.pairs.length > 1 && (
                           <button 
                             type="button"
                             onClick={() => {
                                const newPairs = newReactionData.pairs.filter((_, i) => i !== index);
                                setNewReactionData({...newReactionData, pairs: newPairs});
                                if (activeEmojiRow === index) setActiveEmojiRow(null);
                             }}
                             className="p-2 text-gray-400 hover:text-red-500 transition-colors shrink-0"
                           >
                              <Trash2 className="w-4 h-4" />
                           </button>
                        )}
                     </div>

                     {activeEmojiRow === index && (
                       <div className="p-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl flex flex-wrap gap-1.5">
                         {QUICK_REACTION_EMOJIS.map((em) => (
                           <button
                             key={em}
                             type="button"
                             onClick={() => {
                               const newPairs = [...newReactionData.pairs];
                               newPairs[index].emoji = em;
                               setNewReactionData({ ...newReactionData, pairs: newPairs });
                               setActiveEmojiRow(null);
                             }}
                             className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-pink-500/15 text-lg transition-colors"
                           >
                             {em}
                           </button>
                         ))}
                       </div>
                     )}
                   </div>
                ))}
             </div>
          </div>

          {/* Live Embed Preview */}
          {newReactionData.mode === 'post_new' && (
            <div className="bg-[#36393f] rounded-xl p-4 border-l-4 border-pink-500 text-gray-100 text-sm space-y-2">
              <div className="font-bold text-white">{newReactionData.title || 'Choose Your Roles'}</div>
              {newReactionData.description && (
                <div className="text-xs text-gray-300">{newReactionData.description}</div>
              )}
              <div className="pt-1 space-y-1">
                {newReactionData.pairs.map((p, i) => {
                  const roleObj = guildRoles.find((r) => r.id === p.roleId);
                  return (
                    <div key={i} className="flex items-center gap-2 text-xs">
                      <span className="text-base">{p.emoji || '❓'}</span>
                      <span className="text-gray-400">—</span>
                      <span className="px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-medium">
                        @{roleObj?.name || 'Select Role'}
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="text-[11px] text-gray-400 pt-1">
                {newReactionData.exclusive
                  ? 'Single-choice • Reacting swaps your previous role'
                  : 'Multi-choice • React to add, un-react to remove'}
              </div>
            </div>
          )}

          {reactionError && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-500 dark:text-red-400 text-xs">
              {reactionError}
            </div>
          )}

          <div className="flex gap-3 pt-4 border-t border-gray-100 dark:border-gray-700 mt-4">
            <button
              type="button"
              onClick={() => { setShowReactionModal(false); setReactionError(null); setActiveEmojiRow(null); }}
              className="flex-1 px-4 py-3 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 font-semibold rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleCreateReactionRole}
              disabled={
                savingReaction ||
                !newReactionData.channelId ||
                (newReactionData.mode === 'existing_message' && !newReactionData.messageId) ||
                newReactionData.pairs.some(p => !p.emoji.trim() || !p.roleId)
              }
              className="flex-1 px-4 py-3 bg-pink-600 text-white font-semibold rounded-xl hover:bg-pink-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-pink-600/20 transition-all flex items-center justify-center gap-2"
            >
              {savingReaction ? <Loader2 className="w-5 h-5 animate-spin" /> : <CheckCircle className="w-5 h-5" />}
              {newReactionData.mode === 'post_new' ? 'Post Panel & Activate' : 'Attach Reaction Roles'}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );

  if (loading) {
    return (
      <DashboardLayout>
        <LoadingScreen message="Loading role configurations..." />
    </DashboardLayout>
    );
  }

  const reactionRules = rules.filter(r => r.type === 'workflow' && r.requirements?.workflowType === 'reaction');
  const automationRules = rules.filter(r => !(r.type === 'workflow' && r.requirements?.workflowType === 'reaction'));

  const reactionGroups: any[] = Object.values(reactionRules.reduce((acc: any, rule) => {
    const key = `${rule.requirements.channelId}-${rule.requirements.messageId}`;
    if (!acc[key]) {
      acc[key] = {
        id: key,
        channelId: rule.requirements.channelId,
        messageId: rule.requirements.messageId,
        rules: []
      };
    }
    acc[key].rules.push(rule);
    return acc;
  }, {}));

  return (
    <DashboardLayout>
      <Head>
        <title>Role Management - Saya</title>
      </Head>

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
          <Shield className="w-8 h-8 text-indigo-500" />
          Role Automation
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-2 max-w-3xl">
          Configure how roles are assigned to members. Use auto-assignment for new members, 
          and automation rules for rewarding activity or engagement.
        </p>
      </div>

      {/* Tutorial Mode Guide Banner */}
      {tutorialEnabled && (
        <div className="mb-8 p-4 rounded-2xl bg-emerald-500/[0.07] border border-emerald-500/20 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-500 shrink-0 mt-0.5">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div className="space-y-1 text-xs sm:text-sm text-gray-700 dark:text-gray-300">
              <div className="font-bold text-emerald-600 dark:text-emerald-400">
                Tutorial Mode Active — How Role Automation Works
              </div>
              <div className="grid sm:grid-cols-3 gap-2 pt-1 text-xs text-gray-600 dark:text-gray-400">
                <div><strong className="text-gray-800 dark:text-gray-200">1. Server Roles:</strong> Create roles or toggle auto-assign on join.</div>
                <div><strong className="text-gray-800 dark:text-gray-200">2. Reaction Roles:</strong> Post an emoji panel so members self-assign roles.</div>
                <div><strong className="text-gray-800 dark:text-gray-200">3. Automation Rules:</strong> Auto-grant roles by time in server, messages, or XP level.</div>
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

      {/* SECTION 1: Roles & Onboarding */}
      <div className="mb-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-4 gap-4">
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-indigo-500" />
              Server Roles & Onboarding
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Manage Discord roles and configure auto-assignment for new members.
            </p>
          </div>
          <div className="flex gap-3">
             <button
              onClick={() => setShowRoleModal(true)}
              className="px-4 py-2 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2 transition-colors text-sm font-medium shadow-sm"
            >
              <Plus className="w-4 h-4" />
              Create New Role
            </button>
            <button
              onClick={handleSaveSettings}
              disabled={savingSettings}
              className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition-colors flex items-center gap-2 shadow-sm"
            >
              {savingSettings ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save Settings
            </button>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden shadow-sm">
           <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 flex justify-between items-center">
              <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">Available Roles</span>
              <span className="text-xs text-gray-500">Sorted by position</span>
           </div>
           
           <div className="max-h-[400px] overflow-y-auto custom-scrollbar">
              {guildRoles.filter(r => r.name !== '@everyone').map((role) => (
                <div key={role.id} className="flex items-center justify-between p-4 border-b border-gray-100 dark:border-gray-800 last:border-0 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                   <div className="flex items-center gap-3">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: role.color !== '#000000' ? role.color : '#99aab5' }}></div>
                      <div>
                         <p className="font-medium text-gray-900 dark:text-gray-200 text-sm" style={{ color: role.color !== '#000000' ? role.color : undefined }}>
                            {role.name}
                         </p>
                         {role.managed && <span className="text-xs text-gray-400 flex items-center gap-1"><Shield className="w-3 h-3"/> Managed</span>}
                      </div>
                   </div>

                   <div className="flex items-center gap-6">
                      {/* Auto Assign Toggle */}
                      {!role.managed && (
                        <label className="flex items-center gap-2 cursor-pointer group">
                           <span className="text-sm text-gray-500 dark:text-gray-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">Auto-Assign</span>
                           <div className="relative inline-flex items-center">
                              <input
                                type="checkbox"
                                className="sr-only peer"
                                checked={settings?.autoRoles?.includes(role.id) || false}
                                onChange={(e) => {
                                   const current = settings?.autoRoles || [];
                                   const newRoles = e.target.checked
                                     ? [...current, role.id]
                                     : current.filter((id: string) => id !== role.id);
                                   setSettings({ ...settings, autoRoles: newRoles });
                                }}
                              />
                              <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-gray-600 peer-checked:bg-indigo-600"></div>
                           </div>
                        </label>
                      )}

                      {/* Delete Button */}
                      {!role.managed && (
                        <button 
                           onClick={() => handleDeleteGuildRole(role.id)}
                           className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                           title="Delete Discord Role"
                        >
                           <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                      {role.managed && (
                         <div className="w-8"></div> // Spacer
                      )}
                   </div>
                </div>
              ))}
           </div>
        </div>
      </div>

      {/* SECTION 1.5: Reaction Roles */}
      <div className="mb-10 border-t border-gray-200 dark:border-gray-800 pt-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4">
           <div>
             <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
               <Smile className="w-5 h-5 text-pink-500" />
               Reaction Roles
             </h2>
             <p className="text-sm text-gray-500 dark:text-gray-400">
               Let members assign roles to themselves by reacting to messages.
             </p>
           </div>
           <button
             onClick={() => setShowReactionModal(true)}
             className="px-4 py-2 bg-pink-600 text-white rounded-lg hover:bg-pink-700 flex items-center gap-2 shadow-sm transition-all text-sm font-medium"
           >
             <Plus className="w-4 h-4" />
             New Reaction Role
           </button>
        </div>

        {/* Reaction Groups Grid */}
        <div className="grid gap-4 sm:gap-6 md:grid-cols-2 xl:grid-cols-3">
          {reactionGroups.map((group) => (
             <motion.div
               key={group.id}
               initial={{ opacity: 0, y: 10 }}
               animate={{ opacity: 1, y: 0 }}
               className="bg-white dark:bg-gray-800 p-5 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm relative group"
             >
                <div className="mb-4 pb-4 border-b border-gray-100 dark:border-gray-700">
                   <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Message ID</span>
                      <button 
                        onClick={() => handleDeleteGroup(group.rules)}
                        className="text-gray-400 hover:text-red-500 transition-colors"
                        title="Delete Group"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                   </div>
                   <div className="font-mono text-xs bg-gray-100 dark:bg-gray-900 p-2 rounded text-gray-600 dark:text-gray-400 truncate select-all">
                      {group.messageId}
                   </div>
                   <div className="mt-2 text-xs text-gray-400 flex items-center justify-between gap-2">
                      <span className="truncate">
                        <span className="font-semibold">Channel:</span>{' '}
                        {guildChannels.find((c: any) => c.id === group.channelId)?.name
                          ? `#${guildChannels.find((c: any) => c.id === group.channelId)?.name}`
                          : group.channelId}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-pink-500/10 text-pink-500 border border-pink-500/20 shrink-0">
                        {group.rules.some((r: any) => r.requirements?.exclusive) ? 'Single-Choice' : 'Multi-Choice'}
                      </span>
                   </div>
                </div>

                <div className="space-y-2">
                   {group.rules.map((rule: any) => (
                      <div key={rule._id} className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-900/50 rounded-lg group/item hover:bg-gray-100 dark:hover:bg-gray-900 transition-colors">
                         <div className="flex items-center gap-3">
                            <span className="text-xl">{rule.requirements.emoji}</span>
                            <span className="text-sm font-medium text-gray-700 dark:text-gray-200">
                               {guildRoles.find(r => r.id === rule.roleId)?.name || 'Unknown Role'}
                            </span>
                         </div>
                         <button 
                           onClick={() => handleDeleteRule(rule._id)}
                           className="text-gray-400 hover:text-red-500 p-1 opacity-0 group-hover/item:opacity-100 transition-opacity"
                         >
                            <X className="w-3 h-3" />
                         </button>
                      </div>
                   ))}
                </div>
             </motion.div>
          ))}

          {reactionGroups.length === 0 && (
             <div className="col-span-full py-8 flex flex-col items-center justify-center text-gray-400 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-xl bg-gray-50/50 dark:bg-gray-800/30">
                <Smile className="w-10 h-10 mb-2 opacity-20" />
                <p className="text-sm font-medium">No reaction roles configured</p>
                <p className="text-xs mt-1">Create a new reaction role to get started</p>
             </div>
          )}
        </div>
      </div>

      {/* SECTION 2: Automation Rules */}
      <div>
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4 border-t border-gray-200 dark:border-gray-800 pt-8">
          <div>

          {reactionRoleModal}
            <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Zap className="w-5 h-5 text-amber-500" />
              Automation Rules
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Create rules to grant roles based on time, activity, or interactions.
            </p>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-4 items-center bg-gray-50 dark:bg-gray-800/50 p-2 rounded-xl">
             {/* Global Workflow Toggle */}
             <div className="flex items-center gap-3 px-2">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Enable Workflows</span>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    className="sr-only peer"
                    checked={settings?.roleWorkflowsEnabled || false}
                    onChange={(e) => {
                        setSettings({ ...settings, roleWorkflowsEnabled: e.target.checked });
                        // Auto-save toggle for better UX? Or rely on the top "Save" button? 
                        // User might miss the top save button. Let's call API directly or rely on user.
                        // For consistency with top section, let's keep it state-only until "Save Changes" is clicked?
                        // Actually, let's auto-save this toggle because it's a global switch often expected to be instant.
                        // But to be safe and consistent with "Save Changes" button presence, let's just update state.
                        // However, to ensure it takes effect, we should probably encourage saving.
                        // I'll leave it as state update, and the user can click "Save Changes" at the top or I can add a save button here too.
                        // Better: Just update state and show a "Unsaved changes" indicator? 
                        // Simple approach: Update state, user clicks Save at top.
                    }}
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-indigo-300 dark:peer-focus:ring-indigo-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-indigo-600"></div>
                </label>
             </div>

             <div className="h-6 w-px bg-gray-300 dark:bg-gray-700 hidden sm:block"></div>

             <button
              onClick={() => setShowModal(true)}
              className="w-full sm:w-auto px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all"
            >
              <Plus className="w-4 h-4" />
              Create New Rule
            </button>
          </div>
        </div>

        {/* Rules Grid */}
        <div className="grid gap-4 sm:gap-6 md:grid-cols-2 xl:grid-cols-3">
          {automationRules.map((rule) => (
            <motion.div
              key={rule._id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white dark:bg-gray-800 p-4 sm:p-5 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md transition-shadow relative group"
            >
              {/* Header */}
              <div className="flex justify-between items-start mb-3">
                <div className="flex items-center gap-2">
                   <div className={`p-2 rounded-lg ${
                      rule.type === 'time_in_server' ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/30' :
                      rule.type === 'message_count' ? 'bg-green-100 text-green-600 dark:bg-green-900/30' :
                      rule.type === 'activity_level' ? 'bg-orange-100 text-orange-600 dark:bg-orange-900/30' :
                      rule.type === 'workflow' ? 'bg-purple-100 text-purple-600 dark:bg-purple-900/30' :
                      'bg-gray-100 text-gray-600'
                   }`}>
                      {rule.type === 'time_in_server' && <Clock className="w-5 h-5" />}
                      {rule.type === 'message_count' && <MessageSquare className="w-5 h-5" />}
                      {rule.type === 'activity_level' && <Zap className="w-5 h-5" />}
                      {rule.type === 'workflow' && <Workflow className="w-5 h-5" />}
                      {rule.type === 'verification' && <Shield className="w-5 h-5" />}
                   </div>
                   <div>
                      <h3 className="font-bold text-gray-900 dark:text-white leading-tight">
                         {rule.name}
                      </h3>
                      <span className="text-xs text-gray-500 dark:text-gray-400 capitalize">
                         {rule.type.replace(/_/g, ' ')}
                      </span>
                   </div>
                </div>
                
                {/* Delete Button */}
                <button
                  onClick={() => handleDeleteRule(rule._id)}
                  className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                  title="Delete Rule"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>

              {/* Details */}
              <div className="space-y-2 mb-4">
                 <div className="flex items-center justify-between text-sm p-2 bg-gray-50 dark:bg-gray-900/50 rounded-lg">
                    <span className="text-gray-500 dark:text-gray-400">Role:</span>
                    <span className="font-semibold text-indigo-600 dark:text-indigo-400 truncate max-w-[120px]">
                       {guildRoles.find(r => r.id === rule.roleId)?.name || rule.roleId}
                    </span>
                 </div>
                 <div className="text-sm text-gray-600 dark:text-gray-300 pl-1">
                    {rule.type === 'time_in_server' && `Ã°Å¸â€œâ€¦ After ${rule.requirements.daysInServer} days`}
                    {rule.type === 'message_count' && `Ã°Å¸â€™Â¬ After ${rule.requirements.messagesCount} messages`}
                    {rule.type === 'activity_level' && `Ã¢Å¡Â¡ At Level ${rule.requirements.minLevel}`}
                    {rule.type === 'workflow' && (
                       <span className="flex items-center gap-1">
                          {rule.requirements.workflowType === 'reaction' ? 'Ã°Å¸ËœÅ  Reaction' : 'Ã°Å¸â€Ëœ Button'} 
                          <span className="text-gray-400 text-xs">on msg {rule.requirements.messageId?.slice(-4)}</span>
                       </span>
                    )}
                 </div>
              </div>

              {/* Badges */}
              <div className="flex flex-wrap gap-2">
                 {rule.temporary && (
                    <span className="px-2 py-1 bg-yellow-100 text-yellow-800 text-xs font-medium rounded-full flex items-center gap-1">
                       <Clock className="w-3 h-3" /> {rule.durationDays}d Temp
                    </span>
                 )}
                 {rule.requirements?.exclusive && (
                    <span className="px-2 py-1 bg-purple-100 text-purple-800 text-xs font-medium rounded-full">
                       Exclusive
                    </span>
                 )}
              </div>
            </motion.div>
          ))}

          {/* Empty State */}
          {automationRules.length === 0 && !loading && (
            <div className="col-span-full py-12 flex flex-col items-center justify-center text-gray-400 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-xl bg-gray-50/50 dark:bg-gray-800/30">
               <Workflow className="w-12 h-12 mb-3 opacity-20" />
               <p className="text-lg font-medium">No active rules</p>
               <p className="text-sm">Create a new rule to start automating roles.</p>
               <button onClick={() => setShowModal(true)} className="mt-4 text-indigo-500 hover:text-indigo-600 font-medium text-sm">
                  + Create First Rule
               </button>
            </div>
          )}
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <motion.div 
             initial={{ opacity: 0, scale: 0.95 }}
             animate={{ opacity: 1, scale: 1 }}
             className="bg-white dark:bg-gray-800 p-6 rounded-2xl w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex justify-between items-center mb-6 border-b border-gray-100 dark:border-gray-700 pb-4">
               <h2 className="text-2xl font-bold dark:text-white">Create Role Rule</h2>
               <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                  <X className="w-6 h-6" />
               </button>
            </div>
            
            <div className="space-y-5">
              {tutorialEnabled && (
                <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <GraduationCap className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                        Step {ruleGuideStep + 1} of 4 • Rule Setup Guide
                      </div>
                      <p className="text-xs text-gray-700 dark:text-gray-200 mt-0.5">
                        {[
                          'Enter a clear Rule Name (for example, "Active Member" or "7-Day Veteran").',
                          'Select the Discord Role to grant, then pick a Trigger Type (Time in Server, Message Count, or XP Level).',
                          'Set the required threshold (days, messages, or level) and optionally make the role temporary.',
                          'Click "Create Rule" below—Saya will automatically award the role whenever a member qualifies!',
                        ][ruleGuideStep]}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                    {ruleGuideStep > 0 && (
                      <button
                        type="button"
                        onClick={() => setRuleGuideStep((s) => Math.max(0, s - 1))}
                        className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-white/80 dark:bg-gray-800 text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-700 flex items-center gap-1"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" /> Back
                      </button>
                    )}
                    {ruleGuideStep < 3 ? (
                      <button
                        type="button"
                        onClick={() => setRuleGuideStep((s) => Math.min(3, s + 1))}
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

              <div>
                <label className="block text-sm font-semibold mb-1.5 dark:text-gray-300">Rule Name</label>
                <input
                  type="text"
                  placeholder="e.g. Veteran Status"
                  className="w-full p-3 border border-gray-200 rounded-xl dark:bg-gray-900 dark:border-gray-700 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  value={newRule.name}
                  onChange={e => setNewRule({...newRule, name: e.target.value})}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                 <div>
                    <label className="block text-sm font-semibold mb-1.5 dark:text-gray-300">Role to Assign</label>
                    <select
                      className="w-full p-3 border border-gray-200 rounded-xl dark:bg-gray-900 dark:border-gray-700 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none"
                      value={newRule.roleId}
                      onChange={e => setNewRule({...newRule, roleId: e.target.value})}
                    >
                      <option value="">Select role...</option>
                      {guildRoles.map(role => (
                        <option key={role.id} value={role.id}>{role.name}</option>
                      ))}
                    </select>
                 </div>
                 <div>
                    <label className="block text-sm font-semibold mb-1.5 dark:text-gray-300">Trigger Type</label>
                    <select
                      className="w-full p-3 border border-gray-200 rounded-xl dark:bg-gray-900 dark:border-gray-700 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none"
                      value={newRule.type}
                      onChange={e => setNewRule({...newRule, type: e.target.value})}
                    >
                      <option value="time_in_server">Time in Server</option>
                      <option value="message_count">Message Count</option>
                      <option value="activity_level">Activity Level (XP)</option>
                      <option value="verification">Verification Level</option>
                      <option value="workflow">Interactive (Button/Reaction)</option>
                    </select>
                 </div>
              </div>

              {/* Dynamic Requirements */}
              <div className="bg-gray-50 dark:bg-gray-900/50 p-4 rounded-xl border border-gray-100 dark:border-gray-700">
                  <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Configuration</h4>
                  
                  {newRule.type === 'workflow' && (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium mb-2 dark:text-gray-300">Interaction Style</label>
                        <div className="flex gap-4">
                          <label className={`flex-1 flex items-center justify-center gap-2 p-3 rounded-xl border cursor-pointer transition-all ${newRule.requirements.workflowType === 'reaction' ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : 'bg-white border-gray-200 hover:bg-gray-50'}`}>
                            <input 
                              type="radio" 
                              name="wfType"
                              className="hidden"
                              checked={newRule.requirements.workflowType === 'reaction'}
                              onChange={() => setNewRule({
                                ...newRule, 
                                requirements: {...newRule.requirements, workflowType: 'reaction'}
                              })}
                            />
                            <span>Ã°Å¸ËœÅ  Reaction</span>
                          </label>
                          <label className={`flex-1 flex items-center justify-center gap-2 p-3 rounded-xl border cursor-pointer transition-all ${newRule.requirements.workflowType === 'button' ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : 'bg-white border-gray-200 hover:bg-gray-50'}`}>
                            <input 
                              type="radio" 
                              name="wfType"
                              className="hidden"
                              checked={newRule.requirements.workflowType === 'button'}
                              onChange={() => setNewRule({
                                ...newRule, 
                                requirements: {...newRule.requirements, workflowType: 'button'}
                              })}
                            />
                            <span>Ã°Å¸â€Ëœ Button</span>
                          </label>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                         <div>
                            <label className="block text-xs font-medium mb-1 dark:text-gray-400">Channel ID</label>
                            <input
                              type="text"
                              className="w-full p-2 text-sm border rounded-lg dark:bg-gray-800 dark:border-gray-600 dark:text-white font-mono"
                              placeholder="Channel ID"
                              value={newRule.requirements.channelId || ''}
                              onChange={e => setNewRule({
                                ...newRule, 
                                requirements: {...newRule.requirements, channelId: e.target.value}
                              })}
                            />
                         </div>
                         <div>
                            {newRule.requirements.workflowType === 'reaction' ? (
                               <>
                                <label className="block text-xs font-medium mb-1 dark:text-gray-400">Message ID</label>
                                <input
                                  type="text"
                                  className="w-full p-2 text-sm border rounded-lg dark:bg-gray-800 dark:border-gray-600 dark:text-white font-mono"
                                  placeholder="Message ID"
                                  value={newRule.requirements.messageId}
                                  onChange={e => setNewRule({
                                    ...newRule, 
                                    requirements: {...newRule.requirements, messageId: e.target.value}
                                  })}
                                />
                               </>
                            ) : (
                               <>
                                <label className="block text-xs font-medium mb-1 dark:text-gray-400">Button Label</label>
                                <input
                                  type="text"
                                  className="w-full p-2 text-sm border rounded-lg dark:bg-gray-800 dark:border-gray-600 dark:text-white"
                                  placeholder="Get Role"
                                  value={newRule.requirements.buttonLabel}
                                  onChange={e => setNewRule({
                                    ...newRule, 
                                    requirements: {...newRule.requirements, buttonLabel: e.target.value}
                                  })}
                                />
                               </>
                            )}
                         </div>
                      </div>

                      {newRule.requirements.workflowType === 'reaction' && (
                        <div>
                          <label className="block text-xs font-medium mb-1 dark:text-gray-400">Emoji</label>
                          <input
                            type="text"
                            className="w-full p-2 text-sm border rounded-lg dark:bg-gray-800 dark:border-gray-600 dark:text-white"
                            placeholder="Ã°Å¸â€Â¥ or custom emoji ID"
                            value={newRule.requirements.emoji}
                            onChange={e => setNewRule({
                              ...newRule, 
                              requirements: {...newRule.requirements, emoji: e.target.value}
                            })}
                          />
                        </div>
                      )}

                      <label className="flex items-center space-x-3 cursor-pointer p-2 hover:bg-white/50 rounded-lg transition-colors">
                        <input
                          type="checkbox"
                          checked={newRule.requirements.exclusive || false}
                          onChange={e => setNewRule({
                            ...newRule,
                            requirements: {...newRule.requirements, exclusive: e.target.checked}
                          })}
                          className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                        />
                        <div>
                          <span className="block text-sm font-medium dark:text-gray-200">Exclusive Mode</span>
                          <span className="block text-xs text-gray-500">Users can only have ONE role from this group</span>
                        </div>
                      </label>
                    </div>
                  )}

                  {newRule.type === 'time_in_server' && (
                    <div>
                      <label className="block text-sm font-medium mb-1 dark:text-gray-300">Days Required</label>
                      <input
                        type="number"
                        min="0"
                        className="w-full p-2 border rounded-lg dark:bg-gray-800 dark:border-gray-600 dark:text-white"
                        value={newRule.requirements.daysInServer}
                        onChange={e => setNewRule({
                          ...newRule, 
                          requirements: {...newRule.requirements, daysInServer: parseInt(e.target.value)}
                        })}
                      />
                    </div>
                  )}
                  
                  {newRule.type === 'activity_level' && (
                    <div>
                      <label className="block text-sm font-medium mb-1 dark:text-gray-300">Minimum Level</label>
                      <input
                        type="number"
                        min="1"
                        className="w-full p-2 border rounded-lg dark:bg-gray-800 dark:border-gray-600 dark:text-white"
                        value={newRule.requirements.minLevel}
                        onChange={e => setNewRule({
                          ...newRule, 
                          requirements: {...newRule.requirements, minLevel: parseInt(e.target.value)}
                        })}
                      />
                    </div>
                  )}

                  {newRule.type === 'message_count' && (
                    <div>
                      <label className="block text-sm font-medium mb-1 dark:text-gray-300">Messages Count</label>
                      <input
                        type="number"
                        min="1"
                        className="w-full p-2 border rounded-lg dark:bg-gray-800 dark:border-gray-600 dark:text-white"
                        value={newRule.requirements.messagesCount}
                        onChange={e => setNewRule({
                          ...newRule, 
                          requirements: {...newRule.requirements, messagesCount: parseInt(e.target.value)}
                        })}
                      />
                    </div>
                  )}
              </div>

              {/* Temporary Role Toggle */}
              <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-700">
                 <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                       <Clock className="w-5 h-5 text-gray-400" />
                       <span className="font-medium dark:text-gray-200">Temporary Role</span>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        className="sr-only peer"
                        checked={newRule.temporary}
                        onChange={e => setNewRule({...newRule, temporary: e.target.checked})}
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-indigo-600"></div>
                    </label>
                 </div>
                 
                 {newRule.temporary && (
                    <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700">
                      <label className="block text-sm font-medium mb-1 dark:text-gray-300">Duration (Days)</label>
                      <input
                        type="number"
                        min="1"
                        className="w-full p-2 border rounded-lg dark:bg-gray-800 dark:border-gray-600 dark:text-white"
                        value={newRule.durationDays}
                        onChange={e => setNewRule({...newRule, durationDays: parseInt(e.target.value)})}
                      />
                    </div>
                  )}
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setShowModal(false)}
                  className="flex-1 px-4 py-3 border border-gray-200 text-gray-700 font-semibold rounded-xl hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateRule}
                  className="flex-1 px-4 py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 shadow-lg shadow-indigo-600/20 transition-all"
                >
                  Create Rule
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* Create Discord Role Modal */}
      {showRoleModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
            <div className="p-6 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center bg-indigo-50/50 dark:bg-indigo-900/10">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Shield className="w-5 h-5 text-indigo-500" />
                Create New Role
              </h3>
              <button 
                onClick={() => setShowRoleModal(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 space-y-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Role Name</label>
                <input
                  type="text"
                  placeholder="e.g. VIP Member"
                  className="w-full px-4 py-2.5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all dark:text-white"
                  value={newRoleData.name}
                  onChange={e => setNewRoleData({...newRoleData, name: e.target.value})}
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Role Color</label>
                <div className="flex gap-4 items-center">
                  <input
                    type="color"
                    className="w-12 h-12 rounded-lg cursor-pointer bg-transparent border-0"
                    value={newRoleData.color}
                    onChange={e => setNewRoleData({...newRoleData, color: e.target.value})}
                  />
                  <input
                    type="text"
                    className="flex-1 px-4 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl font-mono text-sm dark:text-white"
                    value={newRoleData.color}
                    onChange={e => setNewRoleData({...newRoleData, color: e.target.value})}
                  />
                </div>
              </div>

              <div className="bg-amber-50 dark:bg-amber-900/10 p-4 rounded-xl border border-amber-100 dark:border-amber-900/20">
                <p className="text-xs text-amber-700 dark:text-amber-400 leading-relaxed">
                  Note: The role will be created with default permissions and placed at the bottom of the role list. You can adjust permissions and position in Discord.
                </p>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setShowRoleModal(false)}
                  className="flex-1 px-4 py-3 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 font-semibold rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateRole}
                  disabled={creatingRole || !newRoleData.name}
                  className="flex-1 px-4 py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-indigo-600/20 transition-all flex items-center justify-center gap-2"
                >
                  {creatingRole ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-5 h-5" />
                      Create Role
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
