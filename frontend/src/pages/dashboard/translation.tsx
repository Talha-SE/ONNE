import { useEffect, useState, useCallback } from 'react';
import Head from 'next/head';
import DashboardLayout from '@/components/DashboardLayout';
import LoadingScreen from '@/components/LoadingScreen';
import { 
  Languages, 
  Settings, 
  Shield, 
  Check, 
  ChevronDown,
  Sparkles,
  Hash,
  Globe,
  MessageSquare,
  AlertCircle,
  Plus,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { fetchGuildChannels, fetchTranslationSettings, updateTranslationSettings } from '@/utils/api';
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
      {label && <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-3 uppercase tracking-wider">{label}</label>}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggle();
        }}
        className={`w-full flex items-center justify-between px-5 py-4 bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl transition-all duration-200 hover:bg-gray-50 dark:hover:bg-white/10 ${
          isOpen ? 'ring-4 ring-blue-500/10 border-blue-500/50' : ''
        }`}
      >
        <div className="flex items-center gap-3 truncate">
          {Icon && <Icon className="w-5 h-5 text-gray-400" />}
          <span className={`text-base truncate ${selectedOption ? 'text-gray-900 dark:text-white font-bold' : 'text-gray-500'}`}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </div>
        <ChevronDown className={`w-5 h-5 text-gray-400 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="absolute z-[100] w-full mt-2 p-2 bg-card border border-border/50 dark:border-white/10 rounded-2xl shadow-2xl shadow-black/50 overflow-hidden"
          >
            <div className="max-h-60 overflow-y-auto custom-scrollbar space-y-1">
              {options.length > 0 ? (
                options.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onChange(opt.value);
                      onToggle();
                    }}
                    className={`w-full flex items-center justify-between p-3 rounded-xl transition-colors ${
                      value === opt.value 
                        ? 'bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 font-bold' 
                        : 'hover:bg-gray-50 dark:hover:bg-white/5 text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    <span className="text-sm font-medium">{opt.label}</span>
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

export default function AITranslation() {
  const [settings, setSettings] = useState({
    enabled: false,
    targetLanguages: ['English'] as string[],
    model: 'small',
    channels: [] as string[],
    scope: 'selected'
  });
  const [channels, setChannels] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [initialSettings, setInitialSettings] = useState<any>(null);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [customLang, setCustomLang] = useState('');

  const hasChanges = initialSettings && JSON.stringify(settings) !== JSON.stringify(initialSettings);

  const modelOptions = [
    { label: 'Small (Fast & Efficient)', value: 'small' },
    { label: 'Medium (Balanced)', value: 'medium' },
    { label: 'Large (Most Accurate)', value: 'large' }
  ];

  const languageOptions = [
    { label: 'English', value: 'English' },
    { label: 'Spanish', value: 'Spanish' },
    { label: 'French', value: 'French' },
    { label: 'German', value: 'German' },
    { label: 'Chinese', value: 'Chinese' },
    { label: 'Japanese', value: 'Japanese' },
    { label: 'Korean', value: 'Korean' },
    { label: 'Russian', value: 'Russian' },
    { label: 'Portuguese', value: 'Portuguese' },
    { label: 'Italian', value: 'Italian' }
  ];

  const loadData = useCallback(async () => {
    const savedGuildId = localStorage.getItem('onne_selected_guild');
    if (!savedGuildId) return;

    setLoading(true);
    try {
      const [settingsData, channelsData] = await Promise.all([
        fetchTranslationSettings(savedGuildId),
        fetchGuildChannels(savedGuildId)
      ]);
      
      // Handle legacy targetLanguage or ensure targetLanguages exists
      const normalizedSettings = {
        ...settingsData,
        targetLanguages: settingsData.targetLanguages || (settingsData.targetLanguage ? [settingsData.targetLanguage] : ['English'])
      };
      
      setSettings(normalizedSettings);
      setInitialSettings(normalizedSettings);
      setChannels(channelsData);
    } catch (error) {
      console.error('Error loading translation data:', error);
      toast.error('Failed to load translation settings');
    } finally {
      setLoading(false);
    }
  }, []);

  const addLanguage = (lang: string) => {
    if (!lang || settings.targetLanguages.includes(lang)) return;
    setSettings({
      ...settings,
      targetLanguages: [...settings.targetLanguages, lang]
    });
  };

  const removeLanguage = (lang: string) => {
    if (settings.targetLanguages.length <= 1) {
      toast.error('At least one target language is required');
      return;
    }
    setSettings({
      ...settings,
      targetLanguages: settings.targetLanguages.filter(l => l !== lang)
    });
  };

  useEffect(() => {
    loadData();
    const handleGuildChange = () => loadData();
    window.addEventListener('guildChanged', handleGuildChange);
    return () => window.removeEventListener('guildChanged', handleGuildChange);
  }, [loadData]);

  const handleSave = async () => {
    const savedGuildId = localStorage.getItem('onne_selected_guild');
    if (!savedGuildId) return;

    setSaving(true);
    try {
      await updateTranslationSettings(savedGuildId, settings);
      setInitialSettings(settings);
      toast.success('Translation settings updated!');
    } catch (error) {
      console.error('Error saving settings:', error);
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const toggleChannel = (channelId: string) => {
    const newChannels = settings.channels.includes(channelId)
      ? settings.channels.filter(id => id !== channelId)
      : [...settings.channels, channelId];
    setSettings({ ...settings, channels: newChannels });
  };

  const toggleAllChannels = () => {
    if (settings.channels.length === channels.length) {
      setSettings({ ...settings, channels: [] });
    } else {
      setSettings({ ...settings, channels: channels.map(c => c.id) });
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <LoadingScreen message="Loading translation settings..." />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <Head>
        <title>AI Translation | ONNE Dashboard</title>
      </Head>

      <div className="p-4 md:p-8 max-w-5xl mx-auto">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <h1 className="text-3xl md:text-4xl font-black text-gray-900 dark:text-white tracking-tight flex items-center gap-3">
              <Languages className="w-8 h-8 md:w-10 md:h-10 text-blue-500" />
              AI Translation
            </h1>
            <p className="text-sm md:text-base text-gray-500 dark:text-gray-400 mt-2 font-medium">
              Automated multi-language translation powered by Mistral AI
            </p>
          </motion.div>

          <div className="flex items-center gap-3">
            <div className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest flex items-center gap-2 ${
              settings.enabled ? 'bg-green-500/10 text-green-500' : 'bg-gray-100 dark:bg-white/5 text-gray-500'
            }`}>
              <div className={`w-2 h-2 rounded-full ${settings.enabled ? 'bg-green-500 animate-pulse' : 'bg-gray-400'}`} />
              {settings.enabled ? 'Active' : 'Disabled'}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Controls */}
          <div className="lg:col-span-2 space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className={`bg-card rounded-[1.5rem] md:rounded-[2.5rem] p-5 md:p-8 border border-border/50 dark:border-white/5 shadow-xl transition-all duration-300 ${
                activeDropdown === 'language' || activeDropdown === 'model' ? 'z-30 relative' : 'z-10 relative'
              }`}
            >
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 md:w-12 md:h-12 rounded-xl md:rounded-2xl bg-blue-500/10 flex items-center justify-center text-blue-500">
                    <Sparkles className="w-5 h-5 md:w-6 md:h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg md:text-xl font-bold text-gray-900 dark:text-white">General Configuration</h3>
                    <p className="text-xs md:text-sm text-gray-500 font-medium">Enable and configure translation behavior</p>
                  </div>
                </div>
                
                <button
                  onClick={() => setSettings({ ...settings, enabled: !settings.enabled })}
                  className={`relative inline-flex h-7 w-12 items-center rounded-full transition-all duration-300 focus:outline-none ring-offset-2 ring-offset-white dark:ring-offset-[#0B1120] focus:ring-2 focus:ring-blue-500 ${
                    settings.enabled ? 'bg-blue-600' : 'bg-gray-200 dark:bg-white/10'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-lg transition-transform duration-300 ${
                      settings.enabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="flex flex-col gap-4">
                  <div className="flex flex-col gap-3">
                    <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider">Target Languages</label>
                    <div className="flex flex-wrap gap-2 mb-2">
                      <AnimatePresence>
                        {settings.targetLanguages.map((lang) => (
                          <motion.span
                            key={lang}
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.8 }}
                            className="flex items-center gap-2 px-3 py-1.5 bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-xl text-xs font-black uppercase tracking-widest border border-blue-500/20"
                          >
                            {lang}
                            <button 
                              onClick={() => removeLanguage(lang)}
                              className="hover:text-blue-800 dark:hover:text-blue-200 transition-colors"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </motion.span>
                        ))}
                      </AnimatePresence>
                    </div>

                    <div className="grid grid-cols-1 gap-4">
                      <CustomSelect
                        value=""
                        options={languageOptions.filter(opt => !settings.targetLanguages.includes(opt.value))}
                        onChange={(val) => addLanguage(val)}
                        isOpen={activeDropdown === 'language'}
                        onToggle={() => setActiveDropdown(activeDropdown === 'language' ? null : 'language')}
                        icon={Globe}
                        placeholder="Add language from list..."
                      />
                      
                      <div className="relative">
                        <input
                          type="text"
                          value={customLang}
                          onChange={(e) => setCustomLang(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              addLanguage(customLang);
                              setCustomLang('');
                            }
                          }}
                          placeholder="Or type custom language..."
                          className="w-full px-5 py-4 bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl text-base font-bold text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500/50 transition-all pr-14"
                        />
                        <button
                          onClick={() => {
                            addLanguage(customLang);
                            setCustomLang('');
                          }}
                          className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-blue-500/10 text-blue-500 rounded-xl hover:bg-blue-500/20 transition-colors"
                        >
                          <Plus className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <CustomSelect
                  label="AI Model Strength"
                  value={settings.model}
                  options={modelOptions}
                  onChange={(val) => setSettings({ ...settings, model: val })}
                  isOpen={activeDropdown === 'model'}
                  onToggle={() => setActiveDropdown(activeDropdown === 'model' ? null : 'model')}
                  icon={Shield}
                  placeholder="Select model"
                />
              </div>

              <div className="mt-8 p-6 bg-blue-500/5 rounded-[2rem] border border-blue-500/10 flex gap-4">
                <AlertCircle className="w-6 h-6 text-blue-500 flex-shrink-0" />
                <p className="text-sm text-blue-700 dark:text-blue-300 font-medium leading-relaxed">
                  Messages sent in the selected channels will be automatically translated to <strong>{settings.targetLanguages.join(', ')}</strong> using the <strong>{settings.model}</strong> model variant.
                </p>
              </div>
            </motion.div>

            {/* Channel Selection */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-card rounded-[1.5rem] md:rounded-[2.5rem] p-5 md:p-8 border border-border/50 dark:border-white/5 shadow-xl relative z-20"
            >
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 md:w-12 md:h-12 rounded-xl md:rounded-2xl bg-blue-500/10 flex items-center justify-center text-blue-500">
                    <Hash className="w-5 h-5 md:w-6 md:h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg md:text-xl font-bold text-gray-900 dark:text-white">Channel Scope</h3>
                    <p className="text-xs md:text-sm text-gray-500 font-medium">Select which channels to monitor for translation</p>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => setSettings({ ...settings, scope: 'all' })}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                      settings.scope === 'all' 
                        ? 'bg-blue-600 text-white' 
                        : 'bg-gray-100 dark:bg-white/5 text-gray-500 hover:bg-gray-200 dark:hover:bg-white/10'
                    }`}
                  >
                    All Channels
                  </button>
                  <button
                    onClick={() => setSettings({ ...settings, scope: 'selected' })}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                      settings.scope === 'selected' 
                        ? 'bg-blue-600 text-white' 
                        : 'bg-gray-100 dark:bg-white/5 text-gray-500 hover:bg-gray-200 dark:hover:bg-white/10'
                    }`}
                  >
                    Specific
                  </button>
                </div>
              </div>

              {settings.scope === 'selected' && (
                <div className="space-y-6">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-black text-gray-400 uppercase tracking-widest">
                      {settings.channels.length} Channels Selected
                    </span>
                    <button
                      onClick={toggleAllChannels}
                      className="text-xs font-bold text-blue-500 hover:text-blue-600 transition-colors"
                    >
                      {settings.channels.length === channels.length ? 'Deselect All' : 'Select All'}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {channels.map((channel) => (
                      <button
                        key={channel.id}
                        onClick={() => toggleChannel(channel.id)}
                        className={`flex items-center justify-between p-4 rounded-2xl border transition-all duration-200 ${
                          settings.channels.includes(channel.id)
                            ? 'bg-blue-50 dark:bg-blue-500/10 border-blue-500/50'
                            : 'bg-white dark:bg-white/5 border-gray-100 dark:border-white/5 hover:border-gray-300 dark:hover:border-white/20'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <Hash className={`w-4 h-4 ${settings.channels.includes(channel.id) ? 'text-blue-500' : 'text-gray-400'}`} />
                          <span className={`text-sm font-bold ${settings.channels.includes(channel.id) ? 'text-gray-900 dark:text-white' : 'text-gray-500'}`}>
                            {channel.name}
                          </span>
                        </div>
                        {settings.channels.includes(channel.id) && (
                          <div className="w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center">
                            <Check className="w-3 h-3 text-white" />
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          </div>

          {/* Sidebar Info */}
          <div className="space-y-6">
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-card rounded-[2.5rem] p-8 border border-border/50 dark:border-white/5 shadow-xl"
            >
              <h4 className="text-sm font-black text-gray-900 dark:text-white uppercase tracking-widest mb-6">Translation Stats</h4>
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-violet-500/10 flex items-center justify-center text-violet-500">
                      <MessageSquare className="w-5 h-5" />
                    </div>
                    <span className="text-sm font-bold text-gray-600 dark:text-gray-400">Total Translated</span>
                  </div>
                  <span className="text-lg font-black text-gray-900 dark:text-white">0</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500">
                      <Settings className="w-5 h-5" />
                    </div>
                    <span className="text-sm font-bold text-gray-600 dark:text-gray-400">AI Efficiency</span>
                  </div>
                  <span className="text-lg font-black text-gray-900 dark:text-white">99%</span>
                </div>
              </div>

              <button
                onClick={handleSave}
                disabled={saving || !hasChanges}
                className={`w-full mt-10 flex items-center justify-center gap-3 py-4 rounded-[1.5rem] font-black uppercase tracking-widest transition-all duration-300 shadow-xl ${
                  saving || !hasChanges
                    ? 'bg-gray-100 dark:bg-white/5 text-gray-400 cursor-not-allowed opacity-50' 
                    : 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-500/25 hover:scale-[1.02] active:scale-[0.98]'
                }`}
              >
                {saving ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Saving Changes...
                  </>
                ) : !hasChanges ? (
                  <>
                    <Check className="w-5 h-5" />
                    Saved!
                  </>
                ) : (
                  'Save Settings'
                )}
              </button>
            </motion.div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
