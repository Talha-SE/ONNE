import { useState, useEffect, useCallback } from 'react';
import Head from 'next/head';
import DashboardLayout from '@/components/DashboardLayout';
import LoadingScreen from '@/components/LoadingScreen';
import InfoPopover from '@/components/InfoPopover';
import { 
  MessageSquare, 
  LogOut,
  Save,
  CheckCircle,
  Split,
  Plus,
  Trash2,
  BarChart2,
  ListTodo,
  Shield,
  Mail,
  Zap,
  Layout,
  Bot,
  Sparkles,
  Eye
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { fetchGuildSettings, updateGuildSettings, fetchGuildChannels, fetchGuildRoles } from '@/utils/api';

const DiscordPreview = ({ message, type = 'welcome' }: { message: string, type?: 'welcome' | 'goodbye' }) => {
  const formatMessage = (text: string) => {
    if (!text) return <span className="text-gray-500 italic">Message preview will appear here...</span>;
    return text.split(/({[^}]+})/).map((part, i) => {
      if (part.match(/^{[^}]+}$/)) {
        return <span key={i} className="bg-indigo-500/20 text-indigo-300 px-1 rounded">{part}</span>;
      }
      return part;
    });
  };

  return (
    <div className="bg-[#36393f] rounded-lg p-4 font-sans text-gray-100 shadow-inner">
      <div className="flex gap-4">
        <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${type === 'goodbye' ? 'bg-red-500' : 'bg-indigo-500'}`}>
          {type === 'goodbye' ? (
            <LogOut className="w-6 h-6 text-white" />
          ) : (
            <MessageSquare className="w-6 h-6 text-white" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-2">
            <span className="font-semibold text-white">ServerIQ Bot</span>
            <span className="bg-indigo-500 text-[10px] text-white px-1 rounded uppercase font-bold">Bot</span>
            <span className="text-xs text-gray-400">Today at 12:00 PM</span>
          </div>
          <p className="text-sm leading-relaxed mt-1 text-gray-300 whitespace-pre-wrap break-words">
            {formatMessage(message)}
          </p>
        </div>
      </div>
    </div>
  );
};

export default function WelcomeGoodbye() {
  const [selectedGuildId, setSelectedGuildId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'welcome' | 'goodbye'>('welcome');
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<any>(null);
  const [channels, setChannels] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const loadData = useCallback(async (guildId: string) => {
    setLoading(true);
    try {
      const [settingsData, channelsData, rolesData] = await Promise.all([
        fetchGuildSettings(guildId),
        fetchGuildChannels(guildId),
        fetchGuildRoles(guildId)
      ]);
      setSettings(settingsData);
      setChannels(channelsData || []);
      setRoles(rolesData || []);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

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

  const handleSave = async () => {
    if (!selectedGuildId || !settings) return;
    setSaving(true);
    try {
      await updateGuildSettings(selectedGuildId, settings);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (error) {
      console.error('Failed to save settings:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (field: string, value: any) => {
    setSettings((prev: any) => ({ ...prev, [field]: value }));
  };

  const insertVariable = (field: string, variable: string) => {
    const current = settings?.[field] || '';
    handleChange(field, current + ' ' + variable);
  };

  // Welcome Variants Helper
  const addVariant = () => {
    const newVariants = [...(settings.welcomeVariants || []), { 
      message: '', 
      weight: 50,
      metrics: { d1: 0, d7: 0, d30: 0, sampleSize: 0 }
    }];
    handleChange('welcomeVariants', newVariants);
  };

  const removeVariant = (index: number) => {
    const newVariants = [...(settings.welcomeVariants || [])];
    newVariants.splice(index, 1);
    handleChange('welcomeVariants', newVariants);
  };

  const updateVariant = (index: number, field: string, value: any) => {
    const newVariants = [...(settings.welcomeVariants || [])];
    newVariants[index] = { ...newVariants[index], [field]: value };
    handleChange('welcomeVariants', newVariants);
  };

  // Onboarding Checklist Helper
  const addChecklistItem = () => {
    const newList = [...(settings.onboardingChecklist || []), { task: '', link: '' }];
    handleChange('onboardingChecklist', newList);
  };

  const removeChecklistItem = (index: number) => {
    const newList = [...(settings.onboardingChecklist || [])];
    newList.splice(index, 1);
    handleChange('onboardingChecklist', newList);
  };

  const updateChecklistItem = (index: number, field: string, value: any) => {
    const newList = [...(settings.onboardingChecklist || [])];
    newList[index] = { ...newList[index], [field]: value };
    handleChange('onboardingChecklist', newList);
  };

  if (!selectedGuildId) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center h-96 text-center">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="p-6 bg-indigo-50 dark:bg-indigo-900/10 rounded-full mb-6"
          >
            <MessageSquare className="w-16 h-16 text-indigo-500" />
          </motion.div>
          <h2 className="text-2xl font-bold mb-2 dark:text-white">Select a Server</h2>
          <p className="text-gray-600 dark:text-gray-400 max-w-md">
            Please select a server from the sidebar to configure welcome and goodbye messages.
          </p>
        </div>
      </DashboardLayout>
    );
  }

  if (loading) {
    return (
      <DashboardLayout>
        <LoadingScreen message="Loading settings..." />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <Head>
        <title>Welcome & Goodbye - ServerIQ</title>
      </Head>

      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold dark:text-white flex items-center gap-3">
              <span className="p-2 bg-indigo-100 dark:bg-indigo-500/10 rounded-lg">
                {activeTab === 'welcome' ? (
                  <MessageSquare className="w-8 h-8 text-indigo-600 dark:text-indigo-400" />
                ) : (
                  <LogOut className="w-8 h-8 text-indigo-600 dark:text-indigo-400" />
                )}
              </span>
              {activeTab === 'welcome' ? 'Welcome System' : 'Goodbye System'}
            </h1>
            <p className="mt-2 text-gray-600 dark:text-gray-400">
              {activeTab === 'welcome' 
                ? 'Create memorable first impressions for new members'
                : 'Configure messages for members leaving the server'
              }
            </p>
          </div>
          
          <button
            onClick={handleSave}
            disabled={saving}
            className={`
              flex items-center gap-2 px-6 py-3 rounded-xl font-medium transition-all shadow-lg hover:shadow-xl
              ${saved 
                ? 'bg-green-500 hover:bg-green-600 text-white' 
                : 'bg-indigo-600 hover:bg-indigo-700 text-white'
              }
              disabled:opacity-70 disabled:cursor-not-allowed
            `}
          >
            {saving ? (
              <>
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Saving...</span>
              </>
            ) : saved ? (
              <>
                <CheckCircle className="w-5 h-5" />
                <span>Saved Changes</span>
              </>
            ) : (
              <>
                <Save className="w-5 h-5" />
                <span>Save Configuration</span>
              </>
            )}
          </button>
        </div>

        {/* Tabs */}
        <div className="flex p-1 bg-gray-100 dark:bg-gray-800 rounded-xl w-full sm:w-fit overflow-x-auto">
          <button
            onClick={() => setActiveTab('welcome')}
            className={`flex-1 sm:flex-none justify-center whitespace-nowrap flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-all ${
              activeTab === 'welcome'
                ? 'bg-white dark:bg-gray-700 text-indigo-600 dark:text-indigo-400 shadow-sm'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            Welcome
          </button>
          <button
            onClick={() => setActiveTab('goodbye')}
            className={`flex-1 sm:flex-none justify-center whitespace-nowrap flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-all ${
              activeTab === 'goodbye'
                ? 'bg-white dark:bg-gray-700 text-indigo-600 dark:text-indigo-400 shadow-sm'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <LogOut className="w-4 h-4" />
            Goodbye
          </button>
        </div>

        {/* Content */}
        <AnimatePresence mode="wait">
          {activeTab === 'welcome' ? (
            <motion.div
              key="welcome"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              {/* Main Enable Card */}
              <div className="p-4 sm:p-6 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className={`p-3 rounded-xl ${settings.welcomeEnabled ? 'bg-green-100 dark:bg-green-900/20 text-green-600 dark:text-green-400' : 'bg-gray-100 dark:bg-gray-700 text-gray-500'}`}>
                      <Zap className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold dark:text-white">Enable Welcome System</h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400">Turn on to start greeting new members</p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      className="sr-only peer"
                      checked={settings.welcomeEnabled || false}
                      onChange={(e) => handleChange('welcomeEnabled', e.target.checked)}
                    />
                    <div className="w-14 h-7 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-indigo-300 dark:peer-focus:ring-indigo-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[4px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all dark:border-gray-600 peer-checked:bg-indigo-600"></div>
                  </label>
                </div>
              </div>

              {settings.welcomeEnabled && (
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
                  {/* Left Column: Editor & Preview */}
                  <div className="xl:col-span-7 space-y-6">
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden"
                    >
                      <div className="p-4 sm:p-6 border-b border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/50">
                        <h3 className="text-lg font-bold flex items-center gap-2 dark:text-white">
                          <Layout className="w-5 h-5 text-indigo-500" />
                          Design Your Welcome
                        </h3>
                        <p className="text-sm text-gray-500 mt-1">Configure how the welcome message appears in your server.</p>
                      </div>
                      
                      <div className="p-4 sm:p-6 space-y-6">
                        {/* Channel Selection */}
                        <div>
                          <label className="block text-sm font-medium mb-2 dark:text-gray-300 flex items-center gap-2">
                            Welcome Channel
                            <InfoPopover title="Welcome Channel" description="The channel where public welcome messages will be sent." />
                          </label>
                          <select
                            value={settings.welcomeChannelId || ''}
                            onChange={(e) => handleChange('welcomeChannelId', e.target.value)}
                            className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all dark:text-white"
                          >
                            <option value="">Select a channel...</option>
                            {channels.map((ch: any) => (
                              <option key={ch.id} value={ch.id}>#{ch.name}</option>
                            ))}
                          </select>
                        </div>

                        {/* Message Editor */}
                        <div>
                          <label className="block text-sm font-medium mb-2 dark:text-gray-300 flex items-center gap-2">
                            Welcome Message
                            <InfoPopover title="Message Content" description="Customize your welcome message." />
                          </label>
                          <div className="relative">
                            <textarea
                              rows={5}
                              value={settings.welcomeMessage || ''}
                              onChange={(e) => handleChange('welcomeMessage', e.target.value)}
                              placeholder="Welcome {user} to {server}! We are glad to have you here. Ã°Å¸Å½â€°"
                              className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all resize-none dark:text-white font-mono text-sm leading-relaxed"
                            />
                            <div className="absolute bottom-3 right-3 text-xs text-gray-400">
                              {(settings.welcomeMessage || '').length} chars
                            </div>
                          </div>
                          
                          {/* Variable Chips */}
                          <div className="mt-3 flex flex-wrap gap-2">
                            {[
                              { label: 'User Mention', val: '{user}' },
                              { label: 'Username', val: '{username}' },
                              { label: 'Server Name', val: '{server}' },
                              { label: 'Member Count', val: '{memberCount}' }
                            ].map((v) => (
                              <button
                                key={v.val}
                                onClick={() => insertVariable('welcomeMessage', v.val)}
                                className="px-3 py-1.5 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-300 text-xs font-medium rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-900/40 transition-colors border border-indigo-100 dark:border-indigo-800"
                              >
                                {v.label} <span className="opacity-50 ml-1">{v.val}</span>
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Live Preview */}
                        <div className="pt-6 border-t border-gray-100 dark:border-gray-700">
                          <div className="flex items-center justify-between mb-3">
                             <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-2">
                               <Eye className="w-4 h-4" /> Live Preview
                             </h4>
                             <span className="text-xs text-gray-400">Updates in real-time</span>
                          </div>
                          <DiscordPreview message={settings.welcomeMessage} />
                        </div>
                      </div>
                    </motion.div>
                  </div>

                  {/* Right Column: Enhancements */}
                  <div className="xl:col-span-5 space-y-6">
                    <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider px-1 flex items-center gap-2">
                      <Sparkles className="w-4 h-4" /> Enhancements
                    </h3>
                    
                    {/* AI Welcome */}
                    <motion.div 
                      whileHover={{ scale: 1.01 }}
                      className={`p-4 sm:p-5 rounded-2xl border transition-all cursor-pointer ${settings.aiWelcomeEnabled ? 'bg-indigo-50 dark:bg-indigo-900/10 border-indigo-200 dark:border-indigo-800 ring-1 ring-indigo-200 dark:ring-indigo-800' : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:border-indigo-300 dark:hover:border-indigo-700'}`}
                      onClick={() => handleChange('aiWelcomeEnabled', !settings.aiWelcomeEnabled)}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className={`p-2 rounded-lg ${settings.aiWelcomeEnabled ? 'bg-indigo-100 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400' : 'bg-gray-100 dark:bg-gray-700 text-gray-500'}`}>
                            <Bot className="w-6 h-6" />
                          </div>
                          <div>
                            <h4 className="font-bold dark:text-white">AI-Powered Welcome</h4>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Generate unique messages using Mistral AI</p>
                          </div>
                        </div>
                        <div className={`w-6 h-6 rounded-full border flex items-center justify-center ${settings.aiWelcomeEnabled ? 'bg-indigo-500 border-indigo-500' : 'border-gray-300 dark:border-gray-600'}`}>
                          {settings.aiWelcomeEnabled && <CheckCircle className="w-4 h-4 text-white" />}
                        </div>
                      </div>
                    </motion.div>

                    {/* Captcha */}
                    <motion.div 
                      className={`rounded-2xl border transition-all overflow-hidden ${settings.captchaEnabled ? 'bg-amber-50 dark:bg-amber-900/10 border-amber-200 dark:border-amber-800' : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700'}`}
                    >
                      <div className="p-5 cursor-pointer flex items-center justify-between" onClick={() => handleChange('captchaEnabled', !settings.captchaEnabled)}>
                         <div className="flex items-center gap-4">
                            <div className={`p-2 rounded-lg ${settings.captchaEnabled ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400' : 'bg-gray-100 dark:bg-gray-700 text-gray-500'}`}>
                              <Shield className="w-6 h-6" />
                            </div>
                            <div>
                              <h4 className="font-bold dark:text-white">Human Verification</h4>
                              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Require captcha before access</p>
                            </div>
                         </div>
                         <div className={`w-6 h-6 rounded-full border flex items-center justify-center ${settings.captchaEnabled ? 'bg-amber-500 border-amber-500' : 'border-gray-300 dark:border-gray-600'}`}>
                            {settings.captchaEnabled && <CheckCircle className="w-4 h-4 text-white" />}
                         </div>
                      </div>
                      
                      <AnimatePresence>
                        {settings.captchaEnabled && (
                          <motion.div 
                            initial={{ height: 0 }}
                            animate={{ height: 'auto' }}
                            exit={{ height: 0 }}
                            className="px-5 pb-5 pt-0"
                          >
                            <div className="pl-14 pt-4 border-t border-amber-200 dark:border-amber-800/30">
                              <label className="block text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 mb-2">Role to Grant</label>
                              <select
                                value={settings.captchaVerifiedRoleId || ''}
                                onChange={(e) => handleChange('captchaVerifiedRoleId', e.target.value)}
                                className="w-full px-3 py-2 bg-white dark:bg-gray-900 border border-amber-200 dark:border-amber-700/50 rounded-lg text-sm focus:ring-2 focus:ring-amber-500 dark:text-white"
                              >
                                <option value="">Select a role...</option>
                                {roles.map((role: any) => (
                                  <option key={role.id} value={role.id} style={{ color: role.color !== '#000000' ? role.color : undefined }}>
                                    {role.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>

                    {/* DM Welcome */}
                    <motion.div 
                      className={`rounded-2xl border transition-all overflow-hidden ${settings.dmWelcomeEnabled ? 'bg-blue-50 dark:bg-blue-900/10 border-blue-200 dark:border-blue-800' : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700'}`}
                    >
                      <div className="p-5 cursor-pointer flex items-center justify-between" onClick={() => handleChange('dmWelcomeEnabled', !settings.dmWelcomeEnabled)}>
                         <div className="flex items-center gap-4">
                            <div className={`p-2 rounded-lg ${settings.dmWelcomeEnabled ? 'bg-blue-100 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400' : 'bg-gray-100 dark:bg-gray-700 text-gray-500'}`}>
                              <Mail className="w-6 h-6" />
                            </div>
                            <div>
                              <h4 className="font-bold dark:text-white">Private Message</h4>
                              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Send a personal DM to new members</p>
                            </div>
                         </div>
                         <div className={`w-6 h-6 rounded-full border flex items-center justify-center ${settings.dmWelcomeEnabled ? 'bg-blue-500 border-blue-500' : 'border-gray-300 dark:border-gray-600'}`}>
                            {settings.dmWelcomeEnabled && <CheckCircle className="w-4 h-4 text-white" />}
                         </div>
                      </div>
                      
                      <AnimatePresence>
                        {settings.dmWelcomeEnabled && (
                          <motion.div 
                            initial={{ height: 0 }}
                            animate={{ height: 'auto' }}
                            exit={{ height: 0 }}
                            className="px-5 pb-5 pt-0"
                          >
                            <div className="pl-14 pt-4 border-t border-blue-200 dark:border-blue-800/30">
                              <label className="block text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400 mb-2">DM Content</label>
                              <textarea
                                rows={3}
                                value={settings.dmWelcomeMessage || ''}
                                onChange={(e) => handleChange('dmWelcomeMessage', e.target.value)}
                                placeholder="Welcome to the server! Please read the rules."
                                className="w-full px-3 py-2 bg-white dark:bg-gray-900 border border-blue-200 dark:border-blue-700/50 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 resize-none dark:text-white"
                              />
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>

                    {/* Checklists & A/B */}
                    <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
                      <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider px-1 mb-4 flex items-center gap-2">
                        <BarChart2 className="w-4 h-4" /> Optimization
                      </h3>
                      <div className="space-y-4">
                        {/* A/B Testing */}
                        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-4">
                           <div className="flex justify-between items-center mb-4">
                              <h4 className="font-bold dark:text-white flex items-center gap-2">
                                <Split className="w-4 h-4 text-purple-500" /> A/B Testing
                              </h4>
                              <button onClick={addVariant} className="text-indigo-500 hover:bg-indigo-50 rounded p-1"><Plus className="w-4 h-4"/></button>
                           </div>
                           <div className="space-y-3">
                              {settings.welcomeVariants?.map((variant: any, index: number) => (
                                <div key={index} className="flex gap-2">
                                   <input 
                                     value={variant.message} 
                                     onChange={(e) => updateVariant(index, 'message', e.target.value)}
                                     className="flex-1 text-xs border rounded p-2 dark:bg-gray-900 dark:border-gray-600 dark:text-white"
                                     placeholder="Variant..."
                                   />
                                   <button onClick={() => removeVariant(index)} className="text-red-400"><Trash2 className="w-4 h-4"/></button>
                                </div>
                              ))}
                              {(!settings.welcomeVariants?.length) && <p className="text-xs text-gray-400 italic">No variants active.</p>}
                           </div>
                        </div>

                        {/* Onboarding Tasks */}
                        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-4">
                           <div className="flex justify-between items-center mb-4">
                              <h4 className="font-bold dark:text-white flex items-center gap-2">
                                <ListTodo className="w-4 h-4 text-emerald-500" /> Checklist
                              </h4>
                              <button onClick={addChecklistItem} className="text-emerald-500 hover:bg-emerald-50 rounded p-1"><Plus className="w-4 h-4"/></button>
                           </div>
                           <div className="space-y-2">
                              {settings.onboardingChecklist?.map((item: any, index: number) => (
                                <div key={index} className="flex gap-2">
                                   <input 
                                     value={item.task} 
                                     onChange={(e) => updateChecklistItem(index, 'task', e.target.value)}
                                     className="flex-1 text-xs border rounded p-2 dark:bg-gray-900 dark:border-gray-600 dark:text-white"
                                     placeholder="Task..."
                                   />
                                   <button onClick={() => removeChecklistItem(index)} className="text-red-400"><Trash2 className="w-4 h-4"/></button>
                                </div>
                              ))}
                              {(!settings.onboardingChecklist?.length) && <p className="text-xs text-gray-400 italic">No tasks active.</p>}
                           </div>
                        </div>
                      </div>
                    </div>

                  </div>
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="goodbye"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              {/* Main Enable Card */}
              <div className="p-6 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className={`p-3 rounded-xl ${settings.goodbyeEnabled ? 'bg-red-100 dark:bg-red-900/20 text-red-600 dark:text-red-400' : 'bg-gray-100 dark:bg-gray-700 text-gray-500'}`}>
                      <LogOut className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold dark:text-white">Enable Goodbye System</h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400">Turn on to send messages when members leave</p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      className="sr-only peer"
                      checked={settings.goodbyeEnabled || false}
                      onChange={(e) => handleChange('goodbyeEnabled', e.target.checked)}
                    />
                    <div className="w-14 h-7 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-indigo-300 dark:peer-focus:ring-indigo-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[4px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all dark:border-gray-600 peer-checked:bg-indigo-600"></div>
                  </label>
                </div>
              </div>

              {settings.goodbyeEnabled && (
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
                  {/* Left Column: Configuration */}
                  <div className="xl:col-span-7 space-y-6">
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden"
                    >
                      <div className="p-6 border-b border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/50">
                        <h3 className="text-lg font-bold flex items-center gap-2 dark:text-white">
                          <Layout className="w-5 h-5 text-indigo-500" />
                          Goodbye Configuration
                        </h3>
                        <p className="text-sm text-gray-500 mt-1">Configure the message sent when a member leaves.</p>
                      </div>
                      
                      <div className="p-6 space-y-6">
                        {/* Channel Selection */}
                        <div>
                          <label className="block text-sm font-medium mb-2 dark:text-gray-300 flex items-center gap-2">
                            Goodbye Channel
                            <InfoPopover title="Goodbye Channel" description="The channel where goodbye messages will be sent." />
                          </label>
                          <select
                            value={settings.goodbyeChannelId || ''}
                            onChange={(e) => handleChange('goodbyeChannelId', e.target.value)}
                            className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all dark:text-white"
                          >
                            <option value="">Select a channel...</option>
                            {channels.map((ch: any) => (
                              <option key={ch.id} value={ch.id}>#{ch.name}</option>
                            ))}
                          </select>
                        </div>

                        {/* Message Editor */}
                        <div>
                          <label className="block text-sm font-medium mb-2 dark:text-gray-300 flex items-center gap-2">
                            Goodbye Message
                            <InfoPopover title="Message Content" description="Customize your goodbye message." />
                          </label>
                          <div className="relative">
                            <textarea
                              rows={5}
                              value={settings.goodbyeMessage || ''}
                              onChange={(e) => handleChange('goodbyeMessage', e.target.value)}
                              placeholder="Goodbye {user}! We will miss you. Ã°Å¸â€˜â€¹"
                              className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all resize-none dark:text-white font-mono text-sm leading-relaxed"
                            />
                            <div className="absolute bottom-3 right-3 text-xs text-gray-400">
                              {(settings.goodbyeMessage || '').length} chars
                            </div>
                          </div>
                          
                          {/* Variable Chips */}
                          <div className="mt-3 flex flex-wrap gap-2">
                            {[
                              { label: 'User Mention', val: '{user}' },
                              { label: 'Username', val: '{username}' },
                              { label: 'Server Name', val: '{server}' },
                              { label: 'Member Count', val: '{memberCount}' }
                            ].map((v) => (
                              <button
                                key={v.val}
                                onClick={() => insertVariable('goodbyeMessage', v.val)}
                                className="px-3 py-1.5 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-300 text-xs font-medium rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-900/40 transition-colors border border-indigo-100 dark:border-indigo-800"
                              >
                                {v.label} <span className="opacity-50 ml-1">{v.val}</span>
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Live Preview */}
                        <div className="pt-6 border-t border-gray-100 dark:border-gray-700">
                          <div className="flex items-center justify-between mb-3">
                             <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-2">
                               <Eye className="w-4 h-4" /> Live Preview
                             </h4>
                             <span className="text-xs text-gray-400">Updates in real-time</span>
                          </div>
                          <DiscordPreview message={settings.goodbyeMessage} type="goodbye" />
                        </div>
                      </div>
                    </motion.div>
                  </div>

                  {/* Right Column: Enhancements */}
                  <div className="xl:col-span-5 space-y-6">
                    <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider px-1 flex items-center gap-2">
                      <Sparkles className="w-4 h-4" /> Enhancements
                    </h3>

                    {/* DM Goodbye */}
                    <motion.div 
                      className={`rounded-2xl border transition-all overflow-hidden ${settings.goodbyeDmEnabled ? 'bg-blue-50 dark:bg-blue-900/10 border-blue-200 dark:border-blue-800' : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700'}`}
                    >
                      <div className="p-5 cursor-pointer flex items-center justify-between" onClick={() => handleChange('goodbyeDmEnabled', !settings.goodbyeDmEnabled)}>
                         <div className="flex items-center gap-4">
                            <div className={`p-2 rounded-lg ${settings.goodbyeDmEnabled ? 'bg-blue-100 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400' : 'bg-gray-100 dark:bg-gray-700 text-gray-500'}`}>
                              <Mail className="w-6 h-6" />
                            </div>
                            <div>
                              <h4 className="font-bold dark:text-white">Private Message</h4>
                              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Send a personal DM when members leave</p>
                            </div>
                         </div>
                         <div className={`w-6 h-6 rounded-full border flex items-center justify-center ${settings.goodbyeDmEnabled ? 'bg-blue-500 border-blue-500' : 'border-gray-300 dark:border-gray-600'}`}>
                            {settings.goodbyeDmEnabled && <CheckCircle className="w-4 h-4 text-white" />}
                         </div>
                      </div>
                      
                      <AnimatePresence>
                        {settings.goodbyeDmEnabled && (
                          <motion.div 
                            initial={{ height: 0 }}
                            animate={{ height: 'auto' }}
                            exit={{ height: 0 }}
                            className="px-5 pb-5 pt-0"
                          >
                            <div className="pl-14 pt-4 border-t border-blue-200 dark:border-blue-800/30">
                              <label className="block text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400 mb-2">DM Content</label>
                              <textarea
                                rows={3}
                                value={settings.goodbyeDmMessage || ''}
                                onChange={(e) => handleChange('goodbyeDmMessage', e.target.value)}
                                placeholder="We are sorry to see you go..."
                                className="w-full px-3 py-2 bg-white dark:bg-gray-900 border border-blue-200 dark:border-blue-700/50 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 resize-none dark:text-white"
                              />
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </DashboardLayout>
  );
}